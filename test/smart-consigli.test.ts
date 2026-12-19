/**
 * I consigli e le statistiche: ognuno deve nascere dal numero giusto, e i più pesanti vanno prima.
 */
import { describe, expect, it } from "vitest";
import { puzzle } from "../src/cubo/modello.ts";
import { analizza } from "../src/smart/analisi.ts";
import { consigli, tempiFasi } from "../src/smart/consigli.ts";
import { statistiche } from "../src/smart/statistiche.ts";
import { alg, coppie, registra } from "./aiuto-smart.ts";

const kp = await puzzle();

describe("consigli su una risoluzione", () => {
  it("una risoluzione pulita non riceve consigli", () => {
    const a = analizza(kp, registra([{ mosse: "F R' D2 B" }, ...coppie(300), { mosse: alg("oll-33"), pausa: 400 }, { mosse: alg("pll-t"), pausa: 400 }]));
    expect(consigli(a)).toEqual([]);
  });

  it("croce lunga, coppia ferma, OLL in due passi, PLL riconosciuta piano: tutti trovati, il più pesante prima", () => {
    const pz = coppie(300);
    pz[2]!.pausa = 2500;
    const a = analizza(kp, registra([
      { mosse: "R2 F' L D B2 F R' D2 B" }, // 9 mosse, la più corta ne ha 5
      ...pz,
      { mosse: alg("eoll-linea"), pausa: 400 },
      { mosse: `U ${alg("oll-27")}`, pausa: 900 },
      { mosse: alg("pll-t"), pausa: 1800 },
    ]));
    const c = consigli(a);
    const tipi = c.map((x) => x.tipo);
    expect(tipi).toContain("croceLunga");
    expect(tipi).toContain("dueLook");
    expect(c.find((x) => x.tipo === "pausaCoppia")).toMatchObject({ n: 3, ms: 2500 });
    expect(c.find((x) => x.tipo === "riconoscimentoLento")).toMatchObject({ fase: "pll", caso: "pll-t", ms: 1800 });
    const dl = c.find((x) => x.tipo === "dueLook")!;
    expect(dl).toMatchObject({ fase: "oll" });
    // il caso da imparare è la OLL in un colpo, non i due passi
    expect((dl as { caso: string }).caso).toMatch(/^oll-/);
    // ordinati per tempo risparmiato
    for (let i = 1; i < c.length; i++) expect(c[i - 1]!.risparmio).toBeGreaterThanOrEqual(c[i]!.risparmio);
    expect(c[0]!.tipo).toBe("pausaCoppia");
  });

  it("rispetto alle medie: segnala solo la fase che è andata molto peggio del solito", () => {
    const a = analizza(kp, registra([{ mosse: "F R' D2 B" }, ...coppie(300), { mosse: alg("oll-33"), pausa: 400 }, { mosse: alg("pll-t"), pausa: 4000 }]));
    const t = tempiFasi(a);
    const c = consigli(a, { croce: t.croce, f2l: t.f2l, oll: t.oll, pll: 2000 });
    expect(c.filter((x) => x.tipo === "sopraMedia")).toEqual([expect.objectContaining({ fase: "pll", media: 2000 })]);
  });
});

describe("statistiche su più risoluzioni", () => {
  const unLook = analizza(kp, registra([{ mosse: "F R' D2 B" }, ...coppie(), { mosse: alg("oll-33"), pausa: 400 }, { mosse: alg("pll-t"), pausa: 400 }]));
  const dueLook = analizza(kp, registra([
    { mosse: "F R' D2 B" }, ...coppie(),
    { mosse: alg("eoll-linea"), pausa: 400 }, { mosse: `U ${alg("oll-27")}`, pausa: 900 },
    { mosse: alg("pll-t"), pausa: 400 },
  ]));
  const s = statistiche([unLook, dueLook]);

  it("conta le risoluzioni e fa le medie per fase", () => {
    expect(s.n).toBe(2);
    expect(s.medie.croce).toBeCloseTo((tempiFasi(unLook).croce! + tempiFasi(dueLook).croce!) / 2);
    expect(s.riconoscimento.f2l).toBeCloseTo(800);
  });

  it("quota di un look e casi da imparare", () => {
    expect(s.unLook.oll).toBe(0.5);
    expect(s.unLook.pll).toBe(1);
    const oll2 = dueLook.fasi.find((f) => f.tipo === "oll")!.caso!.caso;
    expect(s.daImparare.map((c) => c.caso)).toEqual([oll2]);
  });
});
