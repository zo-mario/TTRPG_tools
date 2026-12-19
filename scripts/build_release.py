"""Compila il pacchetto portabile (zero dipendenze) e crea lo .zip per la distribuzione.

Uso:
    python scripts/build_release.py

Output generati in `dist/`:
    - dist/DaggerheartTable/              (cartella portabile pronta all'uso)
    - dist/DaggerheartTable-Windows.zip   (archivio pronto da inviare o caricare su GitHub Releases)
"""

import platform
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DIST_DIR = ROOT_DIR / "dist"
BUNDLE_DIR = DIST_DIR / "DaggerheartTable"

PORTABLE_README = """DAGGERHEART DUAL-SCREEN TABLE — VERSIONE PORTABILE
===================================================

Non serve installare Python, Docker o altre dipendenze!

COME AVVIARE:
1. Estrai TUTTA questa cartella (non avviare l'eseguibile dentro lo .zip).
2. Fai doppio clic su "DaggerheartTable.exe".
   - Se Windows mostra l'avviso SmartScreen la prima volta, clicca
     "Ulteriori informazioni" -> "Esegui comunque".
3. Si aprirà automaticamente la Console Master nel browser.
4. Clicca "Apri Finestra Giocatori" in alto a destra, sposta la nuova
   finestra sul secondo monitor e premi F11 per lo schermo intero.

DOVE METTERE LE IMMAGINI:
- Sfondi narrativi    -> assets/backgrounds/ (o sottocartella campagna)
- Mappe combattimento -> assets/maps/
- Immagini token      -> assets/tokens/
- Immagini ostacoli   -> assets/props/
(Formati supportati: PNG, JPG, JPEG, WEBP, GIF, AVIF. Non serve riavviare.)

PER CHIUDERE TUTTO:
- Clicca il pulsante rosso "Termina sessione" nella Console Master
  (salva automaticamente lo stato in data/session_state.json e spegne tutto).
"""


def _platform_label() -> str:
    system = platform.system().lower()
    if system == "windows":
        return "Windows"
    if system == "darwin":
        return "macOS"
    return "Linux"


def main() -> None:
    print("[1/3] Compilazione eseguibile con PyInstaller...")
    cmd = [
        sys.executable,
        "-m",
        "PyInstaller",
        "--clean",
        "--noconfirm",
        str(ROOT_DIR / "DaggerheartTable.spec"),
    ]
    subprocess.run(cmd, cwd=ROOT_DIR, check=True)

    print("[2/3] Preparazione cartelle assets/, data/ e LEGGIMI.txt...")
    for rel_dir in ("assets/backgrounds", "assets/maps", "assets/tokens", "assets/props", "data"):
        target = BUNDLE_DIR / rel_dir
        target.mkdir(parents=True, exist_ok=True)
        (target / ".gitkeep").write_text("", encoding="utf-8")

    (BUNDLE_DIR / "LEGGIMI.txt").write_text(PORTABLE_README, encoding="utf-8")

    zip_name = f"DaggerheartTable-{_platform_label()}.zip"
    zip_path = DIST_DIR / zip_name
    if zip_path.exists():
        zip_path.unlink()

    print(f"[3/3] Creazione archivio portabile {zip_path.name}...")
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for file_path in sorted(BUNDLE_DIR.rglob("*")):
            if file_path.is_file():
                arcname = Path("DaggerheartTable") / file_path.relative_to(BUNDLE_DIR)
                zf.write(file_path, arcname)

    size_mb = zip_path.stat().st_size / (1024 * 1024)
    print(f"Fatto! Archivio pronto: {zip_path} ({size_mb:.1f} MB)")


if __name__ == "__main__":
    main()
