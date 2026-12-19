/**
 * Lo stato che il cubo GAN manda quando si collega (e ogni tanto dopo): permutazione e
 * orientamento di angoli e spigoli, nell'ordine di Kociemba. cubing.js usa gli stessi
 * orientamenti ma un altro ordine delle posizioni: qui c'è solo la mappa fra i due.
 * Verificata con l'esempio «dopo F R» della documentazione della libreria (test/smart-strumenti.test.ts).
 */
import { KPattern, type KPuzzle } from "cubing/kpuzzle";

export interface StatoGan {
  CP: number[];
  CO: number[];
  EP: number[];
  EO: number[];
}

/** Kociemba URF UFL ULB UBR DFR DLF DBL DRB → cubing UFR URB UBL ULF DRF DFL DLB DBR */
const ANGOLI = [0, 3, 2, 1, 4, 5, 6, 7];
/** Kociemba UR UF UL UB DR DF DL DB FR FL BL BR → cubing UF UR UB UL DF DR DB DL FR FL BR BL */
const SPIGOLI = [1, 0, 3, 2, 5, 4, 7, 6, 8, 9, 11, 10];

/** Il cubo come lo vede il GAN (bianco sopra, verde davanti), nel modello di cubing.js. */
export function daStatoGan(kp: KPuzzle, s: StatoGan): KPattern | null {
  if (s.CP.length !== 8 || s.CO.length !== 8 || s.EP.length !== 12 || s.EO.length !== 12) return null;
  const d = structuredClone(kp.defaultPattern().patternData);
  for (let i = 0; i < 8; i++) {
    d.CORNERS.pieces[ANGOLI[i]!] = ANGOLI[s.CP[i]!]!;
    d.CORNERS.orientation[ANGOLI[i]!] = s.CO[i]!;
  }
  for (let i = 0; i < 12; i++) {
    d.EDGES.pieces[SPIGOLI[i]!] = SPIGOLI[s.EP[i]!]!;
    d.EDGES.orientation[SPIGOLI[i]!] = s.EO[i]!;
  }
  // Uno stato impossibile (pezzi ripetuti) vuol dire un pacchetto letto male: meglio ignorarlo.
  if (new Set(d.CORNERS.pieces).size !== 8 || new Set(d.EDGES.pieces).size !== 12) return null;
  return new KPattern(kp, d);
}

/** Stesso cubo, centri a parte (che sul GAN non si muovono mai rispetto a sé stessi). */
export function stessoCubo(a: KPattern, b: KPattern): boolean {
  const x = a.patternData, y = b.patternData;
  const ug = (o: "EDGES" | "CORNERS") =>
    x[o].pieces.every((v, i) => v === y[o].pieces[i]) && x[o].orientation.every((v, i) => v === y[o].orientation[i]);
  return ug("EDGES") && ug("CORNERS");
}
