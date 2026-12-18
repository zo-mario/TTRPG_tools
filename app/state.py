"""Gestione centralizzata dello stato di sessione e persistenza atomica JSON."""

import logging
import os
from pathlib import Path
from uuid import uuid4

from pydantic import ValidationError

from app.assets import AssetManager
from app.models import (
    FearUpdateRequest,
    MapRuler,
    MapScaleUpdateRequest,
    SessionState,
    Token,
    TokenCreateRequest,
    TokenUpdateRequest,
    ViewMode,
)

logger = logging.getLogger(__name__)

DEFAULT_TOKEN_COLORS: dict[str, str] = {
    "pg": "#38bdf8",
    "enemy": "#ef4444",
}


class StateStore:
    """Mantiene lo stato corrente in memoria e lo salva automaticamente su file JSON."""

    def __init__(
        self,
        storage_path: Path | None = None,
        initial_state: SessionState | None = None,
    ) -> None:
        self._storage_path = storage_path
        if initial_state is not None:
            self._state = initial_state
        else:
            self._state = self._load_from_disk()

    @property
    def state(self) -> SessionState:
        """Ritorna lo stato corrente della sessione."""
        return self._state

    def reconcile_assets(self, assets: AssetManager) -> None:
        """Ripulisce eventuali riferimenti a file immagine rimossi dal disco tra sessioni."""
        changed = False

        if self._state.background and not assets.exists("backgrounds", self._state.background):
            self._state.background = None
            changed = True

        if self._state.combat_map and not assets.exists("maps", self._state.combat_map):
            self._state.combat_map = None
            changed = True

        for token in self._state.tokens:
            if token.image and not assets.exists("tokens", token.image):
                token.image = None
                changed = True

        if changed:
            self.save()

    def save(self) -> None:
        """Salva lo stato corrente su JSON in modo atomico (file temporaneo + replace)."""
        if self._storage_path is None:
            return

        self._storage_path.parent.mkdir(parents=True, exist_ok=True)
        temp_path = self._storage_path.with_suffix(self._storage_path.suffix + ".tmp")
        temp_path.write_text(
            self._state.to_storage_json(),
            encoding="utf-8",
        )
        os.replace(temp_path, self._storage_path)

    def adjust_fear(self, delta: int) -> SessionState:
        """Incrementa o decrementa i Punti Paura rimanendo nell'intervallo [0, 99]."""
        new_count = max(0, min(99, self._state.fear.count + delta))
        self._state.fear.count = new_count
        self.save()
        return self._state

    def update_fear(self, payload: FearUpdateRequest) -> SessionState:
        """Aggiorna uno o più campi della configurazione Paura."""
        if payload.count is not None:
            self._state.fear.count = payload.count
        if payload.visible is not None:
            self._state.fear.visible = payload.visible
        if payload.size is not None:
            self._state.fear.size = payload.size
        if payload.show_pips is not None:
            self._state.fear.show_pips = payload.show_pips
        self.save()
        return self._state

    def set_mode(self, mode: ViewMode) -> SessionState:
        """Imposta la vista attiva (fear, narrative o combat)."""
        self._state.mode = mode
        self.save()
        return self._state

    def set_background(self, background: str | None) -> SessionState:
        """Seleziona l'immagine di sfondo narrativo (o None per sfondo neutro)."""
        self._state.background = background
        self.save()
        return self._state

    def set_combat_map(self, combat_map: str | None) -> SessionState:
        """Seleziona la mappa di combattimento (o None per area neutra)."""
        self._state.combat_map = combat_map
        self.save()
        return self._state

    def update_map_scale(self, payload: MapScaleUpdateRequest) -> SessionState:
        """Aggiorna la scala della mappa usata per misurare le distanze."""
        if payload.map_scale_width is not None:
            self._state.map_scale_width = round(payload.map_scale_width, 2)
        if payload.map_scale_unit is not None:
            self._state.map_scale_unit = payload.map_scale_unit
        self.save()
        return self._state

    def set_ruler(self, ruler: MapRuler | None) -> SessionState:
        """Imposta o rimuove la linea di misurazione temporanea (non salvata su disco)."""
        if ruler is not None:
            self._state.ruler = MapRuler(
                x1=round(ruler.x1, 4),
                y1=round(ruler.y1, 4),
                x2=round(ruler.x2, 4),
                y2=round(ruler.y2, 4),
                visible_to_players=ruler.visible_to_players,
            )
        else:
            self._state.ruler = None
        return self._state

    def add_token(self, payload: TokenCreateRequest) -> Token:
        """Crea e aggiunge un nuovo token con coordinate normalizzate e diametro reale."""
        color = payload.color or DEFAULT_TOKEN_COLORS[payload.kind]
        token = Token(
            id=uuid4().hex[:10],
            name=payload.name.strip(),
            kind=payload.kind,
            color=color,
            icon=payload.icon,
            image=payload.image,
            x=round(payload.x, 4),
            y=round(payload.y, 4),
            diameter_ft=round(payload.diameter_ft, 2),
            visible=payload.visible,
            statuses=payload.statuses,
        )
        self._state.tokens.append(token)
        self.save()
        return token

    def update_token(self, token_id: str, payload: TokenUpdateRequest) -> Token | None:
        """Aggiorna un token esistente; ritorna None se l'ID non esiste."""
        token = self._find_token(token_id)
        if token is None:
            return None

        if payload.name is not None:
            token.name = payload.name.strip()
        if payload.kind is not None:
            token.kind = payload.kind
        if payload.color is not None:
            token.color = payload.color
        if payload.clear_icon:
            token.icon = None
        elif payload.icon is not None:
            token.icon = payload.icon
        if payload.clear_image:
            token.image = None
        elif payload.image is not None:
            token.image = payload.image
        if payload.x is not None:
            token.x = round(payload.x, 4)
        if payload.y is not None:
            token.y = round(payload.y, 4)
        if payload.diameter_ft is not None:
            token.diameter_ft = round(payload.diameter_ft, 2)
        if payload.visible is not None:
            token.visible = payload.visible
        if payload.statuses is not None:
            token.statuses = payload.statuses

        # Durante i frame intermedi del drag (persist=False) evita I/O sincrono su disco
        if payload.persist:
            self.save()
        return token

    def remove_token(self, token_id: str) -> bool:
        """Rimuove un token per ID; ritorna True se trovato e rimosso."""
        before = len(self._state.tokens)
        self._state.tokens = [t for t in self._state.tokens if t.id != token_id]
        removed = len(self._state.tokens) < before
        if removed:
            self.save()
        return removed

    def clear_tokens(self) -> None:
        """Rimuove tutti i token dalla mappa."""
        self._state.tokens = []
        self.save()

    def _find_token(self, token_id: str) -> Token | None:
        for token in self._state.tokens:
            if token.id == token_id:
                return token
        return None

    def _load_from_disk(self) -> SessionState:
        """Carica lo stato salvato in precedenza; se assente o corrotto usa i valori iniziali."""
        if self._storage_path is None or not self._storage_path.is_file():
            return SessionState()

        try:
            raw = self._storage_path.read_text(encoding="utf-8")
            state = SessionState.model_validate_json(raw)
            state.ruler = None
            return state
        except (OSError, ValidationError, ValueError) as exc:
            logger.warning(
                "Impossibile caricare %s (%s). Ripristino stato iniziale.",
                self._storage_path,
                exc,
            )
            return SessionState()
