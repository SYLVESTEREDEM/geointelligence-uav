from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .config import Settings
from .database import Base, build_database
from . import models, schemas


def create_app(database_url: str | None = None) -> FastAPI:
    settings = Settings()
    engine, SessionLocal = build_database(database_url or settings.database_url)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        Base.metadata.create_all(bind=engine)
        yield
        engine.dispose()

    app = FastAPI(
        title=settings.app_name,
        version="0.1.0",
        description="Research platform for UAV-supported groundwater and environmental intelligence.",
        lifespan=lifespan,
    )
    app.state.engine = engine
    app.state.session_local = SessionLocal

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    def db_dep():
        db = SessionLocal()
        try:
            yield db
        finally:
            db.close()

    @app.get("/health", tags=["system"])
    def health():
        return {"status": "ok", "service": "geointelligence-uav-api", "version": "0.1.0"}

    prefix = settings.api_v1_prefix

    @app.post(f"{prefix}/projects", response_model=schemas.ProjectRead, status_code=201, tags=["projects"])
    def create_project(payload: schemas.ProjectCreate, db: Session = Depends(db_dep)):
        item = models.Project(**payload.model_dump())
        db.add(item)
        db.commit()
        db.refresh(item)
        return item

    @app.get(f"{prefix}/projects", response_model=list[schemas.ProjectRead], tags=["projects"])
    def list_projects(db: Session = Depends(db_dep)):
        return db.scalars(select(models.Project).order_by(models.Project.created_at.desc())).all()

    @app.post(f"{prefix}/sites", response_model=schemas.SiteRead, status_code=201, tags=["sites"])
    def create_site(payload: schemas.SiteCreate, db: Session = Depends(db_dep)):
        if not db.get(models.Project, payload.project_id):
            raise HTTPException(404, "Project not found")
        item = models.Site(**payload.model_dump())
        db.add(item)
        db.commit()
        db.refresh(item)
        return item

    @app.get(f"{prefix}/sites", response_model=list[schemas.SiteRead], tags=["sites"])
    def list_sites(project_id: str | None = None, db: Session = Depends(db_dep)):
        query = select(models.Site).order_by(models.Site.created_at.desc())
        if project_id:
            query = query.where(models.Site.project_id == project_id)
        return db.scalars(query).all()

    @app.post(f"{prefix}/missions", response_model=schemas.MissionRead, status_code=201, tags=["missions"])
    def create_mission(payload: schemas.MissionCreate, db: Session = Depends(db_dep)):
        if not db.get(models.Project, payload.project_id):
            raise HTTPException(404, "Project not found")
        if payload.site_id:
            site = db.get(models.Site, payload.site_id)
            if not site or site.project_id != payload.project_id:
                raise HTTPException(400, "Site must exist and belong to the selected project")
        item = models.Mission(**payload.model_dump())
        db.add(item)
        db.commit()
        db.refresh(item)
        return item

    @app.get(f"{prefix}/missions", response_model=list[schemas.MissionRead], tags=["missions"])
    def list_missions(project_id: str | None = None, db: Session = Depends(db_dep)):
        query = select(models.Mission).order_by(models.Mission.created_at.desc())
        if project_id:
            query = query.where(models.Mission.project_id == project_id)
        return db.scalars(query).all()

    @app.post(f"{prefix}/observations", response_model=schemas.ObservationRead, status_code=201, tags=["observations"])
    def create_observation(payload: schemas.ObservationCreate, db: Session = Depends(db_dep)):
        if not db.get(models.Project, payload.project_id):
            raise HTTPException(404, "Project not found")
        if payload.site_id:
            site = db.get(models.Site, payload.site_id)
            if not site or site.project_id != payload.project_id:
                raise HTTPException(400, "Site must exist and belong to the selected project")
        if payload.mission_id:
            mission = db.get(models.Mission, payload.mission_id)
            if not mission or mission.project_id != payload.project_id:
                raise HTTPException(400, "Mission must exist and belong to the selected project")
        values = payload.model_dump()
        values["metadata_json"] = values.pop("metadata")
        item = models.Observation(**values)
        db.add(item)
        db.commit()
        db.refresh(item)
        return item

    @app.get(f"{prefix}/observations", response_model=list[schemas.ObservationRead], tags=["observations"])
    def list_observations(project_id: str | None = None, db: Session = Depends(db_dep)):
        query = select(models.Observation).order_by(models.Observation.observed_at.desc())
        if project_id:
            query = query.where(models.Observation.project_id == project_id)
        return db.scalars(query).all()

    @app.get(f"{prefix}/dashboard/summary", response_model=schemas.DashboardSummary, tags=["dashboard"])
    def dashboard_summary(db: Session = Depends(db_dep)):
        count = lambda model: db.scalar(select(func.count()).select_from(model)) or 0
        validated = db.scalar(
            select(func.count()).select_from(models.Observation).where(
                models.Observation.quality_status == "validated"
            )
        ) or 0
        return schemas.DashboardSummary(
            projects=count(models.Project),
            sites=count(models.Site),
            missions=count(models.Mission),
            observations=count(models.Observation),
            validated_observations=validated,
        )

    return app


app = create_app()
