import { creaRiproduttore } from "../componenti/riproduttore.ts";
import { h } from "../componenti/ui.ts";

const FACCE: Record<string, string> = { R: "destra", L: "sinistra", U: "sopra", D: "sotto", F: "davanti", B: "dietro" };

/** Cosa fa una mossa, detto in italiano. */
function spiega(m: string): string {
  const base = m[0]!;
  const verso = m.endsWith("'") ? "in senso antiorario" : m.endsWith("2") ? "mezzo giro" : "in senso orario";
  if (FACCE[base]) return `Faccia ${FACCE[base]}, ${verso === "mezzo giro" ? "mezzo giro" : `un quarto di giro ${verso}`} (guardandola di fronte)`;
  if (FACCE[base.toUpperCase()]) return `Due strati insieme: la faccia ${FACCE[base.toUpperCase()]} e lo strato di mezzo accanto, ${verso}`;
  const strati: Record<string, string> = { M: "fra sinistra e destra, gira come L", E: "fra sopra e sotto, gira come D", S: "fra davanti e dietro, gira come F" };
  if (strati[base]) return `Strato di mezzo ${strati[base]}${m.endsWith("'") ? ", ma al contrario" : m.endsWith("2") ? ", mezzo giro" : ""}`;
  const rot: Record<string, string> = { x: "come R", y: "come U", z: "come F" };
  if (rot[base]) return `Tutto il cubo in mano, ${rot[base]}${m.endsWith("'") ? ", al contrario" : m.endsWith("2") ? ", mezzo giro" : ""}: nessuno strato si muove rispetto agli altri`;
  return "";
}

const SEZIONI: [string, string[]][] = [
  ["Le sei facce", ["R", "L", "U", "D", "F", "B"]],
  ["Al contrario: l'apostrofo", ["R'", "L'", "U'", "D'", "F'", "B'"]],
  ["Mezzo giro: il 2", ["R2", "L2", "U2", "D2", "F2", "B2"]],
  ["Strati di mezzo", ["M", "M'", "E", "S"]],
  ["Due strati: minuscole", ["r", "r'", "l", "u", "f", "f'"]],
  ["Tutto il cubo", ["x", "y", "y'", "z"]],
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
    h("h1", { class: "titolo-grande", style: "margin-top:8px" }, "Notazione"),
    h("p", { class: "spiegazione" },
      "Ogni lettera è una faccia, vista con il giallo sopra e il verde davanti. Da sola vuol dire un quarto di giro in senso orario, come se guardassi quella faccia di fronte.",
    ),
  );
  for (const [titolo, mosse] of SEZIONI) {
    vista.append(
      h("h2", { class: "etichetta-sezione" }, titolo),
      h("div", { class: "griglia-mosse" }, ...mosse.map((m) => {
        const b = h("button", { "data-m": m, onclick: () => scegli(m), "aria-label": `${m}: ${spiega(m)}` }, m);
        pulsanti.push(b);
        return b;
      })),
    );
  }
  vista.append(h("p", { class: "piccolo", style: "margin-top:16px" },
    "Le parentesi con un numero, come (R U R' U')3, vogliono dire: ripeti quel pezzo tre volte.",
  ));
  scegli("R");
  return () => r.chiudi();
}
