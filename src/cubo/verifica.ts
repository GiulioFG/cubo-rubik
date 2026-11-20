/**
 * Controlla una variante scritta da chi usa l'app: risolve DAVVERO il caso mostrato?
 *
 * Non confronta firme (come fanno i test sui dati): esegue le mosse sul cubo così come lo vedi
 * nel player e guarda se, alla fine, è a posto quello che quel passo deve sistemare — e solo
 * quello: una OLL deve lasciare il giallo tutto sopra, non importa dove finiscano i pezzi.
 * Se la sequenza funziona partendo da un altro lato, aggiunge lei la U che serve (e lo dice),
 * così nel player il cubo di partenza resta quello del caso.
 */
import { Alg } from "cubing/alg";
import type { KPattern, KPuzzle } from "cubing/kpuzzle";
import type { Caso } from "../dati/tipi.ts";
import { AUF, conAuf, firmaOrientamento, firmaSpigoliAlti, intatto } from "./firme.ts";
import { ANGOLI, SPIGOLI, base, caso, normalizza } from "./modello.ts";

/**
 * Ripulisce quello che arriva dalla tastiera dell'iPhone: la «punteggiatura smart» trasforma
 * l'apostrofo in ’, e c'è chi separa le mosse con virgole.
 */
export function pulisciTesto(t: string): string {
  return t.replace(/[’‘´`′ʼ]/g, "'").replace(/[\s,;]+/g, " ").trim();
}

interface Controllo {
  /** Detto come lo direbbe una persona: compare nel messaggio se non è a posto. */
  nome: string;
  ok(p: KPattern): boolean;
}

const LL_SPIGOLI = [SPIGOLI.UF, SPIGOLI.UR, SPIGOLI.UB, SPIGOLI.UL];
const LL_ANGOLI = [ANGOLI.UFR, ANGOLI.URB, ANGOLI.UBL, ANGOLI.ULF];

function controlli(kp: KPuzzle, c: Caso): Controllo[] {
  const rif = base(kp).patternData;
  const f2l: Controllo = { nome: "i primi due strati non sono a posto", ok: (p) => intatto(kp, p, "f2l") };
  const gialloSopra: Controllo = { nome: "il giallo non è tutto sopra", ok: (p) => firmaOrientamento(p) === "0000|0000" };
  const croceGialla: Controllo = { nome: "la croce gialla non è fatta", ok: (p) => firmaSpigoliAlti(p) === "0000" };
  const spigoli: Controllo = {
    nome: "gli spigoli gialli non sono al loro posto",
    ok: (p) => LL_SPIGOLI.every((i) => p.patternData.EDGES.pieces[i] === rif.EDGES.pieces[i] && p.patternData.EDGES.orientation[i] === 0),
  };
  const angoliAlPosto: Controllo = {
    nome: "gli angoli gialli non sono al loro posto",
    ok: (p) => LL_ANGOLI.every((i) => p.patternData.CORNERS.pieces[i] === rif.CORNERS.pieces[i]),
  };
  const risolto: Controllo = {
    nome: "il cubo non è risolto",
    ok: (p) => f2l.ok(p) && spigoli.ok(p) && LL_ANGOLI.every((i) => p.patternData.CORNERS.pieces[i] === rif.CORNERS.pieces[i] && p.patternData.CORNERS.orientation[i] === 0),
  };
  switch (c.insieme) {
    case "oll": return [f2l, gialloSopra];
    case "eoll": return [f2l, croceGialla];
    case "pll": return [risolto];
    case "f2l": return [f2l];
    case "principiante":
      switch (c.colorazione) {
        case "croce": return [{ nome: "la croce bianca non è fatta", ok: (p) => intatto(kp, p, "croce") }];
        case "primoStrato": return [{ nome: "la faccia bianca non è completa", ok: (p) => intatto(kp, p, "primoStrato") }];
        case "secondoStrato": return [f2l];
        case "eoll": return [f2l, croceGialla];
        case "spigoliGialli": return [f2l, spigoli];
        case "pll": return [f2l, spigoli, angoliAlPosto];
        default: return [risolto];
      }
  }
}

export type Esito =
  | { stato: "vuoto" }
  /** la notazione non si legge */
  | { stato: "errore"; messaggio: string }
  /** si legge, ma non risolve il caso */
  | { stato: "no"; messaggio: string; alg: string }
  /** risolve: `alg` è quella da salvare, con le eventuali U aggiunte */
  | { stato: "ok"; alg: string; aggiunta: string };

/** Prova la sequenza sul cubo del caso; lancia se contiene una mossa che il cubo non conosce. */
function esegui(kp: KPuzzle, partenza: KPattern, prima: string, alg: string): { pattern: KPattern; rotazione: string } {
  let p = partenza;
  if (prima) p = p.applyAlg(prima);
  if (alg) p = p.applyAlg(alg);
  return normalizza(p, base(kp));
}

export function verificaVariante(kp: KPuzzle, c: Caso, testo: string, esistenti: string[] = []): Esito {
  const pulito = pulisciTesto(testo);
  if (!pulito) return { stato: "vuoto" };

  let alg: string;
  try {
    alg = new Alg(pulito).toString();
  } catch {
    // Cerca la prima mossa che non si legge, per dirla per nome.
    const sbagliata = pulito.split(" ").find((m) => { try { new Alg(m); return false; } catch { return true; } });
    return { stato: "errore", messaggio: sbagliata ? `Non riconosco «${sbagliata}»` : "Non riesco a leggere la sequenza" };
  }

  const partenza = caso(kp, c.algoritmi[0]!).pattern;
  const cs = controlli(kp, c);
  try {
    esegui(kp, partenza, "", alg);
  } catch {
    const sbagliata = alg.split(" ").find((m) => { try { partenza.applyAlg(m); return false; } catch { return true; } });
    return { stato: "errore", messaggio: sbagliata ? `«${sbagliata}» non è una mossa del cubo 3×3` : "Contiene una mossa che il cubo non conosce" };
  }

  // Prima senza aggiunte, poi con una U prima e/o dopo: vince la combinazione più semplice.
  for (const dopo of AUF) {
    for (const prima of AUF) {
      const { pattern, rotazione } = esegui(kp, partenza, prima, alg);
      const finale = dopo ? pattern.applyAlg(dopo) : pattern;
      if (!cs.every((k) => k.ok(finale))) continue;
      // Se la sequenza finisce col cubo girato e serve una U dopo, la rotazione va scritta:
      // altrimenti quella U girerebbe un'altra faccia.
      const coda = dopo && rotazione ? `${rotazione} ${dopo}` : dopo;
      const salvata = new Alg(conAuf(alg, prima, coda)).toString();
      if (esistenti.some((e) => new Alg(e).toString() === salvata)) {
        return { stato: "no", messaggio: "È già fra le varianti di questo caso", alg };
      }
      const parti = [prima && `${prima} prima`, dopo && `${dopo} alla fine`].filter(Boolean);
      return { stato: "ok", alg: salvata, aggiunta: parti.length ? `funziona con ${parti.join(" e ")}: l'ho aggiunta io` : "" };
    }
  }
  const { pattern } = esegui(kp, partenza, "", alg);
  const mancano = cs.filter((k) => !k.ok(pattern)).map((k) => k.nome);
  return { stato: "no", messaggio: `Non risolve il caso: dopo queste mosse ${mancano.join(" e ")}`, alg };
}
