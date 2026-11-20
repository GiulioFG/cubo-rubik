import { barra, barraProgresso, h, osservaTitolo } from "../componenti/ui.ts";
import { CASI } from "../dati/indice-casi.ts";
import { METODI } from "../dati/metodi.ts";
import { descrizioneStep, etichettaCaso, nomeGruppo, nomeMetodo, titoloStep } from "../dati/testi.ts";
import type { Caso } from "../dati/tipi.ts";
import { t } from "../i18n.ts";
import { srcMiniatura } from "../miniature.ts";
import { stato } from "../stato.ts";

/** Un passo di un metodo: spiegazione e i casi, divisi per gruppo di riconoscimento. */
export function paginaStep(vista: HTMLElement, idMetodo: string, idStep: string): (() => void) | void {
  const m = METODI.find((x) => x.id === idMetodo);
  const s = m?.steps.find((x) => x.id === idStep);
  if (!m || !s) return void (location.hash = "#/");

  const nome = titoloStep(m, s);
  const titolo = h("h1", { class: "titolo-grande" }, nome);
  const b = barra(nome, { testo: nomeMetodo(m), href: `#/m/${m.id}` });
  const c = stato.conta(s.casi);
  vista.append(
    b,
    titolo,
    h("p", { class: "descrizione-step" }, descrizioneStep(m, s)),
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
      h("h2", { class: "etichetta-sezione" }, unGruppoSolo ? t("casi", casi.length) : `${nomeGruppo(gruppo)} · ${casi.length}`),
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
    l ? h("span", { class: "bollino", "aria-label": l === 2 ? t("imparato") : t("stoImparando") }, l === 2 ? "✓" : "•") : null,
  );
}
