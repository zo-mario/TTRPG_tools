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
    assert "taverna.webp" in listing["backgrounds"]
    assert "note.txt" not in listing["backgrounds"]
    assert "ponte.png" in listing["maps"]
    assert "goblin.jpg" in listing["tokens"]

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


def test_asset_subsections_and_props_category_security(tmp_path: Path) -> None:
    client, assets_dir, _ = _make_client(tmp_path)

    # Crea una sotto-sezione via API e aggiunge immagini in radice e in sottocartella
    res_sec = client.post("/api/assets/sections", json={"name": "Cronache del Nord"})
    assert res_sec.status_code == 201
    slug = res_sec.json()["section"]
    assert slug == "cronache_del_nord"

    (assets_dir / "maps" / "base.png").write_bytes(PNG_HEADER)
    (assets_dir / "maps" / slug / "cripta.webp").write_bytes(PNG_HEADER)
    (assets_dir / "props" / slug / "altare.png").write_bytes(PNG_HEADER)

    listing = client.get("/api/assets").json()
    assert "base.png" in listing["maps"]
    assert f"{slug}/cripta.webp" in listing["maps"]
    assert f"{slug}/altare.png" in listing["props"]
    assert slug in listing["all_sections"]

    # Servizio file in sottocartella valido e blocco path traversal
    assert client.get(f"/assets/maps/{slug}/cripta.webp").status_code == 200
    assert client.get(f"/assets/props/{slug}/altare.png").status_code == 200
    assert client.get(f"/assets/maps/{slug}/..%2F..%2F..%2Frun.py").status_code == 404
    assert client.get("/assets/maps/a/b/c.png").status_code == 404


def test_props_and_masks_sync_privacy_and_ws_move(tmp_path: Path) -> None:
    client, assets_dir, state_file = _make_client(tmp_path)
    (assets_dir / "props" / "porta.png").write_bytes(PNG_HEADER)

    with (
        client,
        client.websocket_connect("/ws?role=display") as ws_display,
        client.websocket_connect("/ws?role=gm") as ws_gm,
    ):
        ws_display.receive_json()
        ws_gm.receive_json()

        # Crea una porta visibile con immagine da assets/props/
        r_door = client.post(
            "/api/props",
            json={
                "name": "Porta Nord",
                "category": "interactive",
                "kind": "door",
                "image": "porta.png",
                "x": 0.3,
                "y": 0.4,
                "width_ft": 6,
                "height_ft": 2.2,
                "visible": True,
            },
        )
        assert r_door.status_code == 201
        door_id = r_door.json()["prop"]["id"]
        d_msg = ws_display.receive_json()
        ws_gm.receive_json()
        assert len(d_msg["state"]["props"]) == 1
        assert d_msg["state"]["props"][0]["image"] == "porta.png"

        # Crea una trappola nascosta: invisibile su /display
        r_trap = client.post(
            "/api/props",
            json={
                "name": "Trappola",
                "category": "interactive",
                "kind": "trap",
                "visible": False,
            },
        )
        assert r_trap.status_code == 201
        d_msg = ws_display.receive_json()
        g_msg = ws_gm.receive_json()
        assert len(d_msg["state"]["props"]) == 1
        assert len(g_msg["state"]["props"]) == 2

        # Apri la porta (cambio stato active=True)
        r_open = client.patch(f"/api/props/{door_id}", json={"active": True, "rotation": 90})
        assert r_open.status_code == 200
        d_msg = ws_display.receive_json()
        ws_gm.receive_json()
        assert d_msg["state"]["props"][0]["active"] is True
        assert d_msg["state"]["props"][0]["rotation"] == 90

        # Streaming drag prop_move sul WebSocket GM
        ws_gm.send_json({"type": "prop_move", "id": door_id, "x": 0.52, "y": 0.61, "persist": False})
        assert ws_display.receive_json() == {"type": "prop_move", "id": door_id, "x": 0.52, "y": 0.61}

        # Area mascherata coperta -> arriva al Display; una volta rivelata -> sparisce dal Display
        r_mask = client.post(
            "/api/masks",
            json={"name": "Stanza Nord", "x": 0.1, "y": 0.1, "w": 0.4, "h": 0.4, "revealed": False},
        )
        assert r_mask.status_code == 201
        mask_id = r_mask.json()["mask"]["id"]
        d_msg = ws_display.receive_json()
        ws_gm.receive_json()
        assert len(d_msg["state"]["masks"]) == 1

        r_rev = client.patch(f"/api/masks/{mask_id}", json={"revealed": True})
        assert r_rev.status_code == 200
        d_msg = ws_display.receive_json()
        g_msg = ws_gm.receive_json()
        assert len(d_msg["state"]["masks"]) == 0
        assert len(g_msg["state"]["masks"]) == 1 and g_msg["state"]["masks"][0]["revealed"] is True

    assert state_file.is_file()


def test_campaigns_and_scenarios_save_switch_and_keep_pcs(tmp_path: Path) -> None:
    client, assets_dir, state_file = _make_client(tmp_path)
    (assets_dir / "maps" / "ponte.png").write_bytes(PNG_HEADER)

    # Nella campagna predefinita imposta Paura=4, 1 PG e 1 Nemico + 1 Maschera + 1 Oggetto
    client.patch("/api/fear", json={"count": 4})
    client.put("/api/mode", json={"mode": "combat"})
    client.put("/api/map", json={"combat_map": "ponte.png"})
    client.post("/api/tokens", json={"name": "Lyra", "kind": "pg", "x": 0.2, "y": 0.2})
    client.post("/api/tokens", json={"name": "Goblin", "kind": "enemy", "x": 0.8, "y": 0.8})
    client.post("/api/props", json={"name": "Porta", "category": "interactive", "kind": "door"})
    client.post("/api/masks", json={"name": "Cripta", "x": 0.5, "y": 0.0, "w": 0.5, "h": 0.5})

    camps_before = client.get("/api/campaigns").json()
    default_id = camps_before["active_campaign_id"]

    # Salva scenario "Imboscata" dentro la campagna predefinita
    r_sc = client.post(f"/api/campaigns/{default_id}/scenarios", json={"name": "Imboscata"})
    assert r_sc.status_code == 201
    sc_id = r_sc.json()["scenario"]["id"]

    # Crea una seconda campagna vuota (salva automaticamente la prima!)
    r_c2 = client.post("/api/campaigns", json={"name": "Ombre del Sud", "copy_current": False})
    assert r_c2.status_code == 201
    c2_id = r_c2.json()["campaign"]["id"]
    assert (assets_dir / "maps" / c2_id).is_dir()
    assert (assets_dir / "props" / c2_id).is_dir()

    # Nella nuova campagna lo stato è pulito (Paura=0, 0 token)
    st_c2 = client.get("/api/state").json()["state"]
    assert st_c2["fear"]["count"] == 0
    assert st_c2["tokens"] == []
    client.patch("/api/fear", json={"count": 9})

    # Torna alla prima campagna: ritrova Paura=4, Lyra, Goblin, Porta e Cripta
    r_back = client.post(f"/api/campaigns/{default_id}/select")
    assert r_back.status_code == 200
    st_back = r_back.json()["state"]
    assert st_back["fear"]["count"] == 4
    assert len(st_back["tokens"]) == 2
    assert len(st_back["props"]) == 1
    assert len(st_back["masks"]) == 1

    # Modifica il party (aggiunge nuovo PG "Kael", svuota i nemici e cambia mappa)
    client.delete("/api/tokens")
    client.post("/api/tokens", json={"name": "Kael", "kind": "pg", "x": 0.1, "y": 0.5})
    client.delete("/api/props")
    client.delete("/api/masks")

    # Ricarica scenario "Imboscata" con keep_pcs=True: mantiene Kael + carica Goblin, Porta e Cripta
    r_load = client.post(
        f"/api/campaigns/{default_id}/scenarios/{sc_id}/load",
        json={"keep_pcs": True},
    )
    assert r_load.status_code == 200
    loaded_state = r_load.json()["state"]
    names = [t["name"] for t in loaded_state["tokens"]]
    assert "Kael" in names and "Goblin" in names and "Lyra" not in names
    assert len(loaded_state["props"]) == 1
    assert len(loaded_state["masks"]) == 1

    # Verifica persistenza su riavvio
    app_restarted = create_app(assets_dir=assets_dir, state_file=state_file)
    c_restarted = TestClient(app_restarted)
    camps_after = c_restarted.get("/api/campaigns").json()
    assert len(camps_after["campaigns"]) == 2


def test_asset_upload_subsection_dedup_and_delete(tmp_path: Path) -> None:
    client, _, _ = _make_client(tmp_path)

    # Upload di una mappa in Generali (radice)
    r1 = client.post(
        "/api/assets/upload",
        data={"category": "maps", "section": ""},
        files=[("files", ("arena.png", PNG_HEADER, "image/png"))],
    )
    assert r1.status_code == 201
    assert r1.json()["uploaded"] == ["arena.png"]

    # Secondo upload con stesso nome -> evita sovrascrittura rinominando in arena_2.png
    r2 = client.post(
        "/api/assets/upload",
        data={"category": "maps", "section": ""},
        files=[("files", ("arena.png", PNG_HEADER, "image/png"))],
    )
    assert r2.status_code == 201
    assert r2.json()["uploaded"] == ["arena_2.png"]

    # Upload di un'immagine ostacolo nella sottocartella di una campagna
    r3 = client.post(
        "/api/assets/upload",
        data={"category": "props", "section": "Ombre del Sud"},
        files=[("files", ("altare.webp", PNG_HEADER, "image/webp"))],
    )
    assert r3.status_code == 201
    uploaded_prop = r3.json()["uploaded"][0]
    assert uploaded_prop == "ombre_del_sud/altare.webp"
    assert client.get(f"/assets/props/{uploaded_prop}").status_code == 200

    # Estensione non valida viene rifiutata con 400
    r_bad = client.post(
        "/api/assets/upload",
        data={"category": "tokens", "section": ""},
        files=[("files", ("virus.exe", b"MZ...", "application/octet-stream"))],
    )
    assert r_bad.status_code == 400

    # Eliminazione sicura dell'asset caricato
    r_del = client.delete(f"/api/assets/props/{uploaded_prop}")
    assert r_del.status_code == 200
    assert uploaded_prop not in r_del.json()["assets"]["props"]
    assert client.get(f"/assets/props/{uploaded_prop}").status_code == 404


def test_show_token_names_toggle_sync_and_persistence(tmp_path: Path) -> None:
    client, assets_dir, state_file = _make_client(tmp_path)

    with (
        client,
        client.websocket_connect("/ws?role=display") as ws_display,
    ):
        init = ws_display.receive_json()
        assert init["state"]["show_token_names"] is True

        # Crea 2 token (show_name=True di default) e 1 oggetto (show_name=False di default!)
        t1 = client.post("/api/tokens", json={"name": "Lyra", "kind": "pg"}).json()["token"]
        ws_display.receive_json()
        t2 = client.post("/api/tokens", json={"name": "Goblin", "kind": "enemy"}).json()["token"]
        ws_display.receive_json()
        p1 = client.post("/api/props", json={"name": "Porta", "category": "interactive", "kind": "door"}).json()["prop"]
        ws_display.receive_json()
        assert t1["show_name"] is True
        assert p1["show_name"] is False

        # Nasconde tutti i nomi dei token con il toggle globale
        r_hide = client.patch("/api/map/options", json={"show_token_names": False})
        assert r_hide.status_code == 200
        upd = ws_display.receive_json()
        assert upd["state"]["show_token_names"] is False
        assert all(t["show_name"] is False for t in upd["state"]["tokens"])

        # Riattiva il nome SOLO su Lyra e SOLO su Porta (gli altri restano nascosti)
        client.patch(f"/api/tokens/{t1['id']}", json={"show_name": True})
        upd_tok = ws_display.receive_json()
        lyra = next(t for t in upd_tok["state"]["tokens"] if t["id"] == t1["id"])
        goblin = next(t for t in upd_tok["state"]["tokens"] if t["id"] == t2["id"])
        assert lyra["show_name"] is True and goblin["show_name"] is False

        client.patch(f"/api/props/{p1['id']}", json={"show_name": True})
        upd_prop = ws_display.receive_json()
        assert upd_prop["state"]["props"][0]["show_name"] is True

    restored = TestClient(create_app(assets_dir=assets_dir, state_file=state_file)).get("/api/state").json()["state"]
    assert restored["show_token_names"] is False
    assert next(t for t in restored["tokens"] if t["id"] == t1["id"])["show_name"] is True
    assert restored["props"][0]["show_name"] is True


def test_builtin_assets_pack_serving_usage_and_protection(tmp_path: Path) -> None:
    client, assets_dir, state_file = _make_client(tmp_path)

    listing = client.get("/api/assets").json()
    assert listing["all_sections"][0] == "base"

    expected_counts = {"backgrounds": 4, "maps": 4, "tokens": 8, "props": 6}
    for category, count in expected_counts.items():
        builtin_items = [p for p in listing[category] if p.startswith("base/")]
        assert len(builtin_items) == count
        assert listing["sections"][category][0] == "base"
        for rel_path in builtin_items:
            res = client.get(f"/assets/{category}/{rel_path}")
            assert res.status_code == 200
            assert "image/svg+xml" in res.headers.get("content-type", "")

    # Gli asset base possono essere usati direttamente in sfondi, mappe, token e oggetti
    assert client.put("/api/background", json={"background": "base/taverna_notturna.svg"}).status_code == 200
    assert client.put("/api/map", json={"combat_map": "base/sala_dungeon.svg"}).status_code == 200
    r_tok = client.post(
        "/api/tokens",
        json={"name": "Guerriero", "kind": "pg", "image": "base/pg_guerriero.svg"},
    )
    assert r_tok.status_code == 201
    r_prop = client.post(
        "/api/props",
        json={"name": "Forziere", "category": "interactive", "kind": "chest", "image": "base/forziere_legno.svg"},
    )
    assert r_prop.status_code == 201

    # Persistenza e riconciliazione al riavvio mantengono intatti gli asset base
    restored = TestClient(create_app(assets_dir=assets_dir, state_file=state_file)).get("/api/state").json()["state"]
    assert restored["background"] == "base/taverna_notturna.svg"
    assert restored["combat_map"] == "base/sala_dungeon.svg"
    assert restored["tokens"][0]["image"] == "base/pg_guerriero.svg"
    assert restored["props"][0]["image"] == "base/forziere_legno.svg"

    # Protezione sola lettura: impossibile eliminare un asset base
    r_del = client.delete("/api/assets/backgrounds/base/taverna_notturna.svg")
    assert r_del.status_code == 403
    assert client.get("/assets/backgrounds/base/taverna_notturna.svg").status_code == 200

    # Sicurezza upload: gli SVG caricati dall'utente restano bloccati
    r_svg = client.post(
        "/api/assets/upload",
        data={"category": "backgrounds", "section": ""},
        files=[("files", ("custom.svg", b"<svg></svg>", "image/svg+xml"))],
    )
    assert r_svg.status_code == 400

    # Upload con section="base" viene deviato in Generali (radice)
    r_up = client.post(
        "/api/assets/upload",
        data={"category": "maps", "section": "base"},
        files=[("files", ("mia_mappa.png", PNG_HEADER, "image/png"))],
    )
    assert r_up.status_code == 201
    assert r_up.json()["uploaded"] == ["mia_mappa.png"]

    # Creazione sezione utente chiamata "Base" non collide con `base`
    r_sec = client.post("/api/assets/sections", json={"name": "Base"})
    assert r_sec.status_code == 201
    assert r_sec.json()["section"] == "base_utente"


def test_masks_styles_polygons_validation_and_persistence(tmp_path: Path) -> None:
    client, assets_dir, state_file = _make_client(tmp_path)

    l_room_points = [
        [0.1, 0.1],
        [0.7, 0.1],
        [0.7, 0.35],
        [0.4, 0.35],
        [0.4, 0.7],
        [0.1, 0.7],
    ]

    with (
        client,
        client.websocket_connect("/ws?role=display") as ws_display,
    ):
        ws_display.receive_json()

        # 1. Maschera rettangolare con stile Nebbia
        r_rect = client.post(
            "/api/masks",
            json={"name": "Cortile", "x": 0.0, "y": 0.0, "w": 0.5, "h": 0.4, "style": "fog"},
        )
        assert r_rect.status_code == 201
        rect_mask = r_rect.json()["mask"]
        assert rect_mask["style"] == "fog"
        assert rect_mask["points"] == []
        d_msg = ws_display.receive_json()
        assert d_msg["state"]["masks"][0]["style"] == "fog"

        # 2. Maschera poligonale spigolosa a L senza dover passare x, y, w, h
        r_poly = client.post(
            "/api/masks",
            json={"name": "Corridoio a L", "style": "arcane", "points": l_room_points},
        )
        assert r_poly.status_code == 201
        poly_mask = r_poly.json()["mask"]
        assert poly_mask["style"] == "arcane"
        assert poly_mask["points"] == l_room_points
        assert poly_mask["x"] == 0.1 and poly_mask["y"] == 0.1
        assert poly_mask["w"] == 0.6 and poly_mask["h"] == 0.6
        d_msg = ws_display.receive_json()
        assert len(d_msg["state"]["masks"]) == 2
        assert d_msg["state"]["masks"][1]["points"] == l_room_points

        # 3. Cambio stile su area già esistente (Nebbia -> Fumo/Ombra -> Nero)
        r_patch = client.patch(f"/api/masks/{rect_mask['id']}", json={"style": "shadow"})
        assert r_patch.status_code == 200
        assert r_patch.json()["mask"]["style"] == "shadow"
        d_msg = ws_display.receive_json()
        assert d_msg["state"]["masks"][0]["style"] == "shadow"

        # 4. Validazione: stile inesistente, meno di 3 vertici, coordinate fuori 0..1, poligono minuscolo
        assert client.post("/api/masks", json={"x": 0.1, "y": 0.1, "w": 0.2, "h": 0.2, "style": "lava"}).status_code == 422
        assert client.post("/api/masks", json={"points": [[0.1, 0.1], [0.5, 0.5]]}).status_code == 422
        assert client.post("/api/masks", json={"points": [[0.1, 0.1], [1.2, 0.2], [0.3, 0.4]]}).status_code == 422
        assert client.post("/api/masks", json={"points": [[0.2, 0.2], [0.201, 0.2], [0.2, 0.201]]}).status_code == 422

    # 5. Persistenza su riavvio
    restored = TestClient(create_app(assets_dir=assets_dir, state_file=state_file)).get("/api/state").json()["state"]
    assert len(restored["masks"]) == 2
    assert restored["masks"][0]["style"] == "shadow"
    assert restored["masks"][1]["style"] == "arcane"
    assert restored["masks"][1]["points"] == l_room_points


def test_multi_system_registry_campaign_creation_and_switch(tmp_path: Path) -> None:
    client, assets_dir, state_file = _make_client(tmp_path)

    systems = client.get("/api/systems").json()["systems"]
    ids = [s["id"] for s in systems]
    assert "daggerheart" in ids and "dnd5e" in ids

    # Campagna predefinita parte su Daggerheart
    initial_state = client.get("/api/state").json()["state"]
    assert initial_state["game_system"] == "daggerheart"
    default_id = initial_state["active_campaign_id"]

    # Crea una nuova campagna scegliendo D&D 5e
    r_dnd = client.post(
        "/api/campaigns",
        json={"name": "Phandelver", "game_system": "dnd5e", "copy_current": False},
    )
    assert r_dnd.status_code == 201
    dnd_state = r_dnd.json()["state"]
    assert dnd_state["game_system"] == "dnd5e"
    assert dnd_state["show_grid"] is True
    assert dnd_state["snap_to_grid"] is True
    dnd_id = r_dnd.json()["campaign"]["id"]

    camps = client.get("/api/campaigns").json()["campaigns"]
    dnd_entry = next(c for c in camps if c["id"] == dnd_id)
    assert dnd_entry["game_system"] == "dnd5e"

    # Ritornare alla campagna Daggerheart ripristina il sistema Daggerheart
    r_back = client.post(f"/api/campaigns/{default_id}/select")
    assert r_back.status_code == 200
    assert r_back.json()["state"]["game_system"] == "daggerheart"

    # Switch manuale del sistema sulla campagna attiva + persistenza su riavvio
    assert client.put("/api/system", json={"game_system": "dnd5e"}).status_code == 200
    assert client.put("/api/system", json={"game_system": "invalido"}).status_code == 422

    restored = TestClient(create_app(assets_dir=assets_dir, state_file=state_file)).get("/api/state").json()["state"]
    assert restored["game_system"] == "dnd5e"


def test_dnd5e_initiative_turns_privacy_and_hp_ac_filtering(tmp_path: Path) -> None:
    client, assets_dir, state_file = _make_client(tmp_path)

    # Avvia una campagna D&D 5e
    r_c = client.post("/api/campaigns", json={"name": "Dungeon 5e", "game_system": "dnd5e"})
    assert r_c.status_code == 201

    with (
        client,
        client.websocket_connect("/ws?role=display") as ws_display,
    ):
        ws_display.receive_json()

        # 1. Crea PG visibile (PF numerici visibili, 5 PF temp, CA 16 privata)
        pg = client.post(
            "/api/tokens",
            json={
                "name": "Thorin",
                "kind": "pg",
                "hp_max": 30,
                "hp_current": 30,
                "hp_temp": 5,
                "ac": 16,
                "hp_display": "numbers",
                "visible": True,
            },
        ).json()["token"]
        ws_display.receive_json()

        # Danno di 15 PF: assorbe prima i 5 PF temporanei, poi toglie 10 ai PF attuali (30 -> 20)
        r_dmg_pg = client.patch(f"/api/tokens/{pg['id']}", json={"hp_delta": -15})
        assert r_dmg_pg.status_code == 200
        assert r_dmg_pg.json()["token"]["hp_temp"] == 0
        assert r_dmg_pg.json()["token"]["hp_current"] == 20
        ws_display.receive_json()

        # 2. Crea Nemico visibile (solo stato narrativo, CA 14 privata) e porta sotto il 50%
        gob = client.post(
            "/api/tokens",
            json={
                "name": "Goblin",
                "kind": "enemy",
                "hp_max": 20,
                "hp_current": 20,
                "ac": 14,
                "hp_display": "status",
                "visible": True,
            },
        ).json()["token"]
        ws_display.receive_json()
        client.patch(f"/api/tokens/{gob['id']}", json={"hp_delta": -12})
        d_hp = ws_display.receive_json()["state"]

        # Verifica privacy rigorosa su /display: mai CA, mai numeri PF se hp_display="status"
        d_pg = next(t for t in d_hp["tokens"] if t["id"] == pg["id"])
        d_gob = next(t for t in d_hp["tokens"] if t["id"] == gob["id"])
        assert d_pg["ac"] is None
        assert d_pg["hp_current"] == 20 and d_pg["hp_max"] == 30
        assert d_gob["ac"] is None
        assert d_gob["hp_current"] is None and d_gob["hp_max"] is None
        assert d_gob["hp_label"] == "Sanguinante"

        # 3. Nemico nascosto (imboscata): non deve comparire né tra i token né in iniziativa su /display
        ambush = client.post(
            "/api/tokens",
            json={"name": "Assassino", "kind": "enemy", "hp_max": 45, "ac": 17, "visible": False},
        ).json()["token"]
        ws_display.receive_json()

        # 4. Importa i token in iniziativa e testa turni/round e privacy
        r_imp = client.post("/api/initiative/import-tokens", json={"roll_enemies": False})
        assert r_imp.status_code == 200
        d_init = ws_display.receive_json()["state"]
        gm_entries = r_imp.json()["state"]["initiative"]["entries"]
        assert len(gm_entries) == 3
        # Su /display ci sono solo Thorin e Goblin (Assassino è filtrato perché token nascosto!)
        display_names = [e["name"] for e in d_init["initiative"]["entries"]]
        assert "Thorin" in display_names and "Goblin" in display_names
        assert "Assassino" not in display_names

        # Avanza 3 volte i turni su 3 partecipanti -> passa dal Round 1 al Round 2
        for _ in range(3):
            r_step = client.post("/api/initiative/next")
            assert r_step.status_code == 200
            ws_display.receive_json()
        assert r_step.json()["state"]["initiative"]["round"] == 2

        # Torna indietro di 1 turno -> rientra al Round 1
        r_prev = client.post("/api/initiative/prev")
        assert r_prev.status_code == 200
        ws_display.receive_json()
        assert r_prev.json()["state"]["initiative"]["round"] == 1

        # Toggle griglia 5 ft e snap griglia
        r_grid = client.patch("/api/map/options", json={"show_grid": False, "snap_to_grid": False})
        assert r_grid.status_code == 200
        d_grid = ws_display.receive_json()["state"]
        assert d_grid["show_grid"] is False
        assert d_grid["snap_to_grid"] is False

        # Assicura che ambush non sia trapelato
        assert all(t["id"] != ambush["id"] for t in d_grid["tokens"])

    # Verifica persistenza su disco dopo riavvio
    restored = TestClient(create_app(assets_dir=assets_dir, state_file=state_file)).get("/api/state").json()["state"]
    assert restored["game_system"] == "dnd5e"
    assert restored["show_grid"] is False
    assert restored["snap_to_grid"] is False
    assert len(restored["initiative"]["entries"]) == 3


def test_dnd5e_quick_token_initiative_combat_visibility_and_locked_builtin_map_scale(
    tmp_path: Path,
) -> None:
    client, assets_dir, _ = _make_client(tmp_path)
    (assets_dir / "maps" / "custom.png").write_bytes(PNG_HEADER)

    client.post("/api/campaigns", json={"name": "Tavolo 5e", "game_system": "dnd5e"})

    # 1. Inserimento rapido di singoli token (PG e Nemico) in iniziativa + sync nome
    pg = client.post("/api/tokens", json={"name": "Elara", "kind": "pg"}).json()["token"]
    enemy = client.post("/api/tokens", json={"name": "Orco", "kind": "enemy"}).json()["token"]

    r1 = client.post(f"/api/initiative/from-token/{pg['id']}", json={"initiative": 18})
    assert r1.status_code == 201
    assert r1.json()["entry"]["initiative"] == 18

    r2 = client.post(f"/api/initiative/from-token/{enemy['id']}", json={"roll": True})
    assert r2.status_code == 201
    assert 1 <= r2.json()["entry"]["initiative"] <= 20

    # Chiamata ripetuta sullo stesso token aggiorna invece di duplicare
    r1_upd = client.post(f"/api/initiative/from-token/{pg['id']}", json={"initiative": 21})
    assert r1_upd.status_code == 201
    entries = r1_upd.json()["state"]["initiative"]["entries"]
    assert len(entries) == 2
    assert entries[0]["token_id"] == pg["id"] and entries[0]["initiative"] == 21

    # Rinominare il token aggiorna anche il nome nella voce iniziativa collegata
    r_ren = client.patch(f"/api/tokens/{pg['id']}", json={"name": "Elara Stella"})
    assert r_ren.status_code == 200
    st_after = client.get("/api/state").json()["state"]
    assert any(e["token_id"] == pg["id"] and e["name"] == "Elara Stella" for e in st_after["initiative"]["entries"])

    # 2. Toggle dedicato show_in_combat
    r_hide_combat = client.patch("/api/initiative", json={"show_in_combat": False})
    assert r_hide_combat.status_code == 200
    assert r_hide_combat.json()["state"]["initiative"]["show_in_combat"] is False
    r_show_combat = client.patch("/api/initiative", json={"show_in_combat": True})
    assert r_show_combat.json()["state"]["initiative"]["show_in_combat"] is True

    # 3. Mappe base: scala preimpostata bloccata, cambio unità automatico, nessuna doppia griglia SVG
    r_dungeon = client.put("/api/map", json={"combat_map": "base/sala_dungeon.svg"})
    assert r_dungeon.status_code == 200
    st_d = r_dungeon.json()["state"]
    assert st_d["map_scale_locked"] is True
    assert st_d["map_scale_width"] == 100.0
    assert st_d["map_grid_cols"] == 20 and st_d["map_grid_rows"] == 12

    # Tentativo di modificare manualmente la larghezza su mappa base -> bloccato (400)
    assert client.patch("/api/map/scale", json={"map_scale_width": 250}).status_code == 400

    # Cambio unità di misura consentito: converte automaticamente la larghezza bloccata
    r_sq = client.patch("/api/map/scale", json={"map_scale_unit": "sq"})
    assert r_sq.status_code == 200
    assert r_sq.json()["state"]["map_scale_width"] == 20.0

    # Passando a radura_bosco (24x14 quad.) la larghezza in quadretti si aggiorna a 24
    r_wood = client.put("/api/map", json={"combat_map": "base/radura_bosco.svg"})
    assert r_wood.status_code == 200
    assert r_wood.json()["state"]["map_scale_width"] == 24.0
    assert r_wood.json()["state"]["map_grid_cols"] == 24 and r_wood.json()["state"]["map_grid_rows"] == 14

    # Passando a una mappa utente personalizzata la scala si sblocca
    r_custom = client.put("/api/map", json={"combat_map": "custom.png"})
    assert r_custom.json()["state"]["map_scale_locked"] is False
    assert client.patch("/api/map/scale", json={"map_scale_width": 35}).status_code == 200

    # Verifica che nessuna mappa base abbia una griglia SVG interna sovrapposta
    for name in ("sala_dungeon.svg", "ponte_fiume.svg", "radura_bosco.svg", "griglia_tattica.svg"):
        svg_text = client.get(f"/assets/maps/base/{name}").text
        assert 'id="grid"' not in svg_text

