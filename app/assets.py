"""Scansione sicura delle cartelle locali assets/ (backgrounds, maps, tokens)."""

from pathlib import Path
from typing import Literal

AssetCategory = Literal["backgrounds", "maps", "tokens"]

ALLOWED_EXTENSIONS: frozenset[str] = frozenset({".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"})
VALID_CATEGORIES: tuple[AssetCategory, ...] = ("backgrounds", "maps", "tokens")


class AssetManager:
    """Gestisce l'elenco e la risoluzione sicura dei file immagine locali."""

    def __init__(self, assets_root: Path) -> None:
        self.assets_root = assets_root.resolve()
        self.ensure_directories()

    def ensure_directories(self) -> None:
        """Crea le sottocartelle assets/ se non esistono già."""
        for category in VALID_CATEGORIES:
            (self.assets_root / category).mkdir(parents=True, exist_ok=True)

    def list_category(self, category: AssetCategory) -> list[str]:
        """Restituisce l'elenco ordinato dei file immagine validi in una categoria."""
        folder = self.assets_root / category
        if not folder.is_dir():
            return []

        files = [
            entry.name
            for entry in folder.iterdir()
            if entry.is_file() and entry.suffix.lower() in ALLOWED_EXTENSIONS
        ]
        return sorted(files, key=str.casefold)

    def list_all(self) -> dict[str, list[str]]:
        """Scansiona tutte le cartelle asset senza cache (rileva nuovi file al volo)."""
        return {
            category: self.list_category(category)
            for category in VALID_CATEGORIES
        }

    def resolve_file(self, category: AssetCategory, filename: str) -> Path | None:
        """Risolve in modo sicuro il percorso di un file asset, bloccando path traversal."""
        if not filename or "/" in filename or "\\" in filename or filename in {".", ".."}:
            return None

        category_dir = (self.assets_root / category).resolve()
        candidate = (category_dir / filename).resolve()

        # Verifica che il file resti strettamente dentro la cartella prevista
        if candidate.parent != category_dir:
            return None
        if not candidate.is_file():
            return None
        if candidate.suffix.lower() not in ALLOWED_EXTENSIONS:
            return None

        return candidate

    def exists(self, category: AssetCategory, filename: str) -> bool:
        """Controlla se il file immagine esiste ed è valido nella categoria indicata."""
        return self.resolve_file(category, filename) is not None
