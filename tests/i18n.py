#!/usr/bin/env python3
"""Ujian bahasa: buka keluaran sebenar dalam Inggeris, lawati setiap skrin, dan laporkan
teks Melayu yang tertinggal. Kemudian tukar kembali ke Melayu dan pastikan teks asal pulih.

  python3 tests/i18n.py          (perlu dist/ — jalankan tools/build.py dahulu)
"""
import asyncio, os, sys, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import http.server, socketserver, threading, functools
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8797

class Senyap(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def serve():
    h = functools.partial(Senyap, directory=os.path.join(ROOT, 'dist'))
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    socketserver.ThreadingTCPServer.daemon_threads = True
    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', PORT), h)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd
EN = json.load(open(os.path.join(ROOT, 'src', 'i18n', 'en.json'), encoding='utf-8'))
ABAI = set(json.load(open(os.path.join(ROOT, 'src', 'i18n', 'abai.json'), encoding='utf-8')))
# perkataan fungsi Melayu yang hampir tidak pernah muncul dalam ayat Inggeris
MW = set('yang dan anda untuk tidak dengan ini itu sudah belum tekan lubang biji sahaja kerana dalam pada akan boleh lagi atau daripada kepada bila menang kalah lawan giliran perlawanan pemain sekali semua tiada ialah ke dari'.split())

KUMPUL = r'''() => {
  const out = new Set(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    const el = n.parentElement; if (!el) continue;
    if (el.closest('[translate=no],script,style,[hidden]')) continue;
    const t = n.data.replace(/\s+/g, ' ').trim(); if (t.length < 2 || !/\p{L}{2}/u.test(t)) continue;
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    out.add(t);
  }
  for (const el of document.querySelectorAll('[title],[placeholder],[aria-label]'))
    for (const a of ['title', 'placeholder', 'aria-label']) { const v = el.getAttribute(a); if (v && !el.closest('[translate=no]')) out.add(v) }
  return [...out];
}'''

LAWAT = [
    ('menu', None),
    ('main', "document.querySelector('[data-go=play]').click()"),
    ('kembara', "Screen.go('menu');document.querySelector('[data-go=camp]').click()"),
    ('hikayat', "document.getElementById('camp').hidden=true;document.querySelector('[data-go=hik]').click()"),
    ('hikayat-jalan', "Hikayat.jalan ? Hikayat.jalan(0) : (document.querySelector('#hsenarai [data-hk]')||{click(){}}).click()"),
    ('hikayat-galeri', "document.querySelector('[data-hk=watak]') && document.querySelector('[data-hk=watak]').click()"),
    ('harian', "document.getElementById('hik').hidden=true;document.querySelector('[data-go=hari]').click()"),
    ('ai', "document.getElementById('hari').hidden=true;document.querySelector('[data-go=ai]').click()"),
    ('papan', "document.querySelector('[data-go=board]').click()"),
    ('tetapan', "document.querySelector('[data-go=set]').click()"),
    ('pahlawan', "document.querySelector('[data-go=hero]').click()"),
    ('pangkat', "Screen.go('menu');document.querySelector('[data-go=prof]').click()"),
    ('pangkat-jurus', "Prof.open('gem')"),
    ('pangkat-ganjaran', "Prof.open('road')"),
    ('pangkat-senjata', "Prof.open('wpn')"),
    ('pangkat-lencana', "Prof.open('bdg')"),
    ('cara', "Prof.close();document.querySelector('[data-go=help]').click()"),
    ('lobi', "document.getElementById('help').hidden=true;document.querySelector('[data-go=lobi]').click()"),
    ('net', "document.getElementById('lobi').hidden=true;document.querySelector('[data-go=net]').click()"),
    ('kisah', "document.getElementById('net').hidden=true;Kisah.open()"),
    ('sejarah', "document.getElementById('kisah').hidden=true;Hist.open(-1)"),
    ('changelog', "document.getElementById('hist').hidden=true;document.getElementById('ver').click()"),
    ('akaun', "document.getElementById('log').hidden=true;typeof Akaun!=='undefined'&&Akaun.buka()"),
]

def melayu(t):
    """teks yang masih Melayu: ada dalam kamus sebagai kunci, atau penuh perkataan fungsi Melayu"""
    if t in ABAI: return False
    core = re.sub(r'^[^\w]+|[^\w]+$', '', t)
    if core in EN or t in EN: return True
    ws = re.findall(r'[a-z]+', t.lower())
    return sum(w in MW for w in ws) >= 2

async def main():
    from playwright.async_api import async_playwright
    httpd, bad, sisa = serve(), [], {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        c = await b.new_context(viewport={'width': 1280, 'height': 860}, service_workers='block')
        pg = await c.new_page()
        if os.environ.get('THREE_LOCAL'):
            await pg.route('**/three.min.js', lambda r: r.fulfill(path=os.environ['THREE_LOCAL'], content_type='application/javascript'))
        else:
            pass
        # jangan sentuh Firebase produksi dari ujian
        await pg.route('https://www.gstatic.com/firebasejs/**', lambda r: r.abort())
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'http://127.0.0.1:{PORT}/?lang=en', wait_until='domcontentloaded', timeout=60000)
        await pg.wait_for_timeout(2500)
        if await pg.evaluate('I18N.lang') != 'en': bad.append('?lang=en tidak memilih Inggeris')
        if await pg.evaluate("document.querySelector('[data-go=play] b').textContent") != 'Play Now':
            bad.append('butang Main Sekarang tidak diterjemah')
        # main satu perlawanan penuh (pertarungan tikam auto) dan kumpul setiap mesej sepanjang jalan
        await pg.evaluate("cfg.fight='auto';cfg.spd=4;document.querySelector('[data-go=play]').click()")
        for k in range(260):
            await pg.wait_for_timeout(120)
            st = await pg.evaluate("JSON.stringify([Match.s&&Match.s.turn,Match.s&&Match.s.busy,Match.s&&Match.s.over])")
            t, busy, over = json.loads(st)
            for x in await pg.evaluate(KUMPUL):
                if melayu(x): sisa.setdefault(x, 'perlawanan')
            if over: break
            if t == 0 and not busy:
                await pg.evaluate("(()=>{const s=Match.s,h=AI.hint(s.b,s.n,s.turn);const L=[...Match.canSet()];const c=(h&&h.i!=null)?h.i:L[0];if(c!=null)Match.choose(c)})()")
        await pg.wait_for_timeout(800)
        for x in await pg.evaluate(KUMPUL):
            if melayu(x): sisa.setdefault(x, 'keputusan')
        for nama, js in LAWAT:
            if js:
                try: await pg.evaluate(js)
                except Exception as e: bad.append(f'{nama}: {str(e)[:120]}'); continue
                await pg.wait_for_timeout(700)
            for t in await pg.evaluate(KUMPUL):
                if melayu(t): sisa.setdefault(t, nama)
        # kembali ke Melayu: teks asal mesti pulih tanpa muat semula
        await pg.evaluate("Screen.go('menu');for(const o of document.querySelectorAll('.ov'))o.hidden=true;I18N.set('ms')")
        await pg.wait_for_timeout(300)
        t = await pg.evaluate("document.querySelector('[data-go=play] b').textContent")
        if t != 'Main Sekarang': bad.append(f'kembali ke BM gagal: {t!r}')
        # tukar melalui butang di muka hadapan
        await pg.evaluate("document.querySelector('.lng [data-lang=en]').click()")
        await pg.wait_for_timeout(200)
        if await pg.evaluate("document.querySelector('[data-go=lobi] b').textContent") != '🌐 Lobby':
            bad.append('butang EN di muka hadapan tidak menukar bahasa')
        if await pg.evaluate("localStorage.getItem('cm15lang')") != 'en': bad.append('pilihan bahasa tidak disimpan')
        await pg.reload(); await pg.wait_for_timeout(1500)
        if await pg.evaluate('I18N.lang') != 'en': bad.append('pilihan bahasa hilang selepas muat semula')
        bad += [f'ralat halaman: {e[:160]}' for e in errs if 'three' not in e.lower() and 'THREE' not in e]
        await b.close()
    httpd.shutdown()
    for t, s in sorted(sisa.items(), key=lambda x: x[1]):
        print(f'  [{s}] {t[:140]}')
    print(f'{len(sisa)} teks Melayu tertinggal dalam mod Inggeris')
    for x in bad: print('GAGAL:', x)
    if bad or sisa: sys.exit(1)
    print('I18N OK')

if __name__ == '__main__':
    asyncio.run(main())
