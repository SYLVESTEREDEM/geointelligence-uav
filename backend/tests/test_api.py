import pytest
from fastapi.testclient import TestClient

from app.main import create_app


@pytest.fixture
def client(tmp_path):
    db_path = tmp_path / "test.db"
    app = create_app(f"sqlite:///{db_path.as_posix()}")
    with TestClient(app) as test_client:
        yield test_client


def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_create_project_and_site(client):
    project = client.post("/api/v1/projects", json={"name": "Dee Catchment Study"})
    assert project.status_code == 201
    project_id = project.json()["id"]

    site = client.post("/api/v1/sites", json={
        "project_id": project_id,
        "name": "Monitoring Point A",
        "latitude": 53.2,
        "longitude": -3.0
    })
    assert site.status_code == 201
    assert site.json()["name"] == "Monitoring Point A"


def test_reject_invalid_coordinates(client):
    project = client.post("/api/v1/projects", json={"name": "Test Project"}).json()
    response = client.post("/api/v1/sites", json={
        "project_id": project["id"], "name": "Bad Site",
        "latitude": 120, "longitude": -3
    })
    assert response.status_code == 422


def test_observation_and_summary(client):
    project = client.post("/api/v1/projects", json={"name": "Groundwater Study"}).json()
    response = client.post("/api/v1/observations", json={
        "project_id": project["id"],
        "observation_type": "groundwater_level",
        "value": 12.4,
        "unit": "m_bgl",
        "observed_at": "2026-11-28T10:00:00Z",
        "quality_status": "validated",
        "metadata": {"method": "manual dip meter"}
    })
    assert response.status_code == 201
    assert response.json()["metadata"]["method"] == "manual dip meter"

    summary = client.get("/api/v1/dashboard/summary").json()
    assert summary["projects"] == 1
    assert summary["observations"] == 1
    assert summary["validated_observations"] == 1


def test_site_must_belong_to_project(client):
    p1 = client.post("/api/v1/projects", json={"name": "Project One"}).json()
    p2 = client.post("/api/v1/projects", json={"name": "Project Two"}).json()
    site = client.post("/api/v1/sites", json={
        "project_id": p1["id"], "name": "Site One", "latitude": 51, "longitude": 0
    }).json()
    response = client.post("/api/v1/missions", json={
        "project_id": p2["id"], "site_id": site["id"], "name": "Cross-project mission"
    })
    assert response.status_code == 400
