"""Entry point FastAPI per Daggerheart Dual-Screen Table."""

from pathlib import Path

from fastapi import FastAPI, HTTPException, Query, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse, HTMLResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from app.assets import AssetCategory, AssetManager
from app.models import (
    BackgroundUpdateRequest,
    FearDeltaRequest,
    FearUpdateRequest,
    ModeUpdateRequest,
)
from app.state import StateStore
from app.ws_manager import ClientRole, ConnectionManager

BASE_DIR = Path(__file__).resolve().parent.parent
APP_DIR = Path(__file__).resolve().parent

app = FastAPI(
    title="Daggerheart Dual-Screen Table",
    description="Applicazione locale doppio schermo per sessioni TTRPG Daggerheart.",
    version="0.3.0",
)

app.mount("/static", StaticFiles(directory=APP_DIR / "static"), name="static")
templates = Jinja2Templates(directory=APP_DIR / "templates")

assets = AssetManager(BASE_DIR / "assets")
store = StateStore()
ws_manager = ConnectionManager()


# ---------------------------------------------------------------------------
# Pagine HTML (Console Master e Schermo Giocatori)
# ---------------------------------------------------------------------------


@app.get("/", include_in_schema=False)
async def root() -> RedirectResponse:
    """Reindirizza la root direttamente alla Console Master."""
    return RedirectResponse(url="/gm")


@app.get("/health")
async def health() -> dict[str, str]:
    """Endpoint di controllo stato del server."""
    return {"status": "ok", "app": "daggerheart-table"}


@app.get("/gm", response_class=HTMLResponse)
async def gm_console(request: Request) -> HTMLResponse:
    """Vista privata della Console Master."""
    return templates.TemplateResponse(request, "gm.html")


@app.get("/display", response_class=HTMLResponse)
async def player_display(request: Request) -> HTMLResponse:
    """Vista pulita per lo Schermo Giocatori (secondo monitor)."""
    return templates.TemplateResponse(request, "display.html")


# ---------------------------------------------------------------------------
# File immagine locali (assets/backgrounds, assets/maps, assets/tokens)
# ---------------------------------------------------------------------------


@app.get("/assets/{category}/{filename}")
async def serve_asset(category: AssetCategory, filename: str) -> FileResponse:
    """Serve un'immagine locale validata dalla cartella assets/."""
    file_path = assets.resolve_file(category, filename)
    if file_path is None:
        raise HTTPException(status_code=404, detail="Immagine non trovata.")
    return FileResponse(file_path, headers={"Cache-Control": "no-cache"})


@app.get("/api/assets")
async def list_assets() -> dict[str, list[str]]:
    """Restituisce l'elenco aggiornato di sfondi, mappe e immagini token."""
    return assets.list_all()


# ---------------------------------------------------------------------------
# WebSocket in tempo reale (/ws?role=gm | display)
# ---------------------------------------------------------------------------


@app.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    role: ClientRole = Query(default="display"),
) -> None:
    """Mantiene sincronizzati in tempo reale Console Master e Schermo Giocatori."""
    await ws_manager.connect(websocket, role)
    try:
        await ws_manager.send_state_to_one(websocket, role, store.state)
        await ws_manager.broadcast_presence(store.state)

        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        ws_manager.disconnect(websocket, role)
        await ws_manager.broadcast_presence(store.state)


# ---------------------------------------------------------------------------
# API REST per stato, Punti Paura, cambio vista e sfondo narrativo
# ---------------------------------------------------------------------------


@app.get("/api/state")
async def get_state() -> dict:
    """Restituisce lo stato completo della sessione."""
    return {
        "state": store.state.to_gm_payload(),
        "meta": {
            "display_clients": ws_manager.display_count,
            "gm_clients": ws_manager.gm_count,
        },
    }


@app.put("/api/mode")
async def update_mode(payload: ModeUpdateRequest) -> dict:
    """Cambia rapidamente la vista attiva (fear, narrative o combat)."""
    store.set_mode(payload.mode)
    await ws_manager.broadcast_state(store.state)
    return {"state": store.state.to_gm_payload()}


@app.post("/api/fear/delta")
async def adjust_fear(payload: FearDeltaRequest) -> dict:
    """Aumenta o diminuisce i Punti Paura di un delta intero."""
    store.adjust_fear(payload.delta)
    await ws_manager.broadcast_state(store.state)
    return {"state": store.state.to_gm_payload()}


@app.patch("/api/fear")
async def update_fear(payload: FearUpdateRequest) -> dict:
    """Imposta direttamente valore, visibilità, dimensione o segnalini della Paura."""
    store.update_fear(payload)
    await ws_manager.broadcast_state(store.state)
    return {"state": store.state.to_gm_payload()}


@app.put("/api/background")
async def update_background(payload: BackgroundUpdateRequest) -> dict:
    """Imposta lo sfondo narrativo attivo o torna allo sfondo neutro scuro."""
    if payload.background is not None and not assets.exists("backgrounds", payload.background):
        raise HTTPException(
            status_code=404,
            detail=f"Sfondo '{payload.background}' non trovato in assets/backgrounds/.",
        )

    store.set_background(payload.background)
    await ws_manager.broadcast_state(store.state)
    return {"state": store.state.to_gm_payload()}
