/** I conti del cronometro: formato, media di 5 come nelle gare, tempi scartati. */
import { describe, expect, it } from "vitest";
import { formatta, mediaDi5, migliore, type Tempo } from "../src/tempi.ts";

const T = (...ms: number[]): Tempo[] => ms.map((t, i) => ({ t, d: 1_000 + i }));

describe("cronometro", () => {
  it("formatta troncando al centesimo, con minuti e ore quando servono", () => {
    expect(formatta(0)).toBe("0.00");
    expect(formatta(12_349)).toBe("12.34");
    expect(formatta(9_999)).toBe("9.99");
    expect(formatta(60_000)).toBe("1:00.00");
    expect(formatta(62_345)).toBe("1:02.34");
    expect(formatta(3_723_450)).toBe("1:02:03.45");
  });

  it("la media di 5 toglie il migliore e il peggiore", () => {
    // 10, 11, 12, 13, 30 → si tolgono 10 e 30 → (11+12+13)/3 = 12
    const r = mediaDi5(T(13_000, 10_000, 30_000, 11_000, 12_000))!;
    expect(r.media).toBe(12_000);
    expect(r.migliore.t).toBe(10_000);
    expect(r.peggiore.t).toBe(30_000);
  });

  it("usa solo gli ULTIMI 5 tempi validi", () => {
    const r = mediaDi5(T(1_000, 1_000, 20_000, 21_000, 22_000, 23_000, 24_000))!;
    expect(r.ultimi.map((x) => x.t)).toEqual([20_000, 21_000, 22_000, 23_000, 24_000]);
    expect(r.media).toBe(22_000);
  });

  it("i tempi scartati non contano: si va a prendere il valido prima", () => {
    const tempi = T(10_000, 11_000, 12_000, 13_000, 14_000, 2_000);
    tempi[5]!.s = true; // l'ultimo (2 s, interrotto) è scartato
    const r = mediaDi5(tempi)!;
    expect(r.ultimi.map((x) => x.t)).toEqual([10_000, 11_000, 12_000, 13_000, 14_000]);
    expect(migliore(tempi)!.t).toBe(10_000);
  });

  it("con meno di 5 tempi validi la media non c'è", () => {
    expect(mediaDi5(T(1, 2, 3, 4))).toBeNull();
    const tempi = T(1, 2, 3, 4, 5);
    tempi[0]!.s = true;
    expect(mediaDi5(tempi)).toBeNull();
    expect(migliore([])).toBeNull();
  });
});
