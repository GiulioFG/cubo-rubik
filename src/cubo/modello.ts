/**
 * Il modello del cubo condiviso fra app e test: stesso motore (cubing.js) che anima il 3D, quindi
 * quello che i test verificano è esattamente quello che si vede sul telefono.
 *
 * Convenzione dell'app: GIALLO SOPRA, VERDE DAVANTI. cubing.js parte da bianco sopra e verde
 * davanti, quindi tutto parte da `z2`. Con z2 ogni pezzo giallo in una posizione U ha
 * orientamento 0 (verificato su cubing 0.66.1): «giallo in alto» si legge come `orientation == 0`.
 */
import { Alg } from "cubing/alg";
import type { KPattern, KPuzzle } from "cubing/kpuzzle";
import { cube3x3x3 } from "cubing/puzzles";

/** Rotazione che porta da «bianco sopra» (default cubing.js) a «giallo sopra, verde davanti». */
export const ORIENTAMENTO = "z2";

/** Posizioni (spaziali) negli array di cubing.js. */
export const SPIGOLI = { UF: 0, UR: 1, UB: 2, UL: 3, DF: 4, DR: 5, DB: 6, DL: 7, FR: 8, FL: 9, BR: 10, BL: 11 } as const;
export const ANGOLI = { UFR: 0, URB: 1, UBL: 2, ULF: 3, DRF: 4, DFL: 5, DLB: 6, DBR: 7 } as const;

/** Le 24 orientazioni del cubo intero, per rimettere i centri a posto dopo un algoritmo con rotazioni. */
const ROTAZIONI: string[] = (() => {
  const r: string[] = [];
  for (const a of ["", "x", "x2", "x'", "z", "z'"]) for (const b of ["", "y", "y2", "y'"]) r.push(`${a} ${b}`.trim());
  return r;
})();

let promessa: Promise<KPuzzle> | null = null;
/** Il puzzle si carica una volta sola: è asincrono perché cubing.js lo scarica a pezzi. */
export function puzzle(): Promise<KPuzzle> {
  return (promessa ??= cube3x3x3.kpuzzle());
}

/** Il cubo risolto nell'orientamento dell'app. */
export function base(kp: KPuzzle): KPattern {
  return kp.defaultPattern().applyAlg(ORIENTAMENTO);
}

export function inverti(alg: string): string {
  return new Alg(alg).invert().toString();
}

/**
 * Rimette i centri come in `base` girando tutto il cubo. Serve per gli algoritmi con una rotazione
 * che non si richiude (es. la V perm con `y`): il «caso» è lo stesso visto da come lo tieni in mano.
 * Ritorna anche la rotazione usata, che il player aggiunge al setup.
 */
export function normalizza(p: KPattern, rif: KPattern): { pattern: KPattern; rotazione: string } {
  const centri = rif.patternData.CENTERS.pieces.join();
  for (const r of ROTAZIONI) {
    const q = r ? p.applyAlg(r) : p;
    if (q.patternData.CENTERS.pieces.join() === centri) return { pattern: q, rotazione: r };
  }
  throw new Error("Centri impossibili da riallineare: l'algoritmo non è valido");
}

/**
 * Il caso che `alg` risolve, come lo vedi tenendo il cubo giallo sopra e verde davanti:
 * base · inverso(alg), riallineato. Con `primaAuf`/`dopoAuf` si guardano le varianti con U iniziali/finali.
 */
export function caso(kp: KPuzzle, alg: string, dopoAuf = "", primaAuf = ""): { pattern: KPattern; rotazione: string } {
  let p = base(kp);
  if (dopoAuf) p = p.applyAlg(dopoAuf);
  p = p.applyAlg(inverti(alg));
  const n = normalizza(p, base(kp));
  return primaAuf ? { pattern: n.pattern.applyAlg(primaAuf), rotazione: n.rotazione } : n;
}

/**
 * Setup da dare al player con `experimental-setup-anchor="start"`: il cubo parte dal caso già
 * riallineato e l'animazione finisce dove finisce davvero (ruotato, se l'algoritmo ruota).
 */
export function setupPerPlayer(kp: KPuzzle, alg: string): string {
  const { rotazione } = caso(kp, alg);
  return [ORIENTAMENTO, inverti(alg), rotazione].filter(Boolean).join(" ");
}
