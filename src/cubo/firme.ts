/**
 * Le «firme» dei casi: una stringa che descrive solo quello che conta in uno step, così due
 * algoritmi si possono confrontare («risolvono lo stesso caso?») e un elenco si può contare
 * («ci sono tutte e 57 le OLL, senza doppioni?»). Usate dai test e dal generatore F2L.
 *
 * Tutte le posizioni sono spaziali e lette con il giallo sopra (vedi modello.ts).
 */
import type { KPattern, KPuzzle } from "cubing/kpuzzle";
import { ANGOLI, SPIGOLI, base, caso } from "./modello.ts";

/** Le quattro «aggiustate» dello strato alto (AUF). */
export const AUF = ["", "U", "U2", "U'"] as const;

const CROCE = [SPIGOLI.DF, SPIGOLI.DR, SPIGOLI.DB, SPIGOLI.DL];
const SPIGOLI_CENTRALI = [SPIGOLI.FR, SPIGOLI.FL, SPIGOLI.BR, SPIGOLI.BL];
const ANGOLI_BASSI = [ANGOLI.DRF, ANGOLI.DFL, ANGOLI.DLB, ANGOLI.DBR];
const LL_SPIGOLI = [SPIGOLI.UF, SPIGOLI.UR, SPIGOLI.UB, SPIGOLI.UL];
const LL_ANGOLI = [ANGOLI.UFR, ANGOLI.URB, ANGOLI.UBL, ANGOLI.ULF];

/** Gruppi di posizioni che uno step deve lasciare risolti. */
export const GRUPPI = {
  croce: { EDGES: CROCE, CORNERS: [] as number[] },
  primoStrato: { EDGES: CROCE, CORNERS: ANGOLI_BASSI },
  f2l: { EDGES: [...CROCE, ...SPIGOLI_CENTRALI], CORNERS: ANGOLI_BASSI },
  /** F2L senza lo slot davanti-destra: quello che un algoritmo F2L non deve toccare. */
  f2lAltriSlot: {
    EDGES: [...CROCE, SPIGOLI.FL, SPIGOLI.BR, SPIGOLI.BL],
    CORNERS: [ANGOLI.DFL, ANGOLI.DLB, ANGOLI.DBR],
  },
} as const;

export type Gruppo = keyof typeof GRUPPI;

type Orbita = "EDGES" | "CORNERS";

function aPosto(p: KPattern, rif: KPattern, orbita: Orbita, pos: number): boolean {
  const a = p.patternData[orbita];
  const b = rif.patternData[orbita];
  return a.pieces[pos] === b.pieces[pos] && a.orientation[pos] === b.orientation[pos];
}

/** Tutte le posizioni del gruppo hanno il loro pezzo, girato giusto. */
export function intatto(kp: KPuzzle, p: KPattern, gruppo: Gruppo): boolean {
  const rif = base(kp);
  const g = GRUPPI[gruppo];
  return g.EDGES.every((i) => aPosto(p, rif, "EDGES", i)) && g.CORNERS.every((i) => aPosto(p, rif, "CORNERS", i));
}

/** OLL: quali pezzi dello strato alto hanno il giallo sopra (0 = sì), spigoli | angoli. */
export function firmaOrientamento(p: KPattern): string {
  const e = LL_SPIGOLI.map((i) => p.patternData.EDGES.orientation[i]).join("");
  const c = LL_ANGOLI.map((i) => p.patternData.CORNERS.orientation[i]).join("");
  return `${e}|${c}`;
}

/** Solo gli spigoli dello strato alto: per la croce gialla e la EOLL del 2 look. */
export function firmaSpigoliAlti(p: KPattern): string {
  return firmaOrientamento(p).split("|")[0]!;
}

/** PLL: quale pezzo sta in ogni posizione dello strato alto, e come è girato. */
export function firmaUltimoStrato(p: KPattern): string {
  const d = p.patternData;
  const e = LL_SPIGOLI.map((i) => `${d.EDGES.pieces[i]}${d.EDGES.orientation[i]}`).join(",");
  const c = LL_ANGOLI.map((i) => `${d.CORNERS.pieces[i]}${d.CORNERS.orientation[i]}`).join(",");
  return `${e}|${c}`;
}

/** F2L: dove stanno (e come sono girati) l'angolo e lo spigolo dello slot davanti-destra. */
export function firmaCoppia(kp: KPuzzle, p: KPattern): string {
  const rif = base(kp).patternData;
  const angolo = rif.CORNERS.pieces[ANGOLI.DRF];
  const spigolo = rif.EDGES.pieces[SPIGOLI.FR];
  const d = p.patternData;
  const ia = d.CORNERS.pieces.indexOf(angolo);
  const is = d.EDGES.pieces.indexOf(spigolo);
  return `A${ia}.${d.CORNERS.orientation[ia]} S${is}.${d.EDGES.orientation[is]}`;
}

/** Metodo a strati: dove sta (e come è girato) l'angolo bianco da mettere davanti-destra in basso. */
export function firmaAngoloBianco(kp: KPuzzle, p: KPattern): string {
  const angolo = base(kp).patternData.CORNERS.pieces[ANGOLI.DRF];
  const d = p.patternData.CORNERS;
  const i = d.pieces.indexOf(angolo);
  return `A${i}.${d.orientation[i]}`;
}

export type TipoFirma = "orientamento" | "spigoliAlti" | "ultimoStrato" | "coppia" | "angoloBianco";

export function firma(kp: KPuzzle, p: KPattern, tipo: TipoFirma): string {
  switch (tipo) {
    case "orientamento": return firmaOrientamento(p);
    case "spigoliAlti": return firmaSpigoliAlti(p);
    case "ultimoStrato": return firmaUltimoStrato(p);
    case "coppia": return firmaCoppia(kp, p);
    case "angoloBianco": return firmaAngoloBianco(kp, p);
  }
}

/**
 * La classe del caso: la firma più piccola fra tutte le AUF iniziali (e finali, che contano solo
 * per la PLL). Due algoritmi con la stessa classe risolvono lo stesso caso preso da un altro lato.
 */
export function classe(kp: KPuzzle, alg: string, tipo: TipoFirma): string {
  const finali = tipo === "ultimoStrato" ? AUF : [""];
  let min: string | null = null;
  for (const dopo of finali) {
    for (const prima of AUF) {
      const f = firma(kp, caso(kp, alg, dopo, prima).pattern, tipo);
      if (min === null || f < min) min = f;
    }
  }
  return min!;
}

/** Somma due AUF scritte come mosse U ("", "U", "U2", "U'"). */
function sommaAuf(a: string, b: string): string {
  const q = (m: string) => AUF.indexOf(m as (typeof AUF)[number]);
  return AUF[(q(a) + q(b)) % 4]!;
}

/** Inverso di una AUF. */
function inversoAuf(m: string): string {
  return AUF[(4 - AUF.indexOf(m as (typeof AUF)[number])) % 4]!;
}

/** Mette una AUF davanti (o in coda) all'algoritmo, fondendola con una U già presente. */
export function conAuf(alg: string, prima: string, dopo: string): string {
  const mosse = alg.trim().split(/\s+/);
  if (prima) {
    if (AUF.includes(mosse[0] as (typeof AUF)[number])) mosse[0] = sommaAuf(prima, mosse[0]!);
    else mosse.unshift(prima);
  }
  if (dopo) {
    const u = mosse.length - 1;
    if (AUF.includes(mosse[u] as (typeof AUF)[number])) mosse[u] = sommaAuf(mosse[u]!, dopo);
    else mosse.push(dopo);
  }
  return mosse.filter(Boolean).join(" ");
}

/**
 * Riscrive `alternativo` con le AUF che servono a fargli risolvere ESATTAMENTE il caso mostrato
 * dal principale (stessa firma, non solo stessa classe): così cambiando variante nel player il
 * cubo di partenza non salta. `null` se non risolvono lo stesso caso.
 */
export function allinea(kp: KPuzzle, principale: string, alternativo: string, tipo: TipoFirma): string | null {
  const obiettivo = firma(kp, caso(kp, principale).pattern, tipo);
  const finali = tipo === "ultimoStrato" ? AUF : [""];
  for (const dopo of finali) {
    for (const prima of AUF) {
      const f = firma(kp, caso(kp, alternativo, dopo, prima).pattern, tipo);
      if (f === obiettivo) return conAuf(alternativo, inversoAuf(prima), inversoAuf(dopo));
    }
  }
  return null;
}
