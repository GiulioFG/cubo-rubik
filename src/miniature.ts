import type { Caso } from "./dati/tipi.ts";

/**
 * Le miniature degli elenchi sono immagini già pronte (public/miniature/), generate da cubing.js
 * con strumenti/miniature.ts: un elenco di 57 OLL con 57 cubi vivi sarebbe lento e su iPhone
 * finirebbe i contesti WebGL. Vista dall'alto per l'ultimo strato, 3D per il resto.
 */
export function vistaMiniatura(c: Caso): "2D" | "3D" {
  if (c.insieme === "oll" || c.insieme === "pll" || c.insieme === "eoll") return "2D";
  if (["eoll", "spigoliGialli", "pll", "cpll"].includes(c.colorazione)) return "2D";
  if (c.id.startsWith("base-orienta-")) return "2D";
  return "3D";
}

export function srcMiniatura(c: Caso): string {
  return `miniature/${c.id}.png`;
}
