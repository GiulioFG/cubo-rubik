import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

/**
 * base "./": l'app funziona da qualunque cartella (GitHub Pages la mette in /<nome-repo>/).
 * Il service worker mette in cache TUTTO, compresi i pezzi di cubing.js caricati a richiesta
 * (il 3D è un modulo a parte): così in modalità aereo l'app apre e anima lo stesso.
 */
export default defineConfig({
  base: "./",
  // la data della build, mostrata in fondo alla home: dice quale versione si sta guardando
  define: { __COSTRUITA__: JSON.stringify(new Date().toISOString()) },
  build: {
    target: "es2022",
    // il motore 3D di cubing.js è un pezzo unico da ~500 kB: è previsto, non è un errore
    chunkSizeWarningLimit: 700,
    // Il risolutore di cubing.js (scramble, «Ho già mescolato») gira in un worker, che importa i
    // pezzi di cubing.js di cui ha bisogno. Due cose lo rompevano nella build (non in sviluppo):
    //  1. lasciato fare, il bundler fondeva moduli di cubing.js con quelli dell'app, e il worker
    //     finiva per caricare il codice dell'app, che cerca `document` e lì non c'è;
    //  2. gli import dinamici dentro cubing.js passavano dall'aiutante di Vite che precarica i file
    //     aggiungendo <link> alla pagina: di nuovo `document`.
    // Quindi: ogni file di cubing.js resta un pezzo a sé, come lo spezza cubing.js stesso, e dentro
    // cubing.js niente precaricamento.
    modulePreload: {
      resolveDependencies: (pezzo, dipendenze) => (pezzo.includes("cubing-") ? [] : dipendenze),
    },
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: (id) => {
                const m = /[\\/]node_modules[\\/]cubing[\\/]dist[\\/]lib[\\/]cubing[\\/](.+)\.js$/.exec(id);
                return m ? `cubing-${m[1]!.replace(/[\\/]/g, "-")}` : null;
              },
            },
          ],
        },
      },
    },
  },
  plugins: [
    VitePWA({
      // «prompt»: la versione nuova scaricata aspetta che l'app le dica di subentrare
      // (aggiornamenti.ts). Con «autoUpdate» e la registrazione fatta dall'app (injectRegister:
      // false) il plugin non la faceva mai subentrare: restava in attesa finché tutte le schede
      // non erano chiuse, cioè su iPhone quasi mai, e ricaricare non bastava.
      registerType: "prompt",
      injectRegister: false,
      manifest: {
        name: "Cubo · algoritmi",
        short_name: "Cubo",
        description: "Gli algoritmi per risolvere il cubo di Rubik, divisi per metodo e per passo, con il cubo 3D animato.",
        lang: "it",
        start_url: "./",
        scope: "./",
        display: "standalone",
        orientation: "portrait",
        background_color: "#000000",
        theme_color: "#000000",
        icons: [
          { src: "icone/icona-192.png", sizes: "192x192", type: "image/png" },
          { src: "icone/icona-512.png", sizes: "512x512", type: "image/png" },
          { src: "icone/icona-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,webmanifest}"],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
