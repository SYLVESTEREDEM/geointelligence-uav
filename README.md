# GEOINTELLIGENCE UAV v0.1

An open-source, local-first platform for UAV-supported environmental and groundwater intelligence.

## What is included

- FastAPI REST API with automatic OpenAPI documentation.
- SQLAlchemy 2 data layer.
- SQLite local database; PostgreSQL-compatible configuration.
- Projects, survey sites, missions and observations.
- Input validation and basic summary metrics.
- React + TypeScript + Vite dashboard.
- Earth-observation command-center interface inspired by geospatial operations, spectral analysis and hydrogeology workbenches: visual modes for True color, Spectral, Terrain and Hydrology, an intelligence dock, evidence rail and mission timeline.
- Interactive real-Earth 3D digital-twin preview using bundled Natural Earth 1:10m country geometry, with painterly terrain styling, atmosphere, interpreted aquifer surface, boreholes, surface water and UAV flight-path layers.
- Globe orbit and near-surface zoom, plus a Pick section mode that returns latitude/longitude bounds, approximate area and attaches the chosen section to a new investigation.
- Pytest API tests.
- Docker Compose for local API development.

> v0.1 is a research-software foundation. It does not control a real aircraft, perform validated groundwater prediction, or certify sensor measurements. Do not use its outputs as engineering or environmental decisions without independent validation.

## Requirements

- Windows 10/11
- Python 3.11 or 3.12
- Node.js 20 LTS or newer
- Git
- VS Code

## 1. Open the repository

Extract the ZIP, then open the `geointelligence-uav-v0.1` folder in VS Code.

## 2. Start the backend (PowerShell)

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -e ".[dev]"
Copy-Item .env.example .env
uvicorn app.main:app --reload
```

If PowerShell blocks activation, run:
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

API: http://127.0.0.1:8000  
Swagger documentation: http://127.0.0.1:8000/docs  
Health check: http://127.0.0.1:8000/health

The local SQLite database is created automatically at `backend/geointelligence.db`.

## 3. Start the frontend (second VS Code terminal)

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

The dashboard opens on the **Digital twin** workspace. The globe uses bundled Natural Earth country boundaries, so the real continents remain available without map-tile credentials or remote imagery. Use orbit drag and the mouse wheel to rotate and zoom toward the surface. Switch between **True color**, **Spectral**, **Terrain** and **Hydrology** to inspect the local visual treatment, then activate **Pick section** and click-drag a visible region to create an investigation box; the selected bounds and area are appended to the project description. The environmental evidence overlays remain local illustrative demo data until real survey datasets are ingested. This is not surveyed geology and does not claim that UAV imagery directly detects groundwater.

The bundled `countries-10m.json` asset is redistributed through the `world-atlas` package from [Natural Earth](https://www.naturalearthdata.com/) data. See the package licence and attribution in `frontend/node_modules/world-atlas` during development.

## 4. Run backend tests

From the `backend` directory, with its virtual environment activated:

```powershell
pytest
```

## 5. Useful API routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/health` | Health status |
| POST / GET | `/api/v1/projects` | Create/list projects |
| POST / GET | `/api/v1/sites` | Create/list survey sites |
| POST / GET | `/api/v1/missions` | Create/list missions |
| POST / GET | `/api/v1/observations` | Create/list observations |
| GET | `/api/v1/dashboard/summary` | Dashboard counts |

All create endpoints return the created database record. IDs are UUID strings.

## Data model

- **Project** has many Sites and Missions.
- **Site** belongs to a Project and has coordinates.
- **Mission** belongs to a Project and optionally references a Site.
- **Observation** belongs to a Project and optionally references a Site and Mission.

Observation types in v0.1: `groundwater_level`, `soil_moisture`, `air_temperature`, `surface_temperature`, `rainfall`, `water_quality`, `other`.

Units are stored explicitly as text. The API does not silently convert units. Record the measurement method and source in the metadata field.

## Database configuration

The default is SQLite. To use PostgreSQL, set `DATABASE_URL` in `backend/.env`, for example:

```env
DATABASE_URL=postgresql+psycopg://geointelligence:change-me@localhost:5432/geointelligence
```

Install the PostgreSQL driver with:
```powershell
pip install "psycopg[binary]"
```

PostGIS-specific geometry columns and spatial indexes are planned for a later migration. v0.1 stores latitude/longitude as numeric columns and is not yet a PostGIS implementation.

## Open-source policy

The project is released under the MIT License. Before adding external datasets, models, maps, imagery or code, check their licence and attribution requirements. Do not commit private credentials, restricted datasets or personal information.

## Engineering roadmap

1. v0.1: project/site/mission/observation foundation.
2. v0.2: file ingestion, dataset registry, geospatial metadata and map layers.
3. v0.3: RGB image processing and reproducible AI inference.
4. v0.4: groundwater time-series analysis and uncertainty reporting.
5. v0.5: 3D digital twin and LiDAR pipeline.
6. v0.6: PX4/MAVLink/ROS 2 integration, initially simulation-only.

## Contribution and evidence

Use feature branches, meaningful commits, issues and pull requests. Record design decisions, experiments, model versions, evaluation protocols and your individual contributions. Open-source publication alone does not establish Global Talent eligibility; external recognition, adoption and independently validated impact matter.
