/**
 * Quello che resta sul telefono: a che punto sei con ogni caso, la variante preferita, la
 * «scatola» del ripasso e le preferenze del player. Vive in localStorage, sotto una sola chiave.
 *
 * Due cose da sapere su iPhone: (1) l'app aggiunta alla schermata Home ha uno spazio SUO, diverso
 * da quello di Safari — l'avanzamento fatto in Safari non si vede nell'app e viceversa; (2) Safari
 * può negare lo spazio (navigazione privata): ogni accesso è in try/catch e l'app funziona lo
 * stesso, solo senza ricordare. Per non perdere niente c'è esporta/importa.
 */

/** 0 = da imparare, 1 = sto imparando, 2 = imparato. */
export type Livello = 0 | 1 | 2;

interface DatiCaso {
  /** livello */
  l?: Livello;
  /** indice dell'algoritmo preferito (0 = principale) */
  p?: number;
  /** scatola del ripasso, 1..5: più alta = lo sai meglio, esce meno spesso */
  b?: number;
}

interface Dati {
  v: 1;
  casi: Record<string, DatiCaso>;
  velocita: number;
  ripeti: boolean;
}

const CHIAVE = "cubo-algoritmi:v1";
const VUOTO: Dati = { v: 1, casi: {}, velocita: 1, ripeti: false };

function carica(): Dati {
  try {
    const t = localStorage.getItem(CHIAVE);
    if (t) {
      const d = JSON.parse(t) as Partial<Dati>;
      if (d && d.v === 1 && typeof d.casi === "object") return { ...VUOTO, ...d, casi: { ...d.casi } } as Dati;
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
  if (c && !c.l && !c.p && !c.b) delete dati.casi[id];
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
      dati = { ...VUOTO, ...d, casi: { ...d.casi } } as Dati;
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
