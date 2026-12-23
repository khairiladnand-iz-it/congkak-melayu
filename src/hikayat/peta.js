/* ===== PETA PERJALANAN BERANIMASI (kanvas 2D) =====
   Gaya peta manuskrip lama: garis pantai sebenar (DARAT), gelang laut di pesisir, banjaran dan pokok
   dilukis dakwat, lukisan kecil bagi setiap tempat, dan warna mengikut hikayat (TEMA).
   Bila peta dibuka, laluan dilakar dari perhentian pertama; bila pemain menang, potret pahlawan belayar
   dengan perahu ke perhentian seterusnya. Pelayaran mengikut laluan air (LAUT_NOD), tidak merentas darat.
   Butang perhentian ialah elemen DOM di atas kanvas (boleh ditekan dan dibaca pembaca skrin).

   Prestasi: laut dan darat dibakar ke kanvas tersembunyi sekali bagi setiap kamera (bakar()); setiap bingkai
   hanya meletakkan imej itu dan melukis alun, laluan, perahu dan nama. ~30 fps bila bergerak, ~15 fps
   bila laut sahaja beralun, berhenti bila tab tersembunyi atau kurang gerakan. */
const Peta = (() => {
  const kini = () => typeof performance !== 'undefined' ? performance.now() : Date.now();
  let rute = [];  /* titik [bujur, lintang] bagi setiap pelayaran */
  let cv, ctx, lap, W = 0, H = 0, dpr = 1, H0 = null, pts = [], m = 0;
  let cam = { x: 103, y: 3, s: 40 }, camA = null, camB = null, camT = 1, camDur = 1;
  let lakar = 1, lakarT0 = 0, kapal = null, raf = 0, last = 0, t0 = kini();
  const img = typeof Image === 'function' ? new Image() : {}; let imgOk = false; img.onload = () => { imgOk = true; minta() };
  const KUR = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const proj = (c, k = cam) => [(c[0] - k.x) * k.s + W / 2, -(c[1] - k.y) * k.s + H / 2];

  /* kamera yang memuatkan sekumpulan titik, dengan rentang minimum supaya tidak terlalu zum */
  function muat(cs, pad, minSpan) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const c of cs) { x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[0]); y0 = Math.min(y0, c[1]); y1 = Math.max(y1, c[1]) }
    /* ruang lebih di atas untuk potret pahlawan, di bawah untuk nama tempat */
    const dx = Math.max(x1 - x0, minSpan), dy = Math.max(y1 - y0, minSpan * .7), atas = pad + 34, bawah = pad + 16;
    const s = Math.min(120, (W - pad * 2) / dx, (H - atas - bawah) / dy);
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 + (atas - bawah) / 2 / s, s };
  }
  /* tempat berjiran (kira-kira 1–2 darjah): zum lebih dekat supaya setiap satu dapat ruang sendiri */
  const muatSemua = () => { const cs = pts.map(p => p.c), r = z => Math.max(...cs.map(c => c[z])) - Math.min(...cs.map(c => c[z])); return muat(cs.concat(...rute), 50, Math.max(r(0), r(1)) > .9 ? 2.4 : 4) };
  /* campur: 0 = bakaran seluruh peta (bkA), 1 = bakaran dekat (bkB) */
  let bkA = null, bkB = null, campur = 0, cA = 0, cB = 0;
  function keKamera(k, dur, c) {
    cA = campur; cB = c || 0;
    if (KUR || !dur) { cam = k; camT = 1; campur = cB; return }
    camA = Object.assign({}, cam); camB = k; camT = 0; camDur = dur;
  }

  const tr = s => typeof TR === 'function' ? TR(s) : s;
  const acak = (a, b) => { const j = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return j - Math.floor(j) };

  /* ---------- tema: [laut atas, laut bawah, gelang pesisir, darat terang, darat gelap] ---------- */
  const TEMA = {
    laut:   ['#235a66', '#0f2f3c', '150,205,205', '#e6cf9f', '#b98f58'],
    diraja: ['#2a4a74', '#12213f', '165,190,225', '#ead2a0', '#bd9158'],
    senja:  ['#6a3b4c', '#24182e', '240,180,150', '#e4bd8a', '#a8713f'],
    jed:    ['#2b6a5c', '#103630', '165,220,190', '#e8d8a8', '#b79a60'],
    aceh:   ['#1f5a4a', '#0c2b28', '150,215,180', '#dcc795', '#a58450'],
    kelantan: ['#45407c', '#1c1a40', '190,185,235', '#eed49a', '#c39450'],
    pantai: ['#2f8f96', '#11505f', '190,240,235', '#f0dcae', '#c9a468']
  };
  const TEMA_H = { parameswara: 'laut', abusyahid: 'diraja', muzaffar: 'diraja', hangli: 'jed', tuah: 'laut', jebat: 'senja', lekiu: 'diraja', teja: 'jed',
    nadim: 'senja', fatimah: 'senja', lanang: 'aceh', malahayati: 'aceh', saadong: 'kelantan', siti: 'kelantan', yamtuan: 'laut', mahsuri: 'pantai' };
  const IKON_T = { palembang: 'perahu', lautcina: 'perahu', batupahat: 'perahu', lautpahang: 'perahu', bintan: 'kubu', riau: 'istana', china: 'china', majapahit: 'candi', siam: 'siam',
    gunung: 'gunung', gledang: 'gunung', guamusang: 'gunung', bukitmarak: 'gunung', bertam: 'kampung', jembal: 'istana', langkawi: 'kampung', kedah: 'istana', inongbalee: 'kubu', samalanga: 'kampung', pontianak: 'istana' };
  let tema = TEMA.laut;

  /* ---------- darat ---------- */
  const KOTAK = DARAT.map(P => P.reduce((b, c) => [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[0]), Math.max(b[3], c[1])], [1e9, 1e9, -1e9, -1e9]));
  function diDarat(x, y) {
    for (let n = 0; n < DARAT.length; n++) {
      const b = KOTAK[n]; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
      const P = DARAT[n]; let d = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d;
      if (d) return true;
    }
    return false;
  }
  function jalurDarat(g, k) {
    g.beginPath();
    DARAT.forEach((P, n) => {
      const b = KOTAK[n], p0 = proj([b[0], b[3]], k), p1 = proj([b[2], b[1]], k);
      if (p1[0] < -30 || p0[0] > W + 30 || p1[1] < -30 || p0[1] > H + 30 || Math.max(p1[0] - p0[0], p1[1] - p0[1]) < 1.6) return;
      let lx = 1e9, ly = 1e9;
      P.forEach((c, i) => { const x = (c[0] - k.x) * k.s + W / 2, y = -(c[1] - k.y) * k.s + H / 2; if (!i) g.moveTo(x, y); else if (Math.abs(x - lx) + Math.abs(y - ly) > .7) g.lineTo(x, y); else return; lx = x; ly = y });
      g.closePath();
    });
  }
  const kanvas = () => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * dpr)); c.height = Math.max(1, Math.round(H * dpr)); const g = c.getContext('2d'); g.scale(dpr, dpr); g.lineJoin = g.lineCap = 'round'; return [c, g] };

  /* ---------- lukisan dakwat ---------- */
  const DAKWAT = '#4a2a14';
  function gunung(g, x, y, s) {
    for (const [dx, k] of [[-.62, .68], [.6, .6], [0, 1]]) {
      const X = x + dx * s, h = s * k, w = h * .72;
      g.beginPath(); g.moveTo(X - w, y); g.quadraticCurveTo(X - w * .35, y - h * .55, X, y - h); g.quadraticCurveTo(X + w * .3, y - h * .6, X + w, y); g.closePath();
      g.fillStyle = '#d9bd88'; g.fill();
      g.beginPath(); g.moveTo(X, y - h); g.quadraticCurveTo(X + w * .3, y - h * .6, X + w, y); g.lineTo(X + w * .12, y); g.quadraticCurveTo(X - w * .1, y - h * .5, X, y - h); g.fillStyle = 'rgba(110,68,34,.5)'; g.fill();
      g.beginPath(); g.moveTo(X - w, y); g.quadraticCurveTo(X - w * .35, y - h * .55, X, y - h); g.quadraticCurveTo(X + w * .3, y - h * .6, X + w, y); g.strokeStyle = DAKWAT; g.lineWidth = Math.max(.8, s * .06); g.stroke();
    }
  }
  function pokok(g, x, y, s, j) {
    g.strokeStyle = 'rgba(74,42,20,.75)'; g.lineWidth = Math.max(.7, s * .13);
    if (j < .35) { /* nyiur */
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * .12, y - s * .6, x + s * .3, y - s * 1.1); g.stroke(); g.strokeStyle = 'rgba(66,92,48,.9)';
      for (let i = 0; i < 5; i++) { const a = -Math.PI * (.02 + i * .24); g.beginPath(); g.moveTo(x + s * .3, y - s * 1.1); g.quadraticCurveTo(x + s * .3 + Math.cos(a) * s * .4, y - s * 1.25 + Math.sin(a) * s * .3, x + s * .3 + Math.cos(a) * s * .7, y - s * .95 + Math.sin(a) * s * .35); g.stroke() }
    } else {
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - s * .5); g.stroke();
      g.beginPath(); g.arc(x, y - s * .75, s * .42, 0, 7); g.fillStyle = j < .7 ? 'rgba(98,122,66,.85)' : 'rgba(80,104,60,.85)'; g.fill(); g.strokeStyle = 'rgba(52,66,34,.7)'; g.lineWidth = .8; g.stroke();
    }
  }
  /* lukisan kecil bagi setiap tempat; (x,y) = tengah tapak, s = lebar */
  function lukisan(g, jenis, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s / 40, s / 40); g.lineJoin = g.lineCap = 'round';
    const pl = (P, f, st, lw) => { g.beginPath(); P.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); if (f) { g.fillStyle = f; g.fill() } g.strokeStyle = st || DAKWAT; g.lineWidth = lw || 1.3; g.stroke() };
    const bumbung = (w, yb, h, f) => { g.beginPath(); g.moveTo(-w, yb); g.quadraticCurveTo(-w * .55, yb - h * .35, -w * .5, yb - h); g.lineTo(w * .5, yb - h); g.quadraticCurveTo(w * .55, yb - h * .35, w, yb); g.closePath(); g.fillStyle = f; g.fill(); g.strokeStyle = DAKWAT; g.lineWidth = 1.3; g.stroke() };
    /* cahaya kertas di belakang supaya jelas di atas laut dan darat */
    const h = g.createRadialGradient(0, -12, 4, 0, -12, 26); h.addColorStop(0, 'rgba(255,240,200,.75)'); h.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = h; g.beginPath(); g.arc(0, -12, 26, 0, 7); g.fill();
    g.fillStyle = 'rgba(40,20,8,.3)'; g.beginPath(); g.ellipse(0, 1, 19, 3.4, 0, 0, 7); g.fill();
    if (jenis === 'gunung') { gunung(g, 0, 0, 25); g.beginPath(); g.moveTo(-5, -20.5); g.lineTo(0, -25); g.lineTo(4, -20); g.lineTo(1, -18); g.lineTo(-1, -20); g.closePath(); g.fillStyle = '#fff6dc'; g.fill(); pokok(g, -17, 1, 7, .8); pokok(g, 17, 1, 7, .5) }
    else if (jenis === 'perahu') perahu(g, 0, -3, 30, 0);
    else if (jenis === 'kubu') {
      pl([[-17, 0], [-15, -13], [15, -13], [17, 0]], '#b9a07a'); for (let i = -2; i <= 2; i++) pl([[i * 6 - 2, -13], [i * 6 - 2, -16.5], [i * 6 + 2, -16.5], [i * 6 + 2, -13]], '#b9a07a', 0, 1);
      pl([[-4, 0], [-4, -6], [0, -9], [4, -6], [4, 0]], '#4a2a14'); g.beginPath(); g.moveTo(0, -16); g.lineTo(0, -29); g.stroke(); pl([[0, -29], [10, -26.5], [0, -24]], '#a3202c', 0, 1);
    } else if (jenis === 'candi') {
      for (const [w, y0, hh] of [[16, 0, 6], [12, -6, 6], [8.5, -12, 6], [5, -18, 5]]) pl([[-w, y0], [-w + 1.5, y0 - hh], [w - 1.5, y0 - hh], [w, y0]], '#b5835a');
      pl([[-3, -23], [0, -31], [3, -23]], '#b5835a'); pl([[-3, 0], [-3, -8], [3, -8], [3, 0]], '#4a2a14', 0, 1);
    } else if (jenis === 'china') {
      pl([[-14, 0], [-14, -8], [14, -8], [14, 0]], '#a5362c'); g.beginPath(); g.moveTo(-20, -9); g.quadraticCurveTo(-13, -9, -10, -15); g.lineTo(10, -15); g.quadraticCurveTo(13, -9, 20, -9); g.quadraticCurveTo(0, -6.5, -20, -9); g.fillStyle = '#d6a53a'; g.fill(); g.stroke();
      pl([[-8, -15], [-8, -19], [8, -19], [8, -15]], '#a5362c'); g.beginPath(); g.moveTo(-14, -20); g.quadraticCurveTo(-7, -20, -4, -27); g.lineTo(4, -27); g.quadraticCurveTo(7, -20, 14, -20); g.quadraticCurveTo(0, -18, -14, -20); g.fillStyle = '#d6a53a'; g.fill(); g.stroke(); pl([[-3, 0], [-3, -5.5], [3, -5.5], [3, 0]], '#4a2a14', 0, 1);
    } else if (jenis === 'siam') {
      pl([[-15, 0], [-15, -9], [15, -9], [15, 0]], '#f3e2b8'); pl([[-18, -9], [-8, -17], [8, -17], [18, -9]], '#c0472c'); pl([[-11, -16], [0, -25], [11, -16]], '#d6a53a'); g.beginPath(); g.moveTo(0, -25); g.lineTo(0, -33); g.stroke(); pl([[-3, 0], [-3, -6], [3, -6], [3, 0]], '#4a2a14', 0, 1);
    } else if (jenis === 'kampung') {
      pokok(g, 14, 1, 17, .1); for (const q of [-9, -3, 3, 8]) { g.beginPath(); g.moveTo(q, 0); g.lineTo(q, -5); g.strokeStyle = DAKWAT; g.lineWidth = 1.3; g.stroke() }
      pl([[-11, -5], [-11, -12], [9, -12], [9, -5]], '#c99a5c'); g.save(); g.translate(-1, 0); bumbung(15, -11, 10, '#8a5a30'); g.restore(); pl([[-3, -5], [-3, -10], [1, -10], [1, -5]], '#4a2a14', 0, .9);
    } else { /* istana Melayu: tiang, dinding, bumbung bertingkat */
      for (const q of [-14, -8, 8, 14]) { g.beginPath(); g.moveTo(q, 0); g.lineTo(q, -5); g.strokeStyle = DAKWAT; g.lineWidth = 1.5; g.stroke() }
      pl([[-16, -5], [-16, -12], [16, -12], [16, -5]], '#c08a4c'); for (const q of [-11, -5.5, 5.5, 11]) pl([[q - 1.6, -6.5], [q - 1.6, -10.5], [q + 1.6, -10.5], [q + 1.6, -6.5]], '#5a2f16', 0, .7);
      bumbung(20, -11, 8, '#7a2430'); pl([[-8, -19], [-8, -21], [8, -21], [8, -19]], '#c08a4c'); bumbung(12, -20.5, 8, '#8f2c38');
      g.beginPath(); g.moveTo(-6, -28.5); g.lineTo(-8.5, -32); g.moveTo(6, -28.5); g.lineTo(8.5, -32); g.strokeStyle = '#d6a53a'; g.lineWidth = 1.7; g.stroke(); pl([[-3, -1], [-2, -11], [2, -11], [3, -1]], '#d6a53a', 0, 1);
    }
    g.restore();
  }
  function perahu(g, x, y, s, a) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s / 30, s / 30); g.lineJoin = 'round'; g.strokeStyle = '#2e180a'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-1, -1); g.lineTo(-1, -23); g.stroke();
    g.beginPath(); g.moveTo(1, -22); g.quadraticCurveTo(15, -13, 12, -4); g.lineTo(1, -4); g.closePath(); g.fillStyle = '#f4e4bd'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-3, -19); g.quadraticCurveTo(-12, -11, -12, -4); g.lineTo(-3, -4); g.closePath(); g.fillStyle = '#c23a3a'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-15, -4); g.quadraticCurveTo(-9, 5, 0, 5); g.quadraticCurveTo(11, 5, 17, -5); g.quadraticCurveTo(0, 0, -15, -4); g.closePath(); g.fillStyle = '#7a4520'; g.fill(); g.stroke();
    g.restore();
  }

  /* ---------- bakar laut + darat untuk satu kamera ---------- */
  function bakar(k, kosong) {
    const [cl, g] = kanvas(), [cd, d] = kanvas(), [l0, l1, gel, d0, d1] = tema;
    const lg = g.createRadialGradient(W * .5, H * .42, 20, W * .5, H * .5, Math.max(W, H) * .75); lg.addColorStop(0, l0); lg.addColorStop(1, l1); g.fillStyle = lg; g.fillRect(0, 0, W, H);
    /* graticule dan garis angin (rhumb) dari satu pusat, seperti peta pelaut lama */
    g.strokeStyle = 'rgba(240,215,150,.10)'; g.lineWidth = .8; g.beginPath();
    const st = k.s > 70 ? 1 : k.s > 30 ? 2 : 5;
    for (let lo = 40; lo <= 160; lo += st) { const [x] = proj([lo, 0], k); if (x > 0 && x < W) { g.moveTo(x, 0); g.lineTo(x, H) } }
    for (let la = -25; la <= 55; la += st) { const [, y] = proj([0, la], k); if (y > 0 && y < H) { g.moveTo(0, y); g.lineTo(W, y) } }
    g.stroke();
    /* gelang pesisir: air cetek, kemudian garis halus berselang */
    jalurDarat(g, k);
    for (const [w, a] of [[46, .05], [32, .07], [18, .10]]) { g.strokeStyle = `rgba(${gel},${a})`; g.lineWidth = w; g.stroke() }
    for (const [w, a] of [[25, .30], [15, .42], [7, .55]]) { g.strokeStyle = `rgba(${gel},${a})`; g.lineWidth = w; g.stroke(); g.save(); g.globalAlpha = .93; g.strokeStyle = l0; g.lineWidth = w - 1.8; g.stroke(); g.restore() }
    /* darat: kertas berwarna air */
    jalurDarat(d, k); const dg = d.createLinearGradient(0, 0, W * .5, H); dg.addColorStop(0, d0); dg.addColorStop(1, d1); d.fillStyle = dg; d.shadowColor = 'rgba(10,6,4,.55)'; d.shadowBlur = 7 * dpr; d.shadowOffsetY = 2 * dpr; d.fill(); d.shadowColor = 'transparent';
    d.save(); d.clip();
    for (let i = 0; i < 70; i++) { const x = acak(i, 1) * W, y = acak(i, 2) * H, r = 24 + acak(i, 3) * 80, q = d.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 3 ? 'rgba(120,132,70,.13)' : 'rgba(255,240,196,.20)'); q.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = q; d.fillRect(x - r, y - r, 2 * r, 2 * r) }
    jalurDarat(d, k); for (const [w, a] of [[16, .10], [8, .14], [4, .18]]) { d.strokeStyle = `rgba(96,54,22,${a})`; d.lineWidth = w; d.stroke() }
    d.restore(); jalurDarat(d, k); d.strokeStyle = DAKWAT; d.lineWidth = 1.25; d.stroke();
    /* nama laut dan rantau, sebelum gunung supaya tiada huruf tertutup nod */
    const jauh = (x, y, r) => kosong.every(q => Math.abs(q[0] - x) > r + q[2] || Math.abs(q[1] - y) > r * .7 + q[3]), nm = [];
    for (const L of LABEL_PETA) {
      const [x, y] = proj(L.c, k), z = Math.max(8.5, Math.min(13, (L.d ? 2.6 : 2.2) * Math.sqrt(k.s))), n = tr(L.n); if (x < 46 || x > W - 46 || y < 22 || y > H - 22 || (k.s < 11 && /SELAT|TELUK|JAWA/.test(L.n)) || !jauh(x, y, 34)) continue;
      const q = L.d ? d : g; q.save(); q.translate(x, y); q.rotate(L.r * Math.PI / 180); q.font = `${L.d ? 600 : 'italic 600'} ${z}px ${L.d ? 'Cinzel' : "'Cormorant Garamond'"}, Georgia, serif`; q.textAlign = 'center';
      const e = [...n], sp = z * (L.d ? .32 : .22), w = e.map(c => q.measureText(c).width), tot = w.reduce((a, b) => a + b + sp, -sp); let X = -tot / 2; q.textAlign = 'left'; q.fillStyle = L.d ? 'rgba(84,46,18,.62)' : `rgba(${gel},.75)`;
      e.forEach((c, i) => { q.fillText(c, X, 0); X += w[i] + sp }); q.restore(); nm.push([x, y, tot / 2 * Math.abs(Math.cos(L.r / 57.3)) + 6, 10 + tot / 2 * Math.abs(Math.sin(L.r / 57.3))]);
    }
    const lapang = (x, y, r) => jauh(x, y, r) && nm.every(q => Math.abs(q[0] - x) > r + q[2] || Math.abs(q[1] - y) > r * .7 + q[3]);
    const gs = Math.max(7, Math.min(21, k.s * .24)), gp = [];
    for (const [lo, la, z] of [...GUNUNG_PETA].sort((a, b) => b[1] - a[1])) { const [x, y] = proj([lo, la], k), s = gs * z; if (x < -20 || x > W + 20 || y < 8 || y > H + 20 || !lapang(x, y, s) || gp.some(q => Math.hypot(q[0] - x, q[1] - y) < s * 1.3)) continue; gunung(d, x, y, s); gp.push([x, y]) }
    const ps = Math.max(5, Math.min(10, k.s * .11)), jr = ps * 3.4;
    for (let j = 1; j < H / jr; j++) for (let i = 0; i < W / jr; i++) {
      const a = acak(i + 3, j + 7); if (a > .42) continue; const x = (i + acak(j, i)) * jr, y = (j + acak(i, j + 9) * .6) * jr, lo = (x - W / 2) / k.s + k.x, la = -(y - H / 2) / k.s + k.y;
      if (la > 24 || !lapang(x, y - ps / 2, ps) || gp.some(q => Math.abs(q[0] - x) < gs * 1.4 + ps && Math.abs(q[1] - gs / 2 - y) < gs + ps)) continue;
      const m0 = 5 / k.s; if (diDarat(lo, la) && diDarat(lo - m0, la) && diDarat(lo + m0, la) && diDarat(lo, la + m0)) pokok(d, x, y, ps, a / .42);
    }
    return { k, laut: cl, darat: cd };
  }

  /* bingkai emas, vinyet dan mawar kompas: tetap pada skrin */
  let hias = null, kompas = null;
  function bakarHias(P) {
    const [c, g] = kanvas(); hias = c;
    const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .42, W / 2, H / 2, Math.hypot(W, H) * .56); v.addColorStop(0, 'rgba(20,6,4,0)'); v.addColorStop(1, 'rgba(20,6,4,.62)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(232,194,90,.75)'; g.lineWidth = 1.2; g.strokeRect(6.5, 6.5, W - 13, H - 13); g.strokeStyle = 'rgba(232,194,90,.35)'; g.lineWidth = .8; g.strokeRect(10.5, 10.5, W - 21, H - 21);
    for (const [x, y, a] of [[6, 6, 0], [W - 6, 6, 1], [W - 6, H - 6, 2], [6, H - 6, 3]]) { /* pucuk rebung di penjuru */
      g.save(); g.translate(x, y); g.rotate(a * Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(24, 0); g.quadraticCurveTo(9, 3, 7, 7); g.quadraticCurveTo(3, 9, 0, 24); g.closePath(); g.fillStyle = '#7a1a24'; g.fill(); g.strokeStyle = '#e8c25a'; g.lineWidth = 1.1; g.stroke(); g.beginPath(); g.arc(6, 6, 1.8, 0, 7); g.fillStyle = '#e8c25a'; g.fill(); g.restore() }
    /* kompas di penjuru yang paling jauh daripada perhentian */
    const R = Math.max(20, Math.min(32, W * .055)), o = R + 24, S = [[W - o, H - o], [o, H - o], [W - o, o], [o, o]]; let b = S[0], bd = -1;
    for (const q of S) { const u = Math.min(...P.map(p => Math.hypot(p[0] - q[0], (p[1] - 10 - q[1]) * 1.1))); if (u > bd + 12) { bd = u; b = q } }
    kompas = null; if (bd < R + 62) return; kompas = [b[0], b[1], R];
    g.translate(b[0], b[1]); g.beginPath(); g.arc(0, 0, R, 0, 7); g.fillStyle = 'rgba(30,12,8,.38)'; g.fill(); g.strokeStyle = 'rgba(232,194,90,.8)'; g.lineWidth = 1; g.stroke(); g.beginPath(); g.arc(0, 0, R * .72, 0, 7); g.strokeStyle = 'rgba(232,194,90,.4)'; g.stroke();
    for (let i = 0; i < 8; i++) { const L = i % 2 ? R * .6 : R * .98, w = R * .15, a = i * Math.PI / 4; g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, -L); g.lineTo(w, -w); g.lineTo(0, 0); g.closePath(); g.fillStyle = i === 0 ? '#c23a3a' : '#e8c25a'; g.fill(); g.beginPath(); g.moveTo(0, -L); g.lineTo(-w, -w); g.lineTo(0, 0); g.closePath(); g.fillStyle = i === 0 ? '#7a1a24' : '#8a6424'; g.fill(); g.restore() }
    g.fillStyle = '#f6dc8e'; g.font = `700 ${R * .36}px Cinzel, Georgia, serif`; g.textAlign = 'center'; g.fillText(tr('Utara')[0], 0, -R - 4);
  }

  /* ---------- susun atur: perhentian berdekatan berkongsi satu lukisan, nombornya sebaris di bawah ---------- */
  let gugus = [];
  const JR = 33;
  function susun(k = cam) {
    const raw = pts.map(p => proj(p.c, k)), g = [];
    raw.forEach((xy, i) => {
      const G = g.find(G => Math.abs(G.x - xy[0]) < 54 && Math.abs(G.y - xy[1]) < 62);
      if (G) { G.ahli.push(i); const n = G.ahli.length; G.x = (G.x * (n - 1) + xy[0]) / n; G.y = (G.y * (n - 1) + xy[1]) / n }
      else g.push({ x: xy[0], y: xy[1], ahli: [i] });
    });
    const P = [];
    for (const G of g) {
      const n = G.ahli.length; G.w = (n - 1) * JR / 2 + 16;
      G.ahli.forEach((i, q) => { P[i] = [G.x + (q - (n - 1) / 2) * JR, G.y] });
      const kunci = [...new Set(G.ahli.map(i => pts[i].g))];
      G.nama = kunci.map(q => { const T = TEMPAT[q]; return { q, no: G.ahli.filter(i => pts[i].g === q).map(i => pts[i].no).join('·'), t: tr(T.n) + (T.ag ? ' *' : '') } });
      G.ikon = IKON_T[kunci[kunci.length > 1 ? kunci.findIndex(q => (IKON_T[q] || 'istana') === 'istana') : 0] || kunci[0]] || 'istana';
    }
    gugus = g; return P;
  }

  /* ---------- laluan ---------- */
  const DEKAT = 1.3, PEDALAMAN = { gunung: 1, gledang: 1, guamusang: 1, bukitmarak: 1, jembal: 1, bertam: 1 };
  const jr = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function cariRute(a, b) {
    const A = a.c, B = b.c, d = jr(A, B);
    if (d < DEKAT || ((PEDALAMAN[a.g] || PEDALAMAN[b.g]) && d < 2.5)) return [A, B];
    const N = Object.keys(LAUT_NOD), dekat = c => N.reduce((m, k) => jr(LAUT_NOD[k], c) < jr(LAUT_NOD[m], c) ? k : m, N[0]), s = dekat(A), t = dekat(B);
    const D = { [s]: 0 }, dari = {}, buka = new Set([s]);
    while (buka.size) { let u = null; for (const k of buka) if (u === null || D[k] < D[u]) u = k; if (u === t) break; buka.delete(u);
      for (const e of LAUT_SAMBUNG) { const v = e[0] === u ? e[1] : e[1] === u ? e[0] : null; if (!v) continue; const w = D[u] + jr(LAUT_NOD[u], LAUT_NOD[v]); if (D[v] === undefined || w < D[v]) { D[v] = w; dari[v] = u; buka.add(v) } } }
    const J = []; for (let k = t; k; k = dari[k]) J.unshift(LAUT_NOD[k]);
    /* buang nod yang berpatah balik di hujung */
    if (J.length > 1 && jr(A, J[1]) < jr(J[0], J[1])) J.shift(); if (J.length > 1 && jr(B, J[J.length - 2]) < jr(J[J.length - 1], J[J.length - 2])) J.pop();
    return [A, ...J, B];
  }
  /* titik skrin licin (Catmull-Rom) dari nombor ke nombor; laluan ulang dianjak supaya tidak bertindih */
  function titikRute(i, P) {
    const a = P[i], b = P[i + 1]; let K = rute[i].map(c => proj(c)); K[0] = a; K[K.length - 1] = b;
    K = K.filter((q, n) => n === 0 || n === K.length - 1 || (Math.hypot(q[0] - a[0], q[1] - a[1]) > 24 && Math.hypot(q[0] - b[0], q[1] - b[1]) > 24));
    if (K.length === 2) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, q = Math.min(.2, 20 / L); K = [a, [a[0] + dx / 2 - dy * q, a[1] + dy / 2 + dx * q], b] }
    const o = [], n = K.length, sp = i % 2 ? 4 : -4;
    for (let s = 0; s < n - 1; s++) { const p0 = K[s - 1] || K[s], p1 = K[s], p2 = K[s + 1], p3 = K[s + 2] || p2;
      for (let u = 0; u < 12; u++) { const t = u / 12, t2 = t * t, t3 = t2 * t, f = z => .5 * (2 * p1[z] + (p2[z] - p0[z]) * t + (2 * p0[z] - 5 * p1[z] + 4 * p2[z] - p3[z]) * t2 + (3 * p1[z] - p0[z] - 3 * p2[z] + p3[z]) * t3), x = f(0), y = f(1), v = Math.sin(Math.PI * (s + t) / (n - 1)) * sp; o.push([x + v, y + v]) } }
    o.push(b); let L = 0; const T = [0]; for (let q = 1; q < o.length; q++) T.push(L += Math.hypot(o[q][0] - o[q - 1][0], o[q][1] - o[q - 1][1]));
    return { o, T, L };
  }
  function pada(R, u) { const d = u * R.L; let i = 1; while (i < R.T.length - 1 && R.T[i] < d) i++; const a = R.o[i - 1], b = R.o[i], t = (d - R.T[i - 1]) / ((R.T[i] - R.T[i - 1]) || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, b[0] - a[0]] }

  /* perahu hiasan: di laut lapang, jauh daripada perhentian */
  let hiasan = [];
  function cariPerahu(P) {
    hiasan = []; const calon = [];
    for (let j = 1; j < 9; j++) for (let i = 1; i < 11; i++) { const x = (i + acak(i, j) * .5) * W / 12, y = (j + acak(j, i) * .5) * H / 10; if (x < 34 || x > W - 34 || y < 40 || y > H - 30) continue;
      if (kompas && Math.hypot(x - kompas[0], y - kompas[1]) < kompas[2] + 34) continue; const dk = Math.min(...P.map(p => Math.hypot(p[0] - x, p[1] - y))); if (dk < 78) continue;
      if ([[0, 0], [-24, 0], [24, 0], [0, -20], [0, 12]].some(q => diDarat((x + q[0] - W / 2) / cam.s + cam.x, -(y + q[1] - H / 2) / cam.s + cam.y))) continue; calon.push([x, y, dk]) }
    calon.sort((a, b) => b[2] - a[2]); for (const c of calon) { if (hiasan.length >= 2) break; if (hiasan.every(h => Math.hypot(h.x - c[0], h.y - c[1]) > 130)) hiasan.push({ x: c[0], y: c[1], c: [(c[0] - W / 2) / cam.s + cam.x, -(c[1] - H / 2) / cam.s + cam.y] }) }
  }

  /* kawasan yang mesti dibiarkan lapang ketika membakar: [x, y, separuh lebar, separuh tinggi] */
  const lapangan = k => { susun(k); return gugus.map(G => [G.x, G.y - 6, Math.max(G.w, 48), 50 + G.nama.length * 6]) };
  function sediaBakar() {
    if (!W || !H0) return; const P0 = susun(cam); bkA = bakar(cam, lapangan(cam)); bkB = null; campur = 0; bakarHias(P0); cariPerahu(P0);
  }

  function letak(b, lapis, a) { if (!b || a <= .003) return; const s = cam.s / b.k.s, [x, y] = proj([b.k.x, b.k.y]); ctx.globalAlpha = a; ctx.drawImage(b[lapis], x - W / 2 * s, y - H / 2 * s, W * s, H * s); ctx.globalAlpha = 1 }

  function lukisDarat(t) {
    ctx.fillStyle = tema[1]; ctx.fillRect(0, 0, W, H);
    letak(bkA, 'laut', 1); letak(bkB, 'laut', campur);
    /* alun: kilat pendek yang beralih; darat dilukis selepas ini lalu menutup mana-mana yang terlebih */
    if (!KUR) {
      ctx.lineWidth = 1.1; ctx.lineCap = 'round'; const gx = 58, gy = 40, ox = ((cam.x * cam.s) % gx + gx) % gx, oy = ((-cam.y * cam.s) % gy + gy) % gy;
      for (let f = 0; f < 3; f++) { ctx.strokeStyle = `rgba(${tema[2]},${.16 + .16 * Math.sin(t / 1100 + f * 2.1)})`; ctx.beginPath();
        for (let j = -1; j < H / gy + 1; j++) for (let i = -1; i < W / gx + 1; i++) { const r = acak(i + 11, j + 5); if ((r * 3 | 0) !== f) continue; const x = i * gx - ox + gx + r * 34 + Math.sin(t / 1500 + r * 9) * 5, y = j * gy - oy + gy + acak(j, i) * 24; ctx.moveTo(x - 7, y); ctx.quadraticCurveTo(x - 3.5, y - 3.4, x, y); ctx.quadraticCurveTo(x + 3.5, y - 3.4, x + 7, y) }
        ctx.stroke() }
    }
    letak(bkA, 'darat', 1); letak(bkB, 'darat', campur);
    if (campur < .98) for (const [n, h] of hiasan.entries()) { const [x, y] = proj(h.c), b = KUR ? 0 : Math.sin(t / 900 + n * 2); ctx.globalAlpha = (1 - campur) * .92; perahu(ctx, x + (KUR ? 0 : Math.sin(t / 5200 + n * 3) * 9), y + b * 1.6, 21, b * .05); ctx.globalAlpha = 1 }
    /* awan nipis melintas */
    if (!KUR) for (let i = 0; i < 3; i++) { const x = ((acak(i, 4) + t / (90000 + i * 20000)) % 1.3 - .15) * W, y = (.18 + i * .3) * H, r = 70 + i * 22, q = ctx.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, 'rgba(255,250,235,.12)'); q.addColorStop(1, 'rgba(255,250,235,0)'); ctx.save(); ctx.translate(x, y); ctx.scale(1.8, .55); ctx.fillStyle = q; ctx.fillRect(-r, -r, 2 * r, 2 * r); ctx.restore() }
    if (hias) ctx.drawImage(hias, 0, 0, W, H);
  }

  function lukisLaluan(t) {
    const P = susun(), nSeg = P.length - 1, sampai = lakar * nSeg, R = [];
    for (let i = 0; i < nSeg; i++) R.push(titikRute(i, P));
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < nSeg && i < sampai; i++) {
      const r = R[i], fr = Math.min(1, sampai - i), siap = i + 1 < m || (i + 1 === m && !kapal), ini = i === m && !siap;
      const jalur = u => { ctx.beginPath(); ctx.moveTo(r.o[0][0], r.o[0][1]); for (let q = 1; q < r.o.length && r.T[q] <= r.L * u + .5; q++) ctx.lineTo(r.o[q][0], r.o[q][1]) };
      jalur(fr);
      if (siap || (kapal && i === kapal.i)) {
        if (!siap) { ctx.setLineDash([1, 7]); ctx.strokeStyle = 'rgba(58,14,16,.85)'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]); jalur(ease(kapal.t)) }
        ctx.strokeStyle = 'rgba(58,14,16,.85)'; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = '#f2cf6a'; ctx.lineWidth = 2.3; ctx.stroke();
      } else {
        ctx.setLineDash(ini ? [8, 7] : [1, 7]); ctx.lineDashOffset = ini && !KUR ? -t / 55 : 0;
        ctx.strokeStyle = 'rgba(58,14,16,.8)'; ctx.lineWidth = ini ? 4.6 : 4; ctx.stroke(); ctx.strokeStyle = ini ? '#f2cf6a' : '#f6e6bd'; ctx.lineWidth = ini ? 2.2 : 1.9; ctx.stroke(); ctx.setLineDash([]);
      }
    }
    const kini_ = Math.min(m, P.length - 1), ada = i => i <= sampai + .01, gk = !kapal && lakar >= 1 ? gugus.find(G => G.ahli.includes(kini_)) : null;
    /* lukisan tempat; memberi ruang kepada potret jika pahlawan berada di sini */
    const kotak = [];
    for (const G of gugus) {
      if (!ada(G.ahli[0])) continue; const v = KUR ? 1 : Math.min(1, Math.max(0, (sampai - G.ahli[0]) * 3 + (lakar >= 1 || G.ahli[0] === 0 ? 1 : 0)));
      const ix = G === gk ? Math.min(G.x, P[kini_][0]) - 22 : G.x, z = 40 * (.6 + .4 * EASE_.back(v)); ctx.globalAlpha = v; lukisan(ctx, G.ikon, ix, G.y - 17, z); ctx.globalAlpha = 1;
      kotak.push([G.x - G.w, G.y - 52, G.x + G.w, G.y + 17]);
    }
    /* potret pahlawan: berdiri di atas nombornya, atau belayar */
    if (kapal) {
      const q = pada(R[kapal.i], ease(kapal.t)), b = KUR ? 0 : Math.sin(t / 260), kiri = q[2] < 0;
      ctx.save(); ctx.translate(q[0], q[1] + b); if (kiri) ctx.scale(-1, 1); perahu(ctx, 0, 0, 40, b * .06); ctx.restore(); potret(q[0], q[1] - 42, 16, t, 0);
    } else if (gk) { const x = P[kini_][0] + (gk.ahli.length === 1 || P[kini_][0] <= gk.x ? 14 : 8), y = P[kini_][1] - 37; potret(x, y, 17, t, P[kini_][0] - x); kotak.push([x - 20, y - 20, x + 20, y + 24]) }
    /* nama tempat pada papan kertas */
    for (const G of gugus) {
      if (!ada(G.ahli[0])) continue; ctx.font = '700 10.5px Cinzel, Georgia, serif'; const byk = G.nama.length > 1, ns = G.nama.slice(0, 4).map(n => byk ? n.no + '  ' + n.t : n.t), w = Math.max(...ns.map(n => ctx.measureText(n).width)) + 18, h = ns.length * 13 + 8;
      const C = [[G.x, G.y + 21 + h / 2], [G.x + G.w + 8 + w / 2, G.y], [G.x - G.w - 8 - w / 2, G.y], [G.x, G.y - 58 - h / 2]].map(([x, y]) => [Math.max(w / 2 + 14, Math.min(W - w / 2 - 14, x)), y]);
      const nilai = ([x, y], n) => { let s = n * 6; if (y + h / 2 > H - 13 || y - h / 2 < 13) s += 400; for (const k of kotak) { const ox = Math.min(x + w / 2, k[2]) - Math.max(x - w / 2, k[0]), oy = Math.min(y + h / 2, k[3]) - Math.max(y - h / 2, k[1]); if (ox > 0 && oy > 0) s += 60 + ox * oy } if (kompas && Math.abs(x - kompas[0]) < w / 2 + kompas[2] && Math.abs(y - kompas[1]) < h / 2 + kompas[2]) s += 90; return s };
      const [x, y] = C.reduce((a, b, n) => { const s = nilai(b, n); return s < a[1] ? [b, s] : a }, [C[0], 1e9])[0];
      kotak.push([x - w / 2, y - h / 2, x + w / 2, y + h / 2]);
      const x0 = x - w / 2, y0 = y - h / 2, e = 5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + w, y0); ctx.lineTo(x0 + w + e, y0 + h / 2); ctx.lineTo(x0 + w, y0 + h); ctx.lineTo(x0, y0 + h); ctx.lineTo(x0 - e, y0 + h / 2); ctx.closePath();
      ctx.fillStyle = 'rgba(20,8,4,.4)'; ctx.save(); ctx.translate(0, 2); ctx.fill(); ctx.restore(); ctx.fillStyle = '#f3e2b8'; ctx.fill(); ctx.strokeStyle = '#7a4a1c'; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.textBaseline = 'middle'; ns.forEach((n, q) => { const yy = y0 + 4.5 + 13 * q + 6.5; if (byk) { ctx.textAlign = 'left'; ctx.fillStyle = '#9a2430'; const a = G.nama[q].no; ctx.fillText(a, x0 + 9, yy); ctx.fillStyle = '#3a1c0c'; ctx.fillText(G.nama[q].t, x0 + 9 + ctx.measureText(a + '  ').width, yy) } else { ctx.textAlign = 'center'; ctx.fillStyle = '#3a1c0c'; ctx.fillText(n, x, yy) } }); ctx.textBaseline = 'alphabetic';
    }
    return P;
  }
  const EASE_ = { back: u => { const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2) } };
  /* medalion potret; ekor = anjakan mendatar ke nombor di bawahnya */
  function potret(x, y, r, t, ekor) {
    const gl = KUR ? 0 : (Math.sin(t / 420) + 1) / 2; ctx.beginPath(); ctx.arc(x, y, r + 5 + gl * 3, 0, 7); ctx.fillStyle = `rgba(255,224,130,${.2 + gl * .14})`; ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 6, y + r - 2); ctx.lineTo(x + ekor * .7, y + r + 8); ctx.lineTo(x + 6, y + r - 2); ctx.fillStyle = '#e8c25a'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r + 2.6, 0, 7); ctx.fillStyle = '#5a1018'; ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip(); if (imgOk) ctx.drawImage(img, x - r, y - r, r * 2, r * 2); else { ctx.fillStyle = '#56131c'; ctx.fill() } ctx.restore();
    ctx.beginPath(); ctx.arc(x, y, r + .4, 0, 7); ctx.strokeStyle = '#f2cf6a'; ctx.lineWidth = 2.2; ctx.stroke();
  }

  /* butang DOM di atas kanvas */
  function letakButang(P) {
    const bs = lap.children;
    for (let i = 0; i < bs.length; i++) {
      const b = bs[i], k = +b.dataset.pi, p = P[k];
      const muncul = lakar * Math.max(1, P.length - 1) >= k - .01;
      b.style.transform = `translate(${p[0]}px,${p[1]}px)`;
      b.style.opacity = muncul ? 1 : 0;
    }
  }

  function frame(now) {
    raf = 0;
    if (!cv || cv.offsetParent === null || document.hidden) return;
    if (now - last < 32) { raf = requestAnimationFrame(frame); return }
    last = now;
    let gerak = false;
    if (camT < 1) { camT = Math.min(1, camT + 32 / camDur); const e = ease(camT); cam = { x: camA.x + (camB.x - camA.x) * e, y: camA.y + (camB.y - camA.y) * e, s: camA.s * Math.pow(camB.s / camA.s, e) }; campur = cA + (cB - cA) * e; gerak = true }
    if (lakar < 1) { lakar = Math.min(1, (now - lakarT0) / 1900); gerak = true }
    if (kapal) {
      if (now < kapal.mula) gerak = true;
      else { kapal.t = Math.min(1, (now - kapal.mula) / kapal.dur); gerak = true; if (kapal.t >= 1) { const cb = kapal.cb; kapal = null; cb && cb() } }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lukisDarat(now - t0);
    const P = lukisLaluan(now - t0);
    letakButang(P);
    /* laut sentiasa beralun perlahan; tanpa gerakan lain, ~15 fps sudah cukup */
    if (!KUR) { if (!gerak) last += 34; raf = requestAnimationFrame(frame) }
    else if (gerak) raf = requestAnimationFrame(frame);
  }
  function minta() { if (!raf) raf = requestAnimationFrame(frame) }

  function saiz() {
    if (!cv) return;
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    if (H0) { cam = muatSemua(); camT = 1; sediaBakar() }
    minta();
  }

  return {
    pasang(c, l) {
      cv = c; lap = l; ctx = cv.getContext('2d');
      if (typeof ResizeObserver !== 'undefined') new ResizeObserver(saiz).observe(cv); else addEventListener('resize', saiz);
      document.addEventListener('visibilitychange', minta);
      /* nama laut dibakar: ulang sekali bila fon Cinzel tiba, dan bila bahasa bertukar */
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (H0 && !kapal) { sediaBakar(); minta() } });
    },
    /* tunjuk(H, urutan, kemajuan, {belayar:true} untuk animasi dari m-1 ke m) */
    tunjuk(Hk, urut, maju, opt = {}) {
      const baru = H0 !== Hk; H0 = Hk; m = maju;
            pts = urut.map(S => { const T = TEMPAT[S.g] || TEMPAT.melaka; return { g: S.g, c: T.c, t: T } });
      pts.forEach((p, i) => { p.no = urut[i].prolog ? 'P' : String(Hk.pr ? i : i + 1) });
      rute = pts.slice(1).map((p, i) => cariRute(pts[i], p)); tema = TEMA[TEMA_H[Hk.id]] || TEMA.laut;
      img.src = PORTRET[Hk.h]; imgOk = img.complete && img.naturalWidth > 0;
      lap.innerHTML = urut.map((S, i) => {
        const T = TEMPAT[S.g] || TEMPAT.melaka, st = i < maju ? 'selesai' : i === maju ? 'kini' : 'kunci';
        const no = S.prolog ? 'P' : (Hk.pr ? i : i + 1);
        return `<button class="pn ${st}" data-pi="${i}" data-i="${i}"${st === 'kunci' ? ' disabled' : ''} aria-label="${S.prolog ? 'Prolog' : 'Perhentian ' + no}: ${esc(S.t)}, ${esc(T.n)}${st === 'kunci' ? ', terkunci' : ''}"><b>${no}</b></button>`;
      }).join('');
      saiz();
      const semua = muatSemua();
      if (opt.belayar && maju > 0 && maju < urut.length) {
        /* zum ke pasangan perhentian, kemudian belayar */
        cam = semua; camT = 1; lakar = 1;
        const dk = muat(rute[maju - 1], 56, 3);
        if (dk.s > semua.s * 1.15 && W && !KUR) { const s0 = cam; bkB = bakar(dk, lapangan(dk)); cam = s0; keKamera(dk, 900, 1) }
        kapal = { i: maju - 1, t: 0, mula: kini() + (KUR ? 0 : 700), dur: KUR ? 1 : 2400, cb: () => { keKamera(semua, 1100, 0); opt.selesai && opt.selesai() } };
        m = maju;
      } else {
        kapal = null; cam = semua; camT = 1;
        if (baru && !KUR) { lakar = 0; lakarT0 = kini() } else lakar = 1;
      }
      minta();
    },
    _keadaan() { return { gugus: gugus.length, rute: rute.map(r => r.length), lakar, kapal: !!kapal, camT, n: pts.length, W, H } }
  };
})();
