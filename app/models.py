"""Modelli dati e validazione Pydantic per lo stato della sessione Daggerheart."""

from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator, model_validator

from app.assets import get_builtin_map_preset
from app.systems import DEFAULT_GAME_SYSTEM, GameSystem

ViewMode = Literal["fear", "narrative", "combat"]
FearSize = Literal["sm", "md", "lg"]
TokenKind = Literal["pg", "enemy"]
DistanceUnit = Literal["ft", "m", "sq"]
PropCategory = Literal["obstacle", "interactive"]
PropShape = Literal["rect", "circle"]
MaskStyle = Literal["black", "fog", "shadow", "arcane"]
HpDisplayMode = Literal["hidden", "status", "bar", "numbers"]

MAX_TOKEN_STATUSES = 10
MAX_STATUS_LENGTH = 24
MAX_MASK_POINTS = 40
FEET_PER_METER = 3.28084
FEET_PER_SQUARE = 5.0

ALLOWED_TOKEN_ICONS: frozenset[str] = frozenset(
    {
        "sword",
        "shield",
        "bow",
        "wand",
        "dagger",
        "lute",
        "leaf",
        "sun",
        "skull",
        "dragon",
        "claw",
        "spider",
        "ghost",
        "crown",
        "axe",
        "eye",
        "campfire",
        "chest",
        "star",
        "tower",
    }
)

ALLOWED_PROP_KINDS: frozenset[str] = frozenset(
    {
        "wall",
        "pillar",
        "rock",
        "tree",
        "crate",
        "water",
        "door",
        "chest",
        "lever",
        "trap",
        "fire",
        "portal",
    }
)


def _validate_icon(value: str | None) -> str | None:
    """Verifica che il nome dell'icona appartenga al catalogo vettoriale supportato."""
    if value is None or value == "":
        return None
    normalized = value.strip().lower()
    if normalized not in ALLOWED_TOKEN_ICONS:
        raise ValueError(f"Icona token non valida: '{value}'.")
    return normalized


def _validate_prop_kind(value: str) -> str:
    normalized = value.strip().lower()
    if normalized not in ALLOWED_PROP_KINDS:
        raise ValueError(f"Tipo oggetto/ostacolo non valido: '{value}'.")
    return normalized


def _clean_mask_points(values: list[list[float]]) -> list[list[float]]:
    """Valida i vertici normalizzati (0.0-1.0) di un'area mascherata poligonale spigolosa."""
    if not values:
        return []
    if len(values) < 3 or len(values) > MAX_MASK_POINTS:
        raise ValueError(f"Un poligono mascherato deve avere tra 3 e {MAX_MASK_POINTS} vertici.")
    cleaned: list[list[float]] = []
    for pt in values:
        if not isinstance(pt, (list, tuple)) or len(pt) != 2:
            raise ValueError("Ogni vertice del poligono deve contenere esattamente [x, y].")
        px, py = float(pt[0]), float(pt[1])
        if not (0.0 <= px <= 1.0 and 0.0 <= py <= 1.0):
            raise ValueError("Le coordinate dei vertici devono essere comprese tra 0.0 e 1.0.")
        cleaned.append([round(px, 4), round(py, 4)])
    return cleaned


def mask_bbox_from_points(points: list[list[float]]) -> tuple[float, float, float, float]:
    """Calcola il rettangolo contenitore (x, y, w, h) da un poligono valido."""
    xs = [p[0] for p in points]
    ys = [p[1] for p in points]
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    w = round(max_x - min_x, 4)
    h = round(max_y - min_y, 4)
    if w < 0.01 or h < 0.01:
        raise ValueError("L'area poligonale disegnata è troppo piccola.")
    return round(min_x, 4), round(min_y, 4), w, h


def _clean_statuses(values: list[str]) -> list[str]:
    """Pulisce, limita lunghezza e rimuove duplicati dalla lista status di un token."""
    cleaned: list[str] = []
    seen: set[str] = set()
    for raw in values:
        text = raw.strip()[:MAX_STATUS_LENGTH]
        if not text:
            continue
        key = text.casefold()
        if key not in seen:
            seen.add(key)
            cleaned.append(text)
        if len(cleaned) >= MAX_TOKEN_STATUSES:
            break
    return cleaned


def preset_width_in_unit(width_ft: float, unit: DistanceUnit) -> float:
    """Converte la larghezza reale (in piedi) di una mappa preimpostata nell'unità scelta."""
    if unit == "sq":
        return round(width_ft / FEET_PER_SQUARE, 2)
    if unit == "m":
        return round(width_ft / FEET_PER_METER, 2)
    return round(width_ft, 2)


def compute_hp_status_label(hp_current: int | None, hp_max: int | None) -> str | None:
    """Restituisce lo stato salute narrativo (stile D&D 5e) senza esporre numeri esatti."""
    if hp_current is None or hp_max is None or hp_max <= 0:
        return None
    if hp_current <= 0:
        return "A terra"
    ratio = hp_current / hp_max
    if ratio >= 1.0:
        return "Illeso"
    if ratio > 0.5:
        return "Ferito"
    if ratio > 0.25:
        return "Sanguinante"
    return "Critico"


def _legacy_size_to_diameter_ft(legacy_size: float) -> float:
    """Converte la vecchia percentuale `size` (0.025..0.22) in diametro reale in piedi."""
    if legacy_size <= 0.05:
        return 3.5
    if legacy_size <= 0.08:
        return 5.0
    if legacy_size <= 0.11:
        return 10.0
    if legacy_size <= 0.15:
        return 15.0
    return 20.0


class FearSettings(BaseModel):
    """Configurazione e valore corrente dei Punti Paura (Fear)."""

    count: int = Field(default=0, ge=0, le=99, description="Valore corrente di Paura")
    visible: bool = Field(
        default=True,
        description="Se falso, l'indicatore di Paura viene nascosto sullo schermo giocatori",
    )
    size: FearSize = Field(
        default="md",
        description="Dimensione dell'indicatore di Paura sullo schermo giocatori",
    )
    show_pips: bool = Field(
        default=True,
        description="Mostra i segnalini/punti discreti accanto al numero",
    )


class Token(BaseModel):
    """Singolo token con coordinate normalizzate (0.0 - 1.0) e diametro reale in piedi."""

    id: str
    name: str = Field(min_length=1, max_length=40)
    kind: TokenKind = "pg"
    color: str = Field(default="#38bdf8", pattern=r"^#[0-9a-fA-F]{6}$")
    icon: str | None = None
    image: str | None = None
    x: float = Field(default=0.5, ge=0.0, le=1.0)
    y: float = Field(default=0.5, ge=0.0, le=1.0)
    diameter_ft: float = Field(
        default=5.0,
        ge=1.0,
        le=60.0,
        description="Diametro fisico del token in piedi (Medio = 5 ft / ~1.5 m)",
    )
    visible: bool = True
    show_name: bool = True
    statuses: list[str] = Field(default_factory=list)
    # Campi opzionali D&D 5e (privati sul GM; filtrati su /display in base a hp_display)
    hp_current: int | None = Field(default=None, ge=0, le=9999)
    hp_max: int | None = Field(default=None, ge=1, le=9999)
    hp_temp: int = Field(default=0, ge=0, le=999)
    ac: int | None = Field(default=None, ge=1, le=99)
    hp_display: HpDisplayMode = "hidden"

    @model_validator(mode="before")
    @classmethod
    def migrate_legacy_size(cls, data: Any) -> Any:
        """Migra eventuali salvataggi JSON precedenti che usavano il campo `size`."""
        if isinstance(data, dict) and "diameter_ft" not in data and "size" in data:
            copied = dict(data)
            try:
                copied["diameter_ft"] = _legacy_size_to_diameter_ft(float(copied["size"]))
            except (TypeError, ValueError):
                copied["diameter_ft"] = 5.0
            copied.pop("size", None)
            return copied
        return data

    @field_validator("icon")
    @classmethod
    def validate_icon(cls, value: str | None) -> str | None:
        return _validate_icon(value)

    @field_validator("statuses")
    @classmethod
    def validate_statuses(cls, value: list[str]) -> list[str]:
        return _clean_statuses(value)


class MapProp(BaseModel):
    """Ostacolo o oggetto interagibile posizionato sulla mappa in scala reale."""

    id: str
    name: str = Field(min_length=1, max_length=40)
    category: PropCategory = "obstacle"
    kind: str = "wall"
    shape: PropShape = "rect"
    color: str = Field(default="#64748b", pattern=r"^#[0-9a-fA-F]{6}$")
    image: str | None = None
    x: float = Field(default=0.5, ge=0.0, le=1.0)
    y: float = Field(default=0.5, ge=0.0, le=1.0)
    width_ft: float = Field(default=10.0, ge=1.0, le=120.0)
    height_ft: float = Field(default=4.0, ge=1.0, le=120.0)
    rotation: float = Field(default=0.0, ge=0.0, le=360.0)
    active: bool = False
    state_label: str = Field(default="", max_length=24)
    visible: bool = True
    show_name: bool = False

    @field_validator("kind")
    @classmethod
    def validate_kind(cls, value: str) -> str:
        return _validate_prop_kind(value)


class MapMask(BaseModel):
    """Area oscurata (rettangolare o poligonale spigolosa) per coprire zone ai giocatori."""

    id: str
    name: str = Field(min_length=1, max_length=40)
    x: float = Field(ge=0.0, le=1.0)
    y: float = Field(ge=0.0, le=1.0)
    w: float = Field(ge=0.01, le=1.0)
    h: float = Field(ge=0.01, le=1.0)
    style: MaskStyle = "black"
    points: list[list[float]] = Field(default_factory=list)
    revealed: bool = False

    @field_validator("points")
    @classmethod
    def validate_points(cls, value: list[list[float]]) -> list[list[float]]:
        return _clean_mask_points(value)


class MapRuler(BaseModel):
    """Linea di misurazione distanza in coordinate normalizzate (0.0 - 1.0)."""

    x1: float = Field(ge=0.0, le=1.0)
    y1: float = Field(ge=0.0, le=1.0)
    x2: float = Field(ge=0.0, le=1.0)
    y2: float = Field(ge=0.0, le=1.0)
    visible_to_players: bool = True


class InitiativeEntry(BaseModel):
    """Voce singola nel tracker iniziativa (usato in D&D 5e e sistemi a turni)."""

    id: str
    name: str = Field(min_length=1, max_length=40)
    kind: TokenKind = "pg"
    initiative: int = Field(default=10, ge=-20, le=99)
    token_id: str | None = None
    visible: bool = True


class InitiativeState(BaseModel):
    """Stato del tracker iniziativa e round sincronizzato tra GM e Display."""

    round: int = Field(default=1, ge=1, le=999)
    active_entry_id: str | None = None
    visible: bool = True
    show_in_combat: bool = True
    size: FearSize = "md"
    entries: list[InitiativeEntry] = Field(default_factory=list)


class SessionState(BaseModel):
    """Stato completo della sessione sincronizzato tra GM e Schermo Giocatori."""

    active_campaign_id: str | None = None
    game_system: GameSystem = DEFAULT_GAME_SYSTEM
    mode: ViewMode = "fear"
    fear: FearSettings = Field(default_factory=FearSettings)
    initiative: InitiativeState = Field(default_factory=InitiativeState)
    background: str | None = None
    combat_map: str | None = None
    map_scale_width: float = Field(
        default=120.0,
        gt=0.0,
        le=5000.0,
        description="Larghezza reale stimata della mappa nell'unità selezionata",
    )
    map_scale_unit: DistanceUnit = "ft"
    show_token_names: bool = True
    show_grid: bool = False
    snap_to_grid: bool = False
    ruler: MapRuler | None = None
    tokens: list[Token] = Field(default_factory=list)
    props: list[MapProp] = Field(default_factory=list)
    masks: list[MapMask] = Field(default_factory=list)

    def map_width_ft(self) -> float:
        """Restituisce la larghezza reale della mappa convertita in piedi."""
        if self.map_scale_unit == "m":
            return self.map_scale_width * FEET_PER_METER
        if self.map_scale_unit == "sq":
            return self.map_scale_width * FEET_PER_SQUARE
        return self.map_scale_width

    def token_width_ratio(self, token: Token) -> float:
        """Rapporto proporzionale (diametro token / larghezza mappa) in [0.005, 1.0]."""
        map_ft = max(1.0, self.map_width_ft())
        return max(0.005, min(1.0, token.diameter_ft / map_ft))

    def to_gm_payload(self) -> dict:
        """Restituisce lo stato completo destinato alla Console Master."""
        data = self.model_dump()
        preset = get_builtin_map_preset(self.combat_map)
        data["map_scale_locked"] = preset is not None
        data["map_grid_cols"] = int(preset["cols"]) if preset else None
        data["map_grid_rows"] = int(preset["rows"]) if preset else None

        active_token_id = None
        if self.initiative.active_entry_id:
            for entry in self.initiative.entries:
                if entry.id == self.initiative.active_entry_id:
                    active_token_id = entry.token_id
                    break
        data["active_turn_token_id"] = active_token_id
        return data

    def to_display_payload(self) -> dict:
        """Restituisce lo stato filtrato per i giocatori (privacy su nemici nascosti, PF e CA)."""
        data = self.model_dump()
        preset = get_builtin_map_preset(self.combat_map)
        data["map_scale_locked"] = preset is not None
        data["map_grid_cols"] = int(preset["cols"]) if preset else None
        data["map_grid_rows"] = int(preset["rows"]) if preset else None
        hidden_token_ids = {t.id for t in self.tokens if not t.visible}

        # Filtra i token visibili e applica la privacy su CA e PF in base a hp_display
        display_tokens: list[dict] = []
        for token in data["tokens"]:
            if not token["visible"]:
                continue
            token["ac"] = None
            hp_mode = token.get("hp_display", "hidden")
            hp_cur = token.get("hp_current")
            hp_max = token.get("hp_max")
            label = compute_hp_status_label(hp_cur, hp_max)
            ratio = (
                round(max(0.0, min(1.0, hp_cur / hp_max)), 3)
                if (hp_cur is not None and hp_max is not None and hp_max > 0)
                else None
            )

            if hp_mode == "hidden" or ratio is None:
                token["hp_current"] = None
                token["hp_max"] = None
                token["hp_temp"] = 0
                token["hp_label"] = None
                token["hp_ratio"] = None
            elif hp_mode == "status":
                token["hp_current"] = None
                token["hp_max"] = None
                token["hp_temp"] = 0
                token["hp_label"] = label
                token["hp_ratio"] = None
            elif hp_mode == "bar":
                token["hp_current"] = None
                token["hp_max"] = None
                token["hp_temp"] = 0
                token["hp_label"] = label
                token["hp_ratio"] = ratio
            else:  # "numbers"
                token["hp_label"] = label
                token["hp_ratio"] = ratio
            display_tokens.append(token)
        data["tokens"] = display_tokens

        # Filtra l'iniziativa nascondendo sia voci nascoste sia voci legate a token nascosti
        visible_entries: list[dict] = []
        active_id = data["initiative"].get("active_entry_id")
        active_token_id: str | None = None
        active_is_visible = False
        for entry in data["initiative"]["entries"]:
            linked_id = entry.get("token_id")
            if not entry.get("visible", True):
                continue
            if linked_id and linked_id in hidden_token_ids:
                continue
            visible_entries.append(entry)
            if entry["id"] == active_id:
                active_is_visible = True
                active_token_id = linked_id
        data["initiative"]["entries"] = visible_entries
        if not active_is_visible:
            data["initiative"]["active_entry_id"] = None
        data["active_turn_token_id"] = active_token_id

        data["props"] = [prop for prop in data["props"] if prop["visible"]]
        data["masks"] = [mask for mask in data["masks"] if not mask["revealed"]]
        if self.ruler is not None and not self.ruler.visible_to_players:
            data["ruler"] = None
        return data

    def to_storage_json(self) -> str:
        """Serializza lo stato persistente su disco (esclude il righello temporaneo)."""
        persisted = self.model_copy(update={"ruler": None})
        return persisted.model_dump_json(indent=2)


class Scenario(BaseModel):
    """Scena o incontro salvato all'interno di una campagna."""

    id: str
    name: str = Field(min_length=1, max_length=60)
    mode: ViewMode = "combat"
    background: str | None = None
    combat_map: str | None = None
    map_scale_width: float = Field(default=120.0, gt=0.0, le=5000.0)
    map_scale_unit: DistanceUnit = "ft"
    show_token_names: bool = True
    show_grid: bool = False
    snap_to_grid: bool = False
    tokens: list[Token] = Field(default_factory=list)
    props: list[MapProp] = Field(default_factory=list)
    masks: list[MapMask] = Field(default_factory=list)


class Campaign(BaseModel):
    """Campagna salvata con proprio stato, token, Paura e raccolta di scenari."""

    id: str
    name: str = Field(min_length=1, max_length=60)
    state: SessionState = Field(default_factory=SessionState)
    scenarios: list[Scenario] = Field(default_factory=list)


class CampaignCollection(BaseModel):
    """Archivio locale di tutte le campagne salvate (data/campaigns.json)."""

    campaigns: list[Campaign] = Field(default_factory=list)


# --- Modelli di input per le API REST della Console Master ---


class FearDeltaRequest(BaseModel):
    delta: int = Field(ge=-20, le=20)


class FearUpdateRequest(BaseModel):
    count: int | None = Field(default=None, ge=0, le=99)
    visible: bool | None = None
    size: FearSize | None = None
    show_pips: bool | None = None


class GameSystemUpdateRequest(BaseModel):
    game_system: GameSystem


class ModeUpdateRequest(BaseModel):
    mode: ViewMode


class BackgroundUpdateRequest(BaseModel):
    background: str | None = None


class MapUpdateRequest(BaseModel):
    combat_map: str | None = None


class MapScaleUpdateRequest(BaseModel):
    map_scale_width: float | None = Field(default=None, gt=0.0, le=5000.0)
    map_scale_unit: DistanceUnit | None = None


class MapOptionsUpdateRequest(BaseModel):
    show_token_names: bool | None = None
    show_prop_names: bool | None = None
    show_grid: bool | None = None
    snap_to_grid: bool | None = None


class RulerUpdateRequest(BaseModel):
    ruler: MapRuler | None = None


class TokenCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    kind: TokenKind = "pg"
    color: str | None = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")
    icon: str | None = None
    image: str | None = None
    x: float = Field(default=0.5, ge=0.0, le=1.0)
    y: float = Field(default=0.5, ge=0.0, le=1.0)
    diameter_ft: float = Field(default=5.0, ge=1.0, le=60.0)
    visible: bool = True
    show_name: bool | None = None
    statuses: list[str] = Field(default_factory=list)
    hp_current: int | None = Field(default=None, ge=0, le=9999)
    hp_max: int | None = Field(default=None, ge=1, le=9999)
    hp_temp: int = Field(default=0, ge=0, le=999)
    ac: int | None = Field(default=None, ge=1, le=99)
    hp_display: HpDisplayMode = "hidden"

    @field_validator("icon")
    @classmethod
    def validate_icon(cls, value: str | None) -> str | None:
        return _validate_icon(value)

    @field_validator("statuses")
    @classmethod
    def validate_statuses(cls, value: list[str]) -> list[str]:
        return _clean_statuses(value)


class TokenUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=40)
    kind: TokenKind | None = None
    color: str | None = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")
    icon: str | None = None
    clear_icon: bool = False
    image: str | None = None
    clear_image: bool = False
    x: float | None = Field(default=None, ge=0.0, le=1.0)
    y: float | None = Field(default=None, ge=0.0, le=1.0)
    diameter_ft: float | None = Field(default=None, ge=1.0, le=60.0)
    visible: bool | None = None
    show_name: bool | None = None
    statuses: list[str] | None = None
    hp_current: int | None = Field(default=None, ge=0, le=9999)
    hp_max: int | None = Field(default=None, ge=1, le=9999)
    hp_temp: int | None = Field(default=None, ge=0, le=999)
    hp_delta: int | None = Field(default=None, ge=-9999, le=9999)
    clear_hp: bool = False
    ac: int | None = Field(default=None, ge=1, le=99)
    clear_ac: bool = False
    hp_display: HpDisplayMode | None = None
    persist: bool = True

    def is_position_only(self) -> bool:
        has_coords = self.x is not None or self.y is not None
        other_changed = any(
            [
                self.name is not None,
                self.kind is not None,
                self.color is not None,
                self.icon is not None,
                self.clear_icon,
                self.image is not None,
                self.clear_image,
                self.diameter_ft is not None,
                self.visible is not None,
                self.show_name is not None,
                self.statuses is not None,
                self.hp_current is not None,
                self.hp_max is not None,
                self.hp_temp is not None,
                self.hp_delta is not None,
                self.clear_hp,
                self.ac is not None,
                self.clear_ac,
                self.hp_display is not None,
            ]
        )
        return has_coords and not other_changed

    @field_validator("icon")
    @classmethod
    def validate_icon(cls, value: str | None) -> str | None:
        return _validate_icon(value)

    @field_validator("statuses")
    @classmethod
    def validate_statuses(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        return _clean_statuses(value)


class PropCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    category: PropCategory = "obstacle"
    kind: str = "wall"
    shape: PropShape = "rect"
    color: str | None = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")
    image: str | None = None
    x: float = Field(default=0.5, ge=0.0, le=1.0)
    y: float = Field(default=0.5, ge=0.0, le=1.0)
    width_ft: float = Field(default=10.0, ge=1.0, le=120.0)
    height_ft: float = Field(default=4.0, ge=1.0, le=120.0)
    rotation: float = Field(default=0.0, ge=0.0, le=360.0)
    active: bool = False
    state_label: str = Field(default="", max_length=24)
    visible: bool = True
    show_name: bool = False

    @field_validator("kind")
    @classmethod
    def validate_kind(cls, value: str) -> str:
        return _validate_prop_kind(value)


class PropUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=40)
    category: PropCategory | None = None
    kind: str | None = None
    shape: PropShape | None = None
    color: str | None = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")
    image: str | None = None
    clear_image: bool = False
    x: float | None = Field(default=None, ge=0.0, le=1.0)
    y: float | None = Field(default=None, ge=0.0, le=1.0)
    width_ft: float | None = Field(default=None, ge=1.0, le=120.0)
    height_ft: float | None = Field(default=None, ge=1.0, le=120.0)
    rotation: float | None = Field(default=None, ge=0.0, le=360.0)
    active: bool | None = None
    state_label: str | None = Field(default=None, max_length=24)
    visible: bool | None = None
    show_name: bool | None = None
    persist: bool = True

    def is_position_only(self) -> bool:
        has_coords = self.x is not None or self.y is not None
        other_changed = any(
            [
                self.name is not None,
                self.category is not None,
                self.kind is not None,
                self.shape is not None,
                self.color is not None,
                self.image is not None,
                self.clear_image,
                self.width_ft is not None,
                self.height_ft is not None,
                self.rotation is not None,
                self.active is not None,
                self.state_label is not None,
                self.visible is not None,
                self.show_name is not None,
            ]
        )
        return has_coords and not other_changed

    @field_validator("kind")
    @classmethod
    def validate_kind(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return _validate_prop_kind(value)


class MaskCreateRequest(BaseModel):
    name: str = Field(default="Area coperta", min_length=1, max_length=40)
    x: float | None = Field(default=None, ge=0.0, le=1.0)
    y: float | None = Field(default=None, ge=0.0, le=1.0)
    w: float | None = Field(default=None, ge=0.01, le=1.0)
    h: float | None = Field(default=None, ge=0.01, le=1.0)
    style: MaskStyle = "black"
    points: list[list[float]] = Field(default_factory=list)
    revealed: bool = False

    @field_validator("points")
    @classmethod
    def validate_points(cls, value: list[list[float]]) -> list[list[float]]:
        return _clean_mask_points(value)

    @model_validator(mode="after")
    def validate_geometry(self) -> "MaskCreateRequest":
        if self.points:
            self.x, self.y, self.w, self.h = mask_bbox_from_points(self.points)
        elif any(v is None for v in (self.x, self.y, self.w, self.h)):
            raise ValueError("Specifica (x, y, w, h) oppure almeno 3 vertici in 'points'.")
        return self


class MaskUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=40)
    x: float | None = Field(default=None, ge=0.0, le=1.0)
    y: float | None = Field(default=None, ge=0.0, le=1.0)
    w: float | None = Field(default=None, ge=0.01, le=1.0)
    h: float | None = Field(default=None, ge=0.01, le=1.0)
    style: MaskStyle | None = None
    points: list[list[float]] | None = None
    revealed: bool | None = None

    @field_validator("points")
    @classmethod
    def validate_points(cls, value: list[list[float]] | None) -> list[list[float]] | None:
        if value is None:
            return None
        cleaned = _clean_mask_points(value)
        if cleaned:
            mask_bbox_from_points(cleaned)
        return cleaned


class AssetSectionCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=40)


class InitiativeSettingsUpdateRequest(BaseModel):
    round: int | None = Field(default=None, ge=1, le=999)
    active_entry_id: str | None = None
    clear_active: bool = False
    visible: bool | None = None
    show_in_combat: bool | None = None
    size: FearSize | None = None


class InitiativeFromTokenRequest(BaseModel):
    initiative: int | None = Field(default=None, ge=-20, le=99)
    roll: bool = False


class InitiativeEntryCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    kind: TokenKind = "pg"
    initiative: int = Field(default=10, ge=-20, le=99)
    token_id: str | None = None
    visible: bool = True


class InitiativeEntryUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=40)
    kind: TokenKind | None = None
    initiative: int | None = Field(default=None, ge=-20, le=99)
    visible: bool | None = None


class InitiativeImportRequest(BaseModel):
    roll_enemies: bool = True


class CampaignCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    game_system: GameSystem = DEFAULT_GAME_SYSTEM
    copy_current: bool = False


class ScenarioSaveRequest(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    overwrite_id: str | None = None


class ScenarioLoadRequest(BaseModel):
    keep_pcs: bool = True
