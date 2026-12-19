/* ==========================================================================
   Catalogo condiviso di icone/disegni vettoriali SVG per Token e Oggetti/Ostacoli.
   Ogni icona scala nitidamente a qualsiasi dimensione senza sfocarsi.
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

  // Catalogo ostacoli e oggetti interagibili per la mappa combattimento
  const PROP_CATALOG = [
    {
      id: "wall",
      label: "Muro / Barriera",
      category: "obstacle",
      shape: "rect",
      color: "#64748b",
      width_ft: 15,
      height_ft: 2.5,
      inactiveLabel: "",
      activeLabel: "Distrutto",
      body: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 10h18"/><path d="M3 15h18"/><path d="M9 5v5"/><path d="M15 10v5"/><path d="M9 15v4"/>',
    },
    {
      id: "pillar",
      label: "Pilastro",
      category: "obstacle",
      shape: "circle",
      color: "#94a3b8",
      width_ft: 5,
      height_ft: 5,
      inactiveLabel: "",
      activeLabel: "Crollato",
      body: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
    },
    {
      id: "rock",
      label: "Roccia / Masso",
      category: "obstacle",
      shape: "circle",
      color: "#78716c",
      width_ft: 7,
      height_ft: 6,
      inactiveLabel: "",
      activeLabel: "Spostata",
      body: '<path d="M5 17 3 11l5-6h8l5 5-2 7H5z"/>',
    },
    {
      id: "tree",
      label: "Albero",
      category: "obstacle",
      shape: "circle",
      color: "#15803d",
      width_ft: 10,
      height_ft: 10,
      inactiveLabel: "",
      activeLabel: "Abbattuto",
      body: '<circle cx="12" cy="11" r="7"/><path d="M12 18v3"/><path d="M9 11l3-3 3 3"/>',
    },
    {
      id: "crate",
      label: "Cassa / Copertura",
      category: "obstacle",
      shape: "rect",
      color: "#a16207",
      width_ft: 5,
      height_ft: 5,
      inactiveLabel: "",
      activeLabel: "Rotta",
      body: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 4l16 16"/><path d="M20 4 4 20"/>',
    },
    {
      id: "water",
      label: "Acqua / Fossa",
      category: "obstacle",
      shape: "rect",
      color: "#0284c7",
      width_ft: 15,
      height_ft: 10,
      inactiveLabel: "",
      activeLabel: "Prosciugata",
      body: '<path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
    },
    {
      id: "door",
      label: "Porta",
      category: "interactive",
      shape: "rect",
      color: "#b45309",
      width_ft: 6,
      height_ft: 2.2,
      inactiveLabel: "Chiusa",
      activeLabel: "Aperta",
      body: '<rect x="5" y="3" width="14" height="18" rx="1"/><circle cx="15" cy="12" r="1.2" fill="currentColor"/>',
    },
    {
      id: "chest",
      label: "Forziere",
      category: "interactive",
      shape: "rect",
      color: "#d97706",
      width_ft: 4.5,
      height_ft: 3.5,
      inactiveLabel: "Chiuso",
      activeLabel: "Aperto",
      body: '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M3 12h18"/><path d="M10 12v2.5h4V12"/>',
    },
    {
      id: "lever",
      label: "Leva / Interruttore",
      category: "interactive",
      shape: "circle",
      color: "#ca8a04",
      width_ft: 3.5,
      height_ft: 3.5,
      inactiveLabel: "Spenta",
      activeLabel: "Attiva",
      body: '<path d="M6 19h12"/><path d="M12 19V8"/><circle cx="12" cy="6" r="2.5"/>',
    },
    {
      id: "trap",
      label: "Trappola",
      category: "interactive",
      shape: "circle",
      color: "#dc2626",
      width_ft: 5,
      height_ft: 5,
      inactiveLabel: "Armata",
      activeLabel: "Scattata",
      body: '<path d="M12 3 21 19H3L12 3z"/><path d="M12 9v5"/><circle cx="12" cy="16.5" r="0.9" fill="currentColor"/>',
    },
    {
      id: "fire",
      label: "Fuoco / Braciere",
      category: "interactive",
      shape: "circle",
      color: "#ea580c",
      width_ft: 5,
      height_ft: 5,
      inactiveLabel: "Spento",
      activeLabel: "Acceso",
      body: '<path d="M12 3c2 3.5 5.5 6 5.5 10.5a5.5 5.5 0 1 1-11 0c0-2.8 1.5-5 3-6.5 0 2 1 3 2 3 0-2.5 0-4.5.5-7z"/>',
    },
    {
      id: "portal",
      label: "Portale / Altare",
      category: "interactive",
      shape: "circle",
      color: "#9333ea",
      width_ft: 8,
      height_ft: 8,
      inactiveLabel: "Inattivo",
      activeLabel: "Attivo",
      body: '<circle cx="12" cy="12" r="8"/><path d="M12 6a6 6 0 0 1 0 12 4 4 0 0 1 0-8 2 2 0 0 1 0 4"/>',
    },
  ];

  const ICON_MAP = new Map(TOKEN_ICON_CATALOG.map((item) => [item.id, item]));
  const PROP_MAP = new Map(PROP_CATALOG.map((item) => [item.id, item]));

  function createTokenIconSvg(iconId, className = "token-icon-svg") {
    const entry = ICON_MAP.get(iconId);
    if (!entry) {
      return null;
    }
    const wrapper = document.createElement("span");
    wrapper.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="${className}" aria-hidden="true">${entry.body}</svg>`;
    return wrapper.firstElementChild;
  }

  function createPropIconSvg(propKind, className = "prop-icon-svg") {
    const entry = PROP_MAP.get(propKind);
    if (!entry) {
      return null;
    }
    const wrapper = document.createElement("span");
    wrapper.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${className}" aria-hidden="true">${entry.body}</svg>`;
    return wrapper.firstElementChild;
  }

  function getPropPreset(propKind) {
    return PROP_MAP.get(propKind) || PROP_CATALOG[0];
  }

  function getPropStateText(prop) {
    if (prop.state_label && prop.state_label.trim()) {
      return prop.state_label.trim();
    }
    const preset = PROP_MAP.get(prop.kind);
    if (!preset) {
      return "";
    }
    return prop.active ? preset.activeLabel : preset.inactiveLabel;
  }

  /**
   * Costruisce un URL valido per asset locali (supporta sia file in radice sia sottocartelle).
   */
  function buildAssetUrl(category, relativePath) {
    const encoded = String(relativePath || "")
      .split("/")
      .map((seg) => encodeURIComponent(seg))
      .join("/");
    return `/assets/${category}/${encoded}`;
  }

  /**
   * Estrae la sezione (nome sottocartella) o "" se l'asset è nella cartella radice Generali.
   */
  function getAssetSection(relativePath) {
    const idx = String(relativePath || "").indexOf("/");
    return idx === -1 ? "" : relativePath.slice(0, idx);
  }

  function getAssetBasename(relativePath) {
    const parts = String(relativePath || "").split("/");
    return parts[parts.length - 1] || relativePath;
  }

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

  const SVG_NS = "http://www.w3.org/2000/svg";

  const MASK_STYLES = [
    { id: "black", label: "Nero pieno" },
    { id: "fog", label: "Nebbia" },
    { id: "shadow", label: "Fumo / Ombra" },
    { id: "arcane", label: "Velo arcano" },
  ];

  const MASK_STYLE_MAP = new Map(MASK_STYLES.map((item) => [item.id, item.label]));

  function getMaskStyleLabel(styleId) {
    return MASK_STYLE_MAP.get(styleId) || "Nero pieno";
  }

  /**
   * Costruisce l'elemento DOM di un'area mascherata (rettangolare o poligonale spigolosa).
   * Condiviso tra Schermo Giocatori (/display), mappa GM e anteprima live GM.
   */
  function buildMaskElement(mask, interactive = false) {
    const styleId = MASK_STYLE_MAP.has(mask.style) ? mask.style : "black";
    const hasPoly = Array.isArray(mask.points) && mask.points.length >= 3;

    const x = Number(mask.x) || 0;
    const y = Number(mask.y) || 0;
    const w = Math.max(0.01, Number(mask.w) || 0.01);
    const h = Math.max(0.01, Number(mask.h) || 0.01);

    const el = document.createElement("div");
    el.className = `map-mask mask-style-${styleId}`;
    if (hasPoly) {
      el.classList.add("is-polygon");
    }
    if (interactive && mask.revealed) {
      el.classList.add("is-revealed");
    }
    el.style.left = `${x * 100}%`;
    el.style.top = `${y * 100}%`;
    el.style.width = `${w * 100}%`;
    el.style.height = `${h * 100}%`;

    const fillEl = document.createElement("div");
    fillEl.className = "map-mask-fill";

    let relPts = [
      [0, 0],
      [100, 0],
      [100, 100],
      [0, 100],
    ];
    let badgeX = 50;
    let badgeY = 50;

    if (hasPoly) {
      relPts = mask.points.map(([px, py]) => [
        Math.max(0, Math.min(100, ((px - x) / w) * 100)),
        Math.max(0, Math.min(100, ((py - y) / h) * 100)),
      ]);
      const polyCss = relPts.map(([rx, ry]) => `${rx.toFixed(2)}% ${ry.toFixed(2)}%`).join(", ");
      fillEl.style.clipPath = `polygon(${polyCss})`;

      // Posiziona l'etichetta GM al baricentro dei vertici (non tagliata dal clip-path)
      const sumX = relPts.reduce((acc, pt) => acc + pt[0], 0);
      const sumY = relPts.reduce((acc, pt) => acc + pt[1], 0);
      badgeX = Math.max(14, Math.min(86, sumX / relPts.length));
      badgeY = Math.max(14, Math.min(86, sumY / relPts.length));
    }

    el.appendChild(fillEl);

    if (interactive) {
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("class", "map-mask-outline");
      svg.setAttribute("viewBox", "0 0 100 100");
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("aria-hidden", "true");

      const poly = document.createElementNS(SVG_NS, "polygon");
      poly.setAttribute(
        "points",
        relPts.map(([rx, ry]) => `${rx.toFixed(2)},${ry.toFixed(2)}`).join(" "),
      );
      poly.setAttribute("vector-effect", "non-scaling-stroke");
      svg.appendChild(poly);
      el.appendChild(svg);

      const badge = document.createElement("span");
      badge.className = "mask-gm-badge";
      badge.style.left = `${badgeX.toFixed(1)}%`;
      badge.style.top = `${badgeY.toFixed(1)}%`;
      const styleNote = styleId !== "black" ? ` · ${getMaskStyleLabel(styleId)}` : "";
      badge.textContent = `${mask.revealed ? "Rivelata" : "Coperto"} · ${mask.name}${styleNote}`;
      el.appendChild(badge);
    }

    return el;
  }

  global.TOKEN_ICON_CATALOG = TOKEN_ICON_CATALOG;
  global.PROP_CATALOG = PROP_CATALOG;
  global.MASK_STYLES = MASK_STYLES;
  global.createTokenIconSvg = createTokenIconSvg;
  global.createPropIconSvg = createPropIconSvg;
  global.getPropPreset = getPropPreset;
  global.getPropStateText = getPropStateText;
  global.getMaskStyleLabel = getMaskStyleLabel;
  global.buildMaskElement = buildMaskElement;
  global.buildAssetUrl = buildAssetUrl;
  global.getAssetSection = getAssetSection;
  global.getAssetBasename = getAssetBasename;
  global.getTokenInkColor = getTokenInkColor;
})(window);
