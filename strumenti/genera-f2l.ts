/**
 * Calcola gli algoritmi F2L per lo slot davanti-destra invece di ricopiarli a memoria.
 *
 * Prova tutte le sequenze fatte dei «trigger» che si usano davvero a mano (R U R', F' U F, il
 * martello R' F R F'…) con una U fra l'uno e l'altro, fino a 4 trigger (~270.000 sequenze, qualche
 * secondo). Tiene solo quelle che lasciano croce e altri tre slot come li hanno trovati, le divide
 * per caso (firma della coppia, a meno della U iniziale) e per ognuno sceglie la più comoda:
 * meno mosse, e a parità quella con meno F (le R/U sono più veloci da eseguire).
 * Per l'alternativo prende la migliore che usa un'altra «forma» di trigger.
 *
 * Uso: node strumenti/genera-f2l.ts   → riscrive src/dati/f2l.ts
 */
import { writeFileSync } from "node:fs";
import { Alg } from "cubing/alg";
import type { KTransformation } from "cubing/kpuzzle";
import { allinea, firmaCoppia, intatto } from "../src/cubo/firme.ts";
import { ANGOLI, SPIGOLI, base, puzzle } from "../src/cubo/modello.ts";

const kp = await puzzle();
const B = base(kp);

/** Trigger e il loro «costo» extra: le F costano un po' di più perché si eseguono peggio. */
const TRIGGER: [string, number][] = [
  ["R U R'", 0], ["R U' R'", 0], ["R U2 R'", 0],
  ["F' U F", 0.5], ["F' U' F", 0.5], ["F' U2 F", 0.5],
  ["R' F R F'", 0.5], ["F R' F' R", 0.5],
];
const RACCORDI = ["", "U", "U2", "U'"];
const MAX_TRIGGER = 4;

const tCache = new Map<string, KTransformation>();
const t = (alg: string) => {
  let x = tCache.get(alg);
  if (!x) tCache.set(alg, (x = kp.algToTransformation(alg)));
  return x;
};
const Ut = ["", "U", "U2", "U'"].map((a) => (a ? t(a) : null));

interface Candidato { alg: string; costo: number; forma: string; }
const perClasse = new Map<string, Candidato[]>();

function classeDi(T: KTransformation): string | null {
  const S = B.applyTransformation(T.invert());
  if (!intatto(kp, S, "f2lAltriSlot")) return null;
  let min: string | null = null;
  for (const u of Ut) {
    const f = firmaCoppia(kp, u ? S.applyTransformation(u) : S);
    if (min === null || f < min) min = f;
  }
  return min;
}

let provate = 0;
function esplora(mosse: string[], T: KTransformation | null, costo: number, forma: string[], trigger: number) {
  if (trigger > 0 && T) {
    provate++;
    const k = classeDi(T);
    if (k) {
      const lista = perClasse.get(k) ?? [];
      lista.push({ alg: mosse.join(" "), costo, forma: forma.join("·") });
      perClasse.set(k, lista);
    }
  }
  if (trigger === MAX_TRIGGER) return;
  for (const r of trigger === 0 ? [""] : RACCORDI) {
    for (const [tr, extra] of TRIGGER) {
      // Senza U in mezzo, due trigger attaccati sulla stessa faccia (R' R, F F') si annullano o si
      // fondono: sarebbe una sequenza più lunga del necessario travestita da algoritmo diverso.
      const ultima = mosse.at(-1)?.split(" ").at(-1);
      if (!r && ultima && ultima[0] === tr[0]) continue;
      const nuove = [...mosse, ...(r ? [r] : []), tr];
      const step = r ? t(`${r} ${tr}`) : t(tr);
      const nT = T ? T.applyTransformation(step) : step;
      // conta le mosse vere: un trigger da 3 o 4, più la U di raccordo
      const n = tr.split(" ").length + (r ? 1 : 0);
      esplora(nuove, nT, costo + n + extra, [...forma, tr.includes("F") ? "F" : "R"], trigger + 1);
    }
  }
}
esplora([], null, 0, [], 0);

const solved = firmaCoppia(kp, B);
perClasse.delete(solved);
console.log(`sequenze provate: ${provate}, casi trovati: ${perClasse.size} (attesi 41)`);

// --- scelta e raggruppamento -------------------------------------------------------------
const rif = B.patternData;
const angolo = rif.CORNERS.pieces[ANGOLI.DRF];
const spigolo = rif.EDGES.pieces[SPIGOLI.FR];
const ALTI_A = [0, 1, 2, 3], ALTI_S = [0, 1, 2, 3];

function gruppoDi(alg: string): string {
  const S = B.applyAlg(new Alg(alg).invert());
  const d = S.patternData;
  const ia = d.CORNERS.pieces.indexOf(angolo), is = d.EDGES.pieces.indexOf(spigolo);
  const aSopra = ALTI_A.includes(ia), sSopra = ALTI_S.includes(is);
  if (aSopra && sSopra) {
    if (alg.split(" ").length === 3) return "Inserimenti base";
    return d.CORNERS.orientation[ia] === 0 ? "Angolo sopra, bianco in alto" : "Angolo sopra, bianco di lato";
  }
  if (aSopra) return "Spigolo nello slot";
  if (sSopra) return "Angolo nello slot";
  return "Coppia nello slot";
}

const ORDINE = [
  "Inserimenti base", "Angolo sopra, bianco di lato", "Angolo sopra, bianco in alto",
  "Spigolo nello slot", "Angolo nello slot", "Coppia nello slot",
];

const scelti = [...perClasse.values()].map((lista) => {
  lista.sort((a, b) => a.costo - b.costo || a.alg.length - b.alg.length || (a.alg < b.alg ? -1 : 1));
  const migliore = lista[0]!;
  const gruppo = gruppoDi(migliore.alg);
  // Negli inserimenti base un'alternativa sarebbe solo un giro più lungo per fare la stessa cosa.
  const trovato = gruppo === "Inserimenti base" ? undefined
    : lista.find((c) => c.forma !== migliore.forma && c.costo <= migliore.costo + 4);
  // Stessa U iniziale del principale: cambiando variante il cubo di partenza non deve saltare.
  const alt = trovato ? { ...trovato, alg: allinea(kp, migliore.alg, trovato.alg, "coppia")! } : undefined;
  return { migliore, alt, gruppo };
});
scelti.sort((a, b) => ORDINE.indexOf(a.gruppo) - ORDINE.indexOf(b.gruppo) || a.migliore.costo - b.migliore.costo);

const righe = scelti.map((s, i) => {
  const algs = [s.migliore.alg, ...(s.alt ? [s.alt.alg] : [])].map((a) => JSON.stringify(a)).join(", ");
  return `  f(${i + 1}, ${JSON.stringify(s.gruppo)}, [${algs}]),`;
});

const testo = `// GENERATO da strumenti/genera-f2l.ts — non modificare a mano: rilancia il generatore.
import type { Caso } from "./tipi.ts";

/**
 * I 41 casi F2L dello slot davanti-destra, calcolati (non ricopiati): per ognuno la sequenza di
 * trigger più comoda e, dove esiste, un'alternativa con un'altra forma. Numerati per gruppo,
 * non con la numerazione delle tabelle classiche.
 */
const f = (numero: number, gruppo: string, algoritmi: string[]): Caso => ({
  id: \`f2l-\${numero}\`, insieme: "f2l", numero, nome: \`Caso \${numero}\`, gruppo, algoritmi, colorazione: "f2l",
});

export const F2L: Caso[] = [
${righe.join("\n")}
];
`;
writeFileSync(new URL("../src/dati/f2l.ts", import.meta.url), testo);
const perGruppo = ORDINE.map((g) => `${g}: ${scelti.filter((s) => s.gruppo === g).length}`).join(", ");
console.log(`scritto src/dati/f2l.ts — ${perGruppo}`);
for (const s of scelti) console.log(`${s.gruppo.padEnd(30)} ${s.migliore.alg.padEnd(45)} | ${s.alt?.alg ?? ""}`);
