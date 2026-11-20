// GENERATO da strumenti/genera-f2l.ts — non modificare a mano: rilancia il generatore.
import type { Caso } from "./tipi.ts";

/**
 * I 41 casi F2L dello slot davanti-destra, calcolati (non ricopiati): per ognuno la sequenza di
 * trigger più comoda e, dove esiste, un'alternativa con un'altra forma. Numerati per gruppo,
 * non con la numerazione delle tabelle classiche.
 */
const f = (numero: number, gruppo: string, algoritmi: string[]): Caso => ({
  id: `f2l-${numero}`, insieme: "f2l", numero, nome: `Caso ${numero}`, gruppo, algoritmi, colorazione: "f2l",
});

export const F2L: Caso[] = [
  f(1, "Inserimenti base", ["R U R'"]),
  f(2, "Inserimenti base", ["R U' R'"]),
  f(3, "Inserimenti base", ["F' U F"]),
  f(4, "Inserimenti base", ["F' U' F"]),
  f(5, "Angolo sopra, bianco di lato", ["R U R' U R U R'", "U2 F' U F U' R U R'"]),
  f(6, "Angolo sopra, bianco di lato", ["R U R' U' R U2 R'", "R U R' U R' F R F'"]),
  f(7, "Angolo sopra, bianco di lato", ["R U' R' U R U R'", "U' F' U F R U' R' U R U R'"]),
  f(8, "Angolo sopra, bianco di lato", ["R U2 R' U' R U2 R'", "R U2 R' U R' F R F'"]),
  f(9, "Angolo sopra, bianco di lato", ["R U R' U2 F' U' F", "U F' U F U F' U' F"]),
  f(10, "Angolo sopra, bianco di lato", ["R U2 R' U F' U' F", "U R U2 R' U R U R' F' U' F"]),
  f(11, "Angolo sopra, bianco di lato", ["R U' R' U2 F' U' F", "U' F R' F' R U' F' U' F"]),
  f(12, "Angolo sopra, bianco di lato", ["F' U F U2 R U R'", "F' U2 F R U R' U R U R'"]),
  f(13, "Angolo sopra, bianco di lato", ["F' U2 F U' R U R'", "R U' R' U F' U F R U R'"]),
  f(14, "Angolo sopra, bianco di lato", ["F' U2 F U F' U2 F", "F' U2 F R U R' F' U2 F"]),
  f(15, "Angolo sopra, bianco di lato", ["F' U' F U F' U2 F", "U F R' F' R U2 R U R'"]),
  f(16, "Angolo sopra, bianco di lato", ["F' U F U' F' U' F", "U' R U R' U R U' R' F' U' F"]),
  f(17, "Angolo sopra, bianco in alto", ["R U R' F' U' F", "U2 F' U F U2 F' U' F"]),
  f(18, "Angolo sopra, bianco in alto", ["F' U' F R U R'", "R U R' U R U' R'"]),
  f(19, "Angolo sopra, bianco in alto", ["R U2 R' U R U' R'", "R U R' F' U' F R U R'"]),
  f(20, "Angolo sopra, bianco in alto", ["R U2 R' U' R U R'", "U' F' U F R U R' U' R U R'"]),
  f(21, "Angolo sopra, bianco in alto", ["F' U2 F U' F' U F", "R U' R' F' U2 F R U R'"]),
  f(22, "Angolo sopra, bianco in alto", ["F' U2 F U F' U' F", "R U' R' F' U F U R U R'"]),
  f(23, "Angolo sopra, bianco in alto", ["F R' F' R U R U R'", "U' R U R' F' U F R U R'"]),
  f(24, "Angolo sopra, bianco in alto", ["R' F R F' U' F' U' F", "R U R' F' U2 F R U R'"]),
  f(25, "Spigolo nello slot", ["F' U F R U2 R'", "R U' R' F' U2 F"]),
  f(26, "Spigolo nello slot", ["R U R' U2 R U R'", "F' U F U F' U2 F"]),
  f(27, "Spigolo nello slot", ["R U' R' U' R U2 R'", "F' U' F U2 F' U' F"]),
  f(28, "Spigolo nello slot", ["R U R' F R' F' R", "F R' F' R U2 F' U' F"]),
  f(29, "Spigolo nello slot", ["F' U F U R U R'", "F' U' F R' F R F'"]),
  f(30, "Spigolo nello slot", ["F R' F' R U' R U R'", "U2 R' F R F' U F' U' F"]),
  f(31, "Angolo nello slot", ["F' U F R U R'", "U2 R U R' U' R U R'"]),
  f(32, "Angolo nello slot", ["R U2 R' F' U2 F", "F' U F U' F' U F"]),
  f(33, "Angolo nello slot", ["F' U2 F R U2 R'", "R U' R' U R U' R'"]),
  f(34, "Angolo nello slot", ["R U' R' F' U' F", "U2 F' U' F U F' U' F"]),
  f(35, "Angolo nello slot", ["R U R' U' F' U' F", "F R' F' R F' U' F"]),
  f(36, "Angolo nello slot", ["F' U F U R U' R'", "F' U F R' F R F'"]),
  f(37, "Coppia nello slot", ["F' U F R U' R' U2 R U R'", "F' U F U2 F' U' F R U R'"]),
  f(38, "Coppia nello slot", ["R U' R' U2 R U R' F' U' F", "R U' R' F' U F U2 F' U' F"]),
  f(39, "Coppia nello slot", ["R U R' U2 R U' R' U R U R'", "F' U F U F' U' F U F' U2 F"]),
  f(40, "Coppia nello slot", ["R U R' U' R U2 R' U' R U R'", "F' U F U' F' U2 F U' F' U F"]),
  f(41, "Coppia nello slot", ["R U R' U2 R U2 R' U F' U' F", "F' U F U' R U2 R' U' R U2 R'"]),
];
