/**
 * Da dove arrivano le mosse: il cubo GAN vero (Bluetooth) o il simulatore (tastiera e pulsanti,
 * per provare tutto senza cubo). Le pagine parlano solo con questa interfaccia.
 *
 * Tutte le mosse sono quarti di giro nella notazione del CUBO (bianco sopra, verde davanti):
 * la traduzione nel sistema dell'app la fanno analisi e vista (vedi notazione.ts).
 */
import type { KPattern, KPuzzle } from "cubing/kpuzzle";
import { traduci } from "./notazione.ts";
import { daStatoGan } from "./stato-gan.ts";

export interface EventoMossa {
  /** "R" o "R'" */
  mossa: string;
  /** performance.now() quando è arrivata */
  locale: number;
  /** orologio interno del cubo, se lo manda */
  cubo: number | null;
  /**
   * mossa persa e recuperata dopo (il GAN Gen3/Gen4 la richiede al cubo): arriva in ritardo,
   * quindi `locale` è l'istante di arrivo e non quello vero (vedi orologio.ts)
   */
  recuperata?: boolean;
}

/** Orientamento del cubo dal giroscopio: assi del cubo, +X rosso, +Y blu, +Z bianco. */
export interface Quaternione { x: number; y: number; z: number; w: number }

export interface Ascolto {
  mossa(e: EventoMossa): void;
  /** il cubo girato in mano (solo i cubi col giroscopio) */
  orientamento?(q: Quaternione): void;
  /** lo stato completo del cubo (all'inizio e quando lo chiedi), nel sistema del cubo */
  stato(p: KPattern): void;
  batteria(percento: number): void;
  chiuso(): void;
}

export interface Sorgente {
  readonly tipo: "gan" | "simulato";
  readonly nome: string;
  /** chiede lo stato completo: arriva con ascolto.stato */
  chiediStato(): void;
  /** il cubo è risolto in mano: lo si dice al cubo, che azzera quello che crede di sapere */
  azzera(): Promise<void>;
  chiudi(): Promise<void>;
}

/** Web Bluetooth c'è? (Chrome ed Edge sul computer, Chrome su Android, Bluefy su iPhone.) */
export function bluetoothDisponibile(): boolean {
  return typeof navigator !== "undefined" && "bluetooth" in navigator;
}

/**
 * Il MAC del cubo serve alla libreria per decifrare i messaggi. Se il browser non lo legge da
 * solo, lo chiede `chiediMac` (prima senza insistere, poi come ultima possibilità).
 */
export type ChiediMac = (nomeCubo: string, ultimaPossibilita: boolean) => Promise<string | null>;

export async function collegaGan(kp: KPuzzle, ascolto: Ascolto, chiediMac: ChiediMac): Promise<Sorgente> {
  // La libreria (con rxjs) si scarica solo qui: chi non usa il cubo non la paga.
  const { connectGanCube } = await import("gan-web-bluetooth");
  const conn = await connectGanCube((device, ultima) => chiediMac(device.name ?? "", !!ultima));
  // Ogni cambio di stato del cubo ha un numero (0-255, a giro). Uno stato completo vale solo se ha
  // il numero dell'ultima mossa arrivata: se è più avanti, ci sono mosse perse che la libreria sta
  // recuperando e che arriveranno dopo, e applicarle sopra lo stato nuovo le conterebbe due volte.
  let ultimoSerial: number | null = null;
  const iscrizione = conn.events$.subscribe((e) => {
    switch (e.type) {
      case "MOVE":
        ultimoSerial = e.serial;
        ascolto.mossa({
          mossa: e.move,
          locale: e.localTimestamp ?? performance.now(),
          cubo: e.cubeTimestamp,
          ...(e.localTimestamp === null ? { recuperata: true } : {}),
        });
        break;
      case "FACELETS": {
        // a 8 bit: le mosse recuperate la libreria le numera modulo 256
        if (ultimoSerial !== null && (e.serial & 0xff) !== (ultimoSerial & 0xff)) break;
        ultimoSerial = e.serial;
        const p = daStatoGan(kp, e.state);
        if (p) ascolto.stato(p);
        break;
      }
      case "BATTERY":
        ascolto.batteria(e.batteryLevel);
        break;
      case "GYRO":
        ascolto.orientamento?.(e.quaternion);
        break;
      case "DISCONNECT":
        ascolto.chiuso();
        break;
    }
  });
  // Una scrittura Bluetooth alla volta: Chrome rifiuta quelle sovrapposte («GATT operation already
  // in progress») e la richiesta andrebbe persa in silenzio.
  let coda: Promise<unknown> = Promise.resolve();
  const comando = (type: "REQUEST_FACELETS" | "REQUEST_BATTERY" | "REQUEST_RESET"): Promise<void> => {
    const fatto = coda.then(() => conn.sendCubeCommand({ type })).catch(() => undefined);
    coda = fatto;
    return fatto;
  };
  void comando("REQUEST_FACELETS");
  void comando("REQUEST_BATTERY");
  return {
    tipo: "gan",
    nome: conn.deviceName,
    chiediStato: () => void comando("REQUEST_FACELETS"),
    azzera: async () => {
      await comando("REQUEST_RESET");
      void comando("REQUEST_FACELETS");
    },
    chiudi: async () => {
      iscrizione.unsubscribe();
      await conn.disconnect().catch(() => undefined);
    },
  };
}

export interface Simulatore extends Sorgente {
  /** Una mossa come la vedi sullo schermo (giallo sopra): "R", "U'", "F2". */
  gira(mossaApp: string): void;
}

/** Il cubo finto: tiene il suo stato e manda le mosse come farebbe il GAN, senza orologio interno. */
export function creaSimulatore(kp: KPuzzle, ascolto: Ascolto): Simulatore {
  let stato = kp.defaultPattern();
  return {
    tipo: "simulato",
    nome: "Simulatore",
    gira(mossaApp) {
      const f = traduci(mossaApp[0]!);
      const quarti = mossaApp.includes("2") ? [f, f] : [mossaApp.endsWith("'") ? `${f}'` : f];
      for (const m of quarti) {
        stato = stato.applyMove(m);
        ascolto.mossa({ mossa: m, locale: performance.now(), cubo: null });
      }
    },
    chiediStato: () => queueMicrotask(() => ascolto.stato(stato)),
    azzera: async () => {
      stato = kp.defaultPattern();
      ascolto.stato(stato);
    },
    chiudi: async () => ascolto.chiuso(),
  };
}
