/**
 * Le parole dell'interfaccia in italiano e in inglese. `en` ha il tipo di `it`: una voce che
 * manca in una delle due lingue, o che chiede argomenti diversi, non compila.
 * I CONTENUTI (nomi dei casi, note, passi dei metodi) stanno in dati/testi.ts.
 */
import { stato } from "./stato.ts";

export type Lingua = "it" | "en";

/**
 * Le bandiere sono SVG e non emoji: le emoji-bandiera non esistono su Windows (si vedono «IT» e
 * «GB») e cambiano disegno da un sistema all'altro. Stringhe fisse del codice, mai dati utente.
 */
export const LINGUE: { id: Lingua; bandiera: string; nome: string }[] = [
  {
    id: "it",
    nome: "Italiano",
    bandiera: '<svg viewBox="0 0 3 2" aria-hidden="true"><rect width="1" height="2" fill="#009246"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#ce2b37"/></svg>',
  },
  {
    id: "en",
    nome: "English",
    bandiera: '<svg viewBox="0 0 60 30" aria-hidden="true"><clipPath id="bandiera-uk"><path d="M30,15h30v15zv15h-30zh-30v-15zv-15h30z"/></clipPath><path d="M0,0v30h60v-30z" fill="#012169"/><path d="M0,0L60,30M60,0L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0L60,30M60,0L0,30" clip-path="url(#bandiera-uk)" stroke="#c8102e" stroke-width="4"/><path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/><path d="M30,0v30M0,15h60" stroke="#c8102e" stroke-width="6"/></svg>',
  },
];

export function lingua(): Lingua {
  return stato.lingua;
}

const n = (k: number, uno: string, tanti: string) => `${k} ${k === 1 ? uno : tanti}`;

const it = {
  titoloDocumento: "Cubo · algoritmi",
  tabMetodi: "Metodi",
  tabRipasso: "Ripasso",
  tabNotazione: "Notazione",
  tabAria: "Sezioni",

  app: "Cubo",
  sottotitoloApp: "Gli algoritmi per risolvere il cubo, passo per passo.",
  linguaAria: "Lingua",
  installaTitolo: "Mettila sulla schermata Home. ",
  installaTesto: "Tocca Condividi in Safari e poi «Aggiungi alla schermata Home»: si apre a schermo intero e funziona anche senza rete.",
  avanzamento: "Il tuo avanzamento",
  backupInfo: "Resta su questo telefono. Esportalo ogni tanto per non perderlo.",
  backupNonValido: "Questo file non è un backup di Cubo.",
  esporta: "Esporta",
  importa: "Importa",
  titoloCondivisione: "Avanzamento Cubo",

  casi: (k: number) => n(k, "caso", "casi"),
  mosse: (k: number) => n(k, "mossa", "mosse"),
  progressoAria: (imp: number, stu: number, tot: number) => `${imp} imparati e ${stu} in studio su ${tot}`,

  daImparare: "Da imparare",
  stoImparando: "Sto imparando",
  imparato: "Imparato",
  livelloAria: "A che punto sei",
  principale: "Principale",
  variante: (i: number) => `Variante ${i}`,
  mia: (i: number) => `Mia ${i}`,
  aggiungiTua: "＋ La tua",
  aggiungiTuaAria: "Aggiungi una tua variante",
  preferitoAria: "preferito",
  ilMioPreferito: "★ Il mio preferito",
  usaQuesto: "☆ Usa questo",
  elimina: "Elimina",
  confermaElimina: (nome: string) => `Eliminare «${nome}»?`,
  laTuaVariante: "La tua variante",
  precedente: "‹ Precedente",
  successivo: "Successivo ›",
  vicinoAria: "Casi vicini",

  trascina: "Trascina per girare il cubo",
  avvia: "Avvia",
  pausa: "Pausa",
  velocita: "Velocità",
  ripeti: "Ripeti all'infinito",
  inizio: "Dall'inizio",
  indietroUna: "Una mossa indietro",
  avantiUna: "Una mossa avanti",
  algoritmoAria: "Algoritmo",
  vaiAllaMossa: (m: string) => `Vai alla mossa ${m}`,

  campoPlaceholder: "Scrivi o tocca le mosse",
  campoAria: "Sequenza di mosse",
  prova: "Prova",
  provaAria: "Prova sul cubo",
  salva: "Salva",
  annulla: "Annulla",
  preparoControllo: "Preparo il controllo…",
  esitoVuoto: "Si salva solo una sequenza che risolve questo caso: la controllo mentre scrivi.",
  esitoOk: "✓ Risolve il caso",
  esitoAggiunta: (parti: string[]) => `funziona con ${parti.join(" e ")}: ${parti.length > 1 ? "le ho aggiunte" : "l'ho aggiunta"} io`,
  aufPrima: (u: string) => `${u} prima`,
  aufDopo: (u: string) => `${u} alla fine`,
  nonRiconosco: (m: string) => `Non riconosco «${m}»`,
  nonLeggo: "Non riesco a leggere la sequenza",
  nonMossa: (m: string) => `«${m}» non è una mossa del cubo 3×3`,
  mossaSconosciuta: "Contiene una mossa che il cubo non conosce",
  doppione: "È già fra le varianti di questo caso",
  nonRisolve: (cosa: string[]) => `Non risolve il caso: dopo queste mosse ${cosa.join(" e ")}`,
  manca_f2l: "i primi due strati non sono a posto",
  manca_gialloSopra: "il giallo non è tutto sopra",
  manca_croceGialla: "la croce gialla non è fatta",
  manca_spigoli: "gli spigoli gialli non sono al loro posto",
  manca_angoli: "gli angoli gialli non sono al loro posto",
  manca_risolto: "il cubo non è risolto",
  manca_croce: "la croce bianca non è fatta",
  manca_primoStrato: "la faccia bianca non è completa",
  tastierinaAria: "Mosse",
  alContrario: "Al contrario (apostrofo)",
  mezzoGiro: "Mezzo giro (2)",
  cancellaUltima: "Cancella l'ultima mossa",
  svuota: "Svuota",
  svuotaAria: "Cancella tutto",

  ripasso: "Ripasso",
  ripassoSottotitolo: "Guarda il caso, ricorda l'algoritmo, poi controlla.",
  ripassoFiltriAria: "Cosa ripassare",
  ambitoTutti: "Tutti",
  ambitoStrati: "Strati",
  piuImparati: "+ imparati",
  nienteDaRipassare: "Niente da ripassare qui",
  nienteImparati: "Non hai casi in studio o imparati in questa sezione.",
  nienteStudio: "Apri un caso e segnalo come «Sto imparando»: comparirà qui.",
  mostraAlgoritmo: "Mostra l'algoritmo",
  cheCaso: "Che caso è? Prova a eseguirlo a mente.",
  nonLoSapevo: "Non lo sapevo",
  loSapevo: "Lo sapevo",
  inGiro: (k: number) => `${n(k, "caso", "casi")} in giro`,
  oggi: (giusti: number, fatti: number) => `Oggi: ${giusti}/${fatti} giusti`,

  notazione: "Notazione",
  notazioneIntro: "Ogni lettera è una faccia, vista con il giallo sopra e il verde davanti. Da sola vuol dire un quarto di giro in senso orario, come se guardassi quella faccia di fronte.",
  notazioneParentesi: "Le parentesi con un numero, come (R U R' U')3, vogliono dire: ripeti quel pezzo tre volte.",
  sezFacce: "Le sei facce",
  sezContrario: "Al contrario: l'apostrofo",
  sezMezzo: "Mezzo giro: il 2",
  sezStrati: "Strati di mezzo",
  sezDue: "Due strati: minuscole",
  sezTutto: "Tutto il cubo",
};

type Testi = typeof it;

const en: Testi = {
  titoloDocumento: "Cube · algorithms",
  tabMetodi: "Methods",
  tabRipasso: "Review",
  tabNotazione: "Notation",
  tabAria: "Sections",

  app: "Cube",
  sottotitoloApp: "The algorithms to solve the cube, step by step.",
  linguaAria: "Language",
  installaTitolo: "Put it on your Home Screen. ",
  installaTesto: "In Safari tap Share, then “Add to Home Screen”: it opens full screen and works offline too.",
  avanzamento: "Your progress",
  backupInfo: "It stays on this phone. Export it now and then so you don't lose it.",
  backupNonValido: "This file isn't a Cube backup.",
  esporta: "Export",
  importa: "Import",
  titoloCondivisione: "Cube progress",

  casi: (k) => n(k, "case", "cases"),
  mosse: (k) => n(k, "move", "moves"),
  progressoAria: (imp, stu, tot) => `${imp} learned and ${stu} in progress out of ${tot}`,

  daImparare: "To learn",
  stoImparando: "Learning",
  imparato: "Learned",
  livelloAria: "Where you are",
  principale: "Main",
  variante: (i) => `Variant ${i}`,
  mia: (i) => `Mine ${i}`,
  aggiungiTua: "＋ Yours",
  aggiungiTuaAria: "Add your own variant",
  preferitoAria: "favourite",
  ilMioPreferito: "★ My favourite",
  usaQuesto: "☆ Use this one",
  elimina: "Delete",
  confermaElimina: (nome) => `Delete “${nome}”?`,
  laTuaVariante: "Your variant",
  precedente: "‹ Previous",
  successivo: "Next ›",
  vicinoAria: "Nearby cases",

  trascina: "Drag to turn the cube",
  avvia: "Play",
  pausa: "Pause",
  velocita: "Speed",
  ripeti: "Loop",
  inizio: "Back to start",
  indietroUna: "One move back",
  avantiUna: "One move forward",
  algoritmoAria: "Algorithm",
  vaiAllaMossa: (m) => `Go to move ${m}`,

  campoPlaceholder: "Type or tap the moves",
  campoAria: "Move sequence",
  prova: "Try",
  provaAria: "Try it on the cube",
  salva: "Save",
  annulla: "Cancel",
  preparoControllo: "Getting the checker ready…",
  esitoVuoto: "Only a sequence that solves this case can be saved: I check it as you type.",
  esitoOk: "✓ Solves the case",
  esitoAggiunta: (parti) => `works with ${parti.join(" and ")}: I added ${parti.length > 1 ? "them" : "it"}`,
  aufPrima: (u) => `${u} first`,
  aufDopo: (u) => `${u} at the end`,
  nonRiconosco: (m) => `I don't recognise “${m}”`,
  nonLeggo: "I can't read the sequence",
  nonMossa: (m) => `“${m}” is not a 3×3 move`,
  mossaSconosciuta: "It contains a move the cube doesn't know",
  doppione: "It's already one of this case's variants",
  nonRisolve: (cosa) => `It doesn't solve the case: after these moves ${cosa.join(" and ")}`,
  manca_f2l: "the first two layers aren't solved",
  manca_gialloSopra: "the yellow isn't all on top",
  manca_croceGialla: "the yellow cross isn't done",
  manca_spigoli: "the yellow edges aren't in place",
  manca_angoli: "the yellow corners aren't in place",
  manca_risolto: "the cube isn't solved",
  manca_croce: "the white cross isn't done",
  manca_primoStrato: "the white face isn't complete",
  tastierinaAria: "Moves",
  alContrario: "Counterclockwise (prime)",
  mezzoGiro: "Half turn (2)",
  cancellaUltima: "Delete the last move",
  svuota: "Clear",
  svuotaAria: "Clear everything",

  ripasso: "Review",
  ripassoSottotitolo: "Look at the case, recall the algorithm, then check.",
  ripassoFiltriAria: "What to review",
  ambitoTutti: "All",
  ambitoStrati: "Layers",
  piuImparati: "+ learned",
  nienteDaRipassare: "Nothing to review here",
  nienteImparati: "You have no cases in progress or learned in this section.",
  nienteStudio: "Open a case and mark it as “Learning”: it will show up here.",
  mostraAlgoritmo: "Show the algorithm",
  cheCaso: "Which case is it? Try to run it in your head.",
  nonLoSapevo: "I didn't know",
  loSapevo: "I knew it",
  inGiro: (k) => `${n(k, "case", "cases")} in rotation`,
  oggi: (giusti, fatti) => `Today: ${giusti}/${fatti} right`,

  notazione: "Notation",
  notazioneIntro: "Each letter is a face, seen with yellow on top and green in front. On its own it means a quarter turn clockwise, as if you were looking straight at that face.",
  notazioneParentesi: "Brackets with a number, like (R U R' U')3, mean: repeat that part three times.",
  sezFacce: "The six faces",
  sezContrario: "Counterclockwise: the prime",
  sezMezzo: "Half turn: the 2",
  sezStrati: "Middle slices",
  sezDue: "Two layers: lowercase",
  sezTutto: "The whole cube",
};

export const DIZIONARI: Record<Lingua, Testi> = { it, en };

type Argomenti<V> = V extends (...a: infer A) => string ? A : [];

/** Il testo nella lingua scelta. t("mosse", 7) → «7 mosse» / «7 moves». */
export function t<K extends keyof Testi>(chiave: K, ...argomenti: Argomenti<Testi[K]>): string {
  const v = DIZIONARI[lingua()][chiave];
  return typeof v === "function" ? (v as (...a: unknown[]) => string)(...argomenti) : (v as string);
}
