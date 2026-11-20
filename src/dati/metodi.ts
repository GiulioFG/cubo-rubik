import { F2L, OLL, PLL, idConPrefisso } from "./indice-casi.ts";
import type { Metodo } from "./tipi.ts";

const OCLL = [21, 22, 23, 24, 25, 26, 27].map((n) => `oll-${n}`);
const CROCE = ["base-croce-1", "base-croce-2", "base-croce-3", "base-croce-4"];
const daPrefisso = idConPrefisso;
// Il «sottotitolo» del 2 look dichiara 16 algoritmi: 3 EOLL + 7 OCLL + 2 + 4 PLL (test metodi).

/**
 * I tre metodi, ognuno una sezione. Un caso esiste una volta sola (vedi indice-casi.ts) e gli step
 * lo richiamano per id: il 2 look riusa le OLL 21-27 e sei PLL, il CFOP riusa la croce.
 */
export const METODI: Metodo[] = [
  {
    id: "principiante",
    nome: "Principiante",
    sottotitolo: "A strati, in 7 passi",
    steps: [
      { id: "croce", titolo: "Croce bianca", descrizione: "Quattro spigoli bianchi sotto, ognuno con l'altro colore uguale al centro accanto. Si fa soprattutto a occhio: questi sono i casi che bloccano.", casi: CROCE },
      { id: "angoli", titolo: "Angoli bianchi", descrizione: "Completa la faccia bianca: porta ogni angolo sopra il suo posto e inseriscilo.", casi: daPrefisso("base-angoli-") },
      { id: "medio", titolo: "Secondo strato", descrizione: "Gli spigoli senza giallo vanno nello strato di mezzo, a destra o a sinistra.", casi: daPrefisso("base-medio-") },
      { id: "croce-gialla", titolo: "Croce gialla", descrizione: "Gira gli spigoli sopra finché formano una croce gialla: punto, L o linea.", casi: daPrefisso("base-croce-gialla-") },
      { id: "spigoli-gialli", titolo: "Spigoli gialli", descrizione: "Metti ogni spigolo giallo sotto al colore giusto.", casi: daPrefisso("base-spigoli-gialli-") },
      { id: "angoli-gialli", titolo: "Posizione angoli gialli", descrizione: "Porta ogni angolo al suo posto, anche se è girato male.", casi: daPrefisso("base-angoli-gialli-") },
      { id: "orienta", titolo: "Orientamento angoli", descrizione: "L'ultimo passo: gira gli angoli finché il giallo è tutto sopra.", casi: daPrefisso("base-orienta-") },
    ],
  },
  {
    id: "duelook",
    nome: "CFOP a 2 look",
    sottotitolo: "16 algoritmi: il ponte verso il CFOP",
    steps: [
      { id: "croce", titolo: "Croce", descrizione: "Come nel metodo a strati, ma cercando di farla in 8 mosse o meno, senza la margherita.", casi: CROCE },
      { id: "f2l", titolo: "F2L di base", descrizione: "Angolo e spigolo dello stesso slot si appaiano sopra e scendono insieme. Questi quattro inserimenti sono la base: tutti gli altri casi si riportano qui (sono tutti nel CFOP completo).", casi: ["f2l-1", "f2l-2", "f2l-3", "f2l-4"] },
      { id: "oll-spigoli", titolo: "OLL · croce gialla", descrizione: "Primo passo della OLL: orienta solo gli spigoli.", casi: daPrefisso("eoll-") },
      { id: "oll-angoli", titolo: "OLL · angoli", descrizione: "Secondo passo: con la croce già fatta, orienta gli angoli. Sono 7 casi.", casi: OCLL },
      { id: "pll-angoli", titolo: "PLL · angoli", descrizione: "Primo passo della PLL: sistema gli angoli. Coppia di angoli uguali su un lato («fari») → T perm; nessuna coppia → Y perm.", casi: ["pll-t", "pll-y"], colorazione: "cpll" },
      { id: "pll-spigoli", titolo: "PLL · spigoli", descrizione: "Con gli angoli a posto restano solo gli spigoli: 4 casi.", casi: ["pll-ua", "pll-ub", "pll-h", "pll-z"] },
    ],
  },
  {
    id: "cfop",
    nome: "CFOP completo",
    sottotitolo: "F2L 41 · OLL 57 · PLL 21",
    steps: [
      { id: "croce", titolo: "Croce", descrizione: "Sotto, in 8 mosse o meno, guardando già dove sono le prime coppie.", casi: CROCE },
      { id: "f2l", titolo: "F2L", descrizione: "I 41 casi dello slot davanti-destra. Per gli altri slot si gira il cubo (o si specchiano).", casi: F2L.map((c) => c.id) },
      { id: "oll", titolo: "OLL", descrizione: "57 casi: tutto il giallo sopra in un solo algoritmo.", casi: OLL.map((c) => c.id) },
      { id: "pll", titolo: "PLL", descrizione: "21 casi: l'ultimo strato al suo posto in un solo algoritmo.", casi: PLL.map((c) => c.id) },
    ],
  },
];
