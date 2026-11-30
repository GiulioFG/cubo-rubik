/**
 * Le frecce delle miniature PLL: devono dire quello che dice ogni schema delle PLL (la T scambia
 * gli spigoli ai lati e gli angoli a destra, la H incrocia gli spigoli…) e girare nel verso
 * giusto. Le frecce sono calcolate dal modello; qui si controlla che il calcolo dia la forma
 * che ha nome ogni caso, non una lettura alla lettera con dentro la U finale.
 */
import { describe, expect, it } from "vitest";
import { frecceDelCaso, type Casella, type Freccia } from "../src/cubo/frecce.ts";
import { puzzle } from "../src/cubo/modello.ts";
import { PLL } from "../src/dati/pll.ts";

const kp = await puzzle();
const frecceDi = (sigla: string) => frecceDelCaso(kp, PLL.find((c) => c.id === `pll-${sigla}`)!.algoritmi[0]!);
const distanza = (a: Casella, b: Casella) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

/** Cosa fanno spigoli o angoli, a parole: «fermi», «giro di 3», «scambio opposto»… */
function forma(frecce: Freccia[], tipo: Freccia["tipo"]): string {
  const f = frecce.filter((x) => x.tipo === tipo);
  const doppie = f.filter((x) => x.doppia), singole = f.filter((x) => !x.doppia);
  if (!f.length) return "fermi";
  if (!doppie.length) return `giro di ${singole.length}`;
  if (singole.length) return "misto";
  // Fra spigoli: vicini a distanza 2, opposti 2 ma in linea. Fra angoli: vicini 2, diagonale 4.
  const tipoScambio = (x: Freccia) =>
    tipo === "angolo" ? (distanza(x.da, x.a) === 4 ? "diagonale" : "vicino")
      : (x.da[0] === x.a[0] || x.da[1] === x.a[1] ? "opposto" : "vicino");
  if (doppie.length === 2) {
    const [a, b] = doppie.map(tipoScambio);
    return tipo === "angolo" ? "2 scambi" : a === b ? `2 scambi ${a === "opposto" ? "opposti" : "vicini"}` : "misto";
  }
  return `scambio ${tipoScambio(doppie[0]!)}`;
}

/** Verso di un giro di tre: +1 orario sullo schermo (riga 0 in alto), −1 antiorario. */
function verso(frecce: Freccia[], tipo: Freccia["tipo"]): number {
  const [p, q, r] = frecce.filter((x) => x.tipo === tipo && !x.doppia).map((x) => x.da);
  // Il giro parte da p e va nell'ordine delle frecce: p → q → r.
  return Math.sign((q![0] - p![0]) * (r![1] - q![1]) - (q![1] - p![1]) * (r![0] - q![0]));
}

describe("frecce delle PLL", () => {
  const ATTESE: Record<string, [spigoli: string, angoli: string]> = {
    ua: ["giro di 3", "fermi"], ub: ["giro di 3", "fermi"],
    h: ["2 scambi opposti", "fermi"], z: ["2 scambi vicini", "fermi"],
    aa: ["fermi", "giro di 3"], ab: ["fermi", "giro di 3"], e: ["fermi", "2 scambi"],
    t: ["scambio opposto", "scambio vicino"], f: ["scambio opposto", "scambio vicino"],
    ja: ["scambio vicino", "scambio vicino"], jb: ["scambio vicino", "scambio vicino"],
    ra: ["scambio vicino", "scambio vicino"], rb: ["scambio vicino", "scambio vicino"],
    ga: ["giro di 3", "giro di 3"], gb: ["giro di 3", "giro di 3"],
    gc: ["giro di 3", "giro di 3"], gd: ["giro di 3", "giro di 3"],
    v: ["scambio vicino", "scambio diagonale"], y: ["scambio vicino", "scambio diagonale"],
    na: ["scambio opposto", "scambio diagonale"], nb: ["scambio opposto", "scambio diagonale"],
  };

  it("ci sono tutte e 21", () => {
    expect(Object.keys(ATTESE).map((s) => `pll-${s}`).sort()).toEqual(PLL.map((c) => c.id).sort());
  });

  it.each(Object.entries(ATTESE))("%s: la forma è quella del suo nome", (sigla, [spigoli, angoli]) => {
    const f = frecceDi(sigla);
    expect([forma(f, "spigolo"), forma(f, "angolo")]).toEqual([spigoli, angoli]);
  });

  it("la T è come nella miniatura: spigoli ai lati, angoli a destra (la forma della T)", () => {
    const f = frecceDi("t").map((x) => [x.tipo, [x.da, x.a].map((c) => c.join("")).sort().join("-")]);
    expect(f).toEqual([["spigolo", "01-21"], ["angolo", "20-22"]]);
  });

  it("J e R: nella J lo spigolo fra i due angoli scambiati si muove, nella R no", () => {
    for (const sigla of ["ja", "jb", "ra", "rb"]) {
      const f = frecceDi(sigla);
      const angoli = f.find((x) => x.tipo === "angolo")!;
      const inMezzo: Casella = [(angoli.da[0] + angoli.a[0]) / 2, (angoli.da[1] + angoli.a[1]) / 2];
      const siMuove = f.some((x) => x.tipo === "spigolo" && [x.da, x.a].some((c) => distanza(c, inMezzo) === 0));
      expect([sigla, siMuove]).toEqual([sigla, sigla.startsWith("j")]);
    }
  });

  it("le coppie speculari girano in versi opposti", () => {
    expect(verso(frecceDi("ua"), "spigolo")).toBe(-verso(frecceDi("ub"), "spigolo"));
    expect(verso(frecceDi("aa"), "angolo")).toBe(-verso(frecceDi("ab"), "angolo"));
    // Ga e Gb sono una l'inversa dell'altra, come Gc e Gd: angoli E spigoli girano al contrario.
    for (const [a, b] of [["ga", "gb"], ["gc", "gd"]] as const) {
      for (const tipo of ["spigolo", "angolo"] as const) {
        expect([a, b, tipo, verso(frecceDi(a), tipo)]).toEqual([a, b, tipo, -verso(frecceDi(b), tipo)]);
      }
    }
  });

  it("nelle G resta fermo un blocco: un angolo e lo spigolo accanto", () => {
    const TUTTE: Casella[] = [[0, 0], [2, 0], [0, 2], [2, 2], [1, 0], [0, 1], [2, 1], [1, 2]];
    for (const sigla of ["ga", "gb", "gc", "gd"]) {
      const f = frecceDi(sigla);
      const mosso = (c: Casella) => f.some((x) => distanza(x.da, c) === 0);
      const fermi = TUTTE.filter((c) => !mosso(c));
      expect([sigla, fermi.length, distanza(fermi[0]!, fermi[1]!)]).toEqual([sigla, 2, 1]);
    }
  });

  it("un algoritmo che porta pezzi fuori dallo strato alto non è una PLL", () => {
    expect(() => frecceDelCaso(kp, "R U R'")).toThrow(/non è una PLL/);
  });
});
