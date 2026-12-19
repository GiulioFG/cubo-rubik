/**
 * Ingresso dell'app: router a hash (funziona da qualunque sottocartella, anche su GitHub Pages,
 * e non ha bisogno di un server che conosca le rotte), barra delle sezioni, service worker.
 *
 * Rotte:  #/  ·  #/m/<metodo>  ·  #/m/<metodo>/<step>  ·  #/m/<metodo>/<step>/<caso>
 *         #/cronometro  ·  #/ripasso  ·  #/notazione
 *         #/smart  ·  #/smart/r/<quando>  ·  #/smart/esempio
 */
import "./stile.css";
import { registerSW } from "virtual:pwa-register";
import { paginaCaso } from "./pagine/caso.ts";
import { paginaCronometro } from "./pagine/cronometro.ts";
import { paginaHome } from "./pagine/home.ts";
import { paginaMetodo } from "./pagine/metodo.ts";
import { paginaNotazione } from "./pagine/notazione.ts";
import { paginaRipasso } from "./pagine/ripasso.ts";
import { paginaRisoluzione } from "./pagine/risoluzione.ts";
import { paginaSmart } from "./pagine/smart.ts";
import { paginaStep } from "./pagine/step.ts";
import { lingua, t } from "./i18n.ts";
import { chiediSpazioPersistente } from "./stato.ts";

const vista = document.getElementById("vista")!;
let chiudiPagina: (() => void) | void;
let hashCorrente = "";
/** Dove eri arrivato a scorrere in ogni pagina: tornando indietro ritrovi il punto. */
const scorrimenti = new Map<string, number>();

function tabDi(parti: string[]): string {
  if (parti[0] === "ripasso") return "ripasso";
  if (parti[0] === "notazione") return "notazione";
  if (parti[0] === "cronometro") return "cronometro";
  if (parti[0] === "smart") return "smart";
  return "metodi";
}

function mostra(): void {
  if (hashCorrente) scorrimenti.set(hashCorrente, scrollY);
  chiudiPagina?.();
  chiudiPagina = undefined;
  vista.replaceChildren();

  const hash = location.hash || "#/";
  const parti = hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  if (parti[0] === "m" && parti[3]) chiudiPagina = paginaCaso(vista, parti[1]!, parti[2]!, parti[3]);
  else if (parti[0] === "m" && parti[2]) chiudiPagina = paginaStep(vista, parti[1]!, parti[2]);
  else if (parti[0] === "m" && parti[1]) chiudiPagina = paginaMetodo(vista, parti[1]);
  else if (parti[0] === "ripasso") chiudiPagina = paginaRipasso(vista);
  else if (parti[0] === "notazione") chiudiPagina = paginaNotazione(vista);
  else if (parti[0] === "cronometro") chiudiPagina = paginaCronometro(vista);
  else if (parti[0] === "smart" && parti[1] === "r" && parti[2]) chiudiPagina = paginaRisoluzione(vista, parti[2]);
  else if (parti[0] === "smart" && parti[1] === "esempio") chiudiPagina = paginaRisoluzione(vista, "esempio");
  else if (parti[0] === "smart") chiudiPagina = paginaSmart(vista);
  else paginaHome(vista);

  const tab = tabDi(parti);
  document.querySelectorAll<HTMLAnchorElement>(".tabbar a").forEach((a) => {
    const on = a.dataset.tab === tab;
    a.classList.toggle("on", on);
    if (on) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });

  hashCorrente = hash;
  scrollTo(0, scorrimenti.get(hash) ?? 0);
}

/**
 * Le parti fuori dalle pagine (barra in basso, titolo, lang) vivono in index.html: qui prendono
 * la lingua scelta. `lang` conta: dice a VoiceOver con che voce leggere.
 */
function applicaLingua(): void {
  document.documentElement.lang = lingua();
  document.title = t("titoloDocumento");
  document.querySelector(".tabbar")?.setAttribute("aria-label", t("tabAria"));
  const etichette: Record<string, string> = { metodi: t("tabMetodi"), cronometro: t("tabCronometro"), smart: t("tabSmart"), ripasso: t("tabRipasso"), notazione: t("tabNotazione") };
  document.querySelectorAll<HTMLAnchorElement>(".tabbar a").forEach((a) => {
    a.querySelector("span")!.textContent = etichette[a.dataset.tab!]!;
  });
}

addEventListener("hashchange", mostra);
// Le bandierine della home: si ridisegna la pagina corrente nella lingua nuova, restando dov'eri.
addEventListener("lingua", () => {
  applicaLingua();
  hashCorrente = "";
  const y = scrollY;
  mostra();
  scrollTo(0, y);
});
applicaLingua();
mostra();
chiediSpazioPersistente();

// Aggiornamento silenzioso: la nuova versione si prende alla prossima apertura, e offline
// l'app gira dalla cache. In sviluppo il plugin non registra niente.
registerSW({ immediate: true });
