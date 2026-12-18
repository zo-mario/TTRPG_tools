/* ==========================================================================
   Schermo Giocatori (/display)
   Riceve aggiornamenti completi e delta leggeri (token_move / ruler_move)
   via WebSocket, aggiornando il DOM in modo incrementale senza ricrearlo.
   ========================================================================== */

const stageEl = document.getElementById("display-stage");
const narrativeLayerEl = document.getElementById("display-narrative-layer");
const bgImageEl = document.getElementById("display-bg-image");
const combatLayerEl = document.getElementById("display-combat-layer");
const mapFrameEl = document.getElementById("display-map-frame");
const mapImageEl = document.getElementById("display-map-image");
const tokenLayerEl = document.getElementById("display-token-layer");

const rulerLayerEl = document.getElementById("display-ruler-layer");
const rulerSvgEl = document.getElementById("display-ruler-svg");
const rulerLabelEl = document.getElementById("display-ruler-label");

const fearWidgetEl = document.getElementById("display-fear-widget");
const fearNumberEl = document.getElementById("display-fear-number");
const fearPipsEl = document.getElementById("display-fear-pips");
const shutdownOverlayEl = document.getElementById("shutdown-overlay");

const MAX_VISIBLE_PIPS = 12;
const DEFAULT_MAP_RATIO = 16 / 9;
const FEET_PER_METER = 3.28084;
const FEET_PER_SQUARE = 5.0;
const SVG_NS = "http://www.w3.org/2000/svg";

// Cache DOM e firme per evitare ricostruzioni e reflow inutili
const tokenNodes = new Map(); // tokenId -> { el, contentSignature }
let currentMapRatio = DEFAULT_MAP_RATIO;
let lastState = null;
let lastFearSignature = "";
let lastRulerSignature = "";
let lastCombatLayoutKey = "";
let isShuttingDown = false;

/**
 * Converte la larghezza reale della mappa in piedi e calcola la larghezza
 * percentuale esatta di un token in base al suo diametro fisico reale.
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
 * Calcola il rettangolo esatto della mappa all'interno dello schermo giocatori
 * mantenendo le proporzioni. Chiamato solo al cambio mappa/modalità o resize.
 */
function fitMapFrame() {
  const stageW = combatLayerEl.clientWidth;
  const stageH = combatLayerEl.clientHeight;
  if (stageW <= 0 || stageH <= 0) {
    return;
  }

  let width = stageW;
  let height = width / currentMapRatio;
  if (height > stageH) {
    height = stageH;
    width = height * currentMapRatio;
  }

  mapFrameEl.style.width = `${Math.floor(width)}px`;
  mapFrameEl.style.height = `${Math.floor(height)}px`;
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

/**
 * Disegna il righello condiviso solo se posizione, scala o dimensioni sono cambiate.
 */
function renderRuler(state, force = false) {
  const ruler = state && state.mode === "combat" ? state.ruler : null;
  if (!ruler) {
    if (lastRulerSignature !== "") {
      lastRulerSignature = "";
      rulerLayerEl.classList.add("is-hidden");
      rulerSvgEl.innerHTML = "";
    }
    return;
  }

  const width = mapFrameEl.clientWidth;
  const height = mapFrameEl.clientHeight;
  if (width <= 0 || height <= 0) {
    return;
  }

  const sig = `${ruler.x1},${ruler.y1},${ruler.x2},${ruler.y2}|${state.map_scale_width}|${state.map_scale_unit}|${width}x${height}`;
  if (!force && sig === lastRulerSignature) {
    return;
  }
  lastRulerSignature = sig;

  rulerLayerEl.classList.remove("is-hidden");
  rulerSvgEl.setAttribute("viewBox", `0 0 ${width} ${height}`);
  rulerSvgEl.innerHTML = "";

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
  shadowLine.setAttribute("stroke-width", "6");
  shadowLine.setAttribute("stroke-linecap", "round");

  const mainLine = document.createElementNS(SVG_NS, "line");
  mainLine.setAttribute("x1", String(x1));
  mainLine.setAttribute("y1", String(y1));
  mainLine.setAttribute("x2", String(x2));
  mainLine.setAttribute("y2", String(y2));
  mainLine.setAttribute("stroke", "#facc15");
  mainLine.setAttribute("stroke-width", "3");
  mainLine.setAttribute("stroke-dasharray", "8 6");
  mainLine.setAttribute("stroke-linecap", "round");

  const startDot = document.createElementNS(SVG_NS, "circle");
  startDot.setAttribute("cx", String(x1));
  startDot.setAttribute("cy", String(y1));
  startDot.setAttribute("r", "5");
  startDot.setAttribute("fill", "#facc15");
  startDot.setAttribute("stroke", "#090b10");
  startDot.setAttribute("stroke-width", "2");

  const endDot = document.createElementNS(SVG_NS, "circle");
  endDot.setAttribute("cx", String(x2));
  endDot.setAttribute("cy", String(y2));
  endDot.setAttribute("r", "5");
  endDot.setAttribute("fill", "#facc15");
  endDot.setAttribute("stroke", "#090b10");
  endDot.setAttribute("stroke-width", "2");

  rulerSvgEl.append(shadowLine, mainLine, startDot, endDot);

  const midX = Math.max(12, Math.min(88, ((ruler.x1 + ruler.x2) / 2) * 100));
  const midY = Math.max(10, Math.min(92, ((ruler.y1 + ruler.y2) / 2) * 100));
  rulerLabelEl.style.left = `${midX}%`;
  rulerLabelEl.style.top = `${midY}%`;
  rulerLabelEl.textContent = formatRulerDistance(
    ruler,
    state.map_scale_width || 120,
    state.map_scale_unit || "ft",
    currentMapRatio,
  );
}

/**
 * Aggiorna Punti Paura e segnalini solo quando i valori cambiano realmente.
 */
function renderFear(fear) {
  const sig = `${fear.count}|${fear.visible}|${fear.size}|${fear.show_pips}`;
  if (sig === lastFearSignature) {
    return;
  }
  lastFearSignature = sig;

  fearNumberEl.textContent = String(fear.count);
  fearWidgetEl.classList.toggle("is-hidden", !fear.visible);
  fearWidgetEl.classList.remove("fear-size-sm", "fear-size-md", "fear-size-lg");
  fearWidgetEl.classList.add(`fear-size-${fear.size}`);

  fearPipsEl.innerHTML = "";
  fearPipsEl.classList.toggle("is-hidden", !fear.show_pips || fear.count <= 0);
  if (!fear.show_pips || fear.count <= 0) {
    return;
  }

  const visibleCount = Math.min(fear.count, MAX_VISIBLE_PIPS);
  for (let i = 0; i < visibleCount; i += 1) {
    const pip = document.createElement("span");
    pip.className = "fear-pip";
    fearPipsEl.appendChild(pip);
  }

  if (fear.count > MAX_VISIBLE_PIPS) {
    const extra = document.createElement("span");
    extra.className = "fear-pip-extra";
    extra.textContent = `+${fear.count - MAX_VISIBLE_PIPS}`;
    fearPipsEl.appendChild(extra);
  }
}

function renderNarrativeScene(state) {
  const isNarrative = state.mode === "narrative";
  narrativeLayerEl.classList.toggle("is-hidden", !isNarrative);

  if (!isNarrative || !state.background) {
    bgImageEl.classList.add("is-hidden");
    if (bgImageEl.hasAttribute("src")) {
      bgImageEl.removeAttribute("src");
    }
    return;
  }

  const targetSrc = `/assets/backgrounds/${encodeURIComponent(state.background)}`;
  if (bgImageEl.getAttribute("src") !== targetSrc) {
    bgImageEl.src = targetSrc;
  }
  bgImageEl.classList.remove("is-hidden");
}

/**
 * Costruisce il nodo DOM di un singolo token (chiamato solo alla creazione
 * o quando cambiano nome, aspetto, icona, immagine o status).
 */
function buildTokenNode(token, state) {
  const el = document.createElement("div");
  el.className = `map-token kind-${token.kind}`;
  el.dataset.tokenId = token.id;
  el.style.left = `${token.x * 100}%`;
  el.style.top = `${token.y * 100}%`;
  el.style.width = `${getTokenWidthPercent(token.diameter_ft, state)}%`;
  el.style.setProperty("--token-color", token.color);

  const disc = document.createElement("div");
  disc.className = "token-disc";
  disc.style.setProperty("--token-ink", window.getTokenInkColor(token.color));

  if (token.image) {
    const img = document.createElement("img");
    img.src = `/assets/tokens/${encodeURIComponent(token.image)}`;
    img.alt = token.name;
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

  el.appendChild(disc);
  el.appendChild(metaStack);
  return el;
}

function getTokenContentSignature(token) {
  return JSON.stringify([
    token.name,
    token.kind,
    token.color,
    token.icon || null,
    token.image || null,
    token.statuses || [],
  ]);
}

/**
 * Riconciliazione incrementale dei token: riutilizza i nodi DOM esistenti
 * senza mai distruggere immagini/SVG già montati per gli altri token.
 */
function reconcileTokens(state) {
  const tokens = state.tokens || [];
  const nextIds = new Set(tokens.map((t) => t.id));

  // Rimuove solo i token eliminati o nascosti
  for (const [id, entry] of tokenNodes.entries()) {
    if (!nextIds.has(id)) {
      entry.el.remove();
      tokenNodes.delete(id);
    }
  }

  // Aggiorna in-place o aggiunge solo ciò che è cambiato
  tokens.forEach((token) => {
    const contentSig = getTokenContentSignature(token);
    const widthPct = `${getTokenWidthPercent(token.diameter_ft, state)}%`;
    const existing = tokenNodes.get(token.id);

    if (!existing) {
      const el = buildTokenNode(token, state);
      tokenLayerEl.appendChild(el);
      tokenNodes.set(token.id, { el, contentSignature: contentSig });
      return;
    }

    if (existing.contentSignature !== contentSig) {
      const replacement = buildTokenNode(token, state);
      existing.el.replaceWith(replacement);
      tokenNodes.set(token.id, { el: replacement, contentSignature: contentSig });
      return;
    }

    // Stesso contenuto visivo: aggiorna solo posizione e larghezza proporzionale
    existing.el.style.left = `${token.x * 100}%`;
    existing.el.style.top = `${token.y * 100}%`;
    existing.el.style.width = widthPct;
  });
}

/**
 * Aggiornamento diretto di un singolo token dal messaggio leggero `token_move`.
 * Evita qualunque reflow della mappa o riscrittura di altri elementi.
 */
function applyTokenMove(tokenId, x, y) {
  const entry = tokenNodes.get(tokenId);
  if (entry) {
    entry.el.style.left = `${x * 100}%`;
    entry.el.style.top = `${y * 100}%`;
  }
  if (lastState && Array.isArray(lastState.tokens)) {
    const target = lastState.tokens.find((t) => t.id === tokenId);
    if (target) {
      target.x = x;
      target.y = y;
    }
  }
}

function renderCombatScene(state) {
  const isCombat = state.mode === "combat";
  combatLayerEl.classList.toggle("is-hidden", !isCombat);
  if (!isCombat) {
    lastCombatLayoutKey = "";
    renderRuler(state);
    return;
  }

  const layoutKey = `combat|${state.combat_map || ""}`;
  const layoutChanged = layoutKey !== lastCombatLayoutKey;

  if (state.combat_map) {
    const targetSrc = `/assets/maps/${encodeURIComponent(state.combat_map)}`;
    mapFrameEl.classList.remove("map-frame-neutral");
    mapImageEl.classList.remove("is-hidden");
    if (mapImageEl.getAttribute("src") !== targetSrc) {
      mapImageEl.src = targetSrc;
    } else if (mapImageEl.naturalWidth > 0 && mapImageEl.naturalHeight > 0) {
      currentMapRatio = mapImageEl.naturalWidth / mapImageEl.naturalHeight;
    }
  } else {
    mapFrameEl.classList.add("map-frame-neutral");
    mapImageEl.classList.add("is-hidden");
    if (mapImageEl.hasAttribute("src")) {
      mapImageEl.removeAttribute("src");
    }
    currentMapRatio = DEFAULT_MAP_RATIO;
  }

  // Esegue fitMapFrame() solo quando entra in combattimento o cambia mappa
  if (layoutChanged) {
    lastCombatLayoutKey = layoutKey;
    fitMapFrame();
  }

  reconcileTokens(state);
  renderRuler(state, layoutChanged);
}

function renderState(state) {
  lastState = state;
  stageEl.dataset.mode = state.mode;

  renderNarrativeScene(state);
  renderCombatScene(state);
  renderFear(state.fear);
}

mapImageEl.addEventListener("load", () => {
  if (mapImageEl.naturalWidth > 0 && mapImageEl.naturalHeight > 0) {
    currentMapRatio = mapImageEl.naturalWidth / mapImageEl.naturalHeight;
    fitMapFrame();
    if (lastState && lastState.mode === "combat") {
      renderRuler(lastState, true);
    }
  }
});

window.addEventListener("resize", () => {
  if (lastState && lastState.mode === "combat") {
    fitMapFrame();
    renderRuler(lastState, true);
  }
});

function handleShutdown() {
  isShuttingDown = true;
  shutdownOverlayEl.classList.remove("is-hidden");
  window.close();
}

function connectWebSocket() {
  if (isShuttingDown) {
    return;
  }

  const protocol = window.location.protocol === "https:" ? "wss" : "ws";
  const ws = new WebSocket(`${protocol}://${window.location.host}/ws?role=display`);

  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.type === "shutdown") {
      handleShutdown();
      return;
    }
    if (message.type === "token_move") {
      applyTokenMove(message.id, message.x, message.y);
      return;
    }
    if (message.type === "ruler_move") {
      if (lastState) {
        lastState.ruler = message.ruler;
        renderRuler(lastState);
      }
      return;
    }
    if (message.type === "state" && message.state) {
      renderState(message.state);
    }
  });

  ws.addEventListener("close", () => {
    if (!isShuttingDown) {
      window.setTimeout(connectWebSocket, 1500);
    }
  });

  ws.addEventListener("error", () => {
    ws.close();
  });
}

connectWebSocket();
