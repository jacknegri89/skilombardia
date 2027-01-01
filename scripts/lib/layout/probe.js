/** Misure eseguite dentro la pagina. Ogni funzione restituisce l'elenco dei difetti, vuoto se tutto si legge. */
(() => {
  const IGNORED = ".sr-only, svg, canvas, select, option, script, style, noscript, .model-label, [data-m=strip]";
  /** Metà dell'altezza delle maiuscole rispetto al corpo: la riga è più alta delle lettere. */
  const HALF_CAPS = 0.34;
  const TITLE_SIZE = 1.25;

  const visible = (element) => element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const box = (element) => element.getBoundingClientRect();
  const label = (text) => text.trim().replaceAll(/\s+/g, " ").slice(0, 28);
  const rootSize = () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

  const anchor = (element) => {
    for (let node = element; node; node = node.parentElement) {
      const { position } = getComputedStyle(node);
      if (position === "fixed" || position === "sticky") return { node, position };
    }
    return null;
  };

  /** Area in cui il testo può apparire, ristretta da ogni antenato che taglia. */
  const clipOf = (element) => {
    const clip = { left: -1e9, top: -1e9, right: 1e9, bottom: 1e9, scrolls: false };
    for (let node = element; node && node !== document.body; node = node.parentElement) {
      const style = getComputedStyle(node);
      const cutsX = style.overflowX !== "visible";
      const cutsY = style.overflowY !== "visible";
      if (cutsX || cutsY) {
        const area = box(node);
        if (/auto|scroll/.test(style.overflowX + style.overflowY)) clip.scrolls = true;
        if (cutsX) {
          clip.left = Math.max(clip.left, area.left);
          clip.right = Math.min(clip.right, area.right);
        }
        if (cutsY) {
          clip.top = Math.max(clip.top, area.top);
          clip.bottom = Math.min(clip.bottom, area.bottom);
        }
      }
      if (style.position === "fixed") break;
    }
    return clip;
  };

  function* textNodes(roots) {
    for (const root of roots) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const host = node.parentElement;
        if (node.data.trim() && !host.closest(IGNORED) && visible(host)) yield { node, host };
      }
    }
  }

  const linesOf = ({ node, host }) => {
    const size = Number.parseFloat(getComputedStyle(host).fontSize);
    const range = document.createRange();
    range.selectNodeContents(node);
    return [...range.getClientRects()]
      .filter((rect) => rect.width > 1)
      .map((rect) => {
        const middle = (rect.top + rect.bottom) / 2;
        return {
          host,
          text: label(node.data),
          left: rect.left,
          right: rect.right,
          top: middle - size * HALF_CAPS,
          bottom: middle + size * HALF_CAPS,
          middle,
        };
      });
  };

  const brokenWords = ({ node, host }) => {
    const { fontSize, hyphens } = getComputedStyle(host);
    if (Number.parseFloat(fontSize) < TITLE_SIZE * rootSize()) return [];
    const range = document.createRange();
    return [...node.data.matchAll(/[^\s-]+/g)]
      .filter((match) => {
        /* Una parola divisa in sillabe con il trattino è corretta. */
        if (hyphens === "auto" && /\p{L}{5}/u.test(match[0])) return false;
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        const rows = [...range.getClientRects()].filter((rect) => rect.width > 1).map((rect) => Math.round(rect.top / 6));
        return new Set(rows).size > 1;
      })
      .map((match) => `SPEZZATO «${match[0]}»`);
  };

  const overlaps = (lines) => {
    const found = [];
    for (let i = 0; i < lines.length; i += 1) {
      for (let j = i + 1; j < lines.length; j += 1) {
        const a = lines[i];
        const b = lines[j];
        const letters = a.text.length === 1 && b.text.length === 1;
        const crossX = a.left < b.right - 2 && b.left < a.right - 2;
        const crossY = a.top < b.bottom - 1 && b.top < a.bottom - 1;
        if (a.host !== b.host && !letters && crossX && crossY) found.push(`SOVRAPPOSTI «${a.text}» e «${b.text}»`);
      }
    }
    return found;
  };

  const pageWidth = () => {
    const extra = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    if (extra > 1) return [`PAGINA più larga dello schermo di ${extra}px`];
    return [];
  };

  /** Il testo che esce dal proprio pulsante si legge, ma il pulsante è rotto. */
  const spillsFromButton = (line) => {
    const button = line.host.closest("button, a");
    if (!button || getComputedStyle(button).backgroundColor === "rgba(0, 0, 0, 0)") return false;
    const area = box(button);
    return line.left < area.left - 1 || line.right > area.right + 1 || line.top < area.top - 1 || line.bottom > area.bottom + 1;
  };

  /** Tutta la pagina, anche fuori dallo schermo. */
  const page = () => {
    const found = pageWidth();
    const width = document.documentElement.clientWidth;
    const lines = [];
    for (const item of textNodes(document.querySelectorAll("main, footer"))) {
      if (anchor(item.host)) continue;
      const clip = clipOf(item.host);
      const ellipsis = getComputedStyle(item.host).textOverflow === "ellipsis";
      const decorative = item.host.closest("[aria-hidden=true]");
      for (const line of linesOf(item)) {
        if (line.right <= clip.left || line.left >= clip.right || line.bottom <= clip.top || line.top >= clip.bottom) continue;
        lines.push(line);
        if (clip.scrolls || decorative) continue;
        if (line.right > width + 1 || line.left < -1) found.push(`FUORI «${line.text}»`);
        else if ((line.right > clip.right + 2 || line.left < clip.left - 2) && !ellipsis) found.push(`TAGLIATO DI LATO «${line.text}»`);
        if (line.bottom > clip.bottom + 2 || line.top < clip.top - 2) found.push(`TAGLIATO IN ALTEZZA «${line.text}»`);
        if (spillsFromButton(line)) found.push(`ESCE DAL PULSANTE «${line.text}»`);
      }
      found.push(...brokenWords(item));
    }
    return [...new Set([...found, ...overlaps(lines), ...bars(), ...selects()])];
  };

  /** Intestazione, indice dei capitoli e barra in basso. */
  const bars = () => {
    const found = [];
    for (const bar of document.querySelectorAll("body > header, header:not(main header), nav[aria-label^='Sezioni di'], nav[aria-label='Navigazione rapida']")) {
      if (!visible(bar) || box(bar).bottom < 9) continue;
      const parts = [...bar.querySelectorAll("a, button")].filter((part) => visible(part) && !part.closest("ol"));
      for (const part of parts) {
        const area = box(part);
        if (area.right > innerWidth + 1 || area.left < -1) found.push(`BARRA TAGLIATA «${label(part.ariaLabel || part.textContent)}»`);
        for (const other of parts) {
          const next = box(other);
          const crosses = area.left < next.right - 2 && next.left < area.right - 2 && area.top < next.bottom - 2 && next.top < area.bottom - 2;
          if (part !== other && !part.contains(other) && !other.contains(part) && crosses) {
            found.push(`BARRA SOVRAPPOSTA «${label(part.ariaLabel || part.textContent)}»`);
          }
        }
      }
      for (const item of textNodes([bar])) {
        const clip = clipOf(item.host);
        const own = box(bar);
        for (const line of linesOf(item)) {
          if (clip.scrolls || line.top >= clip.bottom || line.bottom <= clip.top) continue;
          if (line.bottom > own.bottom + 1 || line.top < own.top - 1) found.push(`ESCE DALLA BARRA «${line.text}»`);
          else if (line.right > clip.right + 2) found.push(`BARRA TAGLIATA «${line.text}»`);
        }
      }
    }
    return found;
  };

  const selects = () => {
    const pen = document.createElement("canvas").getContext("2d");
    return [...document.querySelectorAll("select")].filter(visible).flatMap((select) => {
      const style = getComputedStyle(select);
      const text = select.selectedOptions[0].text;
      pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const native = 18 * Number(style.appearance !== "none");
      const spacing = (Number.parseFloat(style.letterSpacing) || 0) * text.length;
      const needed = pen.measureText(text).width + spacing + Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight) + native;
      if (needed > select.clientWidth + 3) return [`TENDINA TAGLIATA «${text}»`];
      return [];
    });
  };

  const paints = (element) => {
    const { backgroundColor, backgroundImage } = getComputedStyle(element);
    return backgroundImage !== "none" || !/rgba\(.*, 0\)|transparent/.test(backgroundColor) || /IMG|CANVAS|IFRAME|VIDEO/.test(element.tagName);
  };

  const opacityOf = (element) => {
    let opacity = 1;
    for (let node = element; node; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
    return opacity;
  };

  /** Cerca ciò che copre una riga in tre punti: inizio, centro e fine. */
  const coverOf = (line, clip) => {
    let shown = 0;
    let cover = null;
    for (const x of [line.left + 2, (line.left + line.right) / 2, line.right - 2]) {
      if (x < Math.max(0, clip.left) || x > Math.min(innerWidth, clip.right)) continue;
      for (const element of document.elementsFromPoint(x, line.middle)) {
        if (element === line.host || line.host.contains(element) || element.contains(line.host)) {
          shown += 1;
          break;
        }
        if (paints(element)) {
          cover = element;
          break;
        }
      }
    }
    return { shown, cover };
  };

  const panels = () => {
    const found = [];
    const bar = document.querySelector("nav[aria-label='Navigazione rapida']");
    let floor = innerHeight;
    if (bar && visible(bar)) floor -= bar.offsetHeight;
    const ceiling = box(document.querySelector("header")).bottom;
    const targets = "dialog[open] > div, dialog[open] h2, section[aria-label='Giro guidato'], fieldset, aside";
    for (const panel of document.querySelectorAll(targets)) {
      if (!visible(panel)) continue;
      const area = box(panel);
      if (area.width < 4) continue;
      if (area.bottom > floor + 1 || area.top < ceiling - 1 || area.right > innerWidth + 1 || area.left < -1) {
        const name = label(panel.ariaLabel || panel.textContent);
        found.push(`PANNELLO FUORI SCHERMO ${panel.tagName.toLowerCase()} «${name}»`);
      }
    }
    return found;
  };

  /** Solo ciò che si vede adesso: mappa, entrata e pannelli sovrapposti. */
  const screen = ({ checkPanels }) => {
    const found = pageWidth();
    const width = document.documentElement.clientWidth;
    const lines = [];
    for (const item of textNodes([document.body])) {
      if (opacityOf(item.host) < 0.5) continue;
      const clip = clipOf(item.host);
      const held = anchor(item.host);
      for (const line of linesOf(item)) {
        const outside = line.bottom <= Math.max(0, clip.top) + 2 || line.top >= Math.min(innerHeight, clip.bottom) - 2;
        if (outside || line.right <= clip.left + 2 || line.left >= clip.right - 2) continue;
        if (!clip.scrolls && line.text.length > 1 && (line.right > width + 1 || line.left < -1)) found.push(`FUORI «${line.text}»`);
        if (!clip.scrolls && held?.position === "fixed" && (line.top < -1 || line.bottom > innerHeight + 1)) found.push(`SOTTO IL BORDO «${line.text}»`);
        if (!clip.scrolls && spillsFromButton(line)) found.push(`ESCE DAL PULSANTE «${line.text}»`);
        const { shown, cover } = coverOf(line, clip);
        if (!shown) continue;
        lines.push(line);
        if (cover && !cover.closest("header, nav[aria-label='Navigazione rapida']")) found.push(`COPERTO «${line.text}» da ${cover.tagName.toLowerCase()}`);
      }
    }
    found.push(...overlaps(lines), ...bars());
    if (checkPanels) found.push(...panels());
    return [...new Set(found)];
  };

  window.layoutProbe = { page, screen };
})();
