/** La struttura dei metodi: ogni step punta a casi che esistono, nessun caso resta orfano. */
import { describe, expect, it } from "vitest";
import { COLORAZIONI } from "../src/cubo/colorazioni.ts";
import { CASI, TUTTI_I_CASI } from "../src/dati/indice-casi.ts";
import { METODI } from "../src/dati/metodi.ts";

describe("metodi", () => {
  it("gli id dei casi sono unici", () => {
    expect(CASI.size).toBe(TUTTI_I_CASI.length);
  });

  it("ogni step richiama solo casi che esistono", () => {
    const mancanti = METODI.flatMap((m) => m.steps.flatMap((s) => s.casi.filter((id) => !CASI.has(id)).map((id) => `${m.id}/${s.id}: ${id}`)));
    expect(mancanti).toEqual([]);
  });

  it("ogni caso compare in almeno uno step", () => {
    const usati = new Set(METODI.flatMap((m) => m.steps.flatMap((s) => s.casi)));
    expect(TUTTI_I_CASI.filter((c) => !usati.has(c.id)).map((c) => c.id)).toEqual([]);
  });

  it("il 2 look ha davvero i 16 algoritmi che promette il sottotitolo", () => {
    const duelook = METODI.find((m) => m.id === "duelook")!;
    const ultimoStrato = duelook.steps.filter((s) => s.id.startsWith("oll") || s.id.startsWith("pll"));
    expect(ultimoStrato.reduce((n, s) => n + s.casi.length, 0)).toBe(16);
  });

  it("i conteggi del CFOP completo tornano col sottotitolo", () => {
    const cfop = METODI.find((m) => m.id === "cfop")!;
    const n = Object.fromEntries(cfop.steps.map((s) => [s.id, s.casi.length]));
    expect(n).toMatchObject({ f2l: 41, oll: 57, pll: 21 });
  });

  it("ogni colorazione usata esiste e ha 12 spigoli, 8 angoli, 6 centri", () => {
    for (const [nome, m] of Object.entries(COLORAZIONI)) {
      const [e, c, z] = m.split(",").map((x) => x.split(":")[1]!);
      expect([e!.length, c!.length, z!.length], nome).toEqual([12, 8, 6]);
    }
  });
});
