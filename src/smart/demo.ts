/**
 * Una risoluzione dimostrativa, per vedere analisi e consigli prima che arrivi il cubo (e per i
 * test). Si costruisce al contrario: una soluzione CFOP vera fatta con gli algoritmi dell'app, lo
 * scramble è il suo inverso, e la si «suona» come la manderebbe il cubo (quarti di giro, notazione
 * del cubo, tempi con un po' di irregolarità umana).
 */
import { inverti } from "../cubo/modello.ts";
import { CASI } from "../dati/indice-casi.ts";
import type { Registrazione } from "./analisi.ts";
import { aTesto, giriDiFaccia, traduci, traduciAlg } from "./notazione.ts";

/** Un pezzo di soluzione, nella notazione dell'app, e la pausa (ms) prima della sua prima mossa. */
export interface Pezzo {
  mosse: string;
  pausa?: number;
}

const alg = (id: string) => CASI.get(id)!.algoritmi[0]!;

/**
 * Suona i pezzi come il cubo: quarti di giro (U2 → U U), notazione del cubo (bianco sopra),
 * `passo` ms a mossa. Con `umano` ogni intervallo cambia un po' (sempre uguale fra due chiamate)
 * e il secondo quarto di una mossa doppia arriva prima, perché è un gesto solo.
 */
export function suona(pezzi: Pezzo[], passo = 150, umano = false): Registrazione {
  const soluzione = pezzi.map((p) => aTesto(giriDiFaccia(p.mosse))).join(" ");
  const mosse: string[] = [];
  const tempi: number[] = [];
  let ora = 0;
  let seme = 7;
  const caso = () => ((seme = (seme * 9301 + 49297) % 233280) / 233280);
  for (const p of pezzi) {
    giriDiFaccia(p.mosse).forEach((g, i) => {
      const quarti = g.q === 2 ? [g.f, g.f] : [g.q === 1 ? g.f : `${g.f}'`];
      quarti.forEach((q, j) => {
        if (mosse.length) {
          const base = i === 0 && j === 0 && p.pausa ? p.pausa : umano && j === 1 ? passo * 0.5 : passo;
          ora += umano ? Math.round(base * (0.75 + caso() * 0.5)) : base;
        }
        mosse.push(traduci(q));
        tempi.push(ora);
      });
    });
  }
  // l'inverso di una U2 cubing.js lo scrive U2': per chi legge è sempre U2
  return { scramble: traduciAlg(inverti(soluzione)).replace(/2'/g, "2"), mosse, tempi };
}

/** La dimostrazione: croce lunga, una coppia con una pausa, OLL e PLL in due passi. */
export function risoluzioneDemo(): Registrazione {
  return suona([
    { mosse: "R2 F' L D B2 F R' D2 B" },
    { mosse: alg("f2l-5"), pausa: 700 },
    { mosse: `y ${alg("f2l-2")}`, pausa: 600 },
    { mosse: `y2 ${alg("f2l-7")}`, pausa: 1900 },
    { mosse: `y' ${alg("f2l-3")}`, pausa: 650 },
    { mosse: alg("eoll-l"), pausa: 900 },
    { mosse: `U ${alg("oll-26")}`, pausa: 800 },
    { mosse: `U2 ${alg("pll-t")} U`, pausa: 1500 },
  ], 170, true);
}
