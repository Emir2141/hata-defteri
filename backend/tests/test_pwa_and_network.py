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
