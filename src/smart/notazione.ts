/**
 * Le mosse come le racconta il cubo smart, e come le scrive l'app.
 *
 * Il cubo GAN dice quale FACCIA ha girato riconoscendola dal centro, nella convenzione WCA:
 * bianco = U, verde = F, rosso = R. L'app tiene giallo sopra e verde davanti (z2, vedi
 * cubo/modello.ts): il bianco è sotto e il rosso a sinistra. Quindi U↔D e R↔L, F e B restano.
 * La traduzione è la stessa nei due versi.
 *
 * Il cubo non vede rotazioni, mosse larghe o di strato centrale: vede solo quale faccia gira
 * rispetto ai centri. Una `r` arriva come `L` (r = L x), una `M` come `R L'`. Per confrontare
 * quello che hai fatto con un algoritmo scritto bisogna quindi riscrivere anche l'algoritmo in
 * «giri di faccia rispetto ai centri»: lo fa giriDiFaccia().
 */
import { Alg, Move } from "cubing/alg";

const SCAMBIO: Record<string, string> = { U: "D", D: "U", R: "L", L: "R", F: "F", B: "B" };

/** "R'" del cubo → "L'" dell'app (e viceversa). */
export function traduci(mossa: string): string {
  const f = SCAMBIO[mossa[0]!];
  if (!f) throw new Error(`Mossa del cubo non riconosciuta: ${mossa}`);
  return f + mossa.slice(1);
}

export function traduciAlg(alg: string): string {
  return alg.trim() ? alg.trim().split(/\s+/).map(traduci).join(" ") : "";
}

/** Un giro di faccia rispetto ai centri: q = quarti di giro in senso orario (1, 2, 3). */
export interface Giro {
  f: Faccia;
  q: 1 | 2 | 3;
}

export type Faccia = "U" | "D" | "R" | "L" | "F" | "B";

const OPPOSTA: Record<Faccia, Faccia> = { U: "D", D: "U", R: "L", L: "R", F: "B", B: "F" };
/** Asse di ogni faccia e ordine fisso dentro l'asse, per confrontare R L e L R come uguali. */
const ASSE: Record<Faccia, number> = { U: 0, D: 0, R: 1, L: 1, F: 2, B: 2 };
const ORDINE: Record<Faccia, number> = { U: 0, D: 1, R: 0, L: 1, F: 0, B: 1 };

/**
 * Le rotazioni intere: dopo una `x` la faccia che vedi sopra è quella che prima era davanti.
 * Ogni voce: posizione nello spazio ← da quale posizione arriva.
 */
const ROTAZIONE: Record<"x" | "y" | "z", Partial<Record<Faccia, Faccia>>> = {
  x: { U: "F", F: "D", D: "B", B: "U" },
  y: { F: "R", R: "B", B: "L", L: "F" },
  z: { U: "L", L: "D", D: "R", R: "U" },
};

/** Mossa larga → faccia opposta che gira davvero rispetto ai centri, e rotazione che si porta dietro. */
const LARGA: Record<string, { faccia: Faccia; rot: "x" | "y" | "z"; verso: 1 | -1 }> = {
  r: { faccia: "R", rot: "x", verso: 1 },
  l: { faccia: "L", rot: "x", verso: -1 },
  u: { faccia: "U", rot: "y", verso: 1 },
  d: { faccia: "D", rot: "y", verso: -1 },
  f: { faccia: "F", rot: "z", verso: 1 },
  b: { faccia: "B", rot: "z", verso: -1 },
};

/** Strato centrale → le due facce che girano (con il loro verso) e la rotazione. M segue L, E segue D, S segue F. */
const STRATO: Record<string, { giri: [Faccia, 1 | -1][]; rot: "x" | "y" | "z"; verso: 1 | -1 }> = {
  M: { giri: [["L", -1], ["R", 1]], rot: "x", verso: -1 },
  E: { giri: [["D", -1], ["U", 1]], rot: "y", verso: -1 },
  S: { giri: [["F", -1], ["B", 1]], rot: "z", verso: 1 },
};

const q4 = (n: number) => (((n % 4) + 4) % 4) as 0 | 1 | 2 | 3;

/**
 * Riscrive un algoritmo dell'app (con rotazioni, mosse larghe, M/E/S) come il cubo smart lo
 * vedrebbe eseguire: solo giri delle sei facce, riconosciute dal centro. Le facce sono quelle
 * dell'app (giallo = U) PRIMA di qualunque rotazione: è il sistema fisso dei centri.
 */
export function giriDiFaccia(alg: string): Giro[] {
  // spazio[X] = quale centro si trova ora nella posizione X
  let spazio: Record<Faccia, Faccia> = { U: "U", D: "D", R: "R", L: "L", F: "F", B: "B" };
  const ruota = (asse: "x" | "y" | "z", quanti: number) => {
    for (let k = 0; k < q4(quanti); k++) {
      const nuovo = { ...spazio };
      for (const [dove, da] of Object.entries(ROTAZIONE[asse])) nuovo[dove as Faccia] = spazio[da as Faccia];
      spazio = nuovo;
    }
  };
  const out: Giro[] = [];
  const gira = (posizione: Faccia, quanti: number) => {
    const q = q4(quanti);
    if (q) out.push({ f: spazio[posizione], q });
  };

  for (const nodo of new Alg(alg).experimentalExpand()) {
    const m = nodo.as(Move);
    if (!m) continue; // pause e commenti
    const fam = m.family;
    const n = m.amount;
    if (fam === "x" || fam === "y" || fam === "z") ruota(fam, n);
    else if (fam in OPPOSTA && !m.innerLayer) gira(fam as Faccia, n);
    else if (fam in LARGA || (fam.endsWith("w") && fam[0]!.toLowerCase() in LARGA)) {
      const l = LARGA[fam.endsWith("w") ? fam[0]!.toLowerCase() : fam]!;
      gira(OPPOSTA[l.faccia], n);
      ruota(l.rot, l.verso * n);
    } else if (fam in STRATO) {
      const s = STRATO[fam]!;
      for (const [f, v] of s.giri) gira(f, v * n);
      ruota(s.rot, s.verso * n);
    } else throw new Error(`Mossa non gestita: ${m.toString()}`);
  }
  return out;
}

export function aTesto(giri: Giro[]): string {
  return giri.map((g) => g.f + (g.q === 1 ? "" : g.q === 2 ? "2" : "'")).join(" ");
}

/**
 * Forma canonica: giri della stessa faccia fusi (U U → U2, R R' → niente) e, dentro ogni gruppo
 * di mosse sullo stesso asse (R L R' …), le facce in ordine fisso. Due sequenze che fanno la stessa
 * cosa nello stesso modo hanno la stessa forma canonica, anche se il cubo ha spezzato una U2 in U U.
 */
export function canonica(giri: Giro[]): Giro[] {
  // Quando un gruppo si annulla (R R'), i due gruppi ai lati possono toccarsi e fondersi:
  // si ripassa finché una passata non toglie più niente.
  let ora = giri;
  for (;;) {
    const dopo = passata(ora);
    if (dopo.length === ora.length) return dopo;
    ora = dopo;
  }
}

function passata(giri: Giro[]): Giro[] {
  const out: Giro[] = [];
  let i = 0;
  while (i < giri.length) {
    const asse = ASSE[giri[i]!.f];
    const somma: Partial<Record<Faccia, number>> = {};
    while (i < giri.length && ASSE[giri[i]!.f] === asse) {
      const g = giri[i]!;
      somma[g.f] = (somma[g.f] ?? 0) + g.q;
      i++;
    }
    for (const f of (Object.keys(somma) as Faccia[]).sort((a, b) => ORDINE[a] - ORDINE[b])) {
      const q = q4(somma[f]!);
      if (q) out.push({ f, q });
    }
  }
  return out;
}

/** Mosse in metrica HTM (U2 conta 1), dopo aver fuso i giri: come contano i timer per cubi smart. */
export function contaHtm(giri: Giro[]): number {
  return canonica(giri).length;
}

/** Toglie i giri di U all'inizio e alla fine: le «aggiustate» (AUF) non fanno parte dell'algoritmo. */
export function senzaAuf(giri: Giro[]): Giro[] {
  let a = 0, b = giri.length;
  while (a < b && giri[a]!.f === "U") a++;
  while (b > a && giri[b - 1]!.f === "U") b--;
  return giri.slice(a, b);
}

/** Uguali come esecuzione: stessa forma canonica, AUF iniziale e finale escluse. */
export function stessaEsecuzione(a: Giro[], b: Giro[]): boolean {
  const x = senzaAuf(canonica(a)), y = senzaAuf(canonica(b));
  return x.length === y.length && x.every((g, i) => g.f === y[i]!.f && g.q === y[i]!.q);
}

/** L'algoritmo eseguito da uno qualunque dei quattro lati (y, y2, y' prima di partire). */
export function daiQuattroLati(alg: string): Giro[][] {
  return ["", "y", "y2", "y'"].map((r) => giriDiFaccia(`${r} ${alg}`.trim()));
}
