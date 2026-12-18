/* ==========================================================================
   Schermo Giocatori (/display)
   Riceve gli aggiornamenti di stato via WebSocket e aggiorna la vista live.
   ========================================================================== */

const stageEl = document.getElementById("display-stage");
const narrativeLayerEl = document.getElementById("display-narrative-layer");
const bgImageEl = document.getElementById("display-bg-image");
const combatLayerEl = document.getElementById("display-combat-layer");
const mapFrameEl = document.getElementById("display-map-frame");
const mapImageEl = document.getElementById("display-map-image");
const tokenLayerEl = document.getElementById("display-token-layer");

const fearWidgetEl = document.getElementById("display-fear-widget");
const fearNumberEl = document.getElementById("display-fear-number");
const fearPipsEl = document.getElementById("display-fear-pips");

const MAX_VISIBLE_PIPS = 12;
const DEFAULT_MAP_RATIO = 16 / 9;

let currentMapRatio = DEFAULT_MAP_RATIO;
let lastState = null;

/**
 * Calcola il rettangolo esatto della mappa all'interno dello schermo giocatori
 * mantenendo le proporzioni. Così le coordinate normalizzate (0.0 - 1.0) dei
 * token restano perfettamente allineate su qualunque risoluzione.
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

/**
 * Ricava 1-2 iniziali leggibili dal nome di un token privo di immagine.
 */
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

/**
 * Disegna i segnalini (pallini) dei Punti Paura in modo discreto e ordinato.
 */
function renderFearPips(container, count, showPips) {
  container.innerHTML = "";
  container.classList.toggle("is-hidden", !showPips || count <= 0);
  if (!showPips || count <= 0) {
    return;
  }

  const visibleCount = Math.min(count, MAX_VISIBLE_PIPS);
  for (let i = 0; i < visibleCount; i += 1) {
    const pip = document.createElement("span");
    pip.className = "fear-pip";
    container.appendChild(pip);
  }

  if (count > MAX_VISIBLE_PIPS) {
    const extra = document.createElement("span");
    extra.className = "fear-pip-extra";
    extra.textContent = `+${count - MAX_VISIBLE_PIPS}`;
    container.appendChild(extra);
  }
}

/**
 * Aggiorna lo sfondo narrativo a tutto schermo mantenendo le proporzioni.
 */
function renderNarrativeScene(state) {
  const isNarrative = state.mode === "narrative";
  narrativeLayerEl.classList.toggle("is-hidden", !isNarrative);

  if (!isNarrative || !state.background) {
    bgImageEl.classList.add("is-hidden");
    bgImageEl.removeAttribute("src");
    return;
  }

  const targetSrc = `/assets/backgrounds/${encodeURIComponent(state.background)}`;
  if (bgImageEl.getAttribute("src") !== targetSrc) {
    bgImageEl.src = targetSrc;
  }
  bgImageEl.classList.remove("is-hidden");
}

/**
 * Disegna i soli token visibili (già filtrati dal backend Python) sopra la mappa.
 */
function renderTokens(tokens) {
  tokenLayerEl.innerHTML = "";

  tokens.forEach((token) => {
    const el = document.createElement("div");
    el.className = `map-token kind-${token.kind}`;
    el.style.left = `${token.x * 100}%`;
    el.style.top = `${token.y * 100}%`;
    el.style.width = `${token.size * 100}%`;
    el.style.setProperty("--token-color", token.color);

    const disc = document.createElement("div");
    disc.className = "token-disc";

    if (token.image) {
      const img = document.createElement("img");
      img.src = `/assets/tokens/${encodeURIComponent(token.image)}`;
      img.alt = token.name;
      disc.appendChild(img);
    } else {
      const initials = document.createElement("span");
      initials.className = "token-initials";
      initials.textContent = getInitials(token.name);
      disc.appendChild(initials);
    }

    const label = document.createElement("span");
    label.className = "token-name-tag";
    label.textContent = token.name;

    el.appendChild(disc);
    el.appendChild(label);
    tokenLayerEl.appendChild(el);
  });
}

/**
 * Aggiorna la mappa di combattimento e i token visibili ai giocatori.
 */
function renderCombatScene(state) {
  const isCombat = state.mode === "combat";
  combatLayerEl.classList.toggle("is-hidden", !isCombat);
  if (!isCombat) {
    return;
  }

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
    mapImageEl.removeAttribute("src");
    currentMapRatio = DEFAULT_MAP_RATIO;
  }

  fitMapFrame();
  renderTokens(state.tokens || []);
}

/**
 * Applica lo stato completo ricevuto dal backend Python allo schermo giocatori.
 */
function renderState(state) {
  lastState = state;
  stageEl.dataset.mode = state.mode;

  renderNarrativeScene(state);
  renderCombatScene(state);

  // Aggiorna valore, dimensione, visibilità e segnalini dei Punti Paura
  const fear = state.fear;
  fearNumberEl.textContent = String(fear.count);
  fearWidgetEl.classList.toggle("is-hidden", !fear.visible);
  fearWidgetEl.classList.remove("fear-size-sm", "fear-size-md", "fear-size-lg");
  fearWidgetEl.classList.add(`fear-size-${fear.size}`);
  renderFearPips(fearPipsEl, fear.count, fear.show_pips);
}

// Quando l'immagine della mappa termina il caricamento, adatta subito il riquadro
mapImageEl.addEventListener("load", () => {
  if (mapImageEl.naturalWidth > 0 && mapImageEl.naturalHeight > 0) {
    currentMapRatio = mapImageEl.naturalWidth / mapImageEl.naturalHeight;
    fitMapFrame();
  }
});

// Adatta la mappa se la finestra viene ridimensionata o messa a schermo intero (F11)
window.addEventListener("resize", () => {
  if (lastState && lastState.mode === "combat") {
    fitMapFrame();
  }
});

/**
 * Apre la connessione WebSocket verso il server locale con riconnessione automatica.
 */
function connectWebSocket() {
  const protocol = window.location.protocol === "https:" ? "wss" : "ws";
  const ws = new WebSocket(`${protocol}://${window.location.host}/ws?role=display`);

  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.type === "state" && message.state) {
      renderState(message.state);
    }
  });

  ws.addEventListener("close", () => {
    window.setTimeout(connectWebSocket, 1500);
  });

  ws.addEventListener("error", () => {
    ws.close();
  });
}

connectWebSocket();
