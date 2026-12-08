#!/usr/bin/env python3
"""Kenari Firebase SEBENAR (CI, bukan penyekat): muat SDK daripada gstatic dalam Chromium sebenar
dengan konfigurasi produksi dan laporkan sama ada FB.load() berjaya. Tiada log masuk, tiada tulisan."""
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import i18n as T

async def main():
    from playwright.async_api import async_playwright
    h = T.serve()
    async with async_playwright() as p:
        b = await p.chromium.launch()
        c = await b.new_context(service_workers='block')
        pg = await c.new_page()
        await pg.route('**/three.min.js', lambda r: r.abort())
        logs = []
        pg.on('console', lambda m: logs.append(m.text) if m.type == 'error' else None)
        await pg.goto(f'http://127.0.0.1:{T.PORT}/', wait_until='domcontentloaded')
        await pg.wait_for_timeout(2000)
        r = await pg.evaluate("""async () => { try { await FB.load(); return 'OK v' + FB.V + ' app=' + FB.app.name }
                                 catch (e) { return 'GAGAL ' + FB.err } }""")
        print('FB.load():', r)
        for l in logs[:5]: print('  konsol:', l[:200])
        await b.close()
    h.shutdown()
    sys.exit(0 if r.startswith('OK') else 1)

asyncio.run(main())
