import { barraProgresso, h, icona } from "../componenti/ui.ts";
import { METODI } from "../dati/metodi.ts";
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

export function paginaHome(vista: HTMLElement): void {
  vista.append(
    h("div", { class: "pagina-alta" },
      h("h1", { class: "titolo-grande" }, "Cubo"),
      h("p", { class: "sottotitolo" }, "Gli algoritmi per risolvere il cubo, passo per passo."),
    ),
  );

  const elenco = h("div", { class: "elenco" });
  for (const m of METODI) {
    const c = stato.conta(casiDelMetodo(m.id));
    elenco.append(
      h("a", { class: "scheda voce-metodo", href: `#/m/${m.id}` },
        h("div", {}, h("h2", {}, m.nome), h("p", {}, m.sottotitolo)),
        h("span", { class: "conteggio" }, `${c.imparati}/${c.totale}`, " ", icona("chevron")),
        barraProgresso(c.imparati, c.studio, c.totale),
      ),
    );
  }
  vista.append(elenco);

  if (serveInvitoInstallazione()) {
    vista.append(
      h("div", { class: "scheda avviso-installa" },
        h("b", {}, "Mettila sulla schermata Home. "),
        "Tocca Condividi in Safari e poi «Aggiungi alla schermata Home»: si apre a schermo intero e funziona anche senza rete.",
      ),
    );
  }

  vista.append(h("h2", { class: "etichetta-sezione" }, "Il tuo avanzamento"), sezioneBackup(vista));
}

/** Esporta/importa: l'avanzamento vive solo su questo telefono, il file è la copia di sicurezza. */
function sezioneBackup(vista: HTMLElement): HTMLElement {
  const messaggio = h("p", { class: "piccolo", role: "status" }, "Resta su questo telefono. Esportalo ogni tanto per non perderlo.");
  const scelta = h("input", { type: "file", accept: ".json,application/json", hidden: true });
  scelta.addEventListener("change", async () => {
    const f = scelta.files?.[0];
    if (!f) return;
    const ok = stato.importa(await f.text());
    messaggio.textContent = ok ? "Avanzamento ripristinato." : "Questo file non è un backup di Cubo.";
    if (ok) {
      vista.replaceChildren();
      paginaHome(vista);
    }
  });

  async function esporta() {
    const nome = `cubo-avanzamento-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([stato.esporta()], nome, { type: "application/json" });
    // Su iPhone la condivisione apre «Salva su File»: è il modo più affidabile di tenerne una copia.
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "Avanzamento Cubo" });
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
      h("button", { class: "pulsante secondario", onclick: esporta }, "Esporta"),
      h("button", { class: "pulsante secondario", onclick: () => scelta.click() }, "Importa"),
    ),
    scelta,
    messaggio,
  );
}
