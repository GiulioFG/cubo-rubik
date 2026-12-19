/**
 * La croce più corta possibile, per dire «la tua croce: 11 mosse, si poteva in 6».
 *
 * Contano solo i quattro spigoli bianchi: ognuno ha 12 posti × 2 versi = 24 stati, in tutto
 * 24⁴ = 331.776 combinazioni (molte impossibili, ma una tabella piena è più semplice e pesa
 * 330 kB). Una visita in ampiezza dalla croce fatta dà la distanza di ogni combinazione; poi da
 * qualunque cubo si scende scegliendo ogni volta una mossa che avvicina di uno.
 * Si calcola una volta, la prima volta che serve (~50 ms).
 *
 * Tutto nel sistema dell'app (giallo sopra, croce bianca sotto).
 */
import type { KPattern, KPuzzle } from "cubing/kpuzzle";
import { base } from "../cubo/modello.ts";

const FACCE = ["U", "D", "R", "L", "F", "B"];
export const MOSSE_CROCE = FACCE.flatMap((f) => [f, `${f}2`, `${f}'`]);

/** I quattro spigoli bianchi (identità di cubing.js, bianco = U). */
const BIANCHI = [0, 1, 2, 3];
const N = 24 ** 4;

interface Tabelle {
  /** distanza dalla croce fatta, 255 = mai raggiunta */
  dist: Uint8Array;
  /** per ogni mossa: stato di uno spigolo (pos*2+verso) → stato dopo la mossa */
  passo: Uint8Array[];
  risolto: number;
}

let tabelle: Tabelle | null = null;

function codifica(e: number[]): number {
  return e[0]! + 24 * e[1]! + 576 * e[2]! + 13824 * e[3]!;
}

function decodifica(s: number, out: number[]): void {
  out[0] = s % 24;
  out[1] = Math.floor(s / 24) % 24;
  out[2] = Math.floor(s / 576) % 24;
  out[3] = Math.floor(s / 13824);
}

function prepara(kp: KPuzzle): Tabelle {
  if (tabelle) return tabelle;
  // Dalla trasformazione di cubing.js: il pezzo che era in perm[i] va in i, e il verso cresce di delta[i].
  const passo = MOSSE_CROCE.map((m) => {
    const t = kp.moveToTransformation(m).transformationData.EDGES;
    const p = new Uint8Array(24);
    for (let i = 0; i < 12; i++) {
      const j = t.permutation[i]!;
      for (let o = 0; o < 2; o++) p[j * 2 + o] = i * 2 + ((o + t.orientationDelta[i]!) % 2);
    }
    return p;
  });

  const risolto = statoCroce(base(kp));
  const dist = new Uint8Array(N).fill(255);
  dist[risolto] = 0;
  let fronte = [risolto];
  const e = [0, 0, 0, 0];
  for (let d = 0; fronte.length; d++) {
    const prossimo: number[] = [];
    for (const s of fronte) {
      decodifica(s, e);
      for (const p of passo) {
        const t = p[e[0]!]! + 24 * p[e[1]!]! + 576 * p[e[2]!]! + 13824 * p[e[3]!]!;
        if (dist[t] === 255) {
          dist[t] = d + 1;
          prossimo.push(t);
        }
      }
    }
    fronte = prossimo;
  }
  return (tabelle = { dist, passo, risolto });
}

/** Dove stanno (e come sono girati) i quattro spigoli bianchi. */
export function statoCroce(p: KPattern): number {
  const d = p.patternData.EDGES;
  return codifica(BIANCHI.map((k) => {
    const pos = d.pieces.indexOf(k);
    return pos * 2 + d.orientation[pos]!;
  }));
}

/** La croce più corta da questo cubo, nella notazione dell'app (es. "F' D R2"). */
export function croceOttimale(kp: KPuzzle, p: KPattern): { mosse: string[]; lunghezza: number } {
  const t = prepara(kp);
  let s = statoCroce(p);
  const mosse: string[] = [];
  const e = [0, 0, 0, 0];
  while (t.dist[s]! > 0) {
    decodifica(s, e);
    const d = t.dist[s]!;
    let trovata = false;
    for (let m = 0; m < t.passo.length; m++) {
      const p2 = t.passo[m]!;
      const s2 = p2[e[0]!]! + 24 * p2[e[1]!]! + 576 * p2[e[2]!]! + 13824 * p2[e[3]!]!;
      if (t.dist[s2] === d - 1) {
        mosse.push(MOSSE_CROCE[m]!);
        s = s2;
        trovata = true;
        break;
      }
    }
    if (!trovata) throw new Error("Tabella della croce incoerente");
  }
  return { mosse, lunghezza: mosse.length };
}
