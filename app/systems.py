"""Registro dichiarativo dei sistemi di gioco supportati (multi-TTRPG).

Per aggiungere un nuovo GdR in futuro (es. Pathfinder 2e, Fabula Ultima, ecc.)
basta registrare una nuova voce in `SYSTEM_REGISTRY`: backend, API e UI
si adattano automaticamente senza duplicare codice.
"""

from typing import Any, Literal

GameSystem = Literal["daggerheart", "dnd5e"]

DEFAULT_GAME_SYSTEM: GameSystem = "daggerheart"

SYSTEM_REGISTRY: dict[str, dict[str, Any]] = {
    "daggerheart": {
        "id": "daggerheart",
        "name": "Daggerheart",
        "short_name": "Daggerheart",
        "description": "Punti Paura (Fear), distanze a fasce narrative e gestione rapida di scene e combattimenti.",
        "idle_mode_label": "Solo Paura",
        "idle_empty_note": "Schermo oscurato (Paura nascosta)",
        "ruler_mode": "daggerheart_bands",
        "default_scale_unit": "ft",
        "size_presets": [
            {"label": "Piccolo", "diameter_ft": 3.5},
            {"label": "Medio", "diameter_ft": 5.0},
            {"label": "Grande", "diameter_ft": 10.0},
            {"label": "Enorme", "diameter_ft": 15.0},
            {"label": "Colossale", "diameter_ft": 20.0},
        ],
        "status_presets": [
            "Vulnerabile",
            "Trattenuto",
            "Nascosto",
            "Stordito",
            "Avvelenato",
            "A terra",
            "In fiamme",
            "Benedetto",
        ],
        "features": {
            "fear_tracker": True,
            "initiative_tracker": False,
            "token_hp_ac": False,
            "grid_overlay": False,
        },
    },
    "dnd5e": {
        "id": "dnd5e",
        "name": "Dungeons & Dragons 5e",
        "short_name": "D&D 5e",
        "description": "Tracker Iniziativa e Round, condizioni ufficiali 5e, PF/CA privati per il DM, righello a quadretti e griglia 5 ft.",
        "idle_mode_label": "Schermo Attesa",
        "idle_empty_note": "Schermo in attesa",
        "ruler_mode": "dnd5e_grid",
        "default_scale_unit": "ft",
        "size_presets": [
            {"label": "Minuscola (2.5 ft)", "short_label": "Minuscola", "diameter_ft": 2.5},
            {"label": "Piccola (5 ft)", "short_label": "Piccola", "diameter_ft": 4.5},
            {"label": "Media (5 ft)", "short_label": "Media", "diameter_ft": 5.0},
            {"label": "Grande (10 ft)", "short_label": "Grande", "diameter_ft": 10.0},
            {"label": "Enorme (15 ft)", "short_label": "Enorme", "diameter_ft": 15.0},
            {"label": "Mastodontica (20 ft)", "short_label": "Mastodontica", "diameter_ft": 20.0},
        ],
        "status_presets": [
            "Concentrazione",
            "Prono",
            "Afferrato",
            "Trattenuto",
            "Avvelenato",
            "Stordito",
            "Accecato",
            "Assordato",
            "Spaventato",
            "Affascinato",
            "Incapacitato",
            "Invisibile",
            "Paralizzato",
            "Pietrificato",
            "Privo di sensi",
        ],
        "features": {
            "fear_tracker": False,
            "initiative_tracker": True,
            "token_hp_ac": True,
            "grid_overlay": True,
        },
    },
}


def list_systems() -> list[dict[str, Any]]:
    """Restituisce l'elenco ordinato dei sistemi di gioco disponibili."""
    return list(SYSTEM_REGISTRY.values())


def get_system_config(system_id: str) -> dict[str, Any]:
    """Restituisce la configurazione del sistema richiesto (fallback su Daggerheart)."""
    return SYSTEM_REGISTRY.get(system_id, SYSTEM_REGISTRY[DEFAULT_GAME_SYSTEM])
