/**
 * OLL e PLL: ogni algoritmo viene eseguito sul modello del cubo (lo stesso motore dell'animazione).
 * Un refuso in una sequenza di mosse fa diventare rosso questo file invece di finire sul telefono.
 */
import { describe, expect, it } from "vitest";
import { allinea, classe, firma, intatto } from "../src/cubo/firme.ts";
import { caso, puzzle } from "../src/cubo/modello.ts";
import { OLL } from "../src/dati/oll.ts";
import { PLL } from "../src/dati/pll.ts";

const kp = await puzzle();

/** Quanti spigoli / angoli dello strato alto hanno il giallo sopra, nel caso mostrato. */
function contaOrientati(alg: string): { spigoli: number; angoli: number } {
  const [e, c] = firma(kp, caso(kp, alg).pattern, "orientamento").split("|");
  return { spigoli: [...e!].filter((x) => x === "0").length, angoli: [...c!].filter((x) => x === "0").length };
}

describe("OLL", () => {
  it("sono 57, numerate da 1 a 57, ognuna una volta", () => {
    expect(OLL.map((c) => c.numero).sort((a, b) => a! - b!)).toEqual(Array.from({ length: 57 }, (_, i) => i + 1));
  });

  it.each(OLL.flatMap((c) => c.algoritmi.map((a) => [c.id, a])))("%s: «%s» lascia intatti i primi due strati", (_id, alg) => {
    expect(intatto(kp, caso(kp, alg).pattern, "f2l")).toBe(true);
  });

  it("le 57 classi sono tutte diverse (quindi sono tutte quelle che esistono)", () => {
    const classi = new Map<string, string[]>();
    for (const c of OLL) {
      const k = classe(kp, c.algoritmi[0]!, "orientamento");
      classi.set(k, [...(classi.get(k) ?? []), c.id]);
    }
    const doppie = [...classi.values()].filter((v) => v.length > 1);
    expect(doppie).toEqual([]);
    expect(classi.has(classe(kp, "", "orientamento"))).toBe(false);
  });

  it("ogni alternativo risolve lo stesso caso del principale, con le stesse U iniziali", () => {
    const errori: string[] = [];
    for (const c of OLL) {
      const obiettivo = firma(kp, caso(kp, c.algoritmi[0]!).pattern, "orientamento");
      for (const alt of c.algoritmi.slice(1)) {
        if (firma(kp, caso(kp, alt).pattern, "orientamento") !== obiettivo) {
          errori.push(`${c.id}: «${alt}» → proposta: ${allinea(kp, c.algoritmi[0]!, alt, "orientamento") ?? "CASO DIVERSO"}`);
        }
      }
    }
    expect(errori).toEqual([]);
  });

  it("la numerazione torna con la forma: punti, croce, angoli orientati", () => {
    const sbagliati: string[] = [];
    const attesi: Record<number, { spigoli: number; angoli?: number }> = {
      1: { spigoli: 0, angoli: 0 }, 2: { spigoli: 0, angoli: 0 }, 3: { spigoli: 0, angoli: 1 }, 4: { spigoli: 0, angoli: 1 },
      17: { spigoli: 0, angoli: 2 }, 18: { spigoli: 0, angoli: 2 }, 19: { spigoli: 0, angoli: 2 }, 20: { spigoli: 0, angoli: 4 },
      21: { spigoli: 4, angoli: 0 }, 22: { spigoli: 4, angoli: 0 }, 23: { spigoli: 4, angoli: 2 }, 24: { spigoli: 4, angoli: 2 },
      25: { spigoli: 4, angoli: 2 }, 26: { spigoli: 4, angoli: 1 }, 27: { spigoli: 4, angoli: 1 },
      28: { spigoli: 2, angoli: 4 }, 57: { spigoli: 2, angoli: 4 },
    };
    for (const c of OLL) {
      const n = contaOrientati(c.algoritmi[0]!);
      const a = attesi[c.numero!] ?? { spigoli: 2 };
      if (n.spigoli !== a.spigoli || (a.angoli !== undefined && n.angoli !== a.angoli)) {
        sbagliati.push(`${c.id}: ${n.spigoli} spigoli e ${n.angoli} angoli gialli sopra`);
      }
    }
    expect(sbagliati).toEqual([]);
  });
});

describe("PLL", () => {
  it.each(PLL.flatMap((c) => c.algoritmi.map((a) => [c.id, a])))("%s: «%s» tocca solo la permutazione dell'ultimo strato", (_id, alg) => {
    const p = caso(kp, alg).pattern;
    expect(intatto(kp, p, "f2l")).toBe(true);
    expect(firma(kp, p, "orientamento")).toBe("0000|0000");
  });

  it("le 21 classi sono tutte diverse (quindi sono tutte quelle che esistono)", () => {
    const classi = new Map<string, string[]>();
    for (const c of PLL) {
      const k = classe(kp, c.algoritmi[0]!, "ultimoStrato");
      classi.set(k, [...(classi.get(k) ?? []), c.id]);
    }
    expect([...classi.values()].filter((v) => v.length > 1)).toEqual([]);
    expect(classi.size).toBe(21);
    expect(classi.has(classe(kp, "", "ultimoStrato"))).toBe(false);
  });

  it("ogni alternativo risolve esattamente lo stesso caso del principale", () => {
    const errori: string[] = [];
    for (const c of PLL) {
      const obiettivo = firma(kp, caso(kp, c.algoritmi[0]!).pattern, "ultimoStrato");
      for (const alt of c.algoritmi.slice(1)) {
        if (firma(kp, caso(kp, alt).pattern, "ultimoStrato") !== obiettivo) {
          errori.push(`${c.id}: «${alt}» → proposta: ${allinea(kp, c.algoritmi[0]!, alt, "ultimoStrato") ?? "CASO DIVERSO"}`);
        }
      }
    }
    expect(errori).toEqual([]);
  });

  it("i nomi tornano con cosa si muove: le U/H/Z solo spigoli, le A/E solo angoli", () => {
    const sbagliati: string[] = [];
    for (const c of PLL) {
      const [e, a] = firma(kp, caso(kp, c.algoritmi[0]!).pattern, "ultimoStrato").split("|");
      // Con i gialli sopra e la U giusta, «fermi» = stessa sequenza della base a meno di una rotazione.
      const fermi = (s: string, rif: string) => [0, 1, 2, 3].some((k) => {
        const v = s.split(","), r = rif.split(",");
        return v.every((x, i) => x === r[(i + k) % 4]);
      });
      const [be, ba] = firma(kp, caso(kp, "").pattern, "ultimoStrato").split("|");
      const soloSpigoli = fermi(a!, ba!);
      const soloAngoli = fermi(e!, be!);
      if (c.gruppo === "Solo spigoli" && !soloSpigoli) sbagliati.push(`${c.id} muove anche gli angoli`);
      if (c.gruppo === "Solo angoli" && !soloAngoli) sbagliati.push(`${c.id} muove anche gli spigoli`);
      if (c.gruppo !== "Solo spigoli" && c.gruppo !== "Solo angoli" && (soloSpigoli || soloAngoli)) {
        sbagliati.push(`${c.id} dovrebbe muovere angoli E spigoli`);
      }
    }
    expect(sbagliati).toEqual([]);
  });
});
