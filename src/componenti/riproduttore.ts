/**
 * Il cubo 3D con i suoi comandi e l'algoritmo che si illumina mossa per mossa.
 *
 * Un player NUOVO per ogni pagina, mai spostato: cubing.js, quando un player viene staccato e
 * riattaccato altrove, gli crea una seconda vista 3D (Twisty3DSceneWrapper.connectedCallback fa
 * `new Twisty3DVantage` a ogni collegamento) — si vedevano due cubi e un contesto WebGL in più.
 *
 * I contesti WebGL su iPhone sono pochi. Ogni player ha il suo renderer (shareAllNewRenderers
 * "never") e lasciando la pagina il contesto si LIBERA a mano (WEBGL_lose_context, in chiudi()):
 * così ne resta vivo uno solo alla volta. Il renderer condiviso di cubing.js («always», o «auto»
 * dal terzo cubo in poi) è stato provato e scartato: ridisegna su un canvas 2D e durante
 * l'animazione il cubo compariva su un riquadro grigio opaco.
 */
import { TwistyPlayer, setTwistyDebug } from "cubing/twisty";
import { COLORAZIONI, type Colorazione } from "../cubo/colorazioni.ts";
import { ORIENTAMENTO, puzzle, setupPerPlayer } from "../cubo/modello.ts";
import { scomponi, type Scomposto } from "../cubo/mosse.ts";
import { stato } from "../stato.ts";
import { t } from "../i18n.ts";
import { h, icona } from "./ui.ts";

setTwistyDebug({ shareAllNewRenderers: "never" });

/** Restituisce subito al sistema i contesti WebGL di un player che non si vedrà più. */
export async function liberaContesti(p: TwistyPlayer): Promise<void> {
  try {
    for (const c of await p.experimentalCurrentCanvases()) {
      const gl = (c.getContext("webgl2") ?? c.getContext("webgl")) as WebGLRenderingContext | null;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch {
    /* se non si riesce, ci pensa il browser quando raccoglie il canvas */
  }
}

function nuovoPlayer(): TwistyPlayer {
  const p = new TwistyPlayer({
    puzzle: "3x3x3",
    background: "none",
    controlPanel: "none",
    viewerLink: "none",
    hintFacelets: "none",
    experimentalSetupAnchor: "start",
    tempoScale: stato.velocita,
  });
  // «simple»: una mossa alla volta, nell'ordine scritto. Così foglia n = n-esima mossa del testo.
  p.experimentalModel.indexerConstructorRequest.set("simple");
  rifinisci(p);
  return p;
}

/**
 * Dà al cubo di un player l'aspetto dell'app (aspetto-cubo.ts). Il modulo, con la parte di three
 * che gli serve, si carica solo quando c'è un cubo da mostrare; fino ad allora il player resta
 * invisibile, così non si vede il cubo piatto di cubing.js per un attimo.
 */
export function rifinisci(p: TwistyPlayer): void {
  p.style.visibility = "hidden";
  void import("./aspetto-cubo.ts")
    .then((m) => m.abbellisci(p))
    .catch(() => undefined) // senza il modulo (offline e mai scaricato): il cubo di cubing.js
    .finally(() => (p.style.visibility = ""));
}

const VELOCITA = [0.5, 1, 1.5, 2];

export interface Riproduttore {
  /** Il cubo, da mettere dove serve nella pagina. */
  palco: HTMLElement;
  /** Play, passo-passo, velocità, ripeti. */
  comandi: HTMLElement;
  /** L'algoritmo con le mosse toccabili. */
  testo: HTMLElement;
  /** Mostra un caso: il cubo parte dal caso e l'algoritmo lo risolve. */
  mostra(alg: string, colorazione: Colorazione): Promise<void>;
  /** Esegue `candidato` partendo dal caso mostrato da `principale` (vuoto = solo il caso). */
  prova(principale: string, candidato: string, colorazione: Colorazione): Promise<void>;
  /** Solo una mossa o una sequenza a cubo risolto (pagina della notazione). */
  mostraMossa(alg: string): Promise<void>;
  play(): void;
  /** Da chiamare lasciando la pagina: ferma l'animazione e stacca gli ascoltatori. */
  chiudi(): void;
}

export function creaRiproduttore(opzioni: { suggerimento?: boolean } = {}): Riproduttore {
  const p = nuovoPlayer();
  const palco = h("div", { class: "palco" }, p, opzioni.suggerimento ? h("div", { class: "suggerimento" }, t("trascina")) : null);

  // --- comandi ---
  const tastoPlay = h("button", { class: "tasto principale", "aria-label": t("avvia") }, icona("play"));
  const tastoVel = h("button", { class: "tasto testo", "aria-label": t("velocita") }, `${stato.velocita}×`);
  const tastoRipeti = h("button", { class: `tasto${stato.ripeti ? " acceso" : ""}`, "aria-label": t("ripeti"), "aria-pressed": String(stato.ripeti) }, icona("ripeti"));
  const ctrl = () => p.controller.animationController;
  const comandi = h("div", { class: "comandi" },
    h("button", { class: "tasto", "aria-label": t("inizio"), onclick: () => p.jumpToStart() }, icona("inizio")),
    h("button", { class: "tasto", "aria-label": t("indietroUna"), onclick: () => ctrl().play({ direction: -1 as never, untilBoundary: "move" as never }) }, icona("indietro1")),
    tastoPlay,
    h("button", { class: "tasto", "aria-label": t("avantiUna"), onclick: () => ctrl().play({ direction: 1 as never, untilBoundary: "move" as never }) }, icona("avanti1")),
    tastoVel,
    tastoRipeti,
  );
  tastoPlay.addEventListener("click", () => {
    if (inCorso) p.pause();
    else avvia();
  });
  tastoVel.addEventListener("click", () => {
    const v = VELOCITA[(VELOCITA.indexOf(stato.velocita) + 1) % VELOCITA.length]!;
    stato.velocita = v;
    p.tempoScale = v;
    tastoVel.textContent = `${v}×`;
  });
  tastoRipeti.addEventListener("click", () => {
    stato.ripeti = !stato.ripeti;
    tastoRipeti.classList.toggle("acceso", stato.ripeti);
    tastoRipeti.setAttribute("aria-pressed", String(stato.ripeti));
    if (inCorso) avvia();
  });

  function avvia() {
    // Se è alla fine riparte dall'inizio da solo (comportamento di cubing.js).
    ctrl().play({ loop: stato.ripeti, autoSkipToOtherEndIfStartingAtBoundary: true });
  }

  // --- testo dell'algoritmo, con la mossa in corso illuminata ---
  const testo = h("div", { class: "algoritmo", role: "group", "aria-label": t("algoritmoAria") });
  let scomposto: Scomposto = { pezzi: [], pezzoDiFoglia: [] };
  let elementi: HTMLElement[] = [];
  let inCorso = false;

  function disegnaTesto() {
    testo.replaceChildren();
    elementi = scomposto.pezzi.map((pz, i) => {
      if (pz.tipo !== "mossa") return h("span", { class: "gruppo-segno" }, pz.testo);
      const prima = scomposto.pezzoDiFoglia.indexOf(i);
      return h("button", { class: "mossa", "aria-label": t("vaiAllaMossa", pz.testo), onclick: () => vaiAllaMossa(prima) }, pz.testo);
    });
    testo.append(...elementi);
  }

  /** Tocca una mossa: il cubo si mette subito prima e la esegue. */
  async function vaiAllaMossa(foglia: number) {
    if (foglia < 0) return;
    const indexer = await p.experimentalModel.indexer.get();
    p.pause();
    p.experimentalModel.timestampRequest.set(indexer.indexToMoveStartTimestamp(foglia as never));
    ctrl().play({ direction: 1 as never, untilBoundary: "move" as never });
  }

  const suTempo = async (info: { timestamp: number; atStart: boolean; atEnd: boolean }) => {
    const indexer = await p.experimentalModel.indexer.get();
    const n = indexer.numAnimatedLeaves();
    // Se la mappa non torna (non dovrebbe), meglio nessuna luce che una luce sbagliata.
    const affidabile = n === scomposto.pezzoDiFoglia.length;
    let corrente = -1, fatte = 0;
    if (affidabile && !info.atStart) {
      if (info.atEnd) fatte = n;
      else {
        corrente = indexer.timestampToIndex(info.timestamp as never);
        fatte = corrente;
      }
    }
    const fatti = new Set(scomposto.pezzoDiFoglia.slice(0, fatte));
    const ora = corrente >= 0 ? scomposto.pezzoDiFoglia[corrente] : -1;
    elementi.forEach((el, i) => {
      el.classList.toggle("ora", i === ora);
      el.classList.toggle("fatta", i !== ora && fatti.has(i));
    });
  };
  const suPlay = (info: { playing: boolean }) => {
    inCorso = info.playing;
    tastoPlay.replaceChildren(icona(info.playing ? "pausa" : "play"));
    tastoPlay.setAttribute("aria-label", info.playing ? t("pausa") : t("avvia"));
  };
  p.experimentalModel.detailedTimelineInfo.addFreshListener(suTempo as never);
  p.experimentalModel.playingInfo.addFreshListener(suPlay as never);

  return {
    palco,
    comandi,
    testo,
    async mostra(alg, colorazione) {
      const kp = await puzzle();
      p.pause();
      p.experimentalSetupAlg = setupPerPlayer(kp, alg);
      p.experimentalStickeringMaskOrbits = COLORAZIONI[colorazione];
      p.alg = alg;
      scomposto = scomponi(alg);
      disegnaTesto();
      p.jumpToStart();
    },
    async prova(principale, candidato, colorazione) {
      // Parte dal caso COME LO MOSTRA il principale ed esegue la sequenza scritta da te, anche
      // se sbagliata: così vedi dove si rompe. (mostra() invece ricava la partenza dall'algoritmo.)
      const kp = await puzzle();
      p.pause();
      p.experimentalSetupAlg = setupPerPlayer(kp, principale);
      p.experimentalStickeringMaskOrbits = COLORAZIONI[colorazione];
      p.alg = candidato;
      scomposto = scomponi(candidato);
      disegnaTesto();
      p.jumpToStart();
      if (candidato) avvia();
    },
    async mostraMossa(alg) {
      p.pause();
      p.experimentalSetupAlg = ORIENTAMENTO;
      p.experimentalStickeringMaskOrbits = COLORAZIONI.completo;
      p.alg = alg;
      scomposto = scomponi(alg);
      disegnaTesto();
      p.jumpToStart();
    },
    play: avvia,
    chiudi() {
      p.pause();
      p.experimentalModel.detailedTimelineInfo.removeFreshListener(suTempo as never);
      p.experimentalModel.playingInfo.removeFreshListener(suPlay as never);
      void liberaContesti(p);
    },
  };
}
