# ResQSwarm AI — System Architecture & Multi-Agent Design

## Overview

ResQSwarm AI coordinates disaster relief logistics through five sequential, specialized Python agent modules orchestrated by FastAPI. Each agent enriches the operational state and passes structured context downstream.

## 5-Agent Swarm Pipeline

```
Emergency Request
       │
       ▼
1. Disaster Monitoring Agent  ──► Identifies affected zones, hazards, severity
       │
       ▼
2. Supply Management Agent    ──► Matches food/water/medicine/kits vs stock, flags shortages
       │
       ▼
3. Emergency Priority Agent   ──► Scores urgency (0-100) & assigns HIGH / MEDIUM / LOW
       │
       ▼
4. Route Planning Agent       ──► Filters out 'blocked' routes, flags simulated corridors
       │
       ▼
5. Logistics Coordinator Agent ──► Combines all outputs, creates delivery order & action plan
```

## Safety & Accuracy Guardrails

1. **Blocked Route Avoidance**: `RoutePlanningAgent` strictly excludes any corridor marked `status: "blocked"`.
2. **Unverified Route Transparency**: Any corridor marked `unverified` or dynamically synthesized for custom coordinates is explicitly labelled `SIMULATED - NOT CONFIRMED SAFE`.
3. **No Secret Exposure**: `GEMINI_API_KEY` is read exclusively in the backend (`backend/config.py`) and never sent to the frontend.
4. **Deterministic Demo Mode**: When `GEMINI_API_KEY` is missing or an API call fails, `backend/agents/gemini_client.py` seamlessly executes deterministic domain-grounded fallback logic and reports `ai_mode: "demo"`.
