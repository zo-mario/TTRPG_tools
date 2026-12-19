/* ==========================================================================
   Schermo Giocatori (/display)
   Riceve stato completo e delta leggeri (token_move, prop_move, ruler_move)
   via WebSocket, posizionando token e oggetti su GPU (translate3d) + rAF
   e applicando le aree mascherate opache sopra mappa, oggetti e token.
   ========================================================================== */

const stageEl = document.getElementById("display-stage");
const narrativeLayerEl = document.getElementById("display-narrative-layer");
const bgImageEl = document.getElementById("display-bg-image");
const combatLayerEl = document.getElementById("display-combat-layer");
const mapFrameEl = document.getElementById("display-map-frame");
const mapImageEl = document.getElementById("display-map-image");
const gridLayerEl = document.getElementById("display-grid-layer");
const propLayerEl = document.getElementById("display-prop-layer");
const tokenLayerEl = document.getElementById("display-token-layer");
const maskLayerEl = document.getElementById("display-mask-layer");

const rulerLayerEl = document.getElementById("display-ruler-layer");
const rulerSvgEl = document.getElementById("display-ruler-svg");
const rulerLabelEl = document.getElementById("display-ruler-label");

const fearWidgetEl = document.getElementById("display-fear-widget");
const fearNumberEl = document.getElementById("display-fear-number");
const fearPipsEl = document.getElementById("display-fear-pips");

const initWidgetEl = document.getElementById("display-initiative-widget");
const initRoundEl = document.getElementById("display-initiative-round");
const initListEl = document.getElementById("display-initiative-list");
const shutdownOverlayEl = document.getElementById("shutdown-overlay");

const MAX_VISIBLE_PIPS = 12;
const DEFAULT_MAP_RATIO = 16 / 9;
const FEET_PER_METER = 3.28084;
const FEET_PER_SQUARE = 5.0;
const SVG_NS = "http://www.w3.org/2000/svg";

// Cache DOM e code rAF per rendering incrementale fluido
const tokenNodes = new Map(); // tokenId -> { el, contentSignature, x, y }
const propNodes = new Map(); // propId -> { el, contentSignature, x, y, rotation }
const pendingTokenMoves = new Map();
const pendingPropMoves = new Map();
let pendingRulerUpdate = null;
let rafScheduled = false;

let currentMapRatio = DEFAULT_MAP_RATIO;
let frameWidth = 0;
let frameHeight = 0;
let lastState = null;
let lastFearSignature = "";
let lastInitSignature = "";
let lastRulerSignature = "";
let lastMasksSignature = "";
let lastCombatLayoutKey = "";
let isShuttingDown = false;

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
  const mapFt =
    state && state.map_grid_cols && state.map_grid_cols > 0
      ? state.map_grid_cols * FEET_PER_SQUARE
      : Math.max(1, getMapWidthFt(state));
  const ratio = Math.max(0.005, Math.min(1, (diameterFt || 5) / mapFt));
  return ratio * 100;
}

function getPropSizePercent(prop, state) {
  const mapWidthFt =
    state && state.map_grid_cols && state.map_grid_cols > 0
      ? state.map_grid_cols * FEET_PER_SQUARE
      : Math.max(1, getMapWidthFt(state));
  const mapHeightFt =
    state && state.map_grid_rows && state.map_grid_rows > 0
      ? state.map_grid_rows * FEET_PER_SQUARE
      : Math.max(1, mapWidthFt / currentMapRatio);
  const wPct = Math.max(0.8, Math.min(100, ((prop.width_ft || 5) / mapWidthFt) * 100));
  const hPct = Math.max(0.8, Math.min(100, ((prop.height_ft || 5) / mapHeightFt) * 100));
  return { wPct, hPct };
}

function positionTokenGpu(el, x, y) {
  const pxX = (x * frameWidth).toFixed(2);
  const pxY = (y * frameHeight).toFixed(2);
  el.style.transform = `translate3d(${pxX}px, ${pxY}px, 0) translate(-50%, -50%)`;
}

function positionPropGpu(el, x, y, rotation) {
  const pxX = (x * frameWidth).toFixed(2);
  const pxY = (y * frameHeight).toFixed(2);
  const rot = rotation || 0;
  el.style.transform = `translate3d(${pxX}px, ${pxY}px, 0) translate(-50%, -50%) rotate(${rot}deg)`;
}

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

  frameWidth = Math.floor(width);
  frameHeight = Math.floor(height);
  mapFrameEl.style.width = `${frameWidth}px`;
  mapFrameEl.style.height = `${frameHeight}px`;

  tokenLayerEl.classList.add("no-transition");
  propLayerEl.classList.add("no-transition");
  for (const entry of tokenNodes.values()) {
    positionTokenGpu(entry.el, entry.x, entry.y);
  }
  for (const entry of propNodes.values()) {
    positionPropGpu(entry.el, entry.x, entry.y, entry.rotation);
  }
  window.requestAnimationFrame(() => {
    tokenLayerEl.classList.remove("no-transition");
    propLayerEl.classList.remove("no-transition");
  });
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

  // In D&D 5e mostra i quadretti da 5 ft al posto delle fasce narrative di Daggerheart
  if (lastState && lastState.game_system === "dnd5e") {
    if (scaleUnit === "sq") {
      return formatted;
    }
    const squares = feet / FEET_PER_SQUARE;
    const sqText = squares < 10 ? squares.toFixed(1).replace(/\.0$/, "") : String(Math.round(squares));
    return `${formatted} · ${sqText} quad.`;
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

  const width = frameWidth || mapFrameEl.clientWidth;
  const height = frameHeight || mapFrameEl.clientHeight;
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

function renderFear(state) {
  const isDaggerheart = (state.game_system || "daggerheart") === "daggerheart";
  const fear = state.fear;
  const sig = `${isDaggerheart}|${fear.count}|${fear.visible}|${fear.size}|${fear.show_pips}`;
  if (sig === lastFearSignature) {
    return;
  }
  lastFearSignature = sig;

  if (!isDaggerheart) {
    fearWidgetEl.classList.add("is-hidden");
    return;
  }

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

function renderInitiative(state) {
  const isDnd = state.game_system === "dnd5e";
  const init = state.initiative || {
    round: 1,
    active_entry_id: null,
    visible: false,
    show_in_combat: true,
    size: "md",
    entries: [],
  };
  const sig = JSON.stringify([
    isDnd,
    state.mode,
    init.round,
    init.active_entry_id,
    init.visible,
    init.show_in_combat !== false,
    init.size,
    init.entries,
  ]);
  if (sig === lastInitSignature) {
    return;
  }
  lastInitSignature = sig;

  const entries = init.entries || [];
  let shouldShow = false;
  if (isDnd) {
    if (state.mode === "combat") {
      shouldShow = init.show_in_combat !== false && entries.length > 0;
    } else if (state.mode === "narrative") {
      shouldShow = init.visible !== false && entries.length > 0;
    } else {
      shouldShow = init.visible !== false;
    }
  }
  initWidgetEl.classList.toggle("is-hidden", !shouldShow);
  if (!shouldShow) {
    return;
  }

  initWidgetEl.classList.remove("init-size-sm", "init-size-md", "init-size-lg");
  initWidgetEl.classList.add(`init-size-${init.size || "md"}`);
  initRoundEl.textContent = `ROUND ${init.round || 1}`;
  initListEl.innerHTML = "";

  if (entries.length === 0) {
    const empty = document.createElement("div");
    empty.className = "initiative-empty";
    empty.textContent = "In attesa del combattimento";
    initListEl.appendChild(empty);
    return;
  }

  entries.forEach((entry) => {
    const row = document.createElement("div");
    row.className = `initiative-entry kind-${entry.kind}`;
    const isActive = entry.id === init.active_entry_id;
    if (isActive) {
      row.classList.add("is-active");
    }

    const score = document.createElement("span");
    score.className = "initiative-score";
    score.textContent = String(entry.initiative);

    const name = document.createElement("span");
    name.className = "initiative-name";
    name.textContent = entry.name;

    row.append(score, name);
    if (isActive) {
      const turnTag = document.createElement("span");
      turnTag.className = "initiative-turn-tag";
      turnTag.textContent = "TURNO";
      row.appendChild(turnTag);
    }
    initListEl.appendChild(row);
  });
}

function renderGridOverlay(state) {
  const show = Boolean(state && state.mode === "combat" && state.show_grid && frameWidth > 0);
  gridLayerEl.classList.toggle("is-hidden", !show);
  if (!show) {
    return;
  }
  const cols =
    state.map_grid_cols && state.map_grid_cols > 0
      ? state.map_grid_cols
      : Math.max(2, getMapWidthFt(state) / FEET_PER_SQUARE);
  const rows =
    state.map_grid_rows && state.map_grid_rows > 0
      ? state.map_grid_rows
      : Math.max(2, cols / currentMapRatio);
  gridLayerEl.style.backgroundSize = `${(100 / cols).toFixed(6)}% ${(100 / rows).toFixed(6)}%`;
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

  const targetSrc = window.buildAssetUrl("backgrounds", state.background);
  if (bgImageEl.getAttribute("src") !== targetSrc) {
    bgImageEl.src = targetSrc;
  }
  bgImageEl.classList.remove("is-hidden");
}

/* --------------------------------------------------------------------------
   Rendering Ostacoli e Oggetti interagibili (MapProp)
   -------------------------------------------------------------------------- */

function buildPropNode(prop, state) {
  const el = document.createElement("div");
  el.className = `map-prop kind-${prop.kind}`;
  if (prop.active) {
    el.classList.add("is-active-state");
  }
  if (!prop.show_name) {
    el.classList.add("is-name-hidden");
  }
  el.dataset.propId = prop.id;
  const { wPct, hPct } = getPropSizePercent(prop, state);
  el.style.width = `${wPct}%`;
  el.style.height = `${hPct}%`;
  el.style.setProperty("--prop-color", prop.color);
  el.style.setProperty("--prop-rot", `${prop.rotation || 0}deg`);
  positionPropGpu(el, prop.x, prop.y, prop.rotation);

  const body = document.createElement("div");
  body.className = `prop-body shape-${prop.shape || "rect"}`;
  body.style.setProperty("--prop-ink", window.getTokenInkColor(prop.color));

  if (prop.image) {
    const img = document.createElement("img");
    img.src = window.buildAssetUrl("props", prop.image);
    img.alt = prop.name;
    body.appendChild(img);
  } else {
    const svg = window.createPropIconSvg(prop.kind);
    if (svg) {
      body.appendChild(svg);
    }
  }
  el.appendChild(body);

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

  return el;
}

function getPropContentSignature(prop) {
  return JSON.stringify([
    prop.name,
    prop.category,
    prop.kind,
    prop.shape,
    prop.color,
    prop.image || null,
    prop.active,
    prop.state_label || "",
    Boolean(prop.show_name),
  ]);
}

function reconcileProps(state) {
  const props = state.props || [];
  const nextIds = new Set(props.map((p) => p.id));

  for (const [id, entry] of propNodes.entries()) {
    if (!nextIds.has(id)) {
      entry.el.remove();
      propNodes.delete(id);
    }
  }

  props.forEach((prop) => {
    const contentSig = getPropContentSignature(prop);
    const { wPct, hPct } = getPropSizePercent(prop, state);
    const existing = propNodes.get(prop.id);

    if (!existing) {
      const el = buildPropNode(prop, state);
      propLayerEl.appendChild(el);
      propNodes.set(prop.id, {
        el,
        contentSignature: contentSig,
        x: prop.x,
        y: prop.y,
        rotation: prop.rotation || 0,
      });
      return;
    }

    if (existing.contentSignature !== contentSig) {
      const replacement = buildPropNode(prop, state);
      existing.el.replaceWith(replacement);
      propNodes.set(prop.id, {
        el: replacement,
        contentSignature: contentSig,
        x: prop.x,
        y: prop.y,
        rotation: prop.rotation || 0,
      });
      return;
    }

    existing.x = prop.x;
    existing.y = prop.y;
    existing.rotation = prop.rotation || 0;
    existing.el.style.width = `${wPct}%`;
    existing.el.style.height = `${hPct}%`;
    existing.el.style.setProperty("--prop-rot", `${existing.rotation}deg`);
    positionPropGpu(existing.el, prop.x, prop.y, existing.rotation);
  });
}

/* --------------------------------------------------------------------------
   Rendering Token e Aree mascherate opache (MapMask)
   -------------------------------------------------------------------------- */

function buildTokenNode(token, state) {
  const el = document.createElement("div");
  el.className = `map-token kind-${token.kind}`;
  if (token.show_name === false) {
    el.classList.add("is-name-hidden");
  }
  if (state.game_system === "dnd5e" && state.active_turn_token_id && token.id === state.active_turn_token_id) {
    el.classList.add("is-active-turn");
  }
  el.dataset.tokenId = token.id;
  el.style.width = `${getTokenWidthPercent(token.diameter_ft, state)}%`;
  el.style.setProperty("--token-color", token.color);
  positionTokenGpu(el, token.x, token.y);

  const disc = document.createElement("div");
  disc.className = "token-disc";
  disc.style.setProperty("--token-ink", window.getTokenInkColor(token.color));

  if (token.image) {
    const img = document.createElement("img");
    img.src = window.buildAssetUrl("tokens", token.image);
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

  // Indicatore salute privacy-safe (solo se configurato dal DM in D&D 5e)
  if (state.game_system === "dnd5e" && token.hp_display && token.hp_display !== "hidden") {
    if ((token.hp_display === "bar" || token.hp_display === "numbers") && typeof token.hp_ratio === "number") {
      const bar = document.createElement("div");
      bar.className = "token-hp-bar";
      const fill = document.createElement("div");
      fill.className = "token-hp-fill";
      const pct = Math.max(0, Math.min(100, Math.round(token.hp_ratio * 100)));
      fill.style.width = `${pct}%`;
      if (pct <= 25) fill.classList.add("is-critical");
      else if (pct <= 50) fill.classList.add("is-bloodied");
      bar.appendChild(fill);
      metaStack.appendChild(bar);

      if (token.hp_display === "numbers" && token.hp_current !== null && token.hp_max !== null) {
        const num = document.createElement("span");
        num.className = "token-hp-numbers";
        const tempTxt = token.hp_temp > 0 ? ` +${token.hp_temp}` : "";
        num.textContent = `${token.hp_current}/${token.hp_max}${tempTxt} PF`;
        metaStack.appendChild(num);
      }
    } else if (token.hp_display === "status" && token.hp_label) {
      const pill = document.createElement("span");
      pill.className = "token-hp-status-pill";
      if (token.hp_label === "Sanguinante") pill.classList.add("is-bloodied");
      else if (token.hp_label === "Critico" || token.hp_label === "A terra") pill.classList.add("is-critical");
      pill.textContent = token.hp_label;
      metaStack.appendChild(pill);
    }
  }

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

function getTokenContentSignature(token, state) {
  const isActiveTurn = Boolean(
    state.game_system === "dnd5e" && state.active_turn_token_id && token.id === state.active_turn_token_id,
  );
  return JSON.stringify([
    token.name,
    token.kind,
    token.color,
    token.icon || null,
    token.image || null,
    token.show_name !== false,
    token.statuses || [],
    token.hp_display || "hidden",
    token.hp_label || null,
    token.hp_ratio ?? null,
    token.hp_current ?? null,
    token.hp_max ?? null,
    token.hp_temp || 0,
    isActiveTurn,
  ]);
}

function reconcileTokens(state) {
  const tokens = state.tokens || [];
  const nextIds = new Set(tokens.map((t) => t.id));

  for (const [id, entry] of tokenNodes.entries()) {
    if (!nextIds.has(id)) {
      entry.el.remove();
      tokenNodes.delete(id);
    }
  }

  tokens.forEach((token) => {
    const contentSig = getTokenContentSignature(token, state);
    const widthPct = `${getTokenWidthPercent(token.diameter_ft, state)}%`;
    const existing = tokenNodes.get(token.id);

    if (!existing) {
      const el = buildTokenNode(token, state);
      tokenLayerEl.appendChild(el);
      tokenNodes.set(token.id, {
        el,
        contentSignature: contentSig,
        x: token.x,
        y: token.y,
      });
      return;
    }

    if (existing.contentSignature !== contentSig) {
      const replacement = buildTokenNode(token, state);
      existing.el.replaceWith(replacement);
      tokenNodes.set(token.id, {
        el: replacement,
        contentSignature: contentSig,
        x: token.x,
        y: token.y,
      });
      return;
    }

    existing.x = token.x;
    existing.y = token.y;
    existing.el.style.width = widthPct;
    positionTokenGpu(existing.el, token.x, token.y);
  });
}

function renderMasks(state) {
  const masks = state.masks || [];
  const sig = JSON.stringify(masks);
  if (sig === lastMasksSignature) {
    return;
  }
  lastMasksSignature = sig;
  maskLayerEl.innerHTML = "";

  masks.forEach((mask) => {
    maskLayerEl.appendChild(window.buildMaskElement(mask, false));
  });
}

/* --------------------------------------------------------------------------
   Flush rAF per aggiornamenti delta (token_move, prop_move, ruler_move)
   -------------------------------------------------------------------------- */

function flushPendingVisualUpdates() {
  rafScheduled = false;

  if (pendingTokenMoves.size > 0) {
    for (const [tokenId, pos] of pendingTokenMoves.entries()) {
      const entry = tokenNodes.get(tokenId);
      if (entry) {
        entry.x = pos.x;
        entry.y = pos.y;
        positionTokenGpu(entry.el, pos.x, pos.y);
      }
      if (lastState && Array.isArray(lastState.tokens)) {
        const target = lastState.tokens.find((t) => t.id === tokenId);
        if (target) {
          target.x = pos.x;
          target.y = pos.y;
        }
      }
    }
    pendingTokenMoves.clear();
  }

  if (pendingPropMoves.size > 0) {
    for (const [propId, pos] of pendingPropMoves.entries()) {
      const entry = propNodes.get(propId);
      if (entry) {
        entry.x = pos.x;
        entry.y = pos.y;
        positionPropGpu(entry.el, pos.x, pos.y, entry.rotation);
      }
      if (lastState && Array.isArray(lastState.props)) {
        const target = lastState.props.find((p) => p.id === propId);
        if (target) {
          target.x = pos.x;
          target.y = pos.y;
        }
      }
    }
    pendingPropMoves.clear();
  }

  if (pendingRulerUpdate !== null) {
    if (lastState) {
      lastState.ruler = pendingRulerUpdate.ruler;
      renderRuler(lastState);
    }
    pendingRulerUpdate = null;
  }
}

function scheduleVisualFlush() {
  if (!rafScheduled) {
    rafScheduled = true;
    window.requestAnimationFrame(flushPendingVisualUpdates);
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
    const targetSrc = window.buildAssetUrl("maps", state.combat_map);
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

  if (layoutChanged || frameWidth === 0 || frameHeight === 0) {
    lastCombatLayoutKey = layoutKey;
    fitMapFrame();
  }

  renderGridOverlay(state);
  reconcileProps(state);
  reconcileTokens(state);
  renderMasks(state);
  renderRuler(state, layoutChanged);
}

function renderState(state) {
  lastState = state;
  stageEl.dataset.mode = state.mode;
  stageEl.dataset.system = state.game_system || "daggerheart";
  document.title =
    state.game_system === "dnd5e"
      ? "D&D 5e — Schermo Giocatori"
      : "Daggerheart — Schermo Giocatori";

  renderNarrativeScene(state);
  renderCombatScene(state);
  renderFear(state);
  renderInitiative(state);
}

mapImageEl.addEventListener("load", () => {
  if (mapImageEl.naturalWidth > 0 && mapImageEl.naturalHeight > 0) {
    currentMapRatio = mapImageEl.naturalWidth / mapImageEl.naturalHeight;
    fitMapFrame();
    if (lastState && lastState.mode === "combat") {
      renderGridOverlay(lastState);
      reconcileProps(lastState);
      renderRuler(lastState, true);
    }
  }
});

window.addEventListener("resize", () => {
  if (lastState && lastState.mode === "combat") {
    fitMapFrame();
    renderGridOverlay(lastState);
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
      pendingTokenMoves.set(message.id, { x: message.x, y: message.y });
      scheduleVisualFlush();
      return;
    }
    if (message.type === "prop_move") {
      pendingPropMoves.set(message.id, { x: message.x, y: message.y });
      scheduleVisualFlush();
      return;
    }
    if (message.type === "ruler_move") {
      pendingRulerUpdate = { ruler: message.ruler };
      scheduleVisualFlush();
      return;
    }
    if (message.type === "state" && message.state) {
      pendingTokenMoves.clear();
      pendingPropMoves.clear();
      pendingRulerUpdate = null;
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
