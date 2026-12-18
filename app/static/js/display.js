/* ==========================================================================
   Schermo Giocatori (/display)
   Riceve gli aggiornamenti di stato via WebSocket e aggiorna la vista live.
   ========================================================================== */

const stageEl = document.getElementById("display-stage");
const bgImageEl = document.getElementById("display-bg-image");
const fearWidgetEl = document.getElementById("display-fear-widget");
const fearNumberEl = document.getElementById("display-fear-number");
const fearPipsEl = document.getElementById("display-fear-pips");

// Numero massimo di segnalini individuali prima di mostrare "+N"
const MAX_VISIBLE_PIPS = 12;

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
  const shouldShow = state.mode === "narrative" && Boolean(state.background);
  if (!shouldShow) {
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
 * Applica lo stato completo ricevuto dal backend Python allo schermo giocatori.
 */
function renderState(state) {
  stageEl.dataset.mode = state.mode;

  // Aggiorna la scena narrativa
  renderNarrativeScene(state);

  // Aggiorna valore, dimensione, visibilità e segnalini dei Punti Paura
  const fear = state.fear;
  fearNumberEl.textContent = String(fear.count);
  fearWidgetEl.classList.toggle("is-hidden", !fear.visible);
  fearWidgetEl.classList.remove("fear-size-sm", "fear-size-md", "fear-size-lg");
  fearWidgetEl.classList.add(`fear-size-${fear.size}`);
  renderFearPips(fearPipsEl, fear.count, fear.show_pips);
}

/**
 * Apre la connessione WebSocket verso il server locale e si riconnette
 * automaticamente se il server viene riavviato.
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
