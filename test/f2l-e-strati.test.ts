/**
 * F2L, metodo a strati e croce gialla del 2 look, eseguiti sul modello del cubo.
 * Le F2L le scrive un generatore: qui si ricontrolla il risultato senza fidarsi del generatore.
 */
import { describe, expect, it } from "vitest";
import { classe, firma, intatto } from "../src/cubo/firme.ts";
import { ANGOLI, SPIGOLI, base, caso, puzzle } from "../src/cubo/modello.ts";
import { EOLL } from "../src/dati/duelook.ts";
import { F2L } from "../src/dati/f2l.ts";
import { PRINCIPIANTE } from "../src/dati/principiante.ts";

const kp = await puzzle();
const B = base(kp).patternData;

describe("F2L", () => {
  it.each(F2L.flatMap((c) => c.algoritmi.map((a) => [c.id, a])))("%s: «%s» non tocca croce e altri slot", (_id, alg) => {
    expect(intatto(kp, caso(kp, alg).pattern, "f2lAltriSlot")).toBe(true);
  });

  it("sono 41 casi diversi, nessuno già risolto: quindi tutti quelli che esistono", () => {
    const classi = new Set(F2L.map((c) => classe(kp, c.algoritmi[0]!, "coppia")));
    expect(F2L).toHaveLength(41);
    expect(classi.size).toBe(41);
    expect(classi.has(classe(kp, "", "coppia"))).toBe(false);
  });

  it("ogni alternativo parte dallo stesso caso del principale", () => {
    const errori = F2L.flatMap((c) => c.algoritmi.slice(1)
      .filter((a) => firma(kp, caso(kp, a).pattern, "coppia") !== firma(kp, caso(kp, c.algoritmi[0]!).pattern, "coppia"))
      .map((a) => `${c.id}: ${a}`));
    expect(errori).toEqual([]);
  });
});

/** Dove sta, nel caso mostrato, il pezzo che va nella posizione `casa`. */
function dove(alg: string, orbita: "EDGES" | "CORNERS", casa: number): string {
  const d = caso(kp, alg).pattern.patternData[orbita];
  const i = d.pieces.indexOf(B[orbita].pieces[casa]!);
  return `${i}.${d.orientation[i]}`;
}

/** Posizioni lasciate risolte: tutte quelle elencate hanno il loro pezzo, girato giusto. */
function aPosto(alg: string, spigoli: number[], angoli: number[]): boolean {
  const d = caso(kp, alg).pattern.patternData;
  return spigoli.every((i) => d.EDGES.pieces[i] === B.EDGES.pieces[i] && d.EDGES.orientation[i] === 0)
    && angoli.every((i) => d.CORNERS.pieces[i] === B.CORNERS.pieces[i] && d.CORNERS.orientation[i] === 0);
}

const S = SPIGOLI, A = ANGOLI;
const caso_ = (id: string) => PRINCIPIANTE.find((c) => c.id === `base-${id}`)!;

describe("Metodo a strati", () => {
  it("croce: lo spigolo è dove dice la descrizione, e gli altri della croce restano fermi", () => {
    // Posizione.orientamento dello spigolo bianco-verde. Orientamento 0 sopra = bianco in alto.
    const attesi: Record<string, string> = {
      "croce-1": `${S.UF}.0`, "croce-2": `${S.UF}.1`, "croce-3": `${S.FR}.1`, "croce-4": `${S.DF}.1`,
    };
    for (const [id, pos] of Object.entries(attesi)) {
      const alg = caso_(id).algoritmi[0]!;
      expect(dove(alg, "EDGES", S.DF), id).toBe(pos);
      expect(aPosto(alg, [S.DR, S.DB, S.DL], []), id).toBe(true);
    }
  });

  it("angoli bianchi: l'angolo è sopra al suo posto, girato come dice il nome; croce e altri angoli fermi", () => {
    // 1 = bianco a destra, 2 = bianco davanti, 0 = bianco in alto (letto dal modello).
    const attesi: Record<string, string> = { "angoli-1": `${A.UFR}.1`, "angoli-2": `${A.UFR}.2`, "angoli-3": `${A.UFR}.0` };
    for (const [id, pos] of Object.entries(attesi)) {
      for (const alg of caso_(id).algoritmi) {
        expect(dove(alg, "CORNERS", A.DRF), `${id} ${alg}`).toBe(pos);
        expect(intatto(kp, caso(kp, alg).pattern, "croce"), `${id} ${alg}`).toBe(true);
        expect(aPosto(alg, [], [A.DFL, A.DLB, A.DBR]), `${id} ${alg}`).toBe(true);
      }
    }
  });

  it("secondo strato: primo strato intatto, gli altri spigoli centrali fermi, lo spigolo dove dice il nome", () => {
    const casi: [string, number, string][] = [
      ["medio-1", S.FR, `${S.UF}.1`], ["medio-2", S.FL, `${S.UF}.1`], ["medio-3", S.FR, `${S.FR}.1`],
    ];
    for (const [id, casa, pos] of casi) {
      const alg = caso_(id).algoritmi[0]!;
      expect(dove(alg, "EDGES", casa), id).toBe(pos);
      expect(intatto(kp, caso(kp, alg).pattern, "primoStrato"), id).toBe(true);
      expect(aPosto(alg, [S.FR, S.FL, S.BR, S.BL].filter((i) => i !== casa), []), id).toBe(true);
    }
  });

  it("croce gialla: F2L intatto e la forma è quella del nome (0 = giallo sopra; UF UR UB UL)", () => {
    const attesi: Record<string, string> = { "croce-gialla-1": "1010", "croce-gialla-2": "1100", "croce-gialla-3": "1111" };
    for (const [id, f] of Object.entries(attesi)) {
      const p = caso(kp, caso_(id).algoritmi[0]!).pattern;
      expect(intatto(kp, p, "f2l"), id).toBe(true);
      expect(firma(kp, p, "spigoliAlti"), id).toBe(f);
    }
  });

  it("ultimo strato a strati: ogni caso parte da tutto quello che i passi prima hanno sistemato", () => {
    // Firma ultimo strato «pezzo+orientamento» per UF UR UB UL | UFR URB UBL ULF; base = 40,70,60,50|50,60,70,40.
    const attesi: Record<string, { spigoli: string; angoli?: string }> = {
      "spigoli-gialli-1": { spigoli: "50,70,60,40" },
      "spigoli-gialli-2": { spigoli: "60,70,40,50" },
      "angoli-gialli-1": { spigoli: "40,70,60,50", angoli: "50,72,42,62" },
      "angoli-gialli-2": { spigoli: "40,70,60,50", angoli: "72,41,51,62" },
      "orienta-1": { spigoli: "40,70,60,50", angoli: "51,62,70,40" },
      "orienta-2": { spigoli: "40,70,60,50", angoli: "51,61,71,40" },
      "orienta-3": { spigoli: "40,70,60,50", angoli: "51,60,72,40" },
    };
    for (const [id, att] of Object.entries(attesi)) {
      const p = caso(kp, caso_(id).algoritmi[0]!).pattern;
      const [e, a] = firma(kp, p, "ultimoStrato").split("|");
      expect(intatto(kp, p, "f2l"), id).toBe(true);
      expect(e, id).toBe(att.spigoli);
      if (att.angoli) expect(a, id).toBe(att.angoli);
    }
  });

  it("negli angoli gialli da posizionare, gli angoli fuori posto sono tre o quattro come dice il nome", () => {
    const fuori = (id: string) => {
      const d = caso(kp, caso_(id).algoritmi[0]!).pattern.patternData.CORNERS;
      return [0, 1, 2, 3].filter((i) => d.pieces[i] !== B.CORNERS.pieces[i]).length;
    };
    expect(fuori("angoli-gialli-1")).toBe(3);
    expect(fuori("angoli-gialli-2")).toBe(4);
  });
});

describe("2 look · croce gialla (EOLL)", () => {
  it("F2L intatto e tre forme diverse: linea, L, punto", () => {
    const forme = EOLL.map((c) => {
      const p = caso(kp, c.algoritmi[0]!).pattern;
      expect(intatto(kp, p, "f2l"), c.id).toBe(true);
      return classe(kp, c.algoritmi[0]!, "spigoliAlti");
    });
    // classi (minimo fra le U): linea 0101, L 0011, punto 1111
    expect(forme).toEqual(["0101", "0011", "1111"]);
  });
});
