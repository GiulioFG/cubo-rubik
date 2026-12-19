/**
 * Come migliorare, a partire dall'analisi di una risoluzione (e, se ci sono, dalle tue medie).
 * Niente frasi generiche: ogni consiglio nasce da un numero misurato e porta una stima di quanto
 * tempo ti farebbe risparmiare, così si mostrano prima quelli che pesano di più.
 * Restituisce CODICI con i loro numeri: le frasi le scrive i18n.ts nella lingua scelta.
 *
 * Le soglie sono quelle che usano gli allenatori di speedcubing per chi sta fra 15 e 40 secondi:
 * croce entro 8 mosse, coppie senza fermarsi più di mezzo secondo, OLL/PLL riconosciute in meno
 * di un secondo.
 */
import { PAUSA, type Analisi, type Fase } from "./analisi.ts";

export type FaseCfop = "croce" | "f2l" | "oll" | "pll";

export type Consiglio =
  | { tipo: "croceLunga"; mosse: number; ottimale: number; soluzione: string; risparmio: number }
  | { tipo: "pausaCoppia"; n: number; ms: number; risparmio: number }
  | { tipo: "coppiaLunga"; n: number; caso: string; mosse: number; migliore: string; mosseMigliore: number; risparmio: number }
  | { tipo: "coppiaIncastrata"; n: number; risparmio: number }
  | { tipo: "dueLook"; fase: "oll" | "pll"; caso: string; risparmio: number }
  | { tipo: "algLungo"; fase: "oll" | "pll"; caso: string; mosse: number; migliore: string; mosseMigliore: number; risparmio: number }
  | { tipo: "riconoscimentoLento"; fase: "oll" | "pll"; caso: string | null; ms: number; risparmio: number }
  | { tipo: "pauseDentro"; fase: FaseCfop; ms: number; risparmio: number }
  | { tipo: "sprecati"; n: number; risparmio: number }
  | { tipo: "sopraMedia"; fase: FaseCfop; ms: number; media: number; risparmio: number };

/** Le soglie, in un posto solo. */
export const SOGLIE = {
  croceMosseInPiu: 3,
  pausaCoppia: 900,
  obiettivoPausaCoppia: 400,
  coppiaMosseInPiu: 4,
  algMosseInPiu: 3,
  riconoscimento: 1200,
  obiettivoRiconoscimento: 600,
  pauseDentro: 600,
  sprecati: 3,
  sopraMedia: 1.3,
} as const;

/** Tempo medio per mossa di una fase (o della risoluzione, se la fase non ha mosse). */
function msPerMossa(f: Fase | undefined, a: Analisi): number {
  if (f && f.mosse > 0 && f.esecuzione > 0) return f.esecuzione / f.mosse;
  return a.mosse ? a.totale / a.mosse : 300;
}

/** Tempo di ogni fase CFOP (le quattro coppie insieme), per confrontarlo con le tue medie. */
export function tempiFasi(a: Analisi): Partial<Record<FaseCfop, number>> {
  const out: Partial<Record<FaseCfop, number>> = {};
  for (const f of a.fasi) {
    const k: FaseCfop = f.tipo === "coppia" ? "f2l" : f.tipo;
    out[k] = (out[k] ?? 0) + (f.fine - f.inizio);
  }
  return out;
}

export function consigli(a: Analisi, medie: Partial<Record<FaseCfop, number>> = {}): Consiglio[] {
  const out: Consiglio[] = [];
  const croce = a.fasi.find((f) => f.tipo === "croce");

  // Croce: quante mosse in più della più corta.
  if (croce && a.croce.mosse - a.croce.lunghezzaOttimale >= SOGLIE.croceMosseInPiu) {
    out.push({
      tipo: "croceLunga", mosse: a.croce.mosse, ottimale: a.croce.lunghezzaOttimale, soluzione: a.croce.ottimale,
      risparmio: (a.croce.mosse - a.croce.lunghezzaOttimale) * msPerMossa(croce, a),
    });
  }

  for (const f of a.fasi) {
    if (f.saltata) continue;
    if (f.tipo === "coppia") {
      const n = f.n!;
      if (f.riconoscimento > SOGLIE.pausaCoppia) {
        out.push({ tipo: "pausaCoppia", n, ms: f.riconoscimento, risparmio: f.riconoscimento - SOGLIE.obiettivoPausaCoppia });
      }
      if (f.incastrata) out.push({ tipo: "coppiaIncastrata", n, risparmio: 4 * msPerMossa(f, a) });
      else if (f.caso && f.caso.usato === null && f.caso.mosse - f.caso.migliore.mosse >= SOGLIE.coppiaMosseInPiu) {
        out.push({
          tipo: "coppiaLunga", n, caso: f.caso.caso, mosse: f.caso.mosse, migliore: f.caso.migliore.testo, mosseMigliore: f.caso.migliore.mosse,
          risparmio: (f.caso.mosse - f.caso.migliore.mosse) * msPerMossa(f, a),
        });
      }
    }
    if (f.tipo === "oll" || f.tipo === "pll") {
      if (f.look === 2 && f.caso && f.parti) {
        // Con un look solo: niente seconda pausa e le mosse dell'algoritmo diretto.
        const secondaPausa = f.pausaLook ?? 0;
        const mosseInPiu = Math.max(0, f.caso.mosse - f.caso.migliore.mosse);
        out.push({ tipo: "dueLook", fase: f.tipo, caso: f.caso.caso, risparmio: secondaPausa + mosseInPiu * msPerMossa(f, a) });
      } else if (f.caso && f.caso.usato === null && f.caso.mosse - f.caso.migliore.mosse >= SOGLIE.algMosseInPiu) {
        out.push({
          tipo: "algLungo", fase: f.tipo, caso: f.caso.caso, mosse: f.caso.mosse, migliore: f.caso.migliore.testo, mosseMigliore: f.caso.migliore.mosse,
          risparmio: (f.caso.mosse - f.caso.migliore.mosse) * msPerMossa(f, a),
        });
      }
      if (f.riconoscimento > SOGLIE.riconoscimento) {
        out.push({ tipo: "riconoscimentoLento", fase: f.tipo, caso: f.caso?.caso ?? null, ms: f.riconoscimento, risparmio: f.riconoscimento - SOGLIE.obiettivoRiconoscimento });
      }
    }
  }

  // Pause dentro le fasi (dopo aver iniziato a girare): sommate per fase CFOP.
  const pause: Partial<Record<FaseCfop, number>> = {};
  for (const f of a.fasi) {
    const k: FaseCfop = f.tipo === "coppia" ? "f2l" : f.tipo;
    // nel 2 look la pausa fra i due passi è già nel consiglio «dueLook»
    const p = Math.max(0, f.pause - Math.max(0, (f.pausaLook ?? 0) - PAUSA));
    pause[k] = (pause[k] ?? 0) + p;
  }
  for (const [k, ms] of Object.entries(pause) as [FaseCfop, number][]) {
    if (ms > SOGLIE.pauseDentro) out.push({ tipo: "pauseDentro", fase: k, ms, risparmio: ms });
  }

  if (a.sprecati >= SOGLIE.sprecati) out.push({ tipo: "sprecati", n: a.sprecati, risparmio: a.sprecati * (a.mosse ? a.totale / a.mosse / 2 : 150) });

  // Rispetto alle tue medie (solo se ce ne sono).
  const tempi = tempiFasi(a);
  for (const [k, ms] of Object.entries(tempi) as [FaseCfop, number][]) {
    const m = medie[k];
    if (m && ms > m * SOGLIE.sopraMedia && ms - m > 1000) out.push({ tipo: "sopraMedia", fase: k, ms, media: m, risparmio: ms - m });
  }

  return out.sort((x, y) => y.risparmio - x.risparmio);
}
