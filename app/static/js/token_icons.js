/* ==========================================================================
   Catalogo condiviso di icone/disegni vettoriali SVG per i token.
   Ogni icona scala nitidamente a qualsiasi dimensione di token senza sfocarsi.
   ========================================================================== */

(function initTokenIcons(global) {
  const TOKEN_ICON_CATALOG = [
    {
      id: "sword",
      label: "Spada (Guerriero)",
      body: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/>',
    },
    {
      id: "shield",
      label: "Scudo (Guardiano)",
      body: '<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z"/><path d="M12 7v10"/>',
    },
    {
      id: "bow",
      label: "Arco (Ranger)",
      body: '<path d="M6 4c8 1 13 6 14 14"/><path d="M6 4l14 14"/><path d="M10 14L20 4"/><path d="M16 4h4v4"/>',
    },
    {
      id: "wand",
      label: "Magia (Mago / Stregone)",
      body: '<path d="M4 20 15 9"/><path d="M15 4v2"/><path d="M15 12v2"/><path d="M10 9h2"/><path d="M18 9h2"/><path d="M18.5 5.5 17 7"/><path d="M11.5 5.5 13 7"/>',
    },
    {
      id: "dagger",
      label: "Pugnale (Ladro)",
      body: '<path d="M19 5l-9 9"/><path d="M19 5l-5 1-5 5 4 4 5-5 1-5z"/><path d="M7 13l4 4"/><path d="M5 19l3-3"/>',
    },
    {
      id: "lute",
      label: "Bardo (Musica)",
      body: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    },
    {
      id: "leaf",
      label: "Foglia (Druido)",
      body: '<path d="M19 5c-9 0-14 5-14 14 9 0 14-5 14-14z"/><path d="M5 19c3-3 6-6 10-10"/>',
    },
    {
      id: "sun",
      label: "Sole (Serafino / Luce)",
      body: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3"/><path d="M12 19v3"/><path d="M2 12h3"/><path d="M19 12h3"/><path d="M4.9 4.9l2.1 2.1"/><path d="M17 17l2.1 2.1"/><path d="M19.1 4.9 17 7"/><path d="M7 17l-2.1 2.1"/>',
    },
    {
      id: "skull",
      label: "Teschio (Non-morto / Nemico)",
      body: '<path d="M6 15v-3a6 6 0 1 1 12 0v3l-2 2v3H8v-3l-2-2z"/><circle cx="9.5" cy="12" r="1.2" fill="currentColor"/><circle cx="14.5" cy="12" r="1.2" fill="currentColor"/><path d="M10.5 17v3"/><path d="M13.5 17v3"/>',
    },
    {
      id: "dragon",
      label: "Fiamma / Drago",
      body: '<path d="M12 2c2 3.5 6 6 6 11a6 6 0 1 1-12 0c0-3 1.5-5.5 3-7 0 2 1 3 2 3 0-3 0-5 1-7z"/>',
    },
    {
      id: "claw",
      label: "Artigli (Bestia)",
      body: '<path d="M6 5c2 4 3 9 2 14"/><path d="M12 4c1 5 1 10 0 16"/><path d="M18 5c-2 4-3 9-2 14"/>',
    },
    {
      id: "spider",
      label: "Ragno (Mostro)",
      body: '<circle cx="12" cy="13" r="3.5"/><circle cx="12" cy="7.5" r="2"/><path d="M8.5 11 4 8"/><path d="M8.5 13 3.5 13"/><path d="M9 15 4.5 18"/><path d="M15.5 11 20 8"/><path d="M15.5 13 20.5 13"/><path d="M15 15 19.5 18"/>',
    },
    {
      id: "ghost",
      label: "Spettro (Ombra)",
      body: '<path d="M6 20V11a6 6 0 1 1 12 0v9l-3-2-3 2-3-2-3 2z"/><circle cx="9.5" cy="11" r="1" fill="currentColor"/><circle cx="14.5" cy="11" r="1" fill="currentColor"/>',
    },
    {
      id: "crown",
      label: "Corona (Boss / Capo)",
      body: '<path d="M3 18h18l-2-10-4.5 4L12 6l-2.5 6L5 8l-2 10z"/>',
    },
    {
      id: "axe",
      label: "Ascia (Bruto / Bandito)",
      body: '<path d="M12 4v17"/><path d="M12 6c3.5 0 6.5 1.5 8 4-1.5 2.5-4.5 4-8 4"/><path d="M12 6c-3.5 0-6.5 1.5-8 4 1.5 2.5 4.5 4 8 4"/>',
    },
    {
      id: "eye",
      label: "Occhio (Aberrazione / Vedetta)",
      body: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.8"/>',
    },
    {
      id: "campfire",
      label: "Falò / Pericolo",
      body: '<path d="M12 4c2 2.5 3.5 4.5 3.5 7a3.5 3.5 0 1 1-7 0c0-2.5 1.5-4.5 3.5-7z"/><path d="M5 19l14-4"/><path d="M5 15l14 4"/>',
    },
    {
      id: "chest",
      label: "Forziere (Obiettivo)",
      body: '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M3 12h18"/><path d="M10 12v2.5h4V12"/>',
    },
    {
      id: "star",
      label: "Stella (Alleato / Effetto)",
      body: '<path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 3z"/>',
    },
    {
      id: "tower",
      label: "Torre (Struttura / Trappola)",
      body: '<path d="M6 20h12"/><path d="M8 20V8h8v12"/><path d="M7 8V4h2.5v2h5V4H17v4"/><path d="M11 20v-4h2v4"/>',
    },
  ];

  const ICON_MAP = new Map(TOKEN_ICON_CATALOG.map((item) => [item.id, item]));

  /**
   * Restituisce un elemento <svg> nitido per l'icona richiesta (o null se assente).
   */
  function createTokenIconSvg(iconId, className = "token-icon-svg") {
    const entry = ICON_MAP.get(iconId);
    if (!entry) {
      return null;
    }
    const wrapper = document.createElement("span");
    wrapper.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="${className}" aria-hidden="true">${entry.body}</svg>`;
    return wrapper.firstElementChild;
  }

  /**
   * Sceglie automaticamente testo/icona scura o chiara in base alla luminosità
   * del colore di sfondo del token, così il contrasto resta sempre elevato.
   */
  function getTokenInkColor(hexColor) {
    if (!hexColor || !/^#[0-9a-fA-F]{6}$/.test(hexColor)) {
      return "#090b10";
    }
    const r = Number.parseInt(hexColor.slice(1, 3), 16);
    const g = Number.parseInt(hexColor.slice(3, 5), 16);
    const b = Number.parseInt(hexColor.slice(5, 7), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance < 0.45 ? "#f8fafc" : "#090b10";
  }

  global.TOKEN_ICON_CATALOG = TOKEN_ICON_CATALOG;
  global.createTokenIconSvg = createTokenIconSvg;
  global.getTokenInkColor = getTokenInkColor;
})(window);
