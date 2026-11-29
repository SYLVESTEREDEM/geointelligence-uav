from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from .models import MissionStatus


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=4000)


class ProjectRead(ORMModel):
    id: str
    name: str
    description: str | None
    created_at: datetime


class SiteCreate(BaseModel):
    project_id: str
    name: str = Field(min_length=2, max_length=160)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    elevation_m: float | None = None
    description: str | None = None


class SiteRead(ORMModel):
    id: str
    project_id: str
    name: str
    latitude: float
    longitude: float
    elevation_m: float | None
    description: str | None
    created_at: datetime


class MissionCreate(BaseModel):
    project_id: str
    site_id: str | None = None
    name: str = Field(min_length=2, max_length=160)
    status: MissionStatus = MissionStatus.planned
    planned_at: datetime | None = None
    notes: str | None = None


class MissionRead(ORMModel):
    id: str
    project_id: str
    site_id: str | None
    name: str
    status: MissionStatus
    planned_at: datetime | None
    notes: str | None
    created_at: datetime


ObservationType = Literal[
    "groundwater_level", "soil_moisture", "air_temperature",
    "surface_temperature", "rainfall", "water_quality", "other"
]


class ObservationCreate(BaseModel):
    project_id: str
    site_id: str | None = None
    mission_id: str | None = None
    observation_type: ObservationType
    value: float
    unit: str = Field(min_length=1, max_length=32)
    observed_at: datetime
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    source: str = Field(default="manual", max_length=80)
    quality_status: Literal["unverified", "checked", "validated", "rejected"] = "unverified"
    metadata: dict[str, Any] = Field(default_factory=dict)

    @model_validator(mode="after")
    def coordinates_must_be_a_pair(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("latitude and longitude must either both be supplied or both be omitted")
        return self


class ObservationRead(ORMModel):
    id: str
    project_id: str
    site_id: str | None
    mission_id: str | None
    observation_type: str
    value: float
    unit: str
    observed_at: datetime
    latitude: float | None
    longitude: float | None
    source: str
    quality_status: str
    metadata: dict[str, Any] = Field(validation_alias="metadata_json")
    created_at: datetime


class DashboardSummary(BaseModel):
    projects: int
    sites: int
    missions: int
    observations: int
    validated_observations: int
