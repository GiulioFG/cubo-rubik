/** Piccoli attrezzi per costruire il DOM senza framework, e le icone (SVG in linea, niente file). */

import { t } from "../i18n.ts";

type Figlio = Node | string | null | undefined | false;
type Attributi = Record<string, string | number | boolean | undefined | ((e: Event) => void)>;

/**
 * h("button", { class: "tasto", onclick: fn, "aria-label": "Play" }, figli…)
 * Le chiavi che iniziano con «on» diventano ascoltatori; false/undefined non scrivono l'attributo.
 */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attr: Attributi = {}, ...figli: Figlio[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v as EventListener);
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  for (const f of figli) if (f !== null && f !== undefined && f !== false) el.append(f);
  return el;
}

/** Un'icona dal set qui sotto, già pronta da mettere in un pulsante. Solo stringhe fisse del codice. */
export function icona(nome: keyof typeof ICONE): SVGSVGElement {
  const t = document.createElement("template");
  t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONE[nome]}</svg>`;
  return t.content.firstElementChild as SVGSVGElement;
}

export const ICONE = {
  play: '<path d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.2-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6Z"/>',
  pausa: '<rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/>',
  inizio: '<path d="M6 5h2v14H6zM19 6.2v11.6a1 1 0 0 1-1.55.83L9.6 13.4a1.6 1.6 0 0 1 0-2.8l7.85-5.23A1 1 0 0 1 19 6.2Z"/>',
  indietro1: '<path d="M14.7 6.3a1 1 0 0 1 0 1.4L10.4 12l4.3 4.3a1 1 0 0 1-1.4 1.4l-5-5a1 1 0 0 1 0-1.4l5-5a1 1 0 0 1 1.4 0Z"/>',
  avanti1: '<path d="M9.3 17.7a1 1 0 0 1 0-1.4l4.3-4.3-4.3-4.3a1 1 0 0 1 1.4-1.4l5 5a1 1 0 0 1 0 1.4l-5 5a1 1 0 0 1-1.4 0Z"/>',
  ripeti: '<path d="M17 4.5 20.5 8 17 11.5V9H7.5A2.5 2.5 0 0 0 5 11.5V13H3v-1.5A4.5 4.5 0 0 1 7.5 7H17V4.5ZM7 19.5 3.5 16 7 12.5V15h9.5a2.5 2.5 0 0 0 2.5-2.5V11h2v1.5a4.5 4.5 0 0 1-4.5 4.5H7v2.5Z"/>',
  freccia: '<path d="M15.4 4.6a1 1 0 0 1 0 1.4L9.4 12l6 6a1 1 0 1 1-1.4 1.4l-6.7-6.7a1 1 0 0 1 0-1.4L14 4.6a1 1 0 0 1 1.4 0Z"/>',
  chevron: '<path d="M8.6 4.6a1 1 0 0 1 1.4 0l6.7 6.7a1 1 0 0 1 0 1.4L10 19.4a1 1 0 1 1-1.4-1.4l6-6-6-6a1 1 0 0 1 0-1.4Z"/>',
} as const;

/** Barra in alto delle pagine interne: «‹ Indietro» a sinistra, titolo che compare scorrendo. */
export function barra(titolo: string, indietro: { testo: string; href: string }, destra?: Node): HTMLElement {
  const el = h("header", { class: "barra" },
    h("a", { class: "indietro", href: indietro.href }, icona("freccia"), h("span", {}, indietro.testo)),
    h("h1", {}, titolo),
    h("div", { class: "destra" }, destra ?? ""),
  );
  return el;
}

/**
 * Il titolo piccolo nella barra compare quando quello grande è uscito di vista, come su iOS.
 * Ritorna la funzione che stacca l'osservatore.
 */
export function osservaTitolo(barraEl: HTMLElement, titoloGrande: HTMLElement): () => void {
  const io = new IntersectionObserver(([v]) => barraEl.classList.toggle("staccata", !v!.isIntersecting), {
    rootMargin: "-60px 0px 0px 0px",
  });
  io.observe(titoloGrande);
  return () => io.disconnect();
}

/** Barra di avanzamento: verde gli imparati, ambra quelli in studio. */
export function barraProgresso(imparati: number, studio: number, totale: number): HTMLElement {
  const pct = (n: number) => (totale ? `${(100 * n) / totale}%` : "0");
  return h("div", { class: "barra-prog", role: "img", "aria-label": t("progressoAria", imparati, studio, totale) },
    h("i", { class: "imp", style: `width:${pct(imparati)}` }),
    h("i", { class: "stu", style: `width:${pct(studio)}` }),
  );
}
