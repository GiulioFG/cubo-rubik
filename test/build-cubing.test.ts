/**
 * La guardia della build: un pezzo di cubing.js che importa codice dell'app farebbe rompere il
 * worker del risolutore (niente più scramble). Qui si prova che la build fallirebbe.
 */
import { describe, expect, it } from "vitest";
import { cubingIsolato } from "../vite.config.ts";

type Pezzo = { type: "chunk"; fileName: string; imports: string[]; dynamicImports: string[] };

function controlla(...pezzi: Pezzo[]): void {
  const plugin = cubingIsolato();
  const contesto = { error: (msg: string) => { throw new Error(msg); } };
  const pacchetto = Object.fromEntries(pezzi.map((p) => [p.fileName, p]));
  (plugin.generateBundle as unknown as (this: typeof contesto, o: unknown, b: unknown) => void).call(contesto, {}, pacchetto);
}

const pezzo = (fileName: string, imports: string[] = [], dynamicImports: string[] = []): Pezzo =>
  ({ type: "chunk", fileName, imports, dynamicImports });

describe("pezzi di cubing.js separati dall'app", () => {
  it("accetta pezzi di cubing.js che importano solo cubing.js e gli aiutanti del bundler", () => {
    expect(() => controlla(
      pezzo("assets/cubing-chunks-search-worker-entry-a1.js",
        ["assets/cubing-chunks-chunk-BHVTDDUY-b2.js", "assets/rolldown-runtime-c3.js", "assets/preload-helper-d4.js"],
        ["assets/cubing-chunks-inside-UWSZBO4Y-e5.js"]),
      // l'app può importare quello che vuole
      pezzo("assets/index-f6.js", ["assets/cubing-twisty-index-g7.js", "assets/aspetto-cubo-h8.js"]),
    )).not.toThrow();
  });

  it("fa fallire la build se un pezzo di cubing.js importa codice dell'app", () => {
    expect(() => controlla(pezzo("assets/cubing-chunks-inside-UWSZBO4Y-e5.js", ["assets/index-f6.js"])))
      .toThrow(/index-f6\.js/);
  });

  it("guarda anche gli import dinamici", () => {
    expect(() => controlla(pezzo("assets/cubing-chunks-chunk-NJ66FRKF-i9.js", [], ["assets/aspetto-cubo-h8.js"])))
      .toThrow(/aspetto-cubo/);
  });
});
