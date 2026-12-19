/**
 * Le tendenze su tante risoluzioni: medie per fase, quanto spesso fai OLL e PLL in un look,
 * i casi che ti costano di più e quelli che conviene imparare per primi (quelli che ti capitano
 * e risolvi ancora in due passi). Solo conti, niente DOM.
 */
import type { Analisi } from "./analisi.ts";
import { tempiFasi, type FaseCfop } from "./consigli.ts";

export interface CasoInStatistica {
  caso: string;
  fase: "oll" | "pll";
  volte: number;
  /** tempo medio della fase (riconoscimento compreso), ms */
  media: number;
  /** volte in cui l'hai fatto in due passi */
  dueLook: number;
}

export interface Statistiche {
  /** risoluzioni complete considerate */
  n: number;
  totale: number;
  medie: Partial<Record<FaseCfop, number>>;
  riconoscimento: { f2l: number; oll: number; pll: number };
  tps: number;
  mosse: number;
  /** quota (0-1) di OLL / PLL fatte in un look, sulle volte in cui c'era un caso da fare */
  unLook: { oll: number | null; pll: number | null };
  /** i casi più lenti in media, al massimo 5 */
  lenti: CasoInStatistica[];
  /** casi fatti in due passi, dal più frequente: da imparare per primi */
  daImparare: CasoInStatistica[];
}

const media = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);

export function statistiche(analisi: Analisi[]): Statistiche {
  const complete = analisi.filter((a) => a.completa);
  const medie: Partial<Record<FaseCfop, number>> = {};
  for (const k of ["croce", "f2l", "oll", "pll"] as FaseCfop[]) {
    const xs = complete.map((a) => tempiFasi(a)[k]).filter((x): x is number => x !== undefined);
    if (xs.length) medie[k] = media(xs);
  }

  const ric = (tipo: "coppia" | "oll" | "pll") =>
    media(complete.flatMap((a) => a.fasi.filter((f) => f.tipo === tipo && !f.saltata).map((f) => f.riconoscimento)));

  const casi = new Map<string, CasoInStatistica & { tempi: number[] }>();
  const look = { oll: [0, 0], pll: [0, 0] };
  for (const a of complete) {
    for (const f of a.fasi) {
      if ((f.tipo !== "oll" && f.tipo !== "pll") || f.saltata || !f.caso) continue;
      look[f.tipo][1]!++;
      if (f.look !== 2) look[f.tipo][0]!++;
      const c = casi.get(f.caso.caso) ?? { caso: f.caso.caso, fase: f.tipo, volte: 0, media: 0, dueLook: 0, tempi: [] };
      c.volte++;
      c.tempi.push(f.fine - f.inizio);
      if (f.look === 2) c.dueLook++;
      casi.set(c.caso, c);
    }
  }
  const elenco = [...casi.values()].map(({ tempi, ...c }) => ({ ...c, media: media(tempi) }));

  return {
    n: complete.length,
    totale: media(complete.map((a) => a.totale)),
    medie,
    riconoscimento: { f2l: ric("coppia"), oll: ric("oll"), pll: ric("pll") },
    tps: media(complete.map((a) => a.tps)),
    mosse: media(complete.map((a) => a.mosse)),
    unLook: {
      oll: look.oll[1] ? look.oll[0]! / look.oll[1]! : null,
      pll: look.pll[1] ? look.pll[0]! / look.pll[1]! : null,
    },
    lenti: [...elenco].sort((x, y) => y.media - x.media).slice(0, 5),
    daImparare: elenco.filter((c) => c.dueLook > 0).sort((x, y) => y.dueLook - x.dueLook || y.media - x.media),
  };
}
