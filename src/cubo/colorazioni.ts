/**
 * Quali adesivi colorare in ogni step. Le maschere di cubing.js sono per PEZZO (identità), non per
 * posizione: con il giallo sopra (z2) i pezzi dell'ultimo strato sono quelli che cubing.js chiama D.
 * Per questo le colorazioni pronte di cubing.js ("OLL", "PLL"…) qui sbaglierebbero strato.
 *
 * Ordine dei pezzi (identità cubing.js, bianco = U):
 *   SPIGOLI: UF UR UB UL | DF DR DB DL | FR FL BR BL   → bianchi 0-3, gialli 4-7, centrali 8-11
 *   ANGOLI:  UFR URB UBL ULF | DRF DFL DLB DBR         → bianchi 0-3, gialli 4-7
 *   CENTRI:  U L F R B D
 * Lettere: "-" normale, D spento, I ignorato (grigio), O solo il colore sopra.
 * Con z2 la coppia dello slot davanti-destra è lo spigolo FL (9) e l'angolo ULF (3).
 */
export const COLORAZIONI = {
  completo: "EDGES:------------,CORNERS:--------,CENTERS:------",
  oll: "EDGES:DDDDOOOODDDD,CORNERS:DDDDOOOO,CENTERS:DDDDD-",
  pll: "EDGES:DDDD----DDDD,CORNERS:DDDD----,CENTERS:DDDDD-",
  eoll: "EDGES:DDDDOOOODDDD,CORNERS:DDDDIIII,CENTERS:DDDDD-",
  cpll: "EDGES:DDDDIIIIDDDD,CORNERS:DDDD----,CENTERS:DDDDD-",
  f2l: "EDGES:DDDDIIIID-DD,CORNERS:DDD-IIII,CENTERS:------",
  croce: "EDGES:----IIIIIIII,CORNERS:IIIIIIII,CENTERS:------",
  primoStrato: "EDGES:----IIIIIIII,CORNERS:----IIII,CENTERS:------",
  secondoStrato: "EDGES:----IIII----,CORNERS:----IIII,CENTERS:------",
  spigoliGialli: "EDGES:DDDD----DDDD,CORNERS:DDDDIIII,CENTERS:DDDDD-",
} as const;

export type Colorazione = keyof typeof COLORAZIONI;
