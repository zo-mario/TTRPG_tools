"""Test automatici per Daggerheart Dual-Screen Table."""

import json
from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app
from app.models import SessionState, Token

PNG_HEADER = b"\x89PNG\r\n\x1a\n"


def _make_client(
    tmp_path: Path,
    on_shutdown=None,
) -> tuple[TestClient, Path, Path]:
    assets_dir = tmp_path / "assets"
    state_file = tmp_path / "data" / "session_state.json"
    app = create_app(
        assets_dir=assets_dir,
        state_file=state_file,
        on_shutdown=on_shutdown,
    )
    return TestClient(app), assets_dir, state_file


def test_health_and_pages(tmp_path: Path) -> None:
    client, _, _ = _make_client(tmp_path)

    assert client.get("/health").json() == {"status": "ok", "app": "daggerheart-table"}
    assert client.get("/", follow_redirects=False).status_code == 307
    assert client.get("/gm").status_code == 200
    assert client.get("/display").status_code == 200


def test_fear_controls_and_clamping(tmp_path: Path) -> None:
    client, _, _ = _make_client(tmp_path)

    res = client.post("/api/fear/delta", json={"delta": -5})
    assert res.status_code == 200
    assert res.json()["state"]["fear"]["count"] == 0

    client.post("/api/fear/delta", json={"delta": 4})
    res = client.patch(
        "/api/fear",
        json={"count": 7, "visible": False, "size": "lg", "show_pips": False},
    )
    assert res.status_code == 200
    fear = res.json()["state"]["fear"]
    assert fear == {"count": 7, "visible": False, "size": "lg", "show_pips": False}

    assert client.patch("/api/fear", json={"count": -1}).status_code == 422


def test_mode_switching(tmp_path: Path) -> None:
    client, _, _ = _make_client(tmp_path)

    for mode in ("narrative", "combat", "fear"):
        res = client.put("/api/mode", json={"mode": mode})
        assert res.status_code == 200
        assert res.json()["state"]["mode"] == mode

    assert client.put("/api/mode", json={"mode": "invalid"}).status_code == 422


def test_assets_scanning_serving_and_security(tmp_path: Path) -> None:
    client, assets_dir, _ = _make_client(tmp_path)

    (assets_dir / "backgrounds" / "taverna.webp").write_bytes(PNG_HEADER)
    (assets_dir / "backgrounds" / "note.txt").write_text("ignorato", encoding="utf-8")
    (assets_dir / "maps" / "ponte.png").write_bytes(PNG_HEADER)
    (assets_dir / "tokens" / "goblin.jpg").write_bytes(PNG_HEADER)

    listing = client.get("/api/assets").json()
    assert listing["backgrounds"] == ["taverna.webp"]
    assert listing["maps"] == ["ponte.png"]
    assert listing["tokens"] == ["goblin.jpg"]

    assert client.get("/assets/backgrounds/taverna.webp").status_code == 200
    assert client.get("/assets/maps/ponte.png").status_code == 200
    assert client.get("/assets/backgrounds/note.txt").status_code == 404
    assert client.get("/assets/backgrounds/..%2Fmaps%2Fponte.png").status_code == 404

    assert client.put("/api/background", json={"background": "taverna.webp"}).status_code == 200
    assert client.put("/api/background", json={"background": "inesistente.png"}).status_code == 404
    assert client.put("/api/map", json={"combat_map": "ponte.png"}).status_code == 200


def test_token_map_scale_proportions() -> None:
    # Mappa larga 100 ft: un token Medio (5 ft) occupa esattamente il 5% della larghezza
    state_ft = SessionState(map_scale_width=100.0, map_scale_unit="ft")
    medium = Token(id="t1", name="Lyra", diameter_ft=5.0)
    large = Token(id="t2", name="Ogre", diameter_ft=10.0)
    assert abs(state_ft.token_width_ratio(medium) - 0.05) < 1e-6
    assert abs(state_ft.token_width_ratio(large) - 0.10) < 1e-6

    # Mappa larga 30 m (~98.43 ft): un token Medio (5 ft ≈ 1.52 m) occupa ~5.08% (= 1.52 m reali)
    state_m = SessionState(map_scale_width=30.0, map_scale_unit="m")
    rendered_meters = state_m.token_width_ratio(medium) * 30.0
    assert abs(rendered_meters - 1.524) < 0.02

    # Mappa larga 20 quadretti (100 ft): un token Medio (1 quadretto) occupa il 5%
    state_sq = SessionState(map_scale_width=20.0, map_scale_unit="sq")
    assert abs(state_sq.token_width_ratio(medium) - 0.05) < 1e-6


def test_tokens_edit_diameter_statuses_and_websocket_visibility(tmp_path: Path) -> None:
    client, assets_dir, _ = _make_client(tmp_path)
    (assets_dir / "tokens" / "hero.png").write_bytes(PNG_HEADER)

    with (
        client.websocket_connect("/ws?role=display") as ws_display,
        client.websocket_connect("/ws?role=gm") as ws_gm,
    ):
        init_display = ws_display.receive_json()
        init_gm = ws_gm.receive_json()
        assert init_display["state"]["tokens"] == []
        assert init_gm["meta"]["display_clients"] == 1

        res_pg = client.post(
            "/api/tokens",
            json={
                "name": "Lyra",
                "kind": "pg",
                "image": "hero.png",
                "x": 0.25,
                "y": 0.75,
                "diameter_ft": 5.0,
                "visible": True,
            },
        )
        assert res_pg.status_code == 201
        pg_id = res_pg.json()["token"]["id"]

        msg_display = ws_display.receive_json()
        msg_gm = ws_gm.receive_json()
        assert len(msg_display["state"]["tokens"]) == 1
        assert len(msg_gm["state"]["tokens"]) == 1

        # Modifica diametro fisico, icona e aggiunge status (con deduplicazione e pulizia spazi)
        res_edit = client.patch(
            f"/api/tokens/{pg_id}",
            json={
                "diameter_ft": 10.0,
                "icon": "sword",
                "clear_image": True,
                "statuses": [" Vulnerabile ", "vulnerabile", "Trattenuto", ""],
            },
        )
        assert res_edit.status_code == 200
        updated_token = res_edit.json()["token"]
        assert updated_token["diameter_ft"] == 10.0
        assert updated_token["icon"] == "sword"
        assert updated_token["image"] is None
        assert updated_token["statuses"] == ["Vulnerabile", "Trattenuto"]

        msg_display = ws_display.receive_json()
        msg_gm = ws_gm.receive_json()
        assert msg_display["state"]["tokens"][0]["diameter_ft"] == 10.0
        assert msg_display["state"]["tokens"][0]["icon"] == "sword"
        assert msg_display["state"]["tokens"][0]["statuses"] == ["Vulnerabile", "Trattenuto"]

        # Icona non valida viene rifiutata; clear_icon rimuove l'icona
        assert client.patch(f"/api/tokens/{pg_id}", json={"icon": "non_esiste"}).status_code == 422
        res_clear = client.patch(f"/api/tokens/{pg_id}", json={"clear_icon": True})
        assert res_clear.status_code == 200
        assert res_clear.json()["token"]["icon"] is None
        ws_display.receive_json()
        ws_gm.receive_json()

        # Nemico nascosto: visibile solo al GM
        res_enemy = client.post(
            "/api/tokens",
            json={"name": "Ombra", "kind": "enemy", "x": 0.8, "y": 0.2, "visible": False},
        )
        assert res_enemy.status_code == 201
        enemy_id = res_enemy.json()["token"]["id"]

        msg_display = ws_display.receive_json()
        msg_gm = ws_gm.receive_json()
        assert len(msg_display["state"]["tokens"]) == 1
        assert len(msg_gm["state"]["tokens"]) == 2

        # Coordinate e diametri fuori intervallo rifiutati
        assert client.patch(f"/api/tokens/{pg_id}", json={"x": 1.2}).status_code == 422
        assert client.patch(f"/api/tokens/{pg_id}", json={"y": -0.1}).status_code == 422
        assert client.patch(f"/api/tokens/{pg_id}", json={"diameter_ft": 0.2}).status_code == 422
        assert client.patch(f"/api/tokens/{pg_id}", json={"diameter_ft": 90.0}).status_code == 422

        # Rivela il nemico e verifica aggiornamento immediato sul Display
        res_reveal = client.patch(f"/api/tokens/{enemy_id}", json={"visible": True, "x": 0.6})
        assert res_reveal.status_code == 200
        msg_display = ws_display.receive_json()
        assert len(msg_display["state"]["tokens"]) == 2
        assert any(t["id"] == enemy_id and t["x"] == 0.6 for t in msg_display["state"]["tokens"])


def test_map_scale_and_ruler_visibility_sync(tmp_path: Path) -> None:
    client, _, _ = _make_client(tmp_path)

    with (
        client.websocket_connect("/ws?role=display") as ws_display,
        client.websocket_connect("/ws?role=gm") as ws_gm,
    ):
        ws_display.receive_json()
        ws_gm.receive_json()

        res_scale = client.patch(
            "/api/map/scale",
            json={"map_scale_width": 40, "map_scale_unit": "m"},
        )
        assert res_scale.status_code == 200
        msg_display = ws_display.receive_json()
        ws_gm.receive_json()
        assert msg_display["state"]["map_scale_width"] == 40
        assert msg_display["state"]["map_scale_unit"] == "m"

        # Righello pubblico: invia messaggio leggero `ruler_move` a GM e Display
        res_pub = client.put(
            "/api/ruler",
            json={
                "ruler": {
                    "x1": 0.1,
                    "y1": 0.2,
                    "x2": 0.6,
                    "y2": 0.2,
                    "visible_to_players": True,
                }
            },
        )
        assert res_pub.status_code == 200
        msg_display = ws_display.receive_json()
        msg_gm = ws_gm.receive_json()
        assert msg_display["type"] == "ruler_move"
        assert msg_display["ruler"] is not None
        assert msg_gm["type"] == "ruler_move"
        assert msg_gm["ruler"]["x2"] == 0.6

        # Righello privato del GM: filtrato sullo schermo giocatori
        res_priv = client.put(
            "/api/ruler",
            json={
                "ruler": {
                    "x1": 0.2,
                    "y1": 0.2,
                    "x2": 0.8,
                    "y2": 0.8,
                    "visible_to_players": False,
                }
            },
        )
        assert res_priv.status_code == 200
        msg_display = ws_display.receive_json()
        msg_gm = ws_gm.receive_json()
        assert msg_display == {"type": "ruler_move", "ruler": None}
        assert msg_gm["type"] == "ruler_move"
        assert msg_gm["ruler"] is not None

        assert client.put("/api/ruler", json={"ruler": None}).status_code == 200
        msg_display = ws_display.receive_json()
        msg_gm = ws_gm.receive_json()
        assert msg_display == {"type": "ruler_move", "ruler": None}
        assert msg_gm == {"type": "ruler_move", "ruler": None}


def test_token_move_delta_and_deferred_disk_persistence(tmp_path: Path) -> None:
    client, _, state_file = _make_client(tmp_path)

    with (
        client.websocket_connect("/ws?role=display") as ws_display,
        client.websocket_connect("/ws?role=gm") as ws_gm,
    ):
        ws_display.receive_json()
        ws_gm.receive_json()

        r_vis = client.post(
            "/api/tokens",
            json={"name": "Lyra", "kind": "pg", "x": 0.2, "y": 0.2, "visible": True},
        )
        vis_id = r_vis.json()["token"]["id"]
        ws_display.receive_json()
        ws_gm.receive_json()

        r_hid = client.post(
            "/api/tokens",
            json={"name": "Ombra", "kind": "enemy", "x": 0.8, "y": 0.8, "visible": False},
        )
        hid_id = r_hid.json()["token"]["id"]
        ws_display.receive_json()
        ws_gm.receive_json()

        # Frame intermedio di drag (persist=False): delta leggero e nessuna scrittura su disco
        r_drag = client.patch(
            f"/api/tokens/{vis_id}",
            json={"x": 0.42, "y": 0.77, "persist": False},
        )
        assert r_drag.status_code == 200
        assert ws_display.receive_json() == {
            "type": "token_move",
            "id": vis_id,
            "x": 0.42,
            "y": 0.77,
        }
        assert ws_gm.receive_json() == {
            "type": "token_move",
            "id": vis_id,
            "x": 0.42,
            "y": 0.77,
        }

        saved_mid = json.loads(state_file.read_text(encoding="utf-8"))
        saved_lyra = next(t for t in saved_mid["tokens"] if t["id"] == vis_id)
        assert saved_lyra["x"] == 0.2 and saved_lyra["y"] == 0.2

        # Movimento di un token nascosto: notificato SOLO al GM, mai al Display
        r_hid_move = client.patch(
            f"/api/tokens/{hid_id}",
            json={"x": 0.15, "y": 0.25, "persist": False},
        )
        assert r_hid_move.status_code == 200
        assert ws_gm.receive_json() == {
            "type": "token_move",
            "id": hid_id,
            "x": 0.15,
            "y": 0.25,
        }

        # Rilascio finale del token visibile (persist=True): salva su disco e arriva subito al Display
        r_drop = client.patch(
            f"/api/tokens/{vis_id}",
            json={"x": 0.88, "y": 0.91, "persist": True},
        )
        assert r_drop.status_code == 200
        assert ws_display.receive_json() == {
            "type": "token_move",
            "id": vis_id,
            "x": 0.88,
            "y": 0.91,
        }
        assert ws_gm.receive_json() == {
            "type": "token_move",
            "id": vis_id,
            "x": 0.88,
            "y": 0.91,
        }

        saved_end = json.loads(state_file.read_text(encoding="utf-8"))
        saved_lyra_end = next(t for t in saved_end["tokens"] if t["id"] == vis_id)
        assert saved_lyra_end["x"] == 0.88 and saved_lyra_end["y"] == 0.91


def test_websocket_direct_drag_streaming_and_readonly_display(tmp_path: Path) -> None:
    client, _, state_file = _make_client(tmp_path)

    with (
        client,
        client.websocket_connect("/ws?role=display") as ws_display,
        client.websocket_connect("/ws?role=gm") as ws_gm,
    ):
        ws_display.receive_json()
        ws_gm.receive_json()

        r_tok = client.post(
            "/api/tokens",
            json={"name": "Lyra", "kind": "pg", "x": 0.1, "y": 0.1, "visible": True},
        )
        tid = r_tok.json()["token"]["id"]
        ws_display.receive_json()
        ws_gm.receive_json()

        # Display prova a inviare uno spostamento (deve essere ignorato: sola lettura)
        ws_display.send_json({"type": "token_move", "id": tid, "x": 0.99, "y": 0.99, "persist": True})

        # GM invia payload non validi: non devono chiudere la connessione
        ws_gm.send_text("non-e-json")
        ws_gm.send_json({"type": "token_move", "id": tid, "x": 5.0, "y": 0.2, "persist": False})

        # GM invia movimento live sul WebSocket senza salvataggio disco
        ws_gm.send_json({"type": "token_move", "id": tid, "x": 0.55, "y": 0.45, "persist": False})
        assert ws_display.receive_json() == {"type": "token_move", "id": tid, "x": 0.55, "y": 0.45}

        saved_mid = json.loads(state_file.read_text(encoding="utf-8"))
        assert saved_mid["tokens"][0]["x"] == 0.1

        # GM invia rilascio finale sul WebSocket con persist=True
        ws_gm.send_json({"type": "token_move", "id": tid, "x": 0.62, "y": 0.71, "persist": True})
        assert ws_display.receive_json() == {"type": "token_move", "id": tid, "x": 0.62, "y": 0.71}

        saved_end = json.loads(state_file.read_text(encoding="utf-8"))
        assert saved_end["tokens"][0]["x"] == 0.62 and saved_end["tokens"][0]["y"] == 0.71

        # GM invia righello pubblico e poi privato direttamente su WebSocket
        ws_gm.send_json(
            {
                "type": "ruler_move",
                "ruler": {"x1": 0.1, "y1": 0.1, "x2": 0.5, "y2": 0.5, "visible_to_players": True},
            }
        )
        msg_pub = ws_display.receive_json()
        assert msg_pub["type"] == "ruler_move" and msg_pub["ruler"]["x2"] == 0.5

        ws_gm.send_json(
            {
                "type": "ruler_move",
                "ruler": {"x1": 0.2, "y1": 0.2, "x2": 0.8, "y2": 0.8, "visible_to_players": False},
            }
        )
        assert ws_display.receive_json() == {"type": "ruler_move", "ruler": None}


def test_shutdown_endpoint_broadcasts_and_triggers_callback(tmp_path: Path) -> None:
    called = []
    client, _, state_file = _make_client(tmp_path, on_shutdown=lambda: called.append(True))

    with (
        client.websocket_connect("/ws?role=display") as ws_display,
        client.websocket_connect("/ws?role=gm") as ws_gm,
    ):
        ws_display.receive_json()
        ws_gm.receive_json()

        res = client.post("/api/shutdown")
        assert res.status_code == 200
        assert res.json() == {"status": "shutting_down"}

        # Entrambe le finestre ricevono il segnale di chiusura
        assert ws_display.receive_json() == {"type": "shutdown"}
        assert ws_gm.receive_json() == {"type": "shutdown"}

    assert state_file.is_file()


def test_json_persistence_legacy_migration_and_missing_assets(tmp_path: Path) -> None:
    client, assets_dir, state_file = _make_client(tmp_path)

    bg_file = assets_dir / "backgrounds" / "foresta.png"
    map_file = assets_dir / "maps" / "arena.png"
    bg_file.write_bytes(PNG_HEADER)
    map_file.write_bytes(PNG_HEADER)

    client.patch("/api/fear", json={"count": 5, "size": "lg"})
    client.put("/api/mode", json={"mode": "combat"})
    client.put("/api/background", json={"background": "foresta.png"})
    client.put("/api/map", json={"combat_map": "arena.png"})
    client.patch("/api/map/scale", json={"map_scale_width": 90, "map_scale_unit": "ft"})
    client.post(
        "/api/tokens",
        json={
            "name": "Kael",
            "kind": "pg",
            "icon": "shield",
            "x": 0.33,
            "y": 0.66,
            "diameter_ft": 10.0,
            "statuses": ["Vulnerabile"],
        },
    )

    assert state_file.is_file()

    # Ripristino dopo riavvio
    app_restarted = create_app(assets_dir=assets_dir, state_file=state_file)
    restored = TestClient(app_restarted).get("/api/state").json()["state"]
    assert restored["fear"]["count"] == 5
    assert restored["map_scale_width"] == 90
    assert restored["tokens"][0]["diameter_ft"] == 10.0
    assert restored["tokens"][0]["icon"] == "shield"
    assert restored["tokens"][0]["statuses"] == ["Vulnerabile"]

    # Migrazione retrocompatibile da salvataggio con vecchio campo `size`
    legacy_payload = {
        "mode": "combat",
        "tokens": [
            {"id": "old1", "name": "Eroe", "kind": "pg", "size": 0.065, "x": 0.5, "y": 0.5},
            {"id": "old2", "name": "Drago", "kind": "enemy", "size": 0.175, "x": 0.7, "y": 0.3},
        ],
    }
    state_file.write_text(json.dumps(legacy_payload), encoding="utf-8")
    migrated = TestClient(create_app(assets_dir=assets_dir, state_file=state_file)).get("/api/state").json()["state"]
    assert migrated["tokens"][0]["diameter_ft"] == 5.0
    assert migrated["tokens"][1]["diameter_ft"] == 20.0

    # Rimozione manuale dello sfondo prima dell'avvio
    bg_file.unlink()
    reconciled = TestClient(create_app(assets_dir=assets_dir, state_file=state_file)).get("/api/state").json()["state"]
    assert reconciled["background"] is None


def test_corrupted_state_file_falls_back_cleanly(tmp_path: Path) -> None:
    assets_dir = tmp_path / "assets"
    state_file = tmp_path / "data" / "session_state.json"
    state_file.parent.mkdir(parents=True, exist_ok=True)
    state_file.write_text("{json non valido", encoding="utf-8")

    app = create_app(assets_dir=assets_dir, state_file=state_file)
    state = TestClient(app).get("/api/state").json()["state"]
    assert state["mode"] == "fear"
    assert state["fear"]["count"] == 0
