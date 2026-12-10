# ResQSwarm AI — Autonomous Emergency Response & Supply Chain Logistics Swarm

ResQSwarm AI is a full-stack hackathon MVP that coordinates disaster relief operations using **five specialized AI agents** powered by Google Gemini (with a deterministic Demo Mode fallback when `GEMINI_API_KEY` is not set).

## Features

- **Five Collaborating AI Agents** (`backend/agents/`):
  1. **Disaster Monitoring Agent** (`disaster_monitoring.py`) — Analyses disaster reports, identifies affected zones, and assesses severity (`CRITICAL`, `HIGH`, `MODERATE`, `LOW`).
  2. **Supply Management Agent** (`supply_management.py`) — Tracks food, water, medicine, and emergency kits, flags shortages and low-stock alerts, and matches warehouse inventory to requests.
  3. **Emergency Priority Agent** (`emergency_priority.py`) — Assigns `HIGH`, `MEDIUM`, or `LOW` priority with a transparent triage score and rationale.
  4. **Route Planning Agent** (`route_planning.py`) — Evaluates supply corridors, avoids routes marked `blocked`, recommends alternatives, and explicitly labels unverified/synthetic corridors as **`SIMULATED - NOT CONFIRMED SAFE`**.
  5. **Logistics Coordinator Agent** (`logistics_coordinator.py`) — Synthesizes all four agent outputs into a unified relief order, assigns supplies, updates delivery status, and produces a combined action plan.
- **Interactive Command Centre Dashboard** (`frontend/`):
  - KPI telemetry cards (Active Emergencies, High-Priority Requests, Relief Supplies, Active Deliveries).
  - Interactive **Leaflet + OpenStreetMap** map showing disaster zones, supply hubs, open routes, blocked routes, and simulated corridors.
  - Emergency request submission with 4 pre-loaded realistic disaster scenarios plus custom coordinate entry.
  - Live 5-agent collaboration trace, inventory stock chart & restock controls, convoy delivery status tracking, and command centre activity logs.

## Project Structure

```text
ResQSwarm AI/
├── backend/
│   ├── agents/
│   │   ├── __init__.py
│   │   ├── gemini_client.py
│   │   ├── disaster_monitoring.py
│   │   ├── supply_management.py
│   │   ├── emergency_priority.py
│   │   ├── route_planning.py
│   │   └── logistics_coordinator.py
│   ├── tests/
│   │   └── test_api.py
│   ├── config.py
│   ├── main.py
│   ├── models.py
│   ├── requirements.txt
│   └── storage.py
├── data/
│   ├── disasters.json
│   ├── inventory.json
│   ├── routes.json
│   ├── requests.json
│   ├── deliveries.json
│   └── activity_logs.json
├── docs/
│   ├── ARCHITECTURE.md
│   └── DEMO_GUIDE.md
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── .env.example
├── .gitignore
└── README.md
```

## Setup & Installation

### 1. Environment Configuration

Copy `.env.example` to `backend/.env` (or project root `.env`):

```bash
copy .env.example backend\.env
```

- To use **Google Gemini AI**, set `GEMINI_API_KEY=your_actual_key` in `.env`.
- Leave `GEMINI_API_KEY=` blank to run in **Demo Mode** (deterministic sample agent responses, zero external API calls required).

### 2. Backend Setup (Python + FastAPI)

```bash
python -m venv backend/.venv
# Windows PowerShell:
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
# macOS/Linux:
# backend/.venv/bin/python -m pip install -r backend/requirements.txt
```

Start the FastAPI backend:

```bash
# Windows PowerShell:
backend\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
# macOS/Linux:
# backend/.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

Backend API docs will be available at `http://127.0.0.1:8000/docs`.

### 3. Frontend Setup (React + Vite + Tailwind + Leaflet)

```bash
cd frontend
npm install
npm run dev
```

Open the dashboard at `http://127.0.0.1:5173`.

## Running Automated Tests

```bash
backend\.venv\Scripts\python.exe -m pytest backend\tests -v
```

## Documentation

- [Architecture & Agent Pipeline](docs/ARCHITECTURE.md)
- [3-Minute Hackathon Demo Guide](docs/DEMO_GUIDE.md)
