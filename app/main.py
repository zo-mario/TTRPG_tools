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
    MapScaleUpdateRequest,
    MapUpdateRequest,
    ModeUpdateRequest,
    RulerUpdateRequest,
    TokenCreateRequest,
    TokenUpdateRequest,
)
from app.state import StateStore
from app.ws_manager import ClientRole, ConnectionManager

BASE_DIR = Path(__file__).resolve().parent.parent
APP_DIR = Path(__file__).resolve().parent
DEFAULT_ASSETS_DIR = BASE_DIR / "assets"
DEFAULT_STATE_FILE = BASE_DIR / "data" / "session_state.json"


def create_app(
    assets_dir: Path | None = None,
    state_file: Path | None = None,
) -> FastAPI:
    """Costruisce l'istanza FastAPI con percorsi configurabili (utile anche per i test)."""
    resolved_assets = assets_dir or DEFAULT_ASSETS_DIR
    resolved_state = state_file or DEFAULT_STATE_FILE

    application = FastAPI(
        title="Daggerheart Dual-Screen Table",
        description="Applicazione locale doppio schermo per sessioni TTRPG Daggerheart.",
        version="1.0.0",
    )

    application.mount("/static", StaticFiles(directory=APP_DIR / "static"), name="static")
    templates = Jinja2Templates(directory=APP_DIR / "templates")

    assets = AssetManager(resolved_assets)
    store = StateStore(storage_path=resolved_state)
    store.reconcile_assets(assets)
    ws_manager = ConnectionManager()

    # -----------------------------------------------------------------------
    # Pagine HTML (Console Master e Schermo Giocatori)
    # -----------------------------------------------------------------------

    @application.get("/", include_in_schema=False)
    async def root() -> RedirectResponse:
        """Reindirizza la root direttamente alla Console Master."""
        return RedirectResponse(url="/gm")

    @application.get("/health")
    async def health() -> dict[str, str]:
        """Endpoint di controllo stato del server."""
        return {"status": "ok", "app": "daggerheart-table"}

    @application.get("/gm", response_class=HTMLResponse)
    async def gm_console(request: Request) -> HTMLResponse:
        """Vista privata della Console Master."""
        return templates.TemplateResponse(request, "gm.html")

    @application.get("/display", response_class=HTMLResponse)
    async def player_display(request: Request) -> HTMLResponse:
        """Vista pulita per lo Schermo Giocatori (secondo monitor)."""
        return templates.TemplateResponse(request, "display.html")

    # -----------------------------------------------------------------------
    # File immagine locali (assets/backgrounds, assets/maps, assets/tokens)
    # -----------------------------------------------------------------------

    @application.get("/assets/{category}/{filename}")
    async def serve_asset(category: AssetCategory, filename: str) -> FileResponse:
        """Serve un'immagine locale validata dalla cartella assets/."""
        file_path = assets.resolve_file(category, filename)
        if file_path is None:
            raise HTTPException(status_code=404, detail="Immagine non trovata.")
        return FileResponse(file_path, headers={"Cache-Control": "no-cache"})

    @application.get("/api/assets")
    async def list_assets() -> dict[str, list[str]]:
        """Restituisce l'elenco aggiornato di sfondi, mappe e immagini token."""
        return assets.list_all()

    # -----------------------------------------------------------------------
    # WebSocket in tempo reale (/ws?role=gm | display)
    # -----------------------------------------------------------------------

    @application.websocket("/ws")
    async def websocket_endpoint(
        websocket: WebSocket,
        role: ClientRole = Query(default="display"),
    ) -> None:
        """Mantiene sincronizzati in tempo reale Console Master e Schermo Giocatori."""
        await ws_manager.connect(websocket, role)
        try:
            await ws_manager.send_state_to_one(websocket, role, store.state)
            await ws_manager.broadcast_presence(store.state, exclude=websocket)

            while True:
                await websocket.receive_text()
        except WebSocketDisconnect:
            pass
        finally:
            ws_manager.disconnect(websocket, role)
            await ws_manager.broadcast_presence(store.state)

    # -----------------------------------------------------------------------
    # API REST: stato, modalità, Punti Paura, sfondo narrativo
    # -----------------------------------------------------------------------

    @application.get("/api/state")
    async def get_state() -> dict:
        """Restituisce lo stato completo della sessione."""
        return {
            "state": store.state.to_gm_payload(),
            "meta": {
                "display_clients": ws_manager.display_count,
                "gm_clients": ws_manager.gm_count,
            },
        }

    @application.put("/api/mode")
    async def update_mode(payload: ModeUpdateRequest) -> dict:
        """Cambia rapidamente la vista attiva (fear, narrative o combat)."""
        store.set_mode(payload.mode)
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.post("/api/fear/delta")
    async def adjust_fear(payload: FearDeltaRequest) -> dict:
        """Aumenta o diminuisce i Punti Paura di un delta intero."""
        store.adjust_fear(payload.delta)
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.patch("/api/fear")
    async def update_fear(payload: FearUpdateRequest) -> dict:
        """Imposta direttamente valore, visibilità, dimensione o segnalini della Paura."""
        store.update_fear(payload)
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.put("/api/background")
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

    # -----------------------------------------------------------------------
    # API REST: Mappa combattimento e gestione Token
    # -----------------------------------------------------------------------

    @application.put("/api/map")
    async def update_combat_map(payload: MapUpdateRequest) -> dict:
        """Imposta la mappa di combattimento attiva o torna all'area neutra."""
        if payload.combat_map is not None and not assets.exists("maps", payload.combat_map):
            raise HTTPException(
                status_code=404,
                detail=f"Mappa '{payload.combat_map}' non trovata in assets/maps/.",
            )

        store.set_combat_map(payload.combat_map)
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.patch("/api/map/scale")
    async def update_map_scale(payload: MapScaleUpdateRequest) -> dict:
        """Imposta larghezza stimata e unità di misura della mappa per il righello."""
        store.update_map_scale(payload)
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.put("/api/ruler")
    async def update_ruler(payload: RulerUpdateRequest) -> dict:
        """Imposta o rimuove la misurazione di distanza attiva sulla mappa."""
        store.set_ruler(payload.ruler)
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.post("/api/tokens", status_code=201)
    async def create_token(payload: TokenCreateRequest) -> dict:
        """Aggiunge un nuovo token sulla mappa di combattimento."""
        if payload.image is not None and not assets.exists("tokens", payload.image):
            raise HTTPException(
                status_code=404,
                detail=f"Immagine token '{payload.image}' non trovata in assets/tokens/.",
            )

        token = store.add_token(payload)
        await ws_manager.broadcast_state(store.state)
        return {"token": token.model_dump(), "state": store.state.to_gm_payload()}

    @application.patch("/api/tokens/{token_id}")
    async def patch_token(token_id: str, payload: TokenUpdateRequest) -> dict:
        """Aggiorna posizione normalizzata, visibilità o aspetto di un token."""
        if payload.image is not None and not assets.exists("tokens", payload.image):
            raise HTTPException(
                status_code=404,
                detail=f"Immagine token '{payload.image}' non trovata in assets/tokens/.",
            )

        token = store.update_token(token_id, payload)
        if token is None:
            raise HTTPException(status_code=404, detail="Token non trovato.")

        await ws_manager.broadcast_state(store.state)
        return {"token": token.model_dump(), "state": store.state.to_gm_payload()}

    @application.delete("/api/tokens/{token_id}")
    async def delete_token(token_id: str) -> dict:
        """Rimuove un singolo token dalla mappa."""
        removed = store.remove_token(token_id)
        if not removed:
            raise HTTPException(status_code=404, detail="Token non trovato.")

        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.delete("/api/tokens")
    async def clear_all_tokens() -> dict:
        """Rimuove tutti i token dalla mappa."""
        store.clear_tokens()
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    return application


app = create_app()
