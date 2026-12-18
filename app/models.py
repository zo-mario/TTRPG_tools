"""Modelli dati e validazione Pydantic per lo stato della sessione Daggerheart."""

from typing import Literal

from pydantic import BaseModel, Field

ViewMode = Literal["fear", "narrative", "combat"]
FearSize = Literal["sm", "md", "lg"]
TokenKind = Literal["pg", "enemy"]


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
    """Singolo token posizionato sulla mappa con coordinate normalizzate (0.0 - 1.0)."""

    id: str
    name: str = Field(min_length=1, max_length=40)
    kind: TokenKind = "pg"
    color: str = Field(default="#38bdf8", pattern=r"^#[0-9a-fA-F]{6}$")
    image: str | None = None
    x: float = Field(default=0.5, ge=0.0, le=1.0)
    y: float = Field(default=0.5, ge=0.0, le=1.0)
    size: float = Field(default=0.065, ge=0.025, le=0.18)
    visible: bool = True


class SessionState(BaseModel):
    """Stato completo della sessione sincronizzato tra GM e Schermo Giocatori."""

    mode: ViewMode = "fear"
    fear: FearSettings = Field(default_factory=FearSettings)
    background: str | None = None
    combat_map: str | None = None
    tokens: list[Token] = Field(default_factory=list)

    def to_gm_payload(self) -> dict:
        """Restituisce lo stato completo destinato alla Console Master."""
        return self.model_dump()

    def to_display_payload(self) -> dict:
        """Restituisce lo stato filtrato per i giocatori (solo token visibili)."""
        data = self.model_dump()
        data["tokens"] = [token for token in data["tokens"] if token["visible"]]
        return data


# --- Modelli di input per le API REST della Console Master ---


class FearDeltaRequest(BaseModel):
    """Richiesta di incremento/decremento rapido dei Punti Paura."""

    delta: int = Field(ge=-20, le=20)


class FearUpdateRequest(BaseModel):
    """Aggiornamento parziale dei Punti Paura e delle opzioni di visualizzazione."""

    count: int | None = Field(default=None, ge=0, le=99)
    visible: bool | None = None
    size: FearSize | None = None
    show_pips: bool | None = None


class ModeUpdateRequest(BaseModel):
    """Cambio rapido della modalità di visualizzazione attiva."""

    mode: ViewMode


class BackgroundUpdateRequest(BaseModel):
    """Selezione dello sfondo narrativo (None = sfondo neutro scuro)."""

    background: str | None = None


class MapUpdateRequest(BaseModel):
    """Selezione della mappa di combattimento (None = sfondo neutro scuro)."""

    combat_map: str | None = None


class TokenCreateRequest(BaseModel):
    """Dati per aggiungere un nuovo token sulla mappa."""

    name: str = Field(min_length=1, max_length=40)
    kind: TokenKind = "pg"
    color: str | None = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")
    image: str | None = None
    x: float = Field(default=0.5, ge=0.0, le=1.0)
    y: float = Field(default=0.5, ge=0.0, le=1.0)
    size: float = Field(default=0.065, ge=0.025, le=0.18)
    visible: bool = True


class TokenUpdateRequest(BaseModel):
    """Aggiornamento parziale di un token (posizione, visibilità, aspetto)."""

    name: str | None = Field(default=None, min_length=1, max_length=40)
    kind: TokenKind | None = None
    color: str | None = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")
    image: str | None = None
    clear_image: bool = False
    x: float | None = Field(default=None, ge=0.0, le=1.0)
    y: float | None = Field(default=None, ge=0.0, le=1.0)
    size: float | None = Field(default=None, ge=0.025, le=0.18)
    visible: bool | None = None
