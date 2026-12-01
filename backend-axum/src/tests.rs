use super::*;
use axum::{
    body::{Body, to_bytes},
    http::{Request, StatusCode},
};
use serde_json::{Value, json};
use tower::ServiceExt;

async fn request(router: Router, path: &str, body: Option<Value>) -> (StatusCode, Value) {
    let request = if let Some(body) = body {
        Request::post(path)
            .header("content-type", "application/json")
            .body(Body::from(body.to_string()))
    } else {
        Request::get(path).body(Body::empty())
    }
    .unwrap();
    let response = router.oneshot(request).await.unwrap();
    let status = response.status();
    let body = to_bytes(response.into_body(), 1024 * 128).await.unwrap();
    (status, serde_json::from_slice(&body).unwrap())
}

fn question(model: &str) -> Value {
    json!({"model": model, "lesson": "Flash two LEDs", "question": "Why add a resistor?"})
}

async fn mock_gateway(mock: Router) -> Gateway {
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!(
        "http://{}/v1/chat/completions",
        listener.local_addr().unwrap()
    );
    tokio::spawn(async move { axum::serve(listener, mock).await.unwrap() });
    Gateway::new("mock-token".into(), url).unwrap()
}

#[tokio::test]
async fn health_is_available_and_models_are_disabled_without_a_key() {
    let router = app(AppState::new(None, Models::default(), 12));
    let (status, payload) = request(router.clone(), "/api/health", None).await;
    assert_eq!((status, payload), (StatusCode::OK, json!({"status": "ok"})));

    let (status, payload) = request(router.clone(), "/api/models", None).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(
        payload["models"],
        json!([
            {"id": "gpt", "label": "GPT", "available": false},
            {"id": "gemini", "label": "Gemini", "available": false},
            {"id": "claude", "label": "Claude", "available": false}
        ])
    );

    let (status, payload) = request(router, "/api/tutor", Some(question("gpt"))).await;
    assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE);
    assert!(payload["error"].as_str().is_some());
}

#[tokio::test]
async fn validates_model_and_question_before_calling_the_gateway() {
    let router = app(AppState::new(None, Models::default(), 12));
    let (status, _) = request(router.clone(), "/api/tutor", Some(question("unknown"))).await;
    assert_eq!(status, StatusCode::BAD_REQUEST);

    for text in ["  ".to_owned(), "ก".repeat(2001)] {
        let mut invalid = question("gpt");
        invalid["question"] = json!(text);
        let (status, payload) = request(router.clone(), "/api/tutor", Some(invalid)).await;
        assert_eq!(status, StatusCode::BAD_REQUEST);
        assert!(payload["error"].as_str().is_some());
    }
}

#[tokio::test]
async fn each_model_sends_a_valid_request_and_extracts_the_answer() {
    let fake = Router::new().route(
        "/v1/chat/completions",
        post(
            async |headers: axum::http::HeaderMap, Json(body): Json<Value>| {
                assert_eq!(headers["authorization"], "Bearer mock-token");
                assert_eq!(body["messages"][0]["role"], "system");
                assert_eq!(body["messages"][1]["role"], "user");
                let prompt = body["messages"][1]["content"].as_str().unwrap();
                assert!(prompt.contains("Flash two LEDs"));
                assert!(prompt.contains("Why add a resistor?"));
                assert_eq!(body["max_completion_tokens"], 1500);
                Json(json!({"choices": [{"message": {"content": body["model"]}}]}))
            },
        ),
    );
    let gateway = mock_gateway(fake).await;
    let router = app(AppState::new(Some(gateway), Models::default(), 12));
    let (_, models) = request(router.clone(), "/api/models", None).await;
    assert!(
        models["models"]
            .as_array()
            .unwrap()
            .iter()
            .all(|m| m["available"] == true)
    );
    for (model, expected) in [
        ("gpt", "openai/gpt-5.4-mini"),
        ("gemini", "google/gemini-2.5-flash"),
        ("claude", "anthropic/claude-haiku-4.5"),
    ] {
        let (status, payload) = request(router.clone(), "/api/tutor", Some(question(model))).await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(payload, json!({"answer": expected, "model": model}));
    }
}

#[tokio::test]
async fn upstream_errors_are_sanitized_and_requests_are_rate_limited() {
    let fake = Router::new().route(
        "/v1/chat/completions",
        post(|| async {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                "upstream secret diagnostic",
            )
        }),
    );
    let router = app(AppState::new(
        Some(mock_gateway(fake).await),
        Models::default(),
        1,
    ));
    let (status, payload) = request(router.clone(), "/api/tutor", Some(question("gpt"))).await;
    assert_eq!(status, StatusCode::BAD_GATEWAY);
    assert!(!payload.to_string().contains("secret"));
    let (status, _) = request(router, "/api/tutor", Some(question("gpt"))).await;
    assert_eq!(status, StatusCode::TOO_MANY_REQUESTS);
}
