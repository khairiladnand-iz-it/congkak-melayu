"""Muzik latar dalam pelayar sebenar: lagu yang betul bagi setiap skrin, berhenti ketika duel lalu bersambung,
senyap bila dimatikan, dan binaan satu fail memainkan lagu terbenam. Jalankan selepas binaan."""
import asyncio, functools, http.server, os, socketserver, subprocess, sys, tempfile, threading
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAGAL = []
def ok(c, m):
    print(('LULUS ' if c else 'GAGAL ') + m)
    if not c: GAGAL.append(m)
class Senyap(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
async def tunggu(pg, js, ms=15000):
    try: await pg.wait_for_function(js, timeout=ms); return True
    except Exception: return False
async def buka(b, url):
    c = await b.new_context(viewport={'width': 1280, 'height': 860}, service_workers='block'); pg = await c.new_page()
    if os.environ.get('THREE_LOCAL'): await pg.route('**/three.min.js', lambda r: r.fulfill(path=os.environ['THREE_LOCAL'], content_type='application/javascript'))
    await pg.route('**/fonts.g*/**', lambda r: r.abort()); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
    await pg.goto(url, wait_until='domcontentloaded', timeout=60000); await pg.wait_for_timeout(2500)
    await pg.mouse.click(1270, 300); return pg, errs
async def main():
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 8797), functools.partial(Senyap, directory=os.path.join(ROOT, 'dist')))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=user-gesture-required'])
        pg, errs = await buka(b, 'http://127.0.0.1:8797/')
        ok(await tunggu(pg, "Mus.lagu==='senja'"), 'menu: senja')
        await pg.evaluate("()=>{document.querySelector('[data-go=hik]').click()}"); ok(await tunggu(pg, "Mus.lagu==='wira'"), 'halaman Hikayat: wira')
        await pg.evaluate("()=>Hikayat.tutup()"); ok(await tunggu(pg, "Mus.lagu==='senja'"), 'keluar Hikayat: kembali ke senja')
        await pg.evaluate("()=>{Prof.d.seen=99;document.querySelector('[data-go=play]').click()}"); ok(await tunggu(pg, "Mus.lagu==='riang'"), 'perlawanan: riang')
        await pg.wait_for_timeout(1500); await pg.evaluate("()=>Mus.set('duel')"); ok(await pg.evaluate("Mus.lagu===null"), 'duel: lagu berhenti, muzik silat')
        await pg.evaluate("()=>Mus.set('game')"); ok(await tunggu(pg, "Mus.lagu==='riang'") and await pg.evaluate("Mus.kedudukan('riang')>1"), 'selepas duel: riang bersambung')
        await pg.evaluate("()=>Quest.play(0)"); ok(await tunggu(pg, "Mus.lagu==='wira'"), 'Kembara: wira')
        await pg.evaluate("()=>{cfg.music=false;Mus.sync()}"); ok(await pg.evaluate("Mus.lagu===null&&!Mus.on"), 'muzik dimatikan: senyap')
        await pg.evaluate("()=>{cfg.music=true;Mus.sync()}"); ok(await tunggu(pg, "Mus.lagu==='wira'"), 'dihidupkan semula')
        ok(not errs, f'tiada ralat {errs[:2]}')
        f = os.path.join(tempfile.mkdtemp(), 'satu.html'); subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'build.py'), '--single', '--out', f], check=True, stdout=subprocess.DEVNULL)
        pg, errs = await buka(b, 'file://' + f); ok(await tunggu(pg, "Mus.lagu==='senja'") and not errs, f'satu fail: lagu terbenam dimainkan {errs[:1]}')
        await b.close()
    srv.shutdown(); print('MUZIK: ' + ('SEMUA LULUS' if not GAGAL else f'{len(GAGAL)} GAGAL')); sys.exit(1 if GAGAL else 0)
asyncio.run(main())
