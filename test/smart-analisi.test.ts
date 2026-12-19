/**
 * L'analisi delle risoluzioni fatte sul cubo smart. Le risoluzioni di prova si costruiscono al
 * contrario: si scrive una soluzione CFOP vera (croce, quattro coppie con gli algoritmi dell'app,
 * OLL, PLL), lo scramble è il suo inverso, e la si «suona» come la manderebbe il cubo: quarti di
 * giro, notazione del cubo (bianco sopra), tempi in millisecondi.
 */
import { describe, expect, it } from "vitest";
import { puzzle } from "../src/cubo/modello.ts";
import { analizza } from "../src/smart/analisi.ts";
import { giriDiFaccia, traduci, traduciAlg } from "../src/smart/notazione.ts";
import { alg, registra, type Pezzo } from "./aiuto-smart.ts";

const kp = await puzzle();

const quanteMosse = (s: string) => s.trim().split(/\s+/).length;

describe("una risoluzione CFOP in un look", () => {
  const CROCE = "F R' D2 B";
  const pezzi: Pezzo[] = [
    { mosse: CROCE },
    { mosse: alg("f2l-1"), pausa: 800 },
    { mosse: `y ${alg("f2l-2")}`, pausa: 800 },
    { mosse: `y2 ${alg("f2l-3")}`, pausa: 1500 },
    { mosse: `y' ${alg("f2l-6")}`, pausa: 800 },
    { mosse: `U ${alg("oll-33")}`, pausa: 900 },
    { mosse: `U2 y ${alg("pll-t")} U'`, pausa: 1200 },
  ];
  const r = registra(pezzi);
  const a = analizza(kp, r);

  it("trova tutte le fasi, nell'ordine, e il cubo risolto", () => {
    expect(a.completa).toBe(true);
    expect(a.fasi.map((f) => f.tipo + (f.n ?? ""))).toEqual(["croce", "coppia1", "coppia2", "coppia3", "coppia4", "oll", "pll"]);
  });

  it("i confini delle fasi cadono esattamente fra i pezzi della soluzione", () => {
    const confini = a.fasi.map((f) => f.a);
    let k = 0;
    const attesi = pezzi.map((p) => (k += giriDiFaccia(p.mosse).reduce((s, g) => s + (g.q === 2 ? 2 : 1), 0)));
    expect(confini).toEqual(attesi);
  });

  it("riconoscimento = la pausa prima della prima mossa della fase (in OLL e PLL anche le U per allineare)", () => {
    // la OLL parte con una U e la PLL con una U2 (un quarto ogni 150 ms): contano come riconoscimento
    expect(a.fasi.map((f) => f.riconoscimento)).toEqual([0, 800, 800, 1500, 800, 1050, 1500]);
  });

  it("le coppie: slot e caso riconosciuti, algoritmo dell'app usato", () => {
    const coppie = a.fasi.filter((f) => f.tipo === "coppia");
    expect(coppie.map((f) => f.slot)).toEqual(["FR", "BR", "BL", "FL"]);
    expect(coppie.map((f) => f.caso?.caso)).toEqual(["f2l-1", "f2l-2", "f2l-3", "f2l-6"]);
    expect(coppie.map((f) => f.caso?.usato)).toEqual([0, 0, 0, 0]);
  });

  it("OLL e PLL: caso e algoritmo riconosciuti anche con le aggiustate e da un altro lato", () => {
    const oll = a.fasi.find((f) => f.tipo === "oll")!;
    const pll = a.fasi.find((f) => f.tipo === "pll")!;
    expect(oll.caso).toMatchObject({ caso: "oll-33", usato: 0, mosse: 8 });
    expect(oll.look).toBe(1);
    expect(pll.caso).toMatchObject({ caso: "pll-t", usato: 0, mosse: 14 });
    expect(pll.look).toBe(1);
  });

  it("croce: le tue mosse e la più corta possibile", () => {
    expect(a.croce.mosse).toBe(quanteMosse(CROCE));
    expect(a.croce.lunghezzaOttimale).toBeLessThanOrEqual(quanteMosse(CROCE));
    // la croce ottimale, eseguita sullo scramble, fa davvero la croce
    const dopo = kp.defaultPattern().applyAlg("z2").applyAlg(traduciAlg(r.scramble)).applyAlg(a.croce.ottimale);
    const conCroce = kp.defaultPattern().applyAlg("z2");
    for (const i of [4, 5, 6, 7]) {
      expect(dopo.patternData.EDGES.pieces[i]).toBe(conCroce.patternData.EDGES.pieces[i]);
      expect(dopo.patternData.EDGES.orientation[i]).toBe(0);
    }
  });

  it("tempi e velocità tornano con i numeri della registrazione", () => {
    expect(a.totale).toBe(r.tempi.at(-1));
    expect(a.fasi.at(-1)!.fine).toBe(a.totale);
    expect(a.sprecati).toBe(0);
    for (const f of a.fasi) expect(f.esecuzione + f.riconoscimento).toBe(f.fine - f.inizio);
  });
});

describe("OLL e PLL in due passi", () => {
  const pezzi: Pezzo[] = [
    { mosse: "F R' D2 B" },
    { mosse: alg("f2l-1"), pausa: 800 },
    { mosse: `y ${alg("f2l-2")}`, pausa: 800 },
    { mosse: `y2 ${alg("f2l-3")}`, pausa: 800 },
    { mosse: `y' ${alg("f2l-6")}`, pausa: 800 },
    { mosse: alg("eoll-linea"), pausa: 700 },
    { mosse: `U ${alg("oll-27")}`, pausa: 600 },
    { mosse: alg("pll-y"), pausa: 900 },
    { mosse: `U ${alg("pll-ua")}`, pausa: 700 },
  ];
  const a = analizza(kp, registra(pezzi));

  it("riconosce i due passi e i loro casi", () => {
    const oll = a.fasi.find((f) => f.tipo === "oll")!;
    expect(oll.look).toBe(2);
    expect(oll.parti?.map((p) => p.caso)).toEqual(["eoll-linea", "oll-27"]);
    expect(oll.caso?.usato).toBeNull(); // da un caso OLL, due algoritmi di fila non sono «il suo»
    const pll = a.fasi.find((f) => f.tipo === "pll")!;
    expect(pll.look).toBe(2);
    expect(pll.parti?.map((p) => p.caso)).toEqual(["pll-y", "pll-ua"]);
  });
});

describe("sequenze sprecate", () => {
  it("quattro U di fila non cambiano il cubo: quattro quarti sprecati; U U U vale U' con due sprecati", () => {
    const r = registra([{ mosse: "F R' D2 B" }]);
    r.mosse.splice(1, 0, "U", "U", "U", "U");
    r.tempi = r.mosse.map((_, i) => i * 100);
    expect(analizza(kp, r).sprecati).toBe(4);

    const s = registra([{ mosse: "F U' R' D2 B" }]);
    const i = s.mosse.indexOf(traduci("U'"));
    s.mosse.splice(i, 1, traduci("U"), traduci("U"), traduci("U"));
    s.tempi = s.mosse.map((_, k) => k * 100);
    expect(analizza(kp, s).sprecati).toBe(2);
  });
});
