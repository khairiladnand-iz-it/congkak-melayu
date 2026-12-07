#!/usr/bin/env python3
"""Cari setiap teks yang mungkin dilihat pemain dalam src/ dan bandingkan dengan kamus Inggeris.

  python3 tools/i18n_extract.py            -> senarai teks yang belum diterjemah (keluar 1 jika ada)
  python3 tools/i18n_extract.py --all      -> cetak semua calon (JSON)

Pengekstrak ini sengaja longgar: ia membaca setiap rentetan dan bahagian statik templat
dalam kod, memotongnya pada tag HTML, dan menyimpan serpihan yang kelihatan seperti ayat.
Serpihan yang memang kod (nama kelas, pemilih, URL) ditapis. Yang tinggal mesti ada dalam
src/i18n/en.json atau dalam senarai abaikan src/i18n/abai.json.
"""
import json, os, re, sys, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')

def lex(src):
    """Pulangkan setiap literal rentetan; templat dipecah pada ${...}."""
    out, i, n = [], 0, len(src)
    prev = ''                       # aksara bermakna terakhir (untuk teka regex)
    def tmpl(i):
        buf, parts, depth = [], [], 0
        while i < n:
            c = src[i]
            if c == '\\': buf.append(src[i:i + 2]); i += 2; continue
            if c == '`': parts.append(''.join(buf)); return i + 1, parts
            if c == '$' and i + 1 < n and src[i + 1] == '{':
                parts.append(''.join(buf)); buf = []
                i = code(i + 2, True)
                continue
            buf.append(c); i += 1
        parts.append(''.join(buf)); return i, parts
    def code(i, inner=False):
        nonlocal prev
        depth = 0
        while i < n:
            c = src[i]
            if c in ' \t\r\n': i += 1; continue
            if src.startswith('//', i): j = src.find('\n', i); i = n if j < 0 else j; continue
            if src.startswith('/*', i): j = src.find('*/', i + 2); i = n if j < 0 else j + 2; continue
            if c in '\'"':
                j = i + 1; buf = []
                while j < n and src[j] != c:
                    if src[j] == '\\': buf.append(src[j:j + 2]); j += 2; continue
                    if src[j] == '\n': break
                    buf.append(src[j]); j += 1
                out.append(''.join(buf)); i = j + 1; prev = 'a'; continue
            if c == '`':
                i, parts = tmpl(i + 1); out.extend(parts)
                if len(parts) > 1: out.append('\x01' + '#'.join(parts))   # templat bercantum: ${...} -> #
                prev = 'a'; continue
            if c == '/' and (prev == '' or prev in '(,=:[!&|?{};+-*%<>~^'):
                j = i + 1; cls = False
                while j < n:
                    d = src[j]
                    if d == '\\': j += 2; continue
                    if d == '[': cls = True
                    elif d == ']': cls = False
                    elif d == '/' and not cls: break
                    elif d == '\n': break
                    j += 1
                i = j + 1
                while i < n and src[i].isalpha(): i += 1
                prev = 'a'; continue
            if inner:
                if c == '{': depth += 1
                elif c == '}':
                    if depth == 0: return i + 1
                    depth -= 1
            prev = c if not (c.isalnum() or c in '_$') else 'a'
            i += 1
        return i
    code(0)
    return out

UNESC = re.compile(r'\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|.)', re.S)
def unescape(s):
    def f(m):
        t = m.group(1)
        if t.startswith('u{'): return chr(int(t[2:-1], 16))
        if t[0] == 'u' and len(t) == 5: return chr(int(t[1:], 16))
        if t[0] == 'x' and len(t) == 3: return chr(int(t[1:], 16))
        return {'n': '\n', 't': '\t', 'r': ''}.get(t, t)
    return UNESC.sub(f, s)

ATTR = re.compile(r'''\b(?:title|placeholder|aria-label|alt|data-tip)\s*=\s*(?:"([^"$]*)"|'([^'$]*)')''')
TAG = re.compile(r'<[^<>]*>')
CORE = re.compile(r'^[^\w#]*(.*?)[^\w#]*$', re.S)

def core(t):
    t = re.sub(r'\s+', ' ', html.unescape(t)).strip().replace('{n}', '#')
    t = re.sub(r'#(\s*#)+', '#', t)
    m = CORE.match(t)
    return m.group(1).strip() if m else ''

CODEY = re.compile(r'^[\w$.#\[\]=:()>*+~,"\'-]*$')
def wanted(t):
    if len(t) < 2 or not re.search(r'[A-Za-zÀ-ÿ]{2}', t): return False
    if not re.search(r'[A-Za-z]', t): return False
    if '=' in t or re.search(r'\d(px|ms|deg|s)\b|\bpx\b|rgba?\(|translate|saturate|serif\b|stroke|linear\b|ease\b', t): return False
    if re.fullmatch(r'[a-z0-9 _-]+', t) and all(len(w) <= 4 for w in t.split()): return False
    if re.search(r'https?://|\.(js|css|png|webp|json|html)\b|^data:|[{}]|;\S|=>|==|\|\||&&', t): return False
    if ' ' not in t:
        # satu perkataan: hanya jika berhuruf besar di depan dan selebihnya huruf (cth. "Tutup")
        if not re.fullmatch(r'[A-ZÀ-Þ][a-zà-ÿ\'’-]+[.!?…]*|[A-ZÀ-Þ]{3,}', t): return False
        return True
    if CODEY.match(t) and not re.search(r'[A-Za-z]{3,} [A-Za-z]{3,}', t): return False
    # pemilih/kelas CSS: semua perkataan huruf kecil dengan '-'/digit dan tiada huruf vokal Melayu yang lazim?
    if re.fullmatch(r'[a-z0-9 _-]+', t) and re.search(r'\b[a-z]+-[a-z]+\b', t): return False
    return True

SKIPFILES = {'p2p.js'}   # mesej log dalaman
def sources():
    for d, _, fs in os.walk(SRC):
        for f in sorted(fs):
            p = os.path.join(d, f)
            if f.endswith('.js') and f not in SKIPFILES: yield p, 'js'
            elif f == 'tpl.html': yield p, 'html'

def candidates():
    found = {}
    for p, kind in sources():
        s = open(p, encoding='utf-8').read()
        rel = os.path.relpath(p, ROOT)
        if kind == 'html':
            s = re.sub(r'<style>.*?</style>|<script.*?</script>|<svg.*?</svg>|<!--.*?-->', '', s, flags=re.S)
            chunks = [s]
        else:
            chunks = [unescape(x) for x in lex(s)]
            # bahagian bercantum hanya menyumbang serpihan yang benar-benar mengandungi #
            joined = [c[1:] for c in chunks if c.startswith('\x01')]
            chunks = [c for c in chunks if not c.startswith('\x01')]
            for ch in joined:
                for piece in TAG.split(ch):
                    if '<' in piece or '>' in piece: piece = re.split(r'[<>]', piece)[0]
                    v = core(piece)
                    if '#' in v and re.search(r'[A-Za-z]{3,}', v.replace('#', '')) and wanted(v.replace('#', 'X')) \
                            and not re.fullmatch(r'#[^A-Za-z]*', v):
                        found.setdefault(v, rel)
        for ch in chunks:
            for m in ATTR.finditer(ch):
                v = core(m.group(1) or m.group(2) or '')
                if wanted(v): found.setdefault(v, rel)
            for piece in TAG.split(ch):
                if '<' in piece or '>' in piece:
                    piece = re.split(r'[<>]', piece)[0]
                v = core(piece)
                if wanted(v): found.setdefault(v, rel)
    # Changelog dipaparkan dalam permainan: tajuk dan nota setiap versi
    for e in json.load(open(os.path.join(SRC, 'changelog.json'), encoding='utf-8')):
        for t in [e['t']] + e['n']:
            for piece in TAG.split(t):
                v = core(piece)
                if wanted(v): found.setdefault(v, 'src/changelog.json')
    return found

def main():
    found = candidates()
    if '--all' in sys.argv:
        print(json.dumps(found, ensure_ascii=False, indent=0)); return
    en = json.load(open(os.path.join(SRC, 'i18n', 'en.json'), encoding='utf-8'))
    abai = set(json.load(open(os.path.join(SRC, 'i18n', 'abai.json'), encoding='utf-8')))
    keys = {core(k) for k in en}
    miss = {k: v for k, v in found.items() if k not in keys and k not in abai}
    for k, v in sorted(miss.items(), key=lambda x: x[1]):
        print('%s\t%s' % (v, k))
    print('\n%d calon, %d diterjemah/diabaikan, %d belum' % (len(found), len(found) - len(miss), len(miss)), file=sys.stderr)
    sys.exit(1 if miss else 0)

if __name__ == '__main__':
    main()
