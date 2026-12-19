/**
 * L'inglese è completo: ogni metodo, passo, gruppo, caso e nota ha la sua traduzione.
 * Le voci dell'interfaccia sono già garantite dai tipi di i18n.ts (stesse chiavi in it ed en).
 */
import { afterAll, describe, expect, it } from "vitest";
import { TUTTI_I_CASI } from "../src/dati/indice-casi.ts";
import { METODI } from "../src/dati/metodi.ts";
import { EN_CASI, EN_GRUPPI, EN_METODI, etichettaCaso, nomeCaso, nomeOllInglese, notaCaso, titoloCaso } from "../src/dati/testi.ts";
import { DIZIONARI, t } from "../src/i18n.ts";
import { stato } from "../src/stato.ts";

const iniziale = stato.lingua;
afterAll(() => { stato.lingua = iniziale; });

/** Nomi che restano uguali in tutte e due le lingue. */
const UGUALI = new Set(["H", "Pi", "Sune", "Antisune", "T", "C", "W", "P", "L", "G", "F2L", "OLL", "PLL"]);

describe("traduzioni", () => {
  it("ogni metodo e ogni passo ha nome, sottotitolo, titolo e descrizione in inglese", () => {
    const mancano: string[] = [];
    for (const m of METODI) {
      const en = EN_METODI[m.id];
      if (!en?.nome || !en.sottotitolo) mancano.push(m.id);
      for (const s of m.steps) if (!en?.steps[s.id]?.titolo || !en.steps[s.id]!.descrizione) mancano.push(`${m.id}/${s.id}`);
    }
    expect(mancano).toEqual([]);
  });

  it("ogni gruppo usato dai casi ha la sua traduzione", () => {
    const gruppi = [...new Set(TUTTI_I_CASI.map((c) => c.gruppo))];
    expect(gruppi.filter((g) => !EN_GRUPPI[g])).toEqual([]);
  });

  it("ogni caso scritto a mano (strati, croce gialla 2 look) ha nome e nota in inglese", () => {
    const daTradurre = TUTTI_I_CASI.filter((c) => c.insieme === "principiante" || c.insieme === "eoll");
    expect(daTradurre.filter((c) => !EN_CASI[c.id]).map((c) => c.id)).toEqual([]);
    // e nessuna voce inglese per un caso che non esiste più
    expect(Object.keys(EN_CASI).filter((id) => !TUTTI_I_CASI.some((c) => c.id === id))).toEqual([]);
  });

  it("i nomi delle OLL sono tradotti tutti (tranne quelli uguali nelle due lingue)", () => {
    const rimasti = TUTTI_I_CASI.filter((c) => c.insieme === "oll")
      .filter((c) => nomeOllInglese(c.nome) === c.nome && !UGUALI.has(c.nome.replace(/ \d+$/, "")))
      .map((c) => c.nome);
    expect(rimasti).toEqual([]);
  });

  it("in inglese nessun caso mostra nome o nota italiani", () => {
    stato.lingua = "en";
    const italiani: string[] = [];
    for (const c of TUTTI_I_CASI) {
      const testi = [nomeCaso(c), titoloCaso(c), etichettaCaso(c).sotto, notaCaso(c) ?? ""];
      if (c.insieme !== "pll" && testi.some((x, i) => i < 2 && x === c.nome && !UGUALI.has(x.replace(/ \d+$/, "")))) italiani.push(`${c.id}: ${c.nome}`);
      if (c.nota && notaCaso(c) === c.nota) italiani.push(`${c.id}: nota`);
    }
    expect(italiani).toEqual([]);
  });

  it("t() cambia lingua con lo stato, e i due dizionari hanno le stesse voci", () => {
    stato.lingua = "it";
    expect(t("mosse", 7)).toBe("7 mosse");
    expect(t("casi", 1)).toBe("1 caso");
    stato.lingua = "en";
    expect(t("mosse", 7)).toBe("7 moves");
    expect(t("casi", 1)).toBe("1 case");
    expect(Object.keys(DIZIONARI.en).sort()).toEqual(Object.keys(DIZIONARI.it).sort());
    // niente voce inglese rimasta in italiano per distrazione (stessa stringa nelle due lingue),
    // tranne le sigle e i termini dello speedcubing che si dicono uguali ovunque
    const UGUALI_PER_DAVVERO = new Set(["tabSmart", "faseF2l", "faseOll", "fasePll", "scramble"]);
    const uguali = Object.keys(DIZIONARI.it).filter((k) => {
      if (UGUALI_PER_DAVVERO.has(k)) return false;
      const a = DIZIONARI.it[k as keyof typeof DIZIONARI.it], b = DIZIONARI.en[k as keyof typeof DIZIONARI.en];
      return typeof a === "string" && a === b && !/^[＋+]?\s*$/.test(a);
    });
    expect(uguali).toEqual([]);
  });
});
