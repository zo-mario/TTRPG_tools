"""Gestione connessioni WebSocket e broadcast in tempo reale tra GM e Display."""

from typing import Literal

from fastapi import WebSocket

from app.models import MapProp, MapRuler, SessionState, Token

ClientRole = Literal["gm", "display"]


class ConnectionManager:
    """Tiene traccia dei client WebSocket suddivisi per ruolo (gm / display)."""

    def __init__(self) -> None:
        self._gm_clients: set[WebSocket] = set()
        self._display_clients: set[WebSocket] = set()

    @property
    def display_count(self) -> int:
        """Numero di finestre Schermo Giocatori attualmente connesse."""
        return len(self._display_clients)

    @property
    def gm_count(self) -> int:
        """Numero di Console Master attualmente connesse."""
        return len(self._gm_clients)

    async def connect(self, websocket: WebSocket, role: ClientRole) -> None:
        """Accetta una connessione WebSocket e la registra nel gruppo corretto."""
        await websocket.accept()
        self._bucket(role).add(websocket)

    def disconnect(self, websocket: WebSocket, role: ClientRole) -> None:
        """Rimuove una connessione chiusa dal registro."""
        self._bucket(role).discard(websocket)

    async def send_state_to_one(
        self, websocket: WebSocket, role: ClientRole, state: SessionState
    ) -> None:
        """Invia lo stato iniziale a un singolo client appena connesso."""
        payload = self._build_message(role, state)
        await websocket.send_json(payload)

    async def broadcast_state(self, state: SessionState) -> None:
        """Trasmette lo stato aggiornato a tutti i client connessi."""
        await self._broadcast_role("gm", state)
        await self._broadcast_role("display", state)

    async def broadcast_token_move(
        self, token: Token, exclude_gm: WebSocket | None = None
    ) -> None:
        """Invia un aggiornamento leggero solo coordinate (niente payload completo)."""
        message = {
            "type": "token_move",
            "id": token.id,
            "x": token.x,
            "y": token.y,
        }
        await self._send_raw_to_role("gm", message, exclude=exclude_gm)
        # Rispetta la privacy: i token nascosti non vengono mai inviati allo schermo giocatori
        if token.visible:
            await self._send_raw_to_role("display", message)

    async def broadcast_prop_move(
        self, prop: MapProp, exclude_gm: WebSocket | None = None
    ) -> None:
        """Invia un aggiornamento leggero solo coordinate per un ostacolo/oggetto."""
        message = {
            "type": "prop_move",
            "id": prop.id,
            "x": prop.x,
            "y": prop.y,
        }
        await self._send_raw_to_role("gm", message, exclude=exclude_gm)
        if prop.visible:
            await self._send_raw_to_role("display", message)

    async def broadcast_ruler_move(
        self, ruler: MapRuler | None, exclude_gm: WebSocket | None = None
    ) -> None:
        """Invia un aggiornamento leggero dedicato al solo righello di misurazione."""
        gm_msg = {
            "type": "ruler_move",
            "ruler": ruler.model_dump() if ruler is not None else None,
        }
        display_ruler = (
            ruler.model_dump()
            if (ruler is not None and ruler.visible_to_players)
            else None
        )
        display_msg = {
            "type": "ruler_move",
            "ruler": display_ruler,
        }
        await self._send_raw_to_role("gm", gm_msg, exclude=exclude_gm)
        await self._send_raw_to_role("display", display_msg)

    async def broadcast_presence(
        self, state: SessionState, exclude: WebSocket | None = None
    ) -> None:
        """Aggiorna le Console Master quando cambia il numero di client connessi."""
        await self._broadcast_role("gm", state, exclude=exclude)

    async def _send_raw_to_role(
        self,
        role: ClientRole,
        message: dict,
        exclude: WebSocket | None = None,
    ) -> None:
        clients = [ws for ws in self._bucket(role) if ws is not exclude]
        if not clients:
            return
        stale: list[WebSocket] = []
        for ws in clients:
            try:
                await ws.send_json(message)
            except Exception:
                stale.append(ws)
        for ws in stale:
            self.disconnect(ws, role)

    async def broadcast_shutdown(self) -> None:
        """Notifica tutte le finestre aperte (GM e Display) che il server sta per spegnersi."""
        message = {"type": "shutdown"}
        all_clients = list(self._gm_clients) + list(self._display_clients)
        for ws in all_clients:
            try:
                await ws.send_json(message)
                await ws.close(code=1000)
            except Exception:
                pass
        self._gm_clients.clear()
        self._display_clients.clear()

    async def _broadcast_role(
        self,
        role: ClientRole,
        state: SessionState,
        exclude: WebSocket | None = None,
    ) -> None:
        clients = [ws for ws in self._bucket(role) if ws is not exclude]
        if not clients:
            return

        message = self._build_message(role, state)
        stale: list[WebSocket] = []

        for ws in clients:
            try:
                await ws.send_json(message)
            except Exception:
                stale.append(ws)

        for ws in stale:
            self.disconnect(ws, role)

    def _build_message(self, role: ClientRole, state: SessionState) -> dict:
        if role == "display":
            return {
                "type": "state",
                "state": state.to_display_payload(),
            }
        return {
            "type": "state",
            "state": state.to_gm_payload(),
            "meta": {
                "display_clients": self.display_count,
                "gm_clients": self.gm_count,
            },
        }

    def _bucket(self, role: ClientRole) -> set[WebSocket]:
        return self._display_clients if role == "display" else self._gm_clients
