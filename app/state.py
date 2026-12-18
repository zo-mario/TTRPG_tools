"""Gestione centralizzata dello stato di sessione in Python."""

from uuid import uuid4

from app.models import (
    FearUpdateRequest,
    SessionState,
    Token,
    TokenCreateRequest,
    TokenUpdateRequest,
    ViewMode,
)

DEFAULT_TOKEN_COLORS: dict[str, str] = {
    "pg": "#38bdf8",
    "enemy": "#ef4444",
}


class StateStore:
    """Mantiene lo stato corrente della sessione e applica mutazioni validate."""

    def __init__(self, initial_state: SessionState | None = None) -> None:
        self._state: SessionState = initial_state or SessionState()

    @property
    def state(self) -> SessionState:
        """Ritorna lo stato corrente della sessione."""
        return self._state

    def adjust_fear(self, delta: int) -> SessionState:
        """Incrementa o decrementa i Punti Paura rimanendo nell'intervallo [0, 99]."""
        new_count = max(0, min(99, self._state.fear.count + delta))
        self._state.fear.count = new_count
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
        return self._state

    def set_mode(self, mode: ViewMode) -> SessionState:
        """Imposta la vista attiva (fear, narrative o combat)."""
        self._state.mode = mode
        return self._state

    def set_background(self, background: str | None) -> SessionState:
        """Seleziona l'immagine di sfondo narrativo (o None per sfondo neutro)."""
        self._state.background = background
        return self._state

    def set_combat_map(self, combat_map: str | None) -> SessionState:
        """Seleziona la mappa di combattimento (o None per area neutra)."""
        self._state.combat_map = combat_map
        return self._state

    def add_token(self, payload: TokenCreateRequest) -> Token:
        """Crea e aggiunge un nuovo token con coordinate normalizzate."""
        color = payload.color or DEFAULT_TOKEN_COLORS[payload.kind]
        token = Token(
            id=uuid4().hex[:10],
            name=payload.name.strip(),
            kind=payload.kind,
            color=color,
            image=payload.image,
            x=round(payload.x, 4),
            y=round(payload.y, 4),
            size=round(payload.size, 4),
            visible=payload.visible,
        )
        self._state.tokens.append(token)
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
        if payload.clear_image:
            token.image = None
        elif payload.image is not None:
            token.image = payload.image
        if payload.x is not None:
            token.x = round(payload.x, 4)
        if payload.y is not None:
            token.y = round(payload.y, 4)
        if payload.size is not None:
            token.size = round(payload.size, 4)
        if payload.visible is not None:
            token.visible = payload.visible

        return token

    def remove_token(self, token_id: str) -> bool:
        """Rimuove un token per ID; ritorna True se trovato e rimosso."""
        before = len(self._state.tokens)
        self._state.tokens = [t for t in self._state.tokens if t.id != token_id]
        return len(self._state.tokens) < before

    def clear_tokens(self) -> None:
        """Rimuove tutti i token dalla mappa."""
        self._state.tokens = []

    def _find_token(self, token_id: str) -> Token | None:
        for token in self._state.tokens:
            if token.id == token_id:
                return token
        return None
