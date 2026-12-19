/**
 * I tempi delle mosse. Il cubo GAN mette su ogni mossa l'istante preciso del SUO orologio, che
 * non dipende dai ritardi del Bluetooth; ma il suo orologio corre un po' più veloce o più lento
 * di quello del telefono. Come fa csTimer (Chen Shuang): retta dei minimi quadrati fra i due
 * orologi sulle mosse della risoluzione, e i tempi del cubo riportati in millisecondi «veri».
 * Senza tempi del cubo (simulatore, o mossa recuperata dopo un buco) si usano quelli del telefono.
 */

export interface TempoMossa {
  /** performance.now() del telefono quando è arrivata */
  locale: number;
  /** orologio interno del cubo (ms), se c'è */
  cubo: number | null;
  /** mossa recuperata dopo un buco: `locale` è l'arrivo in ritardo, non l'istante vero */
  recuperata?: boolean;
}

/**
 * Riempie i buchi di una serie (null) per interpolazione lineare fra i vicini noti; agli estremi
 * copia il vicino. Se non c'è nessun valore noto restituisce null.
 */
function riempi(v: (number | null)[]): number[] | null {
  const noti = v.flatMap((x, i) => (x === null ? [] : [i]));
  if (!noti.length) return null;
  return v.map((x, i) => {
    if (x !== null) return x;
    const dopo = noti.find((j) => j > i);
    const prima = [...noti].reverse().find((j) => j < i);
    if (prima === undefined) return v[dopo!]!;
    if (dopo === undefined) return v[prima]!;
    return v[prima]! + ((v[dopo]! - v[prima]!) * (i - prima)) / (dopo - prima);
  });
}

/** Millisecondi dalla prima mossa, uno per mossa: il primo è 0, mai all'indietro. */
export function tempiDallaPrima(m: TempoMossa[]): number[] {
  if (!m.length) return [];
  // Le mosse recuperate non hanno un istante affidabile: lo si stima dalle vicine.
  const locali = riempi(m.map((x) => (x.recuperata ? null : x.locale))) ?? m.map((x) => x.locale);
  const cubi = riempi(m.map((x) => x.cubo));
  const conCubo = m.flatMap((x, i) => (x.cubo === null || x.recuperata ? [] : [{ locale: locali[i]!, cubo: x.cubo }]));
  let stima: (i: number) => number = (i) => locali[i]!;
  if (conCubo.length >= 3 && cubi) {
    const n = conCubo.length;
    const mx = conCubo.reduce((s, x) => s + x.cubo, 0) / n;
    const my = conCubo.reduce((s, x) => s + x.locale, 0) / n;
    let sxy = 0, sxx = 0;
    for (const x of conCubo) {
      sxy += (x.cubo - mx) * (x.locale - my);
      sxx += (x.cubo - mx) ** 2;
    }
    const a = sxx > 0 ? sxy / sxx : 1;
    // Un orologio sballato di più del 5% non è deriva: è un dato rovinato, meglio il telefono.
    if (a > 0.95 && a < 1.05) stima = (i) => my + a * (cubi[i]! - mx);
  }
  const grezzi = m.map((_, i) => stima(i));
  const t0 = grezzi[0]!;
  let prima = 0;
  return grezzi.map((v) => (prima = Math.max(prima, Math.round(v - t0))));
}
