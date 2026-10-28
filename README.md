# OUJAI — Web Operational Dashboard (`oujai-web`)

## 1. Project Name and Summary
**`oujai-web`** is the React + TypeScript operational web dashboard for **OUJAI — Hospital Digital Twin**. It provides real-time department monitoring (ER: 10 beds, ICU: 8 beds, General Ward: 12 beds), an interactive Bed Board, an interactive 3D Hospital Floor Map (`Three.js` / `@react-three/fiber`) with an accessible 2D SVG floorplan fallback, patient-flow visualization, emergency notification banners, operational KPI charts (`Recharts`), and 24–72 hour AI bed-demand forecast visualizations.

## 2. Purpose and Responsibilities
- Render real-time bed occupancy and sensor-discrepancy status via WebSockets (`/ws/v1/operations`).
- Provide a toggleable **3D Spatial Floor View** and **2D Fallback Map** color-coded by authoritative `operational_state` (`AVAILABLE`, `OCCUPIED`, `RESERVED`, `CLEANING`, `MAINTENANCE`) with a secondary badge for physical `sensor_state`.
- Display historical KPI analytics (BOR, ALOS, BTT, Transfer Wait) and 24–72h forecast confidence intervals (`Recharts`).
- Enforce role-aware UI controls for `Admin`, `Bed Manager`, `Nurse`, `Doctor`, and `Viewer`.

## 3. Scope and Explicit Exclusions
- **In Scope:** React 18 + TypeScript + Vite SPA, Three.js / `@react-three/fiber` 3D floor view, 2D SVG map fallback, Recharts analytics/forecast views, WebSocket hook, and Vitest unit tests.
- **Explicit Exclusions:** No Unity WebGL builds, no direct MQTT broker connections from the browser (all telemetry enters through `oujai-backend` WebSockets), and no real patient PII.

## 4. Primary Owner and Supporting Contributors
- **Primary Owner:** Member 4 — DS-3: Analytics and Visualization (`<GITHUB_USERNAME_DS3>`)
- **Supporting Contributors:**
  - Member 1 — IT (`<GITHUB_USERNAME_IT>`): REST API & WebSocket client integration, RBAC route guards
  - Member 3 — DS-2 (`<GITHUB_USERNAME_DS2>`): 24–72h Forecast confidence-band chart specification

## 5. Technology Stack and Prerequisites
- Node.js 20 LTS & npm 10+
- React 18.3+, TypeScript 5.4+, Vite 5.x
- Three.js, `@react-three/fiber`, `@react-three/drei`
- Recharts 2.12+
- Vitest & React Testing Library

## 6. Installation and Setup Instructions
```bash
git clone https://github.com/oujai/oujai-web.git
cd oujai-web
cp .env.example .env
npm install
```

## 7. Required Environment Variables
See [`.env.example`](./.env.example):
- `VITE_API_BASE_URL`: URL of `oujai-backend` REST API (default: `http://localhost:8000/api/v1`)
- `VITE_WS_URL`: URL of `oujai-backend` WebSocket endpoint (default: `ws://localhost:8000/ws/v1/operations`)
- `VITE_DEFAULT_MAP_MODE`: `3D` or `2D` (automatically falls back to `2D` if WebGL is unavailable)

## 8. Exact Commands to Run the Repository Locally
```bash
npm run dev
```

## 9. Expected Successful Startup Result
Vite starts the development server on `http://localhost:5173`, rendering the 30-bed Hospital Digital Twin dashboard with department summary cards, the 3D/2D floor map toggle, and KPI/Forecast tabs.

## 10. Testing Commands and Expected Results
```bash
npm run test
```
Expected result: Vitest executes component and state-mapping tests in `tests/` and exits with `0`.

## 11. Folder Structure
```text
oujai-web/
├── .env.example                    # Proposed template environment variables
├── .gitignore                      # Node/Vite ignore rules
├── README.md                       # Repository documentation
├── package.json                    # Dependencies and scripts (Proposed template)
├── tsconfig.json                   # TypeScript configuration
├── src/
│   ├── components/
│   │   └── BedStatusBadge.tsx      # Distinguishes operational_state vs sensor_state
│   ├── features/
│   │   ├── map3d/
│   │   │   └── FloorMapView.tsx    # Three.js 3D floor view with automatic 2D SVG fallback
│   │   └── analytics/
│   │       └── ForecastChart.tsx   # Recharts 24-72h demand forecast + baseline chart
│   ├── hooks/
│   │   └── useOperationsSocket.ts  # WebSocket subscription hook
│   ├── pages/
│   │   └── DashboardPage.tsx       # Unified 9-feature dashboard view
│   ├── services/
│   │   └── apiClient.ts            # REST API client for oujai-backend
│   └── types/
│       └── oujai.ts                # Shared TypeScript interfaces matching oujai-docs
└── tests/
    └── bedColorMapping.test.ts     # Unit test for state color & discrepancy badges
```

## 12. Interfaces Consumed by This Repository
- Consumes REST `/api/v1/*` and WebSocket `/ws/v1/operations` defined in `oujai-docs/contracts/INTERFACE_CONTRACTS.md`.

## 13. Dependencies on Other OUJAI Repositories
- [`oujai-docs`](https://github.com/oujai/oujai-docs): TypeScript models in `src/types/oujai.ts` mirror the canonical interface contracts.
- [`oujai-backend`](https://github.com/oujai/oujai-backend): Provides live bed state, alerts, KPI metrics, and forecast endpoints.

## 14. How to Contribute
Create a branch `feat/<id>-<slug>`, ensure `npm run build` and `npm run test` pass, and request review from Member 4 (DS-3).

## 15. Troubleshooting
- **3D Canvas shows WebGL context warning on headless/integrated GPU:** Click the **2D Floorplan Fallback** toggle in the top-right toolbar or set `VITE_DEFAULT_MAP_MODE=2D` in `.env`.

## 16. Security and Synthetic-Data Requirements
Display the mandatory banner `"Synthetic Hospital Digital Twin — Academic Evaluation Only (No Real Patient Data)"` in the dashboard footer and on the 24–72h Forecast view.

## 17. Definition of Done
- [x] Supports all 30 beds across ER (10), ICU (8), and GW (12).
- [x] Provides both 3D Three.js view and 2D SVG fallback.
- [x] Visually separates authoritative operational state from sensor discrepancy signals.

## 18. Related Repositories
- Central Contracts: [`oujai-docs`](https://github.com/oujai/oujai-docs)
- Backend API: [`oujai-backend`](https://github.com/oujai/oujai-backend)
- Mobile App: [`oujai-mobile`](https://github.com/oujai/oujai-mobile)
