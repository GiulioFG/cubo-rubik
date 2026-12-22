/**
 * Il cubo 3D del cubo smart, in due versioni:
 * - LIVE: ogni mossa che arriva dal cubo si anima subito (tempo accelerato, per stare dietro a
 *   chi gira veloce);
 * - REPLAY: rivede una risoluzione (o una sola fase) con i tempi VERI di ogni mossa, pause comprese.
 *   cubing.js anima a ritmo costante: qui il player non «suona» da solo, gli si dice istante per
 *   istante a che punto della timeline stare (timestampRequest), calcolato dai tempi registrati.
 *
 * Mostrano tutti e due il cubo come lo tieni: giallo sopra, verde davanti (z2 + mosse tradotte).
 * Come ogni player dell'app: uno nuovo per pagina, mai spostato, contesto WebGL liberato uscendo
 * (vedi riproduttore.ts).
 */
import type { KPattern } from "cubing/kpuzzle";
import type { Object3D } from "three/src/core/Object3D.js";
import type { Quaternion } from "three/src/math/Quaternion.js";
import type { Quaternione } from "../smart/sorgente.ts";
import { TwistyPlayer } from "cubing/twisty";
import { ORIENTAMENTO } from "../cubo/modello.ts";
import { t } from "../i18n.ts";
import type { Registrazione } from "../smart/analisi.ts";
import { traduci, traduciAlg } from "../smart/notazione.ts";
import { formatta } from "../tempi.ts";
import { liberaContesti, rifinisci } from "./riproduttore.ts";
import { h, icona } from "./ui.ts";

function player(tempo: number): TwistyPlayer {
  const p = new TwistyPlayer({
    puzzle: "3x3x3",
    background: "none",
    controlPanel: "none",
    viewerLink: "none",
    hintFacelets: "none",
    experimentalSetupAnchor: "start",
    tempoScale: tempo,
  });
  p.experimentalModel.indexerConstructorRequest.set("simple");
  rifinisci(p);
  return p;
}

// ------------------------------------------------------------------ live

/** a·b, come Quaternion.multiply di three. */
function prodotto(a: Quaternione, b: Quaternione): Quaternione {
  return {
    x: a.x * b.w + a.w * b.x + a.y * b.z - a.z * b.y,
    y: a.y * b.w + a.w * b.y + a.z * b.x - a.x * b.z,
    z: a.z * b.w + a.w * b.z + a.x * b.y - a.y * b.x,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

/** L'inverso di un quaternione unitario (il coniugato). */
const inverso = (q: Quaternione): Quaternione => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });

export interface CuboLive {
  palco: HTMLElement;
  /** Ridisegna il cubo in uno stato qualunque (sistema del cubo), es. dopo il collegamento. */
  mostraStato(cubo: KPattern): Promise<void>;
  /** Anima una mossa arrivata dal cubo ("R'", notazione del cubo). */
  mossa(m: string): void;
  /** Il cubo girato in mano (giroscopio): il cubo sullo schermo ruota con lui. */
  orienta(q: Quaternione): void;
  /** La posizione attuale del cubo in mano diventa quella «dritta» (giallo sopra, verde davanti). */
  centra(): void;
  chiudi(): void;
}

export function creaCuboLive(): CuboLive {
  const p = player(4);
  p.experimentalSetupAlg = ORIENTAMENTO;
  const palco = h("div", { class: "palco palco-live" }, p);
  let setup = ORIENTAMENTO;
  let mosse: string[] = [];
  let versione = 0;
  /**
   * Mosse arrivate mentre il risolutore ricostruisce uno stato: si tengono da parte e si rimettono
   * sopra lo stato nuovo, che non le contiene (è la foto di prima che arrivassero).
   */
  let pendenti: string[] | null = null;

  // --- giroscopio ---
  // Il giroscopio dà l'orientamento del cubo rispetto a un riferimento suo. Conta la rotazione
  // da quando si è «centrato» (base), riportata negli assi dello schermo: il cubo è mostrato con il
  // giallo sopra (z2), quindi asse del cubo (x rosso, y blu, z bianco) → schermo (-x, -z, -y).
  // I conti si fanno su quaternioni semplici: three (il suo Quaternion) arriva solo col cubo 3D.
  let base: Quaternione | null = null;
  let ultimo: Quaternione | null = null;
  let voluto: Quaternione | null = null;
  let oggetto: (Object3D & { scheduleRenderCallback?(): void }) | null = null;
  let obiettivo: Quaternion | null = null; // `voluto` come Quaternion di three, per slerp
  let rafGiro = 0;
  void p.experimentalCurrentThreeJSPuzzleObject()
    .then((o) => {
      const ogg = o as unknown as NonNullable<typeof oggetto>;
      oggetto = ogg;
      obiettivo = ogg.quaternion.clone();
      if (voluto && !rafGiro) rafGiro = requestAnimationFrame(seguiGiro);
    })
    .catch(() => undefined);
  const seguiGiro = () => {
    rafGiro = 0;
    if (!oggetto || !obiettivo || !voluto) return;
    obiettivo.set(voluto.x, voluto.y, voluto.z, voluto.w);
    oggetto.quaternion.slerp(obiettivo, 0.35); // morbido, senza scatti fra un dato e l'altro
    // le luci (aspetto-cubo.ts) girano al contrario: restano ferme rispetto allo schermo
    (oggetto.userData.luci as Object3D | undefined)?.quaternion.copy(oggetto.quaternion).invert();
    oggetto.scheduleRenderCallback?.();
    if (oggetto.quaternion.angleTo(obiettivo) > 0.002) rafGiro = requestAnimationFrame(seguiGiro);
  };
  const aggiornaGiro = () => {
    if (!ultimo || !base) return;
    const rel = prodotto(base, ultimo);
    voluto = { x: -rel.x, y: -rel.z, z: -rel.y, w: rel.w };
    if (!rafGiro) rafGiro = requestAnimationFrame(seguiGiro);
  };

  return {
    palco,
    async mostraStato(cubo) {
      const mia = ++versione;
      pendenti = []; // uno stato più nuovo contiene già le mosse messe da parte per il precedente
      let alg = "";
      if (!cubo.experimentalIsSolved({ ignorePuzzleOrientation: true, ignoreCenterOrientation: true })) {
        // Uno stato senza storia: il risolutore trova le mosse che lo risolvono, al contrario lo creano.
        try {
          const { experimentalSolve3x3x3IgnoringCenters } = await import("cubing/search");
          alg = (await experimentalSolve3x3x3IgnoringCenters(cubo)).invert().toString();
        } catch {
          // stato impossibile (o risolutore non caricato): si lascia il disegno com'era, con le
          // mosse messe da parte, invece di congelare il cubo
          if (mia !== versione) return;
          for (const m of pendenti ?? []) p.experimentalAddMove(m, { cancel: false });
          mosse.push(...(pendenti ?? []));
          pendenti = null;
          return;
        }
      }
      if (mia !== versione) return; // nel frattempo è arrivato uno stato più nuovo
      setup = [ORIENTAMENTO, traduciAlg(alg)].filter(Boolean).join(" ");
      mosse = pendenti ?? [];
      pendenti = null;
      p.experimentalSetupAlg = setup;
      p.alg = mosse.join(" ");
    },
    mossa(m) {
      const app = traduci(m);
      if (pendenti) {
        pendenti.push(app);
        return;
      }
      mosse.push(app);
      // Ogni tanto si «consolida»: un alg lunghissimo rallenterebbe il player.
      if (mosse.length > 300) {
        setup = `${setup} ${mosse.join(" ")}`;
        mosse = [];
        p.experimentalSetupAlg = setup;
        p.alg = "";
        return;
      }
      p.experimentalAddMove(app, { cancel: false });
    },
    orienta(q) {
      const l = Math.hypot(q.x, q.y, q.z, q.w);
      if (!(l > 0)) return; // dato rotto: si ignora
      ultimo = { x: q.x / l, y: q.y / l, z: q.z / l, w: q.w / l };
      base ??= inverso(ultimo); // la prima volta: com'è adesso è «dritto»
      aggiornaGiro();
    },
    centra() {
      if (!ultimo) return;
      base = inverso(ultimo);
      aggiornaGiro();
    },
    chiudi() {
      versione++;
      pendenti = null;
      cancelAnimationFrame(rafGiro);
      p.pause();
      void liberaContesti(p);
    },
  };
}

// ------------------------------------------------------------------ replay

export interface Replay {
  palco: HTMLElement;
  comandi: HTMLElement;
  /** Prepara il tratto [da, a) delle mosse (una fase, o tutto) e lo fa partire. */
  suona(da: number, a: number): void;
  chiudi(): void;
}

const VELOCITA_REPLAY = [1, 0.5, 0.25];
/** Quanto dura al massimo l'animazione di un quarto di giro (ms reali), anche se la mossa dopo tarda. */
const ANIMAZIONE = 140;

export function creaReplay(r: Registrazione): Replay {
  const p = player(1);
  const mosse = r.mosse.map(traduci);
  p.experimentalSetupAlg = [ORIENTAMENTO, traduciAlg(r.scramble)].filter(Boolean).join(" ");
  p.alg = mosse.join(" ");
  const orologio = h("div", { class: "replay-orologio" }, "0.00");
  const palco = h("div", { class: "palco" }, p, orologio);

  let da = 0, a = mosse.length;
  let velocita = 1;
  let trascorso = 0; // ms reali dall'inizio del tratto, già moltiplicati per la velocità
  let raf = 0;
  let ultimo = 0;
  let inCorso = false;

  const tastoPlay = h("button", { class: "tasto principale", "aria-label": t("avvia") }, icona("play"));
  const tastoVel = h("button", { class: "tasto testo", "aria-label": t("velocita") }, "1×");
  const comandi = h("div", { class: "comandi" },
    h("button", { class: "tasto", "aria-label": t("inizio"), onclick: () => { ferma(); trascorso = 0; void disegna(); } }, icona("inizio")),
    tastoPlay,
    tastoVel,
  );
  tastoPlay.addEventListener("click", () => (inCorso ? ferma() : parti()));
  tastoVel.addEventListener("click", () => {
    velocita = VELOCITA_REPLAY[(VELOCITA_REPLAY.indexOf(velocita) + 1) % VELOCITA_REPLAY.length]!;
    tastoVel.textContent = `${velocita}×`;
  });

  /** Inizio del tratto: la fine della fase prima (così si vede anche la pausa di riconoscimento). */
  const inizioReale = () => (da > 0 ? r.tempi[da - 1]! : r.tempi[0] ?? 0);
  const fineReale = () => (a > 0 ? r.tempi[a - 1]! + ANIMAZIONE : 0);

  async function disegna(): Promise<boolean> {
    const indexer = await p.experimentalModel.indexer.get();
    const ora = inizioReale() + trascorso;
    // l'ultima mossa del tratto già iniziata
    let k = da - 1;
    while (k + 1 < a && r.tempi[k + 1]! <= ora) k++;
    let ts: number;
    if (k < da) ts = da < mosse.length ? indexer.indexToMoveStartTimestamp(da as never) : 0;
    else {
      const prossima = k + 1 < mosse.length ? r.tempi[k + 1]! : Infinity;
      const durata = Math.max(1, Math.min(ANIMAZIONE, prossima - r.tempi[k]!));
      const avanzamento = Math.min(1, (ora - r.tempi[k]!) / durata);
      ts = indexer.indexToMoveStartTimestamp(k as never) + avanzamento * indexer.moveDuration(k as never);
    }
    p.experimentalModel.timestampRequest.set(ts as never);
    // l'orologio si ferma sull'ultima mossa vera: il margine dell'animazione serve solo a vederla finire
    const ultimaMossa = a > 0 ? r.tempi[a - 1]! : 0;
    orologio.textContent = formatta(Math.max(0, Math.min(ora, ultimaMossa) - inizioReale()));
    return ora >= fineReale();
  }

  function passo(adesso: number) {
    trascorso += (adesso - ultimo) * velocita;
    ultimo = adesso;
    void disegna().then((finito) => {
      if (!inCorso) return;
      if (finito) ferma();
      else raf = requestAnimationFrame(passo);
    });
  }

  function parti() {
    if (inCorso) return;
    if (inizioReale() + trascorso >= fineReale()) trascorso = 0;
    inCorso = true;
    tastoPlay.replaceChildren(icona("pausa"));
    tastoPlay.setAttribute("aria-label", t("pausa"));
    ultimo = performance.now();
    raf = requestAnimationFrame(passo);
  }

  function ferma() {
    inCorso = false;
    cancelAnimationFrame(raf);
    tastoPlay.replaceChildren(icona("play"));
    tastoPlay.setAttribute("aria-label", t("avvia"));
  }

  void disegna();

  return {
    palco,
    comandi,
    suona(nDa, nA) {
      ferma();
      da = nDa;
      a = nA;
      trascorso = 0;
      void disegna().then(parti);
    },
    chiudi() {
      ferma();
      void liberaContesti(p);
    },
  };
}
