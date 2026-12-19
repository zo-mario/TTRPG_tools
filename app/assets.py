"""Scansione sicura delle cartelle locali assets/ con supporto sottocartelle per campagna.

Categorie supportate:
    - backgrounds  (assets/backgrounds/)
    - maps         (assets/maps/)
    - tokens       (assets/tokens/)
    - props        (assets/props/)  -> immagini per ostacoli e oggetti interagibili

Struttura sottocartelle (sezioni):
    - file in radice:            "taverna.jpg"          (sezione Generali)
    - file in sottocartella:     "sablewood/cripta.png" (sezione campagna/gruppo "sablewood")
    - (predisposto anche `builtin/` per asset inclusi in futuro)
"""

import re
from pathlib import Path
from typing import Literal

AssetCategory = Literal["backgrounds", "maps", "tokens", "props"]

ALLOWED_EXTENSIONS: frozenset[str] = frozenset(
    {".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"}
)
VALID_CATEGORIES: tuple[AssetCategory, ...] = ("backgrounds", "maps", "tokens", "props")
_SAFE_SLUG_RE = re.compile(r"[^a-z0-9_-]+")


def slugify_section(name: str) -> str:
    """Trasforma il nome di una campagna/sezione in un nome cartella sicuro e leggibile."""
    cleaned = name.strip().lower().replace(" ", "_")
    cleaned = _SAFE_SLUG_RE.sub("_", cleaned).strip("_-")
    return cleaned[:40] or "campagna"


class AssetManager:
    """Gestisce l'elenco (anche in sottocartelle) e la risoluzione sicura degli asset."""

    def __init__(self, assets_root: Path) -> None:
        self.assets_root = assets_root.resolve()
        self.ensure_directories()

    def ensure_directories(self) -> None:
        """Crea le cartelle principali assets/ se non esistono già."""
        for category in VALID_CATEGORIES:
            (self.assets_root / category).mkdir(parents=True, exist_ok=True)

    def ensure_section_directories(self, section: str) -> str:
        """Crea le sottocartelle di una campagna/sezione in tutte le categorie asset."""
        slug = slugify_section(section)
        for category in VALID_CATEGORIES:
            (self.assets_root / category / slug).mkdir(parents=True, exist_ok=True)
        return slug

    def list_category(self, category: AssetCategory) -> list[str]:
        """Restituisce i percorsi relativi POSIX dei file immagine (radice + 1 livello sottocartelle)."""
        folder = self.assets_root / category
        if not folder.is_dir():
            return []

        results: list[str] = []

        # 1. File nella radice della categoria (sezione "Generali")
        for entry in folder.iterdir():
            if entry.is_file() and not entry.name.startswith("."):
                if entry.suffix.lower() in ALLOWED_EXTENSIONS:
                    results.append(entry.name)

        # 2. File dentro sottocartelle di primo livello (sezioni / campagne)
        for subdir in folder.iterdir():
            if subdir.is_dir() and not subdir.name.startswith("."):
                for entry in subdir.iterdir():
                    if entry.is_file() and not entry.name.startswith("."):
                        if entry.suffix.lower() in ALLOWED_EXTENSIONS:
                            results.append(f"{subdir.name}/{entry.name}")

        return sorted(results, key=str.casefold)

    def list_sections(self, category: AssetCategory) -> list[str]:
        """Restituisce i nomi delle sottocartelle esistenti in una categoria."""
        folder = self.assets_root / category
        if not folder.is_dir():
            return []

        sections = [
            entry.name
            for entry in folder.iterdir()
            if entry.is_dir() and not entry.name.startswith(".")
        ]
        return sorted(sections, key=str.casefold)

    def list_all(self) -> dict:
        """Scansiona tutte le categorie e le rispettive sottocartelle senza cache."""
        payload: dict = {
            category: self.list_category(category) for category in VALID_CATEGORIES
        }
        sections_by_cat = {
            category: self.list_sections(category) for category in VALID_CATEGORIES
        }
        all_sections = sorted(
            {sec for sec_list in sections_by_cat.values() for sec in sec_list},
            key=str.casefold,
        )
        payload["sections"] = sections_by_cat
        payload["all_sections"] = all_sections
        return payload

    def resolve_file(self, category: AssetCategory, relative_path: str) -> Path | None:
        """Risolve in modo sicuro un file (radice o 1 sottocartella), bloccando path traversal."""
        if not relative_path or "\\" in relative_path:
            return None

        parts = relative_path.split("/")
        # Consente solo "file.ext" oppure "sezione/file.ext"
        if len(parts) not in {1, 2}:
            return None
        for part in parts:
            if not part or part in {".", ".."} or part.startswith("."):
                return None

        category_dir = (self.assets_root / category).resolve()
        candidate = (category_dir.joinpath(*parts)).resolve()

        # Verifica stretta che il file resti dentro category_dir
        try:
            rel = candidate.relative_to(category_dir)
        except ValueError:
            return None

        if len(rel.parts) not in {1, 2}:
            return None
        if not candidate.is_file():
            return None
        if candidate.suffix.lower() not in ALLOWED_EXTENSIONS:
            return None

        return candidate

    def exists(self, category: AssetCategory, relative_path: str) -> bool:
        """Controlla se l'asset esiste ed è valido nella categoria indicata."""
        return self.resolve_file(category, relative_path) is not None
