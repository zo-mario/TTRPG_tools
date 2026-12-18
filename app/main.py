"""Entry point FastAPI per Daggerheart Dual-Screen Table."""

from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

BASE_DIR = Path(__file__).resolve().parent.parent
APP_DIR = Path(__file__).resolve().parent

app = FastAPI(
    title="Daggerheart Dual-Screen Table",
    description="Applicazione locale doppio schermo per sessioni TTRPG Daggerheart.",
    version="0.1.0",
)

app.mount("/static", StaticFiles(directory=APP_DIR / "static"), name="static")
templates = Jinja2Templates(directory=APP_DIR / "templates")


@app.get("/", include_in_schema=False)
async def root() -> RedirectResponse:
    """Reindirizza la root direttamente alla console del Master."""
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
