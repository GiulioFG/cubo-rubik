import type { Caso } from "./tipi.ts";

/** Le 21 PLL. Gruppi per cosa si muove: solo spigoli, solo angoli, scambio adiacente, G, diagonale. */
const p = (sigla: string, gruppo: string, algoritmi: string[], nota?: string): Caso => ({
  id: `pll-${sigla.toLowerCase()}`, insieme: "pll", nome: `${sigla} perm`, gruppo, algoritmi, nota, colorazione: "pll",
});

export const PLL: Caso[] = [
  p("Ua", "Solo spigoli", ["M2 U M U2 M' U M2", "R U' R U R U R U' R' U' R2"]),
  p("Ub", "Solo spigoli", ["M2 U' M U2 M' U' M2", "R2 U R U R' U' R' U' R' U R'"]),
  p("H", "Solo spigoli", ["M2 U M2 U2 M2 U M2"]),
  p("Z", "Solo spigoli", ["M' U M2 U M2 U M' U2 M2"]),
  p("Aa", "Solo angoli", ["x R' U R' D2 R U' R' D2 R2 x'"]),
  p("Ab", "Solo angoli", ["x R2 D2 R U R' D2 R U' R x'"]),
  p("E", "Solo angoli", ["x' R U' R' D R U R' D' R U R' D R U' R' D' x"]),
  p("T", "Scambio adiacente", ["R U R' U' R' F R2 U' R' U' R U R' F'"]),
  p("F", "Scambio adiacente", ["R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R"]),
  p("Ja", "Scambio adiacente", ["x R2 F R F' R U2 r' U r U2 x'", "U' R' U L' U2 R U' R' U2 R L"]),
  p("Jb", "Scambio adiacente", ["R U R' F' R U R' U' R' F R2 U' R'"]),
  p("Ra", "Scambio adiacente", ["R U' R' U' R U R D R' U' R D' R' U2 R'"]),
  p("Rb", "Scambio adiacente", ["R2 F R U R U' R' F' R U2 R' U2 R"]),
  p("Ga", "G", ["R2 U R' U R' U' R U' R2 U' D R' U R D'"]),
  p("Gb", "G", ["R' U' R U D' R2 U R' U R U' R U' R2 D"]),
  p("Gc", "G", ["R2 U' R U' R U R' U R2 U D' R U' R' D"]),
  p("Gd", "G", ["R U R' U' D R2 U' R U' R' U R' U R2 D'"]),
  p("V", "Scambio diagonale", ["R' U R' U' y R' F' R2 U' R' U R' F R F"]),
  p("Y", "Scambio diagonale", ["F R U' R' U' R U R' F' R U R' U' R' F R F'"]),
  p("Na", "Scambio diagonale", ["R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'"]),
  p("Nb", "Scambio diagonale", ["R' U R U' R' F' U' F R U R' F R' F' R U' R"]),
];
