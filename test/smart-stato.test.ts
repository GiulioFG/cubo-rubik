/**
 * Le risoluzioni smart nello stato salvato: si cancellano insieme al loro tempo, e un backup con
 * voci rovinate perde solo quelle. (In Node localStorage non c'è: lo stato vive in memoria.)
 */
import { describe, expect, it } from "vitest";
import { stato } from "../src/stato.ts";

describe("risoluzioni smart nello stato", () => {
  it("eliminare una risoluzione toglie anche il suo tempo dal cronometro", () => {
    const r = stato.aggiungiRisoluzioneSmart({ s: "R U", m: "R U L", t: [0, 100, 200] });
    expect(stato.tempi().some((x) => x.d === r.d)).toBe(true);
    stato.eliminaRisoluzioneSmart(r.d);
    expect(stato.risoluzioneSmart(r.d)).toBeUndefined();
    expect(stato.tempi().some((x) => x.d === r.d)).toBe(false);
  });

  it("importando un backup, le risoluzioni e i MAC storti si scartano", () => {
    const buona = { d: 1, s: "R", m: "R U", t: [0, 120] };
    const ok = stato.importa(JSON.stringify({
      v: 1, casi: {}, velocita: 1, ripeti: false,
      smart: [buona, { d: 2, s: "R", m: "R U", t: [0] }, { d: "x" }, null],
      mac: { "GAN i4": "AB:12:CD:34:EF:56", rotto: "ciao" },
    }));
    expect(ok).toBe(true);
    expect(stato.risoluzioniSmart()).toEqual([buona]);
    expect(stato.macCubo("GAN i4")).toBe("AB:12:CD:34:EF:56");
    expect(stato.macCubo("rotto")).toBeNull();
  });

  it("una risoluzione con mosse o scramble storti si scarta (non deve bloccare l'analisi)", () => {
    const buona = { d: 5, s: "R2 U'", m: "R U'", t: [0, 100] };
    stato.importa(JSON.stringify({
      v: 1, casi: {}, velocita: 1, ripeti: false,
      smart: [buona, { d: 6, s: "R", m: "R  U", t: [0, 1] }, { d: 7, s: "R", m: "R X", t: [0, 1] }, { d: 8, s: "Q", m: "R", t: [0] }],
    }));
    expect(stato.risoluzioniSmart()).toEqual([buona]);
  });

  it("un MAC che non funziona si dimentica", () => {
    stato.impostaMacCubo("GAN", "AB:12:CD:34:EF:56");
    stato.dimenticaMacCubo("GAN");
    expect(stato.macCubo("GAN")).toBeNull();
  });

  it("cambiare le varianti cambia la revisione (le analisi in memoria vanno rifatte)", () => {
    const prima = stato.revisioneVarianti;
    stato.aggiungiVariante("oll-27", "R U R' U R U2 R'");
    expect(stato.revisioneVarianti).toBeGreaterThan(prima);
  });
});
