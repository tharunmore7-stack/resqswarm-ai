# ResQSwarm AI — Hackathon Demo & Presentation Guide

## 3-Minute Live Demo Script

1. **Command Centre Overview**
   - Open `http://127.0.0.1:5173`.
   - Point out the top KPI cards (Active Emergencies, High-Priority Requests, Relief Supplies, Active Deliveries), the AI Mode indicator (`Demo` or `Google Gemini`), and the Leaflet disaster telemetry map.

2. **Scenario 1 — Flood & Blocked Corridor Avoidance (`SCN-01`)**
   - Click **Brahmaputra Monsoon Flash Flood** in the Emergency Request Form.
   - Click **Run 5-Agent Swarm & Dispatch Relief**.
   - Highlight the **5-Agent Collaboration Output**:
     - Agent 1 flags `CRITICAL` severity.
     - Agent 2 matches available food, water, medicine, and emergency kits.
     - Agent 3 assigns `HIGH` priority with a transparent score breakdown.
     - Agent 4 avoids the submerged `NH-715 Direct River Corridor` (`blocked`) and selects `South Foothill Bypass` while explicitly warning: **`SIMULATED - NOT CONFIRMED SAFE`**.
     - Agent 5 creates the dispatch order and updates warehouse inventory + delivery tracking.

3. **Scenario 2 — Cyclone & Confirmed Open Route (`SCN-02`)**
   - Load **Cyclone Vardha Coastal Storm Surge** and submit.
   - Show how Agent 4 avoids the blocked East Coast Road and routes via the `CONFIRMED_OPEN` inland corridor.

4. **Live Operations: Inventory & Delivery Tracking**
   - Use `+ 200 Restock` in the Inventory panel to replenish medical kits.
   - Change a convoy's status from `Dispatched` → `In Transit` → `Delivered` and show KPI counters and Activity Logs updating in real time.
   - Click **Reset Demo Data** to return cleanly to the initial state for the next judge.
