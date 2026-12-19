/**
 * Risoluzioni di prova per i test del cubo smart: lo stesso «registratore» della dimostrazione
 * (src/smart/demo.ts), con tempi regolari per poter controllare i numeri.
 */
import { CASI } from "../src/dati/indice-casi.ts";
import { suona, type Pezzo } from "../src/smart/demo.ts";

export type { Pezzo };
export const registra = (pezzi: Pezzo[], passo = 150) => suona(pezzi, passo);
export const alg = (id: string, i = 0) => CASI.get(id)!.algoritmi[i]!;

/** Le quattro coppie di base, una per slot (f2l 1, 2, 3, 6), con la stessa pausa davanti. */
export function coppie(pausa = 800): Pezzo[] {
  return [
    { mosse: alg("f2l-1"), pausa },
    { mosse: `y ${alg("f2l-2")}`, pausa },
    { mosse: `y2 ${alg("f2l-3")}`, pausa },
    { mosse: `y' ${alg("f2l-6")}`, pausa },
  ];
}
