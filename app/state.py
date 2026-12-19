"""Gestione centralizzata dello stato di sessione e persistenza atomica JSON."""

import logging
import os
from collections.abc import Callable
from pathlib import Path
from uuid import uuid4

from pydantic import ValidationError

from app.assets import AssetManager
from app.models import (
    FearUpdateRequest,
    MapMask,
    MapProp,
    MapRuler,
    MapScaleUpdateRequest,
    MaskCreateRequest,
    MaskUpdateRequest,
    PropCreateRequest,
    PropUpdateRequest,
    SessionState,
    Token,
    TokenCreateRequest,
    TokenUpdateRequest,
    ViewMode,
    mask_bbox_from_points,
)

logger = logging.getLogger(__name__)

DEFAULT_TOKEN_COLORS: dict[str, str] = {
    "pg": "#38bdf8",
    "enemy": "#ef4444",
}

DEFAULT_PROP_COLORS: dict[str, str] = {
    "wall": "#64748b",
    "pillar": "#94a3b8",
    "rock": "#78716c",
    "tree": "#15803d",
    "crate": "#a16207",
    "water": "#0284c7",
    "door": "#b45309",
    "chest": "#d97706",
    "lever": "#ca8a04",
    "trap": "#dc2626",
    "fire": "#ea580c",
    "portal": "#9333ea",
}


class StateStore:
    """Mantiene lo stato corrente in memoria e lo salva automaticamente su file JSON."""

    def __init__(
        self,
        storage_path: Path | None = None,
        initial_state: SessionState | None = None,
        on_save: Callable[[SessionState], None] | None = None,
    ) -> None:
        self._storage_path = storage_path
        self._on_save = on_save
        if initial_state is not None:
            self._state = initial_state
        else:
            self._state = self._load_from_disk()

    @property
    def state(self) -> SessionState:
        """Ritorna lo stato corrente della sessione."""
        return self._state

    def set_on_save(self, callback: Callable[[SessionState], None] | None) -> None:
        self._on_save = callback

    def replace_state(self, new_state: SessionState, persist: bool = True) -> SessionState:
        """Sostituisce l'intero stato attivo (cambio campagna o caricamento scenario)."""
        self._state = new_state
        if persist:
            self.save()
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

        for prop in self._state.props:
            if prop.image and not assets.exists("props", prop.image):
                prop.image = None
                changed = True

        if changed:
            self.save()

    def save(self) -> None:
        """Salva lo stato corrente su JSON in modo atomico e notifica l'archivio campagne."""
        if self._storage_path is not None:
            self._storage_path.parent.mkdir(parents=True, exist_ok=True)
            temp_path = self._storage_path.with_suffix(self._storage_path.suffix + ".tmp")
            temp_path.write_text(
                self._state.to_storage_json(),
                encoding="utf-8",
            )
            os.replace(temp_path, self._storage_path)

        if self._on_save is not None:
            self._on_save(self._state)

    # --- Paura, Modalità, Sfondo, Mappa, Scala, Righello ---

    def adjust_fear(self, delta: int) -> SessionState:
        new_count = max(0, min(99, self._state.fear.count + delta))
        self._state.fear.count = new_count
        self.save()
        return self._state

    def update_fear(self, payload: FearUpdateRequest) -> SessionState:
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
        self._state.mode = mode
        self.save()
        return self._state

    def set_background(self, background: str | None) -> SessionState:
        self._state.background = background
        self.save()
        return self._state

    def set_combat_map(self, combat_map: str | None) -> SessionState:
        self._state.combat_map = combat_map
        self.save()
        return self._state

    def update_map_scale(self, payload: MapScaleUpdateRequest) -> SessionState:
        if payload.map_scale_width is not None:
            self._state.map_scale_width = round(payload.map_scale_width, 2)
        if payload.map_scale_unit is not None:
            self._state.map_scale_unit = payload.map_scale_unit
        self.save()
        return self._state

    def set_show_token_names(self, show_token_names: bool) -> SessionState:
        self._state.show_token_names = show_token_names
        for token in self._state.tokens:
            token.show_name = show_token_names
        self.save()
        return self._state

    def set_show_prop_names(self, show_prop_names: bool) -> SessionState:
        for prop in self._state.props:
            prop.show_name = show_prop_names
        self.save()
        return self._state

    def set_ruler(self, ruler: MapRuler | None) -> SessionState:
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

    # --- Token ---

    def add_token(self, payload: TokenCreateRequest) -> Token:
        color = payload.color or DEFAULT_TOKEN_COLORS[payload.kind]
        show_name = (
            payload.show_name
            if payload.show_name is not None
            else self._state.show_token_names
        )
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
            show_name=show_name,
            statuses=payload.statuses,
        )
        self._state.tokens.append(token)
        self.save()
        return token

    def update_token(self, token_id: str, payload: TokenUpdateRequest) -> Token | None:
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
        if payload.show_name is not None:
            token.show_name = payload.show_name
        if payload.statuses is not None:
            token.statuses = payload.statuses

        if payload.persist:
            self.save()
        return token

    def remove_token(self, token_id: str) -> bool:
        before = len(self._state.tokens)
        self._state.tokens = [t for t in self._state.tokens if t.id != token_id]
        removed = len(self._state.tokens) < before
        if removed:
            self.save()
        return removed

    def clear_tokens(self) -> None:
        self._state.tokens = []
        self.save()

    # --- Ostacoli e Oggetti interagibili (MapProp) ---

    def add_prop(self, payload: PropCreateRequest) -> MapProp:
        color = payload.color or DEFAULT_PROP_COLORS.get(payload.kind, "#64748b")
        prop = MapProp(
            id=uuid4().hex[:10],
            name=payload.name.strip(),
            category=payload.category,
            kind=payload.kind,
            shape=payload.shape,
            color=color,
            image=payload.image,
            x=round(payload.x, 4),
            y=round(payload.y, 4),
            width_ft=round(payload.width_ft, 2),
            height_ft=round(payload.height_ft, 2),
            rotation=round(payload.rotation % 360.0, 1),
            active=payload.active,
            state_label=payload.state_label.strip(),
            visible=payload.visible,
            show_name=payload.show_name,
        )
        self._state.props.append(prop)
        self.save()
        return prop

    def update_prop(self, prop_id: str, payload: PropUpdateRequest) -> MapProp | None:
        prop = self._find_prop(prop_id)
        if prop is None:
            return None

        if payload.name is not None:
            prop.name = payload.name.strip()
        if payload.category is not None:
            prop.category = payload.category
        if payload.kind is not None:
            prop.kind = payload.kind
        if payload.shape is not None:
            prop.shape = payload.shape
        if payload.color is not None:
            prop.color = payload.color
        if payload.clear_image:
            prop.image = None
        elif payload.image is not None:
            prop.image = payload.image
        if payload.x is not None:
            prop.x = round(payload.x, 4)
        if payload.y is not None:
            prop.y = round(payload.y, 4)
        if payload.width_ft is not None:
            prop.width_ft = round(payload.width_ft, 2)
        if payload.height_ft is not None:
            prop.height_ft = round(payload.height_ft, 2)
        if payload.rotation is not None:
            prop.rotation = round(payload.rotation % 360.0, 1)
        if payload.active is not None:
            prop.active = payload.active
        if payload.state_label is not None:
            prop.state_label = payload.state_label.strip()
        if payload.visible is not None:
            prop.visible = payload.visible
        if payload.show_name is not None:
            prop.show_name = payload.show_name

        if payload.persist:
            self.save()
        return prop

    def remove_prop(self, prop_id: str) -> bool:
        before = len(self._state.props)
        self._state.props = [p for p in self._state.props if p.id != prop_id]
        removed = len(self._state.props) < before
        if removed:
            self.save()
        return removed

    def clear_props(self) -> None:
        self._state.props = []
        self.save()

    # --- Aree mascherate / oscurate ai giocatori (MapMask) ---

    def add_mask(self, payload: MaskCreateRequest) -> MapMask:
        if payload.points:
            x, y, w, h = mask_bbox_from_points(payload.points)
            points = payload.points
        else:
            x = max(0.0, min(0.99, round(payload.x or 0.0, 4)))
            y = max(0.0, min(0.99, round(payload.y or 0.0, 4)))
            w = max(0.01, min(1.0 - x, round(payload.w or 0.01, 4)))
            h = max(0.01, min(1.0 - y, round(payload.h or 0.01, 4)))
            points = []
        mask = MapMask(
            id=uuid4().hex[:10],
            name=payload.name.strip(),
            x=x,
            y=y,
            w=w,
            h=h,
            style=payload.style,
            points=points,
            revealed=payload.revealed,
        )
        self._state.masks.append(mask)
        self.save()
        return mask

    def update_mask(self, mask_id: str, payload: MaskUpdateRequest) -> MapMask | None:
        mask = self._find_mask(mask_id)
        if mask is None:
            return None

        if payload.name is not None:
            mask.name = payload.name.strip()
        if payload.style is not None:
            mask.style = payload.style
        if payload.points is not None:
            mask.points = payload.points
            if payload.points:
                mask.x, mask.y, mask.w, mask.h = mask_bbox_from_points(payload.points)
        if not (payload.points and len(payload.points) >= 3):
            if payload.x is not None:
                mask.x = round(payload.x, 4)
            if payload.y is not None:
                mask.y = round(payload.y, 4)
            if payload.w is not None:
                mask.w = max(0.01, min(1.0 - mask.x, round(payload.w, 4)))
            if payload.h is not None:
                mask.h = max(0.01, min(1.0 - mask.y, round(payload.h, 4)))
        if payload.revealed is not None:
            mask.revealed = payload.revealed

        self.save()
        return mask

    def set_all_masks_revealed(self, revealed: bool) -> None:
        for mask in self._state.masks:
            mask.revealed = revealed
        self.save()

    def remove_mask(self, mask_id: str) -> bool:
        before = len(self._state.masks)
        self._state.masks = [m for m in self._state.masks if m.id != mask_id]
        removed = len(self._state.masks) < before
        if removed:
            self.save()
        return removed

    def clear_masks(self) -> None:
        self._state.masks = []
        self.save()

    # --- Helpers interni ---

    def _find_token(self, token_id: str) -> Token | None:
        for token in self._state.tokens:
            if token.id == token_id:
                return token
        return None

    def _find_prop(self, prop_id: str) -> MapProp | None:
        for prop in self._state.props:
            if prop.id == prop_id:
                return prop
        return None

    def _find_mask(self, mask_id: str) -> MapMask | None:
        for mask in self._state.masks:
            if mask.id == mask_id:
                return mask
        return None

    def _load_from_disk(self) -> SessionState:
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
