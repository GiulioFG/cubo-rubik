/**
 * Il collegamento col cubo, con la libreria Bluetooth finta: il cubo che resta muto (MAC sbagliato),
 * quello che si stacca da solo per il rumore decifrato, gli stati in anticipo sulle mosse e una
 * connessione che arriva dopo che hai scelto il simulatore.
 */
import { Subject } from "rxjs";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { puzzle } from "../src/cubo/modello.ts";
import type { EventoSessione } from "../src/smart/sessione.ts";

type Evento = Record<string, unknown> & { type: string };
let collega: (prov: (d: { name: string }, ultima?: boolean) => Promise<string | null>) => Promise<unknown>;
vi.mock("gan-web-bluetooth", () => ({ connectGanCube: (p: never) => collega(p) }));

const { sessione, ATTESA_CUBO } = await import("../src/smart/sessione.ts");
const { stato } = await import("../src/stato.ts");

function cuboFinto(nome = "GAN-1") {
  const events$ = new Subject<Evento>();
  return {
    events$,
    deviceName: nome,
    sendCubeCommand: vi.fn(async () => undefined),
    disconnect: vi.fn(async () => { events$.next({ type: "DISCONNECT" }); }),
  };
}
const RISOLTO = { CP: [0, 1, 2, 3, 4, 5, 6, 7], CO: [0, 0, 0, 0, 0, 0, 0, 0], EP: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], EO: Array(12).fill(0) };
const mossa = (move: string, serial: number) => ({ type: "MOVE", move, serial, localTimestamp: 1000 + serial, cubeTimestamp: serial * 100 });

function registra(): EventoSessione["tipo"][] {
  const visti: EventoSessione["tipo"][] = [];
  sessione.ascolta((e) => visti.push(e.tipo));
  return visti;
}

beforeAll(async () => { await puzzle(); });
afterEach(async () => {
  vi.useRealTimers();
  await sessione.scollega();
});

describe("sessione del cubo smart", () => {
  it("cubo muto per ATTESA_CUBO: il MAC salvato si dimentica e si ripropone da correggere", async () => {
    stato.impostaMacCubo("GAN-1", "AB:12:CD:34:EF:56");
    const finto = cuboFinto();
    collega = async (prov) => { expect(await prov({ name: "GAN-1" }, false)).toBe("AB:12:CD:34:EF:56"); return finto; };
    const visti = registra();
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    await sessione.collegaGan(async (nome) => stato.macCubo(nome));
    vi.advanceTimersByTime(ATTESA_CUBO + 10);
    await Promise.resolve();
    expect(visti).toContain("muto");
    expect(stato.macCubo("GAN-1")).toBeNull();
    expect(sessione.macDaRivedere.get("GAN-1")).toBe("AB:12:CD:34:EF:56");
    expect(sessione.sorgente).toBeNull();
  });

  it("dopo un cubo muto, al collegamento dopo il MAC si chiede subito (senza fidarsi del browser)", async () => {
    // prima un collegamento che resta muto (si stacca senza aver detto niente)
    const muto = cuboFinto();
    collega = async (prov) => { await prov({ name: "GAN-1" }, false); return muto; };
    await sessione.collegaGan(async () => "AB:12:CD:34:EF:56");
    muto.events$.next({ type: "DISCONNECT" });
    const finto = cuboFinto();
    const chiesti: [string, boolean][] = [];
    collega = async (prov) => { await prov({ name: "GAN-1" }, false); return finto; };
    await sessione.collegaGan(async (nome, ultima) => { chiesti.push([nome, ultima]); return "AB:12:CD:34:EF:57"; });
    expect(chiesti).toEqual([["GAN-1", true]]);
    finto.events$.next({ type: "FACELETS", serial: 0, state: RISOLTO });
    expect(sessione.macDaRivedere.has("GAN-1")).toBe(false); // ha risposto: il MAC nuovo è buono
  });

  it("staccato da solo prima di uno stato leggibile (rumore col MAC sbagliato) vale come muto", async () => {
    stato.impostaMacCubo("GAN-2", "AB:12:CD:34:EF:58");
    const finto = cuboFinto("GAN-2");
    collega = async (prov) => { await prov({ name: "GAN-2" }, false); return finto; };
    const visti = registra();
    await sessione.collegaGan(async (nome) => stato.macCubo(nome));
    finto.events$.next(mossa("R", 3)); // rumore: non deve girare il cubo
    finto.events$.next({ type: "DISCONNECT" });
    expect(visti).not.toContain("mossa");
    expect(visti.slice(-2)).toEqual(["muto", "scollegato"]);
    expect(stato.macCubo("GAN-2")).toBeNull();
  });

  it("a metà attesa senza risposta si richiede lo stato, prima di dichiarare il cubo muto", async () => {
    const finto = cuboFinto("GAN-5");
    collega = async () => finto;
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    await sessione.collegaGan(async () => null);
    for (let i = 0; i < 20; i++) await Promise.resolve(); // si svuota la coda dei comandi iniziali
    const prima = finto.sendCubeCommand.mock.calls.length;
    expect(prima).toBe(2); // stato e batteria
    vi.advanceTimersByTime(ATTESA_CUBO / 2 + 10);
    for (let i = 0; i < 20; i++) await Promise.resolve();
    expect(finto.sendCubeCommand.mock.calls.length).toBe(prima + 1);
    finto.events$.next({ type: "FACELETS", serial: 0, state: RISOLTO }); // risponde: niente muto
    const visti = registra();
    vi.advanceTimersByTime(ATTESA_CUBO);
    expect(visti).not.toContain("muto");
    expect(sessione.sorgente).not.toBeNull();
  });

  it("uno stato col serial più avanti delle mosse si ignora: le mosse perse arrivano dopo", async () => {
    const kp = await puzzle();
    const finto = cuboFinto("GAN-3");
    collega = async () => finto;
    await sessione.collegaGan(async () => null);
    finto.events$.next({ type: "FACELETS", serial: 0, state: RISOLTO });
    finto.events$.next(mossa("R", 1));
    // uno stato col serial 2 mentre l'ultima mossa arrivata è la 1: si scarta (anche se dice «risolto»)
    finto.events$.next({ type: "FACELETS", serial: 2, state: RISOLTO });
    expect(sessione.cubo!.isIdentical(kp.defaultPattern().applyMove("R"))).toBe(true);
    finto.events$.next({ type: "MOVE", move: "U", serial: 2, localTimestamp: null, cubeTimestamp: null });
    expect(sessione.cubo!.isIdentical(kp.defaultPattern().applyAlg("R U"))).toBe(true);
  });

  it("una connessione che arriva dopo aver scelto il simulatore si chiude e non lo sostituisce", async () => {
    const finto = cuboFinto("GAN-4");
    let arriva!: (c: unknown) => void;
    collega = () => new Promise((ok) => (arriva = ok));
    const vero = sessione.collegaGan(async () => null);
    await new Promise((ok) => setTimeout(ok, 0));
    const sim = await sessione.avviaSimulatore();
    arriva(finto);
    await vero;
    expect(sessione.sorgente).toBe(sim);
    expect(finto.disconnect).toHaveBeenCalled();
  });
});
