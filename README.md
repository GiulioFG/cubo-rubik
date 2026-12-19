# Cubo · algoritmi

Web app (PWA) per iPhone: gli algoritmi per risolvere il cubo di Rubik divisi per metodo e per
passo — a strati (principiante), CFOP a 2 look, CFOP completo — con un cubo 3D che esegue ogni
algoritmo. Si installa da Safari con «Condividi → Aggiungi alla schermata Home» e funziona offline.

Convenzione: **giallo sopra, verde davanti**, bianco sotto.

## Comandi

```bash
npm install
npm run dev        # sviluppo (http://localhost:5173, anche da telefono sulla stessa rete)
npm test           # 288 controlli: algoritmi, traduzioni, analisi del cubo smart
npm run build      # build in dist/ (tsc + vite + service worker)
npm run preview    # serve dist/ per provarla come in produzione
```

## Da dove vengono gli algoritmi, e chi li controlla

- `src/dati/oll.ts`, `pll.ts`, `principiante.ts`, `duelook.ts`: scritti a mano.
- `src/dati/f2l.ts`: **generato** da `node strumenti/genera-f2l.ts` (prova ~180.000 sequenze di
  trigger reali e sceglie la più corta per ognuno dei 41 casi). Non modificarlo a mano.
- `test/`: ogni algoritmo viene eseguito sul modello di cubing.js — lo stesso motore che anima il
  3D. Le OLL devono essere 57 classi diverse e le PLL 21 (cioè tutte quelle che esistono), le F2L
  41; ogni variante deve risolvere esattamente lo stesso caso del principale. Un refuso in una
  sequenza di mosse fa fallire `npm test`.

## Miniature e icone

Le immagini in `public/miniature/` e `public/icone/` sono generate dalla pagina di servizio
`strumenti/miniature.html` con lo stesso cubing.js dell'app. Quando cambia un algoritmo principale
o una colorazione:

```bash
npm run dev -- --port 5173 --strictPort      # in un altro terminale
python strumenti/fotografa-miniature.py      # serve playwright per Python
```

**Le frecce delle PLL** (quali pezzi gialli si scambiano e verso dove) sono disegnate sopra la
vista dall'alto dalla stessa pagina, quindi stanno dentro la PNG: l'app non calcola niente. Le
ricava dal modello `src/cubo/frecce.ts`, come in ogni schema delle PLL cioè **senza la U finale**
(la Z scritta qui, letta alla lettera, farebbe girare anche i quattro angoli). Per le G ci sono due
letture pari merito e vale quella che lascia fermo il blocco angolo+spigolo. `test/frecce.test.ts`
controlla la forma di tutte e 21 (la T a forma di T, la H a croce…) e i versi delle coppie
speculari. Se cubing.js cambia disegno della vista dall'alto, si rimisura `FACCIA` in
`strumenti/miniature.ts`.

## Cose da sapere (già pagate)

- **Mai spostare un `<twisty-player>` nel DOM**: cubing.js gli crea una seconda vista 3D a ogni
  ricollegamento (si vedono due cubi). Un player nuovo per pagina; all'uscita il contesto WebGL
  viene liberato (`src/componenti/riproduttore.ts`).
- **Non passare `colorScheme: "dark"` al player**: aggiunge uno sfondo grigio opaco. Il tema lo
  decide la pagina.
- Le colorazioni per step di cubing.js («OLL», «PLL»…) assumono bianco sopra: con il giallo sopra
  sbaglierebbero strato. Le nostre sono in `src/cubo/colorazioni.ts`, per pezzo.
- Su iPhone l'app installata ha uno spazio suo, diverso da Safari: l'avanzamento non passa da uno
  all'altro. C'è esporta/importa nella home.

## Le tue varianti

Nella pagina di un caso, «＋ La tua» apre un editor (campo di testo + tastierina di mosse). La
sequenza viene eseguita sul cubo del caso mentre la scrivi (`src/cubo/verifica.ts`): si salva solo
se sistema quello che il passo deve sistemare, e se funziona da un altro lato la U che manca la
aggiunge l'app. Le varianti restano sul telefono (nel backup esportato) e possono essere scelte
come preferite, quindi anche usate nel ripasso. `test/varianti.test.ts` controlla che tutti gli
algoritmi dei dati passino la verifica e che quelli di un altro caso vengano rifiutati.

## Lingue

Italiano e inglese, con le bandierine nella home; la prima volta vale la lingua del telefono.
- Interfaccia: `src/i18n.ts`. `en` ha il tipo di `it`, quindi una voce mancante non compila.
- Contenuti (metodi, passi, gruppi, nomi e note dei casi): `src/dati/testi.ts`, separati dai dati
  degli algoritmi. `test/traduzioni.test.ts` pretende la traduzione di ogni caso, gruppo e passo.

## Cronometro

Sezione «Cronometro» (`src/pagine/cronometro.ts`): parte al rilascio (dito alzato, barra
spaziatrice lasciata) e si ferma alla pressione; mentre corre copre tutto lo schermo, così
qualunque tocco lo ferma. I conti stanno in `src/tempi.ts` (con `test/tempi.test.ts`): tempi
troncati al centesimo e media di 5 come nelle gare WCA, cioè senza il migliore e il peggiore. I
tempi scartati restano nello storico, barrati, ma non contano nelle medie; tutto finisce nel backup.

## Cubo smart

Sezione «Smart» (`src/pagine/smart.ts`, analisi in `src/pagine/risoluzione.ts`): un cubo GAN si
collega via Bluetooth, il cubo 3D si muove in tempo reale, lo scramble è guidato mossa per mossa
(con la correzione se sbagli) e il tempo parte alla prima faccia girata e si ferma a cubo risolto.
Ogni risoluzione viene divisa in fasi, con casi e algoritmi riconosciuti e consigli su come
migliorare; si rivede in 3D a velocità reale, tutta o una fase alla volta.

- **Dove funziona**: serve Web Bluetooth, cioè Chrome/Edge sul computer, Chrome su Android,
  **Bluefy su iPhone** (Safari non ha il Bluetooth e Apple non lo aggiungerà). Senza cubo c'è il
  simulatore (tasti a schermo, o la tastiera come il cubo virtuale di csTimer) e un esempio di analisi.
- **Libreria**: `gan-web-bluetooth` (protocolli GAN Gen2, Gen3, Gen4), scaricata solo quando ti
  colleghi. I cubi GAN cifrano i messaggi con il loro MAC: se il browser non lo legge da solo,
  l'app lo chiede una volta e lo ricorda (`stato.macCubo`). Il GAN i4 non è nella lista ufficiale
  della libreria: va provato con il cubo in mano.
- **Notazione**: il cubo dice quale faccia gira riconoscendola dal centro, con bianco sopra.
  `src/smart/notazione.ts` traduce nel sistema dell'app (giallo sopra: U↔D, R↔L) e riscrive gli
  algoritmi in «giri di faccia» (r = L, M = R L'…) per confrontarli con quello che hai fatto.
  `test/smart-notazione.test.ts` lo prova su ogni algoritmo dei dati.
- **Analisi** (`src/smart/analisi.ts`, senza DOM): fase finita = prima volta che il cubo arriva a
  croce / 1-4 coppie / OLL / risolto (come csTimer). Casi riconosciuti provando gli algoritmi dei
  dati con le aggiustate; OLL e PLL in 2 look riconosciute dalla croce gialla (o dagli angoli)
  seguita da una pausa. La croce più corta viene da una tabella dei 4 spigoli bianchi (`croce.ts`).
  Si salvano solo scramble, mosse e tempi: l'analisi si ricalcola, quindi migliora anche sulle vecchie.
- **Tempi**: quelli dell'orologio interno del cubo, corretti sulla deriva con una retta dei minimi
  quadrati (`orologio.ts`), non quelli di arrivo via Bluetooth.
- **Consigli** (`consigli.ts`): ogni consiglio nasce da un numero (mosse in più della croce più
  corta, pausa prima di una coppia, 2 look, riconoscimento lento…) e porta una stima del tempo
  risparmiato; si mostrano dal più pesante. Le soglie stanno in `SOGLIE`.
- **Test senza cubo**: le risoluzioni di prova si costruiscono al contrario (soluzione CFOP vera
  fatta con gli algoritmi dell'app, scramble = inverso), `src/smart/demo.ts`.
- Le risoluzioni stanno nel backup (al massimo 1000) e il loro tempo entra anche nel cronometro.
