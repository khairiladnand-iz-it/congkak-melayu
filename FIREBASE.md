# Menyediakan Firebase (log masuk Google/Facebook + dalam talian)

Kod sudah siap. Selagi `src/firebase.json` kosong (`{}`), permainan berjalan seperti dahulu:
butang **Akaun** disembunyikan dan dalam talian guna PeerJS. Isi fail itu sekali, dan kedua-dua
log masuk serta lobi/bilik melalui pelayan Firebase hidup.

Semua langkah di bawah percuma pada pelan **Spark**. Anggaran ~20 minit.

## 1. Cipta projek

1. Buka <https://console.firebase.google.com> → **Add project** → nama `congkak-melayu`.
   Google Analytics boleh dimatikan.
2. Dalam projek: ikon **</>** (Web) → nama aplikasi `Congkak Melayu` → **Register app**.
   Jangan pilih Firebase Hosting (kita guna GitHub Pages).
3. Salin objek `firebaseConfig` yang dipaparkan ke dalam `src/firebase.json` sebagai JSON:

```json
{
  "apiKey": "AIza...",
  "authDomain": "congkak-melayu.firebaseapp.com",
  "databaseURL": "https://congkak-melayu-default-rtdb.asia-southeast1.firebasedatabase.app",
  "projectId": "congkak-melayu",
  "storageBucket": "congkak-melayu.firebasestorage.app",
  "messagingSenderId": "123456789",
  "appId": "1:123456789:web:abc123"
}
```

`apiKey` Firebase **bukan rahsia** — ia sentiasa kelihatan dalam pelayar. Keselamatan datang
daripada peraturan pangkalan data (langkah 3) dan senarai domain yang dibenarkan (langkah 2).

## 2. Authentication

**Build → Authentication → Get started → Sign-in method**, hidupkan:

| Penyedia | Langkah |
|---|---|
| **Anonymous** | Hidupkan sahaja. Wajib: pemain tanpa akaun guna ini untuk lobi. |
| **Google** | Hidupkan, pilih e-mel sokongan, Save. |
| **Facebook** | Perlu App ID dan App Secret daripada Meta — lihat di bawah. |

**Settings → Authorized domains** → **Add domain**: `khairiladnand-iz-it.github.io`

### Facebook

1. <https://developers.facebook.com/apps> → **Create App** → kes guna *Authenticate and request data
   from users with Facebook Login* → jenis **Consumer**.
2. **App settings → Basic**: salin **App ID** dan **App Secret** ke Firebase (penyedia Facebook).
   Isi **Privacy Policy URL**: `https://khairiladnand-iz-it.github.io/congkak-melayu/privasi.html`
   dan **User data deletion** → *Data deletion instructions URL* (pautan yang sama).
3. **Facebook Login → Settings → Valid OAuth Redirect URIs**: tampal URI yang Firebase tunjukkan
   (`https://<projek>.firebaseapp.com/__/auth/handler`).
4. Tukar aplikasi kepada **Live**. Permainan hanya meminta `public_profile` (nama dan gambar),
   jadi tiada App Review tambahan diperlukan.

### Instagram

Tiada log masuk Instagram untuk aplikasi pihak ketiga (API Instagram Basic Display ditutup oleh Meta
pada Disember 2024). Akaun Instagram biasanya dipaut ke Facebook, jadi skrin Akaun memberitahu
pengguna Instagram supaya guna butang Facebook.

## 3. Realtime Database

1. **Build → Realtime Database → Create Database** → lokasi **asia-southeast1 (Singapore)** →
   mula dalam **locked mode**.
2. Salin `databaseURL` (di bahagian atas halaman Data) ke `src/firebase.json` jika belum ada.
3. Tab **Rules** → tampal kandungan [`database.rules.json`](database.rules.json) → **Publish**.

Peraturan itu bermaksud:

- `users/<uid>` — hanya pemilik akaun boleh membaca/menulis kemajuannya sendiri.
- `rooms/<bilik>/p` — kehadiran; setiap pemain hanya boleh menulis kehadiran sendiri.
- `rooms/<bilik>/m` — mesej; hanya pengirim boleh menulis, saiz dihadkan, dan mesej lebih
  10 minit boleh dibersihkan oleh sesiapa.

## 4. Siar

```bash
python3 tools/build.py && bash tools/test.sh
git add src/firebase.json && git commit -m "Hidupkan Firebase" && git push
```

Selepas CI selesai (`gh run list`), buka laman → menu hadapan → **👤 Log Masuk**.

## Had pelan percuma (Spark)

| Perkhidmatan | Had | Untuk permainan ini |
|---|---|---|
| Realtime Database | 100 sambungan serentak, 1 GB simpanan, 10 GB muat turun/bulan | ~100 pemain dalam talian serentak. Satu perlawanan ≈ 50 KB. |
| Authentication | Percuma tanpa had untuk Google/Facebook/Anonymous | — |

Bila lebih 100 pemain serentak, naik taraf ke **Blaze** (bayar ikut guna; harga semasa di
<https://firebase.google.com/pricing>).

## Ujian tanpa internet

`tests/online.py` (penguji 6) menggantikan modul Firebase dengan `tests/mock_firebase/` — API sama,
data dikongsi antara tab melalui `localStorage` + `BroadcastChannel`. Lulus di situ tetapi gagal
di laman sebenar bermakna masalah konfigurasi (domain, peraturan, penyedia), bukan kod permainan.
