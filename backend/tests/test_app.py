from fastapi.testclient import TestClient

from app.main import app, create_app


client = TestClient(app)


def test_health_returns_ok():
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_hello_returns_message():
    response = client.get("/api/hello")

    assert response.status_code == 200
    assert response.json() == {"message": "hello from FastAPI"}


def test_root_serves_static_frontend_index(tmp_path):
    (tmp_path / "index.html").write_text(
        "<!doctype html><h1>Kanban Studio</h1>",
        encoding="utf-8",
    )
    client = TestClient(create_app(static_dir=tmp_path))

    response = client.get("/")

    assert response.status_code == 200
    assert "text/html" in response.headers["content-type"]
    assert "Kanban Studio" in response.text


def test_frontend_assets_are_served_from_root(tmp_path):
    asset_dir = tmp_path / "_next" / "static"
    asset_dir.mkdir(parents=True)
    (asset_dir / "app.js").write_text("console.log('kanban');", encoding="utf-8")
    client = TestClient(create_app(static_dir=tmp_path))

    response = client.get("/_next/static/app.js")

    assert response.status_code == 200
    assert response.text == "console.log('kanban');"
