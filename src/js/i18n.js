/* ===== BAHASA: Melayu (asal) & Inggeris =====
   Kod permainan kekal menulis teks dalam Bahasa Melayu. Apabila pemain memilih Inggeris,
   pemerhati DOM menukar setiap nod teks dan atribut (title, placeholder, aria-label, alt)
   yang padan dengan kamus I18N_EN (src/i18n/en.json, disuntik oleh binaan) sebelum skrin dilukis.
   Teks asal diingati, jadi kembali ke Melayu tidak memerlukan lukisan semula.

   Padanan: (1) tepat pada "teras" teks (tanpa emoji/tanda baca di hujung), (2) angka diganti #
   ("Peringkat 3" -> kunci "Peringkat #"), (3) corak dalam POLA untuk ayat yang mengandungi nama.
   Teks pemain (sembang, nick) berada dalam elemen translate="no" dan tidak disentuh.
   Kanvas tiada DOM: panggil TR('teks') di sana. tools/i18n_extract.py menguji liputan kamus. */
const I18N = {
  lang: 'ms', KEY: 'cm15lang', on: false,
  ex: new Map(), pat: [],
  rec: new WeakMap(),          /* nod teks -> {ms, en} */
  arec: new WeakMap(),         /* elemen -> {atribut: {ms, en}} */
  ATTR: ['title', 'placeholder', 'aria-label', 'alt', 'data-tip'],
  obs: null,

  /* pecah teks kepada [awalan, teras, akhiran]: emoji, ruang, tanda baca di hujung kekal */
  split(t) {
    const m = /^([^\p{L}\p{N}]*)([\s\S]*?)([^\p{L}\p{N}]*)$/u.exec(t);
    return m ? [m[1], m[2], m[3]] : ['', t, ''];
  },
  norm(t) { return String(t).replace(/\s+/g, ' ').trim() },

  build(src) {
    this.ex.clear(); this.pat = [];
    for (const k in src) {
      /* '#' dilayan sebagai huruf (ꙮ) supaya tidak dibuang bersama hiasan hujung */
      const H = x => this.split(this.norm(x).replace(/#/g, 'ꙮ'))[1].replace(/ꙮ/g, '#');
      const kc = H(k), val = H(src[k]);
      if (!kc || !val) continue;
      if (!kc.includes('#')) { this.ex.set(kc, val); continue }
      /* '#' = nilai berubah (angka, nama). Kunci tanpa huruf selain # tidak dibenarkan */
      const re = '^' + kc.split('#').map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([^·]*?)') + '$';
      this.pat.push([new RegExp(re, 'u'), val]);
    }
    /* corak paling panjang dahulu supaya yang khusus menang */
    this.pat.sort((a, b) => b[0].source.length - a[0].source.length);
    for (const [re, en] of (typeof I18N_POLA !== 'undefined' ? I18N_POLA : [])) this.pat.push([new RegExp('^' + re + '$', 'u'), en.replace(/\$\d/g, '#')]);
  },

  /* teras sahaja: tepat, kemudian corak # (nilai dalam # diterjemah juga jika ada dalam kamus) */
  core(c, d) {
    let v = this.ex.get(c);
    if (v != null) return v;
    for (const [re, en] of this.pat) {
      const m = re.exec(c); if (!m) continue;
      let i = 1;
      return en.replace(/#/g, () => { const x = m[i++] ?? ''; return (d < 1 && /\p{L}/u.test(x) && this.find(x, d + 1)) || x });
    }
    return null;
  },
  /* terjemah satu rentetan penuh; pulangkan null jika tiada padanan */
  find(t, d = 0) {
    const n = this.norm(t); if (!n) return null;
    const [p, c, s] = this.split(n);
    if (!c) return null;
    let v = this.core(c, d);
    /* ayat bercantum: "A · B", "A — B", "A. B" — terjemah setiap bahagian */
    if (v == null && d < 1) for (const sep of [' · ', ' — ', '. ', ': ']) {
      if (!c.includes(sep)) continue;
      const parts = c.split(sep); let any = false;
      const out = parts.map(x => { const y = this.find(x, d + 1); if (y != null) { any = true; return y.trim() } return x });
      if (any) { v = out.join(sep); break }
    }
    if (v == null) return null;
    /* kekalkan ruang di hujung asal supaya teks bercantum tidak melekat */
    const lead = /^\s/.test(t) ? ' ' : '', tail = /\s$/.test(t) ? ' ' : '';
    return lead + p + v + s + tail;
  },
  /* untuk kod: kanvas, document.title, dan lain-lain di luar DOM */
  tx(t) { if (this.lang === 'ms' || t == null) return t; const v = this.find(String(t)); return v == null ? t : v },

  skip(el) {
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const tg = e.tagName;
      if (tg === 'SCRIPT' || tg === 'STYLE' || tg === 'TEXTAREA') return true;
      if (e.getAttribute('translate') === 'no') return true;
    }
    return false;
  },
  text(n) {
    const r = this.rec.get(n), cur = n.data;
    if (r && (cur === r.en || cur === r.ms && this.lang === 'ms')) return;
    const ms = cur;
    if (this.lang === 'ms') { this.rec.delete(n); return }
    if (!/\p{L}/u.test(ms) || (n.parentElement && this.skip(n.parentElement))) return;
    const en = this.find(ms);
    if (en == null || en === ms) { this.rec.delete(n); return }
    this.rec.set(n, { ms, en }); n.data = en;
  },
  attr(el, a) {
    const cur = el.getAttribute(a); if (cur == null) return;
    let m = this.arec.get(el); const r = m && m[a];
    if (r && cur === r.en) return;
    if (this.lang === 'ms') { if (m) delete m[a]; return }
    if (this.skip(el)) return;
    const en = this.find(cur);
    if (en == null || en === cur) return;
    if (!m) this.arec.set(el, m = {});
    m[a] = { ms: cur, en }; el.setAttribute(a, en);
  },
  walk(root) {
    if (!root) return;
    if (root.nodeType === 3) return this.text(root);
    if (root.nodeType !== 1 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (this.skip(root)) return; for (const a of this.ATTR) if (root.hasAttribute(a)) this.attr(root, a) }
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: n => n.nodeType === 1 && (n.tagName === 'SCRIPT' || n.tagName === 'STYLE' || n.getAttribute('translate') === 'no')
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    let n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) this.text(n);
      else for (const a of this.ATTR) if (n.hasAttribute(a)) this.attr(n, a);
    }
  },
  /* pulihkan teks Melayu yang diingati */
  restore(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) { const r = this.rec.get(n); if (r && n.data === r.en) n.data = r.ms; this.rec.delete(n) }
      else { const m = this.arec.get(n); if (m) { for (const a in m) if (n.getAttribute(a) === m[a].en) n.setAttribute(a, m[a].ms); this.arec.delete(n) } }
    }
  },
  observe() {
    if (this.obs || typeof MutationObserver === 'undefined') return;
    this.obs = new MutationObserver(list => {
      if (this.lang === 'ms') return;
      for (const m of list) {
        if (m.type === 'characterData') this.text(m.target);
        else if (m.type === 'attributes') this.attr(m.target, m.attributeName);
        else for (const n of m.addedNodes) this.walk(n);
      }
    });
    this.obs.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: this.ATTR });
  },

  saved() { try { return localStorage.getItem(this.KEY) || '' } catch (e) { return '' } },
  init() {
    try { this._init() } catch (e) { console.error('[i18n]', e) }
  },
  _init() {
    try { this.build(typeof I18N_EN !== 'undefined' ? I18N_EN : {}) } catch (e) { console.error('[i18n]', e) }
    let s = this.saved();
    try { const q = typeof URLSearchParams !== 'undefined' && new URLSearchParams(location.search).get('lang'); if (q === 'en' || q === 'ms') s = q } catch (e) {}
    this.observe();
    if (s === 'en') this.set('en', true);
    this.mark();
    document.addEventListener('click', e => {
      const b = e.target && e.target.closest && e.target.closest('[data-lang]'); if (!b) return;
      this.set(b.dataset.lang);
      if (b.dataset.lpick) { const o = document.getElementById('pilihlang'); if (o) o.hidden = true }
    });
    /* kali pertama: tanya bahasa (pelayar automasi dilangkau supaya ujian tidak tersekat) */
    if (!s && typeof navigator !== 'undefined' && !navigator.webdriver) { const o = document.getElementById('pilihlang'); if (o) o.hidden = false }
  },
  set(l, quiet) {
    l = l === 'en' ? 'en' : 'ms';
    const ch = l !== this.lang;
    this.lang = l;
    try { localStorage.setItem(this.KEY, l) } catch (e) {}
    document.documentElement.lang = l;
    if (l === 'en') this.walk(document.body); else this.restore(document.body);
    this.mark();
    if (ch && !quiet) try { document.dispatchEvent(new CustomEvent('bahasa', { detail: l })) } catch (e) {}
  },
  /* butang BM/EN di muka hadapan */
  mark() {
    for (const b of document.querySelectorAll('[data-lang]')) {
      const on = b.dataset.lang === this.lang;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
};
const TR = t => I18N.tx(t);
I18N.init();
