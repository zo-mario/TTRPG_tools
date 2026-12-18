/* ==========================================================================
   Console Master (/gm)
   Gestisce comandi REST, scansione asset, mappa interattiva e anteprima live.
   ========================================================================== */

// --- Riferimenti elementi barra superiore e Punti Paura ---
const wsStatusEl = document.getElementById("ws-status");
const displayCountEl = document.getElementById("display-count");
const gmFearValueEl = document.getElementById("gm-fear-value");
const fearDirectInputEl = document.getElementById("fear-direct-input");
const fearVisibleToggleEl = document.getElementById("fear-visible-toggle");
const fearPipsToggleEl = document.getElementById("fear-pips-toggle");

// --- Riferimenti anteprima live giocatori ---
const previewStageEl = document.getElementById("gm-preview");
const previewModeBadgeEl = document.getElementById("preview-mode-badge");
const previewBgImageEl = document.getElementById("preview-bg-image");
const previewMapFrameEl = document.getElementById("preview-map-frame");
const previewMapImageEl = document.getElementById("preview-map-image");
const previewTokenLayerEl = document.getElementById("preview-token-layer");
const previewSceneNoteEl = document.getElementById("preview-scene-note");
const previewFearWidgetEl = document.getElementById("preview-fear-widget");
const previewFearNumberEl = document.getElementById("preview-fear-number");
const previewFearPipsEl = document.getElementById("preview-fear-pips");

// --- Riferimenti sfondi narrativi, mappa e token ---
const backgroundsGridEl = document.getElementById("backgrounds-grid");
const mapSelectEl = document.getElementById("map-select");
const gmMapStageEl = document.getElementById("gm-map-stage");
const gmMapFrameEl = document.getElementById("gm-map-frame");
const gmMapImageEl = document.getElementById("gm-map-image");
const gmTokenLayerEl = document.getElementById("gm-token-layer");

const tokenCreateFormEl = document.getElementById("token-create-form");
const tokenNameInputEl = document.getElementById("token-name-input");
const tokenKindSelectEl = document.getElementById("token-kind-select");
const tokenColorInputEl = document.getElementById("token-color-input");
const tokenSizeSelectEl = document.getElementById("token-size-select");
const tokenImageSelectEl = document.getElementById("token-image-select");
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

// Stato locale della Console Master
let currentState = null;
let currentAssets = { backgrounds: [], maps: [], tokens: [] };
let lastAssetsSignature = "";
let selectedTokenId = null;
let gmMapRatio = DEFAULT_MAP_RATIO;
let draggingState = null; // { tokenId, el, lastSentAt, moved }

/* --------------------------------------------------------------------------
   Funzioni di utilità generali
   -------------------------------------------------------------------------- */

/**
 * Invia una richiesta JSON alle API Python del backend.
 */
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
 * Limita un numero nell'intervallo [0.0, 1.0] per coordinate normalizzate sicure.
 */
function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

/**
 * Ricava 1-2 iniziali leggibili dal nome di un token testuale.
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
 * Ridimensiona una cornice mappa (.map-frame) esattamente alle proporzioni
 * dell'immagine corrente, così (x, y) in [0.0, 1.0] corrisponde allo stesso
 * punto sia sul monitor del Master sia su quello dei giocatori.
 */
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
      renderTokenImageSelect();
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

function renderTokenImageSelect() {
  const prevValue = tokenImageSelectEl.value;
  tokenImageSelectEl.innerHTML = "";

  const noneOpt = document.createElement("option");
  noneOpt.value = "";
  noneOpt.textContent = "Solo colore e nome";
  tokenImageSelectEl.appendChild(noneOpt);

  currentAssets.tokens.forEach((filename) => {
    const opt = document.createElement("option");
    opt.value = filename;
    opt.textContent = filename;
    tokenImageSelectEl.appendChild(opt);
  });

  if (currentAssets.tokens.includes(prevValue)) {
    tokenImageSelectEl.value = prevValue;
  }
}

/* --------------------------------------------------------------------------
   Rendering Token sulla mappa del Master e nell'anteprima live giocatori
   -------------------------------------------------------------------------- */

/**
 * Crea l'elemento DOM di un singolo token.
 * Se interactive = true abilita selezione, drag-and-drop e indicazione "Nascosto".
 */
function buildTokenElement(token, interactive) {
  const el = document.createElement("div");
  el.className = `map-token kind-${token.kind}`;
  el.dataset.tokenId = token.id;
  el.style.left = `${token.x * 100}%`;
  el.style.top = `${token.y * 100}%`;
  el.style.width = `${token.size * 100}%`;
  el.style.setProperty("--token-color", token.color);

  if (interactive) {
    el.classList.toggle("is-selected", token.id === selectedTokenId);
    el.classList.toggle("is-hidden-gm", !token.visible);
  }

  const disc = document.createElement("div");
  disc.className = "token-disc";

  if (token.image) {
    const img = document.createElement("img");
    img.src = `/assets/tokens/${encodeURIComponent(token.image)}`;
    img.alt = token.name;
    img.draggable = false;
    disc.appendChild(img);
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

  const label = document.createElement("span");
  label.className = "token-name-tag";
  label.textContent = token.name;
  el.appendChild(label);

  if (interactive) {
    attachTokenDragHandlers(el, token.id);
  }

  return el;
}

/**
 * Abilita il trascinamento fluido (Pointer Events) con invio di coordinate
 * normalizzate (0.0 - 1.0) al backend Python.
 */
function attachTokenDragHandlers(el, tokenId) {
  el.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
    event.preventDefault();

    selectedTokenId = tokenId;
    highlightSelectedToken();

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

    // Aggiorna subito la posizione visiva per un trascinamento reattivo
    el.style.left = `${normX * 100}%`;
    el.style.top = `${normY * 100}%`;

    // Sincronizza in tempo reale con un piccolo limite di frequenza (~80 ms)
    const now = performance.now();
    if (draggingState.moved && now - draggingState.lastSentAt > 80) {
      draggingState.lastSentAt = now;
      sendApi(`/api/tokens/${encodeURIComponent(tokenId)}`, "PATCH", {
        x: Number(normX.toFixed(4)),
        y: Number(normY.toFixed(4)),
      });
    }
  });

  const finishDrag = () => {
    if (!draggingState || draggingState.tokenId !== tokenId) {
      return;
    }
    const { moved, lastX, lastY } = draggingState;
    el.classList.remove("is-dragging");
    draggingState = null;

    // Invia sempre la posizione finale esatta al termine del trascinamento
    if (moved && lastX !== null && lastY !== null) {
      sendApi(`/api/tokens/${encodeURIComponent(tokenId)}`, "PATCH", {
        x: Number(lastX.toFixed(4)),
        y: Number(lastY.toFixed(4)),
      });
    }
  };

  el.addEventListener("pointerup", finishDrag);
  el.addEventListener("pointercancel", finishDrag);
}

/**
 * Evidenzia il token selezionato sia sulla mappa sia nella lista laterale.
 */
function highlightSelectedToken() {
  gmTokenLayerEl.querySelectorAll(".map-token").forEach((node) => {
    node.classList.toggle("is-selected", node.dataset.tokenId === selectedTokenId);
  });
  tokenListEl.querySelectorAll(".token-row").forEach((node) => {
    node.classList.toggle("is-selected", node.dataset.tokenId === selectedTokenId);
  });
}

function renderGmCombatBoard(state) {
  // Aggiorna l'immagine della mappa nell'editor GM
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

  // Non ricreare i nodi DOM mentre l'utente sta trascinando un token
  if (!draggingState) {
    gmTokenLayerEl.innerHTML = "";
    (state.tokens || []).forEach((token) => {
      gmTokenLayerEl.appendChild(buildTokenElement(token, true));
    });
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

    const name = document.createElement("span");
    name.className = "token-row-name";
    name.textContent = token.name;

    const kindTag = document.createElement("span");
    kindTag.className = `token-kind-tag kind-${token.kind}`;
    kindTag.textContent = token.kind === "pg" ? "PG" : "Nemico";

    info.appendChild(swatch);
    info.appendChild(name);
    info.appendChild(kindTag);

    const actions = document.createElement("div");
    actions.className = "token-row-actions";

    const visBtn = document.createElement("button");
    visBtn.type = "button";
    visBtn.className = token.visible ? "btn btn-sm btn-secondary" : "btn btn-sm btn-vis-hidden";
    visBtn.textContent = token.visible ? "Visibile" : "Nascosto";
    visBtn.title = "Mostra o nascondi questo token sullo schermo giocatori";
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

    actions.appendChild(visBtn);
    actions.appendChild(delBtn);

    row.appendChild(info);
    row.appendChild(actions);

    row.addEventListener("click", () => {
      selectedTokenId = selectedTokenId === token.id ? null : token.id;
      highlightSelectedToken();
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

  // Ripristina i layer dell'anteprima
  previewBgImageEl.classList.add("is-hidden");
  previewMapFrameEl.classList.add("is-hidden");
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

  // Modalità combattimento nell'anteprima: mostra SOLO i token visibili ai giocatori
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
}

function renderState(state, meta) {
  currentState = state;

  // Se il token selezionato è stato eliminato, azzera la selezione
  if (selectedTokenId && !(state.tokens || []).some((t) => t.id === selectedTokenId)) {
    selectedTokenId = null;
  }

  if (meta && typeof meta.display_clients === "number") {
    displayCountEl.textContent = `Display: ${meta.display_clients}`;
    displayCountEl.classList.toggle("status-online", meta.display_clients > 0);
  }

  // Modalità attiva
  modeButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.mode === state.mode);
  });

  // Controlli Punti Paura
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

  // Sfondi, Mappa, Token e Anteprima
  renderBackgroundsGrid();
  renderMapSelect();
  renderGmCombatBoard(state);
  renderTokenList(state.tokens || []);
  renderPlayerPreview(state);
}

/* --------------------------------------------------------------------------
   Collegamento eventi UI della Console Master
   -------------------------------------------------------------------------- */

// Schede di lavoro della colonna destra (Combattimento / Narrativa)
workspaceTabs.forEach((tabBtn) => {
  tabBtn.addEventListener("click", () => {
    const target = tabBtn.dataset.tab;
    workspaceTabs.forEach((b) => b.classList.toggle("is-active", b === tabBtn));
    document.getElementById("tab-combat").classList.toggle("is-hidden", target !== "combat");
    document.getElementById("tab-narrative").classList.toggle("is-hidden", target !== "narrative");
    if (target === "combat") {
      fitFrameToContainer(gmMapStageEl, gmMapFrameEl, gmMapRatio);
    }
  });
});

document.getElementById("refresh-assets-btn").addEventListener("click", () => {
  refreshAssets(true);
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

// Controlli Punti Paura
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

// Selezione mappa di combattimento
mapSelectEl.addEventListener("change", () => {
  const value = mapSelectEl.value || null;
  sendApi("/api/map", "PUT", { combat_map: value });
});

// Clic sulla mappa per spostare rapidamente il token attualmente selezionato
gmMapFrameEl.addEventListener("click", (event) => {
  if (!selectedTokenId || draggingState) {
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

// Cambio colore automatico predefinito quando si cambia tipo PG / Nemico
tokenKindSelectEl.addEventListener("change", () => {
  tokenColorInputEl.value = DEFAULT_KIND_COLORS[tokenKindSelectEl.value] || "#38bdf8";
});

// Creazione nuovo token
tokenCreateFormEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = tokenNameInputEl.value.trim();
  if (!name) {
    return;
  }

  // Piccola variazione casuale attorno al centro per evitare sovrapposizioni esatte
  const offsetX = (Math.random() - 0.5) * 0.14;
  const offsetY = (Math.random() - 0.5) * 0.14;

  const payload = {
    name,
    kind: tokenKindSelectEl.value,
    color: tokenColorInputEl.value,
    image: tokenImageSelectEl.value || null,
    size: Number.parseFloat(tokenSizeSelectEl.value) || 0.065,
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

// Rimozione di tutti i token sulla mappa
document.getElementById("clear-tokens-btn").addEventListener("click", () => {
  if (!currentState || !currentState.tokens || currentState.tokens.length === 0) {
    return;
  }
  if (window.confirm("Rimuovere tutti i token dalla mappa?")) {
    selectedTokenId = null;
    sendApi("/api/tokens", "DELETE");
  }
});

// Ricalcola le dimensioni della cornice mappa quando l'immagine si carica o la finestra cambia
gmMapImageEl.addEventListener("load", () => {
  if (gmMapImageEl.naturalWidth > 0 && gmMapImageEl.naturalHeight > 0) {
    gmMapRatio = gmMapImageEl.naturalWidth / gmMapImageEl.naturalHeight;
    fitFrameToContainer(gmMapStageEl, gmMapFrameEl, gmMapRatio);
    if (currentState && currentState.mode === "combat") {
      fitFrameToContainer(previewStageEl, previewMapFrameEl, gmMapRatio);
    }
  }
});

window.addEventListener("resize", () => {
  fitFrameToContainer(gmMapStageEl, gmMapFrameEl, gmMapRatio);
  if (currentState && currentState.mode === "combat") {
    fitFrameToContainer(previewStageEl, previewMapFrameEl, gmMapRatio);
  }
});

/* --------------------------------------------------------------------------
   Connessione WebSocket + rilevamento automatico dei nuovi file asset
   -------------------------------------------------------------------------- */

function connectWebSocket() {
  const protocol = window.location.protocol === "https:" ? "wss" : "ws";
  const ws = new WebSocket(`${protocol}://${window.location.host}/ws?role=gm`);

  ws.addEventListener("open", () => {
    wsStatusEl.textContent = "Connesso";
    wsStatusEl.classList.remove("status-offline");
    wsStatusEl.classList.add("status-online");
  });

  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.type === "state" && message.state) {
      renderState(message.state, message.meta);
    }
  });

  ws.addEventListener("close", () => {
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
refreshAssets(true);
window.setInterval(() => refreshAssets(false), 5000);
