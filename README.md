# Stock Screener (FastAPI + Next.js)

Stock Screener project with:
- `FastAPI` backend (`app/`)
- `Next.js 14` frontend (`stock-screener-next/`)

This README includes local setup and free hosting (without credit card):
- Backend: PythonAnywhere (free)
- Frontend: Vercel (Hobby)

## Project Structure

```text
stockmarket/
|-- app/
|   |-- main.py
|   |-- routes/
|   `-- services/
|-- stock-screener-next/
|   |-- src/
|   |-- package.json
|   `-- next.config.js
|-- requirements.txt
`-- README.md
```

## Prerequisites

- Python 3.11+
- Node.js 18+
- npm

## 1) Run Backend Locally (FastAPI)

From project root (`d:\stockmarket`):

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend URLs:
- `http://localhost:8000`
- `http://localhost:8000/docs`
- `http://localhost:8000/health`

## 2) Run Frontend Locally (Next.js)

In a new terminal:

```powershell
cd stock-screener-next
npm install
npm run dev
```

Frontend URL:
- `http://localhost:3000`

Note:
- Frontend uses `NEXT_PUBLIC_API_BASE_URL` if set.
- Fallback API base is `http://localhost:8000`.

## Environment Variables

Frontend (`stock-screener-next/.env.local`):

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

For production, set this to your deployed backend URL, for example:

```env
NEXT_PUBLIC_API_BASE_URL=https://<your-username>.pythonanywhere.com
```

## Free Deployment (No Credit Card)

## Backend on PythonAnywhere (Free)

1. Create a free account on PythonAnywhere.
2. Open **Bash console**.
3. Clone/upload this repo.
4. Create venv and install deps:

```bash
cd ~/stockmarket
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

5. Create a **Web app** (Manual config, Python 3.11).
6. In WSGI config file, point app to FastAPI via ASGI wrapper, or use PythonAnywhere ASGI support if enabled in your account UI.
7. Set app startup to serve `app.main:app`.
8. Reload web app.

Health check after deploy:
- `https://<your-username>.pythonanywhere.com/health`

Important:
- Free PythonAnywhere has outbound internet allowlist/rules. If Yahoo calls fail in future, check their whitelist and account limits.

## Frontend on Vercel (Hobby)

1. Push repo to GitHub.
2. Import `stock-screener-next` folder as a Vercel project.
3. In Vercel project settings, set env var:

```env
NEXT_PUBLIC_API_BASE_URL=https://<your-username>.pythonanywhere.com
```

4. Build settings:
- Framework: Next.js
- Install command: `npm install`
- Build command: `npm run build`
- Output: default Next.js

5. Deploy.

## API Endpoints (Examples)

- `GET /health`
- `GET /api/scan-stocks`
- `GET /api/analyze/{symbol}`
- `GET /api/scan`
- `GET /api/dashboard`
- `GET /api/nifty50`
- `GET /api/bse`
- `GET /api/scan-sensex30`
- `GET /api/investment-ratio?symbol=RELIANCE&exchange=NSE`
- `GET /analyze/{query}`
- `GET /scan/nifty50`
- `GET /scan/sensex30`
- `GET /api/chart?symbol=RELIANCE.NS&interval=5m`

## Quick Dev Workflow

1. Terminal 1 (backend):

```powershell
cd d:\stockmarket
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload
```

2. Terminal 2 (frontend):

```powershell
cd d:\stockmarket\stock-screener-next
npm run dev
```

3. Open:
- Frontend: `http://localhost:3000`
- Backend docs: `http://localhost:8000/docs`

## Dependencies

Backend (`requirements.txt`):
- fastapi
- uvicorn
- jinja2
- yfinance
- pandas
- python-multipart
- httpx

Frontend (`stock-screener-next/package.json`):
- next 14
- react 18
- @mui/material
- axios
- lightweight-charts

## Troubleshooting

- CORS issue: backend already allows all origins in `app/main.py`.
- API not reachable from frontend: verify `NEXT_PUBLIC_API_BASE_URL` and redeploy frontend.
- Yahoo data errors: check network restrictions/rate limits on hosting provider.
- Port conflict locally: run backend on another port and update `NEXT_PUBLIC_API_BASE_URL`.
