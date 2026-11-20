// Applica sostituzioni testuali esatte a un file: node strumenti/sostituisci.mjs file.ts coppie.json
// coppie.json = [["vecchio", "nuovo"], ...]. Fallisce se un "vecchio" non compare esattamente una volta.
import { readFileSync, writeFileSync } from "node:fs";

const [file, coppieFile] = process.argv.slice(2);
let testo = readFileSync(file, "utf8");
const coppie = JSON.parse(readFileSync(coppieFile, "utf8"));
for (const [vecchio, nuovo] of coppie) {
  const n = testo.split(vecchio).length - 1;
  if (n !== 1) throw new Error(`«${vecchio}» compare ${n} volte in ${file}`);
  testo = testo.replace(vecchio, nuovo);
}
writeFileSync(file, testo);
console.log(`${coppie.length} sostituzioni in ${file}`);
