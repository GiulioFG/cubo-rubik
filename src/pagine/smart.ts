/**
 * La sezione del cubo smart: collegamento (GAN via Bluetooth, o simulatore), il cubo 3D che si
 * muove in tempo reale, e il giro di una risoluzione:
 *   riposo → «Nuova risoluzione» → mescola (guida mossa per mossa) → pronto → corre → analisi.
 * Il tempo parte alla prima faccia girata e si ferma quando il cubo è risolto: niente tocchi.
 * Sotto: come vai (medie e casi da imparare) e le risoluzioni salvate.
 *
 * Il collegamento sta in smart/sessione.ts e sopravvive al cambio di pagina; la risoluzione in
 * corso no: uscendo dalla pagina si annulla.
 */
import type { KPattern } from "cubing/kpuzzle";
import { creaCuboLive, type CuboLive } from "../componenti/cubo-smart.ts";
import { h } from "../componenti/ui.ts";
import { t } from "../i18n.ts";
import { algoritmiDi, stato, type RisoluzioneSmart } from "../stato.ts";
import { formatta } from "../tempi.ts";
import { analizza, livelloCubo, type Analisi } from "../smart/analisi.ts";
import { analisiDi, analisiDiTutte, indirizzoCaso, nomeDelCaso, registrazioneDi } from "../smart/archivio.ts";
import { risoluzioneDemo } from "../smart/demo.ts";
import type { FaseCfop } from "../smart/consigli.ts";
import { avanza, correzione, nuovaGuida, restoDelPasso, type StatoGuida } from "../smart/guida-scramble.ts";
import { traduci } from "../smart/notazione.ts";
import { tempiDallaPrima } from "../smart/orologio.ts";
import { sessione, type EventoSessione } from "../smart/sessione.ts";
import { bluetoothDisponibile, type EventoMossa } from "../smart/sorgente.ts";
import { stessoCubo } from "../smart/stato-gan.ts";
import { statistiche } from "../smart/statistiche.ts";

type Giro =
  | { tipo: "riposo" }
  | { tipo: "preparo" }
  | { tipo: "mescola"; scramble: string; guida: StatoGuida; obiettivo: KPattern; dalRisolto: boolean }
  | { tipo: "pronto"; scramble: string }
  | { tipo: "corre"; scramble: string; mosse: EventoMossa[]; livello: number; analisi: Analisi | null }
  | { tipo: "finita"; d: number; analisi: Analisi };

/** Tastiera del simulatore, come il cubo virtuale di csTimer. Mosse viste con il giallo sopra. */
const TASTI: Record<string, string> = {
  j: "U", f: "U'", i: "R", k: "R'", d: "L", e: "L'", h: "F", g: "F'", s: "D", l: "D'", w: "B", o: "B'",
};

/** Quante risoluzioni entrano nelle statistiche e nell'elenco. */
const PER_STATISTICHE = 50;
const NELL_ELENCO = 30;

const FASI_CFOP: FaseCfop[] = ["croce", "f2l", "oll", "pll"];
const nomeFaseCfop = (f: FaseCfop) => ({ croce: t("faseCroce"), f2l: t("faseF2l"), oll: t("faseOll"), pll: t("fasePll") })[f];

/** Brave tiene il Bluetooth dei siti spento finché non lo si attiva nelle sue impostazioni sperimentali. */
function braveBrowser(): boolean {
  return !!(navigator as Navigator & { brave?: unknown }).brave;
}

function iPhone(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/**
 * Il MAC del cubo, se il browser non lo legge da solo: si chiede una volta e si ricorda. Se poi il
 * cubo resta muto (MAC sbagliato) la pagina lo dimentica e al collegamento dopo si richiede.
 */
function chiediMac(nome: string, ultima: boolean): Promise<string | null> {
  const salvato = stato.macCubo(nome);
  if (salvato || !ultima) return Promise.resolve(salvato);
  return new Promise((risolvi) => {
    const campo = h("input", { class: "campo", placeholder: "AB:12:CD:34:EF:56", autocapitalize: "characters", spellcheck: "false" });
    campo.value = sessione.macDaRivedere.get(nome) ?? ""; // un MAC che non funzionava, da correggere
    const errore = h("p", { class: "smart-errore", hidden: true }, t("macNonValido"));
    let scelto: string | null = null;
    const dialogo = h("dialog", { class: "scheda smart-dialogo" },
      h("h3", {}, t("macTitolo")),
      h("p", {}, t("macTesto", nome || "GAN")),
      campo,
      errore,
      h("div", { class: "smart-azioni" },
        h("button", { class: "pulsante secondario", onclick: () => dialogo.close() }, t("annulla")),
        h("button", {
          class: "pulsante", onclick: () => {
            const v = campo.value.trim().toUpperCase().replace(/-/g, ":");
            if (!/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(v)) { errore.hidden = false; return; }
            stato.impostaMacCubo(nome, v);
            scelto = v;
            dialogo.close();
          },
        }, t("conferma")),
      ),
    );
    // Qualunque chiusura (pulsanti, Esc, gesto indietro) passa da qui, una volta sola.
    dialogo.addEventListener("close", () => { dialogo.remove(); risolvi(scelto); }, { once: true });
    document.body.append(dialogo);
    dialogo.showModal();
  });
}

export function paginaSmart(vista: HTMLElement): () => void {
  let giro: Giro = { tipo: "riposo" };
  let cubo3d: CuboLive | null = null;
  let raf = 0;
  let chiusa = false;
  let riscaldata = false;
  let riscaldamento: ReturnType<typeof setTimeout> | undefined;
  let messaggio = "";
  /** «Il cubo è risolto»: durante una risoluzione non c'è, salverebbe una risoluzione finta */
  const pulsanteRisolto = h("button", { class: "pulsante secondario piccolo", onclick: (e: Event) => { (e.currentTarget as HTMLElement).blur(); void sessione.azzera(); } }, t("cuboRisolto"));
  /** col giroscopio: la posizione attuale del cubo in mano diventa quella dritta */
  const pulsanteCentra = h("button", { class: "pulsante secondario piccolo", hidden: true, title: t("centraNota"), onclick: (e: Event) => { (e.currentTarget as HTMLElement).blur(); cubo3d?.centra(); } }, t("centra"));
  // sul telefono il title non si vede: la spiegazione sta sotto, scritta
  const notaCentra = h("small", { hidden: true }, t("centraNota"));
  const mostraCentra = (si: boolean) => { pulsanteCentra.hidden = !si; notaCentra.hidden = !si; };

  // --- struttura ---
  const collegamento = h("div", { class: "scheda smart-collegamento" });
  const zonaCubo = h("div", { class: "smart-cubo" });
  const tastierino = h("div", { class: "smart-tastierino", role: "group", "aria-label": t("simulatoreAria") });
  const zonaGiro = h("div", { class: "smart-giro" });
  const zonaStatistiche = h("div", { class: "smart-statistiche" });
  const elenco = h("div", { class: "smart-elenco" });

  const sottotitolo = h("p", { class: "sottotitolo" }, t("smartSottotitolo"));
  vista.append(
    h("div", { class: "pagina-alta" },
      h("h1", { class: "titolo-grande" }, t("smart")),
      sottotitolo,
    ),
    collegamento,
    zonaCubo,
    zonaGiro,
    tastierino,
    zonaStatistiche,
    h("h2", { class: "etichetta-sezione" }, t("leTueRisoluzioni")),
    elenco,
  );

  // ------------------------------------------------------------ collegamento

  function disegnaCollegamento() {
    const s = sessione.sorgente;
    sottotitolo.hidden = !!s; // collegato: spazio al cubo e al tempo
    if (s) {
      collegamento.replaceChildren(
        h("div", { class: "smart-stato" },
          h("span", { class: "smart-pallino acceso" }),
          h("div", {},
            h("b", {}, s.tipo === "simulato" ? t("simulatore") : t("collegato", s.nome)),
            sessione.batteria !== null ? h("small", {}, t("batteria", sessione.batteria)) : null,
          ),
          h("button", { class: "pulsante secondario piccolo", onclick: () => void sessione.scollega() }, t("scollega")),
        ),
      );
      return;
    }
    const azioni: Node[] = [];
    if (bluetoothDisponibile()) {
      azioni.push(h("button", { class: "pulsante largo", onclick: collega }, t("collega")));
    } else {
      azioni.push(
        h("p", { class: "smart-nota forte" }, t("noBluetooth")),
        h("p", { class: "smart-nota" }, iPhone() ? t("noBluetoothIphone") : t("noBluetoothAltro")),
      );
      if (iPhone()) {
        const copia = h("button", { class: "pulsante secondario largo" }, t("copiaLink"));
        copia.addEventListener("click", () => {
          void navigator.clipboard?.writeText(location.href.split("#")[0] + "#/smart").then(() => (copia.textContent = t("linkCopiato")));
        });
        azioni.push(copia);
      }
    }
    azioni.push(
      h("button", { class: "pulsante secondario largo", onclick: () => void sessione.avviaSimulatore() }, t("provaSenzaCubo")),
      h("a", { class: "smart-link", href: "#/smart/esempio" }, t("guardaEsempio")),
    );
    collegamento.replaceChildren(
      ...(messaggio ? [h("p", { class: "smart-errore" }, messaggio)] : []),
      ...azioni,
    );
  }

  async function collega() {
    messaggio = "";
    collegamento.replaceChildren(h("p", { class: "smart-nota" }, t("collegando")));
    try {
      await sessione.collegaGan(chiediMac);
    } catch (e) {
      if (sessione.sorgente) return; // nel frattempo è partito altro (il simulatore): errore vecchio
      const err = e as Error;
      // NotFoundError: finestra chiusa senza scegliere un cubo, oppure il browser non ha il
      // Bluetooth (spento, o bloccato come fa Brave): in quel caso la finestra non si apre nemmeno.
      if (err?.name === "NotFoundError") {
        const bt = (navigator as Navigator & { bluetooth?: { getAvailability?(): Promise<boolean> } }).bluetooth;
        const disponibile = (await bt?.getAvailability?.().catch(() => true)) ?? true;
        if (chiusa || sessione.sorgente) return;
        messaggio = disponibile ? t("nessunCuboScelto") : braveBrowser() ? t("bluetoothBrave") : t("bluetoothSpento");
      } else {
        messaggio = t("erroreCollegamento", err?.message ?? String(e));
      }
      if (!chiusa) disegnaTutto();
    }
  }

  // ------------------------------------------------------------ cubo 3D e simulatore

  function disegnaCubo() {
    if (!sessione.sorgente) {
      cubo3d?.chiudi();
      cubo3d = null;
      zonaCubo.replaceChildren();
      tastierino.replaceChildren();
      return;
    }
    if (!cubo3d) {
      cubo3d = creaCuboLive();
      zonaCubo.replaceChildren(
        cubo3d.palco,
        h("div", { class: "smart-sotto-cubo" },
          h("div", { class: "smart-azioni" }, pulsanteRisolto, pulsanteCentra),
          h("small", {}, t("cuboRisoltoNota")),
          notaCentra,
        ),
      );
      if (sessione.cubo) void cubo3d.mostraStato(sessione.cubo);
      if (sessione.orientamento) cubo3d.orienta(sessione.orientamento);
      mostraCentra(!!sessione.orientamento);
    }
    const sim = sessione.simulatore;
    tastierino.replaceChildren(...(sim ? [
      ...["U", "U'", "R", "R'", "F", "F'", "D", "D'", "L", "L'", "B", "B'"].map((m) =>
        h("button", { class: "mossa-tasto", onclick: (e: Event) => { (e.currentTarget as HTMLElement).blur(); sim.gira(m); } }, m)),
      h("p", { class: "smart-nota smart-tastierino-nota" }, t("simulatoreNota")),
    ] : []));
  }

  // ------------------------------------------------------------ giro di una risoluzione

  async function nuovaRisoluzione() {
    if (!sessione.kp || !sessione.cubo) return;
    giro = { tipo: "preparo" };
    disegnaGiro();
    let scramble: string;
    try {
      const { randomScrambleForEvent } = await import("cubing/scramble");
      scramble = (await randomScrambleForEvent("333")).toString();
    } catch {
      // generatore non scaricato (offline): si torna all'inizio invece di restare su «Preparo»
      if (!chiusa && giro.tipo === "preparo") annullaGiro();
      return;
    }
    if (chiusa || giro.tipo !== "preparo") return;
    await pianifica(scramble);
  }

  /**
   * Dalla posizione attuale del cubo allo scramble: lo scramble stesso se il cubo è risolto,
   * altrimenti la via più corta trovata dal risolutore. Si rifà anche quando il cubo si riallinea
   * a metà (una mossa persa) o se lo giri mentre il risolutore pensa.
   */
  let pianificazione = 0;
  async function pianifica(scramble: string) {
    const kp = sessione.kp;
    if (!kp || !sessione.cubo) return;
    const mia = ++pianificazione; // solo l'ultima richiesta conta
    giro = { tipo: "preparo" };
    disegnaGiro();
    const obiettivo = kp.defaultPattern().applyAlg(scramble);
    for (;;) {
      const attuale = sessione.cubo;
      if (!attuale) return;
      if (stessoCubo(attuale, obiettivo)) {
        diventaPronto(scramble);
        return;
      }
      const dalRisolto = stessoCubo(attuale, kp.defaultPattern());
      let percorso = scramble;
      if (!dalRisolto) {
        const tc = attuale.experimentalToTransformation();
        if (tc) {
          const { experimentalSolve3x3x3IgnoringCenters } = await import("cubing/search");
          const y = kp.defaultPattern().applyTransformation(kp.algToTransformation(scramble).invert()).applyTransformation(tc);
          percorso = (await experimentalSolve3x3x3IgnoringCenters(y)).toString();
        }
      }
      if (chiusa || mia !== pianificazione || giro.tipo !== "preparo" || !sessione.cubo) return;
      if (!stessoCubo(sessione.cubo, attuale)) continue; // girato nel frattempo: si ricalcola
      giro = { tipo: "mescola", scramble, guida: nuovaGuida(percorso), obiettivo, dalRisolto };
      disegnaGiro();
      return;
    }
  }

  /**
   * Scramble fatto (secondo le mosse contate). Si chiede al cubo il suo stato vero: se nel mescolare
   * qualche mossa si è persa, arriva uno stato diverso e si ripianifica invece di partire sbagliati.
   */
  function diventaPronto(scramble: string) {
    giro = { tipo: "pronto", scramble };
    disegnaGiro();
    sessione.sorgente?.chiediStato();
    // Il primo calcolo dell'analisi prepara le sue tabelle (croce più corta, riconoscimento dei
    // casi): si fa adesso, a cubo fermo, su una risoluzione dimostrativa intera, invece che a metà
    // risoluzione, dove sul telefono si sentirebbe. Una volta sola per pagina.
    if (!riscaldata) {
      clearTimeout(riscaldamento);
      riscaldamento = setTimeout(() => {
        if (chiusa || giro.tipo !== "pronto" || !sessione.kp) return;
        try {
          analizza(sessione.kp, risoluzioneDemo(), algoritmiDi);
          riscaldata = true;
        } catch {
          // si riproverà al prossimo «Pronto»
        }
      }, 50);
    }
  }

  function annullaGiro() {
    cancelAnimationFrame(raf);
    giro = { tipo: "riposo" };
    disegnaGiro();
  }

  /** Col simulatore: fa lui le mosse che mancano, compresi gli errori da annullare e la mossa a metà. */
  function mescolaDaSolo() {
    const sim = sessione.simulatore;
    if (!sim || giro.tipo !== "mescola") return;
    const g = giro.guida;
    const restanti = [
      ...correzione(g).split(" "),
      ...restoDelPasso(g).split(" "),
      ...g.passi.slice(g.fatte + (g.parziale ? 1 : 0)).map((p) => p.testo),
    ].filter(Boolean);
    for (const m of restanti) {
      if (giro.tipo !== "mescola") break; // arrivato allo scramble: un giro in più farebbe partire il tempo
      sim.gira(traduci(m[0]!) + m.slice(1));
    }
  }

  function suMossa(e: EventoMossa) {
    cubo3d?.mossa(e.mossa);
    const kp = sessione.kp!, c = sessione.cubo!;
    if (giro.tipo === "mescola") {
      giro.guida = avanza(giro.guida, e.mossa);
      if (stessoCubo(c, giro.obiettivo)) diventaPronto(giro.scramble);
      else disegnaGiro();
    } else if (giro.tipo === "pronto") {
      giro = { tipo: "corre", scramble: giro.scramble, mosse: [e], livello: 0, analisi: null };
      orologioCorsa.textContent = formatta(0);
      // già la prima mossa può chiudere uno step (o la risoluzione, se lo scramble era di una mossa)
      if (controllaFine()) return;
      aggiornaPassi(giro);
      disegnaGiro();
      const scorre = () => {
        if (giro.tipo !== "corre") return;
        const trascorso = performance.now() - giro.mosse[0]!.locale;
        orologioCorsa.textContent = formatta(trascorso);
        if (tempoInCorso) tempoInCorso.textContent = formatta(Math.max(0, trascorso - (giro.analisi?.fasi.at(-1)?.fine ?? 0)));
        raf = requestAnimationFrame(scorre);
      };
      raf = requestAnimationFrame(scorre);
    } else if (giro.tipo === "riposo" || giro.tipo === "finita") {
      // «Ho già mescolato» compare solo a cubo mescolato: si ridisegna quando cambia
      const risolto = stessoCubo(c, kp.defaultPattern());
      if (risolto !== eraRisolto) disegnaGiro();
    } else if (giro.tipo === "corre") {
      giro.mosse.push(e);
      if (controllaFine()) return; // risolto: l'analisi completa la fa controllaFine
      if (aggiornaPassi(giro)) disegnaGiro();
    }
  }

  /**
   * Finito uno step? Allora si analizza il pezzo fatto fin qui (caso, slot, tempo dello step).
   * Dice se è cambiato qualcosa da ridisegnare.
   */
  function aggiornaPassi(g: Extract<Giro, { tipo: "corre" }>): boolean {
    const kp = sessione.kp, c = sessione.cubo;
    if (!kp || !c) return false;
    try {
      const livello = Math.max(g.livello, livelloCubo(kp, c.applyAlg("z2")));
      if (livello <= g.livello) return false;
      g.livello = livello;
      g.analisi = analizza(kp, registrazioneDi({ d: 0, ...registrazioneCorsa(g) }), algoritmiDi);
      return true;
    } catch {
      return false; // l'analisi dal vivo è un di più: se non riesce, il tempo continua a scorrere
    }
  }

  function registrazioneCorsa(g: { scramble: string; mosse: EventoMossa[] }): Omit<RisoluzioneSmart, "d"> {
    return {
      s: g.scramble,
      m: g.mosse.map((m) => m.mossa).join(" "),
      t: tempiDallaPrima(g.mosse.map((m) => ({ locale: m.locale, cubo: m.cubo, recuperata: m.recuperata }))),
      c: sessione.sorgente?.nome,
    };
  }

  /** Il cubo è risolto? Allora la risoluzione si salva e si mostrano tempo e step. */
  function controllaFine(): boolean {
    if (giro.tipo !== "corre" || !sessione.cubo || !sessione.kp) return false;
    if (!stessoCubo(sessione.cubo, sessione.kp.defaultPattern())) return false;
    cancelAnimationFrame(raf);
    const salvata = stato.aggiungiRisoluzioneSmart(registrazioneCorsa(giro));
    giro = { tipo: "finita", d: salvata.d, analisi: analisiDi(sessione.kp, salvata) };
    disegnaGiro();
    void disegnaArchivio();
    return true;
  }

  /**
   * «Ho già mescolato»: lo scramble è la posizione attuale del cubo (le mosse che la creano dal
   * risolto, trovate dal risolutore). Si salta la guida e si va dritti a «Pronto».
   */
  async function giaMescolato() {
    const c = sessione.cubo;
    if (!c || !sessione.kp) return;
    giro = { tipo: "preparo" };
    disegnaGiro();
    let scramble: string;
    try {
      const { experimentalSolve3x3x3IgnoringCenters } = await import("cubing/search");
      // l'inverso di una U2 cubing.js lo scrive U2': per chi legge è sempre U2
      scramble = (await experimentalSolve3x3x3IgnoringCenters(c)).invert().toString().replace(/2'/g, "2");
    } catch {
      // stato impossibile (una mossa persa) o risolutore non scaricato: si torna all'inizio
      // invece di restare fermi su «Preparo lo scramble»
      if (!chiusa && giro.tipo === "preparo") annullaGiro();
      return;
    }
    if (chiusa || giro.tipo !== "preparo" || !sessione.cubo || !stessoCubo(sessione.cubo, c)) {
      if (!chiusa && giro.tipo === "preparo") annullaGiro();
      return;
    }
    diventaPronto(scramble);
  }

  // --- la zona grande: come il cronometro, si tocca per iniziare ---
  const zona = h("div", { class: "scheda smart-zona", role: "button", tabindex: "0" });
  const sottoZona = h("div", { class: "smart-sotto-zona" });
  const elencoPassi = h("div", { class: "smart-passi" });
  const orologioCorsa = h("div", { class: "crono-tempo smart-orologio" }, "0.00");
  const faseCorsa = h("div", { class: "smart-fase" });
  zonaGiro.replaceChildren(zona, sottoZona, elencoPassi);

  const toccaZona = (e: Event) => {
    if ((e.target as HTMLElement).closest("button, a")) return; // i pulsanti dentro fanno da sé
    if (giro.tipo === "riposo" || giro.tipo === "finita") void nuovaRisoluzione();
  };
  zona.addEventListener("click", toccaZona);
  zona.addEventListener("keydown", (e) => {
    if (e.key === "Enter") toccaZona(e);
  });

  /** Gli step della risoluzione, con il tempo di ognuno (quello in corso scorre). */
  const PASSI = 7;
  let eraRisolto = true;
  let tempoInCorso: HTMLElement | null = null;

  function nomePasso(i: number): string {
    if (i === 0) return t("faseCroce");
    if (i <= 4) return t("faseCoppia", i);
    return i === 5 ? t("faseOll") : t("fasePll");
  }

  function disegnaPassi(a: Analisi | null, finita: boolean) {
    const fasi = a?.fasi ?? [];
    tempoInCorso = null;
    const righe: HTMLElement[] = [];
    for (let i = 0; i < PASSI; i++) {
      const f = fasi[i];
      const fase = i === 0 ? "croce" : i <= 4 ? "f2l" : i === 5 ? "oll" : "pll";
      if (f) {
        const dettagli: string[] = [];
        if (f.slot) dettagli.push(t(`slot_${f.slot}` as "slot_FR"));
        if (f.caso) dettagli.push(nomeDelCaso(f.caso.caso));
        if (f.look === 2) dettagli.push(t("inDueLook"));
        righe.push(h("div", { class: `smart-passo fatto f-${fase}` },
          h("span", { class: "smart-passo-nome" }, nomePasso(i)),
          h("small", {}, f.saltata ? t("saltata") : dettagli.join(" · ")),
          h("b", {}, f.saltata ? "—" : formatta(f.fine - f.inizio)),
        ));
      } else if (!finita && i === fasi.length) {
        tempoInCorso = h("b", {}, "0.00");
        righe.push(h("div", { class: `smart-passo ora f-${fase}` },
          h("span", { class: "smart-passo-nome" }, nomePasso(i)), h("small", {}, t("passoInCorso")), tempoInCorso));
      } else {
        righe.push(h("div", { class: `smart-passo f-${fase}` }, h("span", { class: "smart-passo-nome" }, nomePasso(i)), h("small", {}), h("b", {}, "")));
      }
    }
    elencoPassi.replaceChildren(h("div", { class: "scheda smart-righe" }, ...righe));
  }

  /** «Ho già mescolato»: solo se lo stato del cubo è noto e il cubo non è risolto. */
  function pulsanteGiaMescolato() {
    const { kp, cubo } = sessione;
    eraRisolto = !kp || !cubo || stessoCubo(cubo, kp.defaultPattern());
    if (!eraRisolto) sottoZona.append(h("button", { class: "pulsante secondario", onclick: () => void giaMescolato() }, t("hoGiaMescolato")));
  }

  function disegnaGiro() {
    pulsanteRisolto.hidden = giro.tipo === "corre";
    if (!sessione.sorgente) {
      zonaGiro.hidden = true;
      return;
    }
    zonaGiro.hidden = false;
    zona.className = `scheda smart-zona ${giro.tipo}`;
    sottoZona.replaceChildren();
    if (giro.tipo !== "corre" && giro.tipo !== "finita") elencoPassi.replaceChildren();
    switch (giro.tipo) {
      case "riposo": {
        zona.replaceChildren(
          h("div", { class: "crono-tempo smart-orologio" }, "0.00"),
          h("div", { class: "smart-zona-titolo" }, t("toccaPerIniziare")),
          h("p", { class: "crono-aiuto" }, t("toccaAiuto")),
        );
        pulsanteGiaMescolato();
        break;
      }
      case "preparo":
        zona.replaceChildren(h("p", { class: "smart-nota" }, t("preparoScramble")));
        break;
      case "mescola": {
        const g = giro.guida;
        const mosse = g.passi.map((p, i) => h("span", { class: `mossa${i < g.fatte ? " fatta" : i === g.fatte && !g.errori.length ? " ora" : ""}` }, p.testo));
        const corr = correzione(g);
        const resto = restoDelPasso(g);
        zona.replaceChildren(
          h("div", { class: "smart-titoletto" }, t("mescola")),
          h("p", { class: "smart-nota" }, giro.dalRisolto ? t("mescolaNota") : `${t("orientamento")} ${t("versoScramble")}`),
          h("div", { class: "algoritmo smart-scramble" }, ...mosse),
          ...(corr ? [h("p", { class: "smart-errore" }, t("tornaIndietro", corr))] : resto ? [h("p", { class: "smart-avviso" }, t("completaMossa", resto))] : []),
        );
        sottoZona.append(
          h("button", { class: "pulsante secondario", onclick: annullaGiro }, t("annullaRisoluzione")),
          ...(sessione.simulatore ? [h("button", { class: "pulsante", onclick: mescolaDaSolo }, t("mescolaDaSolo"))] : []),
        );
        break;
      }
      case "pronto":
        zona.replaceChildren(
          h("div", { class: "crono-tempo smart-orologio" }, "0.00"),
          h("div", { class: "smart-zona-titolo" }, t("pronto")),
          h("p", { class: "crono-aiuto" }, t("prontoNota")),
        );
        sottoZona.append(h("button", { class: "pulsante secondario", onclick: annullaGiro }, t("annullaRisoluzione")));
        break;
      case "corre":
        faseCorsa.textContent = nomePasso(giro.analisi?.fasi.length ?? 0);
        zona.replaceChildren(orologioCorsa, faseCorsa);
        disegnaPassi(giro.analisi, false);
        break;
      case "finita":
        zona.replaceChildren(
          h("div", { class: "crono-tempo smart-orologio" }, formatta(giro.analisi.totale)),
          h("div", { class: "smart-zona-titolo" }, t("risolto")),
          h("p", { class: "crono-aiuto" }, t("toccaProssima")),
        );
        sottoZona.append(h("a", { class: "pulsante", href: `#/smart/r/${giro.d}` }, t("vediAnalisi")));
        pulsanteGiaMescolato();
        disegnaPassi(giro.analisi, true);
        break;
    }
  }

  // ------------------------------------------------------------ statistiche ed elenco

  async function disegnaArchivio() {
    const tutte = stato.risoluzioniSmart();
    if (!tutte.length) {
      zonaStatistiche.replaceChildren();
      elenco.replaceChildren(h("p", { class: "vuoto" }, t("nessunaRisoluzione")));
      return;
    }
    const recenti = tutte.slice(-PER_STATISTICHE);
    const perD = await analisiDiTutte(recenti, () => chiusa);
    if (chiusa) return;
    disegnaStatistiche(statistiche([...perD.values()]));
    elenco.replaceChildren(h("div", { class: "scheda smart-righe" },
      ...[...tutte].reverse().slice(0, NELL_ELENCO).map((r) => rigaRisoluzione(r, perD.get(r.d)))));
  }

  function rigaRisoluzione(r: RisoluzioneSmart, a: Analisi | undefined): HTMLElement {
    const quando = new Date(r.d);
    return h("a", { class: "smart-riga", href: `#/smart/r/${r.d}` },
      h("b", { class: "smart-riga-tempo" }, formatta(r.t.at(-1) ?? 0)),
      a ? barraFasi(a) : h("span", {}),
      h("small", {}, quando.toLocaleDateString(t("locale"), { day: "numeric", month: "short" }), " ",
        quando.toLocaleTimeString(t("locale"), { hour: "2-digit", minute: "2-digit" })),
    );
  }

  function disegnaStatistiche(s: ReturnType<typeof statistiche>) {
    if (!s.n) {
      zonaStatistiche.replaceChildren();
      return;
    }
    const massimo = Math.max(...FASI_CFOP.map((f) => s.medie[f] ?? 0), 1);
    const pausa: Partial<Record<FaseCfop, number>> = { f2l: s.riconoscimento.f2l, oll: s.riconoscimento.oll, pll: s.riconoscimento.pll };
    const perc = (x: number | null) => (x === null ? "—" : `${Math.round(x * 100)}%`);
    const sec = (ms: number) => (ms / 1000).toFixed(2);
    zonaStatistiche.replaceChildren(
      h("h2", { class: "etichetta-sezione" }, t("comeVai")),
      h("div", { class: "scheda smart-scheda" },
        h("div", { class: "smart-numeri" },
          numero(t("tempoMedio"), formatta(s.totale)),
          numero(t("mosseAlSecondo"), s.tps.toFixed(1)),
          numero(t("mosseMedie"), String(Math.round(s.mosse))),
        ),
        h("div", { class: "smart-titoletto" }, t("medioFase"), h("small", {}, ` · ${t("ultime", s.n)}`)),
        ...FASI_CFOP.filter((f) => s.medie[f] !== undefined).map((f) =>
          h("div", { class: `smart-fase-media f-${f}` },
            h("span", {}, nomeFaseCfop(f)),
            h("i", { style: `width:${(100 * s.medie[f]!) / massimo}%` }),
            h("b", {}, sec(s.medie[f]!)),
            pausa[f] ? h("small", {}, `${t("pausaMedia")} ${sec(pausa[f]!)}`) : h("small", {}),
          )),
        h("div", { class: "smart-numeri" }, numero(`${t("inUnLook")} · OLL`, perc(s.unLook.oll)), numero(`${t("inUnLook")} · PLL`, perc(s.unLook.pll))),
        s.daImparare.length ? h("div", { class: "smart-titoletto" }, t("imparaPrima")) : null,
        ...s.daImparare.slice(0, 5).map((c) => rigaCaso(c.caso, t("dueLookVolte", c.dueLook, c.volte))),
        s.lenti.length ? h("div", { class: "smart-titoletto" }, t("casiLenti")) : null,
        ...s.lenti.slice(0, 3).map((c) => rigaCaso(c.caso, `${sec(c.media)} s · ${t("volte", c.volte)}`)),
      ),
    );
  }

  function numero(etichetta: string, valore: string): HTMLElement {
    return h("div", { class: "smart-numero" }, h("small", {}, etichetta), h("b", {}, valore));
  }

  function rigaCaso(id: string, dettaglio: string): HTMLElement {
    const href = indirizzoCaso(id);
    return h(href ? "a" : "div", { class: "smart-caso", ...(href ? { href } : {}) }, h("span", {}, nomeDelCaso(id)), h("small", {}, dettaglio));
  }

  // ------------------------------------------------------------ eventi

  function disegnaTutto() {
    disegnaCollegamento();
    disegnaCubo();
    disegnaGiro();
  }

  const stacca = sessione.ascolta((e: EventoSessione) => {
    switch (e.tipo) {
      case "mossa": suMossa(e.e); break;
      case "stato":
        if (sessione.cubo) void cubo3d?.mostraStato(sessione.cubo);
        // Il cubo si è riallineato (mossa persa, o «Il cubo è risolto»): la guida allo scramble non
        // vale più, si ripianifica dalla posizione vera. In corsa invece conta solo se è risolto.
        if ((giro.tipo === "mescola" || giro.tipo === "pronto") && sessione.cubo) {
          void pianifica(giro.scramble);
          break;
        }
        controllaFine();
        disegnaGiro();
        break;
      case "batteria": disegnaCollegamento(); break;
      case "orientamento":
        if (sessione.orientamento) cubo3d?.orienta(sessione.orientamento);
        mostraCentra(true);
        break;
      case "muto":
        // il MAC l'ha già dimenticato la sessione; qui solo il messaggio
        messaggio = t("cuboMuto");
        break; // segue «scollegato», che ridisegna
      case "collegato": messaggio = ""; giro = { tipo: "riposo" }; disegnaTutto(); break;
      case "scollegato":
        if (e.inatteso && messaggio !== t("cuboMuto")) messaggio = t("cuboScollegato");
        cancelAnimationFrame(raf);
        giro = { tipo: "riposo" };
        disegnaTutto();
        break;
    }
  });

  const tasto = (e: KeyboardEvent) => {
    const bersaglio = e.target as HTMLElement | null;
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || bersaglio?.closest?.("input, textarea, dialog")) return;
    // barra spaziatrice: come toccare la zona (nuova risoluzione), come nel cronometro; su un
    // pulsante o un link con il focus, invece, preme quello
    if (e.key === " " && bersaglio?.closest?.("button, a")) return;
    if (e.key === " " && (giro.tipo === "riposo" || giro.tipo === "finita") && sessione.sorgente) {
      e.preventDefault();
      void nuovaRisoluzione();
      return;
    }
    const sim = sessione.simulatore;
    if (!sim) return;
    const m = TASTI[e.key.toLowerCase()];
    if (!m) return;
    e.preventDefault();
    sim.gira(m);
  };
  addEventListener("keydown", tasto);

  disegnaTutto();
  void disegnaArchivio();

  return () => {
    chiusa = true;
    clearTimeout(riscaldamento);
    cancelAnimationFrame(raf);
    stacca();
    removeEventListener("keydown", tasto);
    cubo3d?.chiudi();
  };
}

/** Le quattro fasi CFOP come una barra a colori, larga quanto il tempo di ognuna. */
export function barraFasi(a: { fasi: { tipo: string; inizio: number; fine: number }[]; totale: number }): HTMLElement {
  const pezzi: Record<string, number> = {};
  for (const f of a.fasi) {
    const k = f.tipo === "coppia" ? "f2l" : f.tipo;
    pezzi[k] = (pezzi[k] ?? 0) + (f.fine - f.inizio);
  }
  return h("span", { class: "smart-barra", "aria-hidden": "true" },
    ...FASI_CFOP.filter((k) => pezzi[k]).map((k) => h("i", { class: `f-${k}`, style: `flex:${pezzi[k]}` })));
}
