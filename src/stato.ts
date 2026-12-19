/**
 * Quello che resta sul telefono: a che punto sei con ogni caso, la variante preferita, la
 * «scatola» del ripasso e le preferenze del player. Vive in localStorage, sotto una sola chiave.
 *
 * Due cose da sapere su iPhone: (1) l'app aggiunta alla schermata Home ha uno spazio SUO, diverso
 * da quello di Safari — l'avanzamento fatto in Safari non si vede nell'app e viceversa; (2) Safari
 * può negare lo spazio (navigazione privata): ogni accesso è in try/catch e l'app funziona lo
 * stesso, solo senza ricordare. Per non perdere niente c'è esporta/importa.
 */

import type { Caso } from "./dati/tipi.ts";
import type { Tempo } from "./tempi.ts";

/** 0 = da imparare, 1 = sto imparando, 2 = imparato. */
export type Livello = 0 | 1 | 2;

interface DatiCaso {
  /** livello */
  l?: Livello;
  /** indice dell'algoritmo preferito (0 = principale) */
  p?: number;
  /** scatola del ripasso, 1..5: più alta = lo sai meglio, esce meno spesso */
  b?: number;
  /**
   * varianti scritte da te, già verificate e allineate (vedi cubo/verifica.ts). Nell'elenco del
   * caso vengono DOPO quelle dei dati: l'indice `p` conta su [...dati, ...tue].
   */
  v?: string[];
}

interface Dati {
  v: 1;
  casi: Record<string, DatiCaso>;
  velocita: number;
  ripeti: boolean;
  /** scelta con le bandierine; finché non la scegli, vale la lingua del telefono */
  lingua?: "it" | "en";
  /**
   * tutti i tempi del cronometro, dal più vecchio al più recente. ~40 byte l'uno: diecimila
   * risoluzioni sono 400 kB, lontani dal limite di 5 MB di localStorage.
   */
  tempi?: Tempo[];
  /**
   * le risoluzioni fatte sul cubo smart, dalla più vecchia: scramble, mosse e tempi, niente
   * analisi (si ricalcola, così migliora anche sulle vecchie). Circa 1 kB l'una (mosse e tempi
   * di una risoluzione da 60 mosse), al massimo MAX_SMART: 1 MB nel caso peggiore.
   */
  smart?: RisoluzioneSmart[];
  /** MAC dei cubi GAN per nome, quando il browser non sa leggerlo da solo */
  mac?: Record<string, string>;
}

/** Una risoluzione sul cubo smart, come si salva. Mosse nella notazione del cubo (bianco sopra). */
export interface RisoluzioneSmart {
  /** quando (Date.now()); fa anche da identificativo, ed è lo stesso del tempo nel cronometro */
  d: number;
  /** scramble */
  s: string;
  /** mosse, separate da spazi */
  m: string;
  /** ms dalla prima mossa, uno per mossa */
  t: number[];
  /** nome del cubo */
  c?: string;
}

const MAX_SMART = 1000;

/** Italiano se il telefono è in italiano, altrimenti inglese. */
function linguaDelTelefono(): "it" | "en" {
  try {
    return (navigator.language || "it").toLowerCase().startsWith("it") ? "it" : "en";
  } catch {
    return "it";
  }
}

const CHIAVE = "cubo-algoritmi:v1";
const VUOTO: Dati = { v: 1, casi: {}, velocita: 1, ripeti: false };

const MAC = /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/;
/** mosse del cubo: quarti di giro, uno spazio fra l'uno e l'altro */
const MOSSE_CUBO = /^[URFDLB]'?( [URFDLB]'?)*$/;
/** scramble WCA: facce, mezzi giri e versi */
const SCRAMBLE = /^[URFDLB](2'?|')?( [URFDLB](2'?|')?)*$/;

function risoluzioneValida(x: unknown): x is RisoluzioneSmart {
  const r = x as RisoluzioneSmart;
  return !!r && typeof r.d === "number" && Number.isFinite(r.d) &&
    typeof r.s === "string" && SCRAMBLE.test(r.s) &&
    typeof r.m === "string" && MOSSE_CUBO.test(r.m) &&
    Array.isArray(r.t) && r.t.every((n) => typeof n === "number" && Number.isFinite(n)) &&
    r.t.length === r.m.split(" ").length &&
    (r.c === undefined || typeof r.c === "string");
}

/**
 * Da un JSON letto (localStorage o backup) ai dati: le parti del cubo smart si controllano voce per
 * voce, così un file rovinato o scritto a mano perde solo le voci storte e non blocca le pagine.
 */
function normalizza(d: Partial<Dati>): Dati {
  const out = { ...VUOTO, ...d, casi: { ...d.casi } } as Dati;
  if (d.smart !== undefined) {
    const buone = Array.isArray(d.smart) ? d.smart.filter(risoluzioneValida) : [];
    if (buone.length) out.smart = buone;
    else delete out.smart;
  }
  if (d.mac !== undefined) {
    const buoni = d.mac && typeof d.mac === "object"
      ? Object.fromEntries(Object.entries(d.mac).filter(([, v]) => typeof v === "string" && MAC.test(v)))
      : {};
    if (Object.keys(buoni).length) out.mac = buoni;
    else delete out.mac;
  }
  return out;
}

/** Cresce quando cambiano le varianti: chi tiene in memoria analisi fatte con esse sa che vanno rifatte. */
let revisioneVarianti = 0;

function carica(): Dati {
  try {
    const t = localStorage.getItem(CHIAVE);
    if (t) {
      const d = JSON.parse(t) as Partial<Dati>;
      if (d && d.v === 1 && typeof d.casi === "object") return normalizza(d);
    }
  } catch {
    /* spazio non disponibile o dato rovinato: si riparte da zero, senza bloccare l'app */
  }
  return structuredClone(VUOTO);
}

let dati = carica();

function salva(): void {
  try {
    localStorage.setItem(CHIAVE, JSON.stringify(dati));
  } catch {
    /* pieno o negato: l'app continua, l'avanzamento resta solo in questa sessione */
  }
}

function caso(id: string): DatiCaso {
  return (dati.casi[id] ??= {});
}

/** Toglie le voci vuote, così il file esportato resta piccolo e leggibile. */
function pulisci(id: string): void {
  const c = dati.casi[id];
  if (c && !c.l && !c.p && !c.b && !c.v?.length) delete dati.casi[id];
}

/** Tutti gli algoritmi di un caso come li vede l'app: prima quelli dei dati, poi i tuoi. */
export function algoritmiDi(c: Caso): string[] {
  return [...c.algoritmi, ...(dati.casi[c.id]?.v ?? [])];
}

/** L'algoritmo preferito, anche se nel frattempo è sparita la variante a cui puntava. */
export function algoritmoPreferito(c: Caso): string {
  const tutti = algoritmiDi(c);
  return tutti[Math.min(dati.casi[c.id]?.p ?? 0, tutti.length - 1)]!;
}

export const stato = {
  livello(id: string): Livello {
    return dati.casi[id]?.l ?? 0;
  },
  impostaLivello(id: string, l: Livello): void {
    caso(id).l = l;
    // Chi passa a «sto imparando» riparte dalla prima scatola del ripasso.
    if (l === 1 && !dati.casi[id]!.b) dati.casi[id]!.b = 1;
    pulisci(id);
    salva();
  },
  preferito(id: string): number {
    return dati.casi[id]?.p ?? 0;
  },
  impostaPreferito(id: string, i: number): void {
    caso(id).p = i;
    pulisci(id);
    salva();
  },
  /** Le tue varianti di un caso (senza quelle dei dati). */
  varianti(id: string): string[] {
    return [...(dati.casi[id]?.v ?? [])];
  },
  aggiungiVariante(id: string, alg: string): void {
    (caso(id).v ??= []).push(alg);
    revisioneVarianti++;
    salva();
  },
  /**
   * Toglie una tua variante. `indice` è nell'elenco completo del caso; `quanteDati` = quante
   * vengono dai dati. Il preferito non deve finire a puntare su un'altra variante.
   */
  rimuoviVariante(id: string, indice: number, quanteDati: number): void {
    const c = dati.casi[id];
    if (!c?.v) return;
    c.v.splice(indice - quanteDati, 1);
    revisioneVarianti++;
    if (c.p === indice) c.p = 0;
    else if ((c.p ?? 0) > indice) c.p! -= 1;
    pulisci(id);
    salva();
  },
  scatola(id: string): number {
    return dati.casi[id]?.b ?? 1;
  },
  impostaScatola(id: string, b: number): void {
    caso(id).b = Math.max(1, Math.min(5, b));
    salva();
  },
  get velocita(): number {
    return dati.velocita;
  },
  set velocita(v: number) {
    dati.velocita = v;
    salva();
  },
  /** Tutti i tempi, dal più vecchio al più recente (copia: modificarla non tocca lo stato). */
  tempi(): Tempo[] {
    return (dati.tempi ?? []).map((x) => ({ ...x }));
  },
  aggiungiTempo(ms: number, quando = Date.now()): Tempo {
    const nuovo: Tempo = { t: Math.round(ms), d: quando };
    (dati.tempi ??= []).push(nuovo);
    salva();
    return { ...nuovo };
  },
  /** Scarta (o ripristina) un tempo: resta nello storico, ma non conta nelle medie. */
  scartaTempo(d: number, scartato: boolean): void {
    const x = dati.tempi?.find((y) => y.d === d);
    if (!x) return;
    if (scartato) x.s = true;
    else delete x.s;
    salva();
  },
  /** Le risoluzioni sul cubo smart, dalla più vecchia (copie). */
  risoluzioniSmart(): RisoluzioneSmart[] {
    return (dati.smart ?? []).map((x) => ({ ...x, t: [...x.t] }));
  },
  risoluzioneSmart(d: number): RisoluzioneSmart | undefined {
    const x = dati.smart?.find((y) => y.d === d);
    return x ? { ...x, t: [...x.t] } : undefined;
  },
  /** Salva una risoluzione finita e mette il suo tempo anche nel cronometro (stesso `d`). */
  aggiungiRisoluzioneSmart(r: Omit<RisoluzioneSmart, "d">): RisoluzioneSmart {
    const nuova: RisoluzioneSmart = { ...r, d: Date.now() };
    (dati.smart ??= []).push(nuova);
    if (dati.smart.length > MAX_SMART) dati.smart.splice(0, dati.smart.length - MAX_SMART);
    // aggiungiTempo salva anche le risoluzioni: una scrittura sola
    stato.aggiungiTempo(nuova.t.at(-1) ?? 0, nuova.d);
    return { ...nuova, t: [...nuova.t] };
  },
  /** Toglie una risoluzione e anche il suo tempo nel cronometro (stesso `d`), come è entrata. */
  eliminaRisoluzioneSmart(d: number): void {
    if (!dati.smart) return;
    dati.smart = dati.smart.filter((x) => x.d !== d);
    if (dati.tempi) dati.tempi = dati.tempi.filter((x) => x.d !== d);
    salva();
  },
  /** Numero che cambia a ogni variante aggiunta o tolta (vedi smart/archivio.ts). */
  get revisioneVarianti(): number {
    return revisioneVarianti;
  },
  macCubo(nome: string): string | null {
    return dati.mac?.[nome] ?? null;
  },
  impostaMacCubo(nome: string, mac: string): void {
    (dati.mac ??= {})[nome] = mac;
    salva();
  },
  /** Il MAC salvato non funzionava (il cubo resta muto): la prossima volta lo si richiede. */
  dimenticaMacCubo(nome: string): void {
    if (!dati.mac?.[nome]) return;
    delete dati.mac[nome];
    if (!Object.keys(dati.mac).length) delete dati.mac;
    salva();
  },
  get lingua(): "it" | "en" {
    return dati.lingua ?? linguaDelTelefono();
  },
  set lingua(l: "it" | "en") {
    dati.lingua = l;
    salva();
  },
  get ripeti(): boolean {
    return dati.ripeti;
  },
  set ripeti(v: boolean) {
    dati.ripeti = v;
    salva();
  },
  /** Quanti casi di un elenco sono imparati / in studio. */
  conta(ids: string[]): { imparati: number; studio: number; totale: number } {
    let imparati = 0, studio = 0;
    for (const id of ids) {
      const l = dati.casi[id]?.l ?? 0;
      if (l === 2) imparati++;
      else if (l === 1) studio++;
    }
    return { imparati, studio, totale: ids.length };
  },
  esporta(): string {
    return JSON.stringify({ ...dati, esportatoIl: new Date().toISOString() }, null, 1);
  },
  /** Sostituisce tutto con il contenuto di un backup. Ritorna false se il file non è un backup. */
  importa(testo: string): boolean {
    try {
      const d = JSON.parse(testo) as Partial<Dati>;
      if (!d || d.v !== 1 || typeof d.casi !== "object") return false;
      dati = normalizza(d);
      revisioneVarianti++;
      salva();
      return true;
    } catch {
      return false;
    }
  },
};

/**
 * Chiede al browser di non cancellare questo spazio quando ha bisogno di posto. Su iPhone l'app
 * da schermata Home è già esente dalla pulizia dopo 7 giorni di Safari; altrove aiuta.
 */
export function chiediSpazioPersistente(): void {
  try {
    void navigator.storage?.persist?.();
  } catch {
    /* non supportato: pazienza */
  }
}
