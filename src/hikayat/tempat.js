/* ===== TEMPAT & PETA NUSANTARA =====
   Koordinat [bujur, lintang] untuk setiap perhentian. ag:1 = lokasi anggaran
   (tempat sebenar tidak dinyatakan atau tidak diketahui); peta menulis "anggaran".
   Peta ini untuk mengenal rantau, bukan untuk mengukur jarak. */
const TEMPAT = {
  palembang:  { n: 'Palembang', c: [104.75, -2.99] },
  temasik:    { n: 'Temasik', c: [103.85, 1.29] },
  bertam:     { n: 'Bertam, Melaka', c: [102.2, 2.3] },
  melaka:     { n: 'Melaka', c: [102.25, 2.19] },
  china:      { n: 'Istana Ming, China', c: [118.8, 32.0], ag: 1 },
  lautcina:   { n: 'Laut China Selatan', c: [109.5, 9.0], ag: 1 },
  kelang:     { n: 'Kelang', c: [101.45, 3.04] },
  batupahat:  { n: 'Perairan Batu Pahat', c: [102.8, 1.75] },
  gunung:     { n: 'Gunung tempat berguru', c: [102.55, 2.9], ag: 1 },
  majapahit:  { n: 'Majapahit, Jawa', c: [112.38, -7.55] },
  gledang:    { n: 'Gunung Ledang', c: [102.6, 2.37] },
  pahang:     { n: 'Pahang', c: [103.36, 3.49] },
  lautpahang: { n: 'Laut, Pahang ke Melaka', c: [104.1, 2.6], ag: 1 },
  bintan:     { n: 'Bintan', c: [104.5, 1.08] },
  kampar:     { n: 'Kampar', c: [101.4, 0.35], ag: 1 },
  johor:      { n: 'Seluyut, Johor', c: [103.95, 1.85], ag: 1 },
  batusawar:  { n: 'Batu Sawar, Johor', c: [103.85, 1.72], ag: 1 },
  aceh:       { n: 'Aceh', c: [95.32, 5.55] },
  inongbalee: { n: 'Benteng Inong Balee', c: [95.6, 5.62], ag: 1 },
  samalanga:  { n: 'Samalanga', c: [96.36, 5.2] },
  kelantan:   { n: 'Kelantan', c: [102.24, 6.13] },
  bukitmarak: { n: 'Bukit Marak', c: [102.18, 5.95], ag: 1 },
  jembal:     { n: 'Jembal', c: [102.32, 6.02], ag: 1 },
  guamusang:  { n: 'Gunung Chinta Wangsa, Gua Musang', c: [101.97, 4.88] },
  siam:       { n: 'Istana Siam', c: [100.6, 14.8], ag: 1 },
  riau:       { n: 'Riau', c: [104.43, 0.92] },
  pontianak:  { n: 'Pontianak', c: [109.33, -0.03] },
  langkawi:   { n: 'Langkawi', c: [99.8, 6.35] },
  kedah:      { n: 'Kedah', c: [100.37, 6.12] }
};

/* Garis pantai sebenar: Natural Earth 1:10m (domain awam), dipermudah oleh tools/pesisir.mjs dan disuntik
   oleh binaan sebagai PESISIR (satu rentetan "polyline" 0.01 darjah bagi setiap poligon, terbesar dahulu). */
const DARAT = PESISIR.map(s => {
  const P = []; let i = 0, x = 0, y = 0;
  const v = () => { let b, r = 0, k = 0; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << k; k += 5 } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1 };
  while (i < s.length) { x += v(); y += v(); P.push([x / 100, y / 100]) }
  return P;
});

/* nama laut dan rantau untuk hiasan peta */
const LABEL_PETA = [
  { n: 'SELAT MELAKA', c: [99.75, 3.55], r: 43 },
  { n: 'LAUT CHINA SELATAN', c: [111.5, 11.5], r: 0 },
  { n: 'LAUT JAWA', c: [111, -5.0], r: 0 },
  { n: 'LAUTAN HINDI', c: [92, 0], r: 0 },
  { n: 'TELUK SIAM', c: [101.6, 10.0], r: 0 },
  { n: 'SUMATERA', c: [101.9, -1.2], r: 47, d: 1 },
  { n: 'JAWA', c: [109.6, -7.15], r: 8, d: 1 },
  { n: 'BORNEO', c: [113.6, 0.4], r: 0, d: 1 },
  { n: 'SIAM', c: [102.2, 16.2], r: 0, d: 1 },
  { n: 'CHINA', c: [110.5, 28.5], r: 0, d: 1 },
  { n: 'INDIA', c: [78.6, 18.5], r: 0, d: 1 }
];
/* banjaran untuk lukisan gunung: [bujur, lintang, saiz] */
const GUNUNG_PETA = [
  [101.05, 5.7, 1], [101.35, 5.15, 1.1], [101.4, 4.6, 1.2], [101.6, 4.1, 1], [101.85, 3.55, .9], [102.3, 4.65, 1.25], [102.9, 4.2, .8],
  [96.3, 4.75, 1], [97.1, 4.0, 1.2], [97.8, 3.35, 1], [98.7, 2.45, 1], [99.4, 1.4, 1], [100.1, .3, 1], [100.6, -.75, 1.1], [101.3, -1.75, 1.2], [102.2, -2.9, 1], [103.0, -3.9, 1], [104.0, -4.95, .9],
  [106.8, -6.75, .9], [107.8, -7.15, 1], [109.2, -7.25, 1.1], [110.4, -7.45, 1.1], [111.2, -7.65, 1], [112.95, -7.95, 1.3], [114.1, -8.1, 1],
  [115.3, 1.9, 1], [114.6, 2.8, 1], [115.6, 3.9, 1], [116.55, 6.05, 1.4], [112.9, 1.3, .9], [116.0, -1.2, .8],
  [107.4, 15.0, 1], [105.0, 18.6, 1], [108.1, 12.6, .9], [98.9, 14.8, 1], [98.5, 18.2, 1.1], [94.4, 20.5, 1],
  [100.8, 25, 1.2], [99.5, 29, 1.4], [103.6, 31, 1.4], [106.5, 27, 1], [112.5, 25.6, 1], [117.0, 27.2, 1], [109.2, 32.8, 1.1], [92, 28.3, 1.6], [86, 28.6, 1.6], [76.4, 13, .9], [74.6, 17, .9]
];
/* laluan air utama: nod dan sambungan. Peta memilih laluan terpendek supaya pelayaran tidak merentas daratan.
   Ini gambaran laluan yang munasabah, bukan catatan pelayaran sebenar. */
const LAUT_NOD = {
  ach: [95.5, 6.0], u1: [97.8, 5.6], s1: [99.7, 4.0], s2: [100.85, 2.85], mlk: [102.0, 2.0], s3: [103.05, 1.33], sg: [103.75, 1.13], tmr: [104.6, 1.45],
  joh: [104.5, 2.4], phg: [103.9, 3.6], trg: [103.7, 5.0], kel: [102.6, 6.5], tls: [101.4, 9.5], tln: [100.6, 12.7], lcs: [107.5, 6.5], ptn: [108.6, .1], ktm: [107.2, .4],
  n1: [110.6, 12.5], n2: [114.8, 19.5], n3: [119.2, 23.9], n4: [122.8, 28.8], n5: [122.3, 31.4], lgk: [99.5, 6.15], kdh: [100.1, 5.9],
  rio: [104.05, .55], bka: [105.0, -1.85], bk2: [105.9, -2.95], jw0: [106.8, -4.6], jw1: [109.5, -5.9], jw2: [112.4, -6.6]
};
const LAUT_SAMBUNG = 'ach-u1 u1-s1 u1-lgk lgk-kdh kdh-s1 s1-s2 s2-mlk mlk-s3 s3-sg sg-tmr tmr-joh joh-phg phg-trg trg-kel kel-tls tls-tln tmr-lcs trg-lcs lcs-n1 n1-n2 n2-n3 n3-n4 n4-n5 tmr-ktm ktm-ptn sg-rio rio-bka rio-ktm bka-bk2 bk2-jw0 jw0-jw1 jw1-jw2'.split(' ').map(e => e.split('-'));
