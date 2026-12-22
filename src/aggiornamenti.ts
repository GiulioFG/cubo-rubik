/**
 * Aggiornamenti dell'app installata (service worker).
 *
 * L'app tiene in memoria tutti i suoi file per funzionare offline: si apre subito con quelli e
 * intanto controlla se in rete c'è una versione nuova. Se c'è, la scarica in sottofondo; quando
 * è pronta resta in attesa finché non le si dice di subentrare, e poi la pagina si ricarica.
 *
 * - Il controllo si fa al caricamento, ogni volta che l'app torna visibile (su iPhone un'app
 *   tornata in primo piano non si ricarica) e ogni ora mentre resta aperta.
 * - Mentre scarica compare un avviso, così si sa che la versione vecchia è di passaggio.
 * - A versione pronta si passa subito alla nuova, tranne nel cubo smart e nel cronometro, dove si
 *   potrebbe essere a metà di una risoluzione: lì l'avviso diventa un pulsante, e si passa alla
 *   nuova al tocco o appena si cambia sezione.
 *
 * Perché «in attesa» e non subito: la versione nuova, quando subentra, cancella dalla memoria i
 * file della vecchia (e GitHub Pages li ha già tolti dalla rete). Una pagina vecchia rimasta
 * aperta non potrebbe più caricare i pezzi che scarica al momento (Bluetooth, scramble...).
 * Finché la nuova aspetta, la vecchia continua a servirli; e il passaggio è seguito subito dal
 * ricaricamento.
 */
import { registerSW } from "virtual:pwa-register";
import { t } from "./i18n.ts";

const OGNI_ORA = 60 * 60 * 1000;
/** Fra un controllo e l'altro (uscire e rientrare di continuo non deve tempestare il server). */
const PAUSA_MINIMA = 30 * 1000;

/** Regione «parlata» sempre presente: VoiceOver legge gli avvisi che ci compaiono dentro. */
let zona: HTMLElement | null = null;

function mostraAvviso(testo: string, alTocco?: () => void): void {
  if (!zona) {
    zona = document.createElement("div");
    zona.setAttribute("aria-live", "polite");
    document.body.append(zona);
  }
  const avviso = alTocco
    ? Object.assign(document.createElement("button"), { type: "button", onclick: alTocco })
    : document.createElement("div");
  avviso.className = "avviso-aggiornamento";
  avviso.textContent = testo;
  zona.replaceChildren(avviso);
}

const togliAvviso = () => zona?.replaceChildren();

/** Pagine dove un ricaricamento improvviso farebbe perdere qualcosa (una risoluzione in corso). */
const paginaOccupata = () => /^#\/(smart|cronometro)\/?$/.test(location.hash);

export function avviaAggiornamenti(): void {
  let ricaricata = false;
  const ricarica = () => {
    if (ricaricata) return;
    ricaricata = true;
    location.reload();
  };
  // La versione nuova ha preso il posto della vecchia: si ricarica la pagina, subito, anche se il
  // passaggio l'ha chiesto un'altra scheda (i file della versione vecchia ormai non ci sono più).
  navigator.serviceWorker?.addEventListener("controllerchange", ricarica);

  registerSW({
    immediate: true,
    // il plugin, dopo il passaggio, ricarica da sé: una volta sola, insieme a controllerchange
    onNeedReload: ricarica,
    onRegisteredSW(swUrl, r) {
      if (!r) return;

      /** Dice alla versione in attesa di subentrare. */
      const attiva = () => {
        r.waiting?.postMessage({ type: "SKIP_WAITING" });
      };
      let attesaCambioSezione = false;
      /** Una versione nuova è pronta (in attesa): subito, o al tocco / al cambio di sezione. */
      const pronta = () => {
        if (!r.waiting || !navigator.serviceWorker.controller) return; // prima installazione
        if (!paginaOccupata()) {
          attiva();
          return;
        }
        mostraAvviso(t("aggiornamentoPronto"), attiva);
        if (!attesaCambioSezione) {
          attesaCambioSezione = true;
          addEventListener("hashchange", attiva, { once: true });
        }
      };
      const seguiti = new WeakSet<ServiceWorker>();
      /** Segue il download di una versione nuova: avviso finché non è pronta (o fallisce). */
      const segui = (nuovo: ServiceWorker | null) => {
        if (!nuovo || seguiti.has(nuovo) || !navigator.serviceWorker.controller) return;
        seguiti.add(nuovo);
        mostraAvviso(t("aggiornamentoInCorso"));
        nuovo.addEventListener("statechange", () => {
          if (nuovo.state === "installed") pronta();
          // fallito: si riproverà più avanti; se una versione era già pronta, torna il suo pulsante
          else if (nuovo.state === "redundant") r.waiting ? pronta() : togliAvviso();
        });
      };
      r.addEventListener("updatefound", () => segui(r.installing));
      segui(r.installing); // già partito col caricamento della pagina
      pronta(); // una versione rimasta in attesa da prima

      const controlla = async () => {
        if (document.visibilityState !== "visible" || !navigator.onLine || r.installing) return;
        if (Date.now() - ultimoControllo < PAUSA_MINIMA) return;
        ultimoControllo = Date.now();
        try {
          // prima si chiede sw.js alla rete, senza cache: se il sito non risponde si lascia stare
          const risposta = await fetch(swUrl, { cache: "no-store" });
          if (risposta.ok) await r.update();
        } catch {
          // offline o rete ballerina: si riprova al prossimo ritorno in primo piano
        }
      };
      let ultimoControllo = Date.now(); // il caricamento della pagina ha appena controllato
      document.addEventListener("visibilitychange", () => void controlla());
      setInterval(() => void controlla(), OGNI_ORA);
    },
  });
}
