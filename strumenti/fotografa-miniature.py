"""
Rigenera public/miniature/*.png e public/icone/*.png dalla pagina di servizio.

Serve il server di sviluppo acceso:   npx vite --port 5173 --strictPort
Poi:                                  python strumenti/fotografa-miniature.py
Da rilanciare quando cambia un algoritmo principale o una colorazione.
"""
import pathlib
import sys

from playwright.sync_api import sync_playwright

RADICE = pathlib.Path(__file__).resolve().parent.parent
URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173/strumenti/miniature.html"
MINI = RADICE / "public" / "miniature"
ICONE = RADICE / "public" / "icone"
MINI.mkdir(parents=True, exist_ok=True)
ICONE.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    b = p.chromium.launch()
    # 120 px CSS a densità 2,5 → 300 px: nitide sullo schermo dell'iPhone, file piccoli.
    # Il tema della PAGINA decide l'aspetto (non passare colorScheme "dark" al player: aggiunge
    # uno sfondo grigio opaco): 3D in scuro = plastica nera (in chiaro è grigia e trasparente);
    # vista dall'alto in chiaro, perché in scuro le mette attorno un quadrato grigio.
    errori = []
    pagine = {}
    for vista, tema in [("3D", "dark"), ("2D", "light")]:
        pg = b.new_page(viewport={"width": 900, "height": 700}, device_scale_factor=2.5, color_scheme=tema)
        pg.on("pageerror", lambda e: errori.append(str(e)))
        pg.goto(URL)
        pg.wait_for_function("window.generatore !== undefined", timeout=30000)
        pagine[vista] = pg
    casi = pagine["3D"].evaluate("window.generatore.casi")
    for i, c in enumerate(casi):
        pg = pagine[c["vista"]]
        pg.evaluate("id => window.generatore.mostra(id)", c["id"])
        pg.locator(f"#cubo-{c['vista']}").screenshot(path=str(MINI / f"{c['id']}.png"), omit_background=True)
        print(f"\r{i + 1}/{len(casi)} {c['id']:<24}", end="", flush=True)
    print()

    # Icone: opache (iOS non vuole trasparenze), a densità 1 per avere i pixel esatti.
    pg2 = b.new_page(viewport={"width": 600, "height": 600}, device_scale_factor=1, color_scheme="dark")
    pg2.goto(URL)
    pg2.wait_for_function("window.generatore !== undefined", timeout=30000)
    for nome, lato, maskable in [
        ("apple-touch-icon.png", 180, False),
        ("icona-192.png", 192, False),
        ("icona-512.png", 512, False),
        ("icona-512-maskable.png", 512, True),
    ]:
        pg2.evaluate("([l, m]) => window.generatore.icona(l, m)", [lato, maskable])
        pg2.locator("#icona").screenshot(path=str(ICONE / nome))
        print("icona", nome)
    if errori:
        print("ERRORI NELLA PAGINA:", *errori, sep="\n  ")
        sys.exit(1)
    b.close()
