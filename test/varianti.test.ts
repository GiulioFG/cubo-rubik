/**
 * Le varianti scritte a mano da chi usa l'app. La verifica deve: accettare tutto quello che i
 * dati stessi considerano giusto, aggiungere le U quando servono, rifiutare con un motivo chiaro.
 */
import { describe, expect, it } from "vitest";
import { caso, puzzle } from "../src/cubo/modello.ts";
import { firma } from "../src/cubo/firme.ts";
import { pulisciTesto, verificaVariante } from "../src/cubo/verifica.ts";
import { CASI, TUTTI_I_CASI } from "../src/dati/indice-casi.ts";

const kp = await puzzle();
const C = (id: string) => CASI.get(id)!;

describe("verifica delle varianti scritte a mano", () => {
  it("ogni algoritmo già nei dati, scritto a mano come variante, passa la verifica (142 casi)", () => {
    const rifiutati: string[] = [];
    for (const c of TUTTI_I_CASI) {
      for (const alg of c.algoritmi) {
        const e = verificaVariante(kp, c, alg);
        if (e.stato !== "ok") rifiutati.push(`${c.id} «${alg}»: ${JSON.stringify(e)}`);
      }
    }
    expect(rifiutati).toEqual([]);
  });

  it("l'algoritmo di un altro caso viene rifiutato (tutte le OLL e le PLL, contro ogni altra)", () => {
    const accettati: string[] = [];
    for (const insieme of ["oll", "pll"] as const) {
      const casi = TUTTI_I_CASI.filter((c) => c.insieme === insieme);
      for (const c of casi) {
        for (const altro of casi) {
          if (altro === c) continue;
          if (verificaVariante(kp, c, altro.algoritmi[0]!).stato === "ok") accettati.push(`${c.id} ← ${altro.id}`);
        }
      }
    }
    expect(accettati).toEqual([]);
  });

  it("l'apostrofo curvo dell'iPhone e le virgole si leggono", () => {
    expect(pulisciTesto("R U R’ U R U2 R’")).toBe("R U R' U R U2 R'");
    expect(pulisciTesto(" R,U ,  R' ")).toBe("R U R'");
    const curvo = verificaVariante(kp, C("oll-27"), "R U R’ U R U2 R’", ["R U R' U R U2 R'"]);
    expect(curvo.stato === "no" && curvo.tipo).toBe("doppione");
  });

  it("una PLL presa da un altro lato: aggiunge da sola le U e risolve esattamente il caso mostrato", () => {
    const t = C("pll-t");
    // T perm del principale, con una U2 di troppo davanti: va riportata al caso mostrato.
    const e = verificaVariante(kp, t, "U2 R U R' U' R' F R2 U' R' U' R U R' F' U2");
    expect(e.stato).toBe("ok");
    if (e.stato !== "ok") return;
    expect(firma(kp, caso(kp, e.alg).pattern, "ultimoStrato")).toBe(firma(kp, caso(kp, t.algoritmi[0]!).pattern, "ultimoStrato"));
  });

  it("una OLL giusta ma da un altro lato: dice quale U ha aggiunto", () => {
    // Sune eseguito dopo aver girato lo strato: serve una U prima.
    const e = verificaVariante(kp, C("oll-27"), "U' R U R' U R U2 R'");
    expect(e.stato).toBe("ok");
    if (e.stato === "ok") expect([e.prima, e.dopo]).toEqual(["U", ""]);
  });

  it("rifiuta con il motivo: sequenza che non risolve, mossa sconosciuta, doppione", () => {
    const no = verificaVariante(kp, C("oll-27"), "R U R'");
    expect(no.stato).toBe("no");
    if (no.stato === "no" && no.tipo === "nonRisolve") expect(no.mancano.length).toBeGreaterThan(0);
    else throw new Error("doveva essere «non risolve»");

    const errore = verificaVariante(kp, C("oll-27"), "R U Q");
    expect(errore.stato).toBe("errore");
    if (errore.stato === "errore") expect(errore.mossa).toBe("Q");

    const doppio = verificaVariante(kp, C("pll-t"), C("pll-t").algoritmi[0]!, C("pll-t").algoritmi);
    expect(doppio.stato === "no" && doppio.tipo).toBe("doppione");
    expect(verificaVariante(kp, C("oll-27"), "   ").stato).toBe("vuoto");
  });

  it("anche con rotazioni del cubo e mosse larghe", () => {
    // OLL 45 eseguita con il cubo girato di y2 e i nomi delle facce di conseguenza.
    expect(verificaVariante(kp, C("oll-45"), "y2 B L U L' U' B' y2").stato).toBe("ok");
    expect(verificaVariante(kp, C("oll-44"), "f R U R' U' f'").stato).toBe("ok");
  });
});
