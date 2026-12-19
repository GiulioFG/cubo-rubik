/**
 * L'analisi di una risoluzione fatta sul cubo smart (o dell'esempio): tempo, mosse, velocità,
 * il replay a velocità reale (tutta o una fase alla volta), le fasi con i casi riconosciuti e
 * l'algoritmo usato, e come migliorare.
 *
 * Rotte: #/smart/r/<quando>  ·  #/smart/esempio
 */
import { creaReplay } from "../componenti/cubo-smart.ts";
import { barra, h, osservaTitolo } from "../componenti/ui.ts";
import { puzzle } from "../cubo/modello.ts";
import { CASI } from "../dati/indice-casi.ts";
import { t } from "../i18n.ts";
import { stato } from "../stato.ts";
import { formatta } from "../tempi.ts";
import type { Analisi, Fase, Registrazione, Riconosciuto } from "../smart/analisi.ts";
import { analisiDi, analisiDiTutte, indirizzoCaso, nomeDelCaso, registrazioneDi } from "../smart/archivio.ts";
import { consigli, type Consiglio, type FaseCfop } from "../smart/consigli.ts";
import { analizza } from "../smart/analisi.ts";
import { risoluzioneDemo } from "../smart/demo.ts";
import { statistiche } from "../smart/statistiche.ts";
import { barraFasi } from "./smart.ts";

/** Secondi troncati, come il cronometro (4.149 s è 4.14): così schede e orologio del replay coincidono. */
const sec = (ms: number, cifre = 2) => (Math.floor(Math.max(0, ms) / 10 ** (3 - cifre)) / 10 ** cifre).toFixed(cifre);

function nomeFase(f: Fase): string {
  switch (f.tipo) {
    case "croce": return t("faseCroce");
    case "coppia": return t("faseCoppia", f.n!);
    case "oll": return t("faseOll");
    case "pll": return t("fasePll");
  }
}

function nomeFaseCfop(f: FaseCfop, dentro = false): string {
  if (f === "croce") return dentro ? t("laCroce") : t("faseCroce");
  if (f === "f2l") return dentro ? t("leCoppie") : t("faseF2l");
  return f === "oll" ? t("faseOll") : t("fasePll");
}

/** «Principale», «Variante 1», «Mia 2»: come si chiama nella pagina del caso l'algoritmo usato. */
function nomeAlgoritmo(r: Riconosciuto): string {
  const c = CASI.get(r.caso)!;
  const i = r.usato!;
  if (i === 0) return t("principale");
  return i < c.algoritmi.length ? t("variante", i) : t("mia", i - c.algoritmi.length + 1);
}

function linkCaso(id: string): HTMLElement {
  const href = indirizzoCaso(id);
  return href ? h("a", { href }, nomeDelCaso(id)) : h("span", {}, nomeDelCaso(id));
}

function testoConsiglio(c: Consiglio): string {
  switch (c.tipo) {
    case "croceLunga": return t("c_croceLunga", c.mosse, c.ottimale, c.soluzione);
    case "pausaCoppia": return t("c_pausaCoppia", c.n, sec(c.ms, 1));
    case "coppiaLunga": return t("c_coppiaLunga", c.n, nomeDelCaso(c.caso), c.mosse, c.migliore, c.mosseMigliore);
    case "coppiaIncastrata": return t("c_coppiaIncastrata", c.n);
    case "dueLook": return t("c_dueLook", nomeFaseCfop(c.fase), nomeDelCaso(c.caso));
    case "algLungo": return t("c_algLungo", nomeFaseCfop(c.fase), nomeDelCaso(c.caso), c.mosse, c.migliore, c.mosseMigliore);
    case "riconoscimentoLento": return t("c_riconoscimentoLento", nomeFaseCfop(c.fase), c.caso ? nomeDelCaso(c.caso) : "", sec(c.ms, 1));
    case "pauseDentro": return t("c_pauseDentro", nomeFaseCfop(c.fase, true), sec(c.ms, 1));
    case "sprecati": return t("c_sprecati", c.n);
    case "sopraMedia": return t("c_sopraMedia", nomeFaseCfop(c.fase), sec(c.ms), sec(c.media));
  }
}

export function paginaRisoluzione(vista: HTMLElement, chi: string): (() => void) | void {
  const esempio = chi === "esempio";
  const salvata = esempio ? undefined : stato.risoluzioneSmart(Number(chi));
  if (!esempio && !salvata) return void (location.hash = "#/smart");

  const reg: Registrazione = salvata ? registrazioneDi(salvata) : risoluzioneDemo();
  let chiusa = false;
  const pulizie: (() => void)[] = [];

  const barraEl = barra(t("analisi"), { testo: t("smart"), href: "#/smart" });
  const titolo = h("h2", { class: "smart-grande" }, formatta(reg.tempi.at(-1) ?? 0));
  vista.append(barraEl, h("div", { class: "intestazione-caso" },
    h("div", { class: "gruppo" }, esempio ? t("esempio") : new Date(salvata!.d).toLocaleString(t("locale"), { dateStyle: "medium", timeStyle: "short" })),
    titolo,
  ));
  pulizie.push(osservaTitolo(barraEl, titolo));
  const corpo = h("div", { class: "smart-analisi" });
  vista.append(corpo);

  void (async () => {
    const kp = await puzzle();
    if (chiusa) return;
    const a: Analisi = salvata ? analisiDi(kp, salvata) : analizza(kp, reg);

    // Le tue medie, dalle altre risoluzioni (servono almeno tre per dire «sopra la media»).
    const altre = stato.risoluzioniSmart().filter((r) => r.d !== salvata?.d).slice(-50);
    const medie = altre.length >= 3 ? statistiche([...(await analisiDiTutte(altre, () => chiusa)).values()]).medie : {};
    if (chiusa) return;
    disegna(a, consigli(a, medie));
  })();

  function disegna(a: Analisi, cs: Consiglio[]) {
    const replay = creaReplay(reg);
    pulizie.push(() => replay.chiudi());

    // --- numeri in alto ---
    const testa = h("div", { class: "smart-numeri" },
      h("div", { class: "smart-numero" }, h("small", {}, t("mosseMedie")), h("b", {}, String(a.mosse))),
      h("div", { class: "smart-numero" }, h("small", {}, t("mosseAlSecondo")), h("b", {}, a.tps.toFixed(1))),
    );

    // --- scelta del tratto da rivedere ---
    const chips = h("div", { class: "chips smart-chips" });
    const scelte: { nome: string; da: number; a: number }[] = [{ nome: t("tutta"), da: 0, a: reg.mosse.length }];
    for (const f of a.fasi) if (!f.saltata) scelte.push({ nome: nomeFase(f), da: f.da, a: f.a });
    let scelta = 0;
    const disegnaChips = () => chips.replaceChildren(...scelte.map((s, i) =>
      h("button", { class: `chip${i === scelta ? " on" : ""}`, onclick: () => scegli(i) }, s.nome)));
    const scegli = (i: number) => {
      scelta = i;
      disegnaChips();
      replay.suona(scelte[i]!.da, scelte[i]!.a);
    };
    disegnaChips();

    // --- le fasi ---
    const schede = a.fasi.map((f) => schedaFase(f, a, () => {
      const i = scelte.findIndex((s) => s.da === f.da && s.a === f.a);
      if (i >= 0) {
        scegli(i);
        replay.palco.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }));

    // --- consigli ---
    const listaConsigli = cs.length
      ? cs.map((c) => {
        const caso = "caso" in c && c.caso ? indirizzoCaso(c.caso) : null;
        return h("div", { class: "smart-consiglio" },
          h("p", {}, testoConsiglio(c)),
          h("div", { class: "smart-consiglio-piede" },
            h("span", { class: "smart-risparmio" }, t("risparmio", sec(c.risparmio, 1))),
            caso ? h("a", { href: caso }, t("apriCaso")) : null,
          ),
        );
      })
      : [h("p", { class: "smart-nota" }, t("nienteDaSegnalare"))];

    corpo.replaceChildren(
      ...(esempio ? [h("p", { class: "smart-nota" }, t("esempioNota"))] : []),
      ...(!a.completa ? [h("p", { class: "smart-avviso" }, t("incompleta"))] : []),
      testa,
      barraFasi(a),
      replay.palco,
      replay.comandi,
      chips,
      h("h2", { class: "etichetta-sezione" }, t("comeMigliorare")),
      h("div", { class: "scheda smart-scheda" }, ...listaConsigli),
      h("h2", { class: "etichetta-sezione" }, t("leFasi")),
      ...schede,
      h("h2", { class: "etichetta-sezione" }, t("scramble")),
      h("div", { class: "scheda smart-scheda" }, h("code", { class: "smart-mosse" }, reg.scramble), h("p", { class: "smart-nota" }, t("mescolaNota").split(".")[0] + ".")),
      ...(salvata ? [h("button", {
        class: "pulsante secondario largo smart-elimina", onclick: () => {
          if (!confirm(t("confermaEliminaRisoluzione"))) return;
          stato.eliminaRisoluzioneSmart(salvata.d);
          location.hash = "#/smart";
        },
      }, t("eliminaRisoluzione"))] : []),
    );
  }

  function schedaFase(f: Fase, a: Analisi, rivedi: () => void): HTMLElement {
    const durata = f.fine - f.inizio;
    const quota = a.totale ? (100 * durata) / a.totale : 0;
    const quotaPausa = durata ? (100 * f.riconoscimento) / durata : 0;
    const titolo = [nomeFase(f), f.slot ? t(`slot_${f.slot}` as "slot_FR") : ""].filter(Boolean).join(" · ");

    const righe: (Node | null)[] = [];
    if (f.saltata) righe.push(h("p", { class: "smart-nota" }, f.tipo === "coppia" ? t("conLaPrecedente") : t("saltata")));
    else {
      righe.push(h("p", { class: "smart-dettagli" },
        [f.riconoscimento ? t("pausaPrima", sec(f.riconoscimento)) : "", t("mosse", f.mosse), t("mosseSecondo", f.tps.toFixed(1))].filter(Boolean).join(" · ")));
      if (f.tipo === "croce") {
        righe.push(h("p", { class: "smart-dettagli" }, t("croceOttimale", a.croce.ottimale || "—", a.croce.lunghezzaOttimale)));
      }
      if (f.incastrata) righe.push(h("p", { class: "smart-avviso" }, t("incastrata")));
      if (f.caso) {
        righe.push(h("p", { class: "smart-caso-riga" }, linkCaso(f.caso.caso), f.look === 2 ? h("span", { class: "smart-etichetta" }, t("inDueLook")) : null));
        if (f.look === 2 && f.parti) {
          for (const p of f.parti) righe.push(h("p", { class: "smart-dettagli" }, "→ ", linkCaso(p.caso), " · ", p.usato !== null ? t("usato", nomeAlgoritmo(p)) : t("sequenzaTua", p.mosse)));
        } else {
          righe.push(h("p", { class: "smart-dettagli" }, f.caso.usato !== null ? t("usato", nomeAlgoritmo(f.caso)) : t("sequenzaTua", f.caso.mosse)));
          if (f.caso.usato === null && f.caso.migliore.mosse < f.caso.mosse) righe.push(h("p", { class: "smart-dettagli" }, t("piuCorto", f.caso.migliore.testo, f.caso.migliore.mosse)));
        }
      } else if (f.tipo !== "croce" && !f.incastrata) righe.push(h("p", { class: "smart-dettagli" }, t("nonRiconosciuto")));
      righe.push(h("code", { class: "smart-mosse" }, f.testo));
    }

    return h("div", { class: `scheda smart-scheda smart-fase-scheda f-${f.tipo === "coppia" ? "f2l" : f.tipo}` },
      h("div", { class: "smart-fase-testa" }, h("b", {}, titolo), h("span", { class: "smart-fase-tempo" }, f.saltata ? "—" : `${sec(durata)} s`)),
      h("div", { class: "smart-fase-barra" }, h("i", { style: `width:${quota}%` }, h("u", { style: `width:${quotaPausa}%` }))),
      ...righe,
      f.saltata ? null : h("button", { class: "pulsante secondario piccolo", onclick: rivedi }, t("rivediFase")),
    );
  }

  return () => {
    chiusa = true;
    for (const p of pulizie) p();
  };
}
