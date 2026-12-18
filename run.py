"""Avvio rapido con singolo comando per Daggerheart Dual-Screen Table.

Uso:
    python run.py
Opzioni tramite variabili d'ambiente:
    DH_HOST (default: 127.0.0.1)
    DH_PORT (default: 8000)
"""

import os

import uvicorn


def main() -> None:
    host = os.getenv("DH_HOST", "127.0.0.1")
    port = int(os.getenv("DH_PORT", "8000"))

    print("=" * 56)
    print("  Daggerheart Dual-Screen Table")
    print(f"  Console Master    : http://{host}:{port}/gm")
    print(f"  Schermo Giocatori : http://{host}:{port}/display")
    print("  Premi CTRL+C per arrestare il server.")
    print("=" * 56)

    uvicorn.run("app.main:app", host=host, port=port, reload=False)


if __name__ == "__main__":
    main()
