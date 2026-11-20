/**
 * I contenuti in inglese, tenuti a parte dai dati: gli algoritmi (verificati dai test) restano
 * dove sono e in italiano, qui c'è solo la traduzione di quello che si legge. Le funzioni in
 * fondo danno il testo giusto per la lingua scelta; test/traduzioni.test.ts pretende che ogni
 * caso, gruppo e passo abbia la sua versione inglese.
 */
import { lingua } from "../i18n.ts";
import type { Caso, Metodo, Step } from "./tipi.ts";

export const EN_METODI: Record<string, { nome: string; sottotitolo: string; steps: Record<string, { titolo: string; descrizione: string }> }> = {
  principiante: {
    nome: "Beginner",
    sottotitolo: "Layer by layer, in 7 steps",
    steps: {
      croce: { titolo: "White cross", descrizione: "Four white edges on the bottom, each with its other colour matching the centre next to it. It's mostly done by eye: these are the cases that get you stuck." },
      angoli: { titolo: "White corners", descrizione: "Finish the white face: bring each corner above its spot and insert it." },
      medio: { titolo: "Second layer", descrizione: "The edges without yellow go into the middle layer, to the right or to the left." },
      "croce-gialla": { titolo: "Yellow cross", descrizione: "Turn the top edges until they form a yellow cross: dot, L or line." },
      "spigoli-gialli": { titolo: "Yellow edges", descrizione: "Put each yellow edge under the right colour." },
      "angoli-gialli": { titolo: "Yellow corner position", descrizione: "Bring each corner to its place, even if it's twisted the wrong way." },
      orienta: { titolo: "Corner orientation", descrizione: "The last step: twist the corners until all the yellow is on top." },
    },
  },
  duelook: {
    nome: "2-look CFOP",
    sottotitolo: "16 algorithms: the bridge to CFOP",
    steps: {
      croce: { titolo: "Cross", descrizione: "As in the layer-by-layer method, but aiming for 8 moves or fewer, without the daisy." },
      f2l: { titolo: "Basic F2L", descrizione: "The corner and edge of the same slot pair up on top and go down together. These four inserts are the basics: every other case comes back to them (all 41 are in full CFOP)." },
      "oll-spigoli": { titolo: "OLL · yellow cross", descrizione: "First step of the OLL: orient only the edges." },
      "oll-angoli": { titolo: "OLL · corners", descrizione: "Second step: with the cross done, orient the corners. There are 7 cases." },
      "pll-angoli": { titolo: "PLL · corners", descrizione: "First step of the PLL: fix the corners. A pair of matching corners on one side (“headlights”) → T perm; no pair → Y perm." },
      "pll-spigoli": { titolo: "PLL · edges", descrizione: "With the corners in place only the edges are left: 4 cases." },
    },
  },
  cfop: {
    nome: "Full CFOP",
    sottotitolo: "F2L 41 · OLL 57 · PLL 21",
    steps: {
      croce: { titolo: "Cross", descrizione: "On the bottom, in 8 moves or fewer, already looking for the first pairs." },
      f2l: { titolo: "F2L", descrizione: "The 41 cases of the front-right slot. For the other slots you turn the cube (or mirror them)." },
      oll: { titolo: "OLL", descrizione: "57 cases: all the yellow on top in a single algorithm." },
      pll: { titolo: "PLL", descrizione: "21 cases: the last layer in place in a single algorithm." },
    },
  },
};

/** Gruppi di riconoscimento, per nome italiano (così come sono scritti nei dati). */
export const EN_GRUPPI: Record<string, string> = {
  "Croce bianca": "White cross",
  "Angoli bianchi": "White corners",
  "Secondo strato": "Second layer",
  "Croce gialla": "Yellow cross",
  "Spigoli gialli": "Yellow edges",
  "Posizione angoli gialli": "Yellow corner position",
  "Orientamento angoli": "Corner orientation",
  "Inserimenti base": "Basic inserts",
  "Angolo sopra, bianco di lato": "Corner on top, white on the side",
  "Angolo sopra, bianco in alto": "Corner on top, white facing up",
  "Spigolo nello slot": "Edge in the slot",
  "Angolo nello slot": "Corner in the slot",
  "Coppia nello slot": "Pair in the slot",
  Punto: "Dot",
  "Croce fatta": "Cross done",
  "Angoli orientati": "Corners oriented",
  Linea: "Line",
  T: "T",
  Quadrato: "Square",
  C: "C",
  W: "W",
  P: "P",
  Pesce: "Fish",
  Cavallo: "Knight move",
  Scomodi: "Awkward",
  "Fulmine piccolo": "Small lightning",
  "Fulmine grande": "Big lightning",
  L: "L",
  "Solo spigoli": "Edges only",
  "Solo angoli": "Corners only",
  "Scambio adiacente": "Adjacent swap",
  G: "G",
  "Scambio diagonale": "Diagonal swap",
};

/** Nomi delle OLL: parola italiana → inglese (il numero resta). */
const EN_NOMI_OLL: Record<string, string> = {
  Punto: "Dot", Linea: "Line", Quadrato: "Square", Pesce: "Fish", Cavallo: "Knight", Scomodo: "Awkward",
  Fulmine: "Lightning", T: "T", C: "C", W: "W", P: "P", L: "L",
  H: "H", Pi: "Pi", Fari: "Headlights", Camaleonte: "Chameleon", Farfallino: "Bowtie", Antisune: "Antisune",
  Sune: "Sune", Freccia: "Arrow", "H centrale": "Middle H",
};

/** Nomi e note dei casi scritti a mano (metodo a strati e croce gialla del 2 look). */
export const EN_CASI: Record<string, { nome: string; nota: string }> = {
  "base-croce-1": { nome: "White on top", nota: "The edge is above its centre with white facing up: two turns of the front face bring it down." },
  "base-croce-2": { nome: "White facing front", nota: "White faces you: move it to the right, bring it down with F and put the right face back." },
  "base-croce-3": { nome: "In the middle layer", nota: "The edge is to the right of the front centre, with white on the right: just turn the front face." },
  "base-croce-4": { nome: "In place but flipped", nota: "F2 brings it to the top: from there it's the “white facing front” case." },
  "base-angoli-1": { nome: "White on the right", nota: "The corner is above its spot. Alternative method for all three cases: repeat R U R' U' until it's in place." },
  "base-angoli-2": { nome: "White facing front", nota: "With the “repeat” method, this is the case that needs five." },
  "base-angoli-3": { nome: "White on top", nota: "The longest one: first you twist the corner, then you insert it. With the “repeat” method three are enough." },
  "base-medio-1": { nome: "To the right", nota: "The top edge has its front colour matching the front centre and has to go to the right." },
  "base-medio-2": { nome: "To the left", nota: "The mirror of the previous one: the edge has to go to the left." },
  "base-medio-3": { nome: "In place but flipped", nota: "Pop it out with the “to the right” algorithm, then U2 and put it back in the right way round." },
  "base-croce-gialla-1": { nome: "Line", nota: "Hold the yellow line horizontally, from left to right." },
  "base-croce-gialla-2": { nome: "L", nota: "Hold the L at the back left. It's the line algorithm with R U R' U' done twice." },
  "base-croce-gialla-3": { nome: "Dot", nota: "First the line algorithm: an L appears, bring it to the back left with U2 and do the L one." },
  "base-spigoli-gialli-1": { nome: "Two adjacent to swap", nota: "Turn the top face until two adjacent edges are right, and hold them at the back and on the right." },
  "base-spigoli-gialli-2": { nome: "Two opposite to swap", nota: "The ones on the right and left are right: do the algorithm, then U' and the algorithm again." },
  "base-angoli-gialli-1": { nome: "One corner already in place", nota: "Only the colours matter (they must match the centres next to the corner), not how it's twisted. Hold the correct corner at the front right; if the other three aren't in place yet, do it again." },
  "base-angoli-gialli-2": { nome: "No corner in place", nota: "Do the algorithm once from any side: one corner will go into place, and from there it's the previous case." },
  "base-orienta-1": { nome: "Two adjacent corners", nota: "Hold the corner to twist at the front right and repeat R' D' R D until yellow is on top; then U for the next one. Halfway through, the bottom looks broken: it fixes itself." },
  "base-orienta-2": { nome: "Three corners", nota: "Same rule for each corner: R' D' R D until yellow is on top, then only U. Never turn the whole cube." },
  "base-orienta-3": { nome: "Two opposite corners", nota: "Between one corner and the other you need U2, because they are diagonal." },
  "eoll-linea": { nome: "Line", nota: "Horizontal yellow line." },
  "eoll-l": { nome: "L", nota: "Like the line, but with f (the two front layers together)." },
  "eoll-punto": { nome: "Dot", nota: "First the line, then the L: the two algorithms one after the other." },
};

const inglese = () => lingua() === "en";

export function nomeMetodo(m: Metodo): string {
  return inglese() ? EN_METODI[m.id]!.nome : m.nome;
}
export function sottotitoloMetodo(m: Metodo): string {
  return inglese() ? EN_METODI[m.id]!.sottotitolo : m.sottotitolo;
}
export function titoloStep(m: Metodo, s: Step): string {
  return inglese() ? EN_METODI[m.id]!.steps[s.id]!.titolo : s.titolo;
}
export function descrizioneStep(m: Metodo, s: Step): string {
  return inglese() ? EN_METODI[m.id]!.steps[s.id]!.descrizione : s.descrizione;
}
export function nomeGruppo(gruppo: string): string {
  return inglese() ? EN_GRUPPI[gruppo] ?? gruppo : gruppo;
}

/** Il nome di una OLL in inglese: «Pesce 9» → «Fish 9», «Fari» → «Headlights». */
export function nomeOllInglese(nome: string): string {
  const m = /^(.+) (\d+)$/.exec(nome);
  return m ? `${EN_NOMI_OLL[m[1]!] ?? m[1]} ${m[2]}` : EN_NOMI_OLL[nome] ?? nome;
}

export function nomeCaso(c: Caso): string {
  if (!inglese()) return c.nome;
  if (EN_CASI[c.id]) return EN_CASI[c.id]!.nome;
  if (c.insieme === "oll") return nomeOllInglese(c.nome);
  if (c.insieme === "f2l") return `Case ${c.numero}`;
  return c.nome; // le PLL si chiamano allo stesso modo in tutte e due le lingue
}

export function notaCaso(c: Caso): string | undefined {
  if (!c.nota) return undefined;
  return inglese() ? EN_CASI[c.id]?.nota ?? c.nota : c.nota;
}

/** Il nome breve sotto la miniatura: «OLL 27» dice più di «Sune» a chi studia dalle tabelle. */
export function etichettaCaso(c: Caso): { nome: string; sotto: string } {
  if (c.insieme === "oll") return { nome: `OLL ${c.numero}`, sotto: nomeCaso(c).replace(/ \d+$/, "") };
  if (c.insieme === "pll") return { nome: c.nome.replace(" perm", ""), sotto: "perm" };
  if (c.insieme === "f2l") return { nome: `F2L ${c.numero}`, sotto: "" };
  return { nome: nomeCaso(c), sotto: "" };
}

/** Il titolo completo del caso: «OLL 27 · Sune», «F2L 12», «T perm», «Bianco davanti». */
export function titoloCaso(c: Caso): string {
  const e = etichettaCaso(c);
  if (c.insieme === "oll") return `${e.nome} · ${e.sotto}`;
  if (c.insieme === "f2l") return e.nome;
  return nomeCaso(c);
}
