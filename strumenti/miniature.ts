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
import { frecceDelCaso, type Casella, type Freccia } from "../src/cubo/frecce.ts";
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

// Le frecce delle PLL: un SVG sopra la vista dall'alto, nello stesso riquadro e dopo il player
// (quindi sopra), che finisce nella fotografia insieme al cubo.
const frecceSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
frecceSvg.id = "frecce";
frecceSvg.setAttribute("viewBox", "0 0 120 120");
document.getElementById("cubo-2D")!.append(frecceSvg);

/**
 * Dove cubing.js disegna la faccia gialla nella vista dall'alto, in px del riquadro da 120:
 * da 19,8 a 99,8 (misurato sulle linee nere della miniatura della T perm, a densità 2,5).
 * Se cubing.js cambia disegno le frecce escono storte: si rimisura qui.
 */
const FACCIA = { inizio: 19.8, lato: 80 };
const centro = ([colonna, riga]: Casella): [number, number] =>
  [FACCIA.inizio + (FACCIA.lato / 3) * (colonna + 0.5), FACCIA.inizio + (FACCIA.lato / 3) * (riga + 0.5)];

/**
 * Una freccia: linea nera con la punta piena, staccata di poco dal centro delle caselle così le
 * frecce di un ciclo non si toccano. Sotto c'è la stessa forma più larga nel giallo degli
 * adesivi: dove due frecce si incrociano quella sopra «taglia» quella sotto, e si legge quale
 * va dove.
 */
function disegnaFreccia(f: Freccia): string {
  const SPESSORE = 2, PUNTA = 6.5, MEZZA_PUNTA = 3.6, STACCO = 3.5, ALONE = 1.4, VERSO_IL_BORDO = 5.5;
  let [x1, y1] = centro(f.da), [x2, y2] = centro(f.a);
  // Fra due angoli vicini la linea passerebbe proprio sul centro dello spigolo in mezzo, dove
  // partono o arrivano le frecce degli spigoli (T, G…): la sposto un po' verso il bordo.
  if (f.tipo === "angolo" && f.da[1] === f.a[1]) {
    const dy = f.da[1] === 0 ? -VERSO_IL_BORDO : VERSO_IL_BORDO;
    y1 += dy; y2 += dy;
  } else if (f.tipo === "angolo" && f.da[0] === f.a[0]) {
    const dx = f.da[0] === 0 ? -VERSO_IL_BORDO : VERSO_IL_BORDO;
    x1 += dx; x2 += dx;
  }
  const l = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / l, uy = (y2 - y1) / l;
  /** Il punto a distanza `d` lungo la freccia, spostato di `n` di lato. */
  const pt = (d: number, n = 0) => [x1 + ux * d - uy * n, y1 + uy * d + ux * n].map((v) => v.toFixed(2));
  const punta = (cima: number, verso: 1 | -1) =>
    [pt(cima), pt(cima - verso * PUNTA, MEZZA_PUNTA), pt(cima - verso * PUNTA, -MEZZA_PUNTA)].map((q) => q.join(",")).join(" ");
  const punte = [punta(l - STACCO, 1), ...(f.doppia ? [punta(STACCO, -1)] : [])];
  // La linea finisce dentro la punta (non sulla cima), così la cima resta appuntita.
  const [a, b] = [pt(STACCO + (f.doppia ? PUNTA - 1 : 0)), pt(l - STACCO - PUNTA + 1)];
  const forma = (colore: string, bordo: number) =>
    `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${colore}" stroke-width="${SPESSORE + 2 * bordo}" stroke-linecap="round"/>` +
    punte.map((q) => `<polygon points="${q}" fill="${colore}" stroke="${colore}" stroke-width="${2 * bordo || 0.4}" stroke-linejoin="round"/>`).join("");
  return forma("#ffff00", ALONE) + forma("#111", 0);
}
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
    // Prima gli angoli: le loro frecce sono le più lunghe (anche in diagonale), e chi è disegnato
    // dopo taglia chi sta sotto. Così restano intere quelle corte degli spigoli.
    const frecce = c.insieme === "pll" ? frecceDelCaso(kp, c.algoritmi[0]!) : [];
    frecceSvg.innerHTML = [...frecce.filter((f) => f.tipo === "angolo"), ...frecce.filter((f) => f.tipo === "spigolo")]
      .map(disegnaFreccia).join("");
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
