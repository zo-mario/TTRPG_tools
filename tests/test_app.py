"""Test automatici per Daggerheart Dual-Screen Table."""

from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app

PNG_HEADER = b"\x89PNG\r\n\x1a\n"


def _make_client(tmp_path: Path) -> tuple[TestClient, Path, Path]:
    assets_dir = tmp_path / "assets"
    state_file = tmp_path / "data" / "session_state.json"
    app = create_app(assets_dir=assets_dir, state_file=state_file)
    return TestClient(app), assets_dir, state_file


def test_health_and_pages(tmp_path: Path) -> None:
    client, _, _ = _make_client(tmp_path)

    assert client.get("/health").json() == {"status": "ok", "app": "daggerheart-table"}
    assert client.get("/", follow_redirects=False).status_code == 307
    assert client.get("/gm").status_code == 200
    assert client.get("/display").status_code == 200


def test_fear_controls_and_clamping(tmp_path: Path) -> None:
    client, _, _ = _make_client(tmp_path)

    # Non scende mai sotto zero
    res = client.post("/api/fear/delta", json={"delta": -5})
    assert res.status_code == 200
    assert res.json()["state"]["fear"]["count"] == 0

    # Incremento e impostazione diretta
    client.post("/api/fear/delta", json={"delta": 4})
    res = client.patch(
        "/api/fear",
        json={"count": 7, "visible": False, "size": "lg", "show_pips": False},
    )
    assert res.status_code == 200
    fear = res.json()["state"]["fear"]
    assert fear == {"count": 7, "visible": False, "size": "lg", "show_pips": False}

    # Valore negativo non valido viene rifiutato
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

    # Servizio file validi
    assert client.get("/assets/backgrounds/taverna.webp").status_code == 200
    assert client.get("/assets/maps/ponte.png").status_code == 200

    # Protezione da path traversal ed estensioni non consentite
    assert client.get("/assets/backgrounds/note.txt").status_code == 404
    assert client.get("/assets/backgrounds/..%2Fmaps%2Fponte.png").status_code == 404

    # Selezione sfondo e mappa
    assert client.put("/api/background", json={"background": "taverna.webp"}).status_code == 200
    assert client.put("/api/background", json={"background": "inesistente.png"}).status_code == 404
    assert client.put("/api/map", json={"combat_map": "ponte.png"}).status_code == 200


def test_tokens_normalized_coords_and_websocket_visibility(tmp_path: Path) -> None:
    client, assets_dir, _ = _make_client(tmp_path)
    (assets_dir / "tokens" / "hero.png").write_bytes(PNG_HEADER)

    with (
        client.websocket_connect("/ws?role=display") as ws_display,
        client.websocket_connect("/ws?role=gm") as ws_gm,
    ):
        # Stato iniziale
        init_display = ws_display.receive_json()
        init_gm = ws_gm.receive_json()
        assert init_display["state"]["tokens"] == []
        assert init_gm["meta"]["display_clients"] == 1

        # Aggiunge un PG visibile con immagine
        res_pg = client.post(
            "/api/tokens",
            json={
                "name": "Lyra",
                "kind": "pg",
                "image": "hero.png",
                "x": 0.25,
                "y": 0.75,
                "visible": True,
            },
        )
        assert res_pg.status_code == 201
        pg_id = res_pg.json()["token"]["id"]

        msg_display = ws_display.receive_json()
        msg_gm = ws_gm.receive_json()
        assert len(msg_display["state"]["tokens"]) == 1
        assert len(msg_gm["state"]["tokens"]) == 1

        # Aggiunge un Nemico nascosto (imboscata): visibile solo al GM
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

        # Coordinate fuori [0.0, 1.0] rifiutate
        assert client.patch(f"/api/tokens/{pg_id}", json={"x": 1.2}).status_code == 422
        assert client.patch(f"/api/tokens/{pg_id}", json={"y": -0.1}).status_code == 422

        # Rivela il nemico e verifica che arrivi subito sul Display
        res_reveal = client.patch(f"/api/tokens/{enemy_id}", json={"visible": True, "x": 0.6})
        assert res_reveal.status_code == 200
        msg_display = ws_display.receive_json()
        assert len(msg_display["state"]["tokens"]) == 2
        assert any(t["id"] == enemy_id and t["x"] == 0.6 for t in msg_display["state"]["tokens"])


def test_json_persistence_and_missing_asset_resilience(tmp_path: Path) -> None:
    client, assets_dir, state_file = _make_client(tmp_path)

    bg_file = assets_dir / "backgrounds" / "foresta.png"
    map_file = assets_dir / "maps" / "arena.png"
    bg_file.write_bytes(PNG_HEADER)
    map_file.write_bytes(PNG_HEADER)

    client.patch("/api/fear", json={"count": 5, "size": "lg"})
    client.put("/api/mode", json={"mode": "combat"})
    client.put("/api/background", json={"background": "foresta.png"})
    client.put("/api/map", json={"combat_map": "arena.png"})
    client.post("/api/tokens", json={"name": "Kael", "kind": "pg", "x": 0.33, "y": 0.66})

    assert state_file.is_file()

    # Simula un riavvio del server: tutto lo stato viene ripristinato dal JSON
    app_restarted = create_app(assets_dir=assets_dir, state_file=state_file)
    client_restarted = TestClient(app_restarted)
    restored = client_restarted.get("/api/state").json()["state"]

    assert restored["fear"]["count"] == 5
    assert restored["fear"]["size"] == "lg"
    assert restored["mode"] == "combat"
    assert restored["background"] == "foresta.png"
    assert restored["combat_map"] == "arena.png"
    assert len(restored["tokens"]) == 1
    assert restored["tokens"][0]["name"] == "Kael"
    assert restored["tokens"][0]["x"] == 0.33

    # Simula la rimozione manuale dello sfondo prima di un nuovo avvio
    bg_file.unlink()
    app_after_delete = create_app(assets_dir=assets_dir, state_file=state_file)
    client_after_delete = TestClient(app_after_delete)
    reconciled = client_after_delete.get("/api/state").json()["state"]
    assert reconciled["background"] is None
    assert reconciled["combat_map"] == "arena.png"


def test_corrupted_state_file_falls_back_cleanly(tmp_path: Path) -> None:
    assets_dir = tmp_path / "assets"
    state_file = tmp_path / "data" / "session_state.json"
    state_file.parent.mkdir(parents=True, exist_ok=True)
    state_file.write_text("{json non valido", encoding="utf-8")

    app = create_app(assets_dir=assets_dir, state_file=state_file)
    client = TestClient(app)
    state = client.get("/api/state").json()["state"]
    assert state["mode"] == "fear"
    assert state["fear"]["count"] == 0
