/**
 * Spezza un algoritmo nei pezzi da mostrare a schermo (mosse e parentesi) e dice, per ogni mossa
 * che il player anima, quale pezzo illuminare. Le ripetizioni come «(R' D' R D)2» si scrivono una
 * volta ma si animano due: la mappa fa ripassare la luce sulle stesse mosse.
 */
import { Alg, Grouping, Move } from "cubing/alg";

export interface Pezzo {
  testo: string;
  tipo: "mossa" | "apre" | "chiude";
}

export interface Scomposto {
  pezzi: Pezzo[];
  /** foglia animata (0, 1, 2…) → indice in `pezzi` della mossa corrispondente */
  pezzoDiFoglia: number[];
}

export function scomponi(alg: string): Scomposto {
  const pezzi: Pezzo[] = [];
  const visita = (a: Alg): number[] => {
    const sequenza: number[] = [];
    for (const nodo of a.childAlgNodes()) {
      const mossa = nodo.as(Move);
      if (mossa) {
        pezzi.push({ testo: mossa.toString(), tipo: "mossa" });
        sequenza.push(pezzi.length - 1);
        continue;
      }
      const gruppo = nodo.as(Grouping);
      if (gruppo) {
        pezzi.push({ testo: "(", tipo: "apre" });
        const dentro = visita(gruppo.alg);
        pezzi.push({ testo: gruppo.amount === 1 ? ")" : `)${gruppo.amount}`, tipo: "chiude" });
        // Ripetizioni negative non ci sono nei dati: se comparissero, la luce sarebbe solo approssimata.
        for (let i = 0; i < Math.abs(gruppo.amount); i++) sequenza.push(...dentro);
      }
      // Pause, commenti, a capo: non si mostrano e non si animano.
    }
    return sequenza;
  };
  const pezzoDiFoglia = visita(new Alg(alg));
  return { pezzi, pezzoDiFoglia };
}

/** Numero di mosse come si contano di solito (una U2 vale una mossa; le rotazioni non contano). */
export function contaMosse(alg: string): number {
  let n = 0;
  for (const m of new Alg(alg).experimentalExpand()) {
    const mossa = m.as(Move);
    if (mossa && !/^[xyz]$/.test(mossa.family)) n++;
  }
  return n;
}
