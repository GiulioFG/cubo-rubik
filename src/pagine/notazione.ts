import { creaRiproduttore } from "../componenti/riproduttore.ts";
import { h } from "../componenti/ui.ts";
import { lingua, t } from "../i18n.ts";

const FACCE = {
  it: { R: "destra", L: "sinistra", U: "sopra", D: "sotto", F: "davanti", B: "dietro" },
  en: { R: "right", L: "left", U: "top", D: "bottom", F: "front", B: "back" },
} as const;

type Faccia = keyof (typeof FACCE)["it"];

/** Cosa fa una mossa, detto nella lingua scelta. */
function spiega(m: string): string {
  const base = m[0]!;
  const contrario = m.endsWith("'"), mezzo = m.endsWith("2");
  const facce = FACCE[lingua()];
  const faccia = facce[base as Faccia] as string | undefined;
  const facciaMinuscola = facce[base.toUpperCase() as Faccia] as string | undefined;
  if (lingua() === "en") {
    const verso = contrario ? "counterclockwise" : mezzo ? "half turn" : "clockwise";
    if (faccia) return `${faccia[0]!.toUpperCase()}${faccia.slice(1)} face, ${mezzo ? "half turn" : `a quarter turn ${verso}`} (looking straight at it)`;
    if (facciaMinuscola) return `Two layers together: the ${facciaMinuscola} face and the middle slice next to it, ${verso}`;
    const strati: Record<string, string> = { M: "between left and right, turns like L", E: "between top and bottom, turns like D", S: "between front and back, turns like F" };
    if (strati[base]) return `Middle slice ${strati[base]}${contrario ? ", but the other way" : mezzo ? ", half turn" : ""}`;
    const rot: Record<string, string> = { x: "like R", y: "like U", z: "like F" };
    if (rot[base]) return `The whole cube in your hand, ${rot[base]}${contrario ? ", the other way" : mezzo ? ", half turn" : ""}: no layer moves against the others`;
    return "";
  }
  const verso = contrario ? "in senso antiorario" : mezzo ? "mezzo giro" : "in senso orario";
  if (faccia) return `Faccia ${faccia}, ${mezzo ? "mezzo giro" : `un quarto di giro ${verso}`} (guardandola di fronte)`;
  if (facciaMinuscola) return `Due strati insieme: la faccia ${facciaMinuscola} e lo strato di mezzo accanto, ${verso}`;
  const strati: Record<string, string> = { M: "fra sinistra e destra, gira come L", E: "fra sopra e sotto, gira come D", S: "fra davanti e dietro, gira come F" };
  if (strati[base]) return `Strato di mezzo ${strati[base]}${contrario ? ", ma al contrario" : mezzo ? ", mezzo giro" : ""}`;
  const rot: Record<string, string> = { x: "come R", y: "come U", z: "come F" };
  if (rot[base]) return `Tutto il cubo in mano, ${rot[base]}${contrario ? ", al contrario" : mezzo ? ", mezzo giro" : ""}: nessuno strato si muove rispetto agli altri`;
  return "";
}

const SEZIONI: [() => string, string[]][] = [
  [() => t("sezFacce"), ["R", "L", "U", "D", "F", "B"]],
  [() => t("sezContrario"), ["R'", "L'", "U'", "D'", "F'", "B'"]],
  [() => t("sezMezzo"), ["R2", "L2", "U2", "D2", "F2", "B2"]],
  [() => t("sezStrati"), ["M", "M'", "E", "S"]],
  [() => t("sezDue"), ["r", "r'", "l", "u", "f", "f'"]],
  [() => t("sezTutto"), ["x", "y", "y'", "z"]],
];

/** La guida alla notazione: tocchi una mossa e il cubo la esegue. */
export function paginaNotazione(vista: HTMLElement): () => void {
  const r = creaRiproduttore();
  const scelta = h("div", { class: "mossa-scelta", "aria-live": "polite" });
  const pulsanti: HTMLButtonElement[] = [];

  function scegli(m: string) {
    pulsanti.forEach((b) => b.classList.toggle("on", b.dataset.m === m));
    scelta.replaceChildren(h("b", {}, m), h("span", {}, spiega(m)));
    void r.mostraMossa(m).then(() => r.play());
  }

  vista.append(
    h("div", { class: "notazione-palco" }, r.palco, scelta),
    h("h1", { class: "titolo-grande", style: "margin-top:8px" }, t("notazione")),
    h("p", { class: "spiegazione" }, t("notazioneIntro")),
  );
  for (const [titolo, mosse] of SEZIONI) {
    vista.append(
      h("h2", { class: "etichetta-sezione" }, titolo()),
      h("div", { class: "griglia-mosse" }, ...mosse.map((m) => {
        const b = h("button", { "data-m": m, onclick: () => scegli(m), "aria-label": `${m}: ${spiega(m)}` }, m);
        pulsanti.push(b);
        return b;
      })),
    );
  }
  vista.append(h("p", { class: "piccolo", style: "margin-top:16px" }, t("notazioneParentesi")));
  scegli("R");
  return () => r.chiudi();
}
