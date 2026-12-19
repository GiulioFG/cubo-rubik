/**
 * La notazione del cubo smart: traduzione cubo → app e riscrittura degli algoritmi in giri di
 * faccia. Si controlla sempre sul modello di cubing.js, mai a occhio.
 */
import { describe, expect, it } from "vitest";
import { base, normalizza, puzzle } from "../src/cubo/modello.ts";
import { TUTTI_I_CASI } from "../src/dati/indice-casi.ts";
import { aTesto, canonica, contaHtm, daiQuattroLati, giriDiFaccia, senzaAuf, stessaEsecuzione, traduciAlg } from "../src/smart/notazione.ts";

const kp = await puzzle();
const PARTENZA = "R U' F2 D L' B U2 R' D2 F"; // un cubo qualunque, per non provare solo da risolto

describe("cubo → app", () => {
  it("le mosse del cubo (bianco sopra) e quelle tradotte (giallo sopra) portano allo stesso cubo", () => {
    for (const alg of ["U", "R", "F", "D", "L", "B", "R U R' U'", "F2 D' L B2 U R'", PARTENZA]) {
      const dalCubo = kp.defaultPattern().applyAlg(alg).applyAlg("z2");
      const dallApp = kp.defaultPattern().applyAlg("z2").applyAlg(traduciAlg(alg));
      expect(dallApp.isIdentical(dalCubo), alg).toBe(true);
    }
  });
});

describe("algoritmi riscritti in giri di faccia", () => {
  it("ogni algoritmo dei dati, riscritto come lo vede il cubo, fa esattamente la stessa cosa", () => {
    const partenza = base(kp).applyAlg(PARTENZA);
    const sbagliati: string[] = [];
    for (const c of TUTTI_I_CASI) {
      for (const alg of c.algoritmi) {
        const scritto = normalizza(partenza.applyAlg(alg), base(kp)).pattern;
        const giri = partenza.applyAlg(aTesto(giriDiFaccia(alg)));
        if (!giri.isIdentical(scritto)) sbagliati.push(`${c.id}: ${alg}`);
      }
    }
    expect(sbagliati).toEqual([]);
  });

  it("le mosse larghe e di strato diventano facce: r = L, M = R L'", () => {
    expect(aTesto(giriDiFaccia("r"))).toBe("L");
    expect(aTesto(giriDiFaccia("r U"))).toBe("L F");
    expect(aTesto(giriDiFaccia("M"))).toBe("L' R");
    expect(aTesto(giriDiFaccia("y R"))).toBe("B"); // y gira come U: a destra arriva la faccia che era dietro
  });

  it("dai quattro lati: la stessa Sune vista da dietro gira le facce del lato", () => {
    const lati = daiQuattroLati("R U R' U R U2 R'").map(aTesto);
    expect(new Set(lati).size).toBe(4);
    for (const [i, r] of ["", "y", "y2", "y'"].entries()) {
      const p1 = normalizza(base(kp).applyAlg(`${r} R U R' U R U2 R'`.trim()), base(kp)).pattern;
      expect(base(kp).applyAlg(lati[i]!).isIdentical(p1)).toBe(true);
    }
  });
});

describe("forma canonica", () => {
  const g = (s: string) => giriDiFaccia(s);
  it("fonde i quarti di giro che il cubo manda separati", () => {
    expect(aTesto(canonica(g("U U")))).toBe("U2");
    expect(aTesto(canonica(g("U U U")))).toBe("U'");
    expect(aTesto(canonica(g("R U U' R'")))).toBe("");
    expect(aTesto(canonica(g("R L R'")))).toBe("L");
    expect(aTesto(canonica(g("L R")))).toBe(aTesto(canonica(g("R L"))));
    expect(contaHtm(g("R U U R' U' U'"))).toBe(4);
  });
  it("le aggiustate (U) all'inizio e alla fine non contano nel confronto", () => {
    expect(aTesto(senzaAuf(g("U2 R U R' U")))).toBe("R U R'");
    expect(stessaEsecuzione(g("U R U U R'"), g("R U2 R' U'"))).toBe(true);
    expect(stessaEsecuzione(g("R U R'"), g("R U' R'"))).toBe(false);
  });
});
