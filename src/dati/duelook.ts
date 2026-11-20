import type { Caso } from "./tipi.ts";

/**
 * I soli casi propri del 2 look: la croce gialla della OLL in due passi (EOLL). Gli angoli della
 * OLL (21-27) e tutta la PLL in due passi sono casi della OLL/PLL completa, richiamati in metodi.ts.
 */
const e = (id: string, nome: string, algoritmi: string[], nota: string): Caso => ({
  id: `eoll-${id}`, insieme: "eoll", nome, gruppo: "Croce gialla", algoritmi, nota, colorazione: "eoll",
});

export const EOLL: Caso[] = [
  e("linea", "Linea", ["F R U R' U' F'"], "Linea gialla orizzontale."),
  e("l", "L", ["f R U R' U' f'"], "Come la linea, ma con f (due strati davanti insieme)."),
  e("punto", "Punto", ["F R U R' U' F' f R U R' U' f'"], "Prima la linea, poi la L: i due algoritmi uno dopo l'altro."),
];
