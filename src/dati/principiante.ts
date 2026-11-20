import type { Caso } from "./tipi.ts";

/**
 * Il metodo a strati. Le descrizioni dicono dove sta il pezzo nel caso che l'algoritmo risolve:
 * sono state lette dal modello del cubo (strumenti/esplora-base.ts), e i test le tengono ferme.
 * Bianco sotto, giallo sopra, verde davanti, come in tutta l'app.
 */
const b = (id: string, gruppo: string, nome: string, colorazione: Caso["colorazione"], algoritmi: string[], nota: string): Caso => ({
  id: `base-${id}`, insieme: "principiante", nome, gruppo, algoritmi, nota, colorazione,
});

export const PRINCIPIANTE: Caso[] = [
  b("croce-1", "Croce bianca", "Bianco in alto", "croce", ["F2"],
    "Lo spigolo è sopra al suo centro con il bianco in alto: due giri della faccia davanti lo portano giù."),
  b("croce-2", "Croce bianca", "Bianco davanti", "croce", ["U' R' F R"],
    "Il bianco guarda verso di te: lo sposti a destra, lo scendi con F e rimetti a posto la faccia destra."),
  b("croce-3", "Croce bianca", "Nello strato di mezzo", "croce", ["F"],
    "Lo spigolo è a destra del centro davanti, con il bianco a destra: basta girare la faccia davanti."),
  b("croce-4", "Croce bianca", "Al suo posto ma girato", "croce", ["F2 U' R' F R"],
    "Con F2 lo porti sopra: da lì è il caso «bianco davanti»."),

  b("angoli-1", "Angoli bianchi", "Bianco a destra", "primoStrato", ["R U R'", "R U R' U'"],
    "L'angolo è sopra al suo posto. Metodo alternativo per tutti e tre i casi: ripeti R U R' U' finché va a posto."),
  b("angoli-2", "Angoli bianchi", "Bianco davanti", "primoStrato", ["F' U' F", "(R U R' U')5"],
    "Con il metodo «ripeti», questo è il caso che ne chiede cinque."),
  b("angoli-3", "Angoli bianchi", "Bianco in alto", "primoStrato", ["R U2 R' U' R U R'", "(R U R' U')3"],
    "Il più lungo: prima giri l'angolo, poi lo inserisci. Con il metodo «ripeti» bastano tre giri."),

  b("medio-1", "Secondo strato", "Verso destra", "secondoStrato", ["U R U' R' U' F' U F"],
    "Lo spigolo sopra ha il colore davanti uguale al centro davanti e deve andare a destra."),
  b("medio-2", "Secondo strato", "Verso sinistra", "secondoStrato", ["U' L' U L U F U' F'"],
    "Lo specchio del precedente: lo spigolo deve andare a sinistra."),
  b("medio-3", "Secondo strato", "Al suo posto ma girato", "secondoStrato",
    ["(U R U' R' U' F' U F) U2 (U R U' R' U' F' U F)"],
    "Con l'algoritmo «verso destra» lo tiri fuori, poi U2 e lo rimetti dentro dal verso giusto."),

  b("croce-gialla-1", "Croce gialla", "Linea", "eoll", ["F R U R' U' F'"],
    "Tieni la linea gialla orizzontale, da sinistra a destra."),
  b("croce-gialla-2", "Croce gialla", "L", "eoll", ["F R U R' U' R U R' U' F'"],
    "Tieni la L dietro e a sinistra. È l'algoritmo della linea con R U R' U' fatto due volte."),
  b("croce-gialla-3", "Croce gialla", "Punto", "eoll", ["F R U R' U' F' U2 F R U R' U' R U R' U' F'"],
    "Prima l'algoritmo della linea: compare una L, la porti dietro a sinistra con U2 e fai quello della L."),

  b("spigoli-gialli-1", "Spigoli gialli", "Due vicini da scambiare", "spigoliGialli", ["R U R' U R U2 R' U"],
    "Gira la faccia sopra finché due spigoli vicini sono giusti e tienili dietro e a destra."),
  b("spigoli-gialli-2", "Spigoli gialli", "Due opposti da scambiare", "spigoliGialli",
    ["R U R' U R U2 R' U' R U R' U R U2 R'"],
    "Giusti quelli a destra e a sinistra: fai l'algoritmo, poi U' e di nuovo l'algoritmo."),

  b("angoli-gialli-1", "Posizione angoli gialli", "Un angolo già al suo posto", "pll", ["U R U' L' U R' U' L"],
    "Conta solo che i colori dell'angolo siano quelli dei centri vicini, non come è girato. Tieni l'angolo giusto davanti a destra; se gli altri tre non sono ancora a posto, rifallo."),
  b("angoli-gialli-2", "Posizione angoli gialli", "Nessun angolo al suo posto", "pll",
    ["U R U' L' U R' U' L y U R U' L' U R' U' L y'"],
    "Fai l'algoritmo una volta da un lato qualunque: un angolo andrà a posto, e da lì è il caso precedente."),

  b("orienta-1", "Orientamento angoli", "Due angoli vicini", "completo", ["(R' D' R D)2 U (R' D' R D)4 U'"],
    "Tieni l'angolo da girare davanti a destra e ripeti R' D' R D finché il giallo è sopra; poi U per il prossimo. A metà il cubo sotto sembra rotto: si rimette a posto da solo."),
  b("orienta-2", "Orientamento angoli", "Tre angoli", "completo",
    ["(R' D' R D)2 U (R' D' R D)2 U (R' D' R D)2 U2"],
    "Stessa regola per ogni angolo: R' D' R D finché il giallo è sopra, poi solo U. Non girare mai il cubo intero."),
  b("orienta-3", "Orientamento angoli", "Due angoli opposti", "completo", ["(R' D' R D)2 U2 (R' D' R D)4 U2"],
    "Fra un angolo e l'altro serve U2, perché sono in diagonale."),
];
