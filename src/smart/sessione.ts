/**
 * Il collegamento con il cubo vive qui, fuori dalle pagine: passando dall'analisi alla pagina del
 * cubo e ritorno il Bluetooth resta su. Le pagine si iscrivono agli eventi e si staccano uscendo.
 *
 * Tiene anche lo stato del cubo (nel sistema del cubo, bianco sopra) aggiornato mossa per mossa;
 * quando il cubo manda il suo stato completo e non coincide (una mossa persa), vince il cubo.
 */
import type { KPattern, KPuzzle } from "cubing/kpuzzle";
import { puzzle } from "../cubo/modello.ts";
import { stato } from "../stato.ts";
import { collegaGan, creaSimulatore, type Ascolto, type Quaternione, type ChiediMac, type EventoMossa, type Simulatore, type Sorgente } from "./sorgente.ts";
import { stessoCubo } from "./stato-gan.ts";

export type EventoSessione =
  | { tipo: "mossa"; e: EventoMossa }
  | { tipo: "stato" }
  | { tipo: "batteria" }
  /** il cubo è stato girato in mano (giroscopio): l'orientamento è in `sessione.orientamento` */
  | { tipo: "orientamento" }
  | { tipo: "collegato" }
  /** collegato, ma dal cubo non arriva niente di leggibile: quasi sempre il MAC è sbagliato */
  | { tipo: "muto"; nome: string }
  | { tipo: "scollegato"; inatteso: boolean };

/** Quanto aspettare il primo stato leggibile del cubo prima di dichiararlo muto. */
export const ATTESA_CUBO = 4000;

type Ascoltatore = (e: EventoSessione) => void;

class Sessione {
  sorgente: Sorgente | null = null;
  batteria: number | null = null;
  kp: KPuzzle | null = null;
  /** il cubo come lo vede il cubo: bianco sopra, verde davanti */
  cubo: KPattern | null = null;
  /** ultimo orientamento dal giroscopio (null se il cubo non ce l'ha) */
  orientamento: Quaternione | null = null;
  private ascoltatori = new Set<Ascoltatore>();
  /** chiude l'ascolto della connessione attuale (una volta sola) */
  private chiudiAscolto: ((inatteso: boolean) => void) | null = null;
  /** cresce a ogni collegamento chiesto: una connessione che arriva dopo un'altra richiesta si butta */
  private generazione = 0;
  /** MAC che non hanno funzionato, per nome del cubo: il dialogo li ripropone da correggere */
  readonly macDaRivedere = new Map<string, string>();
  /** cubi rimasti muti: al prossimo collegamento il MAC si chiede subito, senza fidarsi del browser */
  private daRichiedere = new Set<string>();

  ascolta(fn: Ascoltatore): () => void {
    this.ascoltatori.add(fn);
    return () => this.ascoltatori.delete(fn);
  }

  private manda(e: EventoSessione): void {
    for (const fn of [...this.ascoltatori]) fn(e);
  }

  /**
   * Gli ascoltatori di UNA connessione: chiusa quella, i suoi eventi in ritardo (il DISCONNECT del
   * Bluetooth arriva quando vuole) non toccano più niente, neanche una connessione nuova.
   */
  private ascolto(gan?: { muto: () => void; risponde: () => void }) {
    let viva = true;
    // Col GAN, finché non arriva uno stato leggibile mosse e batteria non si credono: con il MAC
    // sbagliato i messaggi decifrati sono rumore, che farebbe girare il cubo a caso.
    let sentito = !gan;
    const chiudi = (inatteso: boolean) => {
      if (!viva) return;
      // Staccato da solo prima di dire qualcosa di sensato: col MAC sbagliato il rumore decifrato
      // può sembrare un comando di spegnimento. È lo stesso caso del cubo muto.
      if (gan && inatteso && !sentito) gan.muto();
      viva = false;
      this.sorgente = null;
      this.batteria = null;
      this.orientamento = null;
      this.chiudiAscolto = null;
      this.manda({ tipo: "scollegato", inatteso });
    };
    this.chiudiAscolto = chiudi;
    return {
      /** il cubo ha mandato almeno uno stato leggibile (con il MAC sbagliato non succede) */
      sentito: () => sentito,
      viva: () => viva,
      mossa: (e: EventoMossa) => {
        if (!viva || !sentito || !this.cubo) return;
        this.cubo = this.cubo.applyMove(e.mossa);
        this.manda({ tipo: "mossa", e });
      },
      stato: (p: KPattern) => {
        if (!viva) return;
        if (!sentito) {
          sentito = true;
          gan?.risponde();
        }
        if (this.cubo && stessoCubo(this.cubo, p)) return;
        this.cubo = p;
        this.manda({ tipo: "stato" });
      },
      orientamento: (q: Quaternione) => {
        if (!viva || !sentito) return;
        this.orientamento = q;
        this.manda({ tipo: "orientamento" });
      },
      batteria: (b: number) => {
        if (!viva || !sentito) return;
        this.batteria = b;
        this.manda({ tipo: "batteria" });
      },
      chiuso: () => chiudi(true),
    };
  }

  async collegaGan(chiediMac: ChiediMac): Promise<void> {
    const mia = ++this.generazione;
    await this.scollega();
    this.kp ??= await puzzle();
    if (mia !== this.generazione) return;
    const kp = this.kp;
    // L'ascolto si crea solo a connessione fatta: fino ad allora resta valida quella di prima (nessuna).
    // Il primo stato del cubo può arrivare in quel momento: si tiene da parte.
    let ascolto: ReturnType<Sessione["ascolto"]> | null = null;
    let primoStato: KPattern | null = null;
    const inAttesa: Ascolto = {
      mossa: (e) => ascolto?.mossa(e),
      stato: (p) => (ascolto ? ascolto.stato(p) : (primoStato = p)),
      batteria: (b) => ascolto?.batteria(b),
      orientamento: (q) => ascolto?.orientamento(q),
      chiuso: () => ascolto?.chiuso(),
    };
    // Il nome con cui si salva il MAC è quello che vede chiediMac (il nome del dispositivo).
    let nomeMac = "";
    let chiestoPrima = false;
    const chiedi: ChiediMac = (nome, ultima) => {
      nomeMac = nome;
      if (!ultima && this.daRichiedere.has(nome)) {
        chiestoPrima = true;
        return chiediMac(nome, true);
      }
      // già chiesto (e annullato) al primo giro: non si ripropone il dialogo una seconda volta
      if (ultima && chiestoPrima) return Promise.resolve(null);
      return chiediMac(nome, ultima);
    };
    const sorgente = await collegaGan(kp, inAttesa, chiedi);
    if (mia !== this.generazione) {
      // nel frattempo è stato chiesto altro (il simulatore, un altro collegamento): questa non serve
      await sorgente.chiudi();
      return;
    }
    this.cubo = kp.defaultPattern();
    let muto = false;
    const questo = this.ascolto({
      muto: () => {
        if (muto) return;
        muto = true;
        const vecchio = stato.macCubo(nomeMac);
        if (vecchio) this.macDaRivedere.set(nomeMac, vecchio);
        stato.dimenticaMacCubo(nomeMac);
        this.daRichiedere.add(nomeMac);
        this.manda({ tipo: "muto", nome: nomeMac });
      },
      risponde: () => this.siFunziona(nomeMac),
    });
    ascolto = questo;
    this.sorgente = sorgente;
    this.manda({ tipo: "collegato" });
    if (primoStato) questo.stato(primoStato);
    // A metà attesa si richiede lo stato: il primo può essere stato scartato (una faccia girata
    // proprio mentre si collegava) e non va scambiato per un MAC sbagliato.
    setTimeout(() => {
      if (questo.viva() && !questo.sentito()) sorgente.chiediStato();
    }, ATTESA_CUBO / 2);
    setTimeout(() => {
      if (!questo.viva() || questo.sentito()) return;
      ascolto?.chiuso(); // passa da muto() e poi chiude come un distacco
      void sorgente.chiudi();
    }, ATTESA_CUBO);
  }

  /** Il cubo risponde: il MAC usato è buono, niente più da rivedere. */
  private siFunziona(nome: string): void {
    this.macDaRivedere.delete(nome);
    this.daRichiedere.delete(nome);
  }

  async avviaSimulatore(): Promise<Simulatore | null> {
    const mia = ++this.generazione;
    await this.scollega();
    this.kp ??= await puzzle();
    if (mia !== this.generazione) return null; // nel frattempo è stato chiesto il cubo vero
    this.cubo = this.kp.defaultPattern();
    const s = creaSimulatore(this.kp, this.ascolto());
    this.sorgente = s;
    this.manda({ tipo: "collegato" });
    return s;
  }

  get simulatore(): Simulatore | null {
    return this.sorgente?.tipo === "simulato" ? (this.sorgente as Simulatore) : null;
  }

  async scollega(): Promise<void> {
    const sorgente = this.sorgente;
    const chiudi = this.chiudiAscolto;
    if (!sorgente) return;
    chiudi?.(false); // prima di tutto: il DISCONNECT che arriverà non è «inatteso»
    await sorgente.chiudi();
  }

  /** Il cubo in mano è risolto: si riallinea tutto a «risolto». */
  async azzera(): Promise<void> {
    if (!this.kp || !this.sorgente) return;
    this.cubo = this.kp.defaultPattern();
    await this.sorgente.azzera();
    this.manda({ tipo: "stato" });
  }
}

export const sessione = new Sessione();
