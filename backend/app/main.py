"""Hata Defteri FastAPI ana uygulaması."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.config import FRONTEND_DIST_DIR, UPLOADS_DIR
from app.db.schema import init_db
from app.routers import health, mistakes, reviews, socratic, taxonomy, users, yks
from app.services.ai_client import reset_request_gemini_api_key, set_request_gemini_api_key


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Uygulama başlangıcında yükleme klasörünü ve veritabanını hazırlar."""
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    init_db()
    yield


app = FastAPI(
    title="Hata Defteri API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def bind_user_gemini_key(request: Request, call_next):
    """İstek başlığındaki isteğe bağlı X-Gemini-Api-Key değerini yalnızca o istek süresince etkinleştirir."""
    token = set_request_gemini_api_key(request.headers.get("X-Gemini-Api-Key"))
    try:
        return await call_next(request)
    finally:
        reset_request_gemini_api_key(token)

UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

app.include_router(health.router)
app.include_router(users.router)
app.include_router(taxonomy.router)
app.include_router(mistakes.router)
app.include_router(yks.router)
app.include_router(socratic.router)
app.include_router(reviews.router)
app.include_router(reviews.analytics_router)

if (FRONTEND_DIST_DIR / "index.html").is_file():
    assets_dir = FRONTEND_DIST_DIR / "assets"
    icons_dir = FRONTEND_DIST_DIR / "icons"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="frontend-assets")
    if icons_dir.is_dir():
        app.mount("/icons", StaticFiles(directory=str(icons_dir)), name="frontend-icons")

    _dist_root = FRONTEND_DIST_DIR.resolve()

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        """Derlenmiş React/PWA arayüzünü ve SPA rotalarını tek sunucudan sunar."""
        if (
            full_path == "api"
            or full_path.startswith("api/")
            or full_path == "uploads"
            or full_path.startswith("uploads/")
        ):
            raise HTTPException(status_code=404, detail="Kaynak bulunamadı.")

        clean_rel = full_path.lstrip("/")
        if clean_rel:
            candidate = (_dist_root / clean_rel).resolve()
            try:
                candidate.relative_to(_dist_root)
            except ValueError as exc:
                raise HTTPException(status_code=404, detail="Geçersiz yol.") from exc

            if candidate.is_file():
                if candidate.name.endswith(".webmanifest"):
                    return FileResponse(candidate, media_type="application/manifest+json")
                if candidate.name == "sw.js":
                    return FileResponse(
                        candidate,
                        media_type="application/javascript",
                        headers={"Cache-Control": "no-cache"},
                    )
                return FileResponse(candidate)

        index_file = Path(_dist_root / "index.html")
        if index_file.is_file():
            return FileResponse(index_file)
        raise HTTPException(status_code=404, detail="Arayüz derlemesi bulunamadı.")
