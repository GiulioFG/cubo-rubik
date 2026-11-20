import { barra, barraProgresso, h, icona, osservaTitolo } from "../componenti/ui.ts";
import { METODI } from "../dati/metodi.ts";
import { nomeMetodo, sottotitoloMetodo, titoloStep } from "../dati/testi.ts";
import { t } from "../i18n.ts";
import { stato } from "../stato.ts";

/** Un metodo: l'elenco dei suoi passi, ognuno con quanti casi hai già imparato. */
export function paginaMetodo(vista: HTMLElement, idMetodo: string): (() => void) | void {
  const m = METODI.find((x) => x.id === idMetodo);
  if (!m) return void (location.hash = "#/");

  const nome = nomeMetodo(m);
  const titolo = h("h1", { class: "titolo-grande" }, nome);
  const b = barra(nome, { testo: t("tabMetodi"), href: "#/" });
  vista.append(b, titolo, h("p", { class: "sottotitolo" }, sottotitoloMetodo(m)));

  const lista = h("div", { class: "scheda" });
  m.steps.forEach((s, i) => {
    const c = stato.conta(s.casi);
    lista.append(
      h("a", { class: "riga", href: `#/m/${m.id}/${s.id}` },
        h("div", {},
          h("h3", {}, `${i + 1}. ${titoloStep(m, s)}`),
          h("p", {}, t("casi", s.casi.length)),
          h("div", { style: "margin-top:8px;width:140px" }, barraProgresso(c.imparati, c.studio, c.totale)),
        ),
        h("span", { class: "conteggio" }, `${c.imparati}/${c.totale}`),
        icona("chevron"),
      ),
    );
  });
  lista.querySelectorAll("svg").forEach((s) => s.classList.add("chevron"));
  vista.append(lista);
  return osservaTitolo(b, titolo);
}
