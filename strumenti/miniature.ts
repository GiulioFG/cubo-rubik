/**
 * Pagina di servizio (solo `vite` in sviluppo, non entra nella build): disegna ogni caso con lo
 * stesso cubing.js dell'app, nella stessa posizione di partenza del player, così miniatura e cubo
 * animato coincidono. La fotografa strumenti/fotografa-miniature.py.
 *
 * Ogni player sta fermo nel suo riquadro dall'inizio alla fine: un TwistyPlayer staccato e
 * riattaccato si crea una seconda vista 3D (vedi riproduttore.ts), e le miniature uscivano doppie.
 */
import { TwistyPlayer } from "cubing/twisty";
import { COLORAZIONI } from "../src/cubo/colorazioni.ts";
import { ORIENTAMENTO, puzzle, setupPerPlayer } from "../src/cubo/modello.ts";
import { TUTTI_I_CASI } from "../src/dati/indice-casi.ts";
import { vistaMiniatura } from "../src/miniature.ts";

const kp = await puzzle();
const opzioni = { background: "none", controlPanel: "none", hintFacelets: "none", experimentalSetupAnchor: "start" } as const;
const giocatori = {
  "2D": new TwistyPlayer({ ...opzioni, visualization: "experimental-2D-LL" }),
  "3D": new TwistyPlayer({ ...opzioni, visualization: "3D" }),
};
document.getElementById("cubo-2D")!.append(giocatori["2D"]);
document.getElementById("cubo-3D")!.append(giocatori["3D"]);
const perIcona = new TwistyPlayer({ ...opzioni, visualization: "3D" });
document.getElementById("icona")!.append(perIcona);

const attendi = (ms: number) => new Promise((r) => setTimeout(r, ms));

declare global {
  interface Window {
    generatore: {
      casi: { id: string; vista: "2D" | "3D" }[];
      mostra(id: string): Promise<void>;
      icona(lato: number, maskable: boolean): Promise<void>;
    };
  }
}

window.generatore = {
  casi: TUTTI_I_CASI.map((c) => ({ id: c.id, vista: vistaMiniatura(c) })),
  async mostra(id) {
    const c = TUTTI_I_CASI.find((x) => x.id === id)!;
    const p = giocatori[vistaMiniatura(c)];
    // Il caso come lo mostra il player: setup = caso già riallineato, nessuna mossa da animare.
    p.experimentalSetupAlg = setupPerPlayer(kp, c.algoritmi[0]!);
    p.alg = "";
    p.experimentalStickeringMaskOrbits = COLORAZIONI[c.colorazione];
    await attendi(450);
  },
  async icona(lato, maskable) {
    const box = document.getElementById("icona")!;
    box.className = maskable ? "maskable" : "";
    box.style.width = box.style.height = `${lato}px`;
    perIcona.experimentalSetupAlg = ORIENTAMENTO;
    perIcona.alg = "";
    perIcona.experimentalStickeringMaskOrbits = COLORAZIONI.completo;
    await attendi(700);
  },
};
