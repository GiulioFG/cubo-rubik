import { creaRiproduttore } from "../componenti/riproduttore.ts";
import { h } from "../componenti/ui.ts";
import { TUTTI_I_CASI } from "../dati/indice-casi.ts";
import type { Caso, Insieme } from "../dati/tipi.ts";
import { stato } from "../stato.ts";
import { etichettaCaso } from "./step.ts";

const AMBITI: { id: string; nome: string; insiemi: Insieme[] }[] = [
  { id: "tutti", nome: "Tutti", insiemi: ["principiante", "eoll", "f2l", "oll", "pll"] },
  { id: "strati", nome: "Strati", insiemi: ["principiante"] },
  { id: "f2l", nome: "F2L", insiemi: ["f2l"] },
  { id: "oll", nome: "OLL", insiemi: ["oll", "eoll"] },
  { id: "pll", nome: "PLL", insiemi: ["pll"] },
];

// Restano fra un'apertura e l'altra della pagina (non fra un avvio e l'altro dell'app: non serve).
let ambito = "tutti";
let ancheImparati = false;
let ultimo: string | null = null;
const sessione = { fatti: 0, giusti: 0 };

/**
 * Sceglie il prossimo caso a scatole di Leitner: un caso in scatola 1 esce 16 volte più spesso
 * di uno in scatola 5. Mai lo stesso due volte di fila, se c'è un'alternativa.
 */
function prossimo(pool: Caso[]): Caso | null {
  if (!pool.length) return null;
  const candidati = pool.length > 1 ? pool.filter((c) => c.id !== ultimo) : pool;
  const pesi = candidati.map((c) => 2 ** (5 - stato.scatola(c.id)));
  let x = Math.random() * pesi.reduce((a, b) => a + b, 0);
  for (let i = 0; i < candidati.length; i++) {
    x -= pesi[i]!;
    if (x <= 0) return candidati[i]!;
  }
  return candidati.at(-1)!;
}

export function paginaRipasso(vista: HTMLElement): () => void {
  const r = creaRiproduttore();
  // Struttura fissa: la scheda con il cubo resta sempre nello stesso punto del DOM e cambia solo
  // il contenuto. Staccare e riattaccare il player gli farebbe nascere un secondo cubo.
  const filtri = h("div", { class: "chips", role: "group", "aria-label": "Cosa ripassare" });
  const conta = h("div", { class: "ripasso-conta", style: "margin-top:16px" });
  const vuoto = h("div", { class: "vuoto" });
  const dentro = h("div", { class: "dentro" });
  const scheda = h("div", { class: "scheda ripasso-scheda" }, r.palco, dentro);
  vista.append(
    h("div", { class: "pagina-alta" },
      h("h1", { class: "titolo-grande" }, "Ripasso"),
      h("p", { class: "sottotitolo" }, "Guarda il caso, ricorda l'algoritmo, poi controlla."),
    ),
    filtri,
    conta,
    vuoto,
    scheda,
  );

  function pool(): Caso[] {
    const insiemi = AMBITI.find((a) => a.id === ambito)!.insiemi;
    return TUTTI_I_CASI.filter((c) => insiemi.includes(c.insieme) && (stato.livello(c.id) === 1 || (ancheImparati && stato.livello(c.id) === 2)));
  }

  function disegna() {
    const casi = pool();
    filtri.replaceChildren(
      ...AMBITI.map((a) => h("button", { class: `chip${a.id === ambito ? " on" : ""}`, "aria-pressed": String(a.id === ambito), onclick: () => { ambito = a.id; disegna(); } }, a.nome)),
      h("button", { class: `chip${ancheImparati ? " on" : ""}`, "aria-pressed": String(ancheImparati), onclick: () => { ancheImparati = !ancheImparati; disegna(); } }, "+ imparati"),
    );

    const c = prossimo(casi);
    scheda.hidden = conta.hidden = !c;
    vuoto.hidden = !!c;
    if (!c) {
      vuoto.replaceChildren(
        h("strong", {}, "Niente da ripassare qui"),
        ancheImparati ? "Non hai casi in studio o imparati in questa sezione." : "Apri un caso e segnalo come «Sto imparando»: comparirà qui.",
      );
      return;
    }
    ultimo = c.id;
    const alg = c.algoritmi[Math.min(stato.preferito(c.id), c.algoritmi.length - 1)]!;
    const e = etichettaCaso(c);
    dentro.replaceChildren();

    const rivela = h("button", { class: "pulsante largo", onclick: () => {
      dentro.replaceChildren(
        h("div", { class: "intestazione-caso", style: "padding:0 0 8px" }, h("div", { class: "gruppo" }, c.gruppo), h("h2", {}, e.nome === c.nome ? c.nome : `${e.nome} · ${c.nome}`)),
        r.comandi,
        r.testo,
        h("div", { class: "risposte" },
          h("button", { class: "pulsante ambra", onclick: () => rispondi(false) }, "Non lo sapevo"),
          h("button", { class: "pulsante verde", onclick: () => rispondi(true) }, "Lo sapevo"),
        ),
      );
      r.play();
    } }, "Mostra l'algoritmo");
    dentro.append(h("p", { class: "nota", style: "margin:4px 0 14px;text-align:center" }, "Che caso è? Prova a eseguirlo a mente."), rivela);

    function rispondi(sapevo: boolean) {
      sessione.fatti++;
      if (sapevo) sessione.giusti++;
      stato.impostaScatola(c!.id, sapevo ? stato.scatola(c!.id) + 1 : 1);
      disegna();
    }

    conta.replaceChildren(
      h("span", {}, `${casi.length} ${casi.length === 1 ? "caso" : "casi"} in giro`),
      h("span", {}, sessione.fatti ? `Oggi: ${sessione.giusti}/${sessione.fatti} giusti` : ""),
    );
    void r.mostra(alg, c.colorazione);
  }

  disegna();
  return () => r.chiudi();
}
