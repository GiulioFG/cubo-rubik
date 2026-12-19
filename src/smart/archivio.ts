/**
 * Le risoluzioni salvate viste dalle pagine: analisi tenute in memoria (si calcolano una volta per
 * sessione: sono qualche millisecondo l'una, ma la pagina ne mostra decine), nomi e indirizzi dei casi.
 */
import type { KPuzzle } from "cubing/kpuzzle";
import { puzzle } from "../cubo/modello.ts";
import { CASI } from "../dati/indice-casi.ts";
import { METODI } from "../dati/metodi.ts";
import { titoloCaso } from "../dati/testi.ts";
import { algoritmiDi, stato, type RisoluzioneSmart } from "../stato.ts";
import { analizza, type Analisi, type Registrazione } from "./analisi.ts";

export function registrazioneDi(r: RisoluzioneSmart): Registrazione {
  return { scramble: r.s, mosse: r.m.trim() ? r.m.trim().split(/\s+/) : [], tempi: r.t };
}

const cache = new Map<string, Analisi>();
/** le varianti con cui sono state fatte le analisi in cache: se cambiano, si rifà tutto */
let revisione = -1;

/** L'analisi di una risoluzione salvata (con le tue varianti fra gli algoritmi riconosciuti). */
export function analisiDi(kp: KPuzzle, r: RisoluzioneSmart): Analisi {
  if (revisione !== stato.revisioneVarianti) {
    cache.clear();
    revisione = stato.revisioneVarianti;
  }
  // la chiave comprende mosse e tempo: una risoluzione importata con lo stesso istante non si confonde
  const k = `${r.d}|${r.m.length}|${r.t.at(-1) ?? 0}`;
  let a = cache.get(k);
  if (!a) cache.set(k, (a = analizza(kp, registrazioneDi(r), algoritmiDi)));
  return a;
}

/**
 * Analizza un elenco (risultato per `d`) un po' alla volta, lasciando respirare la pagina fra un blocco e l'altro:
 * sul telefono cinquanta analisi di fila bloccherebbero lo scorrimento.
 */
export async function analisiDiTutte(elenco: RisoluzioneSmart[], fermato: () => boolean = () => false): Promise<Map<number, Analisi>> {
  const kp = await puzzle();
  const out = new Map<number, Analisi>();
  for (let i = 0; i < elenco.length; i++) {
    if (fermato()) break;
    try {
      out.set(elenco[i]!.d, analisiDi(kp, elenco[i]!));
    } catch {
      /* una voce rovinata si salta: le altre si vedono lo stesso */
    }
    if (i % 5 === 4) await new Promise((ok) => setTimeout(ok, 0));
  }
  return out;
}

/** «OLL 27 · Sune», «T perm», «F2L 12»: il nome del caso nella lingua scelta. */
export function nomeDelCaso(id: string): string {
  const c = CASI.get(id);
  return c ? titoloCaso(c) : id;
}

/** La pagina del caso, cercata prima nel CFOP completo, poi nel 2 look. */
export function indirizzoCaso(id: string): string | null {
  for (const m of [...METODI].sort((a, b) => (a.id === "cfop" ? -1 : b.id === "cfop" ? 1 : 0))) {
    const s = m.steps.find((x) => x.casi.includes(id));
    if (s) return `#/m/${m.id}/${s.id}/${id}`;
  }
  return null;
}
