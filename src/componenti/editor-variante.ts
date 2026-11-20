/**
 * L'editor per aggiungere una tua variante a un caso: campo di testo + tastierina di mosse
 * (comoda col pollice, e non apre la tastiera dell'iPhone) + verifica mentre scrivi.
 * Si salva solo una sequenza che risolve davvero il caso (cubo/verifica.ts).
 */
import type { KPuzzle } from "cubing/kpuzzle";
import { puzzle } from "../cubo/modello.ts";
import { pulisciTesto, verificaVariante, type Esito } from "../cubo/verifica.ts";
import type { Caso } from "../dati/tipi.ts";
import { t } from "../i18n.ts";
import { h } from "./ui.ts";

const FILE_TASTI = [
  ["R", "L", "U", "D", "F", "B"],
  ["r", "l", "u", "d", "f", "b"],
  ["M", "E", "S", "x", "y", "z"],
];

/** L'esito della verifica detto a parole, nella lingua scelta. */
export function descriviEsito(e: Esito): string {
  switch (e.stato) {
    case "vuoto": return t("esitoVuoto");
    case "errore":
      if (e.tipo === "notazione") return `✗ ${e.mossa ? t("nonRiconosco", e.mossa) : t("nonLeggo")}`;
      return `✗ ${e.mossa ? t("nonMossa", e.mossa) : t("mossaSconosciuta")}`;
    case "no":
      if (e.tipo === "doppione") return `✗ ${t("doppione")}`;
      return `✗ ${t("nonRisolve", e.mancano.map((m) => t(`manca_${m}`)))}`;
    case "ok": {
      const parti = [e.prima && t("aufPrima", e.prima), e.dopo && t("aufDopo", e.dopo)].filter(Boolean) as string[];
      return parti.length ? `${t("esitoOk")} (${t("esitoAggiunta", parti)})` : t("esitoOk");
    }
  }
}

export interface OpzioniEditor {
  caso: Caso;
  /** Tutte le varianti già presenti (dati + tue), per non salvare un doppione. */
  esistenti(): string[];
  /** Esegue la sequenza sul cubo, partendo dal caso mostrato. */
  prova(alg: string): void;
  salva(alg: string): void;
  annulla(): void;
}

export function creaEditorVariante(o: OpzioniEditor): HTMLElement {
  let kp: KPuzzle | null = null;
  let esito: Esito = { stato: "vuoto" };

  const campo = h("input", {
    class: "campo-alg", type: "text", placeholder: t("campoPlaceholder"),
    autocapitalize: "off", autocomplete: "off", spellcheck: "false", enterkeyhint: "done",
    "aria-label": t("campoAria"),
  });
  // L'iPhone mette «autocorrect» solo come attributo non standard: senza, «r» diventa «R».
  campo.setAttribute("autocorrect", "off");
  const messaggio = h("p", { class: "esito", role: "status", "aria-live": "polite" });
  const tastoProva = h("button", { class: "pulsante secondario", "aria-label": t("provaAria"), onclick: () => o.prova(daProvare()) }, t("prova"));
  const tastoSalva = h("button", { class: "pulsante", onclick: () => { if (esito.stato === "ok") o.salva(esito.alg); } }, t("salva"));

  /** La versione da far vedere: quella con le U aggiunte se c'è, sennò quella scritta. */
  function daProvare(): string {
    return esito.stato === "ok" || esito.stato === "no" ? esito.alg : pulisciTesto(campo.value);
  }

  function verifica() {
    if (!kp) return;
    esito = verificaVariante(kp, o.caso, campo.value, o.esistenti());
    messaggio.className = `esito ${esito.stato}`;
    messaggio.textContent = descriviEsito(esito);
    tastoSalva.disabled = esito.stato !== "ok";
    tastoProva.disabled = esito.stato === "vuoto" || esito.stato === "errore";
  }

  /** Modifica la sequenza a mosse intere: la tastierina lavora sull'ultima mossa scritta. */
  function cambia(f: (mosse: string[]) => void) {
    const mosse = pulisciTesto(campo.value).split(" ").filter(Boolean);
    f(mosse);
    campo.value = mosse.join(" ");
    verifica();
  }
  const ultima = (f: (m: string) => string) => (mosse: string[]) => {
    if (mosse.length) mosse[mosse.length - 1] = f(mosse[mosse.length - 1]!);
  };

  const tastiera = h("div", { class: "tastierina", role: "group", "aria-label": t("tastierinaAria") },
    ...FILE_TASTI.flat().map((m) => h("button", { type: "button", onclick: () => cambia((x) => x.push(m)) }, m)),
    h("button", { type: "button", class: "mod", "aria-label": t("alContrario"), onclick: () => cambia(ultima((m) => (m.endsWith("'") ? m.slice(0, -1) : `${m}'`))) }, "'"),
    h("button", { type: "button", class: "mod", "aria-label": t("mezzoGiro"), onclick: () => cambia(ultima((m) => (m.includes("2") ? m.replace("2", "") : m.replace(/'?$/, (a) => `2${a}`)))) }, "2"),
    h("button", { type: "button", class: "mod largo", "aria-label": t("cancellaUltima"), onclick: () => cambia((x) => void x.pop()) }, "⌫"),
    h("button", { type: "button", class: "mod largo", "aria-label": t("svuotaAria"), onclick: () => cambia((x) => void x.splice(0)) }, t("svuota")),
  );

  campo.addEventListener("input", verifica);
  campo.addEventListener("keydown", (e) => { if (e.key === "Enter") campo.blur(); });

  const el = h("div", { class: "editor-variante" },
    campo,
    messaggio,
    tastiera,
    h("div", { class: "azioni-editor" },
      h("button", { class: "annulla", onclick: () => o.annulla() }, t("annulla")),
      tastoProva,
      tastoSalva,
    ),
  );
  tastoSalva.disabled = tastoProva.disabled = true;
  messaggio.textContent = t("preparoControllo");
  void puzzle().then((k) => { kp = k; verifica(); });
  return el;
}
