/**
 * La guida allo scramble: segue le mosse che fai sul cubo smart e dice a che punto sei. Se
 * sbagli (giri un'altra faccia, o nel verso sbagliato oltre il dovuto) mostra come tornare indietro,
 * e quando hai annullato riprende da dove eri. Una U2 va bene in qualunque verso (U U o U' U').
 *
 * Lavora nella notazione del cubo (bianco sopra, verde davanti), come lo scramble WCA che leggi.
 */
import { aTesto, canonica, type Faccia, type Giro } from "./notazione.ts";

export interface PassoScramble {
  /** la mossa dello scramble, es. "R2" */
  testo: string;
  f: Faccia;
  /** quarti in senso orario: 1, 2, 3 */
  q: 1 | 2 | 3;
}

export interface StatoGuida {
  passi: PassoScramble[];
  /** quante mosse dello scramble sono fatte */
  fatte: number;
  /** quarti già girati della mossa in corso (0-3, orario) */
  parziale: number;
  /** le mosse sbagliate da annullare, già semplificate */
  errori: Giro[];
}

export function nuovaGuida(scramble: string): StatoGuida {
  const passi = scramble.trim().split(/\s+/).filter(Boolean).map((testo): PassoScramble => {
    const f = testo[0] as Faccia;
    // "R2'" (che il risolutore a volte scrive) è un mezzo giro come "R2"
    const q = testo.includes("2") ? 2 : testo.endsWith("'") ? 3 : 1;
    return { testo, f, q };
  });
  return { passi, fatte: 0, parziale: 0, errori: [] };
}

/** Una mossa del cubo (quarto di giro: "R" o "R'"). Ritorna lo stato nuovo, quello vecchio non cambia. */
export function avanza(g: StatoGuida, mossa: string): StatoGuida {
  const giro: Giro = { f: mossa[0] as Faccia, q: mossa.endsWith("'") ? 3 : 1 };
  if (g.errori.length || finita(g)) return { ...g, errori: canonica([...g.errori, giro]) };
  const passo = g.passi[g.fatte]!;
  if (giro.f !== passo.f) return { ...g, errori: [giro] };
  const parziale = (g.parziale + giro.q) % 4;
  if (parziale === passo.q) return { ...g, fatte: g.fatte + 1, parziale: 0 };
  // Mezzo giro in corso (U di una U2) o verso sbagliato: si aspetta. Tre quarti nel verso
  // sbagliato tornano al punto giusto da soli (U' U' U' = U).
  return { ...g, parziale };
}

export function finita(g: StatoGuida): boolean {
  return g.fatte === g.passi.length && !g.errori.length && g.parziale === 0;
}

/**
 * Se la mossa in corso è a metà o girata al contrario, quanto manca per finirla ("R2" dopo una R'
 * quando serviva R). Vuoto se la mossa non è iniziata.
 */
export function restoDelPasso(g: StatoGuida): string {
  const passo = g.passi[g.fatte];
  if (!passo || !g.parziale) return "";
  const q = (passo.q - g.parziale + 4) % 4;
  return q ? aTesto([{ f: passo.f, q: q as 1 | 2 | 3 }]) : "";
}

/** Cosa fare per rimediare agli errori ("R U'"), nella notazione del cubo. */
export function correzione(g: StatoGuida): string {
  return aTesto([...g.errori].reverse().map((x) => ({ f: x.f, q: (4 - x.q) as 1 | 2 | 3 })));
}
