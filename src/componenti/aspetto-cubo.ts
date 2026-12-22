/**
 * L'aspetto del cubo 3D in tutta l'app: un cubo stickerless come quelli veri (GAN e simili), con
 * pezzi neri arrotondati, tasselli colorati bombati e luci, al posto dei quadrati piatti di cubing.js.
 *
 * cubing.js non ha opzioni per questo: il cubo che crea si modifica dopo (forme e materiali dei
 * suoi pezzi). Due cose da sapere:
 * - three si importa dai file sorgente (three/src/...), gli stessi che usa cubing.js: una copia sola
 *   nel pacchetto finale e oggetti che il suo renderer riconosce;
 * - cubing.js cambia i materiali dei tasselli quando cambia la colorazione (pezzi grigi per OLL,
 *   PLL...). Ogni tassello quindi intercetta il materiale che riceve e lo sostituisce con la sua
 *   versione «illuminata», dello stesso colore o, per i sei colori del cubo, di quelli più accesi.
 *
 * Il renderer di cubing.js scrive i colori senza correzione gamma: per questo i colori passano da
 * convertLinearToSRGB, come fa cubing.js stesso.
 */
import type { TwistyPlayer } from "cubing/twisty";
import { FrontSide, BackSide } from "three/src/constants.js";
import type { BufferGeometry } from "three/src/core/BufferGeometry.js";
import { Shape } from "three/src/extras/core/Shape.js";
import { BoxGeometry } from "three/src/geometries/BoxGeometry.js";
import { ExtrudeGeometry } from "three/src/geometries/ExtrudeGeometry.js";
import { AmbientLight } from "three/src/lights/AmbientLight.js";
import { DirectionalLight } from "three/src/lights/DirectionalLight.js";
import type { Material } from "three/src/materials/Material.js";
import type { MeshBasicMaterial } from "three/src/materials/MeshBasicMaterial.js";
import { MeshStandardMaterial } from "three/src/materials/MeshStandardMaterial.js";
import { Color } from "three/src/math/Color.js";
import { Vector3 } from "three/src/math/Vector3.js";
import type { Object3D } from "three/src/core/Object3D.js";
import { Group } from "three/src/objects/Group.js";
import type { Mesh } from "three/src/objects/Mesh.js";

/** I colori di cubing.js (U L F R B D) e i nostri, più accesi, come la plastica di uno stickerless. */
const COLORI: [cubing: number, cubingScuro: number, nostro: number][] = [
  [0xffffff, 0xdddddd, 0xffffff], // bianco
  [0xff9900, 0x885500, 0xff6a00], // arancione
  [0x00ff00, 0x008800, 0x00d43a], // verde
  [0xff0000, 0x660000, 0xff1020], // rosso
  [0x2266ff, 0x113388, 0x0a5cff], // blu
  [0xffff00, 0x888800, 0xffe100], // giallo
];

const comeCubing = (hex: number) => new Color(hex).convertLinearToSRGB();

/** Colore di un materiale di cubing.js → colore da usare (e se è uno dei sei del cubo). */
export function coloreNuovo(c: Color): { colore: Color; vivo: boolean } {
  for (const [orig, scuro, nostro] of COLORI) {
    if (comeCubing(orig).equals(c)) return { colore: comeCubing(nostro), vivo: true };
    if (comeCubing(scuro).equals(c)) return { colore: comeCubing(nostro).multiplyScalar(0.5), vivo: false };
  }
  return { colore: c.clone(), vivo: false };
}

const materiali = new WeakMap<Material, Material>();

/** La versione illuminata (e coi colori nuovi) di un materiale dei tasselli di cubing.js. */
function materialeNuovo(m: Material): Material {
  let n = materiali.get(m);
  if (n) return n;
  const base = m as MeshBasicMaterial;
  if (!base.visible || base.side === BackSide || !base.color) {
    n = m; // invisibili e tasselli «fantasma»: come sono
  } else {
    const { colore, vivo } = coloreNuovo(base.color);
    n = new MeshStandardMaterial({
      color: colore,
      // un po' di luce propria: i colori restano accesi anche sulle facce in ombra
      emissive: colore.clone().multiplyScalar(vivo ? 0.3 : 0.12),
      roughness: 0.22,
      metalness: 0,
      transparent: base.transparent,
      opacity: base.opacity,
      side: FrontSide,
    });
  }
  materiali.set(m, n);
  return n;
}

let corpo: MeshStandardMaterial | null = null;
let formaPezzo: BufferGeometry | null = null;
let formaTassello: BufferGeometry | null = null;

/**
 * Un cubo di lato 1 con spigoli arrotondati. Si parte da un cubo suddiviso in 2·passi+1 strisce per
 * lato: `passi` strisce sottili sul bordo (dove si curva) e una sola in mezzo (che resta piatta).
 * Ogni vertice va poi a distanza `raggio` dal punto più vicino del cubo interno: piatto sulle
 * facce, quarto di cilindro sugli spigoli, ottavo di sfera sugli angoli. La normale è la
 * direzione da quel punto al vertice: esatta, senza le sfaccettature delle normali calcolate.
 */
function cuboArrotondato(raggio: number, passi: number): BufferGeometry {
  const n = 2 * passi + 1;
  const g = new BoxGeometry(1, 1, 1, n, n, n);
  const pos = g.attributes.position!;
  const nor = g.attributes.normal!;
  const interno = 0.5 - raggio;
  // i primi e gli ultimi `passi` gradini coprono la curva, distanziati in modo che sull'arco
  // proiettato siano a passo d'angolo costante
  const sposta = (x: number) => {
    const j = Math.round((x + 0.5) * n);
    if (j <= passi) return -0.5 + raggio * (1 - Math.tan((Math.PI / 4) * (1 - j / passi)));
    if (j >= n - passi) return 0.5 - raggio * (1 - Math.tan((Math.PI / 4) * (1 - (n - j) / passi)));
    return x;
  };
  const v = new Vector3(), c = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    v.set(sposta(v.x), sposta(v.y), sposta(v.z));
    c.set(Math.max(-interno, Math.min(interno, v.x)), Math.max(-interno, Math.min(interno, v.y)), Math.max(-interno, Math.min(interno, v.z)));
    v.sub(c).setLength(raggio); // mai nullo: le facce stanno a 0.5, il cubo interno a 0.5 - raggio
    nor.setXYZ(i, v.x / raggio, v.y / raggio, v.z / raggio);
    v.add(c);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/**
 * Un tassello: un quadrato con gli angoli tondi e il bordo appena smussato, quasi a filo del pezzo
 * come la plastica colorata di uno stickerless. Largo 1 (cubing.js lo rimpicciolisce col suo
 * faceletScale), appoggiato su z = 0, verso l'esterno.
 */
function tassello(): BufferGeometry {
  const smusso = 0.03, spessore = 0.008, raggio = 0.15;
  const m = 0.5 - smusso; // il bordo smussato aggiunge `smusso` tutt'intorno
  const r = raggio - smusso;
  const s = new Shape();
  s.moveTo(-m + r, -m);
  s.lineTo(m - r, -m);
  s.quadraticCurveTo(m, -m, m, -m + r);
  s.lineTo(m, m - r);
  s.quadraticCurveTo(m, m, m - r, m);
  s.lineTo(-m + r, m);
  s.quadraticCurveTo(-m, m, -m, m - r);
  s.lineTo(-m, -m + r);
  s.quadraticCurveTo(-m, -m, -m + r, -m);
  const g = new ExtrudeGeometry(s, {
    depth: 0.002, bevelEnabled: true, bevelThickness: spessore, bevelSize: smusso, bevelSegments: 3, curveSegments: 6,
  });
  // Un po' affondato nel pezzo: sporge di pochi millesimi e, verso gli spigoli arrotondati, non
  // resta sospeso nel vuoto.
  g.translate(0, 0, spessore - AFFONDO);
  return g;
}

/** Quanto il tassello entra nel pezzo (cubing.js lo appoggia appena sopra la faccia). */
const AFFONDO = 0.015;

/** Dimensione dei tasselli rispetto al pezzo: quasi tutta la faccia, con un filo di nero fra l'uno e l'altro. */
const DIMENSIONE_TASSELLO = 0.92;

interface Cube3DInterno extends Object3D {
  experimentalHintStickerMeshes?: Object3D[];
  scheduleRenderCallback?(): void;
}

/** Rifà il cubo di un player con l'aspetto nuovo. Si può chiamare più volte: lavora una volta sola. */
export async function abbellisci(p: TwistyPlayer): Promise<void> {
  // Dal player, non dal cubo: cubing.js la riapplica ogni volta che ricrea la vista.
  p.experimentalFaceletScale = DIMENSIONE_TASSELLO;
  let cubo: Cube3DInterno;
  try {
    cubo = (await p.experimentalCurrentThreeJSPuzzleObject()) as unknown as Cube3DInterno;
  } catch {
    return; // nessuna vista 3D (o player chiuso prima): resta com'è
  }
  if (cubo.userData.abbellito) return;
  cubo.userData.abbellito = true;

  corpo ??= new MeshStandardMaterial({ color: comeCubing(0x161618), roughness: 0.55, metalness: 0 });
  formaPezzo ??= cuboArrotondato(0.08, 6);
  formaTassello ??= tassello();

  const fantasmi = new Set(cubo.experimentalHintStickerMeshes ?? []);
  for (const pezzo of cubo.children) {
    for (const figlio of pezzo.children) {
      const mesh = figlio as Mesh;
      if (!(mesh as { isMesh?: boolean }).isMesh) continue;
      try {
        if (mesh.geometry.type === "BoxGeometry") {
          mesh.geometry = formaPezzo;
          mesh.material = corpo;
          continue;
        }
        const mat = mesh.material as Material;
        // tasselli fantasma (hintFacelets): restano quadrati piatti
        if (fantasmi.has(mesh) || (mat as MeshBasicMaterial).side === BackSide) continue;
        mesh.geometry = formaTassello;
        // Da qui ogni materiale assegnato da cubing.js passa dalla sua versione illuminata.
        let attuale = materialeNuovo(mat);
        Object.defineProperty(mesh, "material", {
          configurable: true,
          get: () => attuale,
          set: (m: Material) => { attuale = materialeNuovo(m); },
        });
      } catch {
        // un pezzo che non ha la forma attesa (altra versione di cubing.js): resta com'è
      }
    }
  }

  // Luci legate al cubo: girando la vista resta illuminato allo stesso modo, come un oggetto vero.
  // Stanno in un gruppo a parte (userData.luci): quando è il cubo a girare su se stesso (il
  // giroscopio del cubo smart) il gruppo gira al contrario e la luce resta ferma.
  const luci = new Group();
  luci.quaternion.copy(cubo.quaternion).invert();
  const chiave = new DirectionalLight(0xffffff, 2.6);
  chiave.position.set(2, 5, 4);
  const lato = new DirectionalLight(0xffffff, 1.2);
  lato.position.set(5, 0, 1);
  const dietro = new DirectionalLight(0xffffff, 0.6);
  dietro.position.set(-4, -3, -4);
  luci.add(new AmbientLight(0xffffff, 1.05), chiave, lato, dietro);
  cubo.add(luci);
  cubo.userData.luci = luci;
  cubo.scheduleRenderCallback?.();
}
