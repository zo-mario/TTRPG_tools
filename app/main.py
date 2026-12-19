"""Entry point FastAPI per Daggerheart Dual-Screen Table."""

import asyncio
import json
import os
import signal
import sys
import threading
from collections.abc import Callable
from pathlib import Path

from fastapi import (
    FastAPI,
    File,
    Form,
    HTTPException,
    Query,
    Request,
    UploadFile,
    WebSocket,
    WebSocketDisconnect,
)
from fastapi.responses import FileResponse, HTMLResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import ValidationError

from app.assets import AssetCategory, AssetManager
from app.campaigns import CampaignStore
from app.models import (
    AssetSectionCreateRequest,
    BackgroundUpdateRequest,
    CampaignCreateRequest,
    FearDeltaRequest,
    FearUpdateRequest,
    GameSystemUpdateRequest,
    InitiativeEntryCreateRequest,
    InitiativeEntryUpdateRequest,
    InitiativeFromTokenRequest,
    InitiativeImportRequest,
    InitiativeSettingsUpdateRequest,
    MapOptionsUpdateRequest,
    MapScaleUpdateRequest,
    MapUpdateRequest,
    MaskCreateRequest,
    MaskUpdateRequest,
    ModeUpdateRequest,
    PropCreateRequest,
    PropUpdateRequest,
    RulerUpdateRequest,
    ScenarioLoadRequest,
    ScenarioSaveRequest,
    TokenCreateRequest,
    TokenUpdateRequest,
)
from app.state import StateStore
from app.systems import list_systems
from app.ws_manager import ClientRole, ConnectionManager


def _resolve_runtime_paths() -> tuple[Path, Path]:
    """Risolve (base_dir, app_dir) sia da sorgente Python sia da eseguibile PyInstaller."""
    if getattr(sys, "frozen", False):
        bundle_root = Path(getattr(sys, "_MEIPASS", Path(sys.executable).resolve().parent))
        exe_dir = Path(sys.executable).resolve().parent
        return exe_dir, bundle_root / "app"

    app_dir = Path(__file__).resolve().parent
    return app_dir.parent, app_dir


BASE_DIR, APP_DIR = _resolve_runtime_paths()
DEFAULT_ASSETS_DIR = BASE_DIR / "assets"
DEFAULT_BUILTIN_ASSETS_DIR = APP_DIR / "builtin_assets"
DEFAULT_STATE_FILE = BASE_DIR / "data" / "session_state.json"


def _default_process_shutdown() -> None:
    """Termina in modo pulito il processo server locale (con fallback garantito)."""
    try:
        os.kill(os.getpid(), signal.SIGINT)
    except Exception:
        pass
    timer = threading.Timer(1.5, lambda: os._exit(0))
    timer.daemon = True
    timer.start()


def create_app(
    assets_dir: Path | None = None,
    state_file: Path | None = None,
    campaigns_file: Path | None = None,
    on_shutdown: Callable[[], None] | None = None,
    builtin_assets_dir: Path | None = DEFAULT_BUILTIN_ASSETS_DIR,
) -> FastAPI:
    """Costruisce l'istanza FastAPI con percorsi e callback configurabili."""
    resolved_assets = assets_dir or DEFAULT_ASSETS_DIR
    resolved_state = state_file or DEFAULT_STATE_FILE
    resolved_campaigns = campaigns_file or (resolved_state.parent / "campaigns.json")

    application = FastAPI(
        title="Daggerheart Dual-Screen Table",
        description="Applicazione locale doppio schermo per sessioni TTRPG Daggerheart.",
        version="2.0.0",
    )
    application.state.on_shutdown = on_shutdown

    application.mount("/static", StaticFiles(directory=APP_DIR / "static"), name="static")
    templates = Jinja2Templates(directory=APP_DIR / "templates")

    assets = AssetManager(resolved_assets, builtin_root=builtin_assets_dir)
    store = StateStore(storage_path=resolved_state)
    store.reconcile_assets(assets)

    campaigns = CampaignStore(
        storage_path=resolved_campaigns,
        assets=assets,
        bootstrap_state=store.state,
    )
    campaigns.resolve_active_id(store.state)
    store.set_on_save(campaigns.sync_active_state)

    ws_manager = ConnectionManager()

    # -----------------------------------------------------------------------
    # Pagine HTML (Console Master e Schermo Giocatori)
    # -----------------------------------------------------------------------

    @application.get("/", include_in_schema=False)
    async def root() -> RedirectResponse:
        return RedirectResponse(url="/gm")

    @application.get("/health")
    async def health() -> dict[str, str]:
        return {"status": "ok", "app": "daggerheart-table"}

    @application.get("/gm", response_class=HTMLResponse)
    async def gm_console(request: Request) -> HTMLResponse:
        return templates.TemplateResponse(request, "gm.html")

    @application.get("/display", response_class=HTMLResponse)
    async def player_display(request: Request) -> HTMLResponse:
        return templates.TemplateResponse(request, "display.html")

    # -----------------------------------------------------------------------
    # Spegnimento controllato della sessione e del server
    # -----------------------------------------------------------------------

    @application.post("/api/shutdown")
    async def shutdown_app() -> dict[str, str]:
        store.save()
        await ws_manager.broadcast_shutdown()

        callback = application.state.on_shutdown or _default_process_shutdown
        loop = asyncio.get_running_loop()
        loop.call_later(0.25, callback)
        return {"status": "shutting_down"}

    # -----------------------------------------------------------------------
    # Asset locali (supporta radice e sottocartelle per campagna + props)
    # -----------------------------------------------------------------------

    @application.get("/assets/{category}/{asset_path:path}")
    async def serve_asset(category: AssetCategory, asset_path: str) -> FileResponse:
        """Serve un'immagine locale validata (in radice o in una sottocartella)."""
        file_path = assets.resolve_file(category, asset_path)
        if file_path is None:
            raise HTTPException(status_code=404, detail="Immagine non trovata.")
        return FileResponse(file_path, headers={"Cache-Control": "no-cache"})

    @application.get("/api/assets")
    async def list_assets() -> dict:
        """Restituisce elenco completo di sfondi, mappe, token, props e sottocartelle."""
        return assets.list_all()

    @application.post("/api/assets/sections", status_code=201)
    async def create_asset_section(payload: AssetSectionCreateRequest) -> dict:
        """Crea una nuova sottocartella di asset (es. per una campagna o un capitolo)."""
        slug = assets.ensure_section_directories(payload.name)
        return {"section": slug, "assets": assets.list_all()}

    @application.post("/api/assets/upload", status_code=201)
    async def upload_assets(
        category: AssetCategory = Form(...),
        section: str = Form(default=""),
        files: list[UploadFile] = File(...),
    ) -> dict:
        """Carica una o più immagini direttamente dall'app in assets/<category>/[section]/."""
        if not files:
            raise HTTPException(status_code=400, detail="Nessun file selezionato.")

        uploaded: list[str] = []
        errors: list[str] = []

        for upload in files:
            filename = upload.filename or ""
            content = await upload.read()
            try:
                saved_rel = assets.save_upload(
                    category=category,
                    original_filename=filename,
                    content=content,
                    section=section,
                )
                uploaded.append(saved_rel)
            except ValueError as exc:
                errors.append(str(exc))

        if not uploaded:
            raise HTTPException(
                status_code=400,
                detail=errors[0] if errors else "Nessun file immagine valido caricato.",
            )

        return {
            "uploaded": uploaded,
            "errors": errors,
            "assets": assets.list_all(),
        }

    @application.delete("/api/assets/{category}/{asset_path:path}")
    async def delete_asset(category: AssetCategory, asset_path: str) -> dict:
        """Elimina un file immagine caricato localmente e riconcilia lo stato attivo."""
        if assets.is_builtin(asset_path):
            raise HTTPException(
                status_code=403,
                detail="Gli asset base inclusi nell'app sono protetti e non possono essere eliminati.",
            )
        if not assets.delete_file(category, asset_path):
            raise HTTPException(status_code=404, detail="Immagine non trovata.")
        store.reconcile_assets(assets)
        await ws_manager.broadcast_state(store.state)
        return {"assets": assets.list_all(), "state": store.state.to_gm_payload()}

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
                raw_text = await websocket.receive_text()
                if role != "gm":
                    continue

                try:
                    msg = json.loads(raw_text)
                except ValueError:
                    continue

                if not isinstance(msg, dict):
                    continue

                msg_type = msg.get("type")
                if msg_type == "token_move":
                    token_id = msg.get("id")
                    if not isinstance(token_id, str):
                        continue
                    try:
                        move_payload = TokenUpdateRequest(
                            x=msg.get("x"),
                            y=msg.get("y"),
                            persist=bool(msg.get("persist", False)),
                        )
                    except ValidationError:
                        continue
                    token = store.update_token(token_id, move_payload)
                    if token is not None:
                        await ws_manager.broadcast_token_move(token, exclude_gm=websocket)
                elif msg_type == "prop_move":
                    prop_id = msg.get("id")
                    if not isinstance(prop_id, str):
                        continue
                    try:
                        prop_payload = PropUpdateRequest(
                            x=msg.get("x"),
                            y=msg.get("y"),
                            persist=bool(msg.get("persist", False)),
                        )
                    except ValidationError:
                        continue
                    prop = store.update_prop(prop_id, prop_payload)
                    if prop is not None:
                        await ws_manager.broadcast_prop_move(prop, exclude_gm=websocket)
                elif msg_type == "ruler_move":
                    try:
                        ruler_payload = RulerUpdateRequest(ruler=msg.get("ruler"))
                    except ValidationError:
                        continue
                    store.set_ruler(ruler_payload.ruler)
                    await ws_manager.broadcast_ruler_move(
                        store.state.ruler, exclude_gm=websocket
                    )
        except WebSocketDisconnect:
            pass
        finally:
            ws_manager.disconnect(websocket, role)
            await ws_manager.broadcast_presence(store.state)

    # -----------------------------------------------------------------------
    # API REST: stato, modalità, Paura, sfondo, mappa, scala, righello
    # -----------------------------------------------------------------------

    @application.get("/api/systems")
    async def get_systems() -> dict:
        """Restituisce il catalogo dei sistemi di gioco registrati (Daggerheart, D&D 5e, ecc.)."""
        return {"systems": list_systems()}

    @application.put("/api/system")
    async def update_game_system(payload: GameSystemUpdateRequest) -> dict:
        """Cambia il sistema di gioco della campagna attiva."""
        store.set_game_system(payload.game_system)
        await ws_manager.broadcast_state(store.state)
        return {
            "state": store.state.to_gm_payload(),
            "campaigns": campaigns.list_summary(store.state.active_campaign_id),
        }

    @application.get("/api/state")
    async def get_state() -> dict:
        return {
            "state": store.state.to_gm_payload(),
            "meta": {
                "display_clients": ws_manager.display_count,
                "gm_clients": ws_manager.gm_count,
            },
        }

    @application.put("/api/mode")
    async def update_mode(payload: ModeUpdateRequest) -> dict:
        store.set_mode(payload.mode)
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.post("/api/fear/delta")
    async def adjust_fear(payload: FearDeltaRequest) -> dict:
        store.adjust_fear(payload.delta)
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.patch("/api/fear")
    async def update_fear(payload: FearUpdateRequest) -> dict:
        store.update_fear(payload)
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.put("/api/background")
    async def update_background(payload: BackgroundUpdateRequest) -> dict:
        if payload.background is not None and not assets.exists("backgrounds", payload.background):
            raise HTTPException(
                status_code=404,
                detail=f"Sfondo '{payload.background}' non trovato in assets/backgrounds/.",
            )
        store.set_background(payload.background)
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.put("/api/map")
    async def update_combat_map(payload: MapUpdateRequest) -> dict:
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
        try:
            store.update_map_scale(payload)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.patch("/api/map/options")
    async def update_map_options(payload: MapOptionsUpdateRequest) -> dict:
        if payload.show_token_names is not None:
            store.set_show_token_names(payload.show_token_names)
        if payload.show_prop_names is not None:
            store.set_show_prop_names(payload.show_prop_names)
        if payload.show_grid is not None:
            store.set_show_grid(payload.show_grid)
        if payload.snap_to_grid is not None:
            store.set_snap_to_grid(payload.snap_to_grid)
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    # -----------------------------------------------------------------------
    # API REST: Tracker Iniziativa e Round (D&D 5e e sistemi a turni)
    # -----------------------------------------------------------------------

    @application.patch("/api/initiative")
    async def update_initiative(payload: InitiativeSettingsUpdateRequest) -> dict:
        store.update_initiative_settings(payload)
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.post("/api/initiative/entries", status_code=201)
    async def create_initiative_entry(payload: InitiativeEntryCreateRequest) -> dict:
        entry = store.add_initiative_entry(payload)
        await ws_manager.broadcast_state(store.state)
        return {"entry": entry.model_dump(), "state": store.state.to_gm_payload()}

    @application.patch("/api/initiative/entries/{entry_id}")
    async def patch_initiative_entry(
        entry_id: str, payload: InitiativeEntryUpdateRequest
    ) -> dict:
        entry = store.update_initiative_entry(entry_id, payload)
        if entry is None:
            raise HTTPException(status_code=404, detail="Voce iniziativa non trovata.")
        await ws_manager.broadcast_state(store.state)
        return {"entry": entry.model_dump(), "state": store.state.to_gm_payload()}

    @application.delete("/api/initiative/entries/{entry_id}")
    async def delete_initiative_entry(entry_id: str) -> dict:
        if not store.remove_initiative_entry(entry_id):
            raise HTTPException(status_code=404, detail="Voce iniziativa non trovata.")
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.delete("/api/initiative/entries")
    async def clear_initiative_entries() -> dict:
        store.clear_initiative()
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.post("/api/initiative/import-tokens")
    async def import_initiative_tokens(
        payload: InitiativeImportRequest = InitiativeImportRequest(),
    ) -> dict:
        store.import_tokens_to_initiative(roll_enemies=payload.roll_enemies)
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.post("/api/initiative/from-token/{token_id}", status_code=201)
    async def add_token_to_initiative(
        token_id: str,
        payload: InitiativeFromTokenRequest = InitiativeFromTokenRequest(),
    ) -> dict:
        entry = store.add_token_to_initiative(
            token_id=token_id,
            initiative=payload.initiative,
            roll=payload.roll,
        )
        if entry is None:
            raise HTTPException(status_code=404, detail="Token non trovato.")
        await ws_manager.broadcast_state(store.state)
        return {"entry": entry.model_dump(), "state": store.state.to_gm_payload()}

    @application.post("/api/initiative/sort")
    async def sort_initiative_entries() -> dict:
        store.sort_initiative()
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.post("/api/initiative/next")
    async def next_initiative_turn() -> dict:
        store.step_initiative(1)
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.post("/api/initiative/prev")
    async def prev_initiative_turn() -> dict:
        store.step_initiative(-1)
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.put("/api/ruler")
    async def update_ruler(payload: RulerUpdateRequest) -> dict:
        store.set_ruler(payload.ruler)
        await ws_manager.broadcast_ruler_move(store.state.ruler)
        return {"ruler": store.state.ruler.model_dump() if store.state.ruler else None}

    # -----------------------------------------------------------------------
    # API REST: Token
    # -----------------------------------------------------------------------

    @application.post("/api/tokens", status_code=201)
    async def create_token(payload: TokenCreateRequest) -> dict:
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
        if payload.image is not None and not assets.exists("tokens", payload.image):
            raise HTTPException(
                status_code=404,
                detail=f"Immagine token '{payload.image}' non trovata in assets/tokens/.",
            )
        token = store.update_token(token_id, payload)
        if token is None:
            raise HTTPException(status_code=404, detail="Token non trovato.")

        if payload.is_position_only():
            await ws_manager.broadcast_token_move(token)
        else:
            await ws_manager.broadcast_state(store.state)
        return {"token": token.model_dump()}

    @application.delete("/api/tokens/{token_id}")
    async def delete_token(token_id: str) -> dict:
        if not store.remove_token(token_id):
            raise HTTPException(status_code=404, detail="Token non trovato.")
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.delete("/api/tokens")
    async def clear_all_tokens() -> dict:
        store.clear_tokens()
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    # -----------------------------------------------------------------------
    # API REST: Ostacoli e Oggetti interagibili (MapProp)
    # -----------------------------------------------------------------------

    @application.post("/api/props", status_code=201)
    async def create_prop(payload: PropCreateRequest) -> dict:
        if payload.image is not None and not assets.exists("props", payload.image):
            raise HTTPException(
                status_code=404,
                detail=f"Immagine oggetto '{payload.image}' non trovata in assets/props/.",
            )
        prop = store.add_prop(payload)
        await ws_manager.broadcast_state(store.state)
        return {"prop": prop.model_dump(), "state": store.state.to_gm_payload()}

    @application.patch("/api/props/{prop_id}")
    async def patch_prop(prop_id: str, payload: PropUpdateRequest) -> dict:
        if payload.image is not None and not assets.exists("props", payload.image):
            raise HTTPException(
                status_code=404,
                detail=f"Immagine oggetto '{payload.image}' non trovata in assets/props/.",
            )
        prop = store.update_prop(prop_id, payload)
        if prop is None:
            raise HTTPException(status_code=404, detail="Oggetto non trovato.")

        if payload.is_position_only():
            await ws_manager.broadcast_prop_move(prop)
        else:
            await ws_manager.broadcast_state(store.state)
        return {"prop": prop.model_dump()}

    @application.delete("/api/props/{prop_id}")
    async def delete_prop(prop_id: str) -> dict:
        if not store.remove_prop(prop_id):
            raise HTTPException(status_code=404, detail="Oggetto non trovato.")
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.delete("/api/props")
    async def clear_all_props() -> dict:
        store.clear_props()
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    # -----------------------------------------------------------------------
    # API REST: Aree mascherate (MapMask)
    # -----------------------------------------------------------------------

    @application.post("/api/masks", status_code=201)
    async def create_mask(payload: MaskCreateRequest) -> dict:
        mask = store.add_mask(payload)
        await ws_manager.broadcast_state(store.state)
        return {"mask": mask.model_dump(), "state": store.state.to_gm_payload()}

    @application.patch("/api/masks/{mask_id}")
    async def patch_mask(mask_id: str, payload: MaskUpdateRequest) -> dict:
        mask = store.update_mask(mask_id, payload)
        if mask is None:
            raise HTTPException(status_code=404, detail="Area mascherata non trovata.")
        await ws_manager.broadcast_state(store.state)
        return {"mask": mask.model_dump(), "state": store.state.to_gm_payload()}

    @application.post("/api/masks/reveal-all")
    async def reveal_all_masks() -> dict:
        store.set_all_masks_revealed(True)
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.post("/api/masks/cover-all")
    async def cover_all_masks() -> dict:
        store.set_all_masks_revealed(False)
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.delete("/api/masks/{mask_id}")
    async def delete_mask(mask_id: str) -> dict:
        if not store.remove_mask(mask_id):
            raise HTTPException(status_code=404, detail="Area mascherata non trovata.")
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    @application.delete("/api/masks")
    async def clear_all_masks() -> dict:
        store.clear_masks()
        await ws_manager.broadcast_state(store.state)
        return {"state": store.state.to_gm_payload()}

    # -----------------------------------------------------------------------
    # API REST: Campagne salvate e Scenari salvati
    # -----------------------------------------------------------------------

    @application.get("/api/campaigns")
    async def list_campaigns() -> dict:
        return campaigns.list_summary(store.state.active_campaign_id)

    @application.post("/api/campaigns", status_code=201)
    async def create_campaign(payload: CampaignCreateRequest) -> dict:
        campaign = campaigns.create_campaign(
            name=payload.name,
            current_state=store.state,
            copy_current=payload.copy_current,
            game_system=payload.game_system,
        )
        store.replace_state(campaign.state.model_copy(deep=True))
        store.reconcile_assets(assets)
        await ws_manager.broadcast_state(store.state)
        return {
            "campaign": {"id": campaign.id, "name": campaign.name},
            "campaigns": campaigns.list_summary(store.state.active_campaign_id),
            "assets": assets.list_all(),
            "state": store.state.to_gm_payload(),
        }

    @application.post("/api/campaigns/{campaign_id}/select")
    async def select_campaign(campaign_id: str) -> dict:
        restored = campaigns.switch_campaign(store.state, campaign_id)
        if restored is None:
            raise HTTPException(status_code=404, detail="Campagna non trovata.")
        store.replace_state(restored)
        store.reconcile_assets(assets)
        await ws_manager.broadcast_state(store.state)
        return {
            "campaigns": campaigns.list_summary(store.state.active_campaign_id),
            "state": store.state.to_gm_payload(),
        }

    @application.delete("/api/campaigns/{campaign_id}")
    async def delete_campaign(campaign_id: str) -> dict:
        removed, next_state = campaigns.delete_campaign(campaign_id, store.state)
        if not removed:
            raise HTTPException(
                status_code=400,
                detail="Impossibile eliminare la campagna (non trovata o unica rimasta).",
            )
        if next_state is not None:
            store.replace_state(next_state)
            store.reconcile_assets(assets)
            await ws_manager.broadcast_state(store.state)
        return {
            "campaigns": campaigns.list_summary(store.state.active_campaign_id),
            "state": store.state.to_gm_payload(),
        }

    @application.post("/api/campaigns/{campaign_id}/scenarios", status_code=201)
    async def save_scenario(campaign_id: str, payload: ScenarioSaveRequest) -> dict:
        scenario = campaigns.save_scenario(
            campaign_id=campaign_id,
            name=payload.name,
            state=store.state,
            overwrite_id=payload.overwrite_id,
        )
        if scenario is None:
            raise HTTPException(status_code=404, detail="Campagna non trovata.")
        return {
            "scenario": scenario.model_dump(),
            "campaigns": campaigns.list_summary(store.state.active_campaign_id),
        }

    @application.post("/api/campaigns/{campaign_id}/scenarios/{scenario_id}/load")
    async def load_scenario(
        campaign_id: str,
        scenario_id: str,
        payload: ScenarioLoadRequest,
    ) -> dict:
        next_state = campaigns.load_scenario(
            campaign_id=campaign_id,
            scenario_id=scenario_id,
            current_state=store.state,
            keep_pcs=payload.keep_pcs,
        )
        if next_state is None:
            raise HTTPException(status_code=404, detail="Scenario non trovato.")
        store.replace_state(next_state)
        store.reconcile_assets(assets)
        await ws_manager.broadcast_state(store.state)
        return {
            "campaigns": campaigns.list_summary(store.state.active_campaign_id),
            "state": store.state.to_gm_payload(),
        }

    @application.delete("/api/campaigns/{campaign_id}/scenarios/{scenario_id}")
    async def delete_scenario(campaign_id: str, scenario_id: str) -> dict:
        if not campaigns.delete_scenario(campaign_id, scenario_id):
            raise HTTPException(status_code=404, detail="Scenario non trovato.")
        return {"campaigns": campaigns.list_summary(store.state.active_campaign_id)}

    return application


app = create_app()
