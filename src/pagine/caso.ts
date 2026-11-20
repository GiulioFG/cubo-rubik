import { creaEditorVariante } from "../componenti/editor-variante.ts";
import { creaRiproduttore } from "../componenti/riproduttore.ts";
import { barra, h, osservaTitolo } from "../componenti/ui.ts";
import { contaMosse } from "../cubo/mosse.ts";
import { CASI } from "../dati/indice-casi.ts";
import { METODI } from "../dati/metodi.ts";
import { algoritmiDi, stato, type Livello } from "../stato.ts";
import { etichettaCaso } from "./step.ts";

const LIVELLI: [Livello, string][] = [[0, "Da imparare"], [1, "Sto imparando"], [2, "Imparato"]];

/** Un caso: il cubo che esegue l'algoritmo, le varianti, a che punto sei, i casi vicini. */
export function paginaCaso(vista: HTMLElement, idMetodo: string, idStep: string, idCaso: string): (() => void) | void {
  const m = METODI.find((x) => x.id === idMetodo);
  const s = m?.steps.find((x) => x.id === idStep);
  const c = CASI.get(idCaso);
  if (!m || !s || !c || !s.casi.includes(idCaso)) return void (location.hash = "#/");

  const colorazione = s.colorazione ?? c.colorazione;
  const etichetta = etichettaCaso(c);
  const titolo = c.insieme === "oll" ? `OLL ${c.numero} · ${c.nome.replace(/ \d+$/, "")}` : c.insieme === "f2l" ? `F2L ${c.numero}` : c.nome;
  const r = creaRiproduttore({ suggerimento: true });
  const quanteDati = c.algoritmi.length;
  let scelto = Math.min(stato.preferito(c.id), algoritmiDi(c).length - 1);

  // --- algoritmo e varianti (dei dati, poi le tue) ---
  const schedaAlg = h("div", { class: "scheda scheda-alg" });
  const schede = h("div", { class: "schede-alt", role: "tablist" });
  const conta = h("span", { class: "conta-mosse" });
  const stella = h("button", { class: "preferito", "aria-pressed": "false" });
  const elimina = h("button", { class: "elimina" }, "Elimina");
  const azioni = h("div", { class: "riga-alg-azioni" }, conta, h("div", { class: "azioni-destra" }, elimina, stella));
  let editor: HTMLElement | null = null;

  const nomeScheda = (i: number) => (i === 0 ? "Principale" : i < quanteDati ? `Variante ${i}` : `Mia ${i - quanteDati + 1}`);

  function disegnaVarianti() {
    const tutti = algoritmiDi(c!);
    const pref = stato.preferito(c!.id);
    schede.replaceChildren(
      ...tutti.map((_, i) =>
        h("button", {
          class: `scheda-alt${i === scelto ? " on" : ""}${i >= quanteDati ? " mia" : ""}`, role: "tab", "aria-selected": String(i === scelto),
          onclick: () => { scelto = i; aggiorna(); },
        }, nomeScheda(i), pref === i && tutti.length > 1 ? h("span", { class: "stella", "aria-label": "preferito" }, "★") : null),
      ),
      h("button", { class: "scheda-alt aggiungi", "aria-label": "Aggiungi una tua variante", onclick: apriEditor }, "＋ La tua"),
    );
    const èPref = pref === scelto;
    stella.classList.toggle("on", èPref);
    stella.setAttribute("aria-pressed", String(èPref));
    stella.textContent = èPref ? "★ Il mio preferito" : "☆ Usa questo";
    stella.hidden = tutti.length < 2;
    elimina.hidden = scelto < quanteDati;
  }
  stella.addEventListener("click", () => {
    stato.impostaPreferito(c.id, scelto);
    disegnaVarianti();
  });
  elimina.addEventListener("click", () => {
    if (!confirm(`Eliminare «${nomeScheda(scelto)}»?`)) return;
    stato.rimuoviVariante(c.id, scelto, quanteDati);
    scelto = Math.min(stato.preferito(c.id), algoritmiDi(c).length - 1);
    aggiorna();
  });

  function aggiorna() {
    editor = null;
    const alg = algoritmiDi(c!)[scelto]!;
    void r.mostra(alg, colorazione);
    const n = contaMosse(alg);
    conta.textContent = `${n} ${n === 1 ? "mossa" : "mosse"}`;
    disegnaVarianti();
    schedaAlg.replaceChildren(schede, r.testo, azioni);
  }

  /** Al posto dell'algoritmo compare l'editor; il cubo resta fermo sul caso da risolvere. */
  function apriEditor() {
    void r.prova(c!.algoritmi[0]!, "", colorazione);
    editor = creaEditorVariante({
      caso: c!,
      esistenti: () => algoritmiDi(c!),
      prova: (alg) => {
        // Mentre scrivi il cubo è fuori schermo: lo riporto in vista prima di farlo girare.
        r.palco.scrollIntoView({ behavior: "smooth", block: "center" });
        void r.prova(c!.algoritmi[0]!, alg, colorazione);
      },
      salva: (alg) => {
        stato.aggiungiVariante(c!.id, alg);
        scelto = algoritmiDi(c!).length - 1;
        aggiorna();
      },
      annulla: aggiorna,
    });
    schedaAlg.replaceChildren(h("h3", { class: "titolo-editor" }, "La tua variante"), r.testo, editor);
  }

  // --- a che punto sei ---
  const segmenti = h("div", { class: "segmenti", role: "radiogroup", "aria-label": "A che punto sei" });
  function disegnaLivello() {
    const attuale = stato.livello(c!.id);
    segmenti.replaceChildren(...LIVELLI.map(([l, testo]) =>
      h("button", {
        class: l === attuale ? "on" : undefined, "data-l": String(l), role: "radio", "aria-checked": String(l === attuale),
        onclick: () => { stato.impostaLivello(c!.id, l); disegnaLivello(); },
      }, testo),
    ));
  }

  // --- vicini nello step ---
  const i = s.casi.indexOf(c.id);
  const prima = s.casi[i - 1], dopo = s.casi[i + 1];
  const link = (id: string | undefined, verso: "prima" | "dopo") => {
    const v = id ? CASI.get(id)! : undefined;
    return h("a", {
      class: verso, href: id ? `#/m/${m.id}/${s.id}/${id}` : "#", "aria-disabled": id ? undefined : "true",
      onclick: (e: Event) => { e.preventDefault(); if (id) location.replace(`#/m/${m.id}/${s.id}/${id}`); },
    }, h("small", {}, verso === "prima" ? "‹ Precedente" : "Successivo ›"), v ? etichettaCaso(v).nome : "");
  };

  const barraEl = barra(titolo, { testo: s.titolo, href: `#/m/${m.id}/${s.id}` });
  const titoloEl = h("h2", {}, etichetta.nome === c.nome ? c.nome : `${etichetta.nome}${etichetta.sotto && etichetta.sotto !== "perm" ? ` · ${etichetta.sotto}` : ""}`);
  vista.append(
    barraEl,
    h("div", { class: "intestazione-caso" }, h("div", { class: "gruppo" }, c.gruppo), titoloEl),
    r.palco,
    r.comandi,
    schedaAlg,
    segmenti,
    c.nota ? h("p", { class: "nota" }, c.nota) : "",
    h("nav", { class: "vicini", "aria-label": "Casi vicini" }, link(prima, "prima"), link(dopo, "dopo")),
  );
  const smettiDiOsservare = osservaTitolo(barraEl, titoloEl);
  aggiorna();
  disegnaLivello();

  // --- swipe orizzontale fuori dal cubo: caso precedente / successivo ---
  let x0 = 0, y0 = 0, valido = false;
  const inizio = (e: TouchEvent) => {
    const t = e.touches[0]!;
    valido = !editor && !(e.target as Element).closest(".palco, .schede-alt");
    x0 = t.clientX; y0 = t.clientY;
  };
  const fine = (e: TouchEvent) => {
    if (!valido) return;
    const t = e.changedTouches[0]!;
    const dx = t.clientX - x0, dy = t.clientY - y0;
    if (Math.abs(dx) > 70 && Math.abs(dy) < 50) {
      const id = dx < 0 ? dopo : prima;
      if (id) location.replace(`#/m/${m.id}/${s.id}/${id}`);
    }
  };
  vista.addEventListener("touchstart", inizio, { passive: true });
  vista.addEventListener("touchend", fine, { passive: true });

  return () => {
    r.chiudi();
    smettiDiOsservare();
    vista.removeEventListener("touchstart", inizio);
    vista.removeEventListener("touchend", fine);
  };
}
