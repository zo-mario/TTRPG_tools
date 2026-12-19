"""Gestione e persistenza atomica di Campagne salvate e Scenari (data/campaigns.json)."""

import logging
import os
from pathlib import Path
from uuid import uuid4

from pydantic import ValidationError

from app.assets import AssetManager, slugify_section
from app.models import (
    Campaign,
    CampaignCollection,
    MapMask,
    MapProp,
    Scenario,
    SessionState,
    Token,
)
from app.systems import DEFAULT_GAME_SYSTEM, GameSystem

logger = logging.getLogger(__name__)

DEFAULT_CAMPAIGN_ID = "campagna_principale"
DEFAULT_CAMPAIGN_NAME = "Campagna Principale"


class CampaignStore:
    """Gestisce l'archivio delle campagne, gli scenari e la sincronizzazione con lo stato attivo."""

    def __init__(
        self,
        storage_path: Path | None,
        assets: AssetManager,
        bootstrap_state: SessionState | None = None,
    ) -> None:
        self._storage_path = storage_path
        self._assets = assets
        self._collection = self._load_from_disk()
        self._ensure_default_campaign(bootstrap_state)

    def _ensure_default_campaign(self, bootstrap_state: SessionState | None) -> None:
        """Garantisce che esista almeno una campagna pronta all'uso."""
        if self._collection.campaigns:
            return
        initial = (
            bootstrap_state.model_copy(deep=True, update={"ruler": None})
            if bootstrap_state is not None
            else SessionState()
        )
        initial.active_campaign_id = DEFAULT_CAMPAIGN_ID
        self._collection.campaigns.append(
            Campaign(
                id=DEFAULT_CAMPAIGN_ID,
                name=DEFAULT_CAMPAIGN_NAME,
                state=initial,
                scenarios=[],
            )
        )
        self.save()

    def save(self) -> None:
        """Salva l'intero archivio campagne in modo atomico su JSON."""
        if self._storage_path is None:
            return
        self._storage_path.parent.mkdir(parents=True, exist_ok=True)
        temp_path = self._storage_path.with_suffix(self._storage_path.suffix + ".tmp")
        temp_path.write_text(
            self._collection.model_dump_json(indent=2),
            encoding="utf-8",
        )
        os.replace(temp_path, self._storage_path)

    def resolve_active_id(self, state: SessionState) -> str:
        """Assicura che `state.active_campaign_id` punti a una campagna esistente."""
        if state.active_campaign_id and self.get(state.active_campaign_id) is not None:
            return state.active_campaign_id
        first_id = self._collection.campaigns[0].id
        state.active_campaign_id = first_id
        return first_id

    def get(self, campaign_id: str) -> Campaign | None:
        for camp in self._collection.campaigns:
            if camp.id == campaign_id:
                return camp
        return None

    def sync_active_state(self, state: SessionState) -> None:
        """Copia lo stato corrente della sessione dentro la campagna attiva e salva."""
        active_id = self.resolve_active_id(state)
        camp = self.get(active_id)
        if camp is None:
            return
        camp.state = state.model_copy(deep=True, update={"ruler": None})
        self.save()

    def list_summary(self, active_campaign_id: str | None) -> dict:
        """Restituisce un riepilogo leggero di tutte le campagne e dei loro scenari."""
        items = []
        for camp in self._collection.campaigns:
            items.append(
                {
                    "id": camp.id,
                    "name": camp.name,
                    "game_system": camp.state.game_system,
                    "token_count": len(camp.state.tokens),
                    "prop_count": len(camp.state.props),
                    "mask_count": len(camp.state.masks),
                    "fear_count": camp.state.fear.count,
                    "initiative_count": len(camp.state.initiative.entries),
                    "scenarios": [
                        {
                            "id": sc.id,
                            "name": sc.name,
                            "mode": sc.mode,
                            "background": sc.background,
                            "combat_map": sc.combat_map,
                            "token_count": len(sc.tokens),
                            "prop_count": len(sc.props),
                            "mask_count": len(sc.masks),
                        }
                        for sc in camp.scenarios
                    ],
                }
            )
        return {
            "active_campaign_id": active_campaign_id,
            "campaigns": items,
        }

    def create_campaign(
        self,
        name: str,
        current_state: SessionState,
        copy_current: bool = False,
        game_system: GameSystem = DEFAULT_GAME_SYSTEM,
    ) -> Campaign:
        """Crea una nuova campagna con il sistema di gioco scelto e le sue cartelle asset."""
        # Prima salva la campagna precedente per non perdere eventuali modifiche
        self.sync_active_state(current_state)

        base_slug = slugify_section(name)
        slug = base_slug
        suffix = 2
        while self.get(slug) is not None:
            slug = f"{base_slug}_{suffix}"
            suffix += 1

        self._assets.ensure_section_directories(slug)

        if copy_current:
            new_state = current_state.model_copy(
                deep=True,
                update={
                    "active_campaign_id": slug,
                    "game_system": game_system,
                    "ruler": None,
                },
            )
        else:
            new_state = SessionState(
                active_campaign_id=slug,
                game_system=game_system,
                show_grid=(game_system == "dnd5e"),
                snap_to_grid=(game_system == "dnd5e"),
            )

        campaign = Campaign(id=slug, name=name.strip(), state=new_state, scenarios=[])
        self._collection.campaigns.append(campaign)
        self.save()
        return campaign

    def switch_campaign(
        self,
        current_state: SessionState,
        target_id: str,
    ) -> SessionState | None:
        """Salva la campagna corrente e restituisce lo stato della campagna richiesta."""
        target = self.get(target_id)
        if target is None:
            return None

        self.sync_active_state(current_state)
        restored = target.state.model_copy(
            deep=True, update={"active_campaign_id": target.id, "ruler": None}
        )
        return restored

    def delete_campaign(
        self,
        campaign_id: str,
        current_state: SessionState,
    ) -> tuple[bool, SessionState | None]:
        """Elimina una campagna (mantenendone sempre almeno una) e ritorna il nuovo stato."""
        if len(self._collection.campaigns) <= 1:
            return False, None
        target = self.get(campaign_id)
        if target is None:
            return False, None

        self._collection.campaigns = [
            c for c in self._collection.campaigns if c.id != campaign_id
        ]
        self.save()

        if current_state.active_campaign_id == campaign_id:
            fallback = self._collection.campaigns[0]
            next_state = fallback.state.model_copy(
                deep=True, update={"active_campaign_id": fallback.id, "ruler": None}
            )
            return True, next_state
        return True, None

    def save_scenario(
        self,
        campaign_id: str,
        name: str,
        state: SessionState,
        overwrite_id: str | None = None,
    ) -> Scenario | None:
        """Salva (o sovrascrive) uno scenario dentro la campagna indicata."""
        camp = self.get(campaign_id)
        if camp is None:
            return None

        scenario = Scenario(
            id=overwrite_id or uuid4().hex[:10],
            name=name.strip(),
            mode=state.mode,
            background=state.background,
            combat_map=state.combat_map,
            map_scale_width=state.map_scale_width,
            map_scale_unit=state.map_scale_unit,
            show_token_names=state.show_token_names,
            show_grid=state.show_grid,
            snap_to_grid=state.snap_to_grid,
            tokens=[t.model_copy(deep=True) for t in state.tokens],
            props=[p.model_copy(deep=True) for p in state.props],
            masks=[m.model_copy(deep=True) for m in state.masks],
        )

        if overwrite_id:
            replaced = False
            for idx, existing in enumerate(camp.scenarios):
                if existing.id == overwrite_id:
                    camp.scenarios[idx] = scenario
                    replaced = True
                    break
            if not replaced:
                camp.scenarios.append(scenario)
        else:
            camp.scenarios.append(scenario)

        self.save()
        return scenario

    def load_scenario(
        self,
        campaign_id: str,
        scenario_id: str,
        current_state: SessionState,
        keep_pcs: bool = True,
    ) -> SessionState | None:
        """Applica uno scenario salvato allo stato attivo (opzionalmente mantenendo i PG attuali)."""
        camp = self.get(campaign_id)
        if camp is None:
            return None

        scenario = next((s for s in camp.scenarios if s.id == scenario_id), None)
        if scenario is None:
            return None

        scenario_tokens = [Token.model_validate(t.model_dump()) for t in scenario.tokens]
        if keep_pcs:
            current_pcs = [
                Token.model_validate(t.model_dump())
                for t in current_state.tokens
                if t.kind == "pg"
            ]
            # Sostituisce eventuali PG dello scenario con i PG aggiornati della campagna
            non_pc_tokens = [t for t in scenario_tokens if t.kind != "pg"]
            final_tokens = current_pcs + non_pc_tokens if current_pcs else scenario_tokens
        else:
            final_tokens = scenario_tokens

        new_state = current_state.model_copy(
            deep=True,
            update={
                "mode": scenario.mode,
                "background": scenario.background,
                "combat_map": scenario.combat_map,
                "map_scale_width": scenario.map_scale_width,
                "map_scale_unit": scenario.map_scale_unit,
                "show_token_names": scenario.show_token_names,
                "show_grid": scenario.show_grid,
                "snap_to_grid": scenario.snap_to_grid,
                "ruler": None,
                "tokens": final_tokens,
                "props": [MapProp.model_validate(p.model_dump()) for p in scenario.props],
                "masks": [MapMask.model_validate(m.model_dump()) for m in scenario.masks],
            },
        )
        return new_state

    def delete_scenario(self, campaign_id: str, scenario_id: str) -> bool:
        camp = self.get(campaign_id)
        if camp is None:
            return False
        before = len(camp.scenarios)
        camp.scenarios = [s for s in camp.scenarios if s.id != scenario_id]
        removed = len(camp.scenarios) < before
        if removed:
            self.save()
        return removed

    def _load_from_disk(self) -> CampaignCollection:
        if self._storage_path is None or not self._storage_path.is_file():
            return CampaignCollection()
        try:
            raw = self._storage_path.read_text(encoding="utf-8")
            return CampaignCollection.model_validate_json(raw)
        except (OSError, ValidationError, ValueError) as exc:
            logger.warning(
                "Impossibile caricare %s (%s). Avvio con archivio campagne vuoto.",
                self._storage_path,
                exc,
            )
            return CampaignCollection()
