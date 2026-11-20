import { EOLL } from "./duelook.ts";
import { F2L } from "./f2l.ts";
import { OLL } from "./oll.ts";
import { PLL } from "./pll.ts";
import { PRINCIPIANTE } from "./principiante.ts";
import type { Caso } from "./tipi.ts";

/** Ogni caso dell'app, una volta sola. Gli step dei metodi lo richiamano per id. */
export const TUTTI_I_CASI: Caso[] = [...PRINCIPIANTE, ...EOLL, ...F2L, ...OLL, ...PLL];

export const CASI = new Map(TUTTI_I_CASI.map((c) => [c.id, c]));

/** Gli id che iniziano con un prefisso, nell'ordine in cui sono scritti nei file dei dati. */
export function idConPrefisso(prefisso: string): string[] {
  return TUTTI_I_CASI.filter((c) => c.id.startsWith(prefisso)).map((c) => c.id);
}

export { F2L, OLL, PLL };
