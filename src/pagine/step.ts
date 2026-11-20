import { barra, barraProgresso, h, osservaTitolo } from "../componenti/ui.ts";
import { CASI } from "../dati/indice-casi.ts";
import { METODI } from "../dati/metodi.ts";
import type { Caso } from "../dati/tipi.ts";
import { srcMiniatura } from "../miniature.ts";
import { stato } from "../stato.ts";

/** Il nome breve sotto la miniatura: «OLL 27» dice più di «Sune» a chi studia dalle tabelle. */
export function etichettaCaso(c: Caso): { nome: string; sotto: string } {
  if (c.insieme === "oll") return { nome: `OLL ${c.numero}`, sotto: c.nome.replace(/ \d+$/, "") };
  if (c.insieme === "pll") return { nome: c.nome.replace(" perm", ""), sotto: "perm" };
  if (c.insieme === "f2l") return { nome: `F2L ${c.numero}`, sotto: "" };
  return { nome: c.nome, sotto: "" };
}

/** Un passo di un metodo: spiegazione e i casi, divisi per gruppo di riconoscimento. */
export function paginaStep(vista: HTMLElement, idMetodo: string, idStep: string): (() => void) | void {
  const m = METODI.find((x) => x.id === idMetodo);
  const s = m?.steps.find((x) => x.id === idStep);
  if (!m || !s) return void (location.hash = "#/");

  const titolo = h("h1", { class: "titolo-grande" }, s.titolo);
  const b = barra(s.titolo, { testo: m.nome, href: `#/m/${m.id}` });
  const c = stato.conta(s.casi);
  vista.append(
    b,
    titolo,
    h("p", { class: "descrizione-step" }, s.descrizione),
    h("div", { style: "margin:12px 4px 0;display:flex;align-items:center;gap:10px" },
      h("div", { style: "flex:1" }, barraProgresso(c.imparati, c.studio, c.totale)),
      h("span", { class: "conteggio" }, `${c.imparati}/${c.totale}`),
    ),
  );

  // Gruppi nell'ordine in cui compaiono: è l'ordine scelto nei dati.
  const gruppi = new Map<string, Caso[]>();
  for (const id of s.casi) {
    const caso = CASI.get(id)!;
    gruppi.set(caso.gruppo, [...(gruppi.get(caso.gruppo) ?? []), caso]);
  }
  const unGruppoSolo = gruppi.size === 1;
  for (const [gruppo, casi] of gruppi) {
    vista.append(
      h("h2", { class: "etichetta-sezione" }, unGruppoSolo ? `${casi.length} ${casi.length === 1 ? "caso" : "casi"}` : `${gruppo} · ${casi.length}`),
      h("div", { class: "griglia" }, ...casi.map((caso) => tessera(m.id, s.id, caso))),
    );
  }
  return osservaTitolo(b, titolo);
}

function tessera(idMetodo: string, idStep: string, c: Caso): HTMLElement {
  const l = stato.livello(c.id);
  const e = etichettaCaso(c);
  return h("a", { class: "tessera", href: `#/m/${idMetodo}/${idStep}/${c.id}`, "data-livello": l ? String(l) : undefined },
    h("img", { src: srcMiniatura(c), alt: "", loading: "lazy", decoding: "async", width: 120, height: 120 }),
    h("span", { class: "nome" }, e.nome),
    e.sotto ? h("span", { class: "sotto" }, e.sotto) : null,
    l ? h("span", { class: "bollino", "aria-label": l === 2 ? "imparato" : "sto imparando" }, l === 2 ? "✓" : "•") : null,
  );
}
