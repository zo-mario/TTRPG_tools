"""Scansione sicura delle cartelle locali assets/ + pack integrato app/builtin_assets/.

Categorie supportate:
    - backgrounds  (assets/backgrounds/  + app/builtin_assets/backgrounds/)
    - maps         (assets/maps/         + app/builtin_assets/maps/)
    - tokens       (assets/tokens/       + app/builtin_assets/tokens/)
    - props        (assets/props/        + app/builtin_assets/props/)

Struttura sottocartelle (sezioni):
    - file in radice:            "taverna.jpg"              (sezione Generali)
    - file inclusi nell'app:     "base/taverna_notturna.svg" (sezione Base protetta)
    - file in sottocartella:     "sablewood/cripta.png"     (sezione campagna/gruppo)
"""

import os
import re
from pathlib import Path
from typing import Literal

AssetCategory = Literal["backgrounds", "maps", "tokens", "props"]

ALLOWED_EXTENSIONS: frozenset[str] = frozenset(
    {".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"}
)
# Gli SVG sono consentiti solo per gli asset fidati inclusi nell'app (mai per upload utente)
BUILTIN_EXTENSIONS: frozenset[str] = ALLOWED_EXTENSIONS | {".svg"}
BUILTIN_SECTION: str = "base"
VALID_CATEGORIES: tuple[AssetCategory, ...] = ("backgrounds", "maps", "tokens", "props")
MAX_UPLOAD_BYTES = 25 * 1024 * 1024  # 25 MB per file immagine

# Scala tattica preimpostata e bloccata per le mappe base (allineamento esatto alla griglia 5 ft)
BUILTIN_MAP_PRESETS: dict[str, dict[str, float | int]] = {
    "base/sala_dungeon.svg": {"width_ft": 100.0, "cols": 20, "rows": 12},
    "base/ponte_fiume.svg": {"width_ft": 100.0, "cols": 20, "rows": 12},
    "base/radura_bosco.svg": {"width_ft": 120.0, "cols": 24, "rows": 14},
    "base/griglia_tattica.svg": {"width_ft": 100.0, "cols": 20, "rows": 12},
}


def get_builtin_map_preset(combat_map: str | None) -> dict[str, float | int] | None:
    """Restituisce i metadati griglia/scala se la mappa è una mappa base con scala preimpostata."""
    if not combat_map:
        return None
    return BUILTIN_MAP_PRESETS.get(combat_map)
_SAFE_SLUG_RE = re.compile(r"[^a-z0-9_-]+")
_SAFE_STEM_RE = re.compile(r"[^a-zA-Z0-9 _-]+")


def slugify_section(name: str) -> str:
    """Trasforma il nome di una campagna/sezione in un nome cartella sicuro e leggibile."""
    cleaned = name.strip().lower().replace(" ", "_")
    cleaned = _SAFE_SLUG_RE.sub("_", cleaned).strip("_-")
    slug = cleaned[:40] or "campagna"
    # Riserva la sezione `base` esclusivamente agli asset inclusi nell'app
    if slug == BUILTIN_SECTION:
        return f"{BUILTIN_SECTION}_utente"
    return slug


def sanitize_filename(original_name: str) -> str | None:
    """Ripulisce il nome file mantenendo solo caratteri sicuri ed estensione valida."""
    if not original_name:
        return None
    base = Path(original_name.replace("\\", "/")).name
    suffix = Path(base).suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        return None
    stem = _SAFE_STEM_RE.sub("_", Path(base).stem).strip(" ._")
    if not stem:
        stem = "immagine"
    return f"{stem[:80]}{suffix}"


class AssetManager:
    """Gestisce l'elenco (utente + asset base inclusi) e la risoluzione sicura degli asset."""

    def __init__(self, assets_root: Path, builtin_root: Path | None = None) -> None:
        self.assets_root = assets_root.resolve()
        self.builtin_root = builtin_root.resolve() if builtin_root is not None else None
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

    @staticmethod
    def is_builtin(relative_path: str) -> bool:
        """Restituisce True se il percorso relativo punta a un asset incluso (sola lettura)."""
        parts = relative_path.split("/")
        return len(parts) == 2 and parts[0] == BUILTIN_SECTION

    def _list_builtin_category(self, category: AssetCategory) -> list[str]:
        """Elenca gli asset preinstallati in app/builtin_assets/<category>/ con prefisso base/."""
        if self.builtin_root is None:
            return []
        folder = self.builtin_root / category
        if not folder.is_dir():
            return []
        return [
            f"{BUILTIN_SECTION}/{entry.name}"
            for entry in folder.iterdir()
            if entry.is_file()
            and not entry.name.startswith(".")
            and entry.suffix.lower() in BUILTIN_EXTENSIONS
        ]

    def list_category(self, category: AssetCategory) -> list[str]:
        """Restituisce i percorsi relativi POSIX (radice + sottocartelle utente + base/)."""
        results: list[str] = []
        folder = self.assets_root / category

        if folder.is_dir():
            # 1. File nella radice della categoria (sezione "Generali")
            for entry in folder.iterdir():
                if entry.is_file() and not entry.name.startswith("."):
                    if entry.suffix.lower() in ALLOWED_EXTENSIONS:
                        results.append(entry.name)

            # 2. File dentro sottocartelle di primo livello (sezioni / campagne utente)
            for subdir in folder.iterdir():
                if (
                    subdir.is_dir()
                    and not subdir.name.startswith(".")
                    and subdir.name.lower() != BUILTIN_SECTION
                ):
                    for entry in subdir.iterdir():
                        if entry.is_file() and not entry.name.startswith("."):
                            if entry.suffix.lower() in ALLOWED_EXTENSIONS:
                                results.append(f"{subdir.name}/{entry.name}")

        # 3. Asset di base inclusi nell'applicazione (sezione protetta `base/`)
        results.extend(self._list_builtin_category(category))

        return sorted(results, key=str.casefold)

    def list_sections(self, category: AssetCategory) -> list[str]:
        """Restituisce le sezioni disponibili in una categoria (`base` prima se presente)."""
        sections: list[str] = []
        if self._list_builtin_category(category):
            sections.append(BUILTIN_SECTION)

        folder = self.assets_root / category
        if folder.is_dir():
            user_sections = sorted(
                (
                    entry.name
                    for entry in folder.iterdir()
                    if entry.is_dir()
                    and not entry.name.startswith(".")
                    and entry.name.lower() != BUILTIN_SECTION
                ),
                key=str.casefold,
            )
            sections.extend(user_sections)
        return sections

    def list_all(self) -> dict:
        """Scansiona tutte le categorie e le rispettive sottocartelle senza cache."""
        payload: dict = {
            category: self.list_category(category) for category in VALID_CATEGORIES
        }
        sections_by_cat = {
            category: self.list_sections(category) for category in VALID_CATEGORIES
        }
        unique_sections = {
            sec for sec_list in sections_by_cat.values() for sec in sec_list
        }
        has_builtin = BUILTIN_SECTION in unique_sections
        user_sections = sorted(
            (sec for sec in unique_sections if sec != BUILTIN_SECTION),
            key=str.casefold,
        )
        payload["sections"] = sections_by_cat
        payload["all_sections"] = ([BUILTIN_SECTION] if has_builtin else []) + user_sections
        return payload

    def resolve_file(self, category: AssetCategory, relative_path: str) -> Path | None:
        """Risolve in modo sicuro un file utente o built-in, bloccando path traversal."""
        if not relative_path or "\\" in relative_path:
            return None

        parts = relative_path.split("/")
        # Consente solo "file.ext" oppure "sezione/file.ext"
        if len(parts) not in {1, 2}:
            return None
        for part in parts:
            if not part or part in {".", ".."} or part.startswith("."):
                return None

        # Risoluzione sezione protetta `base/<file>` dagli asset integrati nell'app
        if len(parts) == 2 and parts[0] == BUILTIN_SECTION:
            if self.builtin_root is None:
                return None
            builtin_dir = (self.builtin_root / category).resolve()
            candidate = (builtin_dir / parts[1]).resolve()
            try:
                rel = candidate.relative_to(builtin_dir)
            except ValueError:
                return None
            if len(rel.parts) != 1 or not candidate.is_file():
                return None
            if candidate.suffix.lower() not in BUILTIN_EXTENSIONS:
                return None
            return candidate

        # Evita collisioni case-insensitive con la sezione riservata `base`
        if len(parts) == 2 and parts[0].lower() == BUILTIN_SECTION:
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

    def save_upload(
        self,
        category: AssetCategory,
        original_filename: str,
        content: bytes,
        section: str = "",
    ) -> str:
        """Salva un'immagine caricata dall'utente in modo sicuro e atomico.

        Ritorna il percorso relativo POSIX (es. "taverna.png" o "campagna/drago.webp").
        Solleva ValueError se estensione o dimensione non sono valide.
        """
        if not content:
            raise ValueError("Il file caricato è vuoto.")
        if len(content) > MAX_UPLOAD_BYTES:
            raise ValueError("Il file supera il limite massimo di 25 MB.")

        safe_name = sanitize_filename(original_filename)
        if safe_name is None:
            raise ValueError(
                f"Formato non supportato per '{original_filename}'. "
                "Usa PNG, JPG, JPEG, WEBP, GIF o AVIF."
            )

        clean_section = section.strip()
        if clean_section in {"", "__root__", "__all__", BUILTIN_SECTION}:
            target_dir = self.assets_root / category
            section_slug = ""
        else:
            section_slug = slugify_section(clean_section)
            target_dir = self.assets_root / category / section_slug

        target_dir.mkdir(parents=True, exist_ok=True)

        # Evita di sovrascrivere accidentalmente un file già esistente
        stem = Path(safe_name).stem
        suffix = Path(safe_name).suffix
        candidate = target_dir / safe_name
        counter = 2
        while candidate.exists():
            candidate = target_dir / f"{stem}_{counter}{suffix}"
            counter += 1

        temp_path = candidate.with_suffix(candidate.suffix + ".tmp")
        temp_path.write_bytes(content)
        os.replace(temp_path, candidate)

        if section_slug:
            return f"{section_slug}/{candidate.name}"
        return candidate.name

    def delete_file(self, category: AssetCategory, relative_path: str) -> bool:
        """Elimina in modo sicuro un file immagine locale dell'utente (mai gli asset base)."""
        if self.is_builtin(relative_path):
            return False
        file_path = self.resolve_file(category, relative_path)
        if file_path is None:
            return False
        file_path.unlink(missing_ok=True)
        return True
