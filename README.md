# Learn ESP32 Lab

A React + Axum learning lab inspired by Dilum Sanjaya's Learn ESP32. Work through 20 experiments, read the wiring and Arduino sketches, and use on-screen controls to see what changes in each circuit. The browser simulation models each exercise's behavior. It does not compile or execute arbitrary Arduino code, and no board is needed to use it.

## Run locally

Install Rust (edition 2024) and a Node.js version supported by the repository's Vite version. Use pnpm for the frontend.

```sh
# Terminal 1: Axum, at 127.0.0.1:3001
cd backend-axum
cargo run --locked
```

```sh
# Terminal 2: React, at http://localhost:5173
cd my-app
pnpm install --frozen-lockfile
pnpm dev
```

The Vite dev server and preview both proxy `/api` to `http://127.0.0.1:3001`. Set `AXUM_URL` in the environment of the Vite process if Axum listens elsewhere. The lesson content, simulator and saved completion progress work without a backend or API key.

## Enable the AI tutor

Set `AI_GATEWAY_API_KEY` in the **Axum process environment** and restart it. Without the key, the tutor reports that it is unavailable. Do not put this key in a `VITE_*` variable or client-side code. Tutor requests send the current lesson title and your question to the selected provider via Vercel AI Gateway. Do not include secrets or personal information in a question.

| Axum environment variable | Default | Purpose |
| --- | --- | --- |
| `BIND_ADDR` | `127.0.0.1:3001` | Listen address for the API service |
| `AI_GATEWAY_API_KEY` | unset | Enables the three tutor choices |
| `GPT_MODEL` | `openai/gpt-5.4-mini` | GPT model ID |
| `GEMINI_MODEL` | `google/gemini-2.5-flash` | Gemini model ID |
| `CLAUDE_MODEL` | `anthropic/claude-haiku-4.5` | Claude model ID |
| `TUTOR_REQUESTS_PER_MINUTE` | `12` | Per-process tutor request cap, configurable from 1 to 120 |

Axum also caps concurrent tutor calls at three per process. These caps are not a substitute for user authentication and quotas.

For boards, the sketches target the classic ESP32 Dev Module and Arduino-ESP32 3.x. Check pinouts and logic levels for your specific hardware before connecting parts.

## Verify

```sh
(cd my-app && pnpm lint && pnpm test && pnpm build)
(cd backend-axum && cargo fmt --check && cargo test --locked && cargo clippy --all-targets --locked -- -D warnings)
curl http://127.0.0.1:3001/api/health
curl http://127.0.0.1:3001/api/models
```

## Hosting

Serve the Vite build (`my-app/dist`) and route `/api/*` on the same origin to a running Axum service. For Vercel static hosting, the project root is `my-app`, with the Vite preset and `dist` output. Host Axum separately and add a rewrite to its HTTPS endpoint before offering the tutor. Keep `AI_GATEWAY_API_KEY` only on the backend. Before exposing a keyed service publicly, enforce authentication and per-user quotas at the edge or proxy, restrict direct access to Axum, and set a provider spending cap.
