mod gateway;
#[cfg(test)]
mod tests;

use std::{
    env, io,
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};

use axum::{
    Json, Router,
    extract::{DefaultBodyLimit, State, rejection::JsonRejection},
    http::StatusCode,
    response::{IntoResponse, Response},
    routing::{get, post},
};
use gateway::{ENDPOINT, Gateway, GatewayError};
use serde::{Deserialize, Serialize};
use serde_json::json;
use tokio::{net::TcpListener, sync::Semaphore};

const MODEL_SETTINGS: [(&str, &str, &str, &str); 3] = [
    ("gpt", "GPT", "GPT_MODEL", "openai/gpt-5.4-mini"),
    (
        "gemini",
        "Gemini",
        "GEMINI_MODEL",
        "google/gemini-2.5-flash",
    ),
    (
        "claude",
        "Claude",
        "CLAUDE_MODEL",
        "anthropic/claude-haiku-4.5",
    ),
];

struct Models([String; 3]);

impl Default for Models {
    fn default() -> Self {
        Self(MODEL_SETTINGS.map(|(_, _, _, model)| model.to_owned()))
    }
}

impl Models {
    fn from_env() -> Self {
        Self(
            MODEL_SETTINGS.map(|(_, _, key, default)| {
                nonempty_env(key).unwrap_or_else(|| default.to_owned())
            }),
        )
    }
}

fn nonempty_env(key: &str) -> Option<String> {
    env::var(key).ok().and_then(|value| {
        let value = value.trim();
        (!value.is_empty()).then(|| value.to_owned())
    })
}

struct Window {
    start: Instant,
    used: u32,
}

struct AppState {
    gateway: Option<Gateway>,
    models: Models,
    window: Mutex<Window>,
    requests_per_minute: u32,
    concurrent: Semaphore,
}

impl AppState {
    fn new(gateway: Option<Gateway>, models: Models, requests_per_minute: u32) -> Self {
        Self {
            gateway,
            models,
            window: Mutex::new(Window {
                start: Instant::now(),
                used: 0,
            }),
            requests_per_minute,
            concurrent: Semaphore::new(3),
        }
    }

    fn take_request(&self) -> bool {
        let Ok(mut window) = self.window.lock() else {
            return false;
        };
        if window.start.elapsed() >= Duration::from_secs(60) {
            *window = Window {
                start: Instant::now(),
                used: 0,
            };
        }
        if window.used >= self.requests_per_minute {
            return false;
        }
        window.used += 1;
        true
    }
}

#[derive(Serialize)]
struct ModelOption {
    id: &'static str,
    label: &'static str,
    available: bool,
}

#[derive(Deserialize)]
struct TutorRequest {
    model: String,
    lesson: String,
    question: String,
}

#[derive(Serialize)]
struct TutorAnswer {
    answer: String,
    model: &'static str,
}

struct ApiError(StatusCode, &'static str);

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        (self.0, Json(json!({"error": self.1}))).into_response()
    }
}

fn app(state: AppState) -> Router {
    Router::new()
        .route(
            "/api/health",
            get(|| async { Json(json!({ "status": "ok" })) }),
        )
        .route("/api/models", get(models))
        .route("/api/tutor", post(tutor))
        .layer(DefaultBodyLimit::max(16 * 1024))
        .with_state(Arc::new(state))
}

async fn models(State(state): State<Arc<AppState>>) -> Json<serde_json::Value> {
    let options = MODEL_SETTINGS.map(|(id, label, _, _)| ModelOption {
        id,
        label,
        available: state.gateway.is_some(),
    });
    Json(json!({ "models": options }))
}

async fn tutor(
    State(state): State<Arc<AppState>>,
    payload: Result<Json<TutorRequest>, JsonRejection>,
) -> Result<Json<TutorAnswer>, ApiError> {
    let Json(payload) = payload.map_err(|error| {
        ApiError(
            error.status(),
            "Send JSON with a model, a lesson, and a question.",
        )
    })?;
    let Some(index) = MODEL_SETTINGS
        .iter()
        .position(|(id, _, _, _)| *id == payload.model)
    else {
        return Err(ApiError(
            StatusCode::BAD_REQUEST,
            "Choose GPT, Gemini, or Claude.",
        ));
    };
    let lesson = payload.lesson.trim();
    let question = payload.question.trim();
    if lesson.is_empty() || lesson.chars().count() > 160 {
        return Err(ApiError(
            StatusCode::BAD_REQUEST,
            "Choose a lesson title of 1–160 characters.",
        ));
    }
    if question.is_empty() || question.chars().count() > 2000 {
        return Err(ApiError(
            StatusCode::BAD_REQUEST,
            "Enter a question of 1–2000 characters.",
        ));
    }
    let gateway = state.gateway.as_ref().ok_or(ApiError(
        StatusCode::SERVICE_UNAVAILABLE,
        "The tutor is unavailable. Set AI_GATEWAY_API_KEY on the Axum backend to enable it.",
    ))?;
    let _slot = state.concurrent.try_acquire().map_err(|_| {
        ApiError(
            StatusCode::TOO_MANY_REQUESTS,
            "The tutor is busy. Try again shortly.",
        )
    })?;
    if !state.take_request() {
        return Err(ApiError(
            StatusCode::TOO_MANY_REQUESTS,
            "Tutor request limit reached. Try again in a minute.",
        ));
    }
    let answer = gateway
        .ask(&state.models.0[index], lesson, question)
        .await
        .map_err(|error| match error {
            GatewayError::Timeout => ApiError(
                StatusCode::GATEWAY_TIMEOUT,
                "The selected model timed out. Please try again.",
            ),
            GatewayError::Upstream | GatewayError::InvalidResponse => ApiError(
                StatusCode::BAD_GATEWAY,
                "The selected model couldn't respond. Try again or select another model.",
            ),
        })?;
    Ok(Json(TutorAnswer {
        answer,
        model: MODEL_SETTINGS[index].0,
    }))
}

pub async fn serve() -> Result<(), Box<dyn std::error::Error>> {
    let address = nonempty_env("BIND_ADDR").unwrap_or_else(|| "127.0.0.1:3001".to_owned());
    let limit =
        nonempty_env("TUTOR_REQUESTS_PER_MINUTE").map_or(Ok(12), |value| value.parse::<u32>())?;
    if !(1..=120).contains(&limit) {
        return Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            "TUTOR_REQUESTS_PER_MINUTE must be between 1 and 120",
        )
        .into());
    }
    let gateway = nonempty_env("AI_GATEWAY_API_KEY")
        .map(|key| Gateway::new(key, ENDPOINT.to_owned()))
        .transpose()?;
    let listener = TcpListener::bind(address).await?;
    println!("Learn ESP32 API listening on {}", listener.local_addr()?);
    if gateway.is_none() {
        println!("AI tutor disabled: set AI_GATEWAY_API_KEY to enable it.");
    }
    axum::serve(
        listener,
        app(AppState::new(gateway, Models::from_env(), limit)),
    )
    .await?;
    Ok(())
}
