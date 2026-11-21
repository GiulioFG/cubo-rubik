/**
 * I conti del cronometro, senza DOM: così si possono provare (test/tempi.test.ts).
 *
 * Regole delle gare WCA, che usano tutti i timer da cubo:
 * - un tempo si mostra TRONCATO al centesimo (12.349 s → 12.34, non 12.35);
 * - la «media di 5» (ao5) toglie il migliore e il peggiore e fa la media dei 3 centrali.
 * I tempi scartati non esistono per le medie: si salta al tempo valido precedente.
 */

export interface Tempo {
  /** durata in millisecondi */
  t: number;
  /** quando è stato fatto (Date.now()); fa anche da identificativo */
  d: number;
  /** scartato (es. interrotto): resta nello storico ma non conta */
  s?: true;
}

/** 12.34 · 1:02.34 · 1:00:02.34 — centesimi troncati. */
export function formatta(ms: number): string {
  const cent = Math.floor(Math.max(0, ms) / 10);
  const c = cent % 100;
  const sec = Math.floor(cent / 100);
  const s = sec % 60;
  const min = Math.floor(sec / 60);
  const m = min % 60;
  const h = Math.floor(min / 60);
  const cc = String(c).padStart(2, "0");
  if (h) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${cc}`;
  if (m) return `${m}:${String(s).padStart(2, "0")}.${cc}`;
  return `${s}.${cc}`;
}

export function validi(tempi: Tempo[]): Tempo[] {
  return tempi.filter((x) => !x.s);
}

/**
 * Media di 5 sugli ultimi 5 tempi validi (in ordine di quando sono stati fatti).
 * `null` se i tempi validi sono meno di 5. Ritorna anche quali sono e quali sono stati tolti,
 * per mostrarli come nei timer da gara: (migliore) … (peggiore).
 */
export function mediaDi5(tempi: Tempo[]): { media: number; ultimi: Tempo[]; migliore: Tempo; peggiore: Tempo } | null {
  const ultimi = validi(tempi).slice(-5);
  if (ultimi.length < 5) return null;
  const ordinati = [...ultimi].sort((a, b) => a.t - b.t);
  const centrali = ordinati.slice(1, 4);
  // La media si fa sui millisecondi veri; la troncatura al centesimo la fa formatta().
  const media = centrali.reduce((s, x) => s + x.t, 0) / 3;
  return { media, ultimi, migliore: ordinati[0]!, peggiore: ordinati[4]! };
}

export function migliore(tempi: Tempo[]): Tempo | null {
  return validi(tempi).reduce<Tempo | null>((m, x) => (!m || x.t < m.t ? x : m), null);
}
