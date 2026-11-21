/**
 * Il cronometro, come nei timer da speedcubing:
 * - parte al RILASCIO (dito che si alza, barra spaziatrice lasciata): ti dà l'attimo per mettere
 *   le mani sul cubo; mentre tieni premuto il tempo diventa verde («pronto»);
 * - si ferma alla PRESSIONE, che è il momento più preciso;
 * - mentre corre il tempo copre tutto lo schermo, barra in basso compresa: qualunque tocco lo
 *   ferma e non si può finire per sbaglio su un'altra pagina.
 * I tempi si prendono da `event.timeStamp` (stessa base di performance.now()): il momento vero
 * del tocco, non quello in cui il codice riesce a girare.
 */
import { h } from "../componenti/ui.ts";
import { t } from "../i18n.ts";
import { stato } from "../stato.ts";
import { formatta, mediaDi5, migliore, validi, type Tempo } from "../tempi.ts";

type Fase = "fermo" | "pronto" | "corre";

/** Quante righe di storico si disegnano alla volta: anche con migliaia di tempi la pagina resta leggera. */
const BLOCCO = 100;

export function paginaCronometro(vista: HTMLElement): () => void {
  let fase: Fase = "fermo";
  let inizio = 0;
  let raf = 0;
  let quante = BLOCCO;
  let blocco: WakeLockSentinel | null = null;
  // Sul telefono si tocca, al PC si usa la barra: cambia solo il testo d'aiuto, funzionano entrambi.
  const tocco = matchMedia("(pointer: coarse)").matches;

  const ultimoSalvato = () => stato.tempi().at(-1) ?? null;

  // --- zona da toccare (a riposo) ---
  const tempoZona = h("div", { class: "crono-tempo" }, formatta(ultimoSalvato()?.t ?? 0));
  const aiutoZona = h("div", { class: "crono-aiuto" }, tocco ? t("cronoAiutoTocco") : t("cronoAiutoSpazio"));
  const zona = h("div", { class: "scheda crono-zona", role: "button", "aria-label": t("cronoZonaAria") }, tempoZona, aiutoZona);

  // --- schermo intero (mentre corre) ---
  const tempoSchermo = h("div", { class: "crono-tempo" }, "0.00");
  const schermo = h("div", { class: "crono-schermo", hidden: true, "aria-live": "off" },
    tempoSchermo,
    h("div", { class: "crono-aiuto" }, tocco ? t("cronoFermaTocco") : t("cronoFermaSpazio")),
  );

  const ultimo = h("div", { class: "crono-ultimo" });
  const statistiche = h("div", { class: "crono-statistiche" });
  const storico = h("div", { class: "crono-storico" });

  vista.append(
    h("div", { class: "pagina-alta" },
      h("h1", { class: "titolo-grande" }, t("cronometro")),
      h("p", { class: "sottotitolo" }, t("cronoSottotitolo")),
    ),
    zona,
    ultimo,
    statistiche,
    h("h2", { class: "etichetta-sezione" }, t("storico")),
    storico,
    schermo,
  );

  // --- le tre fasi ---
  function pronto() {
    fase = "pronto";
    zona.classList.add("pronto");
    aiutoZona.textContent = t("cronoPronto");
  }
  function annulla() {
    fase = "fermo";
    zona.classList.remove("pronto");
    aiutoZona.textContent = tocco ? t("cronoAiutoTocco") : t("cronoAiutoSpazio");
  }
  function avvia(quando: number) {
    annulla();
    fase = "corre";
    inizio = quando;
    tempoSchermo.textContent = "0.00";
    schermo.hidden = false;
    void tieniAcceso();
    const scorre = () => {
      tempoSchermo.textContent = formatta(performance.now() - inizio);
      raf = requestAnimationFrame(scorre);
    };
    raf = requestAnimationFrame(scorre);
  }
  function ferma(quando: number) {
    const ms = quando - inizio; // prima di tutto: il tempo è quello del tocco
    cancelAnimationFrame(raf);
    fase = "fermo";
    schermo.hidden = true;
    lasciaSpegnere();
    stato.aggiungiTempo(ms);
    tempoZona.textContent = formatta(ms);
    disegna();
  }

  /** Lo schermo non si spegne durante una risoluzione lunga (dove il sistema lo permette). */
  async function tieniAcceso() {
    try {
      blocco = (await navigator.wakeLock?.request("screen")) ?? null;
    } catch {
      blocco = null;
    }
  }
  function lasciaSpegnere() {
    void blocco?.release().catch(() => undefined);
    blocco = null;
  }

  // --- tocco / mouse ---
  zona.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || fase !== "fermo") return;
    e.preventDefault();
    zona.setPointerCapture?.(e.pointerId);
    pronto();
  });
  zona.addEventListener("pointerup", (e) => {
    if (fase === "pronto") avvia(e.timeStamp);
  });
  zona.addEventListener("pointercancel", () => { if (fase === "pronto") annulla(); });
  schermo.addEventListener("pointerdown", (e) => {
    if (fase !== "corre") return;
    e.preventDefault();
    ferma(e.timeStamp);
    // Il dito che ha fermato si alzerà su questa pagina: a cronometro fermo quel rilascio non fa
    // ripartire niente, perché si parte solo dalla fase «pronto».
  });

  // --- tastiera: barra spaziatrice (e qualunque tasto per fermare) ---
  const giu = (e: KeyboardEvent) => {
    if (fase === "corre" && !["Shift", "Control", "Alt", "Meta"].includes(e.key)) {
      e.preventDefault();
      ferma(e.timeStamp);
      return;
    }
    if (e.code !== "Space") {
      if (e.key === "Escape" && fase === "pronto") annulla();
      return;
    }
    // Senza questo la barra «premerebbe» il pulsante che ha il focus (es. Scarta) e scorrerebbe la pagina.
    e.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (!e.repeat && fase === "fermo") pronto();
  };
  const su = (e: KeyboardEvent) => {
    if (e.code !== "Space") return;
    e.preventDefault();
    if (fase === "pronto") avvia(e.timeStamp);
  };
  addEventListener("keydown", giu, true);
  addEventListener("keyup", su, true);

  // --- disegno: ultimo tempo, medie, storico ---
  function tastoScarta(x: Tempo): HTMLElement {
    return h("button", {
      class: `tasto-scarta${x.s ? " ripristina" : ""}`,
      onclick: () => { stato.scartaTempo(x.d, !x.s); disegna(); },
    }, x.s ? t("ripristina") : t("scarta"));
  }

  function disegna() {
    const tempi = stato.tempi();
    const u = tempi.at(-1);

    ultimo.replaceChildren(...(u ? [
      h("span", {}, `${t("ultimoTempo")}: `, h("b", { class: u.s ? "barrato" : undefined }, formatta(u.t))),
      tastoScarta(u),
    ] : []));
    ultimo.hidden = !u;

    const m5 = mediaDi5(tempi);
    const best = migliore(tempi);
    const quantiValidi = validi(tempi).length;
    statistiche.replaceChildren(
      h("div", { class: "scheda crono-media" },
        h("div", { class: "crono-etichetta" }, t("mediaDi5")),
        h("div", { class: "crono-valore" }, m5 ? formatta(m5.media) : "—"),
        m5
          ? h("div", { class: "crono-cinque" }, ...m5.ultimi.map((x) => {
            const fuori = x === m5.migliore || x === m5.peggiore;
            return h("span", { class: fuori ? "fuori" : undefined }, fuori ? `(${formatta(x.t)})` : formatta(x.t));
          }))
          : h("div", { class: "crono-manca" }, t("mediaDi5Manca", 5 - quantiValidi)),
        h("div", { class: "crono-nota" }, t("mediaDi5Nota")),
      ),
      h("div", { class: "crono-due" },
        h("div", { class: "scheda" }, h("div", { class: "crono-etichetta" }, t("migliore")), h("div", { class: "crono-valore piccolo" }, best ? formatta(best.t) : "—")),
        h("div", { class: "scheda" }, h("div", { class: "crono-etichetta" }, t("risoluzioni")), h("div", { class: "crono-valore piccolo" }, String(quantiValidi))),
      ),
    );

    disegnaStorico(tempi);
  }

  function etichettaGiorno(d: number): string {
    const giorno = new Date(d);
    const oggi = new Date();
    const ieri = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() - 1);
    if (giorno.toDateString() === oggi.toDateString()) return t("giornoOggi");
    if (giorno.toDateString() === ieri.toDateString()) return t("giornoIeri");
    return giorno.toLocaleDateString(t("locale"), {
      weekday: "long", day: "numeric", month: "long",
      year: giorno.getFullYear() === oggi.getFullYear() ? undefined : "numeric",
    });
  }

  function disegnaStorico(tempi: Tempo[]) {
    if (!tempi.length) {
      storico.replaceChildren(h("p", { class: "vuoto crono-vuoto" }, t("storicoVuoto")));
      return;
    }
    const recenti = [...tempi].reverse();
    const visibili = recenti.slice(0, quante);
    const parti: Node[] = [];
    let giorno = "";
    let lista: HTMLElement | null = null;
    for (const x of visibili) {
      const g = etichettaGiorno(x.d);
      if (g !== giorno) {
        giorno = g;
        lista = h("div", { class: "scheda crono-giorno" });
        parti.push(h("h3", { class: "crono-data" }, g), lista);
      }
      lista!.append(h("div", { class: `crono-riga${x.s ? " scartato" : ""}` },
        h("span", { class: "crono-t", "aria-label": x.s ? t("scartatoAria", formatta(x.t)) : undefined }, formatta(x.t)),
        h("span", { class: "crono-ora" }, new Date(x.d).toLocaleTimeString(t("locale"), { hour: "2-digit", minute: "2-digit" })),
        tastoScarta(x),
      ));
    }
    if (recenti.length > quante) {
      parti.push(h("button", { class: "pulsante secondario largo crono-altri", onclick: () => { quante += BLOCCO; disegnaStorico(stato.tempi()); } },
        t("mostraAltri", Math.min(BLOCCO, recenti.length - quante))));
    }
    storico.replaceChildren(...parti);
  }

  disegna();

  return () => {
    cancelAnimationFrame(raf);
    lasciaSpegnere();
    removeEventListener("keydown", giu, true);
    removeEventListener("keyup", su, true);
  };
}
