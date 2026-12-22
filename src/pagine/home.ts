import { barraProgresso, h, icona } from "../componenti/ui.ts";
import { METODI } from "../dati/metodi.ts";
import { nomeMetodo, sottotitoloMetodo } from "../dati/testi.ts";
import { LINGUE, lingua, t, type Lingua } from "../i18n.ts";
import { stato } from "../stato.ts";

/** Tutti i casi di un metodo, senza doppioni (la croce compare in più step). */
export function casiDelMetodo(id: string): string[] {
  const m = METODI.find((x) => x.id === id);
  return m ? [...new Set(m.steps.flatMap((s) => s.casi))] : [];
}

/** Aperta da Safari su iPhone/iPad e non ancora installata: è il caso in cui conviene dirlo. */
function serveInvitoInstallazione(): boolean {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const installata = (navigator as Navigator & { standalone?: boolean }).standalone === true || matchMedia("(display-mode: standalone)").matches;
  return ios && !installata;
}

/**
 * Le bandierine in alto a destra. Cambiare lingua ridisegna la pagina corrente: lo fa main.ts,
 * che ascolta l'evento «lingua» (così anche la barra in basso cambia insieme).
 */
function sceltaLingua(): HTMLElement {
  return h("div", { class: "lingue", role: "radiogroup", "aria-label": t("linguaAria") },
    ...LINGUE.map((l) => h("button", {
      class: l.id === lingua() ? "on" : undefined,
      role: "radio",
      "aria-checked": String(l.id === lingua()),
      "aria-label": l.nome,
      lang: l.id,
      onclick: () => cambiaLingua(l.id),
    }, svg(l.bandiera))),
  );
}

/** Da stringa SVG fissa (LINGUE) a elemento. */
function svg(markup: string): Element {
  const t = document.createElement("template");
  t.innerHTML = markup;
  return t.content.firstElementChild!;
}

function cambiaLingua(l: Lingua): void {
  if (l === lingua()) return;
  stato.lingua = l;
  dispatchEvent(new Event("lingua"));
}

export function paginaHome(vista: HTMLElement): void {
  vista.append(
    h("div", { class: "pagina-alta testata-home" },
      h("div", {},
        h("h1", { class: "titolo-grande" }, t("app")),
        h("p", { class: "sottotitolo" }, t("sottotitoloApp")),
      ),
      sceltaLingua(),
    ),
  );

  const elenco = h("div", { class: "elenco" });
  for (const m of METODI) {
    const c = stato.conta(casiDelMetodo(m.id));
    elenco.append(
      h("a", { class: "scheda voce-metodo", href: `#/m/${m.id}` },
        h("div", {}, h("h2", {}, nomeMetodo(m)), h("p", {}, sottotitoloMetodo(m))),
        h("span", { class: "conteggio" }, `${c.imparati}/${c.totale}`, " ", icona("chevron")),
        barraProgresso(c.imparati, c.studio, c.totale),
      ),
    );
  }
  vista.append(elenco);

  if (serveInvitoInstallazione()) {
    vista.append(h("div", { class: "scheda avviso-installa" }, h("b", {}, t("installaTitolo")), t("installaTesto")));
  }

  vista.append(h("h2", { class: "etichetta-sezione" }, t("avanzamento")), sezioneBackup());

  // quale versione si sta guardando (dopo un aggiornamento si vede subito se è arrivata)
  const quando = new Date(__COSTRUITA__).toLocaleString(document.documentElement.lang, { dateStyle: "short", timeStyle: "short" });
  vista.append(h("p", { class: "versione-app" }, t("versione", quando)));
}

/** Esporta/importa: l'avanzamento vive solo su questo telefono, il file è la copia di sicurezza. */
function sezioneBackup(): HTMLElement {
  const messaggio = h("p", { class: "piccolo", role: "status" }, t("backupInfo"));
  const scelta = h("input", { type: "file", accept: ".json,application/json", hidden: true });
  scelta.addEventListener("change", async () => {
    const f = scelta.files?.[0];
    if (!f) return;
    const ok = stato.importa(await f.text());
    if (ok) {
      // Il backup porta con sé anche la lingua: si ridisegna tutto, barra compresa.
      dispatchEvent(new Event("lingua"));
      return;
    }
    messaggio.textContent = t("backupNonValido");
  });

  async function esporta() {
    const nome = `cubo-avanzamento-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([stato.esporta()], nome, { type: "application/json" });
    // Su iPhone la condivisione apre «Salva su File»: è il modo più affidabile di tenerne una copia.
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: t("titoloCondivisione") });
        return;
      } catch (e) {
        if ((e as DOMException).name === "AbortError") return;
      }
    }
    const url = URL.createObjectURL(file);
    h("a", { href: url, download: nome }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  return h("div", {},
    h("div", { class: "azioni-dati" },
      h("button", { class: "pulsante secondario", onclick: esporta }, t("esporta")),
      h("button", { class: "pulsante secondario", onclick: () => scelta.click() }, t("importa")),
    ),
    scelta,
    messaggio,
  );
}
