/* ==========================================================================
   Console Master (/gm)
   Invia i comandi alle API Python, scansiona gli asset e riflette lo stato live.
   ========================================================================== */

const wsStatusEl = document.getElementById("ws-status");
const displayCountEl = document.getElementById("display-count");
const gmFearValueEl = document.getElementById("gm-fear-value");
const fearDirectInputEl = document.getElementById("fear-direct-input");
const fearVisibleToggleEl = document.getElementById("fear-visible-toggle");
const fearPipsToggleEl = document.getElementById("fear-pips-toggle");

const previewStageEl = document.getElementById("gm-preview");
const previewModeBadgeEl = document.getElementById("preview-mode-badge");
const previewSceneImageEl = document.getElementById("preview-scene-image");
const previewSceneNoteEl = document.getElementById("preview-scene-note");
const previewFearWidgetEl = document.getElementById("preview-fear-widget");
const previewFearNumberEl = document.getElementById("preview-fear-number");
const previewFearPipsEl = document.getElementById("preview-fear-pips");

const backgroundsGridEl = document.getElementById("backgrounds-grid");
const modeButtons = document.querySelectorAll(".mode-btn");
const sizeButtons = document.querySelectorAll(".size-btn");

const MODE_LABELS = {
  fear: "Solo Paura",
  narrative: "Sfondo Narrativo",
  combat: "Mappa Combattimento",
};

const MAX_VISIBLE_PIPS = 12;

// Stato locale mantenuto per ridisegnare correttamente la griglia asset
let currentState = null;
let currentAssets = { backgrounds: [], maps: [], tokens: [] };
let lastAssetsSignature = "";

/**
 * Invia una richiesta JSON alle API Python.
 */
async function sendApi(url, method, body) {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    console.error(`Errore API ${method} ${url}:`, response.status);
  }
}

/**
 * Scarica l'elenco aggiornato dei file locali (backgrounds, maps, tokens).
 */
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
    }
  } catch (err) {
    console.error("Impossibile aggiornare elenco file:", err);
  }
}

/**
 * Costruisce la griglia di selezione degli sfondi narrativi.
 */
function renderBackgroundsGrid() {
  backgroundsGridEl.innerHTML = "";
  const activeBackground = currentState ? currentState.background : null;

  // Prima tessera: sfondo neutro scuro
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

  // Tessere per ogni immagine trovata in assets/backgrounds/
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
    hint.textContent = "Nessuna immagine trovata in assets/backgrounds/. Copia qui i tuoi file PNG, JPG o WEBP.";
    backgroundsGridEl.appendChild(hint);
  }
}

/**
 * Disegna i segnalini dei Punti Paura nell'anteprima live.
 */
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

/**
 * Aggiorna tutti i controlli della Console Master e l'anteprima live dei giocatori.
 */
function renderState(state, meta) {
  currentState = state;

  if (meta && typeof meta.display_clients === "number") {
    displayCountEl.textContent = `Display: ${meta.display_clients}`;
    displayCountEl.classList.toggle("status-online", meta.display_clients > 0);
  }

  // Evidenzia la modalità attiva
  modeButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.mode === state.mode);
  });

  // Aggiorna controlli Punti Paura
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

  // Aggiorna selezione nella griglia sfondi
  renderBackgroundsGrid();

  // Aggiorna anteprima live fedele allo schermo giocatori
  previewStageEl.dataset.mode = state.mode;
  previewModeBadgeEl.textContent = MODE_LABELS[state.mode] || state.mode;
  previewFearNumberEl.textContent = String(fear.count);
  previewFearWidgetEl.classList.toggle("is-hidden", !fear.visible);
  renderPreviewPips(fear.count, fear.show_pips);

  if (state.mode === "narrative" && state.background) {
    const src = `/assets/backgrounds/${encodeURIComponent(state.background)}`;
    if (previewSceneImageEl.getAttribute("src") !== src) {
      previewSceneImageEl.src = src;
    }
    previewSceneImageEl.classList.remove("is-hidden");
    previewSceneNoteEl.textContent = "";
  } else {
    previewSceneImageEl.classList.add("is-hidden");
    previewSceneImageEl.removeAttribute("src");
    if (state.mode === "fear") {
      previewSceneNoteEl.textContent = fear.visible ? "" : "Schermo oscurato (Paura nascosta)";
    } else if (state.mode === "narrative") {
      previewSceneNoteEl.textContent = "Sfondo neutro scuro";
    } else {
      previewSceneNoteEl.textContent = state.combat_map
        ? `Mappa: ${state.combat_map}`
        : "Area combattimento neutra";
    }
  }
}

/* --------------------------------------------------------------------------
   Collegamento eventi dei pulsanti e controlli
   -------------------------------------------------------------------------- */

document.getElementById("refresh-assets-btn").addEventListener("click", () => {
  refreshAssets(true);
});

document.getElementById("show-narrative-btn").addEventListener("click", () => {
  sendApi("/api/mode", "PUT", { mode: "narrative" });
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
    const clamped = Math.max(0, Math.min(99, parsed));
    sendApi("/api/fear", "PATCH", { count: clamped });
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
// Controllo leggero ogni 5 secondi per rilevare nuovi file senza riavviare il server
window.setInterval(() => refreshAssets(false), 5000);
