/**
 * Per i casi del metodo a strati: dice dove sta il pezzo da sistemare nel caso che ogni
 * algoritmo risolve, così le descrizioni («bianco a destra»…) le scrive il modello, non la memoria.
 * Uso: node strumenti/esplora-base.ts
 */
import { firma, intatto } from "../src/cubo/firme.ts";
import { ANGOLI, SPIGOLI, base, caso, puzzle } from "../src/cubo/modello.ts";

const kp = await puzzle();
const B = base(kp).patternData;
const nomeS = Object.fromEntries(Object.entries(SPIGOLI).map(([k, v]) => [v, k]));
const nomeA = Object.fromEntries(Object.entries(ANGOLI).map(([k, v]) => [v, k]));

function dove(alg: string, orbita: "EDGES" | "CORNERS", posCasa: number) {
  const p = caso(kp, alg).pattern.patternData[orbita];
  const pezzo = B[orbita].pieces[posCasa];
  const i = p.pieces.indexOf(pezzo);
  return `${orbita === "EDGES" ? nomeS[i] : nomeA[i]} ori ${p.orientation[i]}`;
}

console.log("— croce (spigolo bianco-verde, casa DF)");
for (const a of ["F2", "U' R' F R", "F", "F2 U' R' F R"]) {
  const p = caso(kp, a).pattern;
  const altri = [SPIGOLI.DR, SPIGOLI.DB, SPIGOLI.DL].every((i) => p.patternData.EDGES.pieces[i] === B.EDGES.pieces[i] && p.patternData.EDGES.orientation[i] === 0);
  console.log(a.padEnd(28), dove(a, "EDGES", SPIGOLI.DF), "altri spigoli croce a posto:", altri);
}
console.log("— angoli bianchi (casa DRF)");
for (const a of ["R U R'", "F' U' F", "R U2 R' U' R U R'", "(R U R' U')", "(R U R' U')3", "(R U R' U')5"]) {
  const p = caso(kp, a).pattern;
  const altri = [ANGOLI.DFL, ANGOLI.DLB, ANGOLI.DBR].every((i) => p.patternData.CORNERS.pieces[i] === B.CORNERS.pieces[i] && p.patternData.CORNERS.orientation[i] === 0);
  console.log(a.padEnd(28), dove(a, "CORNERS", ANGOLI.DRF), "croce:", intatto(kp, p, "croce"), "altri angoli:", altri);
}
console.log("— secondo strato");
for (const [a, casa] of [["U R U' R' U' F' U F", SPIGOLI.FR], ["U' L' U L U F U' F'", SPIGOLI.FL], ["U R U' R' U' F' U F U' R U' R' U' F' U F", SPIGOLI.FR]] as const) {
  const p = caso(kp, a).pattern;
  console.log(a.padEnd(48), dove(a, "EDGES", casa), "primo strato:", intatto(kp, p, "primoStrato"));
}
console.log("— croce gialla (firma spigoli alti, 0 = giallo sopra)");
for (const a of ["F R U R' U' F'", "F U R U' R' F'", "F R U R' U' F' U2 F U R U' R' F'", "F R U R' U' F' U F R U R' U' F'"]) {
  const p = caso(kp, a).pattern;
  console.log(a.padEnd(48), firma(kp, p, "spigoliAlti"), "f2l:", intatto(kp, p, "f2l"));
}
console.log("— spigoli gialli (pezzo: posizione|ori) e posizione angoli");
for (const a of ["R U R' U R U2 R' U", "R U R' U R U2 R' U' R U R' U R U2 R'", "R U R' U R U2 R' U2 R U R' U R U2 R' U", "U R U' L' U R' U' L", "U R U' L' U R' U' L y2 U R U' L' U R' U' L y2", "U R U' L' U R' U' L y U R U' L' U R' U' L y'", "(R' D' R D)2 U (R' D' R D)4 U'", "(R' D' R D)2 U (R' D' R D)2 U (R' D' R D)2 U2", "(R' D' R D)2 U2 (R' D' R D)4 U2"]) {
  const p = caso(kp, a).pattern;
  console.log(a.padEnd(52), firma(kp, p, "ultimoStrato"), "f2l:", intatto(kp, p, "f2l"));
}
console.log("base LL:", firma(kp, base(kp), "ultimoStrato"));
