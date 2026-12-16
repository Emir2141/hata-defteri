from fastapi.testclient import TestClient

from app.config import FRONTEND_DIST_DIR


def test_network_info_endpoint(client: TestClient) -> None:
    """Verify /api/network-info returns valid LAN and PC URLs."""
    resp = client.get("/api/network-info")
    assert resp.status_code == 200
    data = resp.json()
    assert isinstance(data["local_ip"], str) and len(data["local_ip"]) > 0
    assert data["pc_url"].startswith("http://localhost:")
    assert data["lan_url"].startswith("http://")
    assert isinstance(data["has_production_bundle"], bool)


def test_unknown_api_route_returns_404_json(client: TestClient) -> None:
    """Ensure unknown /api/* routes return 404 JSON rather than SPA index.html."""
    resp = client.get("/api/olmayan-endpoint")
    assert resp.status_code == 404
    assert "detail" in resp.json()


def test_production_pwa_bundle_served_when_built(client: TestClient) -> None:
    """Verify root, manifest.webmanifest, and sw.js are served when dist exists."""
    if not (FRONTEND_DIST_DIR / "index.html").is_file():
        return

    home = client.get("/")
    assert home.status_code == 200
    assert "text/html" in home.headers.get("content-type", "")

    manifest = client.get("/manifest.webmanifest")
    assert manifest.status_code == 200
    assert "Hata Defteri" in manifest.text

    sw = client.get("/sw.js")
    assert sw.status_code == 200
    assert "hata-defteri-shell-v1" in sw.text


def test_user_gemini_header_is_request_scoped(client: TestClient) -> None:
    """Verify X-Gemini-Api-Key enables gemini mode per request without leaking to next request."""
    resp_with_key = client.get(
        "/api/health",
        headers={"X-Gemini-Api-Key": "AIzaSyTestUserKey123"},
    )
    assert resp_with_key.status_code == 200
    data_with_key = resp_with_key.json()
    assert data_with_key["ai_mode"] == "gemini"
    assert data_with_key["ai_source"] == "user_key"

    resp_without_key = client.get("/api/health")
    assert resp_without_key.status_code == 200
    assert resp_without_key.json()["ai_source"] != "user_key"
