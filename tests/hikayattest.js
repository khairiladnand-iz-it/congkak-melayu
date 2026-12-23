/* Hikayat Pahlawan: integriti bahan akademik, cerita, peta dan avatar.
   node tests/hikayattest.js  (memuatkan sumber terus, tanpa DOM) */
const fs = require('fs'), vm = require('vm'), path = require('path');
const R = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const hr = R('src/js/harian.js');
const src = 'const PESISIR=' + R('src/assets/pesisir.json') + ';\nconst AVATAR=' + R('src/assets/watak.json') + ';\n' + R('src/js/engine.js') + '\n' + hr.slice(hr.indexOf('const RNG'), hr.indexOf('const Harian'))
  + ['data', 'cerita', 'avatar', 'watak', 'tempat'].map(n => R('src/hikayat/' + n + '.js')).join('\n')
  + '\n;({Rules,AI,RNG,LABEL,JLAWAN,TAHAP,PROLOG,HIKAYAT,CERITA,WATAK,TEMPAT,DARAT,LAUT_NOD,LAUT_SAMBUNG,Avatar,avatarWatak})';
const X = vm.runInNewContext(src, { console, Math });
const { Rules, RNG, LABEL, JLAWAN, TAHAP, HIKAYAT, CERITA, WATAK, TEMPAT, DARAT } = X;

let ok = true, n = 0;
const chk = (c, m) => { n++; if (!c) { ok = false; console.log('FAIL', m) } };

/* ---- data ---- */
chk(HIKAYAT.length === 16, '16 hikayat');
const ids = new Set(HIKAYAT.map(H => H.id)); chk(ids.size === 16, 'id hikayat unik');
const hs = new Set(HIKAYAT.map(H => H.h)); chk(hs.size === 16, 'setiap pahlawan sekali sahaja');
chk(!hs.has(13) && !hs.has(14), 'Puteri Gunung Ledang dan Puteri Santubong dikecualikan (tiada sauh sejarah)');
const TEKS = JSON.stringify(HIKAYAT);
chk(!/perlu semakan/i.test(TEKS), 'tiada butiran "(perlu semakan)" yang dibina');
chk(!/\bsekolah\b|\bkelas\b/i.test(TEKS + R('src/tpl.html') + R('src/js/hikayat.js')), 'tiada perkataan sekolah/kelas');
let rekaan = 0;
for (const H of HIKAYAT) {
  for (const k of ['id', 'n', 'z', 'p', 'j', 'i', 'e', 'es']) chk(typeof H[k] === 'string' && H[k].length > 0, `${H.id}: medan ${k}`);
  chk(H.h >= 0 && H.h < 18, `${H.id}: potret wujud`);
  chk(LABEL[H.j], `${H.id}: label utama sah`);
  chk(H.st.length === 4, `${H.id}: 4 perhentian`);
  const sem = (H.pr ? [H.pr] : []).concat(H.st);
  for (const [i, S] of sem.entries()) {
    const w = `${H.id}#${i}`;
    for (const k of ['t', 'l', 'o', 'j', 'k', 's']) chk(typeof S[k] === 'string' && S[k].trim().length > 0, `${w}: medan ${k}`);
    chk(typeof S.ringkas === 'string' && S.ringkas.length > 0 || H.pr === S, `${w}: ringkasan asal kekal`);
    chk(LABEL[S.j], `${w}: label sah (${S.j})`);
    chk(JLAWAN[S.o], `${w}: jenis lawan sah (${S.o})`);
    chk(S.s.length >= 8, `${w}: sumber dinyatakan`);
    if (S.j === 'rekaan' || S.o === 'rekaan') { rekaan++; chk(typeof S.r === 'string' && S.r.length > 30, `${w}: rekaan WAJIB ada penyataan`) }
    else chk(!S.r, `${w}: penyataan rekaan hanya pada adegan/lawan rekaan`);
    if (S.j === 'rekaan') chk(/rekaan/i.test(S.r), `${w}: penyataan menyebut perkataan "rekaan"`);
    if (S.h != null) chk(S.h >= 0 && S.h < 18, `${w}: potret lawan wujud`);
    chk(!/["“][^"”]{3,}["”]\s*(kata|titah|ujar)/i.test([].concat(S.a).join(' ')), `${w}: tiada dialog rekaan di mulut tokoh`);
  }
}
/* ---- cerita, peta, avatar ---- */
const dipakai = new Set();
for (const H of HIKAYAT) {
  chk(CERITA[H.id] && CERITA[H.id].st.length === H.st.length, `${H.id}: cerita untuk setiap perhentian`);
  chk(typeof H.i2 === 'string' && H.i2.length > 40, `${H.id}: pembukaan tambahan`);
  for (const [i, S] of (H.pr ? [H.pr] : []).concat(H.st).entries()) {
    const w = `${H.id}#${i}`;
    chk(Array.isArray(S.a) && S.a.length >= 3 && S.a.every(p => p.length > 20), `${w}: sekurang-kurangnya 3 babak cerita`);
    chk(typeof S.b === 'string' && S.b.length > 15, `${w}: penutup selepas menang`);
    chk(TEMPAT[S.g], `${w}: tempat peta wujud (${S.g})`);
    chk(S.h != null || (S.w && WATAK[S.w]), `${w}: lawan ada potret atau avatar`);
    if (S.w) { dipakai.add(S.w); chk(WATAK[S.w].o === S.o, `${w}: jenis watak ${S.w} sepadan dengan perhentian`) }
    chk(!S.a.some(p => /[“"][^”"]{4,}[”"]/.test(p) && !/ghaib/.test(p)), `${w}: tiada dialog dalam narasi`);
    if (S.o === 'rekaan') chk(S.a.join(' ').match(/rekaan|ditambah|dicipta|tidak wujud/i), `${w}: narasi menyatakan lawan rekaan`);
  }
}
for (const id in WATAK) {
  chk(dipakai.has(id), `watak ${id} digunakan dalam sekurang-kurangnya satu perhentian`);
  const v = X.avatarWatak(id); chk((/^<svg[\s\S]*<\/svg>$/.test(v) || /^<img src="data:image\/webp/.test(v)) && !(/^<svg/.test(v) && /undefined|NaN/.test(v)), `avatar ${id} sah`);
  chk(JLAWAN[WATAK[id].o] && WATAK[id].d.length > 8, `watak ${id}: jenis dan keterangan`);
}
const AV = JSON.parse(R('src/assets/watak.json'));
for (const id in AV) chk(WATAK[id], `potret roster ${id} sepadan dengan watak`);
chk(Object.keys(AV).length >= 50, 'potret chibi roster untuk hampir semua watak (' + Object.keys(AV).length + ')');
chk(Object.keys(WATAK).length >= 50, 'avatar untuk semua watak sampingan (' + Object.keys(WATAK).length + ')');
for (const k in TEMPAT) { const c = TEMPAT[k].c; chk(c[0] > 60 && c[0] < 125 && c[1] > -10 && c[1] < 40, `tempat ${k} dalam rantau peta`) }
chk(DARAT.length > 100 && DARAT.every(p => p.length >= 4 && p.every(c => c[0] >= 39 && c[0] <= 161 && c[1] >= -26 && c[1] <= 56)), 'poligon darat sah');
{ const dlm = (x, y) => DARAT.some(P => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d });
  chk(dlm(102.4, 3.2) && dlm(101.9, 4.9) && dlm(112.4, -7.5) && dlm(118.8, 32), 'garis pantai: Semenanjung, Jawa dan China ialah darat');
  for (const k in X.LAUT_NOD) chk(!dlm(...X.LAUT_NOD[k]), `nod laut ${k} berada di air`);
  for (const [a, b] of X.LAUT_SAMBUNG) { chk(X.LAUT_NOD[a] && X.LAUT_NOD[b], `sambungan ${a}-${b} sah`) } }
chk(rekaan >= 7, 'jurang sumber diisi rekaan yang dinyatakan (' + rekaan + ')');
/* label tidak dinaikkan: tokoh yang dipertikai kekal dipertikai */
const by = id => HIKAYAT.find(H => H.id === id);
chk(by('malahayati').j === 'pertikai', 'Malahayati dipertikai');
chk(by('tuah').j === 'pertikai', 'Hang Tuah dipertikai');
chk(by('siti').st.every(S => S.j === 'lagenda'), 'Cik Siti Wan Kembang: semua lagenda');
chk(by('nadim').pr && by('nadim').pr.j === 'lagenda', 'Hang Nadim: kisah todak ialah prolog lagenda');

/* ---- tahap perlawanan: dimainkan oleh Match permainan utama ---- */
for (const T of TAHAP.concat([X.PROLOG])) chk(T.lvl >= 1 && T.lvl <= 3 && T.biji >= 3 && T.biji <= 7, `tahap ${T.n} sah untuk AI dan papan`);
RNG.off();
console.log(ok ? `HIKAYAT OK (${n} semakan, ${rekaan} rekaan dinyatakan)` : 'HIKAYAT GAGAL');
process.exit(ok ? 0 : 1);
