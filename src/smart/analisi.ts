/**
 * L'analisi di una risoluzione fatta sul cubo smart: la divide in fasi (croce, le quattro coppie,
 * OLL, PLL), riconosce i casi che avevi davanti e l'algoritmo che hai usato, misura tempi, pause e
 * velocità. Niente DOM e niente salvataggi: prende la risoluzione registrata e restituisce numeri e
 * codici, così si prova nei test (test/smart-analisi.test.ts) e si ricalcola quando migliora.
 *
 * Come si trovano le fasi (come csTimer): dopo ogni mossa si guarda il «livello» del cubo
 * (0 niente · 1 croce · 2-5 croce + 1-4 coppie · 6 OLL fatta · 7 risolto). Una fase finisce la
 * PRIMA volta che il livello la raggiunge: se poi rompi una coppia per un attimo, non conta.
 * Due coppie inserite con la stessa mossa, o un salto di OLL/PLL, danno fasi senza mosse.
 *
 * Tutti i controlli sono nel sistema dell'app (giallo sopra, croce bianca sotto) e rispetto ai
 * centri: il cubo smart non sa come lo tieni in mano, sa solo quale faccia gira.
 */
import type { KPattern, KPuzzle, KTransformation } from "cubing/kpuzzle";
import { AUF } from "../cubo/firme.ts";
import { ANGOLI, SPIGOLI, base } from "../cubo/modello.ts";
import { EOLL } from "../dati/duelook.ts";
import { F2L, OLL, PLL } from "../dati/indice-casi.ts";
import type { Caso } from "../dati/tipi.ts";
import { croceOttimale } from "./croce.ts";
import { aTesto, canonica, contaHtm, daiQuattroLati, giriDiFaccia, senzaAuf, stessaEsecuzione, traduci, traduciAlg, type Giro } from "./notazione.ts";

/** Una risoluzione come si salva: mosse e scramble nella notazione del CUBO (bianco sopra). */
export interface Registrazione {
  /** scramble WCA, bianco sopra e verde davanti */
  scramble: string;
  /** quarti di giro come li manda il cubo: ["R", "U'", …] */
  mosse: string[];
  /** millisecondi dalla prima mossa, uno per mossa (il primo è 0) */
  tempi: number[];
}

export type Slot = "FR" | "FL" | "BR" | "BL";
export type TipoFase = "croce" | "coppia" | "oll" | "pll";

/** Quale algoritmo hai usato per un caso. */
export interface Riconosciuto {
  caso: string;
  /** indice in algoritmiDi(caso) se la tua sequenza è uno di quelli; null = sequenza tua */
  usato: number | null;
  /** le tue mosse (HTM, aggiustate escluse) */
  mosse: number;
  /** l'algoritmo più corto che l'app conosce per quel caso */
  migliore: { testo: string; mosse: number };
}

export interface Fase {
  tipo: TipoFase;
  /** per le coppie: 1-4, nell'ordine in cui le hai inserite */
  n?: number;
  /** per le coppie: dove l'hai inserita */
  slot?: Slot;
  /** indici delle mosse: [da, a) */
  da: number;
  a: number;
  /** ms dall'inizio della risoluzione: quando è finita la fase prima, quando finisce questa */
  inizio: number;
  fine: number;
  /** pausa fra la fine della fase prima e la prima mossa di questa (0 per la croce: c'è l'ispezione) */
  riconoscimento: number;
  esecuzione: number;
  /** HTM, dopo aver fuso i quarti di giro (U U → U2) */
  mosse: number;
  /** le mosse della fase, nella notazione dell'app */
  testo: string;
  /** mosse per secondo durante l'esecuzione (riconoscimento escluso) */
  tps: number;
  /** pause oltre i 500 ms DENTRO la fase (dopo la prima mossa), in ms */
  pause: number;
  /** caso riconosciuto (coppia, OLL, PLL) e algoritmo usato */
  caso?: Riconosciuto;
  /** per OLL e PLL fatte in due passi: i due casi (croce gialla + angoli, angoli + spigoli) */
  look?: 1 | 2;
  parti?: Riconosciuto[];
  /** nel 2 look: la pausa (ms) fra la fine del primo passo e la prima mossa del secondo */
  pausaLook?: number;
  /** coppia con un pezzo incastrato in un altro slot: nessun caso standard */
  incastrata?: boolean;
  /** fase saltata (finita con la stessa mossa della precedente) */
  saltata?: boolean;
}

export interface Analisi {
  fasi: Fase[];
  /** tutte le fasi trovate e cubo risolto alla fine */
  completa: boolean;
  totale: number;
  mosse: number;
  tps: number;
  /** quarti di giro che si annullano o si potevano fare in uno (U U U invece di U') */
  sprecati: number;
  croce: { mosse: number; ottimale: string; lunghezzaOttimale: number };
}

// ------------------------------------------------------------------ controlli sul cubo

const CROCE = [SPIGOLI.DF, SPIGOLI.DR, SPIGOLI.DB, SPIGOLI.DL];
const SLOT: Record<Slot, { e: number; c: number }> = {
  FR: { e: SPIGOLI.FR, c: ANGOLI.DRF },
  FL: { e: SPIGOLI.FL, c: ANGOLI.DFL },
  BR: { e: SPIGOLI.BR, c: ANGOLI.DBR },
  BL: { e: SPIGOLI.BL, c: ANGOLI.DLB },
};
const SLOTS = Object.keys(SLOT) as Slot[];
/** Da quale lato (indice in daiQuattroLati: "", y, y2, y') un algoritmo per davanti-destra inserisce in ogni slot. */
const LATO_DELLO_SLOT: Record<Slot, number> = { FR: 0, BR: 1, BL: 2, FL: 3 };
const LL_E = [SPIGOLI.UF, SPIGOLI.UR, SPIGOLI.UB, SPIGOLI.UL];
const LL_C = [ANGOLI.UFR, ANGOLI.URB, ANGOLI.UBL, ANGOLI.ULF];

class Controlli {
  readonly rif: KPattern;
  readonly auf: KTransformation[];
  constructor(readonly kp: KPuzzle) {
    this.rif = base(kp);
    this.auf = AUF.map((a) => (a ? kp.algToTransformation(a) : kp.identityTransformation()));
  }
  private posto(p: KPattern, o: "EDGES" | "CORNERS", i: number): boolean {
    const a = p.patternData[o], b = this.rif.patternData[o];
    return a.pieces[i] === b.pieces[i] && a.orientation[i] === b.orientation[i];
  }
  croce(p: KPattern): boolean {
    return CROCE.every((i) => this.posto(p, "EDGES", i));
  }
  slot(p: KPattern, s: Slot): boolean {
    return this.posto(p, "EDGES", SLOT[s].e) && this.posto(p, "CORNERS", SLOT[s].c);
  }
  slotFatti(p: KPattern): Slot[] {
    return this.croce(p) ? SLOTS.filter((s) => this.slot(p, s)) : [];
  }
  f2l(p: KPattern): boolean {
    return this.croce(p) && SLOTS.every((s) => this.slot(p, s));
  }
  croceGialla(p: KPattern): boolean {
    return this.f2l(p) && LL_E.every((i) => p.patternData.EDGES.orientation[i] === 0);
  }
  oll(p: KPattern): boolean {
    return this.croceGialla(p) && LL_C.every((i) => p.patternData.CORNERS.orientation[i] === 0);
  }
  /** Angoli dello strato alto al loro posto l'uno rispetto all'altro (a meno di una U). */
  angoliPll(p: KPattern): boolean {
    if (!this.oll(p)) return false;
    return this.auf.some((a) => {
      const q = p.applyTransformation(a);
      return LL_C.every((i) => q.patternData.CORNERS.pieces[i] === this.rif.patternData.CORNERS.pieces[i]);
    });
  }
  risolto(p: KPattern): boolean {
    return this.f2l(p) && LL_E.every((i) => this.posto(p, "EDGES", i)) && LL_C.every((i) => this.posto(p, "CORNERS", i));
  }
  livello(p: KPattern): number {
    if (this.risolto(p)) return 7;
    if (!this.croce(p)) return 0;
    const n = this.slotFatti(p).length;
    if (n < 4) return 1 + n;
    return this.oll(p) ? 6 : 5;
  }
}

// ------------------------------------------------------------------ riconoscimento dei casi

/** Algoritmi riscritti in giri di faccia dai quattro lati, e trasformazioni pronte: si calcolano una volta. */
const cacheGiri = new Map<string, Giro[][]>();
function lati(alg: string): Giro[][] {
  let g = cacheGiri.get(alg);
  if (!g) cacheGiri.set(alg, (g = daiQuattroLati(alg)));
  return g;
}
const cacheTrasf = new Map<string, KTransformation>();
function trasf(kp: KPuzzle, giri: Giro[]): KTransformation {
  const k = aTesto(giri);
  let t = cacheTrasf.get(k);
  if (!t) cacheTrasf.set(k, (t = k ? kp.algToTransformation(k) : kp.identityTransformation()));
  return t;
}

/** Elenco degli algoritmi di un caso come li vede l'app (dati + varianti tue): lo passa chi chiama. */
export type AlgoritmiDi = (c: Caso) => string[];
const soloDati: AlgoritmiDi = (c) => c.algoritmi;

/**
 * Il primo caso dell'elenco che, partendo da `p` (con un'aggiustata prima, e per la PLL anche
 * dopo), arriva all'obiettivo con il suo algoritmo principale. `lato`: eseguito dopo y, y2 o y'
 * (le coppie: i casi dei dati sono per lo slot davanti-destra, LATO_DELLO_SLOT dice da dove).
 */
function trovaCaso(ctl: Controlli, p: KPattern, casi: Caso[], ok: (q: KPattern) => boolean, opz: { dopo?: boolean; lato?: number } = {}): Caso | null {
  for (const c of casi) {
    const varianti = [lati(c.algoritmi[0]!)[opz.lato ?? 0]!];
    for (const g of varianti) {
      const t = trasf(ctl.kp, g);
      for (const a of ctl.auf) {
        const q = p.applyTransformation(a).applyTransformation(t);
        if (opz.dopo ? ctl.auf.some((b) => ok(q.applyTransformation(b))) : ok(q)) return c;
      }
    }
  }
  return null;
}

/** Hai usato uno degli algoritmi del caso (da qualunque lato)? E qual è il più corto che l'app conosce? */
function riconosci(c: Caso, giri: Giro[], algoritmiDi: AlgoritmiDi): Riconosciuto {
  const tutti = algoritmiDi(c);
  let usato: number | null = null;
  tutti.forEach((alg, i) => {
    if (usato === null && lati(alg).some((l) => stessaEsecuzione(giri, l))) usato = i;
  });
  let migliore = { testo: tutti[0]!, mosse: Infinity };
  for (const alg of tutti) {
    const m = contaHtm(senzaAuf(canonica(lati(alg)[0]!)));
    if (m < migliore.mosse) migliore = { testo: alg, mosse: m };
  }
  return { caso: c.id, usato, mosse: contaHtm(senzaAuf(canonica(giri))), migliore };
}

const OCLL = OLL.filter((c) => [21, 22, 23, 24, 25, 26, 27].includes(c.numero ?? 0));
const CPLL = PLL.filter((c) => c.id === "pll-t" || c.id === "pll-y");
const EPLL = PLL.filter((c) => ["pll-ua", "pll-ub", "pll-h", "pll-z"].includes(c.id));

// ------------------------------------------------------------------ analisi

export const PAUSA = 500;
/** Sotto questa pausa una «seconda parte» di OLL/PLL può essere solo un attraversamento casuale. */
const PAUSA_SECONDO_LOOK = 300;

/**
 * Passando da uno stato intermedio (croce gialla, angoli della PLL) hai fatto due look? Sì se ti
 * sei fermato a guardare, oppure se senza fermarti hai eseguito due algoritmi noti uno dopo
 * l'altro. Un solo algoritmo che per caso attraversa quello stato non basta.
 */
function dueLook(pausa: number, r1: Riconosciuto, r2: Riconosciuto): boolean {
  return pausa >= PAUSA_SECONDO_LOOK || (r1.usato !== null && r2.usato !== null);
}

export function analizza(kp: KPuzzle, r: Registrazione, algoritmiDi: AlgoritmiDi = soloDati): Analisi {
  const ctl = new Controlli(kp);
  const mosse = r.mosse.map(traduci);
  const t = r.tempi;
  const N = mosse.length;

  // Il cubo dopo ogni mossa (stati[k] = dopo k mosse).
  const stati: KPattern[] = [ctl.rif.applyAlg(traduciAlg(r.scramble))];
  for (const m of mosse) stati.push(stati[stati.length - 1]!.applyMove(m));

  // Prima volta in cui si raggiunge ogni livello.
  const primo: number[] = Array(8).fill(-1);
  let massimo = 0;
  for (let k = 0; k <= N; k++) {
    const l = ctl.livello(stati[k]!);
    for (let x = massimo + 1; x <= l; x++) primo[x] = k;
    massimo = Math.max(massimo, l);
  }

  const tempoDopo = (k: number) => (k <= 0 ? 0 : t[k - 1]!);
  const giriTra = (da: number, a: number) => giriDiFaccia(mosse.slice(da, a).join(" "));
  const fasi: Fase[] = [];

  const nuovaFase = (tipo: TipoFase, kDa: number, kA: number): Fase => {
    const inizio = tempoDopo(kDa);
    const fine = tempoDopo(kA);
    const vuota = kA <= kDa;
    // In OLL e PLL le U iniziali (girare lo strato per vedere il caso) sono riconoscimento: si conta
    // fino alla prima mossa che non è una U. Nelle coppie no: lì la U fa già parte della coppia.
    let kRic = kDa;
    if (tipo === "oll" || tipo === "pll") {
      while (kRic < kA - 1 && mosse[kRic]![0] === "U") kRic++;
    }
    const riconoscimento = vuota || tipo === "croce" ? 0 : t[kRic]! - inizio;
    let pause = 0;
    for (let k = kRic + 1; k < kA; k++) pause += Math.max(0, t[k]! - t[k - 1]! - PAUSA);
    const giri = giriTra(kDa, kA);
    const m = contaHtm(giri);
    const esecuzione = fine - inizio - riconoscimento;
    // le mosse al secondo contano solo le mosse dentro l'esecuzione (le U iniziali sono riconoscimento)
    const mEsecuzione = kRic > kDa ? contaHtm(giriTra(kRic, kA)) : m;
    return {
      tipo, da: kDa, a: kA, inizio, fine, riconoscimento, esecuzione, mosse: m,
      testo: aTesto(canonica(giri)),
      tps: esecuzione > 0 ? mEsecuzione / (esecuzione / 1000) : 0,
      pause,
      ...(vuota ? { saltata: true } : {}),
    };
  };

  // --- croce
  if (primo[1]! >= 0) fasi.push(nuovaFase("croce", 0, primo[1]!));

  // --- coppie
  for (let n = 1; n <= 4; n++) {
    const kDa = primo[n]!, kA = primo[n + 1]!;
    if (kDa < 0 || kA < 0) break;
    const f = nuovaFase("coppia", kDa, kA);
    f.n = n;
    const prima = new Set(ctl.slotFatti(stati[kDa]!));
    const nuovi = ctl.slotFatti(stati[kA]!).filter((s) => !prima.has(s));
    f.slot = nuovi[0];
    if (!f.saltata && f.slot) {
      const slot = f.slot;
      const pDa = stati[kDa]!;
      const intatti = [...prima];
      const c = trovaCaso(ctl, pDa, F2L, (q) => ctl.croce(q) && ctl.slot(q, slot) && intatti.every((s) => ctl.slot(q, s)), { lato: LATO_DELLO_SLOT[slot] });
      if (c) f.caso = riconosci(c, giriTra(kDa, kA), algoritmiDi);
      else f.incastrata = true;
    }
    fasi.push(f);
  }

  // --- OLL
  if (primo[5]! >= 0 && primo[6]! >= 0) {
    const kDa = primo[5]!, kA = primo[6]!;
    const f = nuovaFase("oll", kDa, kA);
    if (!f.saltata) {
      const c = trovaCaso(ctl, stati[kDa]!, OLL, (q) => ctl.oll(q));
      if (c) f.caso = riconosci(c, giriTra(kDa, kA), algoritmiDi);
      // Due passi? La croce gialla compare a metà (e non c'era già), seguita da una pausa o da una OCLL.
      f.look = 1;
      if (!ctl.croceGialla(stati[kDa]!)) {
        for (let k = kDa + 1; k < kA; k++) {
          if (!ctl.croceGialla(stati[k]!)) continue;
          const c1 = trovaCaso(ctl, stati[kDa]!, EOLL, (q) => ctl.croceGialla(q));
          const c2 = trovaCaso(ctl, stati[k]!, OCLL, (q) => ctl.oll(q));
          const r2 = c2 ? riconosci(c2, giriTra(k, kA), algoritmiDi) : null;
          const r1 = c1 ? riconosci(c1, giriTra(kDa, k), algoritmiDi) : null;
          if (r1 && r2 && dueLook(t[k]! - t[k - 1]!, r1, r2)) {
            f.look = 2;
            f.parti = [r1, r2];
            f.pausaLook = t[k]! - t[k - 1]!;
          }
          break;
        }
      }
    }
    fasi.push(f);
  }

  // --- PLL
  if (primo[6]! >= 0 && primo[7]! >= 0) {
    const kDa = primo[6]!, kA = primo[7]!;
    const f = nuovaFase("pll", kDa, kA);
    if (!f.saltata) {
      const c = trovaCaso(ctl, stati[kDa]!, PLL, (q) => ctl.risolto(q), { dopo: true });
      if (c) f.caso = riconosci(c, giriTra(kDa, kA), algoritmiDi);
      f.look = 1;
      if (!ctl.angoliPll(stati[kDa]!)) {
        for (let k = kDa + 1; k < kA; k++) {
          if (!ctl.angoliPll(stati[k]!)) continue;
          const c1 = trovaCaso(ctl, stati[kDa]!, CPLL, (q) => ctl.angoliPll(q));
          const c2 = trovaCaso(ctl, stati[k]!, EPLL, (q) => ctl.risolto(q), { dopo: true });
          const r2 = c2 ? riconosci(c2, giriTra(k, kA), algoritmiDi) : null;
          const r1 = c1 ? riconosci(c1, giriTra(kDa, k), algoritmiDi) : null;
          if (r1 && r2 && dueLook(t[k]! - t[k - 1]!, r1, r2)) {
            f.look = 2;
            f.parti = [r1, r2];
            f.pausaLook = t[k]! - t[k - 1]!;
          }
          break;
        }
      }
    }
    fasi.push(f);
  }

  // --- totali
  const tutti = giriDiFaccia(mosse.join(" "));
  const htm = contaHtm(tutti);
  const totale = N ? t[N - 1]! : 0;
  const quarti = (g: Giro[]) => g.reduce((s, x) => s + (x.q === 2 ? 2 : 1), 0);
  const croceMosse = fasi[0]?.tipo === "croce" ? fasi[0].mosse : 0;
  const ottimale = croceOttimale(kp, stati[0]!);

  return {
    fasi,
    completa: primo[7]! >= 0,
    totale,
    mosse: htm,
    tps: totale > 0 ? htm / (totale / 1000) : 0,
    sprecati: quarti(tutti) - quarti(canonica(tutti)),
    croce: { mosse: croceMosse, ottimale: ottimale.mosse.join(" "), lunghezzaOttimale: ottimale.lunghezza },
  };
}

let ctlLive: Controlli | null = null;
/**
 * Il livello del cubo (0 niente · 1 croce · 2-5 coppie · 6 OLL · 7 risolto), per mostrare la fase
 * mentre risolvi. `p` nel sistema dell'app (giallo sopra).
 */
export function livelloCubo(kp: KPuzzle, p: KPattern): number {
  if (ctlLive?.kp !== kp) ctlLive = new Controlli(kp);
  return ctlLive.livello(p);
}
