/**
 * Guida allo scramble, orologio del cubo, dimostrazione e lettura dello stato del GAN.
 */
import { describe, expect, it } from "vitest";
import { puzzle } from "../src/cubo/modello.ts";
import { analizza } from "../src/smart/analisi.ts";
import { consigli } from "../src/smart/consigli.ts";
import { risoluzioneDemo } from "../src/smart/demo.ts";
import { avanza, correzione, finita, nuovaGuida, restoDelPasso } from "../src/smart/guida-scramble.ts";
import { tempiDallaPrima } from "../src/smart/orologio.ts";
import { daStatoGan, stessoCubo } from "../src/smart/stato-gan.ts";

const kp = await puzzle();
const suona = (g: ReturnType<typeof nuovaGuida>, mosse: string) => mosse.split(" ").reduce(avanza, g);

describe("guida allo scramble", () => {
  it("le mosse giuste la portano in fondo; una doppia va bene in tutti e due i versi", () => {
    expect(finita(suona(nuovaGuida("R U2 F'"), "R U U F'"))).toBe(true);
    expect(finita(suona(nuovaGuida("R U2 F'"), "R U' U' F'"))).toBe(true);
  });
  it("una faccia sbagliata: dice come annullare, e dopo riprende", () => {
    let g = suona(nuovaGuida("R U2 F'"), "R L D'");
    expect(g.fatte).toBe(1);
    expect(correzione(g)).toBe("D L'");
    g = suona(g, "D L' U U F'");
    expect(finita(g)).toBe(true);
  });
  it("verso sbagliato: dice quanto manca per finire la mossa", () => {
    const g = suona(nuovaGuida("R U"), "R'");
    expect(restoDelPasso(g)).toBe("R2");
    expect(finita(suona(g, "R R U"))).toBe(true);
  });
  it("«R2'» (come lo scrive a volte il risolutore) è un mezzo giro", () => {
    expect(finita(suona(nuovaGuida("R2' U"), "R' R' U"))).toBe(true);
  });
  it("mosse in più a scramble finito vanno annullate", () => {
    const g = suona(nuovaGuida("R"), "R U");
    expect(finita(g)).toBe(false);
    expect(correzione(g)).toBe("U'");
  });
});

describe("orologio del cubo", () => {
  it("usa l'orologio del cubo corretto sulla deriva, non i ritardi del Bluetooth", () => {
    // il cubo corre l'1% più veloce; il telefono riceve con ritardi a caso
    const cubo = [0, 200, 350, 900, 1000, 1500];
    const ritardi = [30, 80, 10, 60, 20, 45];
    const m = cubo.map((c, i) => ({ cubo: c * 1.01 + 5000, locale: c + 100 + ritardi[i]! }));
    const t = tempiDallaPrima(m);
    expect(t[0]).toBe(0);
    // senza l'orologio del cubo l'errore sarebbe fino a 70 ms; con la retta resta sotto i 30
    cubo.forEach((c, i) => expect(Math.abs(t[i]! - c)).toBeLessThan(30));
  });
  it("senza tempi del cubo usa quelli del telefono", () => {
    expect(tempiDallaPrima([{ locale: 10, cubo: null }, { locale: 110, cubo: null }])).toEqual([0, 100]);
  });
  it("una mossa recuperata dopo un buco prende il tempo dalle vicine, non dal suo arrivo in ritardo", () => {
    const t = tempiDallaPrima([
      { locale: 0, cubo: null },
      { locale: 100, cubo: null },
      { locale: 900, cubo: null, recuperata: true }, // arrivata tardi: in realtà fra 100 e 300
      { locale: 300, cubo: null },
    ]);
    expect(t).toEqual([0, 100, 200, 300]);
  });
  it("con l'orologio del cubo, le mosse senza il suo tempo si interpolano", () => {
    const t = tempiDallaPrima([
      { locale: 1000, cubo: 0 },
      { locale: 1100, cubo: 100 },
      { locale: 5000, cubo: null, recuperata: true },
      { locale: 1300, cubo: 300 },
      { locale: 1400, cubo: 400 },
    ]);
    expect(t).toEqual([0, 100, 200, 300, 400]);
  });
});

describe("dimostrazione", () => {
  it("è una risoluzione completa con consigli da dare", () => {
    const a = analizza(kp, risoluzioneDemo());
    expect(a.completa).toBe(true);
    expect(a.fasi.find((f) => f.tipo === "oll")!.look).toBe(2);
    expect(a.fasi.find((f) => f.tipo === "pll")!.caso?.caso).toBe("pll-t");
    expect(consigli(a).map((c) => c.tipo)).toEqual(expect.arrayContaining(["croceLunga", "pausaCoppia", "dueLook"]));
  });
});

describe("stato mandato dal GAN", () => {
  it("l'esempio «dopo F R» della documentazione della libreria è proprio F R", () => {
    const p = daStatoGan(kp, {
      CP: [0, 5, 2, 1, 7, 4, 6, 3], CO: [1, 2, 0, 2, 1, 1, 0, 2],
      EP: [1, 9, 2, 3, 11, 8, 6, 7, 4, 5, 10, 0], EO: [1, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
    })!;
    expect(stessoCubo(p, kp.defaultPattern().applyAlg("F R"))).toBe(true);
  });
  it("risolto è risolto; uno stato con pezzi doppi viene scartato", () => {
    const id8 = [0, 1, 2, 3, 4, 5, 6, 7], id12 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    expect(stessoCubo(daStatoGan(kp, { CP: id8, CO: Array(8).fill(0), EP: id12, EO: Array(12).fill(0) })!, kp.defaultPattern())).toBe(true);
    expect(daStatoGan(kp, { CP: [0, 0, 2, 3, 4, 5, 6, 7], CO: Array(8).fill(0), EP: id12, EO: Array(12).fill(0) })).toBeNull();
  });
});
