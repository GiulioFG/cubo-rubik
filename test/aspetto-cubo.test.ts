/**
 * I colori del cubo 3D: ognuno dei sei colori di cubing.js (e la sua versione scura, usata per i
 * pezzi «spenti») deve essere riconosciuto e sostituito con il nostro. I colori di cubing.js si
 * leggono dal suo codice installato: se una versione nuova li cambia, il test se ne accorge
 * (invece di lasciare un colore spento sul cubo, come era successo con l'arancione).
 */
import { Color } from "three/src/math/Color.js";
import { describe, expect, it } from "vitest";
import { coloreNuovo } from "../src/componenti/aspetto-cubo.ts";

// il file del cubo 3D di cubing.js, come testo (il nome cambia a ogni versione)
const file = import.meta.glob<string>("/node_modules/cubing/dist/lib/cubing/chunks/twisty-dynamic-3d-*.js", {
  query: "?raw", import: "default", eager: true,
});

function coloriDiCubing(): [number, number][] {
  const testo = Object.values(file)[0];
  if (!testo) throw new Error("cubing.js: non trovo il file del cubo 3D");
  const assi = testo.slice(testo.indexOf("var axesInfo"), testo.indexOf("];", testo.indexOf("var axesInfo")));
  return [...assi.matchAll(/new Euler\([^)]*\),\s*(\d+),\s*(\d+),/g)].map((m) => [Number(m[1]), Number(m[2])]);
}

const comeCubing = (hex: number) => new Color(hex).convertLinearToSRGB();

describe("colori del cubo 3D", () => {
  const colori = coloriDiCubing();

  it("cubing.js ha i sei colori attesi", () => {
    expect(colori).toHaveLength(6);
  });

  it.each(colori.map(([vivo, scuro], i) => ({ faccia: "ULFRBD"[i]!, vivo, scuro })))(
    "faccia $faccia: colore e versione scura riconosciuti",
    ({ vivo, scuro }) => {
      const a = coloreNuovo(comeCubing(vivo));
      expect(a.vivo).toBe(true);
      const b = coloreNuovo(comeCubing(scuro));
      expect(b.vivo).toBe(false);
      // la versione scura è la metà del nostro colore, non quella di cubing.js
      expect(b.colore.equals(a.colore.clone().multiplyScalar(0.5))).toBe(true);
    },
  );

  it("un colore che non è del cubo (il grigio dei pezzi da ignorare) resta com'è", () => {
    const grigio = comeCubing(0x444444);
    const r = coloreNuovo(grigio);
    expect(r.vivo).toBe(false);
    expect(r.colore.equals(grigio)).toBe(true);
  });
});
