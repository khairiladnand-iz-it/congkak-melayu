# Congkak Melayu — nota untuk sesi Claude

Permainan congkak tradisional, satu fail HTML kendiri, tiada rangka kerja.
Repo ini ialah **sumber kebenaran tunggal**. Artifact Claude hanyalah keluaran binaan.

## Peraturan penting

0. **Jangan guna perkataan "sekolah"** (atau "kelas", "Apa Baharu") dalam teks pemain. Tujuan pendidikan
   disebut sebagai **kegunaan akademik**. Skrin sejarah perubahan dinamakan **Changelog**.

1. **Jangan sekali-kali edit `dist/index.html`.** Ia dijana. Edit fail dalam `src/`, kemudian bina semula.
2. Setiap perubahan mesti lulus `bash tools/test.sh` sebelum disiarkan.
3. Kod menulis teks pemain dalam **Bahasa Melayu** (bahasa sumber). Setiap teks baharu **mesti** ada
   terjemahan Inggeris dalam `src/i18n/en.json` — `bash tools/test.sh` gagal jika tidak (lihat *Dwi bahasa*).
   Komen kod kekal Melayu.
4. Jangan tambah kebergantungan npm kepada keluaran. Ia mesti kekal satu fail yang boleh dibuka terus.
   Pengecualian, semuanya melalui `import()` **hanya bila diperlukan**: PeerJS (`p2p.js`, mod dalam talian)
   dan Firebase (`fb.js`, akaun dan pelayan dalam talian). Permainan mesti tetap berfungsi penuh tanpanya
   (tanpa internet, dalam artifact, atau bila `src/firebase.json` kosong).

## Sejarah perubahan (WAJIB pada setiap siaran)

`src/changelog.json` ialah **satu-satunya sumber**: binaan menyuntiknya sebagai `CHANGELOG`
(skrin **Changelog**, lencana versi di menu) dan menjana `CHANGELOG.md`. Jangan edit `CHANGELOG.md`.
Peraturan (skill build-game-changelog): **satu versi = satu penyiaran GitHub Pages yang berjaya dan
mengubah apa yang pemain terima** (ujian/CI sahaja tidak dikira; penyiaran gagal tidak dikira).
Patch naik satu setiap siaran (0.9.x). Tambah tepat satu entri baharu di atas dengan `"sha":"pending"`,
`"run":null`; pada siaran berikutnya isi sha/run entri itu daripada `gh run list`. Binaan gagal jika
versi tidak berturutan, tarikh mundur, ID berulang, atau lebih satu `pending`. Nota untuk pemain:
hasil yang mereka rasa, bukan mesej commit. Diuji oleh `tests/changelogtest.js` dan `tests/changelog.py`.

## Binaan

```bash
python3 tools/build.py            # -> dist/ (web + PWA)   <- untuk GitHub Pages
python3 tools/build.py --single --out fail.html   # satu fail tanpa PWA <- untuk artifact Claude
bash tools/test.sh                # bina + sintaks + 6 set ujian
```

Binaan menukar semua seni JPEG kepada WebP (−22%). `--no-webp` untuk melangkaunya.
Seni pahlawan sudah dibesarkan 2x (potret 720/512px, poster 1920px) dengan `tools/perbesar_seni.py`, dan avatar
watak 4x→256px oleh `tools/watak_avatar.py`; kedua-duanya guna `tools/w2x.py` (waifu2x upconv_7 anime dalam numpy).
Berat model tiada dalam repo: `git clone --filter=blob:none --sparse https://github.com/lltcggie/waifu2x-caffe` +
`sparse-checkout set bin/models/upconv_7_anime_style_art_rgb`, kemudian `W2X_MODELS=<folder itu>`. Jangan besarkan dua kali
(skrip melangkau imej yang sudah besar). Seni baharu: besarkan dahulu sebelum dimasukkan.

## Dwi bahasa (BM / EN)

`src/js/i18n.js` (`I18N`, `TR()`), fail pertama dalam `JS_ORDER`. Kod **tidak** memanggil fungsi terjemahan
untuk HTML: `MutationObserver` menukar setiap nod teks dan atribut (`title`, `placeholder`, `aria-label`, `alt`)
yang padan dengan kamus `src/i18n/en.json` (Melayu → Inggeris, disuntik sebagai `I18N_EN`) sebelum skrin dilukis.
Teks asal diingati, jadi kembali ke BM tidak perlu lukis semula. Pilihan: butang `.lng` (BM/EN) di menu hadapan,
`#pilihlang` kali pertama (dilangkau bila `navigator.webdriver`), `?lang=en`, disimpan dalam `cm15lang`.

Padanan: (1) tepat pada teras teks (emoji/tanda baca/ruang di hujung dikekalkan), (2) corak `#` = nilai berubah
(`"Peringkat # terbuka"`, `"# mula dahulu"`; nilai dalam `#` diterjemah juga), (3) ayat bercantum dipecah pada
` · `, ` — `, `. `, `: `. Corak menangkap `[^·]*` supaya corak pendek seperti `"# lawan #"` tidak menelan ayat bercantum.

- **Teks baharu**: jalankan `python3 tools/i18n_extract.py` — ia menyenaraikan setiap rentetan dalam `src/`
  (termasuk `${...}` → `#` dan `changelog.json`) yang tiada dalam `en.json` atau `abai.json` (bukan teks: kelas CSS,
  nama khas yang sama dalam kedua-dua bahasa). Tambah terjemahan, kemudian ujian lulus.
- Teks pemain sendiri (nick, sembang) dalam elemen `translate="no"`. Kanvas tiada DOM: guna `TR('teks')`.
- Kamus dikunci pada **teks Melayu tepat**. Bila mengubah ayat Melayu, ubah kuncinya dalam `en.json` juga.
- Istilah: biji = seeds, rumah ibu = storehouse, tikam = strike, tangkis = parry, Semangat = Spirit,
  Jurus Gemilang = Glorious Technique, Kembara = Journey, Pangkat = Rank, sejarah/lagenda/dipertikai/rekaan =
  History/Legend/Disputed/Fiction. "Hikayat", "congkak", "keris", "silat", gelaran (Bendahara, Laksamana dalam nama) kekal.
- Diuji oleh `tests/i18ntest.js` (padanan), `tools/i18n_extract.py` (liputan, dalam `test.sh`) dan
  `tests/i18n.py` (pelayar: setiap skrin + satu perlawanan penuh dalam EN, tukar balik ke BM; CI).

## Akaun & pelayan dalam talian (Firebase)

`src/js/fb.js` (`FB`) + `src/js/akaun.js` (`Akaun`, lapisan `#akaun`, butang `#akb` di `.util`). Konfigurasi dalam
`src/firebase.json` (disuntik sebagai `FB_CONFIG`). **Kosong `{}` = dimatikan**: `#akb` tersembunyi, Store guna akaun
Claude seperti dahulu, dalam talian guna PeerJS. Panduan penyediaan: `FIREBASE.md`; peraturan: `database.rules.json`.

- Log masuk Google/Facebook (`FB.login`). Pemain tanpa akaun guna Anonymous; bila log masuk, akaun **dipaut**
  (`linkWithPopup`) supaya UID kekal. Instagram tiada log masuk pihak ketiga — Akaun menyuruh guna Facebook.
- `Store.kind==='fb'`: kemajuan di `users/<uid>/congkak` = `{d: JSON, t}`; gabung ikut nilai tertinggi (`Prof.merge`).
  `cm15fb=1` memulihkan sesi semasa `Prof.autoSync`. Nick lalai = nama pertama akaun (jika lulus `Tapis`).
- `Rm._init` memilih **Firebase dahulu** (`Rm.mode==='fb'`), kemudian P2P, kemudian bilik Claude. `FB._wrap(nama)`
  meniru ruang nama bilik Claude: kehadiran `rooms/<n>/p/<peer>` (onDisconnect), mesej `rooms/<n>/m` (data sebagai
  rentetan JSON — RTDB merosakkan tatasusunan bernull; pengirim memadam selepas 30 s).
- **Dua perangkap yang sudah dibaiki**: (1) `pushPeers` tidak berjalan selagi tiada pendengar `onPeers`, jika tidak
  senarai `joined` "habis" sebelum `Net.roomPeers` melanggan dan jabat tangan pahlawan tidak berlaku; (2) mesej yang
  tiba sebelum topik dilanggan ditimbal (`tunda`), bukan dibuang. Dan dalam `Net`: selepas `await Rm.join`, jangan set
  `stage='rmwait'` jika `this.open` sudah benar (rakan dikesan semasa join → dulu tersangkut "menunggu rakan").
- Ujian: `tests/online.py` penguji 6/6b/7 melencongkan `gstatic.com/firebasejs/*` ke `tests/mock_firebase/`
  (salinan per tab + delta `BroadcastChannel`; jangan guna localStorage untuk mock — ketinggalan antara proses).
  Konteks ujian mesti `service_workers='block'`, jika tidak service worker memintas `import()` daripada laluan Playwright.

## Susunan `src/js` (susunan binaan penting — lihat `JS_ORDER` dalam `tools/build.py`)

| Fail | Isi |
|---|---|
| `i18n.js` | `I18N`, `TR()` — dwi bahasa (fail pertama) |
| `engine.js` | Peraturan congkak tulen, tiada DOM. `Rules.sow()` memulangkan `{b,ev,extra,cap,lap}` |
| `ui.js` | HEROES, ELEM, SK, skrin, dan **Duel** (dipotong oleh build mengikut penanda komen) |
| `new_a.js` | `DEF` tetapan lalai, `fixCfg()`, `SITE` |
| `harian.js` | `RNG` boleh benih + `Harian` — teka-teki harian |
| `kisah.js` | `KISAH` 18 kad pahlawan (sejarah/lagenda/dipertikai) + `Kisah` |
| `log.js` | `Log`/`VERSI` — skrin Changelog daripada `CHANGELOG` (disuntik oleh binaan) |
| `ikon.js` | `IKON.svg(emoji)` — ikon SVG seragam bagi jurus, senjata dan zarah kesan jurus (ganti emoji; kunci = emoji asal dalam data) |
| `senjata.js` | `SENJATA` 7 senjata pusaka (buka ikut level, kad sejarah bersumber) + `Senjata` |
| `prof.js`→`prog.js` | `Prof` (XP, biji permata, nick), `Store` (keupayaan `db`) |
| `quest.js` | `CAMP` 16 peringkat Kembara, misi harian, lencana |
| `music.js` | `Mus` pemain lagu latar + muzik duel dan leitmotif sintetik, `Snd` kesan bunyi |
| `fb.js` | `FB` — Firebase Auth + Realtime Database; ruang nama bilik gaya Claude atas RTDB |
| `p2p.js` | `P2P` — PeerJS (MIT) dibungkus menjadi ruang nama gaya bilik Claude; topologi bintang |
| `net.js` | `Rm` (Firebase → P2P → keupayaan `room`), `Net`, kodek SDP |
| `lobi.js` | `Tapis` (tapisan bahasa), `FRASA`, `Lobi` (lobi awam) |
| `akaun.js` | `Akaun` — skrin log masuk Google/Facebook |
| `msg.js` | `Msg` — main melalui kod mesej, tanpa sambungan |
| `istana.js` | Pemapar mini-3D Istana Melaka (kanvas 2D, tiada three.js) |
| `latar.js` | `Latar` — poster pahlawan three.js di muka hadapan (berkongsi pemapar World) |
| `world.js` | Papan three.js, tekstur lantai, `EASE` (lengkung pelonggaran), `World.rate`/`slomo()` |
| `new_b.js` | `Screen`, `Match` — gelung permainan |
| `new_c.js` | `Setup`, `wire()`, urutan permulaan |

`ui.js` dipotong pada dua penanda; **jangan padam** komen ini:
`/* ===== BUNYI ===== */`, `/* ===== BIJI ===== */`,
`/* ===== PERTARUNGAN TIKAM ===== */`, `/* ===== PERSIAPAN ===== */`.

## Kisah Pahlawan (kegunaan akademik)

`kisah.js` ada satu kad untuk setiap pahlawan, selari dengan indeks `HEROES`.
Setiap kad **mesti** menyatakan `j` (sejarah / lagenda / pertikai), zaman, tempat, kisah,
satu fakta "Tahukah anda", dan **sumber cerita**. Inilah yang menjadikannya sesuai untuk
kegunaan akademik: pembaca belajar membezakan catatan daripada cerita rakyat.

**Jangan tambah atau ubah kisah tanpa sumber.** Jangan naikkan sesuatu daripada `lagenda`
kepada `sejarah` tanpa rujukan. Kad ditunjukkan selepas menewaskan pahlawan dalam Kembara,
dan boleh dilayari melalui butang **Kad Kisah Pahlawan** di halaman Hikayat (jubin Kisah dan Sejarah di menu hadapan sudah dibuang; `Hist.open(-1)` juga dari Hikayat; `#kisah,#hist` z-index 70 di atas `#hik`).

## Senjata Pusaka

`senjata.js`: tujuh senjata (Keris Lv1, Kerambit 3, Badik 7, Rencong 12, Lembing Istiadat 18,
Mandau 24, Keris Taming Sari 30), dipilih dalam tab **Senjata** di skrin Pangkat (`Prof.d.wpn`).
**Kosmetik sahaja**: dalam Duel, kad pahlawan pemain mendapat `.wpn` (cahaya `--wc`, `.wring`,
`.wtag`) dan `wFx()` memberi kesan khas bila tikaman pemain kena. Kerosakan tidak berubah.
Setiap senjata ada kad sejarah dengan peraturan yang **sama seperti Kisah**: `j`, zaman, tempat,
kisah, "Tahukah anda", dan **sumber**. Taming Sari kekal `pertikai`. Diuji oleh `tests/senjatatest.js`.

## Pertarungan tikam: HP kedua-dua pihak

Penyerang ada `hpA` (dulu tiada; bar kiri tidak pernah berubah). Tangkis sempurna −5, Balas Maut
−16 (+6 jika `adv<0`). **Tiada rawak** dalam kerosakan balas supaya HP sama di kedua-dua peranti
dalam talian (dikira daripada `blk`/`bl` dalam mesej `dh`). `hpA<=0` → `done(false,0,true)`:
"PENYERANG TUMBANG", `mA=0`, `mD+=6`; mesej `de` membawa `ka`. Diuji oleh `tests/balas.py`.
Meter ketepatan: `pwr()` = 100·(1−jarak)^1.6, dipaparkan dalam `#mpw`. Bagi pemain, kerosakan
= ×(0.45 + 1.2·kuasa/100) — angka yang dilihat ialah angka yang digunakan. AI kekal `AMUL[ac]`.
Label TEPAT/TERSASAR dan `TEL` masih ikut tiga tahap `ACC`.
**Semangat dibawa** antara tikaman dalam satu perlawanan: `Match.sem[kerusi]` (0..100, kosong pada `Match.start`/`startOnline`);
`Duel.run` mula dengan `semA=sem[p]`, `semD=sem[1-p]` dan menyimpannya dalam `done`. Butang Jurus Gemilang guna kelas **`gmb`, bukan `gem`**
(`.gem` = kad senarai Jurus di Pangkat: teks gelap + ikon mutlak; dulu nama jurus tidak kelihatan). Diuji oleh `tests/semangat.py` (CI).
Papan kekunci: anak panah (`AK`: ↑ Atas, →/← Tengah, ↓ Bawah) milik peranan manusia (`arR`); nombor 1/2/3 dan 7/8/9 kekal.
`kd` didaftar pada **window, fasa tangkap** (dulu pada document) dan `<select>`/`<input>` yang difokus dilepaskan bila duel bermula.

## Hikayat Pahlawan (menu dalam permainan)

Menu **📜 Hikayat** (`data-go="hik"`) membuka lapisan `#hik` (`src/js/hikayat.js`, objek `Hikayat`; CSS `src/css/hikayat.css`,
semua berskop `#hik`). Data dikongsi dari `src/hikayat/` dan dimuatkan melalui `JS_ORDER` (`hk/data`, `hk/cerita`, `hk/avatar`,
`hk/watak`, `hk/tempat`, `hk/peta`): `HIKAYAT` 16 pahlawan × 4 perhentian (+ prolog todak Hang Nadim), `CERITA` babak `a[]` (≥3),
penutup `b`, tempat `g`, watak `w`; `TEMPAT`/`DARAT` + `Peta` (kanvas 2D, laluan dilakar, potret belayar, ~30 fps);
`WATAK` 54 watak sampingan, potret `AVATAR` daripada `src/assets/watak.json` (dijana `tools/watak_avatar.py` daripada roster
pengguna `watak-roster.png`, `watak-roster2.png` (28 watak, lebih tajam, menimpa roster pertama), `watak-rajaabdullah_j.png`,
`watak-kumpulan2.webp` (Adi Putera)), sandaran SVG `Avatar`. Latar `#hik` = `ART2.bg` (`--hbg`). Medalion avatar guna kelas `hav` — **bukan `av`**, yang bertembung dengan `.av img` pemilih pahlawan (bingkai kotak 72px).
Peta (0.9.29): garis pantai sebenar `src/assets/pesisir.json` (Natural Earth, domain awam; jana dengan `tools/pesisir.mjs`, jangan edit tangan) → `DARAT`.
`peta.js` membakar laut+darat sekali bagi setiap kamera (`bakar`), jadi jangan lukis `DARAT` setiap bingkai. Warna = `TEMA_H[id]`, lukisan tempat = `IKON_T[g]`
(tempat baharu tanpa entri mendapat istana). Laluan mengikut `LAUT_NOD`/`LAUT_SAMBUNG` (Dijkstra); `hikayattest.js` menyemak setiap nod berada di air.
Lukisan dan laluan ialah tafsiran seni dan dinyatakan begitu di bawah peta. Bingkai peta = kanvas: guna `tr()` untuk teks.
Label: `sejarah`/`lagenda`/`pertikai`/**`rekaan`**; **setiap rekaan wajib ada penyataan `r`**. Narasi menambah suasana,
**bukan fakta**; tiada dialog tokoh sebenar; setiap adegan memaparkan nota `DRAMA`.

**Perlawanan ialah Match sebenar** (papan 3D, animasi, duel, muzik, XP): `Hikayat.main(i)` menyimpan `Quest.bak` (papan bebas,
dipulihkan seperti Kembara), menetapkan `cfg` ikut `TAHAP` dan `PAPAN[JENIS_T[g]]`, pemain = pahlawan hikayat, dan
`Match._hikNext` → `Match.hik`. Watak sampingan **meminjam satu slot HEROES/IMGS** (`pakai`); slot dipulihkan pada setiap
`Screen.go` selain `match` (dibalut) dan dipasang semula bila perlawanan disambung. `Match.finish` memanggil
`Hikayat.selesai(res)` → kemajuan `Prof.d.hk_<id>` (disegerak seperti kiraan lain), `bonus` XP ke `Prof.award`, butang
`hkad`/`hagain`/`hpeta`. Menu lain memanggil `Hikayat.lepas()` (pulihkan `cfg.p`). `dist/hikayat.html` = lencongan ke `./#hikayat`.
Diuji oleh `tests/hikayattest.js` (data, cerita, peta, avatar) dan `tests/hikayat.py` (aliran penuh dalam pelayar; CI).
Draf: Claude Doc "Draf Mod Hikayat Pahlawan".

## Kembara: peringkat seterusnya

Panel keputusan Kembara memberi `▶ Peringkat N` (selepas menang), `↻ Cuba Lagi`/`Ulang`, dan
`⚑ Peta Kembara` — tanpa kembali ke menu. `Match.finish` menyimpan `campI` **sebelum**
`Quest.done()` mengosongkan `Match.camp` (dulu kad Kisah tidak pernah muncul kerana ini).
`Quest.restore()` dipanggil bila pemain memulakan permainan bukan-Kembara dari menu
(dulu tidak pernah dipanggil, jadi tetapan peringkat kekal selepas Kembara).

## Congkak Harian

Satu papan, sama untuk semua orang di dunia, bertukar setiap tengah malam, satu percubaan
sehari. **Keadilannya bergantung sepenuhnya pada determinisme**, jadi:

- `RNG` (mulberry32) dalam `harian.js` menggantikan `Math.random()` dalam AI `engine.js`.
  Tanpa benih ia hanyalah `Math.random`, jadi permainan biasa tidak berubah.
- Tarikh ialah satu-satunya benih — tiada pelayan. `Harian.papan(n)` dicerminkan supaya
  kedua-dua pihak dapat susunan yang sama.
- **Jangan masukkan apa-apa yang rawak ke dalam laluan permainan tanpa melalui `RNG`.**

**AI (`engine.js`)**: `AI.Q=[0,0,.1,.3]` ialah peluang mengira tepat setiap giliran; selebihnya `AI.nampak`
(langkah yang manusia nampak tanpa mengira rantaian sambung). Dulu Sederhana/Susah mengira tepat setiap giliran:
pemula menang 15%/0%. Kini ~44%/~33% (`tests/aitest.js`). Jangan naikkan `Q` tanpa simulasi semula.

Skor disimpan dalam `Prof.d.hariN/hariS/hariB` (mesti ada dalam senarai kunci `Prof.apply`).
Diuji oleh `tests/hariantest.js`.

## Prestasi (telefon panas)

Gelung paparan dulu berjalan tanpa henti pada kadar skrin penuh walaupun tiada apa
yang bergerak. Sekarang `World.shouldDraw()` menghadkan papan kepada **30 fps**,
Istana (pemapar perisian, bahagian paling mahal) kepada separuh daripada itu, dan
melangkau lukisan sepenuhnya apabila tab tersembunyi atau lapisan penuh menutup papan.
Tween tetap dikemas kini setiap bingkai supaya tiada gerakan tergantung.
`MenuFx` dihadkan sama. Diuji oleh `tests/perftest.js`.

**Jangan tetapkan `ctx.filter` dalam `Istana.frame`.** Dulu awan, tiga lapis bukit dan nyiur dikaburkan
setiap bingkai: ~575 ms/bingkai dalam Chromium tanpa GPU, kini ~40 ms (rupa sama, beza purata <1/255).
Awan dibakar sekali per saiz (`bakeClouds`), bukit per saiz + 32 langkah siang/malam (`bakeHills`,
paralaks = anjakan), nyiur dilukis pada separuh resolusi lalu dibesarkan. `perftest.js` menyemak ini.

**Jangan naikkan `World.fps`** tanpa sebab kukuh — ini permainan bergilir.

**Lukis bila perlu** (0.9.29): `World.frame` melukis papan 30 fps hanya bila biji/kamera/kesan bergerak (`_dirty`, `tw`, `sig`),
15 fps bila hanya cincin berdenyut, dan sekali sesaat bila tiada apa berubah. Kod yang mengubah papan di luar laluan biasa mesti
menetapkan `World._dirty=true`. Bayang: `shadowMap.autoUpdate=false`; `pack()`/`build()` menetapkan `needsUpdate`.
**Biji = InstancedMesh** satu bagi setiap bahan: `s.m` ialah `Object3D` kedudukan sahaja (tiada dalam adegan), `put()`/tween menetapkan
`_sd`, `pack()` memindahkannya ke GPU. Mangkuk, bibir emas dan wajik juga instanced (147 → 24 panggilan lukis).
`adapt()` menurunkan nisbah piksel bila telefon tidak mampu. `Match.render` menukar angka HUD sahaja (kad dibina semula bila kandungan berubah).

**Warna dalam r128**: heks bahan TIDAK ditukar ke linear secara automatik — guna `World.lin(0x...)` (atau `look()` yang menukarnya sendiri),
jika tidak warna jadi pucat. Bahan `toneMapped:false` dan pelorek Latar tidak perlu. Semak papan dalam potret DAN landskap bila mengubah lampu.
Kesan: `fxInit` (220 percikan + 6 riak guna semula), `land()` mendarat, `boom()` tikam; `_in`/`kk` = anjakan kamera sinematik sementara.

**three.js ialah r128** (CDN). API r130+ seperti `sheen:1`+`sheenColor` atau `thickness` memecahkan
pelorek atau memberi amaran: `World.look()` memilih ikut `THREE.REVISION`. Dulu biji `mutiara`
(Pantai Mahsuri, Peterana Tun Fatimah) menghentikan lukisan dan menyorokkan label jumlah.
`World.frame` kini menangkap ralat lukisan supaya label tetap dikemas kini.
`tests/biji.py` melukis setiap biji dan setiap peringkat Kembara (46 semakan).

## Audio

Muzik latar (0.9.31) = empat lagu Melayu tradisional bergelung dalam `src/assets/muzik/`, dijana dengan ElevenLabs Music v2.5:
`senja` = asli, menu; `riang` = zapin, perlawanan biasa dan menang; `wira` = gamelan Melayu, Kembara dan Hikayat; `silat` = gendang dan
serunai, tikam (bermula dari awal setiap kali). Pengguna mahu gaya Melayu tradisional, dan menolak biola/akordion sebagai muzik latar.
`Mus.set('duel')` dipanggil sebaik biji ditikam (`new_b.js`), dan `siapTikam()` menyahkod `silat` awal supaya tikam pertama pun tidak senyap. Binaan web menyalin fail ke `dist/muzik/<nama>.<cincangan>.mp3` (dimuat bila perlu,
cache `congkak-muzik` dalam `sw.js`); `--single` membenamkannya sebagai data URI. `LAGU={mula,T,u}`; gelung `[mula, mula+T]`, `T` dalam
`lagu.json` ialah bilangan bar genap, dan fail ada lebihan di kedua-dua hujung. Lagu baharu: ukur `T` semula, −18 LUFS dengan gandaan tetap.
Paling banyak dua lagu dinyahkod serentak. Lagu berhenti ketika duel dan bersambung dari kedudukan yang sama.
`tools/lagu.py` ialah penjana lagu sintetik 0.9.29 (rujukan sahaja; menjalankannya menimpa lagu semasa).

Jurus: `Snd.jurus(sk)` memainkan `bunyi/jurus_<nama>.mp3`, satu bagi setiap 36 jurus pahlawan dan 10 `GEM`; `Snd.balas()` = Balas Maut.
Jurus baharu WAJIB ada failnya (ujian gagal jika tiada atau berkongsi). Avatar sendiri ikut jenis kesan (`Snd._jk`). Dinyahkod oleh
`Snd.siapJurus()` untuk dua pahlawan di gelanggang dan gem yang dipakai sahaja. Leitmotif tidak lagi dimainkan di atas lagu tikam.

Kesan bunyi lain = 32 rakaman ElevenLabs dalam `src/assets/bunyi/` (mono/stereo, puncak −3 dBFS), disuntik sebagai `BUNYI` dan disalin ke
`dist/bunyi/`. `Snd.sedia()` memuat semuanya selepas sentuhan pertama; `Snd._r(nama, paras, {k,r,t,d})` memainkannya. Jika rakaman belum
siap, setiap fungsi jatuh balik kepada bunyi sintetik asal. Paras dalam `PARAS`, ditala terhadap bunyi lama. Nama bernombor = variasi rawak.
`Snd.rumah` = biji masuk rumah ibu, `Snd.tembak` = rampasan. Muzik menang/kalah memanggil `Mus.rehat(s)` supaya lagu latar senyap seketika;
`Snd.padam()` memudarkannya bila perlawanan baharu bermula. `Mus.motif(i)` (leitmotif pahlawan, `HG`) kekal sintetik.
`Snd.senjata(fx)` sepadan dengan `wFx`. Lesen: Music Terms ElevenLabs membenarkan game indie (hasil game < USD 500k); lebih = Enterprise.

Campuran: paras suasana dalam `M[..].v`; `Mus.duck()` menunduk lagu pada hentaman;
`Snd._ok(kr)` mengehad 12 suara/100 ms untuk isyarat biasa, isyarat penting (`kr=true`) sentiasa lalu.
Diuji oleh `tests/audiotest.js` dan `tests/muzik.py` (pelayar: lagu betul bagi setiap skrin, setiap isyarat ada rakaman, satu fail).

## Latar 3D (muka hadapan)

Poster pahlawan (`ART2.bg`/`bg2`) dilukis oleh three.js dalam `latar.js`, bukan CSS: satah
melengkung, kamera beralih ikut tetikus (bertentangan arah, seperti skill orbit), dolly perlahan,
kilauan foil, sinar cahaya, kelopak `InstancedMesh` dan debu 3D. Ia berkongsi pemapar `World`
(`World.heroFrame` → `Latar.frame`); papan congkak **tidak** dilukis di menu.
Desktop: `heroR.lf` = tepi kanan panel; `Latar.fitSisi` memuatkan poster pada ruang di sebelahnya dan menyusur perlahan. `Latar.dalam()` =
peta kedalaman elips setiap watak untuk paralaks (kemas kini jika seni poster berubah). `#muat` = tirai pemuatan (`bukaTirai()`).
`MenuFx.heroFit()` memberi `World.hero({..., ht})`: `ht` ialah ketinggian poster yang kelihatan
(ruang di atas `.mwrap` pada telefon menegak; 1e6 pada desktop). **Jangan tolak panel ke bawah**:
`smoke.py` mensyaratkan seluruh menu telefon muat tanpa tatal (tolakan 110px memecahkan CI). Telefon memuatkan
poster pada jalur itu (`Latar.fitBand`). Tanpa three.js, `heroOff()` dan poster CSS asal kekal.

Sebelum ini papan dilukis di menu pada resolusi penuh **walaupun kanvasnya `display:none`**.
Kini lukisan menu berhenti bila jalur ditatal keluar (`heroSc`) atau lapisan menutupnya;
mod kurang gerakan melukis sekali (`_heroDirty`). Kelopak kanvas 2D (`MenuFx`) tidak dilukis
bila `body.m3d`. Diuji oleh `tests/hero.py` (perlu binaan; `THREE_LOCAL=` jika tiada rangkaian).

## Animasi

Sistem tween sendiri dalam `world.js` sudah memadai — **jangan tambah GSAP atau pustaka animasi lain**.
Gerakan ditala melalui `EASE` (lengkung bernama: `out` `back` `bounce` `inout`) yang dipilih per
gerakan dalam `pick`/`drop`/`capture`, dan `World.rate` yang mendarab tempoh ketika tween dicipta.
`World.slomo(kadar, ms)` memberi gerak perlahan seketika. Jam dinding kekal memandu tween, jadi
tiada gerakan boleh tergantung apabila tab disembunyikan.

## Had keupayaan artifact (sudah disahkan dengan ujian langsung)

- `RTCPeerConnection` **tidak wujud** dalam bingkai artifact — WebRTC tidak akan berfungsi di sana.
- `claude.use('room')` memulangkan `null` untuk pelawat yang tidak log masuk.
- `navigator.clipboard` dan `navigator.share` tiada; Fullscreen API dan wake lock **ada**.
- Keupayaan yang diisytiharkan: `{"room":{"topics":{"m":"interact","chat":"interact","inv":"interact"}},"db":{},"user":{}}`

Di GitHub Pages tiada had ini — WebRTC berfungsi penuh, jadi `Rm.mode` menjadi `'p2p'`
dan lobi terbuka kepada sesiapa sahaja tanpa akaun.

## Pengangkutan P2P

PeerJS 1.5.5, isyarat melalui PeerServer awam (`0.peerjs.com:443`), data melalui WebRTC.
**Topologi bintang**: orang pertama yang menuntut ID bilik menjadi hos dan menyampaikan
semula setiap mesej; yang mendapat ralat `unavailable-id` menyambung kepadanya sebagai
klien. Bila hos pergi, klien berebut menuntut ID itu semula selepas jeda rawak.
Menyambung kepada hos dicuba sehingga lima kali — hos yang baru menuntut ID mungkin
belum bersedia menerima sambungan, dan ia tidak patut dilaporkan sebagai gagal.

## Ujian

`tests/h.js` ialah harness `vm` yang memuatkan `tests/chk.js` (dijana) dengan DOM tiruan.
`NO3D=1` mematikan stub three.js. Set ujian: `t` (enjin, 300 perlawanan), `t2` (sejarah/jam),
`t3` (profil), `lobitest` (tapisan bahasa, nick, frasa, cabaran, audio),
`p2ptest` (shim Trystero diuji terhadap bilik tiruan), `animtest` (lengkung pelonggaran & kadar masa),
`perftest`, `hariantest`, `aitest` (keseimbangan tahap AI), `senjatatest` (integriti kad sejarah senjata, buka/pilih), `audiotest`, `changelogtest`.
`tests/hero.py` menguji Latar 3D (12 semakan); `tests/balas.py` menguji HP penyerang selepas tangkis/balas; `tests/senjata_kembara.py` menguji Kembara dan Senjata dalam pelayar (10 semakan).
`tests/smoke.py` membuka keluaran sebenar dalam Chromium (telefon & desktop) — dijalankan oleh CI.
**Selepas push, semak `gh run list`** — ujian tempatan tanpa three.js tidak menguji susun atur 3D.
Jalankan ujian pelayar dengan `THREE_LOCAL=/laluan/three.min.js` (r128) supaya sama dengan CI.

`tests/online.py` ialah **penguji dalam talian**: dua pemain sebenar dalam dua tab, melalui
kod keluaran sebenar (P2P -> Rm -> Net -> Lobi -> Match). Empat senario — tanpa ID log masuk,
dengan ID log masuk (bilik Claude), telefon, dan kod perkongsian — 68 semakan.
Pengangkutan PeerServer/WebRTC diganti dengan `tests/mock_peerjs.js` (BroadcastChannel +
timbang tara tuntutan ID melalui localStorage) yang API-nya sama dengan PeerJS 1.5.5. Ia menguji semua KECUALI rangkaian sebenar:
kegagalan di sini bermakna pepijat logik; lulus di sini tetapi gagal pada telefon sebenar
bermakna masalah relay atau WebRTC, bukan kod permainan.
