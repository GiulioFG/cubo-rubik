/**
 * Le frecce della vista dall'alto delle PLL: quali pezzi gialli si scambiano e verso dove.
 * Lette dal modello (lo stesso motore del 3D), non scritte a mano: una freccia disegnata a occhio
 * che punta dalla parte sbagliata insegna l'algoritmo al contrario, e non se ne accorgerebbe
 * nessuno fino al cubo in mano. `test/frecce.test.ts` le tiene ferme.
 *
 * Usate da strumenti/miniature.ts, che le disegna sopra le miniature: l'app non le calcola.
 */
import type { KPuzzle } from "cubing/kpuzzle";
import { AUF } from "./firme.ts";
import { ANGOLI, SPIGOLI, base, caso } from "./modello.ts";

/**
 * Una casella della faccia gialla vista dall'alto: [colonna, riga], da 0 a 2. Riga 0 = dietro,
 * cioè in alto nell'immagine; il verde (davanti) è la riga 2. È come la disegna la vista
 * «experimental-2D-LL» di cubing.js, controllato sulla T perm (spigoli sinistro e destro,
 * angoli di destra).
 */
export type Casella = readonly [colonna: number, riga: number];

export interface Freccia {
  tipo: "spigolo" | "angolo";
  da: Casella;
  a: Casella;
  /** Scambio fra due pezzi: una freccia sola con la punta da tutte e due le parti. */
  doppia: boolean;
}

/** Posizione spaziale nell'array di cubing.js → casella nell'immagine. */
const CASELLE = {
  EDGES: new Map<number, Casella>([
    [SPIGOLI.UB, [1, 0]], [SPIGOLI.UL, [0, 1]], [SPIGOLI.UR, [2, 1]], [SPIGOLI.UF, [1, 2]],
  ]),
  CORNERS: new Map<number, Casella>([
    [ANGOLI.UBL, [0, 0]], [ANGOLI.URB, [2, 0]], [ANGOLI.ULF, [0, 2]], [ANGOLI.UFR, [2, 2]],
  ]),
};

/**
 * I cicli dei pezzi di un'orbita, da dove stanno nel caso a dove stanno in `arrivo`.
 * Lancia un errore se un pezzo dello strato alto deve uscirne: allora non è una PLL.
 */
function cicli(alg: string, caso: Record<string, { pieces: number[] }>, arrivo: typeof caso, orbita: "EDGES" | "CORNERS"): number[][] {
  const caselle = CASELLE[orbita];
  const dove = new Map<number, number>();
  for (const pos of caselle.keys()) {
    const a = arrivo[orbita]!.pieces.indexOf(caso[orbita]!.pieces[pos]!);
    if (!caselle.has(a)) throw new Error(`«${alg}» porta un pezzo fuori dallo strato alto: non è una PLL`);
    if (a !== pos) dove.set(pos, a);
  }
  const visti = new Set<number>();
  const risultato: number[][] = [];
  for (const inizio of dove.keys()) {
    if (visti.has(inizio)) continue;
    const ciclo: number[] = [];
    for (let pos = inizio; !visti.has(pos); pos = dove.get(pos)!) {
      visti.add(pos);
      ciclo.push(pos);
    }
    risultato.push(ciclo);
  }
  return risultato;
}

/**
 * Le frecce del caso che `alg` risolve, sopra la miniatura (che mostra il caso senza U prima).
 *
 * La U FINALE NON CONTA, come in ogni schema delle PLL: diversi algoritmi la contengono già
 * (la Z scritta qui, letta alla lettera, fa girare anche tutti e quattro gli angoli) e le frecce
 * devono dire cosa si scambia rispetto al resto dello strato, non di quanto gira lo strato.
 * Si prova quindi ogni U finale e si tiene, nell'ordine:
 *  1. quella che sposta MENO pezzi;
 *  2. a parità, quella senza cicli da quattro (un giro intero di quattro pezzi è lo strato che
 *     gira, non la PLL);
 *  3. a parità, quella che lascia fermi più «blocchi» (angolo e spigolo vicini, fermi tutti e
 *     due). Serve alle G: ognuna ha DUE letture con tre angoli e tre spigoli che girano, e solo
 *     una lascia fermo il blocco 1×2 con cui le G si riconoscono. Senza questa regola vinceva
 *     sempre la prima U provata e le quattro G uscivano con lo stesso giro degli angoli — falso,
 *     visto che Ga e Gb sono una l'inversa dell'altra;
 *  4. a parità, la prima di AUF, cioè nessuna U se va bene così (H, N).
 *
 * Due pezzi che si scambiano → una freccia doppia; tre o quattro che girano → una freccia per
 * pezzo, dalla sua casella a quella dove finisce.
 */
export function frecceDelCaso(kp: KPuzzle, alg: string): Freccia[] {
  const p = caso(kp, alg).pattern.patternData;
  let migliore: { frecce: Freccia[]; punti: number[] } | null = null;
  for (const auf of AUF) {
    const rif = (auf ? base(kp).applyAlg(auf) : base(kp)).patternData;
    const frecce: Freccia[] = [];
    const fermi = { spigolo: [] as Casella[], angolo: [] as Casella[] };
    let spostati = 0, lungo = 0;
    for (const [orbita, tipo] of [["EDGES", "spigolo"], ["CORNERS", "angolo"]] as const) {
      const caselle = CASELLE[orbita];
      const mossi = new Set<number>();
      for (const ciclo of cicli(alg, p, rif, orbita)) {
        ciclo.forEach((pos) => mossi.add(pos));
        spostati += ciclo.length;
        lungo = Math.max(lungo, ciclo.length);
        if (ciclo.length === 2) {
          frecce.push({ tipo, da: caselle.get(ciclo[0]!)!, a: caselle.get(ciclo[1]!)!, doppia: true });
        } else {
          ciclo.forEach((pos, i) => frecce.push({
            tipo, da: caselle.get(pos)!, a: caselle.get(ciclo[(i + 1) % ciclo.length]!)!, doppia: false,
          }));
        }
      }
      for (const [pos, casella] of caselle) if (!mossi.has(pos)) fermi[tipo].push(casella);
    }
    const blocchi = fermi.angolo.reduce((n, [ca, ra]) =>
      n + fermi.spigolo.filter(([cs, rs]) => Math.abs(ca - cs) + Math.abs(ra - rs) === 1).length, 0);
    // Le regole 1-3 come punteggio, più piccolo è meglio (i blocchi contano in negativo).
    // A parità piena resta la U provata prima: regola 4.
    const punti = [spostati, lungo, -blocchi];
    if (!migliore || vienePrima(punti, migliore.punti)) migliore = { frecce, punti };
  }
  return migliore!.frecce;
}

/** Confronto in ordine, come fra parole nel dizionario: decide il primo valore diverso. */
function vienePrima(a: number[], b: number[]): boolean {
  const i = a.findIndex((v, k) => v !== b[k]);
  return i >= 0 && a[i]! < b[i]!;
}
