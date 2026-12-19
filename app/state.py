"""Gestione centralizzata dello stato di sessione e persistenza atomica JSON."""

import logging
import os
import random
from collections.abc import Callable
from pathlib import Path
from uuid import uuid4

from pydantic import ValidationError

from app.assets import AssetManager, get_builtin_map_preset
from app.models import (
    FearUpdateRequest,
    InitiativeEntry,
    InitiativeEntryCreateRequest,
    InitiativeEntryUpdateRequest,
    InitiativeSettingsUpdateRequest,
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
    preset_width_in_unit,
)
from app.systems import GameSystem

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

    def _apply_builtin_map_scale(self) -> bool:
        """Applica la larghezza preimpostata se la mappa attiva è una mappa base con griglia."""
        preset = get_builtin_map_preset(self._state.combat_map)
        if preset is None:
            return False
        expected = preset_width_in_unit(float(preset["width_ft"]), self._state.map_scale_unit)
        if abs(self._state.map_scale_width - expected) > 1e-4:
            self._state.map_scale_width = expected
            return True
        return False

    def replace_state(self, new_state: SessionState, persist: bool = True) -> SessionState:
        """Sostituisce l'intero stato attivo (cambio campagna o caricamento scenario)."""
        self._state = new_state
        self._apply_builtin_map_scale()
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

        if self._apply_builtin_map_scale():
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

    def set_game_system(self, game_system: GameSystem) -> SessionState:
        self._state.game_system = game_system
        self.save()
        return self._state

    def set_show_grid(self, show_grid: bool) -> SessionState:
        self._state.show_grid = show_grid
        self.save()
        return self._state

    def set_snap_to_grid(self, snap_to_grid: bool) -> SessionState:
        self._state.snap_to_grid = snap_to_grid
        self.save()
        return self._state

    def set_background(self, background: str | None) -> SessionState:
        self._state.background = background
        self.save()
        return self._state

    def set_combat_map(self, combat_map: str | None) -> SessionState:
        self._state.combat_map = combat_map
        self._apply_builtin_map_scale()
        self.save()
        return self._state

    def update_map_scale(self, payload: MapScaleUpdateRequest) -> SessionState:
        preset = get_builtin_map_preset(self._state.combat_map)
        if preset is not None:
            if payload.map_scale_unit is not None:
                self._state.map_scale_unit = payload.map_scale_unit
                self._state.map_scale_width = preset_width_in_unit(
                    float(preset["width_ft"]), self._state.map_scale_unit
                )
            elif payload.map_scale_width is not None:
                raise ValueError(
                    "La dimensione di questa mappa base è preimpostata e bloccata "
                    "per mantenere l'allineamento perfetto con la griglia 5 ft."
                )
            self.save()
            return self._state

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
        hp_max = payload.hp_max
        hp_current = payload.hp_current
        if hp_max is not None and hp_current is None:
            hp_current = hp_max
        elif hp_current is not None and hp_max is None and hp_current > 0:
            hp_max = hp_current
        if hp_max is not None and hp_current is not None:
            hp_current = min(hp_current, hp_max)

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
            hp_current=hp_current,
            hp_max=hp_max,
            hp_temp=payload.hp_temp,
            ac=payload.ac,
            hp_display=payload.hp_display,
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
            for entry in self._state.initiative.entries:
                if entry.token_id == token.id:
                    entry.name = token.name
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

        # Gestione PF / CA (D&D 5e): danno assorbe prima i PF temporanei
        if payload.clear_hp:
            token.hp_current = None
            token.hp_max = None
            token.hp_temp = 0
        else:
            if payload.hp_max is not None:
                token.hp_max = payload.hp_max
                if token.hp_current is None:
                    token.hp_current = payload.hp_max
                elif token.hp_current > token.hp_max:
                    token.hp_current = token.hp_max
            if payload.hp_current is not None:
                token.hp_current = payload.hp_current
                if token.hp_max is None and token.hp_current > 0:
                    token.hp_max = token.hp_current
                elif token.hp_max is not None and token.hp_current > token.hp_max:
                    token.hp_current = token.hp_max
            if payload.hp_temp is not None:
                token.hp_temp = payload.hp_temp
            if payload.hp_delta is not None and payload.hp_delta != 0:
                if token.hp_current is None:
                    token.hp_current = token.hp_max or 0
                if payload.hp_delta < 0:
                    damage = -payload.hp_delta
                    absorbed = min(token.hp_temp, damage)
                    token.hp_temp -= absorbed
                    remaining = damage - absorbed
                    token.hp_current = max(0, token.hp_current - remaining)
                else:
                    healed = token.hp_current + payload.hp_delta
                    token.hp_current = min(token.hp_max, healed) if token.hp_max is not None else healed

        if payload.clear_ac:
            token.ac = None
        elif payload.ac is not None:
            token.ac = payload.ac
        if payload.hp_display is not None:
            token.hp_display = payload.hp_display

        if payload.persist:
            self.save()
        return token

    def remove_token(self, token_id: str) -> bool:
        before = len(self._state.tokens)
        self._state.tokens = [t for t in self._state.tokens if t.id != token_id]
        removed = len(self._state.tokens) < before
        if removed:
            for entry in self._state.initiative.entries:
                if entry.token_id == token_id:
                    entry.token_id = None
            self.save()
        return removed

    def clear_tokens(self) -> None:
        self._state.tokens = []
        for entry in self._state.initiative.entries:
            entry.token_id = None
        self.save()

    # --- Tracker Iniziativa e Round (D&D 5e) ---

    def update_initiative_settings(
        self, payload: InitiativeSettingsUpdateRequest
    ) -> SessionState:
        init = self._state.initiative
        if payload.round is not None:
            init.round = payload.round
        if payload.clear_active:
            init.active_entry_id = None
        elif payload.active_entry_id is not None:
            if any(e.id == payload.active_entry_id for e in init.entries):
                init.active_entry_id = payload.active_entry_id
        if payload.visible is not None:
            init.visible = payload.visible
        if payload.show_in_combat is not None:
            init.show_in_combat = payload.show_in_combat
        if payload.size is not None:
            init.size = payload.size
        self.save()
        return self._state

    def add_token_to_initiative(
        self,
        token_id: str,
        initiative: int | None = None,
        roll: bool = False,
    ) -> InitiativeEntry | None:
        """Inserisce rapidamente un token (PG o Nemico) della mappa nel tracker iniziativa."""
        token = self._find_token(token_id)
        if token is None:
            return None

        init = self._state.initiative
        existing = next((e for e in init.entries if e.token_id == token.id), None)
        if existing is not None:
            if initiative is not None:
                existing.initiative = initiative
                self.sort_initiative()
            elif roll:
                existing.initiative = random.randint(1, 20)
                self.sort_initiative()
            return existing

        if initiative is not None:
            score = initiative
        elif roll or token.kind == "enemy":
            score = random.randint(1, 20)
        else:
            score = 10

        entry = InitiativeEntry(
            id=uuid4().hex[:10],
            name=token.name,
            kind=token.kind,
            initiative=score,
            token_id=token.id,
            visible=token.visible,
        )
        init.entries.append(entry)
        self.sort_initiative()
        return entry

    def add_initiative_entry(self, payload: InitiativeEntryCreateRequest) -> InitiativeEntry:
        entry = InitiativeEntry(
            id=uuid4().hex[:10],
            name=payload.name.strip(),
            kind=payload.kind,
            initiative=payload.initiative,
            token_id=payload.token_id,
            visible=payload.visible,
        )
        self._state.initiative.entries.append(entry)
        self.save()
        return entry

    def update_initiative_entry(
        self, entry_id: str, payload: InitiativeEntryUpdateRequest
    ) -> InitiativeEntry | None:
        for entry in self._state.initiative.entries:
            if entry.id == entry_id:
                if payload.name is not None:
                    entry.name = payload.name.strip()
                if payload.kind is not None:
                    entry.kind = payload.kind
                if payload.initiative is not None:
                    entry.initiative = payload.initiative
                if payload.visible is not None:
                    entry.visible = payload.visible
                self.save()
                return entry
        return None

    def remove_initiative_entry(self, entry_id: str) -> bool:
        init = self._state.initiative
        before = len(init.entries)
        init.entries = [e for e in init.entries if e.id != entry_id]
        removed = len(init.entries) < before
        if removed:
            if init.active_entry_id == entry_id:
                init.active_entry_id = init.entries[0].id if init.entries else None
            self.save()
        return removed

    def clear_initiative(self) -> SessionState:
        init = self._state.initiative
        init.round = 1
        init.active_entry_id = None
        init.entries = []
        self.save()
        return self._state

    def sort_initiative(self) -> SessionState:
        """Ordina l'iniziativa in senso decrescente (in parità: PG prima dei nemici)."""
        init = self._state.initiative
        init.entries.sort(
            key=lambda e: (-e.initiative, 0 if e.kind == "pg" else 1, e.name.casefold())
        )
        if init.entries and not any(e.id == init.active_entry_id for e in init.entries):
            init.active_entry_id = init.entries[0].id
        self.save()
        return self._state

    def import_tokens_to_initiative(self, roll_enemies: bool = True) -> SessionState:
        """Importa in iniziativa i token della mappa non ancora presenti nel tracker."""
        init = self._state.initiative
        existing_token_ids = {e.token_id for e in init.entries if e.token_id}
        added_any = False
        for token in self._state.tokens:
            if token.id in existing_token_ids:
                continue
            score = random.randint(1, 20) if (roll_enemies and token.kind == "enemy") else 10
            init.entries.append(
                InitiativeEntry(
                    id=uuid4().hex[:10],
                    name=token.name,
                    kind=token.kind,
                    initiative=score,
                    token_id=token.id,
                    visible=token.visible,
                )
            )
            added_any = True
        if added_any:
            self.sort_initiative()
        else:
            self.save()
        return self._state

    def step_initiative(self, direction: int = 1) -> SessionState:
        """Avanza (+1) o torna indietro (-1) di un turno, aggiornando automaticamente il Round."""
        init = self._state.initiative
        if not init.entries:
            init.active_entry_id = None
            self.save()
            return self._state

        ids = [e.id for e in init.entries]
        if init.active_entry_id not in ids:
            init.active_entry_id = ids[0]
            self.save()
            return self._state

        idx = ids.index(init.active_entry_id)
        if direction >= 0:
            next_idx = idx + 1
            if next_idx >= len(ids):
                next_idx = 0
                init.round = min(999, init.round + 1)
            init.active_entry_id = ids[next_idx]
        else:
            prev_idx = idx - 1
            if prev_idx < 0:
                prev_idx = len(ids) - 1
                init.round = max(1, init.round - 1)
            init.active_entry_id = ids[prev_idx]

        self.save()
        return self._state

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
