# SahayCredit — Alternative-Data Credit Scoring PWA

A React single-page Progressive Web App that performs on-device credit scoring
using XGBoost (ONNX) with alternative data signals (UPI, telecom, psychometric).

## Quick Start

```bash
npm install
npm run dev        # → http://localhost:5173
```

## Production Build

```bash
npm run build      # outputs to /dist
npx serve dist     # preview production build locally
```

## Tech Stack

| Layer            | Technology                                     |
| ---------------- | ---------------------------------------------- |
| Framework        | React 19 + Vite                                |
| Styling          | Tailwind CSS v4                                |
| ML Inference     | onnxruntime-web (XGBoost ONNX)                 |
| PWA / Offline    | vite-plugin-pwa (Workbox)                      |
| PDF Generation   | jsPDF                                          |
| Icons            | Lucide React                                   |
| Encryption       | Web Crypto API (AES-256-GCM)                   |

## Architecture

```
src/
├── AppContext.jsx          # Global state (React context)
├── App.jsx                 # Shell: routing, ONNX init, nav
├── crypto.js               # AES-256-GCM encrypt/decrypt
├── scoring.js              # Feature extraction → ONNX → SHAP → eligibility
├── components/
│   ├── BottomNav.jsx       # 5-item bottom navigation + FAB
│   └── ProgressBar.jsx     # Step 1–4 progress indicator
└── views/
    ├── Landing.jsx         # Hero, score cards, demo mode
    ├── Onboarding.jsx      # Borrower form (Step 1/4)
    ├── Consent.jsx         # AA consent flow (Step 2/4)
    ├── Questionnaire.jsx   # 15-Q psychometric (Step 3/4)
    ├── Processing.jsx      # Inference animation (Step 4/4)
    ├── Score.jsx           # Score dashboard + SHAP + PDF
    └── Lender.jsx          # NBFC partner dashboard + API tester
```

## ONNX Model

Place the exported XGBoost ONNX model at:

```
public/model/sahaycredit.onnx
```

If the model is not found (dev environment), the app falls back to a
deterministic JS scoring formula. A yellow banner is displayed:
`⚠ ONNX model not loaded — using fallback scorer`

The model expects a single input tensor:
- **Name:** `input`
- **Shape:** `[1, 18]` (Float32)
- **Output:** `output` — single float32 in `[0, 1]`, mapped to 300–900

## Docker Deployment

```dockerfile
# --- Stage 1: Build ---
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# ONNX model must be at public/model/sahaycredit.onnx before build
RUN npm run build

# --- Stage 2: Serve ---
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
```

> **Important**: The Vite build outputs to `/dist`. Served by nginx in Docker.
> ONNX model file must be placed at `/dist/model/sahaycredit.onnx` before image build.
> FastAPI runs separately on port 8000 (docker-compose service: `api`).

### docker-compose.yml

```yaml
version: '3.8'
services:
  web:
    build: .
    ports:
      - '3000:80'
    environment:
      - VITE_API_BASE_URL=http://api:8000
      - VITE_AA_SDK_KEY=your_aa_sdk_key
      - VITE_JWT_AUDIENCE=sahaycredit.in

  api:
    image: sahaycredit/api:latest
    ports:
      - '8000:8000'
    environment:
      - DATABASE_URL=postgresql://...
      - ONNX_MODEL_PATH=/model/sahaycredit.onnx
```

### Environment Variables

| Variable             | Description                          |
| -------------------- | ------------------------------------ |
| `VITE_API_BASE_URL`  | FastAPI base URL                     |
| `VITE_AA_SDK_KEY`    | RBI Account Aggregator SDK key       |
| `VITE_JWT_AUDIENCE`  | JWT audience for token validation    |

## FastAPI Backend Contract

```
POST /api/v1/score   → { score, eligibility, rate, max_loan, computed_in_ms, audit_id }
POST /api/v1/consent → { consent_id, status, expires_at }
GET  /api/v1/health  → { status: 'ok', model_version, uptime_s }
```

## Security

- AA data is encrypted with **AES-256-GCM** before entering React state
- Encryption keys are non-extractable (Web Crypto API)
- Raw PII never touches `localStorage` or the network
- Only the 18-dim feature vector (no PII) is sent to the backend
- Service worker caches the ONNX model for offline inference

## License

Proprietary — SahayCredit © 2024
