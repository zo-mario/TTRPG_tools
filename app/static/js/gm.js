/* ==========================================================================
   Console Master (/gm)
   Gestisce comandi REST, scansione asset, mappa interattiva, righello,
   modifica token (dimensioni e status), finestra giocatori e anteprima live.
   ========================================================================== */

// --- Barra superiore e controlli Paura ---
const wsStatusEl = document.getElementById("ws-status");
const displayCountEl = document.getElementById("display-count");
const gmFearValueEl = document.getElementById("gm-fear-value");
const fearDirectInputEl = document.getElementById("fear-direct-input");
const fearVisibleToggleEl = document.getElementById("fear-visible-toggle");
const fearPipsToggleEl = document.getElementById("fear-pips-toggle");

// --- Anteprima live giocatori ---
const previewStageEl = document.getElementById("gm-preview");
const previewModeBadgeEl = document.getElementById("preview-mode-badge");
const previewBgImageEl = document.getElementById("preview-bg-image");
const previewMapFrameEl = document.getElementById("preview-map-frame");
const previewMapImageEl = document.getElementById("preview-map-image");
const previewTokenLayerEl = document.getElementById("preview-token-layer");
const previewRulerLayerEl = document.getElementById("preview-ruler-layer");
const previewRulerSvgEl = document.getElementById("preview-ruler-svg");
const previewSceneNoteEl = document.getElementById("preview-scene-note");
const previewFearWidgetEl = document.getElementById("preview-fear-widget");
const previewFearNumberEl = document.getElementById("preview-fear-number");
const previewFearPipsEl = document.getElementById("preview-fear-pips");

// --- Sfondi, Mappa e Righello ---
const backgroundsGridEl = document.getElementById("backgrounds-grid");
const mapSelectEl = document.getElementById("map-select");
const mapHintTextEl = document.getElementById("map-hint-text");
const rulerModeBtnEl = document.getElementById("ruler-mode-btn");
const rulerClearBtnEl = document.getElementById("ruler-clear-btn");
const rulerPublicToggleEl = document.getElementById("ruler-public-toggle");
const mapScaleWidthInputEl = document.getElementById("map-scale-width");
const mapScaleUnitSelectEl = document.getElementById("map-scale-unit");

const gmMapStageEl = document.getElementById("gm-map-stage");
const gmMapFrameEl = document.getElementById("gm-map-frame");
const gmMapImageEl = document.getElementById("gm-map-image");
const gmTokenLayerEl = document.getElementById("gm-token-layer");
const gmRulerLayerEl = document.getElementById("gm-ruler-layer");
const gmRulerSvgEl = document.getElementById("gm-ruler-svg");
const gmRulerLabelEl = document.getElementById("gm-ruler-label");

// --- Pannello Modifica Token selezionato ---
const tokenEditorEmptyEl = document.getElementById("token-editor-empty");
const tokenEditorBodyEl = document.getElementById("token-editor-body");
const editorDeselectBtnEl = document.getElementById("editor-deselect-btn");
const editTokenNameEl = document.getElementById("edit-token-name");
const editTokenKindEl = document.getElementById("edit-token-kind");
const editTokenColorEl = document.getElementById("edit-token-color");
const editTokenImagePickerEl = document.getElementById("edit-token-image-picker");
const editTokenImagesCountEl = document.getElementById("edit-token-images-count");
const editTokenIconPickerEl = document.getElementById("edit-token-icon-picker");
const editTokenSizeRangeEl = document.getElementById("edit-token-size-range");
const editTokenSizeValueEl = document.getElementById("edit-token-size-value");
const editActiveStatusesEl = document.getElementById("edit-active-statuses");
const editCustomStatusFormEl = document.getElementById("edit-custom-status-form");
const editCustomStatusInputEl = document.getElementById("edit-custom-status-input");
const sizePresetButtons = document.querySelectorAll(".size-preset-btn");
const statusPresetButtons = document.querySelectorAll(".status-preset-btn");

// --- Form creazione token ed elenco token ---
const tokenCreateFormEl = document.getElementById("token-create-form");
const tokenNameInputEl = document.getElementById("token-name-input");
const tokenKindSelectEl = document.getElementById("token-kind-select");
const tokenColorInputEl = document.getElementById("token-color-input");
const tokenSizeSelectEl = document.getElementById("token-size-select");
const createTokenImagePickerEl = document.getElementById("create-token-image-picker");
const createTokenImagesCountEl = document.getElementById("create-token-images-count");
const createTokenIconPickerEl = document.getElementById("create-token-icon-picker");
const tokenHiddenCheckboxEl = document.getElementById("token-hidden-checkbox");
const tokenListEl = document.getElementById("token-list");
const tokenCountEl = document.getElementById("token-count");

const modeButtons = document.querySelectorAll(".mode-btn");
const sizeButtons = document.querySelectorAll(".size-btn");
const workspaceTabs = document.querySelectorAll(".workspace-tab");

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

const shutdownOverlayEl = document.getElementById("shutdown-overlay");

// Stato locale della Console Master
let currentState = null;
let currentAssets = { backgrounds: [], maps: [], tokens: [] };
let lastAssetsSignature = "";
let selectedTokenId = null;
let selectedCreateIcon = null;
let selectedCreateImage = null;
let gmMapRatio = DEFAULT_MAP_RATIO;
let draggingState = null; // Trascinamento token in corso
let rulerToolActive = false; // Strumento righello attivo
let measuringState = null; // Misurazione in corso { x1, y1, x2, y2, lastSentAt }
let playerDisplayWindow = null;
let gmSocket = null;
let isShuttingDown = false;
let assetsPollTimerId = null;

/* --------------------------------------------------------------------------
   Funzioni di utilità generali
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

/**
 * Invia uno spostamento token direttamente sul WebSocket aperto (latenza minima).
 * Se il WebSocket non è pronto, usa come fallback la chiamata HTTP PATCH.
 */
function streamTokenMove(tokenId, x, y, persist) {
  const roundedX = Number(x.toFixed(4));
  const roundedY = Number(y.toFixed(4));

  // Aggiorna subito lo stato locale e l'anteprima giocatori in Console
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

/**
 * Invia l'aggiornamento live del righello direttamente sul WebSocket aperto.
 */
function streamRulerMove(rulerObj) {
  applyGmRulerMove(rulerObj);

  if (gmSocket && gmSocket.readyState === WebSocket.OPEN) {
    gmSocket.send(
      JSON.stringify({
        type: "ruler_move",
        ruler: rulerObj,
      }),
    );
    return;
  }

  sendApi("/api/ruler", "PUT", { ruler: rulerObj });
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function getInitials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function getSelectedToken() {
  if (!currentState || !selectedTokenId) {
    return null;
  }
  return (currentState.tokens || []).find((t) => t.id === selectedTokenId) || null;
}

function fitFrameToContainer(containerEl, frameEl, ratio) {
  const stageW = containerEl.clientWidth;
  const stageH = containerEl.clientHeight;
  if (stageW <= 0 || stageH <= 0) {
    return;
  }

  let width = stageW;
  let height = width / ratio;
  if (height > stageH) {
    height = stageH;
    width = height * ratio;
  }

  frameEl.style.width = `${Math.floor(width)}px`;
  frameEl.style.height = `${Math.floor(height)}px`;
}

/**
 * Converte la larghezza stimata della mappa in piedi per scalare i token in modo
 * fisicamente proporzionale (es. un token Medio = 5 ft / 1.5 m reali).
 */
function getMapWidthFt(state) {
  const raw = state && state.map_scale_width > 0 ? state.map_scale_width : 120;
  const unit = state && state.map_scale_unit ? state.map_scale_unit : "ft";
  if (unit === "m") {
    return raw * FEET_PER_METER;
  }
  if (unit === "sq") {
    return raw * FEET_PER_SQUARE;
  }
  return raw;
}

function getTokenWidthPercent(diameterFt, state) {
  const mapFt = Math.max(1, getMapWidthFt(state));
  const ratio = Math.max(0.005, Math.min(1, (diameterFt || 5) / mapFt));
  return ratio * 100;
}

/**
 * Formatta il diametro fisico di un token nell'unità corrente della mappa.
 */
function formatTokenDiameter(diameterFt, state) {
  const ft = diameterFt || 5;
  const meters = ft / FEET_PER_METER;
  const squares = ft / FEET_PER_SQUARE;
  const unit = state && state.map_scale_unit ? state.map_scale_unit : "ft";

  const ftText = `${Number.isInteger(ft) ? ft : ft.toFixed(1)} ft`;
  const mText = `${meters.toFixed(1)} m`;
  const sqText = `${Math.abs(squares - Math.round(squares)) < 0.05 ? Math.round(squares) : squares.toFixed(1)} quad.`;

  if (unit === "m") {
    return `${mText} (${ftText})`;
  }
  if (unit === "sq") {
    return `${sqText} (${ftText} / ${mText})`;
  }
  return `${ftText} (${mText})`;
}

/**
 * Calcola la distanza reale usando le proporzioni effettive della mappa e
 * restituisce misura + fascia di distanza Daggerheart.
 */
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
    feet = dist * 3.28084;
    formatted = `${dist < 10 ? dist.toFixed(1) : Math.round(dist)} m`;
  } else {
    feet = dist * 5;
    const sqVal = dist < 10 ? dist.toFixed(1) : Math.round(dist);
    formatted = `${sqVal} quad. (${Math.round(feet)} ft)`;
  }

  let band = "Fuori portata";
  if (feet <= 5) {
    band = "Mischia (Melee)";
  } else if (feet <= 15) {
    band = "Molto Vicino";
  } else if (feet <= 30) {
    band = "Vicino (Close)";
  } else if (feet <= 60) {
    band = "Lontano (Far)";
  } else if (feet <= 120) {
    band = "Molto Lontano";
  }

  return `${formatted} · ${band}`;
}

/* --------------------------------------------------------------------------
   Scansione e rendering elenchi asset locali (backgrounds, maps, tokens)
   -------------------------------------------------------------------------- */

async function refreshAssets(forceRender = false) {
  try {
    const response = await fetch("/api/assets", { cache: "no-store" });
    if (!response.ok) {
      return;
    }
    const data = await response.json();
    const signature = JSON.stringify(data);
    if (forceRender || signature !== lastAssetsSignature) {
      currentAssets = data;
      lastAssetsSignature = signature;
      renderBackgroundsGrid();
      renderMapSelect();
      renderTokenImagePickers();
    }
  } catch (err) {
    console.error("Impossibile aggiornare elenco file:", err);
  }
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

  currentAssets.backgrounds.forEach((filename) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "asset-card";
    card.classList.toggle("is-selected", activeBackground === filename);

    const img = document.createElement("img");
    img.className = "asset-thumb";
    img.src = `/assets/backgrounds/${encodeURIComponent(filename)}`;
    img.alt = filename;
    img.loading = "lazy";

    const caption = document.createElement("span");
    caption.className = "asset-name";
    caption.title = filename;
    caption.textContent = filename;

    card.appendChild(img);
    card.appendChild(caption);
    card.addEventListener("click", () => {
      sendApi("/api/background", "PUT", { background: filename });
    });
    backgroundsGridEl.appendChild(card);
  });

  if (currentAssets.backgrounds.length === 0) {
    const hint = document.createElement("p");
    hint.className = "empty-hint";
    hint.textContent = "Nessuna immagine in assets/backgrounds/. Copia qui i tuoi file PNG, JPG o WEBP.";
    backgroundsGridEl.appendChild(hint);
  }
}

function renderMapSelect() {
  const activeMap = currentState ? currentState.combat_map || "" : "";
  mapSelectEl.innerHTML = "";

  const emptyOpt = document.createElement("option");
  emptyOpt.value = "";
  emptyOpt.textContent = "Area neutra scura (nessuna mappa)";
  mapSelectEl.appendChild(emptyOpt);

  currentAssets.maps.forEach((filename) => {
    const opt = document.createElement("option");
    opt.value = filename;
    opt.textContent = filename;
    mapSelectEl.appendChild(opt);
  });

  mapSelectEl.value = activeMap;
}

/**
 * Costruisce una galleria visuale con anteprime circolari delle immagini locali
 * presenti in assets/tokens/ per selezionare la facciata del token con un clic.
 */
function buildTokenImagePicker(containerEl, activeImage, onSelect) {
  containerEl.innerHTML = "";

  // Prima opzione: nessuna immagine (usa icona o iniziali)
  const noneBtn = document.createElement("button");
  noneBtn.type = "button";
  noneBtn.className = "token-image-btn";
  noneBtn.classList.toggle("is-active", !activeImage);
  noneBtn.title = "Nessuna immagine (usa icona o iniziali)";
  noneBtn.innerHTML = `
    <span class="token-image-preview token-image-none-circle">No img</span>
    <span class="token-image-caption">Nessuna</span>
  `;
  noneBtn.addEventListener("click", () => onSelect(null));
  containerEl.appendChild(noneBtn);

  currentAssets.tokens.forEach((filename) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "token-image-btn";
    btn.classList.toggle("is-active", activeImage === filename);
    btn.title = filename;

    const img = document.createElement("img");
    img.className = "token-image-preview";
    img.src = `/assets/tokens/${encodeURIComponent(filename)}`;
    img.alt = filename;
    img.loading = "lazy";
    img.decoding = "async";

    const caption = document.createElement("span");
    caption.className = "token-image-caption";
    caption.textContent = filename.replace(/\.[^.]+$/, "");

    btn.append(img, caption);
    btn.addEventListener("click", () => onSelect(filename));
    containerEl.appendChild(btn);
  });

  if (currentAssets.tokens.length === 0) {
    const hint = document.createElement("span");
    hint.className = "field-label";
    hint.textContent = "Copia immagini PNG/JPG/WEBP in assets/tokens/ per vederle qui.";
    containerEl.appendChild(hint);
  }
}

function renderCreateImagePicker() {
  if (selectedCreateImage && !currentAssets.tokens.includes(selectedCreateImage)) {
    selectedCreateImage = null;
  }
  createTokenImagesCountEl.textContent = String(currentAssets.tokens.length);
  buildTokenImagePicker(createTokenImagePickerEl, selectedCreateImage, (filename) => {
    selectedCreateImage = filename;
    if (filename) {
      selectedCreateIcon = null;
      renderCreateIconPicker();
    }
    renderCreateImagePicker();
  });
}

function renderEditImagePicker(token) {
  editTokenImagesCountEl.textContent = String(currentAssets.tokens.length);
  if (!token) {
    editTokenImagePickerEl.innerHTML = "";
    return;
  }
  buildTokenImagePicker(editTokenImagePickerEl, token.image || null, (filename) => {
    if (filename) {
      sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", {
        image: filename,
        clear_icon: true,
      });
    } else {
      sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", {
        clear_image: true,
      });
    }
  });
}

function renderTokenImagePickers() {
  renderCreateImagePicker();
  renderEditImagePicker(getSelectedToken());
}

/**
 * Costruisce una griglia di pulsanti per scegliere un'icona/disegno vettoriale.
 */
function buildIconPicker(containerEl, activeIcon, onSelect) {
  containerEl.innerHTML = "";

  // Prima opzione: nessuna icona (mostra iniziali)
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
    if (svg) {
      btn.appendChild(svg);
    }
    btn.addEventListener("click", () => onSelect(item.id));
    containerEl.appendChild(btn);
  });
}

function renderCreateIconPicker() {
  buildIconPicker(createTokenIconPickerEl, selectedCreateImage ? null : selectedCreateIcon, (iconId) => {
    selectedCreateIcon = iconId;
    if (iconId) {
      selectedCreateImage = null;
      renderCreateImagePicker();
    }
    renderCreateIconPicker();
  });
}

/* --------------------------------------------------------------------------
   Rendering Righello (mappa GM e anteprima giocatori)
   -------------------------------------------------------------------------- */

function drawRulerSvg(svgEl, frameEl, ruler, compact = false) {
  const width = frameEl.clientWidth;
  const height = frameEl.clientHeight;
  if (width <= 0 || height <= 0) {
    return;
  }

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
   Rendering Token sulla mappa del Master, nell'editor e nell'elenco
   -------------------------------------------------------------------------- */

function buildTokenElement(token, interactive) {
  const el = document.createElement("div");
  el.className = `map-token kind-${token.kind}`;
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
    img.src = `/assets/tokens/${encodeURIComponent(token.image)}`;
    img.alt = token.name;
    img.draggable = false;
    disc.appendChild(img);
  } else if (token.icon) {
    const iconSvg = window.createTokenIconSvg(token.icon);
    if (iconSvg) {
      disc.appendChild(iconSvg);
    }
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
    // Se il righello è attivo, lascia che il pointerdown raggiunga la mappa per misurare dal token
    if (rulerToolActive) {
      return;
    }

    event.stopPropagation();
    event.preventDefault();

    selectedTokenId = tokenId;
    highlightSelectedToken();
    renderTokenEditor();

    el.setPointerCapture(event.pointerId);
    el.classList.add("is-dragging");

    draggingState = {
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
    if (!draggingState || draggingState.tokenId !== tokenId) {
      return;
    }

    const dx = Math.abs(event.clientX - draggingState.startX);
    const dy = Math.abs(event.clientY - draggingState.startY);
    if (dx > 3 || dy > 3) {
      draggingState.moved = true;
    }

    const rect = gmMapFrameEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const normX = clamp01((event.clientX - rect.left) / rect.width);
    const normY = clamp01((event.clientY - rect.top) / rect.height);
    draggingState.lastX = normX;
    draggingState.lastY = normY;

    el.style.left = `${normX * 100}%`;
    el.style.top = `${normY * 100}%`;

    const now = performance.now();
    if (draggingState.moved && now - draggingState.lastSentAt > 33) {
      draggingState.lastSentAt = now;
      // Streaming diretto su WebSocket (~30 Hz) senza scrittura su disco
      streamTokenMove(tokenId, normX, normY, false);
    }
  });

  const finishDrag = () => {
    if (!draggingState || draggingState.tokenId !== tokenId) {
      return;
    }
    const { moved, lastX, lastY } = draggingState;
    el.classList.remove("is-dragging");
    draggingState = null;

    if (moved && lastX !== null && lastY !== null) {
      // Al rilascio salva atomicamente la posizione finale su JSON
      streamTokenMove(tokenId, lastX, lastY, true);
    }
  };

  el.addEventListener("pointerup", finishDrag);
  el.addEventListener("pointercancel", finishDrag);
}

function highlightSelectedToken() {
  gmTokenLayerEl.querySelectorAll(".map-token").forEach((node) => {
    node.classList.toggle("is-selected", node.dataset.tokenId === selectedTokenId);
  });
  tokenListEl.querySelectorAll(".token-row").forEach((node) => {
    node.classList.toggle("is-selected", node.dataset.tokenId === selectedTokenId);
  });
}

/**
 * Aggiorna il pannello di modifica del token selezionato (dimensione, status, dettagli).
 */
function renderTokenEditor() {
  const token = getSelectedToken();
  const hasToken = token !== null;

  tokenEditorEmptyEl.classList.toggle("is-hidden", hasToken);
  tokenEditorBodyEl.classList.toggle("is-hidden", !hasToken);
  editorDeselectBtnEl.classList.toggle("is-hidden", !hasToken);

  if (!token) {
    return;
  }

  if (document.activeElement !== editTokenNameEl) {
    editTokenNameEl.value = token.name;
  }
  editTokenKindEl.value = token.kind;
  editTokenColorEl.value = token.color;
  renderEditImagePicker(token);

  // Aggiorna griglia icone/disegni per il token selezionato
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

  sizePresetButtons.forEach((btn) => {
    const presetFt = Number.parseFloat(btn.dataset.diameterFt);
    btn.classList.toggle("is-active", Math.abs(presetFt - diameterFt) < 0.25);
  });

  // Renderizza chip degli status attivi con pulsante rimozione rapida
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

  // Evidenzia i preset status già attivi sul token
  const lowerSet = new Set(statuses.map((s) => s.toLowerCase()));
  statusPresetButtons.forEach((btn) => {
    btn.classList.toggle("is-active", lowerSet.has(btn.dataset.status.toLowerCase()));
  });
}

function renderGmCombatBoard(state) {
  if (state.combat_map) {
    const src = `/assets/maps/${encodeURIComponent(state.combat_map)}`;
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

  if (!draggingState) {
    gmTokenLayerEl.innerHTML = "";
    (state.tokens || []).forEach((token) => {
      gmTokenLayerEl.appendChild(buildTokenElement(token, true));
    });
  }

  if (!measuringState) {
    renderGmRuler(state.ruler || null);
  }
}

function renderTokenList(tokens) {
  tokenCountEl.textContent = String(tokens.length);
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
      thumb.src = `/assets/tokens/${encodeURIComponent(token.image)}`;
      thumb.alt = "";
      thumb.loading = "lazy";
      swatch.appendChild(thumb);
    } else if (token.icon) {
      swatch.classList.add("token-swatch-icon");
      swatch.style.color = window.getTokenInkColor(token.color);
      const miniSvg = window.createTokenIconSvg(token.icon, "token-mini-svg");
      if (miniSvg) {
        swatch.appendChild(miniSvg);
      }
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
      if (selectedTokenId === token.id) {
        selectedTokenId = null;
      }
      sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "DELETE");
    });

    actions.append(visBtn, delBtn);
    row.append(info, actions);

    row.addEventListener("click", () => {
      selectedTokenId = selectedTokenId === token.id ? null : token.id;
      highlightSelectedToken();
      renderTokenEditor();
    });

    tokenListEl.appendChild(row);
  });
}

/* --------------------------------------------------------------------------
   Rendering Anteprima Live Giocatori e Stato Generale
   -------------------------------------------------------------------------- */

function renderPreviewPips(count, showPips) {
  previewFearPipsEl.innerHTML = "";
  previewFearPipsEl.classList.toggle("is-hidden", !showPips || count <= 0);
  if (!showPips || count <= 0) {
    return;
  }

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
  const fear = state.fear;
  previewStageEl.dataset.mode = state.mode;
  previewModeBadgeEl.textContent = MODE_LABELS[state.mode] || state.mode;
  previewFearNumberEl.textContent = String(fear.count);
  previewFearWidgetEl.classList.toggle("is-hidden", !fear.visible);
  renderPreviewPips(fear.count, fear.show_pips);

  previewBgImageEl.classList.add("is-hidden");
  previewMapFrameEl.classList.add("is-hidden");
  previewRulerLayerEl.classList.add("is-hidden");
  previewSceneNoteEl.textContent = "";

  if (state.mode === "fear") {
    previewSceneNoteEl.textContent = fear.visible ? "" : "Schermo oscurato (Paura nascosta)";
    return;
  }

  if (state.mode === "narrative") {
    if (state.background) {
      const src = `/assets/backgrounds/${encodeURIComponent(state.background)}`;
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

  // Modalità combattimento nell'anteprima: mostra solo token e righello visibili ai giocatori
  previewMapFrameEl.classList.remove("is-hidden");
  if (state.combat_map) {
    const src = `/assets/maps/${encodeURIComponent(state.combat_map)}`;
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

  previewTokenLayerEl.innerHTML = "";
  (state.tokens || [])
    .filter((token) => token.visible)
    .forEach((token) => {
      previewTokenLayerEl.appendChild(buildTokenElement(token, false));
    });

  if (state.ruler && state.ruler.visible_to_players) {
    previewRulerLayerEl.classList.remove("is-hidden");
    drawRulerSvg(previewRulerSvgEl, previewMapFrameEl, state.ruler, true);
  }
}

function renderState(state, meta) {
  currentState = state;

  if (selectedTokenId && !(state.tokens || []).some((t) => t.id === selectedTokenId)) {
    selectedTokenId = null;
  }

  if (meta && typeof meta.display_clients === "number") {
    displayCountEl.textContent = `Display: ${meta.display_clients}`;
    displayCountEl.classList.toggle("status-online", meta.display_clients > 0);
  }

  modeButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.mode === state.mode);
  });

  // Controlli Paura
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

  // Controlli scala mappa
  if (document.activeElement !== mapScaleWidthInputEl) {
    mapScaleWidthInputEl.value = String(state.map_scale_width || 120);
  }
  mapScaleUnitSelectEl.value = state.map_scale_unit || "ft";

  renderBackgroundsGrid();
  renderMapSelect();
  renderGmCombatBoard(state);
  renderTokenList(state.tokens || []);
  renderTokenEditor();
  renderPlayerPreview(state);
}

/* --------------------------------------------------------------------------
   Eventi barra superiore, apertura Finestra Giocatori e controlli Paura
   -------------------------------------------------------------------------- */

// Apre lo Schermo Giocatori in una finestra dedicata pronta per il secondo monitor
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

// Termina la sessione, chiude lo Schermo Giocatori e spegne il server locale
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
  if (!confirmed) {
    return;
  }

  isShuttingDown = true;
  if (playerDisplayWindow && !playerDisplayWindow.closed) {
    playerDisplayWindow.close();
  }

  try {
    await sendApi("/api/shutdown", "POST");
  } catch (err) {
    // Il server potrebbe chiudere la connessione subito dopo la risposta
  }
  enterShutdownState();
});

workspaceTabs.forEach((tabBtn) => {
  tabBtn.addEventListener("click", () => {
    const target = tabBtn.dataset.tab;
    workspaceTabs.forEach((b) => b.classList.toggle("is-active", b === tabBtn));
    document.getElementById("tab-combat").classList.toggle("is-hidden", target !== "combat");
    document.getElementById("tab-narrative").classList.toggle("is-hidden", target !== "narrative");
    if (target === "combat") {
      fitFrameToContainer(gmMapStageEl, gmMapFrameEl, gmMapRatio);
      if (currentState) {
        renderGmRuler(currentState.ruler || null);
      }
    }
  });
});

document.getElementById("refresh-assets-btn").addEventListener("click", () => {
  refreshAssets(true);
});

document.querySelectorAll(".refresh-token-assets-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    refreshAssets(true);
  });
});

document.getElementById("show-narrative-btn").addEventListener("click", () => {
  sendApi("/api/mode", "PUT", { mode: "narrative" });
});

document.getElementById("show-combat-btn").addEventListener("click", () => {
  sendApi("/api/mode", "PUT", { mode: "combat" });
});

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    sendApi("/api/mode", "PUT", { mode: btn.dataset.mode });
  });
});

document.getElementById("fear-minus-btn").addEventListener("click", () => {
  sendApi("/api/fear/delta", "POST", { delta: -1 });
});

document.getElementById("fear-plus-btn").addEventListener("click", () => {
  sendApi("/api/fear/delta", "POST", { delta: 1 });
});

document.getElementById("fear-reset-btn").addEventListener("click", () => {
  sendApi("/api/fear", "PATCH", { count: 0 });
});

document.getElementById("fear-set-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const parsed = Number.parseInt(fearDirectInputEl.value, 10);
  if (!Number.isNaN(parsed)) {
    sendApi("/api/fear", "PATCH", { count: Math.max(0, Math.min(99, parsed)) });
  }
});

fearVisibleToggleEl.addEventListener("change", () => {
  sendApi("/api/fear", "PATCH", { visible: fearVisibleToggleEl.checked });
});

fearPipsToggleEl.addEventListener("change", () => {
  sendApi("/api/fear", "PATCH", { show_pips: fearPipsToggleEl.checked });
});

sizeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    sendApi("/api/fear", "PATCH", { size: btn.dataset.size });
  });
});

/* --------------------------------------------------------------------------
   Eventi Mappa e Strumento Misurazione Distanze (Righello)
   -------------------------------------------------------------------------- */

function setRulerToolActive(active) {
  rulerToolActive = active;
  rulerModeBtnEl.classList.toggle("is-active", active);
  gmMapStageEl.classList.toggle("is-measuring", active);
  mapHintTextEl.textContent = active
    ? "Strumento Misura attivo: premi e trascina da un punto all'altro della mappa (ESC per pulire)."
    : "Trascina i token sulla mappa o seleziona un token per modificarlo (dimensioni, status, posizione).";
}

rulerModeBtnEl.addEventListener("click", () => {
  setRulerToolActive(!rulerToolActive);
});

rulerClearBtnEl.addEventListener("click", () => {
  measuringState = null;
  renderGmRuler(null);
  streamRulerMove(null);
});

rulerPublicToggleEl.addEventListener("change", () => {
  if (currentState && currentState.ruler) {
    streamRulerMove({
      ...currentState.ruler,
      visible_to_players: rulerPublicToggleEl.checked,
    });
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

// Interazione del righello direttamente sulla cornice mappa (funziona anche partendo sopra un token)
gmMapFrameEl.addEventListener("pointerdown", (event) => {
  if (!rulerToolActive) {
    return;
  }
  event.preventDefault();

  const rect = gmMapFrameEl.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return;
  }

  const x1 = clamp01((event.clientX - rect.left) / rect.width);
  const y1 = clamp01((event.clientY - rect.top) / rect.height);

  gmMapFrameEl.setPointerCapture(event.pointerId);
  measuringState = {
    x1,
    y1,
    x2: x1,
    y2: y1,
    lastSentAt: 0,
  };
  renderGmRuler({
    x1,
    y1,
    x2: x1,
    y2: y1,
    visible_to_players: rulerPublicToggleEl.checked,
  });
});

gmMapFrameEl.addEventListener("pointermove", (event) => {
  if (!measuringState) {
    return;
  }
  const rect = gmMapFrameEl.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return;
  }

  measuringState.x2 = clamp01((event.clientX - rect.left) / rect.width);
  measuringState.y2 = clamp01((event.clientY - rect.top) / rect.height);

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
});

function finishMeasuring() {
  if (!measuringState) {
    return;
  }
  const finalRuler = {
    x1: Number(measuringState.x1.toFixed(4)),
    y1: Number(measuringState.y1.toFixed(4)),
    x2: Number(measuringState.x2.toFixed(4)),
    y2: Number(measuringState.y2.toFixed(4)),
    visible_to_players: rulerPublicToggleEl.checked,
  };
  measuringState = null;

  const movedEnough = Math.hypot(finalRuler.x2 - finalRuler.x1, finalRuler.y2 - finalRuler.y1) > 0.004;
  if (movedEnough) {
    renderGmRuler(finalRuler);
    streamRulerMove(finalRuler);
  } else {
    renderGmRuler(null);
    streamRulerMove(null);
  }
}

gmMapFrameEl.addEventListener("pointerup", finishMeasuring);
gmMapFrameEl.addEventListener("pointercancel", finishMeasuring);

// Tasto ESC pulisce rapidamente la misura attiva (o esce dalla modalità righello)
window.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") {
    return;
  }
  if (currentState && currentState.ruler) {
    sendApi("/api/ruler", "PUT", { ruler: null });
  } else if (rulerToolActive) {
    setRulerToolActive(false);
  }
});

// Clic sulla mappa per spostare rapidamente il token selezionato (solo se righello non attivo)
gmMapFrameEl.addEventListener("click", (event) => {
  if (rulerToolActive || !selectedTokenId || draggingState) {
    return;
  }
  if (event.target.closest(".map-token")) {
    return;
  }
  const rect = gmMapFrameEl.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return;
  }
  const normX = clamp01((event.clientX - rect.left) / rect.width);
  const normY = clamp01((event.clientY - rect.top) / rect.height);
  sendApi(`/api/tokens/${encodeURIComponent(selectedTokenId)}`, "PATCH", {
    x: Number(normX.toFixed(4)),
    y: Number(normY.toFixed(4)),
  });
});

/* --------------------------------------------------------------------------
   Eventi Modifica Token Selezionato (dimensioni, status, nome, colore, immagine)
   -------------------------------------------------------------------------- */

editorDeselectBtnEl.addEventListener("click", () => {
  selectedTokenId = null;
  highlightSelectedToken();
  renderTokenEditor();
});

editTokenNameEl.addEventListener("change", () => {
  const token = getSelectedToken();
  const nextName = editTokenNameEl.value.trim();
  if (token && nextName) {
    sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { name: nextName });
  }
});

editTokenKindEl.addEventListener("change", () => {
  const token = getSelectedToken();
  if (token) {
    sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", {
      kind: editTokenKindEl.value,
    });
  }
});

editTokenColorEl.addEventListener("change", () => {
  const token = getSelectedToken();
  if (token) {
    sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", {
      color: editTokenColorEl.value,
    });
  }
});

// Modifica diametro fisico continuo tramite slider (in scala mappa)
editTokenSizeRangeEl.addEventListener("input", () => {
  const diameterFt = Number.parseFloat(editTokenSizeRangeEl.value);
  editTokenSizeValueEl.textContent = formatTokenDiameter(diameterFt, currentState);
  const tokenEl = gmTokenLayerEl.querySelector(`.map-token[data-token-id="${selectedTokenId}"]`);
  if (tokenEl) {
    tokenEl.style.width = `${getTokenWidthPercent(diameterFt, currentState)}%`;
  }
});

editTokenSizeRangeEl.addEventListener("change", () => {
  const token = getSelectedToken();
  const diameterFt = Number.parseFloat(editTokenSizeRangeEl.value);
  if (token && !Number.isNaN(diameterFt)) {
    sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { diameter_ft: diameterFt });
  }
});

// Preset rapidi taglia token (Piccolo, Medio, Grande, Enorme, Colossale)
sizePresetButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const token = getSelectedToken();
    const diameterFt = Number.parseFloat(btn.dataset.diameterFt);
    if (token && !Number.isNaN(diameterFt)) {
      sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { diameter_ft: diameterFt });
    }
  });
});

// Toggle rapido status Daggerheart predefiniti
statusPresetButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const token = getSelectedToken();
    if (!token) {
      return;
    }
    const label = btn.dataset.status;
    const current = token.statuses || [];
    const exists = current.some((s) => s.toLowerCase() === label.toLowerCase());
    const nextStatuses = exists
      ? current.filter((s) => s.toLowerCase() !== label.toLowerCase())
      : [...current, label];

    sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", {
      statuses: nextStatuses,
    });
  });
});

// Aggiunta status personalizzato
editCustomStatusFormEl.addEventListener("submit", (event) => {
  event.preventDefault();
  const token = getSelectedToken();
  const text = editCustomStatusInputEl.value.trim();
  if (!token || !text) {
    return;
  }
  const nextStatuses = [...(token.statuses || []), text];
  sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", {
    statuses: nextStatuses,
  });
  editCustomStatusInputEl.value = "";
});

// Rimozione di tutti gli status del token selezionato
document.getElementById("edit-clear-statuses-btn").addEventListener("click", () => {
  const token = getSelectedToken();
  if (token && token.statuses && token.statuses.length > 0) {
    sendApi(`/api/tokens/${encodeURIComponent(token.id)}`, "PATCH", { statuses: [] });
  }
});

/* --------------------------------------------------------------------------
   Eventi Creazione Token, Eliminazione e Ridimensionamento finestra
   -------------------------------------------------------------------------- */

tokenKindSelectEl.addEventListener("change", () => {
  tokenColorInputEl.value = DEFAULT_KIND_COLORS[tokenKindSelectEl.value] || "#38bdf8";
});

tokenCreateFormEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = tokenNameInputEl.value.trim();
  if (!name) {
    return;
  }

  const offsetX = (Math.random() - 0.5) * 0.14;
  const offsetY = (Math.random() - 0.5) * 0.14;

  const payload = {
    name,
    kind: tokenKindSelectEl.value,
    color: tokenColorInputEl.value,
    icon: selectedCreateImage ? null : selectedCreateIcon,
    image: selectedCreateImage || null,
    diameter_ft: Number.parseFloat(tokenSizeSelectEl.value) || 5.0,
    x: Number(clamp01(0.5 + offsetX).toFixed(4)),
    y: Number(clamp01(0.5 + offsetY).toFixed(4)),
    visible: !tokenHiddenCheckboxEl.checked,
  };

  const response = await sendApi("/api/tokens", "POST", payload);
  if (response.ok) {
    const data = await response.json();
    selectedTokenId = data.token ? data.token.id : null;
    tokenNameInputEl.value = "";
    tokenNameInputEl.focus();
  }
});

document.getElementById("clear-tokens-btn").addEventListener("click", () => {
  if (!currentState || !currentState.tokens || currentState.tokens.length === 0) {
    return;
  }
  if (window.confirm("Rimuovere tutti i token dalla mappa?")) {
    selectedTokenId = null;
    sendApi("/api/tokens", "DELETE");
  }
});

gmMapImageEl.addEventListener("load", () => {
  if (gmMapImageEl.naturalWidth > 0 && gmMapImageEl.naturalHeight > 0) {
    gmMapRatio = gmMapImageEl.naturalWidth / gmMapImageEl.naturalHeight;
    fitFrameToContainer(gmMapStageEl, gmMapFrameEl, gmMapRatio);
    if (currentState) {
      renderGmRuler(currentState.ruler || null);
      if (currentState.mode === "combat") {
        fitFrameToContainer(previewStageEl, previewMapFrameEl, gmMapRatio);
      }
    }
  }
});

window.addEventListener("resize", () => {
  fitFrameToContainer(gmMapStageEl, gmMapFrameEl, gmMapRatio);
  if (currentState) {
    renderGmRuler(currentState.ruler || null);
    if (currentState.mode === "combat") {
      fitFrameToContainer(previewStageEl, previewMapFrameEl, gmMapRatio);
    }
  }
});

/* --------------------------------------------------------------------------
   Connessione WebSocket + rilevamento automatico dei nuovi file asset
   -------------------------------------------------------------------------- */

/**
 * Applica un aggiornamento delta `token_move` senza ricostruire l'intera Console.
 */
function applyGmTokenMove(tokenId, x, y) {
  if (currentState && Array.isArray(currentState.tokens)) {
    const token = currentState.tokens.find((t) => t.id === tokenId);
    if (token) {
      token.x = x;
      token.y = y;
    }
  }
  if (!draggingState || draggingState.tokenId !== tokenId) {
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

/**
 * Applica un aggiornamento delta `ruler_move` senza ricostruire i token.
 */
function applyGmRulerMove(ruler) {
  if (currentState) {
    currentState.ruler = ruler;
  }
  if (!measuringState) {
    renderGmRuler(ruler);
  }
  if (currentState && currentState.mode === "combat" && ruler && ruler.visible_to_players) {
    previewRulerLayerEl.classList.remove("is-hidden");
    drawRulerSvg(previewRulerSvgEl, previewMapFrameEl, ruler, true);
  } else {
    previewRulerLayerEl.classList.add("is-hidden");
    previewRulerSvgEl.innerHTML = "";
  }
}

function connectWebSocket() {
  if (isShuttingDown) {
    return;
  }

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
    if (message.type === "ruler_move") {
      applyGmRulerMove(message.ruler);
      return;
    }
    if (message.type === "state" && message.state) {
      renderState(message.state, message.meta);
    }
  });

  ws.addEventListener("close", () => {
    if (gmSocket === ws) {
      gmSocket = null;
    }
    if (isShuttingDown) {
      return;
    }
    wsStatusEl.textContent = "Riconnessione...";
    wsStatusEl.classList.remove("status-online");
    wsStatusEl.classList.add("status-offline");
    window.setTimeout(connectWebSocket, 1500);
  });

  ws.addEventListener("error", () => {
    ws.close();
  });
}

connectWebSocket();
renderCreateImagePicker();
renderCreateIconPicker();
refreshAssets(true);
assetsPollTimerId = window.setInterval(() => {
  if (!isShuttingDown) {
    refreshAssets(false);
  }
}, 5000);
