import type { Colorazione } from "../cubo/colorazioni.ts";

/** A quale famiglia appartiene un caso: decide quali controlli fanno i test e che miniatura ha. */
export type Insieme = "principiante" | "f2l" | "oll" | "pll" | "eoll";

export interface Caso {
  /** Stabile: ci si appoggiano l'avanzamento salvato sul telefono e i nomi delle miniature. */
  id: string;
  insieme: Insieme;
  /** Numero standard (OLL 27, F2L 12…); assente dove la tradizione non ne ha uno. */
  numero?: number;
  nome: string;
  /** Gruppo di riconoscimento («Pesce», «Solo spigoli»…): serve a dividere l'elenco. */
  gruppo: string;
  /** Il primo è il principale; gli altri sono varianti che risolvono lo STESSO caso. */
  algoritmi: string[];
  /** Una riga che aiuta a riconoscerlo o a eseguirlo. */
  nota?: string;
  colorazione: Colorazione;
}

export interface Step {
  id: string;
  titolo: string;
  descrizione: string;
  casi: string[];
  /** Sovrascrive la colorazione dei casi in questo step (es. T perm usata per gli angoli nel 2 look). */
  colorazione?: Colorazione;
}

export interface Metodo {
  id: string;
  nome: string;
  sottotitolo: string;
  steps: Step[];
}
