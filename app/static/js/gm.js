/* ==========================================================================
   Console Master (/gm)
   Gestisce Campagne, Scenari, asset a sottocartelle, Paura, Sfondi,
   Mappa combattimento, Token, Ostacoli/Oggetti interagibili, Aree mascherate,
   Righello, Finestra Giocatori e Anteprima Live.
   ========================================================================== */

// --- Barra superiore, Sistema GdR, Campagna rapida e controlli Paura / Iniziativa ---
const gmSystemPillEl = document.getElementById("gm-system-pill");
const wsStatusEl = document.getElementById("ws-status");
const displayCountEl = document.getElementById("display-count");
const openLauncherBtnEl = document.getElementById("open-launcher-btn");
const quickCampaignSelectEl = document.getElementById("quick-campaign-select");
const activeSystemSelectEl = document.getElementById("active-system-select");
const campaignScenariosBadgeEl = document.getElementById("campaign-scenarios-badge");
const modeIdleBtnEl = document.getElementById("mode-idle-btn");
const fearPanelEl = document.getElementById("fear-panel");
const gmFearValueEl = document.getElementById("gm-fear-value");
const fearDirectInputEl = document.getElementById("fear-direct-input");
const fearVisibleToggleEl = document.getElementById("fear-visible-toggle");
const fearPipsToggleEl = document.getElementById("fear-pips-toggle");

// --- Pannello Iniziativa D&D 5e ---
const initiativePanelEl = document.getElementById("initiative-panel");
const gmInitRoundEl = document.getElementById("gm-init-round");
const initClearBtnEl = document.getElementById("init-clear-btn");
const initPrevBtnEl = document.getElementById("init-prev-btn");
const initNextBtnEl = document.getElementById("init-next-btn");
const initImportBtnEl = document.getElementById("init-import-btn");
const initSortBtnEl = document.getElementById("init-sort-btn");
const initAddFormEl = document.getElementById("init-add-form");
const initNameInputEl = document.getElementById("init-name-input");
const initKindSelectEl = document.getElementById("init-kind-select");
const initScoreInputEl = document.getElementById("init-score-input");
const gmInitListEl = document.getElementById("gm-init-list");
const initCombatVisibleToggleEl = document.getElementById("init-combat-visible-toggle");
const initVisibleToggleEl = document.getElementById("init-visible-toggle");
const initSizeButtons = document.querySelectorAll(".init-size-btn");

// --- Anteprima live giocatori ---
const previewStageEl = document.getElementById("gm-preview");
const previewModeBadgeEl = document.getElementById("preview-mode-badge");
const previewBgImageEl = document.getElementById("preview-bg-image");
const previewMapFrameEl = document.getElementById("preview-map-frame");
const previewMapImageEl = document.getElementById("preview-map-image");
const previewGridLayerEl = document.getElementById("preview-grid-layer");
const previewPropLayerEl = document.getElementById("preview-prop-layer");
const previewTokenLayerEl = document.getElementById("preview-token-layer");
const previewMaskLayerEl = document.getElementById("preview-mask-layer");
const previewRulerLayerEl = document.getElementById("preview-ruler-layer");
const previewRulerSvgEl = document.getElementById("preview-ruler-svg");
const previewSceneNoteEl = document.getElementById("preview-scene-note");
const previewFearWidgetEl = document.getElementById("preview-fear-widget");
const previewFearNumberEl = document.getElementById("preview-fear-number");
const previewFearPipsEl = document.getElementById("preview-fear-pips");
const previewInitWidgetEl = document.getElementById("preview-initiative-widget");
const previewInitRoundEl = document.getElementById("preview-init-round");
const previewInitListEl = document.getElementById("preview-init-list");

// --- Sfondi, Mappa, Righello, Maschere ---
const bgSectionPillsEl = document.getElementById("bg-section-pills");
const backgroundsGridEl = document.getElementById("backgrounds-grid");
const mapSectionFilterEl = document.getElementById("map-section-filter");
const mapSelectEl = document.getElementById("map-select");
const mapHintTextEl = document.getElementById("map-hint-text");
const rulerModeBtnEl = document.getElementById("ruler-mode-btn");
const rulerClearBtnEl = document.getElementById("ruler-clear-btn");
const maskModeBtnEl = document.getElementById("mask-mode-btn");
const maskPolyModeBtnEl = document.getElementById("mask-poly-mode-btn");
const maskToolbarStyleSelectEl = document.getElementById("mask-toolbar-style-select");
const maskPolyFinishBtnEl = document.getElementById("mask-poly-finish-btn");
const maskPolyUndoBtnEl = document.getElementById("mask-poly-undo-btn");
const lockPropsToggleEl = document.getElementById("lock-props-toggle");
const showTokenNamesToggleEl = document.getElementById("show-token-names-toggle");
const rulerPublicToggleEl = document.getElementById("ruler-public-toggle");
const gridToggleWrapEl = document.getElementById("grid-toggle-wrap");
const showGridToggleEl = document.getElementById("show-grid-toggle");
const snapGridToggleWrapEl = document.getElementById("snap-grid-toggle-wrap");
const snapGridToggleEl = document.getElementById("snap-grid-toggle");
const initCombatToolbarWrapEl = document.getElementById("init-combat-toolbar-wrap");
const showInitCombatToggleEl = document.getElementById("show-init-combat-toggle");
const mapScaleWidthInputEl = document.getElementById("map-scale-width");
const mapScaleUnitSelectEl = document.getElementById("map-scale-unit");
const mapScaleLockBadgeEl = document.getElementById("map-scale-lock-badge");

const gmMapStageEl = document.getElementById("gm-map-stage");
const gmMapFrameEl = document.getElementById("gm-map-frame");
const gmMapImageEl = document.getElementById("gm-map-image");
const gmGridLayerEl = document.getElementById("gm-grid-layer");
const gmPropLayerEl = document.getElementById("gm-prop-layer");
const gmTokenLayerEl = document.getElementById("gm-token-layer");
const gmMaskLayerEl = document.getElementById("gm-mask-layer");
const gmMaskDraftEl = document.getElementById("gm-mask-draft");
const gmMaskPolyDraftEl = document.getElementById("gm-mask-poly-draft");
const gmRulerLayerEl = document.getElementById("gm-ruler-layer");
const gmRulerSvgEl = document.getElementById("gm-ruler-svg");
const gmRulerLabelEl = document.getElementById("gm-ruler-label");

// --- Contatori sotto-schede combattimento ---
const subtabTokenCountEl = document.getElementById("subtab-token-count");
const subtabPropCountEl = document.getElementById("subtab-prop-count");
const subtabMaskCountEl = document.getElementById("subtab-mask-count");

// --- Pannello Modifica Token ---
const tokenEditorEmptyEl = document.getElementById("token-editor-empty");
const tokenEditorBodyEl = document.getElementById("token-editor-body");
const editorDeselectBtnEl = document.getElementById("editor-deselect-btn");
const editTokenNameEl = document.getElementById("edit-token-name");
const editTokenKindEl = document.getElementById("edit-token-kind");
const editTokenColorEl = document.getElementById("edit-token-color");
const editTokenShowNameEl = document.getElementById("edit-token-show-name");
const editTokenImagePickerEl = document.getElementById("edit-token-image-picker");
const editTokenImagesCountEl = document.getElementById("edit-token-images-count");
const tokenSectionFilterEditEl = document.getElementById("token-section-filter-edit");
const editTokenIconPickerEl = document.getElementById("edit-token-icon-picker");
const editTokenSizeRangeEl = document.getElementById("edit-token-size-range");
const editTokenSizeValueEl = document.getElementById("edit-token-size-value");
const editSizePresetsEl = document.getElementById("edit-size-presets");
const editTokenDndSectionEl = document.getElementById("edit-token-dnd-section");
const editTokenHpDisplayEl = document.getElementById("edit-token-hp-display");
const editTokenHpCurEl = document.getElementById("edit-token-hp-cur");
const editTokenHpMaxEl = document.getElementById("edit-token-hp-max");
const editTokenHpTempEl = document.getElementById("edit-token-hp-temp");
const editTokenAcEl = document.getElementById("edit-token-ac");
const editTokenInitInputEl = document.getElementById("edit-token-init-input");
const editTokenInitAddBtnEl = document.getElementById("edit-token-init-add-btn");
const editTokenInitRollBtnEl = document.getElementById("edit-token-init-roll-btn");
const editTokenInitRemoveBtnEl = document.getElementById("edit-token-init-remove-btn");
const editActiveStatusesEl = document.getElementById("edit-active-statuses");
const editPresetStatusesEl = document.getElementById("edit-preset-statuses");
const editCustomStatusFormEl = document.getElementById("edit-custom-status-form");
const editCustomStatusInputEl = document.getElementById("edit-custom-status-input");

// --- Creazione Token ed Elenco Token ---
const tokenCreateFormEl = document.getElementById("token-create-form");
const tokenNameInputEl = document.getElementById("token-name-input");
const tokenKindSelectEl = document.getElementById("token-kind-select");
const tokenColorInputEl = document.getElementById("token-color-input");
const tokenSizeSelectEl = document.getElementById("token-size-select");
const createTokenDndRowEl = document.getElementById("create-token-dnd-row");
const tokenHpMaxInputEl = document.getElementById("token-hp-max-input");
const tokenAcInputEl = document.getElementById("token-ac-input");
const createTokenImagePickerEl = document.getElementById("create-token-image-picker");
const createTokenImagesCountEl = document.getElementById("create-token-images-count");
const tokenSectionFilterCreateEl = document.getElementById("token-section-filter-create");
const createTokenIconPickerEl = document.getElementById("create-token-icon-picker");
const tokenHiddenCheckboxEl = document.getElementById("token-hidden-checkbox");
const tokenListEl = document.getElementById("token-list");
const tokenCountEl = document.getElementById("token-count");

// --- Ostacoli e Oggetti interagibili (MapProp) ---
const propEditorEmptyEl = document.getElementById("prop-editor-empty");
const propEditorBodyEl = document.getElementById("prop-editor-body");
const propEditorDeselectBtnEl = document.getElementById("prop-editor-deselect-btn");
const editPropNameEl = document.getElementById("edit-prop-name");
const editPropShapeEl = document.getElementById("edit-prop-shape");
const editPropColorEl = document.getElementById("edit-prop-color");
const editPropShowNameEl = document.getElementById("edit-prop-show-name");
const editPropWidthEl = document.getElementById("edit-prop-width");
const editPropHeightEl = document.getElementById("edit-prop-height");
const editPropRotationEl = document.getElementById("edit-prop-rotation");
const editPropWValEl = document.getElementById("edit-prop-w-val");
const editPropHValEl = document.getElementById("edit-prop-h-val");
const editPropRotValEl = document.getElementById("edit-prop-rot-val");
const editPropToggleActiveBtnEl = document.getElementById("edit-prop-toggle-active-btn");
const editPropStateLabelEl = document.getElementById("edit-prop-state-label");
const editPropImagePickerEl = document.getElementById("edit-prop-image-picker");
const editPropImagesCountEl = document.getElementById("edit-prop-images-count");
const propSectionFilterEditEl = document.getElementById("prop-section-filter-edit");

const propCreateFormEl = document.getElementById("prop-create-form");
const propKindSelectEl = document.getElementById("prop-kind-select");
const propNameInputEl = document.getElementById("prop-name-input");
const propWidthInputEl = document.getElementById("prop-width-input");
const propHeightInputEl = document.getElementById("prop-height-input");
const propColorInputEl = document.getElementById("prop-color-input");
const createPropImagePickerEl = document.getElementById("create-prop-image-picker");
const createPropImagesCountEl = document.getElementById("create-prop-images-count");
const propSectionFilterCreateEl = document.getElementById("prop-section-filter-create");
const propHiddenCheckboxEl = document.getElementById("prop-hidden-checkbox");
const propShowNameCheckboxEl = document.getElementById("prop-show-name-checkbox");
const propListEl = document.getElementById("prop-list");
const propCountEl = document.getElementById("prop-count");

// --- Aree Mascherate (MapMask) ---
const maskCountEl = document.getElementById("mask-count");
const maskListEl = document.getElementById("mask-list");
const maskNextNameInputEl = document.getElementById("mask-next-name-input");
const maskStyleSelectEl = document.getElementById("mask-style-select");

// --- Campagne, Scenari e Launcher iniziale ---
const campaignCreateFormEl = document.getElementById("campaign-create-form");
const campaignNameInputEl = document.getElementById("campaign-name-input");
const campaignSystemSelectEl = document.getElementById("campaign-system-select");
const campaignCopyCurrentEl = document.getElementById("campaign-copy-current");
const campaignListEl = document.getElementById("campaign-list");
const assetSectionCreateFormEl = document.getElementById("asset-section-create-form");
const assetSectionNameInputEl = document.getElementById("asset-section-name-input");
const scenariosCampaignNameEl = document.getElementById("scenarios-campaign-name");
const scenarioSaveFormEl = document.getElementById("scenario-save-form");
const scenarioNameInputEl = document.getElementById("scenario-name-input");
const scenarioKeepPcsToggleEl = document.getElementById("scenario-keep-pcs-toggle");
const scenarioListEl = document.getElementById("scenario-list");

const launcherOverlayEl = document.getElementById("campaign-launcher-overlay");
const launcherCloseBtnEl = document.getElementById("launcher-close-btn");
const launcherCampaignListEl = document.getElementById("launcher-campaign-list");
const launcherCreateFormEl = document.getElementById("launcher-create-form");
const launcherCampaignNameEl = document.getElementById("launcher-campaign-name");
const launcherSystemCardsEl = document.getElementById("launcher-system-cards");

const modeButtons = document.querySelectorAll(".mode-btn");
const sizeButtons = document.querySelectorAll(".size-btn");
const workspaceTabs = document.querySelectorAll(".workspace-tab");
const combatSubtabs = document.querySelectorAll(".combat-subtab");
const shutdownOverlayEl = document.getElementById("shutdown-overlay");

const MODE_LABELS = {
  fear: "Solo Paura",
  narrative: "Sfondo Narrativo",
  combat: "Mappa Combattimento",
};

const DEFAULT_KIND_COLORS = {
  pg: "#38bdf8",
  enemy: "#ef4444",
};

const MAX_VISIBLE_PIPS = 12;
const DEFAULT_MAP_RATIO = 16 / 9;
const FEET_PER_METER = 3.28084;
const FEET_PER_SQUARE = 5.0;
const SVG_NS = "http://www.w3.org/2000/svg";

// --- Stato locale della Console Master ---
let currentState = null;
let currentAssets = {
  backgrounds: [],
  maps: [],
  tokens: [],
  props: [],
  sections: { backgrounds: [], maps: [], tokens: [], props: [] },
  all_sections: [],
};
let currentCampaigns = { active_campaign_id: null, campaigns: [] };
let lastAssetsSignature = "";
let systemsCatalog = [
  {
    id: "daggerheart",
    name: "Daggerheart",
    short_name: "Daggerheart",
    description: "Punti Paura (Fear), distanze a fasce narrative e gestione rapida di scene e combattimenti.",
    idle_mode_label: "Solo Paura",
    idle_empty_note: "Schermo oscurato (Paura nascosta)",
    ruler_mode: "daggerheart_bands",
    size_presets: [
      { label: "Piccolo", diameter_ft: 3.5 },
      { label: "Medio", diameter_ft: 5.0 },
      { label: "Grande", diameter_ft: 10.0 },
      { label: "Enorme", diameter_ft: 15.0 },
      { label: "Colossale", diameter_ft: 20.0 },
    ],
    status_presets: ["Vulnerabile", "Trattenuto", "Nascosto", "Stordito", "Avvelenato", "A terra", "In fiamme", "Benedetto"],
    features: { fear_tracker: true, initiative_tracker: false, token_hp_ac: false, grid_overlay: false },
  },
  {
    id: "dnd5e",
    name: "Dungeons & Dragons 5e",
    short_name: "D&D 5e",
    description: "Tracker Iniziativa e Round, condizioni ufficiali 5e, PF/CA privati per il DM, righello a quadretti e griglia 5 ft.",
    idle_mode_label: "Schermo Attesa",
    idle_empty_note: "Schermo in attesa",
    ruler_mode: "dnd5e_grid",
    size_presets: [
      { label: "Minuscola (2.5 ft)", short_label: "Minuscola", diameter_ft: 2.5 },
      { label: "Piccola (5 ft)", short_label: "Piccola", diameter_ft: 4.5 },
      { label: "Media (5 ft)", short_label: "Media", diameter_ft: 5.0 },
      { label: "Grande (10 ft)", short_label: "Grande", diameter_ft: 10.0 },
      { label: "Enorme (15 ft)", short_label: "Enorme", diameter_ft: 15.0 },
      { label: "Mastodontica (20 ft)", short_label: "Mastodontica", diameter_ft: 20.0 },
    ],
    status_presets: [
      "Concentrazione", "Prono", "Afferrato", "Trattenuto", "Avvelenato", "Stordito",
      "Accecato", "Assordato", "Spaventato", "Affascinato", "Incapacitato", "Invisibile",
      "Paralizzato", "Pietrificato", "Privo di sensi",
    ],
    features: { fear_tracker: false, initiative_tracker: true, token_hp_ac: true, grid_overlay: true },
  },
];
let appliedSystemId = null;
let launcherSelectedSystem = "daggerheart";
let launcherInitialized = false;

// Filtri sottocartella asset per categoria ("__all__" | "__root__" | "<sezione>")
const sectionFilters = {
  backgrounds: "__all__",
  maps: "__all__",
  tokens: "__all__",
  props: "__all__",
};

let selectedTokenId = null;
let selectedPropId = null;
let selectedCreateIcon = null;
let selectedCreateImage = null;
let selectedCreatePropImage = null;
let gmMapRatio = DEFAULT_MAP_RATIO;

let draggingToken = null;
let draggingProp = null;
let rulerToolActive = false;
let maskToolActive = false;
let maskPolyToolActive = false;
let measuringState = null;
let maskingDraft = null;
let maskPolyPoints = [];
let maskPolyHover = null;
let selectedMaskStyle = "black";

let playerDisplayWindow = null;
let gmSocket = null;
let isShuttingDown = false;
let assetsPollTimerId = null;

/* --------------------------------------------------------------------------
   Funzioni di utilità generali e streaming WebSocket
   -------------------------------------------------------------------------- */

async function sendApi(url, method, body) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  const response = await fetch(url, options);
  if (!response.ok) {
    console.error(`Errore API ${method} ${url}:`, response.status);
  }
  return response;
}

function streamTokenMove(tokenId, x, y, persist) {
  const roundedX = Number(x.toFixed(4));
  const roundedY = Number(y.toFixed(4));
  applyGmTokenMove(tokenId, roundedX, roundedY);

  if (gmSocket && gmSocket.readyState === WebSocket.OPEN) {
    gmSocket.send(
      JSON.stringify({
        type: "token_move",
        id: tokenId,
        x: roundedX,
        y: roundedY,
        persist,
      }),
    );
    return;
  }
  sendApi(`/api/tokens/${encodeURIComponent(tokenId)}`, "PATCH", {
    x: roundedX,
    y: roundedY,
    persist,
  });
}

function streamPropMove(propId, x, y, persist) {
  const roundedX = Number(x.toFixed(4));
  const roundedY = Number(y.toFixed(4));
  applyGmPropMove(propId, roundedX, roundedY);

  if (gmSocket && gmSocket.readyState === WebSocket.OPEN) {
    gmSocket.send(
      JSON.stringify({
        type: "prop_move",
        id: propId,
        x: roundedX,
        y: roundedY,
        persist,
      }),
    );
    return;
  }
  sendApi(`/api/props/${encodeURIComponent(propId)}`, "PATCH", {
    x: roundedX,
    y: roundedY,
    persist,
  });
}

function streamRulerMove(rulerObj) {
  applyGmRulerMove(rulerObj);

  if (gmSocket && gmSocket.readyState === WebSocket.OPEN) {
    gmSocket.send(JSON.stringify({ type: "ruler_move", ruler: rulerObj }));
    return;
  }
  sendApi("/api/ruler", "PUT", { ruler: rulerObj });
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function getInitials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function getSelectedToken() {
  if (!currentState || !selectedTokenId) return null;
  return (currentState.tokens || []).find((t) => t.id === selectedTokenId) || null;
}

function getSelectedProp() {
  if (!currentState || !selectedPropId) return null;
  return (currentState.props || []).find((p) => p.id === selectedPropId) || null;
}

function fitFrameToContainer(containerEl, frameEl, ratio) {
  const stageW = containerEl.clientWidth;
  const stageH = containerEl.clientHeight;
  if (stageW <= 0 || stageH <= 0) return;

  let width = stageW;
  let height = width / ratio;
  if (height > stageH) {
    height = stageH;
    width = height * ratio;
  }
  frameEl.style.width = `${Math.floor(width)}px`;
  frameEl.style.height = `${Math.floor(height)}px`;
}

function getMapWidthFt(state) {
  const raw = state && state.map_scale_width > 0 ? state.map_scale_width : 120;
  const unit = state && state.map_scale_unit ? state.map_scale_unit : "ft";
  if (unit === "m") return raw * FEET_PER_METER;
  if (unit === "sq") return raw * FEET_PER_SQUARE;
  return raw;
}

function getTokenWidthPercent(diameterFt, state) {
  const mapFt =
    state && state.map_grid_cols && state.map_grid_cols > 0
      ? state.map_grid_cols * FEET_PER_SQUARE
      : Math.max(1, getMapWidthFt(state));
  return Math.max(0.005, Math.min(1, (diameterFt || 5) / mapFt)) * 100;
}

function getPropSizePercent(prop, state) {
  const mapWidthFt =
    state && state.map_grid_cols && state.map_grid_cols > 0
      ? state.map_grid_cols * FEET_PER_SQUARE
      : Math.max(1, getMapWidthFt(state));
  const mapHeightFt =
    state && state.map_grid_rows && state.map_grid_rows > 0
      ? state.map_grid_rows * FEET_PER_SQUARE
      : Math.max(1, mapWidthFt / gmMapRatio);
  const wPct = Math.max(0.8, Math.min(100, ((prop.width_ft || 5) / mapWidthFt) * 100));
  const hPct = Math.max(0.8, Math.min(100, ((prop.height_ft || 5) / mapHeightFt) * 100));
  return { wPct, hPct };
}

/* --------------------------------------------------------------------------
   Snap into place sulla griglia 5 ft (esclusivo per D&D 5e; Alt = mano libera)
   -------------------------------------------------------------------------- */

function getGridDimensions(state) {
  const cols =
    state && state.map_grid_cols && state.map_grid_cols > 0
      ? state.map_grid_cols
      : Math.max(2, getMapWidthFt(state) / FEET_PER_SQUARE);
  const rows =
    state && state.map_grid_rows && state.map_grid_rows > 0
      ? state.map_grid_rows
      : Math.max(2, cols / gmMapRatio);
  return { cols, rows };
}

function isSnapEnabled(event) {
  if (!currentState || currentState.game_system !== "dnd5e" || !currentState.snap_to_grid) {
    return false;
  }
  if (event && event.altKey) {
    return false;
  }
  return true;
}

/**
 * Aggancia una coordinata normalizzata su un asse in base a quante caselle occupa l'oggetto:
 * - <= 0.6 caselle (Minuscolo): centri dei 4 quadranti della casella;
 * - numero PARI di caselle (2x2 Grande, 4x4 Mastodontica): incrocio delle linee griglia;
 * - numero DISPARI di caselle (1x1 Medio, 3x3 Enorme): centro della casella.
 */
function snapAxisBySquares(norm, totalCells, spanSquares) {
  const n = Math.max(1, totalCells);
  if (spanSquares <= 0.6) {
    const sub = n * 2;
    const idx = Math.max(0, Math.min(sub - 1, Math.floor(norm * sub)));
    return clamp01((idx + 0.5) / sub);
  }
  const count = Math.max(1, Math.round(spanSquares));
  const half = Math.floor(count / 2);
  if (count % 2 === 0) {
    const minLine = Math.min(half, Math.floor(n / 2));
    const maxLine = Math.max(minLine, Math.floor(n) - minLine);
    const line = Math.max(minLine, Math.min(maxLine, Math.round(norm * n)));
    return clamp01(line / n);
  }
  const minCell = Math.min(half, Math.max(0, Math.floor(n) - 1));
  const maxCell = Math.max(minCell, Math.floor(n) - 1 - half);
  const cell = Math.max(minCell, Math.min(maxCell, Math.floor(norm * n)));
  return clamp01((cell + 0.5) / n);
}

function snapTokenCoords(x, y, diameterFt, event) {
  if (!isSnapEnabled(event)) return [x, y];
  const { cols, rows } = getGridDimensions(currentState);
  const ft = diameterFt || 5;
  const span = ft <= 3.0 ? 0.5 : Math.max(1, Math.round(ft / FEET_PER_SQUARE));
  return [snapAxisBySquares(x, cols, span), snapAxisBySquares(y, rows, span)];
}

function snapPropCoords(x, y, prop, event) {
  if (!isSnapEnabled(event)) return [x, y];
  const { cols, rows } = getGridDimensions(currentState);
  const quarterTurns = Math.round((((prop && prop.rotation) || 0) % 180) / 90) % 2;
  const effW = quarterTurns === 1 ? prop.height_ft || 5 : prop.width_ft || 5;
  const effH = quarterTurns === 1 ? prop.width_ft || 5 : prop.height_ft || 5;

  // Muri o porte sottili (<= 3 ft su un asse) si agganciano direttamente sul lato della griglia
  const snappedX =
    effW <= 3.0
      ? clamp01(Math.round(x * cols) / cols)
      : snapAxisBySquares(x, cols, Math.max(1, Math.round(effW / FEET_PER_SQUARE)));
  const snappedY =
    effH <= 3.0
      ? clamp01(Math.round(y * rows) / rows)
      : snapAxisBySquares(y, rows, Math.max(1, Math.round(effH / FEET_PER_SQUARE)));
  return [snappedX, snappedY];
}

function snapIntersectionCoords(x, y, event) {
  if (!isSnapEnabled(event)) return [x, y];
  const { cols, rows } = getGridDimensions(currentState);
  return [clamp01(Math.round(x * cols) / cols), clamp01(Math.round(y * rows) / rows)];
}

function snapCellCenterCoords(x, y, event) {
  if (!isSnapEnabled(event)) return [x, y];
  const { cols, rows } = getGridDimensions(currentState);
  return [snapAxisBySquares(x, cols, 1), snapAxisBySquares(y, rows, 1)];
}

function formatTokenDiameter(diameterFt, state) {
  const ft = diameterFt || 5;
  const meters = ft / FEET_PER_METER;
  const squares = ft / FEET_PER_SQUARE;
  const unit = state && state.map_scale_unit ? state.map_scale_unit : "ft";

  const ftText = `${Number.isInteger(ft) ? ft : ft.toFixed(1)} ft`;
  const mText = `${meters.toFixed(1)} m`;
  const sqText = `${Math.abs(squares - Math.round(squares)) < 0.05 ? Math.round(squares) : squares.toFixed(1)} quad.`;

  if (unit === "m") return `${mText} (${ftText})`;
  if (unit === "sq") return `${sqText} (${ftText} / ${mText})`;
  return `${ftText} (${mText})`;
}

function formatRulerDistance(ruler, scaleWidth, scaleUnit, mapRatio) {
  const dx = (ruler.x2 - ruler.x1) * scaleWidth;
  const dy = ((ruler.y2 - ruler.y1) / mapRatio) * scaleWidth;
  const dist = Math.hypot(dx, dy);

  let feet = dist;
  let formatted = "";
  if (scaleUnit === "ft") {
    feet = dist;
    formatted = `${Math.round(dist)} ft`;
  } else if (scaleUnit === "m") {
    feet = dist * FEET_PER_METER;
    formatted = `${dist < 10 ? dist.toFixed(1) : Math.round(dist)} m`;
  } else {
    feet = dist * FEET_PER_SQUARE;
    const sqVal = dist < 10 ? dist.toFixed(1) : Math.round(dist);
    formatted = `${sqVal} quad. (${Math.round(feet)} ft)`;
  }

  // In D&D 5e mostra i quadretti da 5 ft al posto delle fasce Daggerheart
  const sysCfg = getActiveSystemConfig();
  if (sysCfg.ruler_mode === "dnd5e_grid") {
    if (scaleUnit === "sq") return formatted;
    const squares = feet / FEET_PER_SQUARE;
    const sqText = squares < 10 ? squares.toFixed(1).replace(/\.0$/, "") : String(Math.round(squares));
    return `${formatted} · ${sqText} quad.`;
  }

  let band = "Fuori portata";
  if (feet <= 5) band = "Mischia (Melee)";
  else if (feet <= 15) band = "Molto Vicino";
  else if (feet <= 30) band = "Vicino (Close)";
  else if (feet <= 60) band = "Lontano (Far)";
  else if (feet <= 120) band = "Molto Lontano";

  return `${formatted} · ${band}`;
}

/* --------------------------------------------------------------------------
   Registro Multi-Sistema (Daggerheart / D&D 5e) e Launcher Campagne
   -------------------------------------------------------------------------- */

function getSystemConfigById(systemId) {
  return systemsCatalog.find((s) => s.id === systemId) || systemsCatalog[0];
}

function getActiveSystemConfig() {
  const sysId = (currentState && currentState.game_system) || "daggerheart";
  return getSystemConfigById(sysId);
}

async function loadSystemsCatalog() {
  try {
    const response = await fetch("/api/systems", { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json();
    if (Array.isArray(data.systems) && data.systems.length > 0) {
      systemsCatalog = data.systems;
      appliedSystemId = null;
      applySystemUi((currentState && currentState.game_system) || "daggerheart");
      renderLauncherSystemCards();
    }
  } catch (err) {
    console.error("Impossibile caricare il catalogo sistemi:", err);
  }
}

function applySystemUi(systemId) {
  const cfg = getSystemConfigById(systemId);
  const feats = cfg.features || {};

  gmSystemPillEl.textContent = cfg.short_name;
  gmSystemPillEl.classList.toggle("is-dnd5e", cfg.id === "dnd5e");
  document.title = `${cfg.short_name} — Console Master`;
  activeSystemSelectEl.value = cfg.id;
  modeIdleBtnEl.textContent = cfg.idle_mode_label || "Solo Paura";

  fearPanelEl.classList.toggle("is-hidden", !feats.fear_tracker);
  initiativePanelEl.classList.toggle("is-hidden", !feats.initiative_tracker);
  gridToggleWrapEl.classList.toggle("is-hidden", !feats.grid_overlay);
  snapGridToggleWrapEl.classList.toggle("is-hidden", !feats.grid_overlay);
  initCombatToolbarWrapEl.classList.toggle("is-hidden", !feats.initiative_tracker);
  editTokenDndSectionEl.classList.toggle("is-hidden", !feats.token_hp_ac);
  createTokenDndRowEl.classList.toggle("is-hidden", !feats.token_hp_ac);

  if (appliedSystemId === cfg.id) return;
  appliedSystemId = cfg.id;

  // Popola i preset taglia (form creazione e barra rapida editor)
  const prevCreateSize = tokenSizeSelectEl.value || "5";
  tokenSizeSelectEl.innerHTML = "";
  editSizePresetsEl.innerHTML = "";
  (cfg.size_presets || []).forEach((preset) => {
    const opt = document.createElement("option");
    opt.value = String(preset.diameter_ft);
    opt.textContent = preset.label.includes("ft")
      ? preset.label
      : `${preset.label} (${preset.diameter_ft} ft)`;
    tokenSizeSelectEl.appendChild(opt);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-sm size-preset-btn";
    btn.dataset.diameterFt = String(preset.diameter_ft);
    btn.textContent = preset.short_label || preset.label;
    btn.addEventListener("click", () => {
      const token = getSelectedToken();
      if (token) {
        const patch = { diameter_ft: preset.diameter_ft };
        if (isSnapEnabled()) {
          const [sx, sy] = snapTokenCoords(token.x, token.y, preset.diameter_ft);
          patch.x = Number(sx.toFixed(4));
          patch.y = Number(sy.toFixed(4));
        }
        sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", patch);
      }
    });
    editSizePresetsEl.appendChild(btn);
  });
  tokenSizeSelectEl.value = Array.from(tokenSizeSelectEl.options).some((o) => o.value === prevCreateSize)
    ? prevCreateSize
    : "5";

  // Popola i preset status / condizioni ufficiali del sistema scelto
  editPresetStatusesEl.innerHTML = "";
  (cfg.status_presets || []).forEach((statusLabel) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-sm status-preset-btn";
    btn.dataset.status = statusLabel;
    btn.textContent = statusLabel;
    btn.addEventListener("click", () => {
      const token = getSelectedToken();
      if (!token) return;
      const current = token.statuses || [];
      const exists = current.some((s) => s.toLowerCase() === statusLabel.toLowerCase());
      const nextStatuses = exists
        ? current.filter((s) => s.toLowerCase() !== statusLabel.toLowerCase())
        : [...current, statusLabel];
      sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { statuses: nextStatuses });
    });
    editPresetStatusesEl.appendChild(btn);
  });
}

function renderLauncherSystemCards() {
  launcherSystemCardsEl.innerHTML = "";
  systemsCatalog.forEach((sys) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "system-choice-card";
    card.classList.toggle("is-selected", launcherSelectedSystem === sys.id);
    card.innerHTML = `
      <span class="system-choice-title">${sys.name}</span>
      <span class="system-choice-desc">${sys.description}</span>
    `;
    card.addEventListener("click", () => {
      launcherSelectedSystem = sys.id;
      renderLauncherSystemCards();
    });
    launcherSystemCardsEl.appendChild(card);
  });
}

function renderLauncherCampaignList() {
  const list = currentCampaigns.campaigns || [];
  const activeId = (currentState && currentState.active_campaign_id) || currentCampaigns.active_campaign_id;
  launcherCampaignListEl.innerHTML = "";

  if (list.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-hint";
    empty.textContent = "Nessuna campagna ancora salvata: creane una qui a destra.";
    launcherCampaignListEl.appendChild(empty);
    return;
  }

  list.forEach((camp) => {
    const sysCfg = getSystemConfigById(camp.game_system || "daggerheart");
    const isActive = camp.id === activeId;
    const row = document.createElement("div");
    row.className = "token-row";
    row.classList.toggle("is-selected", isActive);

    const info = document.createElement("div");
    info.className = "token-row-text";
    info.innerHTML = `
      <div class="token-row-top">
        <span class="token-row-name">${camp.name}</span>
        <span class="system-pill ${sysCfg.id === "dnd5e" ? "is-dnd5e" : ""}">${sysCfg.short_name}</span>
      </div>
      <span class="item-meta-line">Token: ${camp.token_count} &middot; Scenari: ${(camp.scenarios || []).length}</span>
    `;

    const actions = document.createElement("div");
    actions.className = "token-row-actions";
    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.className = isActive ? "btn btn-sm btn-primary" : "btn btn-sm btn-secondary";
    openBtn.textContent = isActive ? "Riprendi" : "Apri";
    openBtn.addEventListener("click", async () => {
      if (!isActive) {
        await selectCampaignById(camp.id);
      }
      closeCampaignLauncher();
    });

    actions.appendChild(openBtn);
    row.append(info, actions);
    launcherCampaignListEl.appendChild(row);
  });
}

function openCampaignLauncher() {
  renderLauncherSystemCards();
  renderLauncherCampaignList();
  launcherOverlayEl.classList.remove("is-hidden");
}

function closeCampaignLauncher() {
  launcherOverlayEl.classList.add("is-hidden");
  try {
    window.sessionStorage.setItem("ttrpg_launcher_dismissed", "1");
  } catch (err) {
    // sessionStorage può essere disabilitato in contesti restrittivi
  }
}

function maybeShowStartupLauncher() {
  if (launcherInitialized) return;
  launcherInitialized = true;
  let alreadyDismissed = false;
  try {
    alreadyDismissed = window.sessionStorage.getItem("ttrpg_launcher_dismissed") === "1";
  } catch (err) {
    alreadyDismissed = false;
  }
  if (!alreadyDismissed) {
    openCampaignLauncher();
  }
}

/* --------------------------------------------------------------------------
   Gestione sottocartelle / filtri asset (Punto 2 Base inclusi + Punto 3)
   -------------------------------------------------------------------------- */

const BUILTIN_SECTION = "base";

function formatSectionLabel(sec) {
  return sec === BUILTIN_SECTION ? "Base (inclusi)" : sec;
}

function formatAssetDisplayName(relPath) {
  const section = window.getAssetSection(relPath);
  const baseName = window.getAssetBasename(relPath);
  if (section === BUILTIN_SECTION) {
    const clean = baseName
      .replace(/\.[^.]+$/, "")
      .replace(/[_-]+/g, " ")
      .replace(/^\w/, (c) => c.toUpperCase());
    return `Base · ${clean}`;
  }
  return relPath;
}

function getKnownSections(category) {
  const fromCategory = (currentAssets.sections && currentAssets.sections[category]) || [];
  const all = currentAssets.all_sections || [];
  const merged = new Set([...fromCategory, ...all]);
  const hasBuiltin = merged.has(BUILTIN_SECTION);
  merged.delete(BUILTIN_SECTION);
  const userSections = Array.from(merged).sort((a, b) =>
    a.localeCompare(b, "it", { sensitivity: "base" }),
  );
  return hasBuiltin ? [BUILTIN_SECTION, ...userSections] : userSections;
}

function filterAssetsBySection(list, sectionValue) {
  if (!sectionValue || sectionValue === "__all__") {
    return list;
  }
  if (sectionValue === "__root__") {
    return list.filter((item) => !item.includes("/"));
  }
  const prefix = `${sectionValue}/`;
  return list.filter((item) => item.startsWith(prefix));
}

function populateSectionSelect(selectEl, category) {
  const sections = getKnownSections(category);
  let current = sectionFilters[category] || "__all__";
  if (current !== "__all__" && current !== "__root__" && !sections.includes(current)) {
    current = "__all__";
    sectionFilters[category] = current;
  }

  selectEl.innerHTML = "";
  const allOpt = document.createElement("option");
  allOpt.value = "__all__";
  allOpt.textContent = "Tutte le sezioni";
  selectEl.appendChild(allOpt);

  const rootOpt = document.createElement("option");
  rootOpt.value = "__root__";
  rootOpt.textContent = "Generali";
  selectEl.appendChild(rootOpt);

  sections.forEach((sec) => {
    const opt = document.createElement("option");
    opt.value = sec;
    opt.textContent = formatSectionLabel(sec);
    selectEl.appendChild(opt);
  });

  selectEl.value = current;
}

function renderBackgroundSectionPills() {
  const sections = getKnownSections("backgrounds");
  let current = sectionFilters.backgrounds;
  if (current !== "__all__" && current !== "__root__" && !sections.includes(current)) {
    current = "__all__";
    sectionFilters.backgrounds = current;
  }

  bgSectionPillsEl.innerHTML = "";
  const entries = [
    { value: "__all__", label: "Tutte" },
    { value: "__root__", label: "Generali" },
    ...sections.map((s) => ({ value: s, label: formatSectionLabel(s) })),
  ];

  entries.forEach((entry) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-sm";
    btn.classList.toggle("is-active", current === entry.value);
    btn.textContent = entry.label;
    btn.addEventListener("click", () => {
      sectionFilters.backgrounds = entry.value;
      renderBackgroundSectionPills();
      renderBackgroundsGrid();
      updateUploadTargetBadges();
    });
    bgSectionPillsEl.appendChild(btn);
  });
}

async function refreshAssets(forceRender = false) {
  try {
    const response = await fetch("/api/assets", { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json();
    const signature = JSON.stringify(data);
    if (forceRender || signature !== lastAssetsSignature) {
      currentAssets = data;
      lastAssetsSignature = signature;
      renderAllAssetPickers();
    }
  } catch (err) {
    console.error("Impossibile aggiornare elenco file:", err);
  }
}

function renderAllAssetPickers() {
  renderBackgroundSectionPills();
  renderBackgroundsGrid();
  populateSectionSelect(mapSectionFilterEl, "maps");
  renderMapSelect();
  populateSectionSelect(tokenSectionFilterCreateEl, "tokens");
  populateSectionSelect(tokenSectionFilterEditEl, "tokens");
  renderTokenImagePickers();
  populateSectionSelect(propSectionFilterCreateEl, "props");
  populateSectionSelect(propSectionFilterEditEl, "props");
  renderPropImagePickers();
  updateUploadTargetBadges();
}

/**
 * Calcola in quale sezione/cartella salvare un file caricato per una categoria:
 * - se è selezionata una sezione specifica nel filtro, carica lì;
 * - se è selezionato "Generali", carica nella radice;
 * - se è selezionato "Tutte", usa la campagna attiva (se diversa da campagna_principale) oppure Generali.
 */
function resolveUploadSection(category) {
  const filterVal = sectionFilters[category] || "__all__";
  if (filterVal === "__root__") {
    return "";
  }
  // La sezione `base` è di sola lettura: eventuali upload vanno nella campagna attiva o in Generali
  if (filterVal !== "__all__" && filterVal !== BUILTIN_SECTION) {
    return filterVal;
  }
  const activeId = (currentState && currentState.active_campaign_id) || currentCampaigns.active_campaign_id;
  if (activeId && activeId !== "campagna_principale") {
    return activeId;
  }
  return "";
}

function updateUploadTargetBadges() {
  document.querySelectorAll(".upload-dropzone").forEach((zone) => {
    const category = zone.dataset.uploadCategory;
    const badge = zone.querySelector(".upload-target-badge");
    if (!badge || !category) return;
    const targetSec = resolveUploadSection(category);
    badge.textContent = targetSec ? `Destinazione: ${targetSec}` : "Destinazione: Generali";
  });
}

/**
 * Esegue l'upload multipart di uno o più file immagine verso POST /api/assets/upload
 * e applica subito l'immagine caricata al contesto corrente (sfondo, mappa, token o oggetto).
 */
async function uploadAssetFiles(zoneEl, fileList) {
  const files = Array.from(fileList || []).filter(Boolean);
  if (files.length === 0) return;

  const category = zoneEl.dataset.uploadCategory;
  const context = zoneEl.dataset.uploadContext;
  const statusEl = zoneEl.querySelector(".upload-status");
  const targetSection = resolveUploadSection(category);

  if (statusEl) {
    statusEl.className = "upload-status";
    statusEl.textContent = "Caricamento...";
  }

  const formData = new FormData();
  formData.append("category", category);
  formData.append("section", targetSection);
  files.forEach((file) => formData.append("files", file));

  try {
    const response = await fetch("/api/assets/upload", {
      method: "POST",
      body: formData,
    });
    const data = await response.json();
    if (!response.ok) {
      if (statusEl) {
        statusEl.className = "upload-status is-err";
        statusEl.textContent = data.detail || "Errore durante il caricamento.";
      }
      return;
    }

    if (data.assets) {
      currentAssets = data.assets;
      lastAssetsSignature = JSON.stringify(data.assets);
      renderAllAssetPickers();
    }

    const firstUploaded = (data.uploaded || [])[0] || null;
    if (firstUploaded) {
      if (context === "background") {
        sendApi("/api/background", "PUT", { background: firstUploaded });
      } else if (context === "map") {
        sendApi("/api/map", "PUT", { combat_map: firstUploaded });
      } else if (context === "token-create") {
        selectedCreateImage = firstUploaded;
        selectedCreateIcon = null;
        renderCreateIconPicker();
        renderTokenImagePickers();
      } else if (context === "token-edit") {
        const token = getSelectedToken();
        if (token) {
          sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", {
            image: firstUploaded,
            clear_icon: true,
          });
        }
      } else if (context === "prop-create") {
        selectedCreatePropImage = firstUploaded;
        renderPropImagePickers();
      } else if (context === "prop-edit") {
        const prop = getSelectedProp();
        if (prop) {
          sendApi(`/api/props/${encodeURIComponent(prop.id)}`, "PATCH", {
            image: firstUploaded,
          });
        }
      }
    }

    if (statusEl) {
      statusEl.className = "upload-status is-ok";
      const count = (data.uploaded || []).length;
      statusEl.textContent =
        count === 1
          ? `Caricato: ${window.getAssetBasename(firstUploaded)}`
          : `Caricati ${count} file`;
      window.setTimeout(() => {
        if (statusEl.textContent.startsWith("Caricat")) {
          statusEl.textContent = "";
        }
      }, 3500);
    }
  } catch (err) {
    if (statusEl) {
      statusEl.className = "upload-status is-err";
      statusEl.textContent = "Errore di rete durante il caricamento.";
    }
  }
}

function initUploadDropzones() {
  document.querySelectorAll(".upload-dropzone").forEach((zone) => {
    const fileInput = zone.querySelector(".upload-file-input");
    const triggerBtn = zone.querySelector(".upload-trigger-btn");

    if (triggerBtn && fileInput) {
      triggerBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        fileInput.click();
      });
    }

    if (fileInput) {
      fileInput.addEventListener("change", () => {
        if (fileInput.files && fileInput.files.length > 0) {
          uploadAssetFiles(zone, fileInput.files);
          fileInput.value = "";
        }
      });
    }

    zone.addEventListener("dragover", (event) => {
      event.preventDefault();
      zone.classList.add("is-dragover");
    });

    zone.addEventListener("dragleave", (event) => {
      if (!zone.contains(event.relatedTarget)) {
        zone.classList.remove("is-dragover");
      }
    });

    zone.addEventListener("drop", (event) => {
      event.preventDefault();
      zone.classList.remove("is-dragover");
      if (event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files.length > 0) {
        uploadAssetFiles(zone, event.dataTransfer.files);
      }
    });
  });
}

function renderBackgroundsGrid() {
  backgroundsGridEl.innerHTML = "";
  const activeBackground = currentState ? currentState.background : null;

  const neutralCard = document.createElement("button");
  neutralCard.type = "button";
  neutralCard.className = "asset-card";
  neutralCard.classList.toggle("is-selected", activeBackground === null);
  neutralCard.innerHTML = `
    <div class="asset-thumb asset-thumb-neutral">Neutro scuro</div>
    <span class="asset-name">Sfondo neutro scuro</span>
  `;
  neutralCard.addEventListener("click", () => {
    sendApi("/api/background", "PUT", { background: null });
  });
  backgroundsGridEl.appendChild(neutralCard);

  const filtered = filterAssetsBySection(currentAssets.backgrounds || [], sectionFilters.backgrounds);
  filtered.forEach((relPath) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "asset-card";
    card.classList.toggle("is-selected", activeBackground === relPath);

    const img = document.createElement("img");
    img.className = "asset-thumb";
    img.src = window.buildAssetUrl("backgrounds", relPath);
    img.alt = relPath;
    img.loading = "lazy";
    img.decoding = "async";

    const caption = document.createElement("span");
    caption.className = "asset-name";
    caption.title = relPath;
    caption.textContent = formatAssetDisplayName(relPath);

    card.append(img, caption);
    card.addEventListener("click", () => {
      sendApi("/api/background", "PUT", { background: relPath });
    });
    backgroundsGridEl.appendChild(card);
  });

  if (filtered.length === 0) {
    const hint = document.createElement("p");
    hint.className = "empty-hint";
    hint.textContent = "Nessuna immagine trovata in questa sezione di assets/backgrounds/.";
    backgroundsGridEl.appendChild(hint);
  }
}

function renderMapSelect() {
  const activeMap = currentState ? currentState.combat_map || "" : "";
  const filtered = filterAssetsBySection(currentAssets.maps || [], sectionFilters.maps);
  mapSelectEl.innerHTML = "";

  const emptyOpt = document.createElement("option");
  emptyOpt.value = "";
  emptyOpt.textContent = "Area neutra scura (nessuna mappa)";
  mapSelectEl.appendChild(emptyOpt);

  // Mantiene comunque visibile la mappa attiva se appartiene a un'altra sezione filtrata
  const listToShow = activeMap && !filtered.includes(activeMap) ? [activeMap, ...filtered] : filtered;

  listToShow.forEach((relPath) => {
    const opt = document.createElement("option");
    opt.value = relPath;
    opt.textContent = formatAssetDisplayName(relPath);
    mapSelectEl.appendChild(opt);
  });

  mapSelectEl.value = activeMap;
}

/**
 * Galleria visuale riutilizzabile per scegliere immagini da `assets/tokens/` o `assets/props/`.
 */
function buildImageAssetPicker(containerEl, category, filteredList, activeImage, onSelect) {
  containerEl.innerHTML = "";

  const noneBtn = document.createElement("button");
  noneBtn.type = "button";
  noneBtn.className = "token-image-btn";
  noneBtn.classList.toggle("is-active", !activeImage);
  noneBtn.title = "Nessuna immagine";
  noneBtn.innerHTML = `
    <span class="token-image-preview token-image-none-circle">No img</span>
    <span class="token-image-caption">Nessuna</span>
  `;
  noneBtn.addEventListener("click", () => onSelect(null));
  containerEl.appendChild(noneBtn);

  filteredList.forEach((relPath) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "token-image-btn";
    btn.classList.toggle("is-active", activeImage === relPath);
    btn.title = relPath;

    const img = document.createElement("img");
    img.className = "token-image-preview";
    img.src = window.buildAssetUrl(category, relPath);
    img.alt = relPath;
    img.loading = "lazy";
    img.decoding = "async";

    const isBuiltin = window.getAssetSection(relPath) === BUILTIN_SECTION;
    const rawBase = window.getAssetBasename(relPath).replace(/\.[^.]+$/, "");
    const baseName = isBuiltin ? rawBase.replace(/[_-]+/g, " ") : rawBase;
    const caption = document.createElement("span");
    caption.className = "token-image-caption";
    caption.textContent = baseName;

    btn.append(img, caption);
    btn.addEventListener("click", () => onSelect(relPath));
    containerEl.appendChild(btn);
  });

  if (filteredList.length === 0) {
    const hint = document.createElement("span");
    hint.className = "field-label";
    hint.textContent = `Nessuna immagine in questa sezione di assets/${category}/.`;
    containerEl.appendChild(hint);
  }
}

function renderTokenImagePickers() {
  const filtered = filterAssetsBySection(currentAssets.tokens || [], sectionFilters.tokens);
  if (selectedCreateImage && !(currentAssets.tokens || []).includes(selectedCreateImage)) {
    selectedCreateImage = null;
  }
  createTokenImagesCountEl.textContent = String(filtered.length);
  buildImageAssetPicker(createTokenImagePickerEl, "tokens", filtered, selectedCreateImage, (relPath) => {
    selectedCreateImage = relPath;
    if (relPath) {
      selectedCreateIcon = null;
      renderCreateIconPicker();
    }
    renderTokenImagePickers();
  });

  const selectedToken = getSelectedToken();
  editTokenImagesCountEl.textContent = String(filtered.length);
  if (!selectedToken) {
    editTokenImagePickerEl.innerHTML = "";
    return;
  }
  buildImageAssetPicker(editTokenImagePickerEl, "tokens", filtered, selectedToken.image || null, (relPath) => {
    if (relPath) {
      sendApi(`/api/tokens/${encodeURIComponent(selectedToken.id)}`, "PATCH", {
        image: relPath,
        clear_icon: true,
      });
    } else {
      sendApi(`/api/tokens/${encodeURIComponent(selectedToken.id)}`, "PATCH", {
        clear_image: true,
      });
    }
  });
}

function renderPropImagePickers() {
  const filtered = filterAssetsBySection(currentAssets.props || [], sectionFilters.props);
  if (selectedCreatePropImage && !(currentAssets.props || []).includes(selectedCreatePropImage)) {
    selectedCreatePropImage = null;
  }
  createPropImagesCountEl.textContent = String(filtered.length);
  buildImageAssetPicker(createPropImagePickerEl, "props", filtered, selectedCreatePropImage, (relPath) => {
    selectedCreatePropImage = relPath;
    renderPropImagePickers();
  });

  const selectedProp = getSelectedProp();
  editPropImagesCountEl.textContent = String(filtered.length);
  if (!selectedProp) {
    editPropImagePickerEl.innerHTML = "";
    return;
  }
  buildImageAssetPicker(editPropImagePickerEl, "props", filtered, selectedProp.image || null, (relPath) => {
    if (relPath) {
      sendApi(`/api/props/${encodeURIComponent(selectedProp.id)}`, "PATCH", { image: relPath });
    } else {
      sendApi(`/api/props/${encodeURIComponent(selectedProp.id)}`, "PATCH", { clear_image: true });
    }
  });
}

function buildIconPicker(containerEl, activeIcon, onSelect) {
  containerEl.innerHTML = "";

  const noneBtn = document.createElement("button");
  noneBtn.type = "button";
  noneBtn.className = "icon-pick-btn";
  noneBtn.classList.toggle("is-active", !activeIcon);
  noneBtn.title = "Nessuna icona (mostra iniziali)";
  noneBtn.textContent = "Aa";
  noneBtn.addEventListener("click", () => onSelect(null));
  containerEl.appendChild(noneBtn);

  (window.TOKEN_ICON_CATALOG || []).forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "icon-pick-btn";
    btn.classList.toggle("is-active", activeIcon === item.id);
    btn.title = item.label;
    btn.setAttribute("aria-label", item.label);

    const svg = window.createTokenIconSvg(item.id, "icon-pick-svg");
    if (svg) btn.appendChild(svg);
    btn.addEventListener("click", () => onSelect(item.id));
    containerEl.appendChild(btn);
  });
}

function renderCreateIconPicker() {
  buildIconPicker(createTokenIconPickerEl, selectedCreateImage ? null : selectedCreateIcon, (iconId) => {
    selectedCreateIcon = iconId;
    if (iconId) {
      selectedCreateImage = null;
      renderTokenImagePickers();
    }
    renderCreateIconPicker();
  });
}

/* --------------------------------------------------------------------------
   Campagne salvate e Scenari salvati (Punto 4)
   -------------------------------------------------------------------------- */

async function refreshCampaigns() {
  try {
    const response = await fetch("/api/campaigns", { cache: "no-store" });
    if (!response.ok) return;
    currentCampaigns = await response.json();
    renderCampaignsUi();
  } catch (err) {
    console.error("Impossibile caricare le campagne:", err);
  }
}

function renderCampaignsUi() {
  const list = currentCampaigns.campaigns || [];
  const activeId = (currentState && currentState.active_campaign_id) || currentCampaigns.active_campaign_id;
  const activeCamp = list.find((c) => c.id === activeId) || list[0] || null;

  // Selettore rapido nella barra sinistra
  quickCampaignSelectEl.innerHTML = "";
  list.forEach((camp) => {
    const sysCfg = getSystemConfigById(camp.game_system || "daggerheart");
    const opt = document.createElement("option");
    opt.value = camp.id;
    opt.textContent = `${camp.name} (${sysCfg.short_name})`;
    quickCampaignSelectEl.appendChild(opt);
  });
  if (activeCamp) {
    quickCampaignSelectEl.value = activeCamp.id;
    const scCount = (activeCamp.scenarios || []).length;
    campaignScenariosBadgeEl.textContent = scCount === 1 ? "1 scenario" : `${scCount} scenari`;
    scenariosCampaignNameEl.textContent = activeCamp.name;
  } else {
    campaignScenariosBadgeEl.textContent = "0 scenari";
    scenariosCampaignNameEl.textContent = "—";
  }
  updateUploadTargetBadges();
  renderLauncherCampaignList();
  maybeShowStartupLauncher();

  // Elenco Campagne nella scheda Campagne e Scenari
  campaignListEl.innerHTML = "";
  list.forEach((camp) => {
    const sysCfg = getSystemConfigById(camp.game_system || "daggerheart");
    const row = document.createElement("div");
    row.className = "token-row";
    row.classList.toggle("is-selected", activeCamp && camp.id === activeCamp.id);
    row.title = `Cartella asset campagna: assets/*/${camp.id}/`;

    const info = document.createElement("div");
    info.className = "token-row-text";
    const sysMeta =
      sysCfg.id === "dnd5e"
        ? `Iniziativa: ${camp.initiative_count || 0}`
        : `Paura: ${camp.fear_count}`;
    info.innerHTML = `
      <div class="token-row-top">
        <span class="token-row-name">${camp.name}</span>
        <span class="system-pill ${sysCfg.id === "dnd5e" ? "is-dnd5e" : ""}">${sysCfg.short_name}</span>
      </div>
      <span class="item-meta-line">${sysMeta} &middot; Token: ${camp.token_count} &middot; Scenari: ${camp.scenarios.length}</span>
    `;

    const actions = document.createElement("div");
    actions.className = "token-row-actions";

    if (!activeCamp || camp.id !== activeCamp.id) {
      const selBtn = document.createElement("button");
      selBtn.type = "button";
      selBtn.className = "btn btn-sm btn-primary";
      selBtn.textContent = "Apri";
      selBtn.addEventListener("click", () => selectCampaignById(camp.id));
      actions.appendChild(selBtn);
    } else {
      const badge = document.createElement("span");
      badge.className = "status-pill status-online";
      badge.textContent = "Attiva";
      actions.appendChild(badge);
    }

    if (list.length > 1) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-sm btn-danger-ghost";
      delBtn.textContent = "Elimina";
      delBtn.addEventListener("click", async () => {
        if (!window.confirm(`Eliminare la campagna "${camp.name}" e i suoi scenari salvati?`)) return;
        const res = await sendApi(`/api/campaigns/${encodeURIComponent(camp.id)}`, "DELETE");
        if (res.ok) {
          const data = await res.json();
          if (data.campaigns) {
            currentCampaigns = data.campaigns;
            renderCampaignsUi();
          }
        }
      });
      actions.appendChild(delBtn);
    }

    row.append(info, actions);
    campaignListEl.appendChild(row);
  });

  // Elenco Scenari della campagna attiva
  scenarioListEl.innerHTML = "";
  const scenarios = activeCamp ? activeCamp.scenarios || [] : [];
  if (scenarios.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-hint";
    empty.textContent = "Nessuno scenario salvato in questa campagna. Prepara una mappa o uno sfondo e salvalo qui sopra.";
    scenarioListEl.appendChild(empty);
    return;
  }

  scenarios.forEach((sc) => {
    const row = document.createElement("div");
    row.className = "token-row";

    const info = document.createElement("div");
    info.className = "token-row-text";
    const sceneDetail =
      sc.mode === "combat"
        ? `Mappa: ${sc.combat_map || "neutra"} · Token: ${sc.token_count} · Oggetti: ${sc.prop_count} · Maschere: ${sc.mask_count}`
        : sc.mode === "narrative"
          ? `Narrativa · Sfondo: ${sc.background || "neutro"}`
          : "Solo Paura";
    info.innerHTML = `
      <span class="token-row-name">${sc.name}</span>
      <span class="item-meta-line">${sceneDetail}</span>
    `;

    const actions = document.createElement("div");
    actions.className = "token-row-actions";

    const loadBtn = document.createElement("button");
    loadBtn.type = "button";
    loadBtn.className = "btn btn-sm btn-primary";
    loadBtn.textContent = "Carica";
    loadBtn.addEventListener("click", async () => {
      const res = await sendApi(
        `/api/campaigns/${encodeURIComponent(activeCamp.id)}/scenarios/${encodeURIComponent(sc.id)}/load`,
        "POST",
        { keep_pcs: scenarioKeepPcsToggleEl.checked },
      );
      if (res.ok) {
        const data = await res.json();
        if (data.campaigns) {
          currentCampaigns = data.campaigns;
          renderCampaignsUi();
        }
      }
    });

    const overwriteBtn = document.createElement("button");
    overwriteBtn.type = "button";
    overwriteBtn.className = "btn btn-sm btn-secondary";
    overwriteBtn.textContent = "Aggiorna";
    overwriteBtn.title = "Sovrascrive questo scenario con la scena attuale";
    overwriteBtn.addEventListener("click", async () => {
      const res = await sendApi(
        `/api/campaigns/${encodeURIComponent(activeCamp.id)}/scenarios`,
        "POST",
        { name: sc.name, overwrite_id: sc.id },
      );
      if (res.ok) {
        const data = await res.json();
        if (data.campaigns) {
          currentCampaigns = data.campaigns;
          renderCampaignsUi();
        }
      }
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-sm btn-danger-ghost";
    delBtn.textContent = "Elimina";
    delBtn.addEventListener("click", async () => {
      const res = await sendApi(
        `/api/campaigns/${encodeURIComponent(activeCamp.id)}/scenarios/${encodeURIComponent(sc.id)}`,
        "DELETE",
      );
      if (res.ok) {
        const data = await res.json();
        if (data.campaigns) {
          currentCampaigns = data.campaigns;
          renderCampaignsUi();
        }
      }
    });

    actions.append(loadBtn, overwriteBtn, delBtn);
    row.append(info, actions);
    scenarioListEl.appendChild(row);
  });
}

async function selectCampaignById(campaignId) {
  selectedTokenId = null;
  selectedPropId = null;
  const res = await sendApi(`/api/campaigns/${encodeURIComponent(campaignId)}/select`, "POST");
  if (res.ok) {
    const data = await res.json();
    if (data.campaigns) {
      currentCampaigns = data.campaigns;
      renderCampaignsUi();
    }
    refreshAssets(true);
  }
}

/* --------------------------------------------------------------------------
   Rendering Righello (mappa GM e anteprima giocatori)
   -------------------------------------------------------------------------- */

function drawRulerSvg(svgEl, frameEl, ruler, compact = false) {
  const width = frameEl.clientWidth;
  const height = frameEl.clientHeight;
  if (width <= 0 || height <= 0) return;

  svgEl.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svgEl.innerHTML = "";

  const x1 = ruler.x1 * width;
  const y1 = ruler.y1 * height;
  const x2 = ruler.x2 * width;
  const y2 = ruler.y2 * height;

  const shadowLine = document.createElementNS(SVG_NS, "line");
  shadowLine.setAttribute("x1", String(x1));
  shadowLine.setAttribute("y1", String(y1));
  shadowLine.setAttribute("x2", String(x2));
  shadowLine.setAttribute("y2", String(y2));
  shadowLine.setAttribute("stroke", "rgba(0, 0, 0, 0.85)");
  shadowLine.setAttribute("stroke-width", compact ? "3" : "6");
  shadowLine.setAttribute("stroke-linecap", "round");

  const mainLine = document.createElementNS(SVG_NS, "line");
  mainLine.setAttribute("x1", String(x1));
  mainLine.setAttribute("y1", String(y1));
  mainLine.setAttribute("x2", String(x2));
  mainLine.setAttribute("y2", String(y2));
  mainLine.setAttribute("stroke", ruler.visible_to_players ? "#facc15" : "#38bdf8");
  mainLine.setAttribute("stroke-width", compact ? "1.5" : "3");
  mainLine.setAttribute("stroke-dasharray", compact ? "4 3" : "8 6");
  mainLine.setAttribute("stroke-linecap", "round");

  const startDot = document.createElementNS(SVG_NS, "circle");
  startDot.setAttribute("cx", String(x1));
  startDot.setAttribute("cy", String(y1));
  startDot.setAttribute("r", compact ? "2.5" : "5");
  startDot.setAttribute("fill", ruler.visible_to_players ? "#facc15" : "#38bdf8");
  startDot.setAttribute("stroke", "#090b10");
  startDot.setAttribute("stroke-width", compact ? "1" : "2");

  const endDot = document.createElementNS(SVG_NS, "circle");
  endDot.setAttribute("cx", String(x2));
  endDot.setAttribute("cy", String(y2));
  endDot.setAttribute("r", compact ? "2.5" : "5");
  endDot.setAttribute("fill", ruler.visible_to_players ? "#facc15" : "#38bdf8");
  endDot.setAttribute("stroke", "#090b10");
  endDot.setAttribute("stroke-width", compact ? "1" : "2");

  svgEl.append(shadowLine, mainLine, startDot, endDot);
}

function renderGmRuler(ruler) {
  if (!ruler) {
    gmRulerLayerEl.classList.add("is-hidden");
    gmRulerSvgEl.innerHTML = "";
    rulerClearBtnEl.classList.add("is-hidden");
    return;
  }

  gmRulerLayerEl.classList.remove("is-hidden");
  rulerClearBtnEl.classList.remove("is-hidden");
  drawRulerSvg(gmRulerSvgEl, gmMapFrameEl, ruler, false);

  const scaleWidth = currentState ? currentState.map_scale_width : 120;
  const scaleUnit = currentState ? currentState.map_scale_unit : "ft";
  const distText = formatRulerDistance(ruler, scaleWidth, scaleUnit, gmMapRatio);
  const visibilityNote = ruler.visible_to_players ? "" : " (Solo GM)";

  const midX = Math.max(12, Math.min(88, ((ruler.x1 + ruler.x2) / 2) * 100));
  const midY = Math.max(12, Math.min(92, ((ruler.y1 + ruler.y2) / 2) * 100));
  gmRulerLabelEl.style.left = `${midX}%`;
  gmRulerLabelEl.style.top = `${midY}%`;
  gmRulerLabelEl.textContent = `${distText}${visibilityNote}`;
}

/* --------------------------------------------------------------------------
   Rendering Ostacoli e Oggetti interagibili (MapProp) sulla mappa GM
   -------------------------------------------------------------------------- */

function buildPropElement(prop, interactive) {
  const el = document.createElement("div");
  el.className = `map-prop kind-${prop.kind}`;
  if (prop.active) el.classList.add("is-active-state");
  if (!prop.show_name) el.classList.add("is-name-hidden");
  el.dataset.propId = prop.id;
  el.style.left = `${prop.x * 100}%`;
  el.style.top = `${prop.y * 100}%`;
  const { wPct, hPct } = getPropSizePercent(prop, currentState);
  el.style.width = `${wPct}%`;
  el.style.height = `${hPct}%`;
  el.style.setProperty("--prop-color", prop.color);
  el.style.setProperty("--prop-rot", `${prop.rotation || 0}deg`);

  if (interactive) {
    el.classList.toggle("is-selected", prop.id === selectedPropId);
    el.classList.toggle("is-hidden-gm", !prop.visible);
  }

  const body = document.createElement("div");
  body.className = `prop-body shape-${prop.shape || "rect"}`;
  body.style.setProperty("--prop-ink", window.getTokenInkColor(prop.color));

  if (prop.image) {
    const img = document.createElement("img");
    img.src = window.buildAssetUrl("props", prop.image);
    img.alt = prop.name;
    img.draggable = false;
    body.appendChild(img);
  } else {
    const svg = window.createPropIconSvg(prop.kind);
    if (svg) body.appendChild(svg);
  }
  el.appendChild(body);

  if (interactive && !prop.visible) {
    const hiddenBadge = document.createElement("span");
    hiddenBadge.className = "token-hidden-badge";
    hiddenBadge.textContent = "Nascosto";
    el.appendChild(hiddenBadge);
  }

  const stateText = window.getPropStateText(prop);
  const labelWrap = document.createElement("div");
  labelWrap.className = "prop-label-wrap";

  const nameTag = document.createElement("span");
  nameTag.className = "prop-name-tag";
  nameTag.textContent = prop.name;
  labelWrap.appendChild(nameTag);

  if (stateText) {
    const stateTag = document.createElement("span");
    stateTag.className = "prop-state-tag";
    stateTag.textContent = stateText;
    labelWrap.appendChild(stateTag);
  }
  el.appendChild(labelWrap);

  if (interactive) {
    attachPropDragHandlers(el, prop.id);
  }

  return el;
}

function attachPropDragHandlers(el, propId) {
  el.addEventListener("pointerdown", (event) => {
    if (rulerToolActive || maskToolActive || maskPolyToolActive || lockPropsToggleEl.checked) {
      return;
    }
    event.stopPropagation();
    event.preventDefault();

    selectedPropId = propId;
    selectedTokenId = null;
    highlightSelections();
    renderTokenEditor();
    renderPropEditor();
    activateCombatSubtab("props");

    el.setPointerCapture(event.pointerId);
    el.classList.add("is-dragging");

    draggingProp = {
      propId,
      el,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      lastSentAt: 0,
      lastX: null,
      lastY: null,
    };
  });

  el.addEventListener("pointermove", (event) => {
    if (!draggingProp || draggingProp.propId !== propId) return;

    const dx = Math.abs(event.clientX - draggingProp.startX);
    const dy = Math.abs(event.clientY - draggingProp.startY);
    if (dx > 3 || dy > 3) draggingProp.moved = true;

    const rect = gmMapFrameEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const rawX = clamp01((event.clientX - rect.left) / rect.width);
    const rawY = clamp01((event.clientY - rect.top) / rect.height);
    const propObj = currentState && (currentState.props || []).find((p) => p.id === propId);
    const [normX, normY] = snapPropCoords(rawX, rawY, propObj || { width_ft: 5, height_ft: 5 }, event);
    draggingProp.lastX = normX;
    draggingProp.lastY = normY;

    el.style.left = `${normX * 100}%`;
    el.style.top = `${normY * 100}%`;

    const now = performance.now();
    if (draggingProp.moved && now - draggingProp.lastSentAt > 33) {
      draggingProp.lastSentAt = now;
      streamPropMove(propId, normX, normY, false);
    }
  });

  const finishDrag = () => {
    if (!draggingProp || draggingProp.propId !== propId) return;
    const { moved, lastX, lastY } = draggingProp;
    el.classList.remove("is-dragging");
    draggingProp = null;

    if (moved && lastX !== null && lastY !== null) {
      streamPropMove(propId, lastX, lastY, true);
    }
  };

  el.addEventListener("pointerup", finishDrag);
  el.addEventListener("pointercancel", finishDrag);
}

function renderPropEditor() {
  const prop = getSelectedProp();
  const hasProp = prop !== null;

  propEditorEmptyEl.classList.toggle("is-hidden", hasProp);
  propEditorBodyEl.classList.toggle("is-hidden", !hasProp);
  propEditorDeselectBtnEl.classList.toggle("is-hidden", !hasProp);

  if (!prop) return;

  if (document.activeElement !== editPropNameEl) {
    editPropNameEl.value = prop.name;
  }
  editPropShapeEl.value = prop.shape || "rect";
  editPropColorEl.value = prop.color;
  editPropShowNameEl.checked = Boolean(prop.show_name);
  editPropWidthEl.value = String(prop.width_ft);
  editPropHeightEl.value = String(prop.height_ft);
  editPropRotationEl.value = String(prop.rotation || 0);
  editPropWValEl.textContent = String(prop.width_ft);
  editPropHValEl.textContent = String(prop.height_ft);
  editPropRotValEl.textContent = `${Math.round(prop.rotation || 0)}°`;

  if (document.activeElement !== editPropStateLabelEl) {
    editPropStateLabelEl.value = prop.state_label || "";
  }

  const preset = window.getPropPreset(prop.kind);
  const currentLabel = window.getPropStateText(prop) || (prop.active ? "Attivo" : "Normale");
  const nextLabel = prop.active ? preset.inactiveLabel || "Ripristina" : preset.activeLabel || "Attiva";
  editPropToggleActiveBtnEl.textContent = `${currentLabel} → ${nextLabel}`;

  renderPropImagePickers();
}

function renderPropList(props) {
  propCountEl.textContent = String(props.length);
  subtabPropCountEl.textContent = String(props.length);
  propListEl.innerHTML = "";

  if (props.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-hint";
    empty.textContent = "Nessun ostacolo o oggetto sulla mappa. Aggiungi porte, muri, trappole o forzieri qui a fianco.";
    propListEl.appendChild(empty);
    return;
  }

  props.forEach((prop) => {
    const row = document.createElement("div");
    row.className = "token-row";
    row.dataset.propId = prop.id;
    row.classList.toggle("is-selected", prop.id === selectedPropId);

    const info = document.createElement("div");
    info.className = "token-row-info";

    const swatch = document.createElement("span");
    swatch.className = "token-swatch";
    swatch.style.background = prop.color;
    if (prop.image) {
      swatch.classList.add("token-swatch-img");
      const thumb = document.createElement("img");
      thumb.src = window.buildAssetUrl("props", prop.image);
      thumb.alt = "";
      thumb.loading = "lazy";
      swatch.appendChild(thumb);
    } else {
      swatch.classList.add("token-swatch-icon");
      swatch.style.color = window.getTokenInkColor(prop.color);
      const miniSvg = window.createPropIconSvg(prop.kind, "token-mini-svg");
      if (miniSvg) swatch.appendChild(miniSvg);
    }

    const textCol = document.createElement("div");
    textCol.className = "token-row-text";
    const stateText = window.getPropStateText(prop);
    textCol.innerHTML = `
      <span class="token-row-name">${prop.name}</span>
      <span class="item-meta-line">${prop.width_ft}×${prop.height_ft} ft${stateText ? ` · ${stateText}` : ""}</span>
    `;
    info.append(swatch, textCol);

    const actions = document.createElement("div");
    actions.className = "token-row-actions";

    const nameVisBtn = document.createElement("button");
    nameVisBtn.type = "button";
    nameVisBtn.className = prop.show_name ? "btn btn-sm btn-primary" : "btn btn-sm btn-ghost";
    nameVisBtn.textContent = "Nome";
    nameVisBtn.title = "Mostra o nascondi il nome/stato di questo singolo oggetto a schermo";
    nameVisBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      sendApi(`/api/props/${encodeURIComponent(prop.id)}`, "PATCH", { show_name: !prop.show_name });
    });

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = prop.active ? "btn btn-sm btn-primary" : "btn btn-sm btn-secondary";
    toggleBtn.textContent = stateText || (prop.active ? "Attivo" : "Stato");
    toggleBtn.title = "Alterna lo stato interattivo (es. Aperta/Chiusa, Armata/Scattata)";
    toggleBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      sendApi(`/api/props/${encodeURIComponent(prop.id)}`, "PATCH", { active: !prop.active });
    });

    const visBtn = document.createElement("button");
    visBtn.type = "button";
    visBtn.className = prop.visible ? "btn btn-sm btn-secondary" : "btn btn-sm btn-vis-hidden";
    visBtn.textContent = prop.visible ? "Visibile" : "Nascosto";
    visBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      sendApi(`/api/props/${encodeURIComponent(prop.id)}`, "PATCH", { visible: !prop.visible });
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-sm btn-danger-ghost";
    delBtn.textContent = "Elimina";
    delBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      if (selectedPropId === prop.id) selectedPropId = null;
      sendApi(`/api/props/${encodeURIComponent(prop.id)}`, "DELETE");
    });

    actions.append(nameVisBtn, toggleBtn, visBtn, delBtn);
    row.append(info, actions);

    row.addEventListener("click", () => {
      selectedPropId = selectedPropId === prop.id ? null : prop.id;
      selectedTokenId = null;
      highlightSelections();
      renderTokenEditor();
      renderPropEditor();
    });

    propListEl.appendChild(row);
  });
}

/* --------------------------------------------------------------------------
   Rendering Token sulla mappa del Master, nell'editor e nell'elenco
   -------------------------------------------------------------------------- */

function buildTokenElement(token, interactive) {
  const el = document.createElement("div");
  el.className = `map-token kind-${token.kind}`;
  if (token.show_name === false) el.classList.add("is-name-hidden");
  if (
    currentState &&
    currentState.game_system === "dnd5e" &&
    currentState.active_turn_token_id &&
    token.id === currentState.active_turn_token_id
  ) {
    el.classList.add("is-active-turn");
  }
  el.dataset.tokenId = token.id;
  el.style.left = `${token.x * 100}%`;
  el.style.top = `${token.y * 100}%`;
  el.style.width = `${getTokenWidthPercent(token.diameter_ft, currentState)}%`;
  el.style.setProperty("--token-color", token.color);

  if (interactive) {
    el.classList.toggle("is-selected", token.id === selectedTokenId);
    el.classList.toggle("is-hidden-gm", !token.visible);
  }

  const disc = document.createElement("div");
  disc.className = "token-disc";
  disc.style.setProperty("--token-ink", window.getTokenInkColor(token.color));

  if (token.image) {
    const img = document.createElement("img");
    img.src = window.buildAssetUrl("tokens", token.image);
    img.alt = token.name;
    img.draggable = false;
    disc.appendChild(img);
  } else if (token.icon) {
    const iconSvg = window.createTokenIconSvg(token.icon);
    if (iconSvg) disc.appendChild(iconSvg);
  } else {
    const initials = document.createElement("span");
    initials.className = "token-initials";
    initials.textContent = getInitials(token.name);
    disc.appendChild(initials);
  }

  el.appendChild(disc);

  if (interactive && !token.visible) {
    const hiddenBadge = document.createElement("span");
    hiddenBadge.className = "token-hidden-badge";
    hiddenBadge.textContent = "Nascosto";
    el.appendChild(hiddenBadge);
  }

  const metaStack = document.createElement("div");
  metaStack.className = "token-meta-stack";

  const label = document.createElement("span");
  label.className = "token-name-tag";
  label.textContent = token.name;
  metaStack.appendChild(label);

  if (token.statuses && token.statuses.length > 0) {
    const statusRow = document.createElement("div");
    statusRow.className = "token-status-row";
    token.statuses.forEach((statusText) => {
      const badge = document.createElement("span");
      badge.className = "token-status-badge";
      badge.textContent = statusText;
      statusRow.appendChild(badge);
    });
    metaStack.appendChild(statusRow);
  }

  el.appendChild(metaStack);

  if (interactive) {
    attachTokenDragHandlers(el, token.id);
  }

  return el;
}

function attachTokenDragHandlers(el, tokenId) {
  el.addEventListener("pointerdown", (event) => {
    if (rulerToolActive || maskToolActive || maskPolyToolActive) return;

    event.stopPropagation();
    event.preventDefault();

    selectedTokenId = tokenId;
    selectedPropId = null;
    highlightSelections();
    renderTokenEditor();
    renderPropEditor();
    activateCombatSubtab("tokens");

    el.setPointerCapture(event.pointerId);
    el.classList.add("is-dragging");

    draggingToken = {
      tokenId,
      el,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      lastSentAt: 0,
      lastX: null,
      lastY: null,
    };
  });

  el.addEventListener("pointermove", (event) => {
    if (!draggingToken || draggingToken.tokenId !== tokenId) return;

    const dx = Math.abs(event.clientX - draggingToken.startX);
    const dy = Math.abs(event.clientY - draggingToken.startY);
    if (dx > 3 || dy > 3) draggingToken.moved = true;

    const rect = gmMapFrameEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const rawX = clamp01((event.clientX - rect.left) / rect.width);
    const rawY = clamp01((event.clientY - rect.top) / rect.height);
    const tokObj = currentState && (currentState.tokens || []).find((t) => t.id === tokenId);
    const [normX, normY] = snapTokenCoords(rawX, rawY, tokObj ? tokObj.diameter_ft : 5, event);
    draggingToken.lastX = normX;
    draggingToken.lastY = normY;

    el.style.left = `${normX * 100}%`;
    el.style.top = `${normY * 100}%`;

    const now = performance.now();
    if (draggingToken.moved && now - draggingToken.lastSentAt > 33) {
      draggingToken.lastSentAt = now;
      streamTokenMove(tokenId, normX, normY, false);
    }
  });

  const finishDrag = () => {
    if (!draggingToken || draggingToken.tokenId !== tokenId) return;
    const { moved, lastX, lastY } = draggingToken;
    el.classList.remove("is-dragging");
    draggingToken = null;

    if (moved && lastX !== null && lastY !== null) {
      streamTokenMove(tokenId, lastX, lastY, true);
    }
  };

  el.addEventListener("pointerup", finishDrag);
  el.addEventListener("pointercancel", finishDrag);
}

function highlightSelections() {
  gmTokenLayerEl.querySelectorAll(".map-token").forEach((node) => {
    node.classList.toggle("is-selected", node.dataset.tokenId === selectedTokenId);
  });
  tokenListEl.querySelectorAll(".token-row").forEach((node) => {
    node.classList.toggle("is-selected", node.dataset.tokenId === selectedTokenId);
  });
  gmPropLayerEl.querySelectorAll(".map-prop").forEach((node) => {
    node.classList.toggle("is-selected", node.dataset.propId === selectedPropId);
  });
  propListEl.querySelectorAll(".token-row").forEach((node) => {
    node.classList.toggle("is-selected", node.dataset.propId === selectedPropId);
  });
}

function renderTokenEditor() {
  const token = getSelectedToken();
  const hasToken = token !== null;

  tokenEditorEmptyEl.classList.toggle("is-hidden", hasToken);
  tokenEditorBodyEl.classList.toggle("is-hidden", !hasToken);
  editorDeselectBtnEl.classList.toggle("is-hidden", !hasToken);

  if (!token) return;

  if (document.activeElement !== editTokenNameEl) {
    editTokenNameEl.value = token.name;
  }
  editTokenKindEl.value = token.kind;
  editTokenColorEl.value = token.color;
  editTokenShowNameEl.checked = token.show_name !== false;
  renderTokenImagePickers();

  buildIconPicker(editTokenIconPickerEl, token.image ? null : token.icon, (iconId) => {
    if (iconId) {
      sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", {
        icon: iconId,
        clear_image: true,
      });
    } else {
      sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", {
        clear_icon: true,
      });
    }
  });

  const diameterFt = token.diameter_ft || 5;
  editTokenSizeRangeEl.value = String(diameterFt);
  editTokenSizeValueEl.textContent = formatTokenDiameter(diameterFt, currentState);

  editSizePresetsEl.querySelectorAll(".size-preset-btn").forEach((btn) => {
    const presetFt = Number.parseFloat(btn.dataset.diameterFt);
    btn.classList.toggle("is-active", Math.abs(presetFt - diameterFt) < 0.25);
  });

  // Aggiorna i campi PF / CA (D&D 5e)
  if (document.activeElement !== editTokenHpCurEl) {
    editTokenHpCurEl.value = token.hp_current !== null && token.hp_current !== undefined ? String(token.hp_current) : "";
  }
  if (document.activeElement !== editTokenHpMaxEl) {
    editTokenHpMaxEl.value = token.hp_max !== null && token.hp_max !== undefined ? String(token.hp_max) : "";
  }
  if (document.activeElement !== editTokenHpTempEl) {
    editTokenHpTempEl.value = String(token.hp_temp || 0);
  }
  if (document.activeElement !== editTokenAcEl) {
    editTokenAcEl.value = token.ac !== null && token.ac !== undefined ? String(token.ac) : "";
  }
  editTokenHpDisplayEl.value = token.hp_display || "hidden";

  // Aggiorna lo stato Iniziativa del token selezionato (D&D 5e)
  const linkedInit =
    currentState && currentState.initiative
      ? (currentState.initiative.entries || []).find((e) => e.token_id === token.id) || null
      : null;
  if (document.activeElement !== editTokenInitInputEl) {
    editTokenInitInputEl.value = linkedInit ? String(linkedInit.initiative) : "";
  }
  editTokenInitAddBtnEl.textContent = linkedInit ? "Aggiorna iniz." : "+ Inserisci in iniziativa";
  editTokenInitRemoveBtnEl.classList.toggle("is-hidden", !linkedInit);

  const statuses = token.statuses || [];
  editActiveStatusesEl.innerHTML = "";
  if (statuses.length === 0) {
    const none = document.createElement("span");
    none.className = "field-label";
    none.textContent = "Nessuno status attivo.";
    editActiveStatusesEl.appendChild(none);
  } else {
    statuses.forEach((statusText) => {
      const chip = document.createElement("span");
      chip.className = "status-chip";
      chip.textContent = statusText;

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "status-chip-remove";
      removeBtn.setAttribute("aria-label", `Rimuovi ${statusText}`);
      removeBtn.textContent = "×";
      removeBtn.addEventListener("click", () => {
        const nextStatuses = statuses.filter((s) => s !== statusText);
        sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", {
          statuses: nextStatuses,
        });
      });

      chip.appendChild(removeBtn);
      editActiveStatusesEl.appendChild(chip);
    });
  }

  const lowerSet = new Set(statuses.map((s) => s.toLowerCase()));
  editPresetStatusesEl.querySelectorAll(".status-preset-btn").forEach((btn) => {
    btn.classList.toggle("is-active", lowerSet.has(btn.dataset.status.toLowerCase()));
  });
}

function renderTokenList(tokens) {
  tokenCountEl.textContent = String(tokens.length);
  subtabTokenCountEl.textContent = String(tokens.length);
  tokenListEl.innerHTML = "";

  if (tokens.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-hint";
    empty.textContent = "Nessun token presente. Aggiungi PG o nemici dal modulo a fianco.";
    tokenListEl.appendChild(empty);
    return;
  }

  tokens.forEach((token) => {
    const row = document.createElement("div");
    row.className = "token-row";
    row.dataset.tokenId = token.id;
    row.classList.toggle("is-selected", token.id === selectedTokenId);

    const info = document.createElement("div");
    info.className = "token-row-info";

    const swatch = document.createElement("span");
    swatch.className = "token-swatch";
    swatch.style.background = token.color;
    if (token.image) {
      swatch.classList.add("token-swatch-img");
      const thumb = document.createElement("img");
      thumb.src = window.buildAssetUrl("tokens", token.image);
      thumb.alt = "";
      thumb.loading = "lazy";
      swatch.appendChild(thumb);
    } else if (token.icon) {
      swatch.classList.add("token-swatch-icon");
      swatch.style.color = window.getTokenInkColor(token.color);
      const miniSvg = window.createTokenIconSvg(token.icon, "token-mini-svg");
      if (miniSvg) swatch.appendChild(miniSvg);
    }

    const textCol = document.createElement("div");
    textCol.className = "token-row-text";

    const topRow = document.createElement("div");
    topRow.className = "token-row-top";

    const name = document.createElement("span");
    name.className = "token-row-name";
    name.textContent = token.name;

    const kindTag = document.createElement("span");
    kindTag.className = `token-kind-tag kind-${token.kind}`;
    kindTag.textContent = token.kind === "pg" ? "PG" : "Nemico";

    topRow.append(name, kindTag);
    if (currentState && currentState.game_system === "dnd5e") {
      const statsParts = [];
      if (token.hp_current !== null && token.hp_max !== null) {
        const tempTxt = token.hp_temp > 0 ? `+${token.hp_temp}` : "";
        statsParts.push(`${token.hp_current}/${token.hp_max}${tempTxt} PF`);
      }
      if (token.ac !== null && token.ac !== undefined) {
        statsParts.push(`CA ${token.ac}`);
      }
      if (statsParts.length > 0) {
        const statPill = document.createElement("span");
        statPill.className = "item-meta-line";
        statPill.textContent = statsParts.join(" · ");
        topRow.appendChild(statPill);
      }
    }
    textCol.appendChild(topRow);

    if (token.statuses && token.statuses.length > 0) {
      const statusList = document.createElement("div");
      statusList.className = "token-row-statuses";
      token.statuses.forEach((st) => {
        const pill = document.createElement("span");
        pill.className = "token-row-status-pill";
        pill.textContent = st;
        statusList.appendChild(pill);
      });
      textCol.appendChild(statusList);
    }

    info.append(swatch, textCol);

    const actions = document.createElement("div");
    actions.className = "token-row-actions";

    if (currentState && currentState.game_system === "dnd5e") {
      const linkedInit =
        currentState.initiative && Array.isArray(currentState.initiative.entries)
          ? currentState.initiative.entries.find((e) => e.token_id === token.id) || null
          : null;
      const initQuickBtn = document.createElement("button");
      initQuickBtn.type = "button";
      initQuickBtn.className = linkedInit ? "btn btn-sm btn-primary" : "btn btn-sm btn-secondary";
      initQuickBtn.textContent = linkedInit ? `Iniz. ${linkedInit.initiative}` : "+ Iniz.";
      initQuickBtn.title = linkedInit
        ? "Già in iniziativa (clicca per impostare come turno attivo)"
        : "Inserisci rapidamente questo token nell'iniziativa";
      initQuickBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        if (linkedInit) {
          sendApi("/api/initiative", "PATCH", { active_entry_id: linkedInit.id });
        } else {
          sendApi(`/api/initiative/from-token/${encodeURIComponent(token.id)}`, "POST", {
            roll: token.kind === "enemy",
          });
        }
      });
      actions.appendChild(initQuickBtn);
    }

    const nameVisBtn = document.createElement("button");
    nameVisBtn.type = "button";
    nameVisBtn.className = token.show_name !== false ? "btn btn-sm btn-primary" : "btn btn-sm btn-ghost";
    nameVisBtn.textContent = "Nome";
    nameVisBtn.title = "Mostra o nascondi il nome di questo singolo token a schermo";
    nameVisBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", {
        show_name: token.show_name === false,
      });
    });

    const visBtn = document.createElement("button");
    visBtn.type = "button";
    visBtn.className = token.visible ? "btn btn-sm btn-secondary" : "btn btn-sm btn-vis-hidden";
    visBtn.textContent = token.visible ? "Visibile" : "Nascosto";
    visBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", {
        visible: !token.visible,
      });
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-sm btn-danger-ghost";
    delBtn.textContent = "Elimina";
    delBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      if (selectedTokenId === token.id) selectedTokenId = null;
      sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "DELETE");
    });

    actions.append(nameVisBtn, visBtn, delBtn);
    row.append(info, actions);

    row.addEventListener("click", () => {
      selectedTokenId = selectedTokenId === token.id ? null : token.id;
      selectedPropId = null;
      highlightSelections();
      renderTokenEditor();
      renderPropEditor();
    });

    tokenListEl.appendChild(row);
  });
}

/* --------------------------------------------------------------------------
   Rendering Aree Mascherate (MapMask) su GM e Lista
   -------------------------------------------------------------------------- */

function renderGmMasks(masks) {
  gmMaskLayerEl.innerHTML = "";
  masks.forEach((mask) => {
    gmMaskLayerEl.appendChild(window.buildMaskElement(mask, true));
  });
}

function renderMaskList(masks) {
  maskCountEl.textContent = String(masks.length);
  subtabMaskCountEl.textContent = String(masks.length);
  maskListEl.innerHTML = "";

  if (masks.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-hint";
    empty.textContent = "Nessuna area mascherata. Usa 'Rettangolo' o 'Poligono' sopra la mappa per oscurare stanze o corridoi.";
    maskListEl.appendChild(empty);
    return;
  }

  masks.forEach((mask) => {
    const row = document.createElement("div");
    row.className = "token-row";

    const isPoly = Array.isArray(mask.points) && mask.points.length >= 3;
    const shapeLabel = isPoly ? `Poligono (${mask.points.length} vertici)` : "Rettangolo";
    const info = document.createElement("div");
    info.className = "token-row-text";
    info.innerHTML = `
      <span class="token-row-name">${mask.name}</span>
      <span class="item-meta-line">${shapeLabel} · ${mask.revealed ? "Visibile ai giocatori" : "Oscurata ai giocatori"}</span>
    `;

    const actions = document.createElement("div");
    actions.className = "token-row-actions";

    const styleSelect = document.createElement("select");
    styleSelect.className = "input input-xs mask-style-select-inline";
    styleSelect.title = "Cambia stile di oscurazione per questa area";
    (window.MASK_STYLES || []).forEach((st) => {
      const opt = document.createElement("option");
      opt.value = st.id;
      opt.textContent = st.label;
      styleSelect.appendChild(opt);
    });
    styleSelect.value = mask.style || "black";
    styleSelect.addEventListener("change", () => {
      sendApi(`/api/masks/${encodeURIComponent(mask.id)}`, "PATCH", {
        style: styleSelect.value,
      });
    });

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = mask.revealed ? "btn btn-sm btn-secondary" : "btn btn-sm btn-primary";
    toggleBtn.textContent = mask.revealed ? "Copri di nuovo" : "Rivela ai giocatori";
    toggleBtn.addEventListener("click", () => {
      sendApi(`/api/masks/${encodeURIComponent(mask.id)}`, "PATCH", {
        revealed: !mask.revealed,
      });
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-sm btn-danger-ghost";
    delBtn.textContent = "Elimina";
    delBtn.addEventListener("click", () => {
      sendApi(`/api/masks/${encodeURIComponent(mask.id)}`, "DELETE");
    });

    actions.append(styleSelect, toggleBtn, delBtn);
    row.append(info, actions);
    maskListEl.appendChild(row);
  });
}

/* --------------------------------------------------------------------------
   Rendering Mappa GM, Anteprima Live Giocatori e Stato Generale
   -------------------------------------------------------------------------- */

function renderGridOnFrame(gridEl, frameEl, state) {
  const show = Boolean(state && state.show_grid && frameEl.clientWidth > 0);
  gridEl.classList.toggle("is-hidden", !show);
  if (!show) return;
  const cols =
    state.map_grid_cols && state.map_grid_cols > 0
      ? state.map_grid_cols
      : Math.max(2, getMapWidthFt(state) / FEET_PER_SQUARE);
  const rows =
    state.map_grid_rows && state.map_grid_rows > 0
      ? state.map_grid_rows
      : Math.max(2, cols / gmMapRatio);
  gridEl.style.backgroundSize = `${(100 / cols).toFixed(6)}% ${(100 / rows).toFixed(6)}%`;
}

function renderInitiativePanel(state) {
  const init = state.initiative || {
    round: 1,
    active_entry_id: null,
    visible: true,
    show_in_combat: true,
    size: "md",
    entries: [],
  };
  gmInitRoundEl.textContent = String(init.round || 1);
  initVisibleToggleEl.checked = init.visible !== false;
  initCombatVisibleToggleEl.checked = init.show_in_combat !== false;
  showInitCombatToggleEl.checked = init.show_in_combat !== false;
  initSizeButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.size === (init.size || "md"));
  });

  gmInitListEl.innerHTML = "";
  const entries = init.entries || [];
  if (entries.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-hint";
    empty.textContent = "Nessun partecipante. Clicca '+ Importa token' o aggiungi manualmente qui sopra.";
    gmInitListEl.appendChild(empty);
    return;
  }

  entries.forEach((entry) => {
    const row = document.createElement("div");
    row.className = `gm-init-row kind-${entry.kind}`;
    row.classList.toggle("is-active", entry.id === init.active_entry_id);

    const scoreInput = document.createElement("input");
    scoreInput.type = "number";
    scoreInput.min = "-20";
    scoreInput.max = "99";
    scoreInput.className = "input gm-init-score-input";
    scoreInput.value = String(entry.initiative);
    scoreInput.title = "Valore iniziativa";
    scoreInput.addEventListener("change", () => {
      const val = Number.parseInt(scoreInput.value, 10);
      if (!Number.isNaN(val)) {
        sendApi(`/api/initiative/entries/${encodeURIComponent(entry.id)}`, "PATCH", {
          initiative: Math.max(-20, Math.min(99, val)),
        });
      }
    });

    const nameSpan = document.createElement("span");
    nameSpan.className = "gm-init-name";
    nameSpan.textContent = entry.name;
    nameSpan.title = "Clicca per impostare come turno attivo";
    nameSpan.addEventListener("click", () => {
      sendApi("/api/initiative", "PATCH", { active_entry_id: entry.id });
    });

    const visBtn = document.createElement("button");
    visBtn.type = "button";
    visBtn.className = entry.visible ? "btn btn-sm btn-secondary" : "btn btn-sm btn-vis-hidden";
    visBtn.textContent = entry.visible ? "Vis." : "Nasc.";
    visBtn.title = "Mostra o nascondi questa voce ai giocatori";
    visBtn.addEventListener("click", () => {
      sendApi(`/api/initiative/entries/${encodeURIComponent(entry.id)}`, "PATCH", {
        visible: !entry.visible,
      });
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-sm btn-danger-ghost";
    delBtn.textContent = "×";
    delBtn.title = "Rimuovi dall'iniziativa";
    delBtn.addEventListener("click", () => {
      sendApi(`/api/initiative/entries/${encodeURIComponent(entry.id)}`, "DELETE");
    });

    row.append(scoreInput, nameSpan, visBtn, delBtn);
    gmInitListEl.appendChild(row);
  });
}

function renderGmCombatBoard(state) {
  if (state.combat_map) {
    const src = window.buildAssetUrl("maps", state.combat_map);
    gmMapFrameEl.classList.remove("map-frame-neutral");
    gmMapImageEl.classList.remove("is-hidden");
    if (gmMapImageEl.getAttribute("src") !== src) {
      gmMapImageEl.src = src;
    } else if (gmMapImageEl.naturalWidth > 0 && gmMapImageEl.naturalHeight > 0) {
      gmMapRatio = gmMapImageEl.naturalWidth / gmMapImageEl.naturalHeight;
    }
  } else {
    gmMapFrameEl.classList.add("map-frame-neutral");
    gmMapImageEl.classList.add("is-hidden");
    gmMapImageEl.removeAttribute("src");
    gmMapRatio = DEFAULT_MAP_RATIO;
  }

  fitFrameToContainer(gmMapStageEl, gmMapFrameEl, gmMapRatio);
  renderGridOnFrame(gmGridLayerEl, gmMapFrameEl, state);

  if (!draggingProp) {
    gmPropLayerEl.innerHTML = "";
    (state.props || []).forEach((prop) => {
      gmPropLayerEl.appendChild(buildPropElement(prop, true));
    });
  }

  if (!draggingToken) {
    gmTokenLayerEl.innerHTML = "";
    (state.tokens || []).forEach((token) => {
      gmTokenLayerEl.appendChild(buildTokenElement(token, true));
    });
  }

  renderGmMasks(state.masks || []);

  if (!measuringState) {
    renderGmRuler(state.ruler || null);
  }
}

function renderPreviewPips(count, showPips) {
  previewFearPipsEl.innerHTML = "";
  previewFearPipsEl.classList.toggle("is-hidden", !showPips || count <= 0);
  if (!showPips || count <= 0) return;

  const visibleCount = Math.min(count, MAX_VISIBLE_PIPS);
  for (let i = 0; i < visibleCount; i += 1) {
    const pip = document.createElement("span");
    pip.className = "fear-pip";
    previewFearPipsEl.appendChild(pip);
  }
  if (count > MAX_VISIBLE_PIPS) {
    const extra = document.createElement("span");
    extra.className = "fear-pip-extra";
    extra.textContent = `+${count - MAX_VISIBLE_PIPS}`;
    previewFearPipsEl.appendChild(extra);
  }
}

function renderPlayerPreview(state) {
  const sysCfg = getActiveSystemConfig();
  const isDnd = sysCfg.id === "dnd5e";
  const fear = state.fear;
  const init = state.initiative || { round: 1, active_entry_id: null, visible: false, entries: [] };
  const hiddenTokenIds = new Set((state.tokens || []).filter((t) => !t.visible).map((t) => t.id));
  const visibleInitEntries = (init.entries || []).filter(
    (e) => e.visible && (!e.token_id || !hiddenTokenIds.has(e.token_id)),
  );

  previewStageEl.dataset.mode = state.mode;
  previewModeBadgeEl.textContent =
    state.mode === "fear" ? sysCfg.idle_mode_label : MODE_LABELS[state.mode] || state.mode;

  previewFearNumberEl.textContent = String(fear.count);
  previewFearWidgetEl.classList.toggle("is-hidden", isDnd || !fear.visible);
  renderPreviewPips(fear.count, fear.show_pips);

  let showPreviewInit = false;
  if (isDnd) {
    if (state.mode === "combat") {
      showPreviewInit = init.show_in_combat !== false && visibleInitEntries.length > 0;
    } else if (state.mode === "narrative") {
      showPreviewInit = init.visible !== false && visibleInitEntries.length > 0;
    } else {
      showPreviewInit = init.visible !== false;
    }
  }
  previewInitWidgetEl.classList.toggle("is-hidden", !showPreviewInit);
  if (showPreviewInit) {
    previewInitRoundEl.textContent = `R${init.round || 1}`;
    previewInitListEl.innerHTML = "";
    visibleInitEntries.slice(0, 6).forEach((entry) => {
      const item = document.createElement("div");
      item.className = `initiative-entry kind-${entry.kind}`;
      if (entry.id === init.active_entry_id) item.classList.add("is-active");
      item.innerHTML = `<span class="initiative-score">${entry.initiative}</span><span class="initiative-name">${entry.name}</span>`;
      previewInitListEl.appendChild(item);
    });
  }

  previewBgImageEl.classList.add("is-hidden");
  previewMapFrameEl.classList.add("is-hidden");
  previewRulerLayerEl.classList.add("is-hidden");
  previewSceneNoteEl.textContent = "";

  if (state.mode === "fear") {
    if (isDnd) {
      previewSceneNoteEl.textContent = showPreviewInit ? "" : sysCfg.idle_empty_note;
    } else {
      previewSceneNoteEl.textContent = fear.visible ? "" : sysCfg.idle_empty_note;
    }
    return;
  }

  if (state.mode === "narrative") {
    if (state.background) {
      const src = window.buildAssetUrl("backgrounds", state.background);
      if (previewBgImageEl.getAttribute("src") !== src) {
        previewBgImageEl.src = src;
      }
      previewBgImageEl.classList.remove("is-hidden");
    } else {
      previewBgImageEl.removeAttribute("src");
      previewSceneNoteEl.textContent = "Sfondo neutro scuro";
    }
    return;
  }

  previewMapFrameEl.classList.remove("is-hidden");
  if (state.combat_map) {
    const src = window.buildAssetUrl("maps", state.combat_map);
    previewMapFrameEl.classList.remove("map-frame-neutral");
    previewMapImageEl.classList.remove("is-hidden");
    if (previewMapImageEl.getAttribute("src") !== src) {
      previewMapImageEl.src = src;
    }
  } else {
    previewMapFrameEl.classList.add("map-frame-neutral");
    previewMapImageEl.classList.add("is-hidden");
    previewMapImageEl.removeAttribute("src");
  }

  fitFrameToContainer(previewStageEl, previewMapFrameEl, gmMapRatio);
  renderGridOnFrame(previewGridLayerEl, previewMapFrameEl, state);

  previewPropLayerEl.innerHTML = "";
  (state.props || [])
    .filter((prop) => prop.visible)
    .forEach((prop) => {
      previewPropLayerEl.appendChild(buildPropElement(prop, false));
    });

  previewTokenLayerEl.innerHTML = "";
  (state.tokens || [])
    .filter((token) => token.visible)
    .forEach((token) => {
      previewTokenLayerEl.appendChild(buildTokenElement(token, false));
    });

  previewMaskLayerEl.innerHTML = "";
  (state.masks || [])
    .filter((mask) => !mask.revealed)
    .forEach((mask) => {
      previewMaskLayerEl.appendChild(window.buildMaskElement(mask, false));
    });

  if (state.ruler && state.ruler.visible_to_players) {
    previewRulerLayerEl.classList.remove("is-hidden");
    drawRulerSvg(previewRulerSvgEl, previewMapFrameEl, state.ruler, true);
  }
}

function renderState(state, meta) {
  const prevCampaignId = currentState ? currentState.active_campaign_id : null;
  currentState = state;
  applySystemUi(state.game_system || "daggerheart");

  if (selectedTokenId && !(state.tokens || []).some((t) => t.id === selectedTokenId)) {
    selectedTokenId = null;
  }
  if (selectedPropId && !(state.props || []).some((p) => p.id === selectedPropId)) {
    selectedPropId = null;
  }

  if (meta && typeof meta.display_clients === "number") {
    displayCountEl.textContent = `Display: ${meta.display_clients}`;
    displayCountEl.classList.toggle("status-online", meta.display_clients > 0);
  }

  modeButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.mode === state.mode);
  });

  const fear = state.fear;
  gmFearValueEl.textContent = String(fear.count);
  if (document.activeElement !== fearDirectInputEl) {
    fearDirectInputEl.value = String(fear.count);
  }
  fearVisibleToggleEl.checked = fear.visible;
  fearPipsToggleEl.checked = fear.show_pips;

  sizeButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.size === fear.size);
  });

  if (document.activeElement !== mapScaleWidthInputEl) {
    mapScaleWidthInputEl.value = String(state.map_scale_width || 120);
  }
  const scaleLocked = Boolean(state.map_scale_locked);
  mapScaleWidthInputEl.disabled = scaleLocked;
  mapScaleWidthInputEl.title = scaleLocked
    ? `Scala preimpostata (${state.map_grid_cols}×${state.map_grid_rows} quad.) bloccata per allineamento esatto alla griglia 5 ft`
    : "Larghezza reale stimata della mappa";
  mapScaleLockBadgeEl.classList.toggle("is-hidden", !scaleLocked);
  if (scaleLocked && state.map_grid_cols && state.map_grid_rows) {
    mapScaleLockBadgeEl.textContent = `🔒 ${state.map_grid_cols}×${state.map_grid_rows}`;
  }
  mapScaleUnitSelectEl.value = state.map_scale_unit || "ft";
  showGridToggleEl.checked = Boolean(state.show_grid);
  snapGridToggleEl.checked = Boolean(state.snap_to_grid);

  // Aggiorna la checkbox globale (spuntata se tutti accesi, indeterminata se misti)
  const tokensList = state.tokens || [];
  if (tokensList.length === 0) {
    showTokenNamesToggleEl.indeterminate = false;
    showTokenNamesToggleEl.checked = state.show_token_names !== false;
  } else {
    const visibleNames = tokensList.filter((t) => t.show_name !== false).length;
    showTokenNamesToggleEl.indeterminate = visibleNames > 0 && visibleNames < tokensList.length;
    showTokenNamesToggleEl.checked = visibleNames === tokensList.length;
  }

  renderInitiativePanel(state);
  renderBackgroundsGrid();
  renderMapSelect();
  renderGmCombatBoard(state);
  renderTokenList(state.tokens || []);
  renderTokenEditor();
  renderPropList(state.props || []);
  renderPropEditor();
  renderMaskList(state.masks || []);
  renderPlayerPreview(state);

  if (state.active_campaign_id !== prevCampaignId) {
    refreshCampaigns();
  } else {
    renderCampaignsUi();
  }
}

/* --------------------------------------------------------------------------
   Navigazione schede e barra superiore
   -------------------------------------------------------------------------- */

function activateWorkspaceTab(target) {
  workspaceTabs.forEach((b) => b.classList.toggle("is-active", b.dataset.tab === target));
  document.getElementById("tab-combat").classList.toggle("is-hidden", target !== "combat");
  document.getElementById("tab-narrative").classList.toggle("is-hidden", target !== "narrative");
  document.getElementById("tab-campaigns").classList.toggle("is-hidden", target !== "campaigns");
  if (target === "combat") {
    fitFrameToContainer(gmMapStageEl, gmMapFrameEl, gmMapRatio);
    if (currentState) renderGmRuler(currentState.ruler || null);
  } else if (target === "campaigns") {
    refreshCampaigns();
  }
}

function activateCombatSubtab(target) {
  combatSubtabs.forEach((b) => b.classList.toggle("is-active", b.dataset.subtab === target));
  document.getElementById("subtab-tokens").classList.toggle("is-hidden", target !== "tokens");
  document.getElementById("subtab-props").classList.toggle("is-hidden", target !== "props");
  document.getElementById("subtab-masks").classList.toggle("is-hidden", target !== "masks");
}

workspaceTabs.forEach((tabBtn) => {
  tabBtn.addEventListener("click", () => activateWorkspaceTab(tabBtn.dataset.tab));
});

combatSubtabs.forEach((btn) => {
  btn.addEventListener("click", () => activateCombatSubtab(btn.dataset.subtab));
});

document.getElementById("open-campaigns-tab-btn").addEventListener("click", () => {
  activateWorkspaceTab("campaigns");
});

quickCampaignSelectEl.addEventListener("change", () => {
  if (quickCampaignSelectEl.value) {
    selectCampaignById(quickCampaignSelectEl.value);
  }
});

activeSystemSelectEl.addEventListener("change", async () => {
  const res = await sendApi("/api/system", "PUT", { game_system: activeSystemSelectEl.value });
  if (res.ok) {
    const data = await res.json();
    if (data.campaigns) {
      currentCampaigns = data.campaigns;
      renderCampaignsUi();
    }
  }
});

openLauncherBtnEl.addEventListener("click", () => {
  refreshCampaigns().then(() => openCampaignLauncher());
});
launcherCloseBtnEl.addEventListener("click", () => closeCampaignLauncher());
launcherCreateFormEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = launcherCampaignNameEl.value.trim();
  if (!name) return;
  const res = await sendApi("/api/campaigns", "POST", {
    name,
    game_system: launcherSelectedSystem,
    copy_current: false,
  });
  if (res.ok) {
    const data = await res.json();
    launcherCampaignNameEl.value = "";
    if (data.campaigns) {
      currentCampaigns = data.campaigns;
      renderCampaignsUi();
    }
    if (data.assets) {
      currentAssets = data.assets;
      lastAssetsSignature = JSON.stringify(data.assets);
      renderAllAssetPickers();
    }
    closeCampaignLauncher();
  }
});

// Eventi Tracker Iniziativa (D&D 5e)
initNextBtnEl.addEventListener("click", () => sendApi("/api/initiative/next", "POST"));
initPrevBtnEl.addEventListener("click", () => sendApi("/api/initiative/prev", "POST"));
initImportBtnEl.addEventListener("click", () =>
  sendApi("/api/initiative/import-tokens", "POST", { roll_enemies: true }),
);
initSortBtnEl.addEventListener("click", () => sendApi("/api/initiative/sort", "POST"));
initClearBtnEl.addEventListener("click", () => {
  if (window.confirm("Azzerare il tracker iniziativa e riportare al Round 1?")) {
    sendApi("/api/initiative/entries", "DELETE");
  }
});
initAddFormEl.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = initNameInputEl.value.trim();
  const initiative = Number.parseInt(initScoreInputEl.value, 10);
  if (!name) return;
  sendApi("/api/initiative/entries", "POST", {
    name,
    kind: initKindSelectEl.value,
    initiative: Number.isNaN(initiative) ? 10 : Math.max(-20, Math.min(99, initiative)),
    visible: true,
  });
  initNameInputEl.value = "";
  initNameInputEl.focus();
});
initVisibleToggleEl.addEventListener("change", () => {
  sendApi("/api/initiative", "PATCH", { visible: initVisibleToggleEl.checked });
});
initCombatVisibleToggleEl.addEventListener("change", () => {
  sendApi("/api/initiative", "PATCH", { show_in_combat: initCombatVisibleToggleEl.checked });
});
showInitCombatToggleEl.addEventListener("change", () => {
  sendApi("/api/initiative", "PATCH", { show_in_combat: showInitCombatToggleEl.checked });
});
initSizeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    sendApi("/api/initiative", "PATCH", { size: btn.dataset.size });
  });
});

showGridToggleEl.addEventListener("change", () => {
  sendApi("/api/map/options", "PATCH", { show_grid: showGridToggleEl.checked });
});
snapGridToggleEl.addEventListener("change", () => {
  sendApi("/api/map/options", "PATCH", { snap_to_grid: snapGridToggleEl.checked });
});

document.getElementById("open-display-btn").addEventListener("click", () => {
  if (playerDisplayWindow && !playerDisplayWindow.closed) {
    playerDisplayWindow.focus();
    return;
  }
  playerDisplayWindow = window.open(
    "/display",
    "daggerheart_player_display",
    "popup=yes,width=1280,height=720,menubar=no,toolbar=no,location=no,status=no",
  );
  if (!playerDisplayWindow) {
    window.open("/display", "_blank", "noopener");
  }
});

function enterShutdownState() {
  isShuttingDown = true;
  if (assetsPollTimerId !== null) {
    window.clearInterval(assetsPollTimerId);
    assetsPollTimerId = null;
  }
  if (playerDisplayWindow && !playerDisplayWindow.closed) {
    playerDisplayWindow.close();
  }
  wsStatusEl.textContent = "Spento";
  wsStatusEl.classList.remove("status-online");
  wsStatusEl.classList.add("status-offline");
  shutdownOverlayEl.classList.remove("is-hidden");
  window.close();
}

document.getElementById("shutdown-app-btn").addEventListener("click", async () => {
  const confirmed = window.confirm(
    "Terminare la sessione e spegnere l'applicazione?\nLo stato corrente è già salvato.",
  );
  if (!confirmed) return;

  isShuttingDown = true;
  if (playerDisplayWindow && !playerDisplayWindow.closed) {
    playerDisplayWindow.close();
  }
  try {
    await sendApi("/api/shutdown", "POST");
  } catch (err) {
    // Il server chiude subito dopo la risposta
  }
  enterShutdownState();
});

document.getElementById("refresh-assets-btn").addEventListener("click", () => refreshAssets(true));
document.querySelectorAll(".refresh-token-assets-btn").forEach((btn) => {
  btn.addEventListener("click", () => refreshAssets(true));
});

// Filtri sottocartelle asset
mapSectionFilterEl.addEventListener("change", () => {
  sectionFilters.maps = mapSectionFilterEl.value;
  renderMapSelect();
  updateUploadTargetBadges();
});

[tokenSectionFilterCreateEl, tokenSectionFilterEditEl].forEach((sel) => {
  sel.addEventListener("change", () => {
    sectionFilters.tokens = sel.value;
    tokenSectionFilterCreateEl.value = sel.value;
    tokenSectionFilterEditEl.value = sel.value;
    renderTokenImagePickers();
    updateUploadTargetBadges();
  });
});

[propSectionFilterCreateEl, propSectionFilterEditEl].forEach((sel) => {
  sel.addEventListener("change", () => {
    sectionFilters.props = sel.value;
    propSectionFilterCreateEl.value = sel.value;
    propSectionFilterEditEl.value = sel.value;
    renderPropImagePickers();
    updateUploadTargetBadges();
  });
});

document.getElementById("show-narrative-btn").addEventListener("click", () => {
  sendApi("/api/mode", "PUT", { mode: "narrative" });
});
document.getElementById("show-combat-btn").addEventListener("click", () => {
  sendApi("/api/mode", "PUT", { mode: "combat" });
});
modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => sendApi("/api/mode", "PUT", { mode: btn.dataset.mode }));
});

// Paura
document.getElementById("fear-minus-btn").addEventListener("click", () => sendApi("/api/fear/delta", "POST", { delta: -1 }));
document.getElementById("fear-plus-btn").addEventListener("click", () => sendApi("/api/fear/delta", "POST", { delta: 1 }));
document.getElementById("fear-reset-btn").addEventListener("click", () => sendApi("/api/fear", "PATCH", { count: 0 }));
document.getElementById("fear-set-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const parsed = Number.parseInt(fearDirectInputEl.value, 10);
  if (!Number.isNaN(parsed)) {
    sendApi("/api/fear", "PATCH", { count: Math.max(0, Math.min(99, parsed)) });
  }
});
fearVisibleToggleEl.addEventListener("change", () => sendApi("/api/fear", "PATCH", { visible: fearVisibleToggleEl.checked }));
fearPipsToggleEl.addEventListener("change", () => sendApi("/api/fear", "PATCH", { show_pips: fearPipsToggleEl.checked }));
sizeButtons.forEach((btn) => {
  btn.addEventListener("click", () => sendApi("/api/fear", "PATCH", { size: btn.dataset.size }));
});

/* --------------------------------------------------------------------------
   Strumenti Mappa: Righello, Disegno Aree Mascherate e Blocco Oggetti
   -------------------------------------------------------------------------- */

function syncSelectedMaskStyle(nextStyle) {
  selectedMaskStyle = nextStyle || "black";
  if (maskStyleSelectEl) maskStyleSelectEl.value = selectedMaskStyle;
  if (maskToolbarStyleSelectEl) maskToolbarStyleSelectEl.value = selectedMaskStyle;
}

function clearMaskPolyDraft() {
  maskPolyPoints = [];
  maskPolyHover = null;
  gmMaskPolyDraftEl.innerHTML = "";
  gmMaskPolyDraftEl.classList.add("is-hidden");
  updateMaskPolyControls();
}

function updateMaskPolyControls() {
  const showDraftActions = maskPolyToolActive && maskPolyPoints.length > 0;
  maskPolyFinishBtnEl.classList.toggle("is-hidden", !showDraftActions);
  maskPolyUndoBtnEl.classList.toggle("is-hidden", !showDraftActions);
  maskPolyFinishBtnEl.disabled = maskPolyPoints.length < 3;
}

function isNearFirstPolyPoint(nx, ny, rect) {
  if (maskPolyPoints.length < 3) return false;
  const [fx, fy] = maskPolyPoints[0];
  const distPx = Math.hypot((nx - fx) * rect.width, (ny - fy) * rect.height);
  return distPx <= 14;
}

function renderMaskPolyDraft() {
  const width = gmMapFrameEl.clientWidth;
  const height = gmMapFrameEl.clientHeight;
  if (!maskPolyToolActive || maskPolyPoints.length === 0 || width <= 0 || height <= 0) {
    gmMaskPolyDraftEl.innerHTML = "";
    gmMaskPolyDraftEl.classList.add("is-hidden");
    updateMaskPolyControls();
    return;
  }

  gmMaskPolyDraftEl.classList.remove("is-hidden");
  gmMaskPolyDraftEl.setAttribute("viewBox", `0 0 ${width} ${height}`);
  gmMaskPolyDraftEl.innerHTML = "";

  const pxPts = maskPolyPoints.map(([px, py]) => [px * width, py * height]);
  const previewPts = maskPolyHover
    ? [...pxPts, [maskPolyHover[0] * width, maskPolyHover[1] * height]]
    : pxPts;

  // Riempimento semitrasparente del poligono in corso
  if (previewPts.length >= 3) {
    const polyFill = document.createElementNS(SVG_NS, "polygon");
    polyFill.setAttribute("points", previewPts.map(([x, y]) => `${x},${y}`).join(" "));
    polyFill.setAttribute("fill", "rgba(76, 139, 245, 0.24)");
    polyFill.setAttribute("stroke", "none");
    gmMaskPolyDraftEl.appendChild(polyFill);
  }

  // Lati già confermati (linee dritte spigolose)
  if (pxPts.length >= 2) {
    const polyline = document.createElementNS(SVG_NS, "polyline");
    polyline.setAttribute("points", pxPts.map(([x, y]) => `${x},${y}`).join(" "));
    polyline.setAttribute("fill", "none");
    polyline.setAttribute("stroke", "#4c8bf5");
    polyline.setAttribute("stroke-width", "2.5");
    polyline.setAttribute("stroke-linejoin", "miter");
    gmMaskPolyDraftEl.appendChild(polyline);
  }

  // Linea tratteggiata live dall'ultimo vertice al cursore
  if (maskPolyHover) {
    const last = pxPts[pxPts.length - 1];
    const hx = maskPolyHover[0] * width;
    const hy = maskPolyHover[1] * height;
    const rubber = document.createElementNS(SVG_NS, "line");
    rubber.setAttribute("x1", String(last[0]));
    rubber.setAttribute("y1", String(last[1]));
    rubber.setAttribute("x2", String(hx));
    rubber.setAttribute("y2", String(hy));
    rubber.setAttribute("stroke", "#93c5fd");
    rubber.setAttribute("stroke-width", "2");
    rubber.setAttribute("stroke-dasharray", "6 4");
    gmMaskPolyDraftEl.appendChild(rubber);
  }

  // Vertici piazzati (il primo vertice si evidenzia in verde quando puoi chiudere il poligono)
  const snapClose =
    maskPolyHover && isNearFirstPolyPoint(maskPolyHover[0], maskPolyHover[1], { width, height });

  pxPts.forEach(([x, y], index) => {
    const dot = document.createElementNS(SVG_NS, "circle");
    dot.setAttribute("cx", String(x));
    dot.setAttribute("cy", String(y));
    const isFirst = index === 0;
    dot.setAttribute("r", isFirst && snapClose ? "8" : isFirst ? "6" : "4.5");
    dot.setAttribute("fill", isFirst && maskPolyPoints.length >= 3 ? "#22c55e" : "#4c8bf5");
    dot.setAttribute("stroke", "#090b10");
    dot.setAttribute("stroke-width", "2");
    gmMaskPolyDraftEl.appendChild(dot);
  });

  updateMaskPolyControls();
}

function commitMaskPolygon() {
  if (maskPolyPoints.length < 3) return;
  const xs = maskPolyPoints.map((p) => p[0]);
  const ys = maskPolyPoints.map((p) => p[1]);
  const w = Math.max(...xs) - Math.min(...xs);
  const h = Math.max(...ys) - Math.min(...ys);
  const pointsPayload = maskPolyPoints.map(([px, py]) => [
    Number(px.toFixed(4)),
    Number(py.toFixed(4)),
  ]);
  clearMaskPolyDraft();

  if (w >= 0.01 && h >= 0.01) {
    const nextNum = ((currentState && currentState.masks) || []).length + 1;
    const name = maskNextNameInputEl.value.trim() || `Area ${nextNum}`;
    maskNextNameInputEl.value = "";
    sendApi("/api/masks", "POST", {
      name,
      style: selectedMaskStyle,
      points: pointsPayload,
      revealed: false,
    });
  }
}

function updateMapToolModes(nextRuler, nextMask, nextMaskPoly = false) {
  rulerToolActive = nextRuler;
  maskToolActive = nextMask;
  maskPolyToolActive = nextMaskPoly;

  if (!maskPolyToolActive) {
    clearMaskPolyDraft();
  }
  if (!maskToolActive) {
    maskingDraft = null;
    gmMaskDraftEl.classList.add("is-hidden");
  }

  const anyMaskTool = maskToolActive || maskPolyToolActive;
  rulerModeBtnEl.classList.toggle("is-active", rulerToolActive);
  maskModeBtnEl.classList.toggle("is-active", maskToolActive);
  maskPolyModeBtnEl.classList.toggle("is-active", maskPolyToolActive);
  maskToolbarStyleSelectEl.classList.toggle("is-hidden", !anyMaskTool);
  gmMapStageEl.classList.toggle("is-measuring", rulerToolActive);
  gmMapStageEl.classList.toggle("is-masking", anyMaskTool);

  if (rulerToolActive) {
    mapHintTextEl.textContent = "Strumento Misura attivo: trascina da un punto all'altro della mappa (ESC per pulire).";
  } else if (maskToolActive) {
    mapHintTextEl.textContent = `Maschera Rettangolo (${window.getMaskStyleLabel(selectedMaskStyle)}): premi e trascina sulla mappa per coprire un'area (ESC per uscire).`;
  } else if (maskPolyToolActive) {
    mapHintTextEl.textContent = `Maschera Poligono (${window.getMaskStyleLabel(selectedMaskStyle)}): clicca per piazzare ogni spigolo, clicca sul punto verde iniziale (o doppio clic / Invio) per chiudere, tasto destro o Backspace per annullare l'ultimo punto.`;
  } else {
    mapHintTextEl.textContent = "Trascina token e oggetti sulla mappa, usa il righello per le distanze o disegna aree mascherate (rettangolari o poligonali).";
  }
  updateMaskPolyControls();
}

rulerModeBtnEl.addEventListener("click", () => updateMapToolModes(!rulerToolActive, false, false));
maskModeBtnEl.addEventListener("click", () => {
  const next = !maskToolActive;
  updateMapToolModes(false, next, false);
  if (next) activateCombatSubtab("masks");
});
maskPolyModeBtnEl.addEventListener("click", () => {
  const next = !maskPolyToolActive;
  updateMapToolModes(false, false, next);
  if (next) activateCombatSubtab("masks");
});
maskStyleSelectEl.addEventListener("change", () => {
  syncSelectedMaskStyle(maskStyleSelectEl.value);
  if (maskToolActive || maskPolyToolActive) {
    updateMapToolModes(rulerToolActive, maskToolActive, maskPolyToolActive);
  }
});
maskToolbarStyleSelectEl.addEventListener("change", () => {
  syncSelectedMaskStyle(maskToolbarStyleSelectEl.value);
  if (maskToolActive || maskPolyToolActive) {
    updateMapToolModes(rulerToolActive, maskToolActive, maskPolyToolActive);
  }
});
maskPolyFinishBtnEl.addEventListener("click", () => commitMaskPolygon());
maskPolyUndoBtnEl.addEventListener("click", () => {
  if (maskPolyPoints.length > 0) {
    maskPolyPoints.pop();
    renderMaskPolyDraft();
  }
});

lockPropsToggleEl.addEventListener("change", () => {
  gmMapStageEl.classList.toggle("props-locked", lockPropsToggleEl.checked);
});

showTokenNamesToggleEl.addEventListener("change", () => {
  sendApi("/api/map/options", "PATCH", { show_token_names: showTokenNamesToggleEl.checked });
});

rulerClearBtnEl.addEventListener("click", () => {
  measuringState = null;
  renderGmRuler(null);
  streamRulerMove(null);
});

rulerPublicToggleEl.addEventListener("change", () => {
  if (currentState && currentState.ruler) {
    streamRulerMove({ ...currentState.ruler, visible_to_players: rulerPublicToggleEl.checked });
  }
});

mapScaleWidthInputEl.addEventListener("change", () => {
  const val = Number.parseFloat(mapScaleWidthInputEl.value);
  if (!Number.isNaN(val) && val > 0) {
    sendApi("/api/map/scale", "PATCH", { map_scale_width: Math.min(5000, Math.max(5, val)) });
  }
});
mapScaleUnitSelectEl.addEventListener("change", () => {
  sendApi("/api/map/scale", "PATCH", { map_scale_unit: mapScaleUnitSelectEl.value });
});
mapSelectEl.addEventListener("change", () => {
  sendApi("/api/map", "PUT", { combat_map: mapSelectEl.value || null });
});

// Interazione pointer su cornice mappa: righello, rettangolo maschera o poligono spigoloso
gmMapFrameEl.addEventListener("pointerdown", (event) => {
  if (!rulerToolActive && !maskToolActive && !maskPolyToolActive) return;
  if (event.button !== 0) return;
  event.preventDefault();

  const rect = gmMapFrameEl.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  const rawX1 = clamp01((event.clientX - rect.left) / rect.width);
  const rawY1 = clamp01((event.clientY - rect.top) / rect.height);

  if (maskPolyToolActive) {
    const [x1, y1] = snapIntersectionCoords(rawX1, rawY1, event);
    // Clic vicino al primo vertice -> chiude subito il poligono
    if (isNearFirstPolyPoint(x1, y1, rect)) {
      commitMaskPolygon();
      return;
    }
    // Evita di duplicare lo stesso punto durante un doppio clic
    if (maskPolyPoints.length > 0) {
      const [lx, ly] = maskPolyPoints[maskPolyPoints.length - 1];
      if (Math.hypot((x1 - lx) * rect.width, (y1 - ly) * rect.height) < 6) {
        return;
      }
    }
    if (maskPolyPoints.length < 40) {
      maskPolyPoints.push([Number(x1.toFixed(4)), Number(y1.toFixed(4))]);
      maskPolyHover = [x1, y1];
      renderMaskPolyDraft();
    }
    return;
  }

  gmMapFrameEl.setPointerCapture(event.pointerId);

  if (rulerToolActive) {
    const [x1, y1] = snapCellCenterCoords(rawX1, rawY1, event);
    measuringState = { x1, y1, x2: x1, y2: y1, lastSentAt: 0 };
    renderGmRuler({ x1, y1, x2: x1, y2: y1, visible_to_players: rulerPublicToggleEl.checked });
  } else if (maskToolActive) {
    const [x1, y1] = snapIntersectionCoords(rawX1, rawY1, event);
    maskingDraft = { x1, y1, x2: x1, y2: y1 };
    gmMaskDraftEl.classList.remove("is-hidden");
    updateMaskDraftRect();
  }
});

gmMapFrameEl.addEventListener("dblclick", (event) => {
  if (!maskPolyToolActive || maskPolyPoints.length < 3) return;
  event.preventDefault();
  commitMaskPolygon();
});

gmMapFrameEl.addEventListener("contextmenu", (event) => {
  if (!maskPolyToolActive || maskPolyPoints.length === 0) return;
  event.preventDefault();
  maskPolyPoints.pop();
  renderMaskPolyDraft();
});

function updateMaskDraftRect() {
  if (!maskingDraft) return;
  const x = Math.min(maskingDraft.x1, maskingDraft.x2);
  const y = Math.min(maskingDraft.y1, maskingDraft.y2);
  const w = Math.abs(maskingDraft.x2 - maskingDraft.x1);
  const h = Math.abs(maskingDraft.y2 - maskingDraft.y1);
  gmMaskDraftEl.style.left = `${x * 100}%`;
  gmMaskDraftEl.style.top = `${y * 100}%`;
  gmMaskDraftEl.style.width = `${w * 100}%`;
  gmMaskDraftEl.style.height = `${h * 100}%`;
}

gmMapFrameEl.addEventListener("pointermove", (event) => {
  if (!measuringState && !maskingDraft && !(maskPolyToolActive && maskPolyPoints.length > 0)) return;
  const rect = gmMapFrameEl.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  const rawNx = clamp01((event.clientX - rect.left) / rect.width);
  const rawNy = clamp01((event.clientY - rect.top) / rect.height);

  if (measuringState) {
    const [nx, ny] = snapCellCenterCoords(rawNx, rawNy, event);
    measuringState.x2 = nx;
    measuringState.y2 = ny;
    const rulerObj = {
      x1: Number(measuringState.x1.toFixed(4)),
      y1: Number(measuringState.y1.toFixed(4)),
      x2: Number(measuringState.x2.toFixed(4)),
      y2: Number(measuringState.y2.toFixed(4)),
      visible_to_players: rulerPublicToggleEl.checked,
    };
    renderGmRuler(rulerObj);

    const now = performance.now();
    if (now - measuringState.lastSentAt > 33) {
      measuringState.lastSentAt = now;
      streamRulerMove(rulerObj);
    }
  } else if (maskingDraft) {
    const [nx, ny] = snapIntersectionCoords(rawNx, rawNy, event);
    maskingDraft.x2 = nx;
    maskingDraft.y2 = ny;
    updateMaskDraftRect();
  } else if (maskPolyToolActive && maskPolyPoints.length > 0) {
    const [nx, ny] = snapIntersectionCoords(rawNx, rawNy, event);
    maskPolyHover = [nx, ny];
    renderMaskPolyDraft();
  }
});

function finishMapPointerTool() {
  if (measuringState) {
    const finalRuler = {
      x1: Number(measuringState.x1.toFixed(4)),
      y1: Number(measuringState.y1.toFixed(4)),
      x2: Number(measuringState.x2.toFixed(4)),
      y2: Number(measuringState.y2.toFixed(4)),
      visible_to_players: rulerPublicToggleEl.checked,
    };
    measuringState = null;

    if (Math.hypot(finalRuler.x2 - finalRuler.x1, finalRuler.y2 - finalRuler.y1) > 0.004) {
      renderGmRuler(finalRuler);
      streamRulerMove(finalRuler);
    } else {
      renderGmRuler(null);
      streamRulerMove(null);
    }
  }

  if (maskingDraft) {
    const x = Math.min(maskingDraft.x1, maskingDraft.x2);
    const y = Math.min(maskingDraft.y1, maskingDraft.y2);
    const w = Math.abs(maskingDraft.x2 - maskingDraft.x1);
    const h = Math.abs(maskingDraft.y2 - maskingDraft.y1);
    maskingDraft = null;
    gmMaskDraftEl.classList.add("is-hidden");

    if (w >= 0.02 && h >= 0.02) {
      const nextNum = ((currentState && currentState.masks) || []).length + 1;
      const name = maskNextNameInputEl.value.trim() || `Area ${nextNum}`;
      maskNextNameInputEl.value = "";
      sendApi("/api/masks", "POST", {
        name,
        x: Number(x.toFixed(4)),
        y: Number(y.toFixed(4)),
        w: Number(w.toFixed(4)),
        h: Number(h.toFixed(4)),
        style: selectedMaskStyle,
        revealed: false,
      });
    }
  }
}

gmMapFrameEl.addEventListener("pointerup", finishMapPointerTool);
gmMapFrameEl.addEventListener("pointercancel", finishMapPointerTool);

window.addEventListener("keydown", (event) => {
  const isTyping =
    document.activeElement &&
    ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);

  if (event.key === "Enter" && !isTyping && maskPolyToolActive && maskPolyPoints.length >= 3) {
    event.preventDefault();
    commitMaskPolygon();
    return;
  }
  if (event.key === "Backspace" && !isTyping && maskPolyToolActive && maskPolyPoints.length > 0) {
    event.preventDefault();
    maskPolyPoints.pop();
    renderMaskPolyDraft();
    return;
  }
  if (event.key !== "Escape") return;
  if (maskPolyToolActive && maskPolyPoints.length > 0) {
    clearMaskPolyDraft();
  } else if (currentState && currentState.ruler) {
    streamRulerMove(null);
  } else if (rulerToolActive || maskToolActive || maskPolyToolActive) {
    updateMapToolModes(false, false, false);
  }
});

// Clic sulla mappa per spostare rapidamente il token selezionato
gmMapFrameEl.addEventListener("click", (event) => {
  if (rulerToolActive || maskToolActive || maskPolyToolActive || !selectedTokenId || draggingToken || draggingProp) return;
  if (event.target.closest(".map-token") || event.target.closest(".map-prop")) return;

  const rect = gmMapFrameEl.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  const rawX = clamp01((event.clientX - rect.left) / rect.width);
  const rawY = clamp01((event.clientY - rect.top) / rect.height);
  const selectedTok = getSelectedToken();
  const [normX, normY] = snapTokenCoords(rawX, rawY, selectedTok ? selectedTok.diameter_ft : 5, event);
  streamTokenMove(selectedTokenId, normX, normY, true);
});

/* --------------------------------------------------------------------------
   Eventi Token (modifica e creazione)
   -------------------------------------------------------------------------- */

editorDeselectBtnEl.addEventListener("click", () => {
  selectedTokenId = null;
  highlightSelections();
  renderTokenEditor();
});

editTokenNameEl.addEventListener("change", () => {
  const token = getSelectedToken();
  const nextName = editTokenNameEl.value.trim();
  if (token && nextName) sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { name: nextName });
});
editTokenKindEl.addEventListener("change", () => {
  const token = getSelectedToken();
  if (token) sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { kind: editTokenKindEl.value });
});
editTokenColorEl.addEventListener("change", () => {
  const token = getSelectedToken();
  if (token) sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { color: editTokenColorEl.value });
});
editTokenShowNameEl.addEventListener("change", () => {
  const token = getSelectedToken();
  if (token) sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { show_name: editTokenShowNameEl.checked });
});
editTokenSizeRangeEl.addEventListener("input", () => {
  const diameterFt = Number.parseFloat(editTokenSizeRangeEl.value);
  editTokenSizeValueEl.textContent = formatTokenDiameter(diameterFt, currentState);
  const tokenEl = gmTokenLayerEl.querySelector(`.map-token[data-token-id="${selectedTokenId}"]`);
  if (tokenEl) tokenEl.style.width = `${getTokenWidthPercent(diameterFt, currentState)}%`;
});
editTokenSizeRangeEl.addEventListener("change", () => {
  const token = getSelectedToken();
  const diameterFt = Number.parseFloat(editTokenSizeRangeEl.value);
  if (token && !Number.isNaN(diameterFt)) {
    sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { diameter_ft: diameterFt });
  }
});

// Eventi PF / CA (D&D 5e) nell'editor token
editTokenHpCurEl.addEventListener("change", () => {
  const token = getSelectedToken();
  if (!token) return;
  if (editTokenHpCurEl.value === "") {
    sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { clear_hp: true });
    return;
  }
  const val = Number.parseInt(editTokenHpCurEl.value, 10);
  if (!Number.isNaN(val)) {
    sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { hp_current: Math.max(0, val) });
  }
});
editTokenHpMaxEl.addEventListener("change", () => {
  const token = getSelectedToken();
  if (!token) return;
  if (editTokenHpMaxEl.value === "") {
    sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { clear_hp: true });
    return;
  }
  const val = Number.parseInt(editTokenHpMaxEl.value, 10);
  if (!Number.isNaN(val) && val >= 1) {
    sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { hp_max: val });
  }
});
editTokenHpTempEl.addEventListener("change", () => {
  const token = getSelectedToken();
  const val = Number.parseInt(editTokenHpTempEl.value, 10);
  if (token && !Number.isNaN(val)) {
    sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { hp_temp: Math.max(0, val) });
  }
});
editTokenAcEl.addEventListener("change", () => {
  const token = getSelectedToken();
  if (!token) return;
  if (editTokenAcEl.value === "") {
    sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { clear_ac: true });
    return;
  }
  const val = Number.parseInt(editTokenAcEl.value, 10);
  if (!Number.isNaN(val) && val >= 1) {
    sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { ac: val });
  }
});
editTokenHpDisplayEl.addEventListener("change", () => {
  const token = getSelectedToken();
  if (token) {
    sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", {
      hp_display: editTokenHpDisplayEl.value,
    });
  }
});
document.querySelectorAll(".hp-delta-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const token = getSelectedToken();
    const delta = Number.parseInt(btn.dataset.delta, 10);
    if (token && !Number.isNaN(delta)) {
      sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { hp_delta: delta });
    }
  });
});

// Inserimento/aggiornamento rapido del token selezionato nell'iniziativa
editTokenInitAddBtnEl.addEventListener("click", () => {
  const token = getSelectedToken();
  if (!token) return;
  const val = Number.parseInt(editTokenInitInputEl.value, 10);
  const payload = Number.isNaN(val) ? { roll: token.kind === "enemy" } : { initiative: Math.max(-20, Math.min(99, val)) };
  sendApi(`/api/initiative/from-token/${encodeURIComponent(token.id)}`, "POST", payload);
});
editTokenInitRollBtnEl.addEventListener("click", () => {
  const token = getSelectedToken();
  if (!token) return;
  sendApi(`/api/initiative/from-token/${encodeURIComponent(token.id)}`, "POST", { roll: true });
});
editTokenInitRemoveBtnEl.addEventListener("click", () => {
  const token = getSelectedToken();
  if (!token || !currentState || !currentState.initiative) return;
  const linked = (currentState.initiative.entries || []).find((e) => e.token_id === token.id);
  if (linked) {
    sendApi(`/api/initiative/entries/${encodeURIComponent(linked.id)}`, "DELETE");
  }
});

editCustomStatusFormEl.addEventListener("submit", (event) => {
  event.preventDefault();
  const token = getSelectedToken();
  const text = editCustomStatusInputEl.value.trim();
  if (!token || !text) return;
  sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", {
    statuses: [...(token.statuses || []), text],
  });
  editCustomStatusInputEl.value = "";
});
document.getElementById("edit-clear-statuses-btn").addEventListener("click", () => {
  const token = getSelectedToken();
  if (token && token.statuses && token.statuses.length > 0) {
    sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { statuses: [] });
  }
});

tokenKindSelectEl.addEventListener("change", () => {
  tokenColorInputEl.value = DEFAULT_KIND_COLORS[tokenKindSelectEl.value] || "#38bdf8";
});
tokenCreateFormEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = tokenNameInputEl.value.trim();
  if (!name) return;

  const offsetX = (Math.random() - 0.5) * 0.14;
  const offsetY = (Math.random() - 0.5) * 0.14;
  const diameterFt = Number.parseFloat(tokenSizeSelectEl.value) || 5.0;
  const [spawnX, spawnY] = snapTokenCoords(clamp01(0.5 + offsetX), clamp01(0.5 + offsetY), diameterFt);
  const hpMaxParsed = Number.parseInt(tokenHpMaxInputEl.value, 10);
  const acParsed = Number.parseInt(tokenAcInputEl.value, 10);
  const payload = {
    name,
    kind: tokenKindSelectEl.value,
    color: tokenColorInputEl.value,
    icon: selectedCreateImage ? null : selectedCreateIcon,
    image: selectedCreateImage || null,
    diameter_ft: diameterFt,
    x: Number(spawnX.toFixed(4)),
    y: Number(spawnY.toFixed(4)),
    visible: !tokenHiddenCheckboxEl.checked,
  };
  if (!Number.isNaN(hpMaxParsed) && hpMaxParsed >= 1) {
    payload.hp_max = hpMaxParsed;
    payload.hp_current = hpMaxParsed;
  }
  if (!Number.isNaN(acParsed) && acParsed >= 1) {
    payload.ac = acParsed;
  }
  const response = await sendApi("/api/tokens", "POST", payload);
  if (response.ok) {
    const data = await response.json();
    selectedTokenId = data.token ? data.token.id : null;
    tokenNameInputEl.value = "";
    tokenHpMaxInputEl.value = "";
    tokenAcInputEl.value = "";
    tokenNameInputEl.focus();
  }
});
document.getElementById("clear-tokens-btn").addEventListener("click", () => {
  if (!currentState || !currentState.tokens || currentState.tokens.length === 0) return;
  if (window.confirm("Rimuovere tutti i token dalla mappa?")) {
    selectedTokenId = null;
    sendApi("/api/tokens", "DELETE");
  }
});

/* --------------------------------------------------------------------------
   Eventi Ostacoli / Oggetti interagibili (MapProp)
   -------------------------------------------------------------------------- */

propEditorDeselectBtnEl.addEventListener("click", () => {
  selectedPropId = null;
  highlightSelections();
  renderPropEditor();
});

editPropNameEl.addEventListener("change", () => {
  const prop = getSelectedProp();
  const nextName = editPropNameEl.value.trim();
  if (prop && nextName) sendApi(`/api/props/${encodeURIComponent(prop.id)}`, "PATCH", { name: nextName });
});
editPropShapeEl.addEventListener("change", () => {
  const prop = getSelectedProp();
  if (prop) sendApi(`/api/props/${encodeURIComponent(prop.id)}`, "PATCH", { shape: editPropShapeEl.value });
});
editPropColorEl.addEventListener("change", () => {
  const prop = getSelectedProp();
  if (prop) sendApi(`/api/props/${encodeURIComponent(prop.id)}`, "PATCH", { color: editPropColorEl.value });
});
editPropShowNameEl.addEventListener("change", () => {
  const prop = getSelectedProp();
  if (prop) sendApi(`/api/props/${encodeURIComponent(prop.id)}`, "PATCH", { show_name: editPropShowNameEl.checked });
});
editPropWidthEl.addEventListener("input", () => {
  editPropWValEl.textContent = editPropWidthEl.value;
});
editPropWidthEl.addEventListener("change", () => {
  const prop = getSelectedProp();
  if (prop) sendApi(`/api/props/${encodeURIComponent(prop.id)}`, "PATCH", { width_ft: Number.parseFloat(editPropWidthEl.value) });
});
editPropHeightEl.addEventListener("input", () => {
  editPropHValEl.textContent = editPropHeightEl.value;
});
editPropHeightEl.addEventListener("change", () => {
  const prop = getSelectedProp();
  if (prop) sendApi(`/api/props/${encodeURIComponent(prop.id)}`, "PATCH", { height_ft: Number.parseFloat(editPropHeightEl.value) });
});
editPropRotationEl.addEventListener("input", () => {
  editPropRotValEl.textContent = `${editPropRotationEl.value}°`;
});
editPropRotationEl.addEventListener("change", () => {
  const prop = getSelectedProp();
  if (prop) sendApi(`/api/props/${encodeURIComponent(prop.id)}`, "PATCH", { rotation: Number.parseFloat(editPropRotationEl.value) });
});
editPropToggleActiveBtnEl.addEventListener("click", () => {
  const prop = getSelectedProp();
  if (prop) sendApi(`/api/props/${encodeURIComponent(prop.id)}`, "PATCH", { active: !prop.active });
});
editPropStateLabelEl.addEventListener("change", () => {
  const prop = getSelectedProp();
  if (prop) sendApi(`/api/props/${encodeURIComponent(prop.id)}`, "PATCH", { state_label: editPropStateLabelEl.value.trim() });
});

propKindSelectEl.addEventListener("change", () => {
  const preset = window.getPropPreset(propKindSelectEl.value);
  propWidthInputEl.value = String(preset.width_ft);
  propHeightInputEl.value = String(preset.height_ft);
  propColorInputEl.value = preset.color;
});

propCreateFormEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  const preset = window.getPropPreset(propKindSelectEl.value);
  const name = propNameInputEl.value.trim() || preset.label;
  const offsetX = (Math.random() - 0.5) * 0.14;
  const offsetY = (Math.random() - 0.5) * 0.14;

  const widthFt = Number.parseFloat(propWidthInputEl.value) || preset.width_ft;
  const heightFt = Number.parseFloat(propHeightInputEl.value) || preset.height_ft;
  const [spawnX, spawnY] = snapPropCoords(
    clamp01(0.5 + offsetX),
    clamp01(0.5 + offsetY),
    { width_ft: widthFt, height_ft: heightFt, rotation: 0 },
  );

  const response = await sendApi("/api/props", "POST", {
    name,
    category: preset.category,
    kind: preset.id,
    shape: preset.shape,
    color: propColorInputEl.value || preset.color,
    image: selectedCreatePropImage || null,
    width_ft: widthFt,
    height_ft: heightFt,
    x: Number(spawnX.toFixed(4)),
    y: Number(spawnY.toFixed(4)),
    visible: !propHiddenCheckboxEl.checked,
    show_name: propShowNameCheckboxEl.checked,
  });
  if (response.ok) {
    const data = await response.json();
    selectedPropId = data.prop ? data.prop.id : null;
    selectedTokenId = null;
    propNameInputEl.value = "";
  }
});

document.getElementById("props-show-all-names-btn").addEventListener("click", () => {
  sendApi("/api/map/options", "PATCH", { show_prop_names: true });
});
document.getElementById("props-hide-all-names-btn").addEventListener("click", () => {
  sendApi("/api/map/options", "PATCH", { show_prop_names: false });
});

document.getElementById("clear-props-btn").addEventListener("click", () => {
  if (!currentState || !currentState.props || currentState.props.length === 0) return;
  if (window.confirm("Rimuovere tutti gli ostacoli e oggetti dalla mappa?")) {
    selectedPropId = null;
    sendApi("/api/props", "DELETE");
  }
});

/* --------------------------------------------------------------------------
   Eventi Aree Mascherate (MapMask)
   -------------------------------------------------------------------------- */

document.getElementById("mask-cover-all-btn").addEventListener("click", () => sendApi("/api/masks/cover-all", "POST"));
document.getElementById("mask-reveal-all-btn").addEventListener("click", () => sendApi("/api/masks/reveal-all", "POST"));
document.getElementById("mask-clear-all-btn").addEventListener("click", () => {
  if (!currentState || !currentState.masks || currentState.masks.length === 0) return;
  if (window.confirm("Eliminare tutte le aree mascherate?")) {
    sendApi("/api/masks", "DELETE");
  }
});
document.getElementById("mask-full-map-btn").addEventListener("click", () => {
  const name = maskNextNameInputEl.value.trim() || "Intera mappa";
  maskNextNameInputEl.value = "";
  sendApi("/api/masks", "POST", {
    name,
    x: 0,
    y: 0,
    w: 1,
    h: 1,
    style: selectedMaskStyle,
    revealed: false,
  });
});

/* --------------------------------------------------------------------------
   Eventi Campagne, Scenari e Sottocartelle Asset
   -------------------------------------------------------------------------- */

campaignCreateFormEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = campaignNameInputEl.value.trim();
  if (!name) return;
  const res = await sendApi("/api/campaigns", "POST", {
    name,
    game_system: campaignSystemSelectEl.value || "daggerheart",
    copy_current: campaignCopyCurrentEl.checked,
  });
  if (res.ok) {
    const data = await res.json();
    campaignNameInputEl.value = "";
    campaignCopyCurrentEl.checked = false;
    if (data.campaigns) {
      currentCampaigns = data.campaigns;
      renderCampaignsUi();
    }
    if (data.assets) {
      currentAssets = data.assets;
      lastAssetsSignature = JSON.stringify(data.assets);
      renderAllAssetPickers();
    }
  }
});

assetSectionCreateFormEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = assetSectionNameInputEl.value.trim();
  if (!name) return;
  const res = await sendApi("/api/assets/sections", "POST", { name });
  if (res.ok) {
    assetSectionNameInputEl.value = "";
    const data = await res.json();
    if (data.assets) {
      currentAssets = data.assets;
      lastAssetsSignature = JSON.stringify(data.assets);
      renderAllAssetPickers();
    }
  }
});

scenarioSaveFormEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = scenarioNameInputEl.value.trim();
  const activeId = (currentState && currentState.active_campaign_id) || currentCampaigns.active_campaign_id;
  if (!name || !activeId) return;

  const res = await sendApi(`/api/campaigns/${encodeURIComponent(activeId)}/scenarios`, "POST", { name });
  if (res.ok) {
    scenarioNameInputEl.value = "";
    const data = await res.json();
    if (data.campaigns) {
      currentCampaigns = data.campaigns;
      renderCampaignsUi();
    }
  }
});

/* --------------------------------------------------------------------------
   Ridimensionamento mappa e Connessione WebSocket
   -------------------------------------------------------------------------- */

gmMapImageEl.addEventListener("load", () => {
  if (gmMapImageEl.naturalWidth > 0 && gmMapImageEl.naturalHeight > 0) {
    gmMapRatio = gmMapImageEl.naturalWidth / gmMapImageEl.naturalHeight;
    fitFrameToContainer(gmMapStageEl, gmMapFrameEl, gmMapRatio);
    if (currentState) {
      renderGmCombatBoard(currentState);
      if (currentState.mode === "combat") {
        fitFrameToContainer(previewStageEl, previewMapFrameEl, gmMapRatio);
      }
    }
  }
});

window.addEventListener("resize", () => {
  fitFrameToContainer(gmMapStageEl, gmMapFrameEl, gmMapRatio);
  if (maskPolyPoints.length > 0) renderMaskPolyDraft();
  if (currentState) {
    renderGridOnFrame(gmGridLayerEl, gmMapFrameEl, currentState);
    renderGmRuler(currentState.ruler || null);
    if (currentState.mode === "combat") {
      fitFrameToContainer(previewStageEl, previewMapFrameEl, gmMapRatio);
      renderGridOnFrame(previewGridLayerEl, previewMapFrameEl, currentState);
    }
  }
});

function applyGmTokenMove(tokenId, x, y) {
  if (currentState && Array.isArray(currentState.tokens)) {
    const token = currentState.tokens.find((t) => t.id === tokenId);
    if (token) {
      token.x = x;
      token.y = y;
    }
  }
  if (!draggingToken || draggingToken.tokenId !== tokenId) {
    const gmNode = gmTokenLayerEl.querySelector(`.map-token[data-token-id="${tokenId}"]`);
    if (gmNode) {
      gmNode.style.left = `${x * 100}%`;
      gmNode.style.top = `${y * 100}%`;
    }
  }
  const previewNode = previewTokenLayerEl.querySelector(`.map-token[data-token-id="${tokenId}"]`);
  if (previewNode) {
    previewNode.style.left = `${x * 100}%`;
    previewNode.style.top = `${y * 100}%`;
  }
}

function applyGmPropMove(propId, x, y) {
  if (currentState && Array.isArray(currentState.props)) {
    const prop = currentState.props.find((p) => p.id === propId);
    if (prop) {
      prop.x = x;
      prop.y = y;
    }
  }
  if (!draggingProp || draggingProp.propId !== propId) {
    const gmNode = gmPropLayerEl.querySelector(`.map-prop[data-prop-id="${propId}"]`);
    if (gmNode) {
      gmNode.style.left = `${x * 100}%`;
      gmNode.style.top = `${y * 100}%`;
    }
  }
  const previewNode = previewPropLayerEl.querySelector(`.map-prop[data-prop-id="${propId}"]`);
  if (previewNode) {
    previewNode.style.left = `${x * 100}%`;
    previewNode.style.top = `${y * 100}%`;
  }
}

function applyGmRulerMove(ruler) {
  if (currentState) currentState.ruler = ruler;
  if (!measuringState) renderGmRuler(ruler);

  if (currentState && currentState.mode === "combat" && ruler && ruler.visible_to_players) {
    previewRulerLayerEl.classList.remove("is-hidden");
    drawRulerSvg(previewRulerSvgEl, previewMapFrameEl, ruler, true);
  } else {
    previewRulerLayerEl.classList.add("is-hidden");
    previewRulerSvgEl.innerHTML = "";
  }
}

function connectWebSocket() {
  if (isShuttingDown) return;

  const protocol = window.location.protocol === "https:" ? "wss" : "ws";
  const ws = new WebSocket(`${protocol}://${window.location.host}/ws?role=gm`);
  gmSocket = ws;

  ws.addEventListener("open", () => {
    wsStatusEl.textContent = "Connesso";
    wsStatusEl.classList.remove("status-offline");
    wsStatusEl.classList.add("status-online");
  });

  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.type === "shutdown") {
      enterShutdownState();
      return;
    }
    if (message.type === "token_move") {
      applyGmTokenMove(message.id, message.x, message.y);
      return;
    }
    if (message.type === "prop_move") {
      applyGmPropMove(message.id, message.x, message.y);
      return;
    }
    if (message.type === "ruler_move") {
      applyGmRulerMove(message.ruler);
      return;
    }
    if (message.type === "state" && message.state) {
      renderState(message.state, message.meta);
    }
  });

  ws.addEventListener("close", () => {
    if (gmSocket === ws) gmSocket = null;
    if (isShuttingDown) return;
    wsStatusEl.textContent = "Riconnessione...";
    wsStatusEl.classList.remove("status-online");
    wsStatusEl.classList.add("status-offline");
    window.setTimeout(connectWebSocket, 1500);
  });

  ws.addEventListener("error", () => ws.close());
}

connectWebSocket();
loadSystemsCatalog();
initUploadDropzones();
renderCreateIconPicker();
refreshAssets(true);
refreshCampaigns();
assetsPollTimerId = window.setInterval(() => {
  if (!isShuttingDown) refreshAssets(false);
}, 5000);
