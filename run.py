"""Avvio rapido con singolo comando per Daggerheart Dual-Screen Table.

Uso:
    python run.py                # Avvia il server e apre automaticamente /gm
    python run.py --no-browser   # Avvia solo il server senza aprire il browser
    python run.py --open-display # Apre anche /display oltre a /gm

Variabili d'ambiente opzionali:
    DH_HOST (default: 127.0.0.1)
    DH_PORT (default: 8000)
    DH_NO_BROWSER=1
"""

import argparse
import json
import os
import threading
import time
import urllib.error
import urllib.request
import webbrowser

import uvicorn

from app.main import app


def _server_is_running(base_url: str) -> bool:
    """Verifica se l'app Daggerheart sta già rispondendo sull'indirizzo configurato."""
    try:
        with urllib.request.urlopen(f"{base_url}/health", timeout=0.6) as response:
            if response.status != 200:
                return False
            data = json.loads(response.read().decode("utf-8"))
            return data.get("app") == "daggerheart-table"
    except (OSError, urllib.error.URLError, ValueError):
        return False


def _open_browser_when_ready(base_url: str, open_display: bool) -> None:
    """Attende che il server sia pronto su /health, poi apre la Console Master."""
    deadline = time.monotonic() + 15.0
    while time.monotonic() < deadline:
        if _server_is_running(base_url):
            webbrowser.open(f"{base_url}/gm")
            if open_display:
                time.sleep(0.4)
                webbrowser.open(f"{base_url}/display")
            return
        time.sleep(0.25)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Avvia Daggerheart Dual-Screen Table.")
    parser.add_argument(
        "--host",
        default=os.getenv("DH_HOST", "127.0.0.1"),
        help="Indirizzo di ascolto (default: 127.0.0.1)",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=int(os.getenv("DH_PORT", "8000")),
        help="Porta HTTP locale (default: 8000)",
    )
    parser.add_argument(
        "--no-browser",
        action="store_true",
        default=os.getenv("DH_NO_BROWSER", "").lower() in {"1", "true", "yes"},
        help="Non aprire automaticamente la finestra della Console Master.",
    )
    parser.add_argument(
        "--open-display",
        action="store_true",
        help="Apre automaticamente anche lo Schermo Giocatori (/display).",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    base_url = f"http://{args.host}:{args.port}"

    # Se il server è già avviato in un'altra finestra, riapre solo la Console Master
    if _server_is_running(base_url):
        print(f"Daggerheart Table è già attivo su {base_url}.")
        if not args.no_browser:
            print("Apro la Console Master nel browser...")
            webbrowser.open(f"{base_url}/gm")
            if args.open_display:
                webbrowser.open(f"{base_url}/display")
        return

    print("=" * 58)
    print("  Daggerheart Dual-Screen Table")
    print(f"  Console Master    : {base_url}/gm")
    print(f"  Schermo Giocatori : {base_url}/display")
    print("  Usa 'Termina sessione' dalla Console o CTRL+C per uscire.")
    print("=" * 58)

    config = uvicorn.Config(app, host=args.host, port=args.port, reload=False)
    server = uvicorn.Server(config)

    def _graceful_shutdown() -> None:
        server.should_exit = True
        # Safety net: se un client tiene aperto un socket, chiude comunque il processo
        timer = threading.Timer(1.5, lambda: os._exit(0))
        timer.daemon = True
        timer.start()

    app.state.on_shutdown = _graceful_shutdown

    if not args.no_browser:
        threading.Thread(
            target=_open_browser_when_ready,
            args=(base_url, args.open_display),
            daemon=True,
        ).start()

    server.run()


if __name__ == "__main__":
    main()
