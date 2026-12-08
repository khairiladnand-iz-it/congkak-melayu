/* ===== AKAUN & DALAM TALIAN: Firebase (Auth + Realtime Database) =====
   Dimuatkan melalui import() hanya bila pemain membuka akaun, lobi atau bilik, jadi permainan
   tetap berfungsi penuh tanpanya (tanpa internet, dalam artifact, atau sebelum FB_CONFIG diisi).

   Akaun: Google atau Facebook. Pemain tanpa akaun diberi akaun tanpa nama (anonymous) supaya
   peraturan pangkalan data boleh mensyaratkan auth != null. Bila pemain tanpa nama log masuk,
   akaunnya DIPAUT (linkWithPopup), jadi UID dan kemajuan kekal.

   Dalam talian: setiap bilik ialah rooms/<nama> dalam Realtime Database:
     p/<peer> = {u: uid, v: keadaan(JSON), t: masa}   kehadiran; onDisconnect() memadamnya
     m/<id>   = {u, f: peer, t: topik, d: data(JSON), ts}  mesej; pengirim memadam selepas 30 s
   Pelayan Google menyampaikan setiap mesej, jadi tiada WebRTC, tiada TURN, dan tiada pemain
   yang menjadi hos rangkaian. Ini sebab mod lama (PeerJS, STUN sahaja) gagal antara dua telefon
   pada data mudah alih: NAT pembawa (CGNAT) menyekat sambungan terus.

   Ruang nama yang dipulangkan meniru bilik Claude (emit/on/presence/peers/onPeers/onConnection/
   join/leave/connected) seperti P2P, supaya Rm, Net dan Lobi tidak perlu diubah. */
const FB = {
  V: '13.4.0',
  cfg: (typeof FB_CONFIG !== 'undefined' && FB_CONFIG) || {},
  m: null, app: null, auth: null, db: null, user: null, why: '', err: '', ready: false, loading: null, root: null,
  ubah: [],                                   /* pendengar perubahan akaun */

  /* dikonfigurasi? (src/firebase.json diisi; lihat FIREBASE.md) */
  on() { const c = this.cfg || {}; return !!(c.apiKey && c.databaseURL && c.projectId) },
  url(n) { return 'https://www.gstatic.com/firebasejs/' + this.V + '/firebase-' + n + '.js' },

  async load() {
    if (this.ready) return this;
    if (this.loading) return this.loading;
    if (!this.on()) { this.why = 'Akaun dalam talian belum disediakan.'; throw new Error(this.why) }
    this.loading = (async () => {
      let tahap = 'muat';
      try {
        const [a, u, d] = await Promise.all(['app', 'auth', 'database'].map(n => import(/* webpackIgnore: true */ this.url(n))));
        tahap = 'mula';
        this.m = Object.assign({}, a, u, d);
        /* cubaan kedua selepas ralat: guna semula aplikasi yang sudah dimulakan */
        const ada = this.m.getApps ? this.m.getApps() : [];
        this.app = ada.length ? ada[0] : this.m.initializeApp(this.cfg);
        this.auth = this.m.getAuth(this.app);
        this.db = this.m.getDatabase(this.app);
        this.m.onAuthStateChanged(this.auth, us => { this.user = us || null; this.kabar() });
        if (this.auth.authStateReady) await this.auth.authStateReady();
        this.user = this.auth.currentUser;
        this.ready = true; this.err = '';
        return this;
      } catch (e) {
        this.loading = null;
        /* simpan punca sebenar: dipaparkan kecil dalam skrin Akaun untuk diagnosis */
        this.err = ((e && (e.code || e.name)) || 'Error') + ': ' + String((e && e.message) || e).slice(0, 160);
        console.error('[FB] ' + tahap + ' gagal', e);
        this.why = tahap === 'muat'
          ? 'Pelayan akaun tidak dapat dimuatkan. Semak sambungan internet, atau matikan penyekat iklan untuk laman ini.'
          : 'Akaun gagal dimulakan.';
        throw e;
      }
    })();
    return this.loading;
  },
  kabar() { for (const f of this.ubah) { try { f(this.user) } catch (e) { console.error(e) } } },
  dengar(f) { this.ubah.push(f); return () => { this.ubah = this.ubah.filter(x => x !== f) } },

  /* pengguna untuk dalam talian: tanpa nama jika belum log masuk */
  async pastikan() {
    await this.load();
    if (!this.auth.currentUser) await this.m.signInAnonymously(this.auth);
    this.user = this.auth.currentUser;
    return this.user;
  },
  masuk() { return !!(this.user && !this.user.isAnonymous) },
  /* google / facebook */
  penyedia(u = this.user) {
    const p = u && u.providerData && u.providerData[0];
    return p ? (p.providerId || '').replace('.com', '') : '';
  },
  nama(u = this.user) {
    if (!u) return '';
    const n = u.displayName || (u.providerData && u.providerData[0] && u.providerData[0].displayName) || '';
    return String(n).trim();
  },

  provider(k) {
    const P = k === 'facebook' ? this.m.FacebookAuthProvider : this.m.GoogleAuthProvider;
    const p = new P();
    if (k === 'google') p.setCustomParameters({ prompt: 'select_account' });
    return [p, P];
  },
  /* log masuk; pulangkan null jika berjaya atau mesej ralat (Melayu, diterjemah oleh I18N) */
  async login(k) {
    this.err = '';
    try { await this.load() } catch (e) { return this.why }
    const [p, P] = this.provider(k);
    const cur = this.auth.currentUser;
    try {
      if (cur && cur.isAnonymous) {
        try { await this.m.linkWithPopup(cur, p) }
        catch (e) {
          /* akaun Google/Facebook ini sudah wujud: log masuk terus (kemajuan digabung oleh Prof.sync) */
          const cred = (e && (e.code === 'auth/credential-already-in-use' || e.code === 'auth/email-already-in-use'))
            && P.credentialFromError && P.credentialFromError(e);
          if (cred) await this.m.signInWithCredential(this.auth, cred);
          else throw e;
        }
      } else await this.m.signInWithPopup(this.auth, p);
      this.user = this.auth.currentUser; this.kabar();
      return null;
    } catch (e) {
      const c = (e && e.code) || '';
      if (c === 'auth/popup-blocked' || c === 'auth/operation-not-supported-in-this-environment') {
        try { await this.m.signInWithRedirect(this.auth, p); return null } catch (x) {}
        return 'Tetingkap log masuk disekat oleh pelayar. Benarkan pop-up untuk laman ini dan cuba lagi.';
      }
      if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request' || c === 'auth/user-cancelled') return 'Log masuk dibatalkan.';
      if (c === 'auth/account-exists-with-different-credential')
        return 'E-mel ini sudah didaftarkan dengan cara lain. Cuba log masuk dengan Google.';
      if (c === 'auth/unauthorized-domain') return 'Domain ini belum dibenarkan dalam tetapan Firebase.';
      if (c === 'auth/operation-not-allowed') return 'Cara log masuk ini belum dihidupkan dalam Firebase.';
      if (c === 'auth/network-request-failed') return 'Tiada sambungan internet.';
      console.error('[FB] log masuk gagal', e);
      this.err = (c || 'Error') + ': ' + String((e && e.message) || e).slice(0, 160);
      return 'Log masuk gagal. Cuba lagi sebentar nanti.';
    }
  },
  async logout() {
    if (!this.auth) return;
    try { await this.m.signOut(this.auth) } catch (e) {}
    this.user = null; this.kabar();
  },

  /* ---- simpanan profil: users/<uid>/congkak ---- */
  async simpanGet() {
    if (!this.masuk()) return null;
    try {
      const s = await this.m.get(this.m.ref(this.db, 'users/' + this.user.uid + '/congkak'));
      const v = s.exists() ? s.val() : null;
      return v && typeof v.d === 'string' ? JSON.parse(v.d) : null;
    } catch (e) { console.error('[FB] baca profil', e); return null }
  },
  async simpanPut(o) {
    if (!this.masuk()) return false;
    try { await this.m.set(this.m.ref(this.db, 'users/' + this.user.uid + '/congkak'), { d: JSON.stringify(o), t: this.m.serverTimestamp() }); return true }
    catch (e) { console.error('[FB] simpan profil', e); return false }
  },

  /* ---- bilik masa nyata ---- */
  bersih(n) { return String(n).toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 40) || 'x' },
  async _wrap(name) {
    await this.pastikan();
    const M = this.m, db = this.db, uid = this.user.uid;
    const base = 'rooms/' + this.bersih(name);
    const me = uid.slice(0, 20) + '-' + Math.random().toString(36).slice(2, 7);
    const pRef = M.ref(db, base + '/p'), mRef = M.ref(db, base + '/m'), myRef = M.ref(db, base + '/p/' + me);
    const subs = {}, offs = [], pres = new Map();
    let mine = {}, peerCb = [], connCb = [], live = false, dead = false, skew = 0;

    /* jam pelayan, supaya mesej lama tidak dimainkan semula bila menyertai */
    skew = await new Promise(r => {
      const t = setTimeout(() => r(0), 3000);
      try { M.onValue(M.ref(db, '.info/serverTimeOffset'), s => { clearTimeout(t); r(+s.val() || 0) }, { onlyOnce: true }) } catch (e) { r(0) }
    });
    const now = () => Date.now() + skew;
    const t0 = now() - 2000;

    const tulisPres = () => {
      if (dead) return Promise.resolve();
      const v = { u: uid, v: JSON.stringify(mine), t: M.serverTimestamp() };
      /* tulis DAHULU, kemudian daftar onDisconnect: peraturan hanya membenarkan pemadaman entri yang
         wujud dan milik sendiri, jadi onDisconnect pada entri kosong ditolak (dulu kehadiran tidak pernah ditulis) */
      return M.set(myRef, v).then(() => M.onDisconnect(myRef).remove()).catch(e => console.error('[FB] kehadiran', e));
    };

    /* mesej yang tiba sebelum pemanggil sempat melanggan topiknya disimpan, bukan dibuang
       (Rm.join melanggan 'm' hanya selepas bilik ini dipulangkan) */
    const tunda = {};
    const fire = (t, m) => {
      const fs = subs[t] || [];
      if (!fs.length) { const q = tunda[t] = tunda[t] || []; if (q.length < 50) q.push(m); return }
      for (const f of fs) { try { f(m) } catch (e) { console.error(e) } }
    };
    offs.push(M.onChildAdded(M.query(mRef, M.orderByChild('ts'), M.startAt(t0)), s => {
      const x = s.val(); if (!x || x.f === me) return;
      let d; try { d = JSON.parse(x.d) } catch (e) { return }
      fire(x.t, { data: d, peer: x.f, by: x.f, isMe: false, sameTab: false, kind: 'viewer', guest: false });
    }));

    const list = () => {
      const o = [{ peer: me, by: me, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: mine }];
      for (const [id, v] of pres) if (id !== me) o.push({ peer: id, by: id, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: v });
      return o;
    };
    let prevIds = new Set();
    const pushPeers = () => {
      /* tanpa pendengar, jangan "guna" senarai joined: Net bergantung padanya untuk berjabat tangan */
      if (!peerCb.length) return;
      const ps = list(), ids = new Set(ps.map(p => p.peer));
      const joined = ps.filter(p => !prevIds.has(p.peer));
      const left = [...prevIds].filter(id => !ids.has(id))
        .map(id => ({ peer: id, by: id, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: {} }));
      prevIds = ids;
      const c = { peers: ps, joined, left };
      for (const f of peerCb) { try { f(c) } catch (e) {} }
    };
    offs.push(M.onValue(pRef, s => {
      pres.clear();
      const o = s.val() || {};
      for (const id in o) {
        if (id === me) continue;
        let v = {}; try { v = JSON.parse(o[id].v || '{}') } catch (e) {}
        pres.set(id, v);
      }
      pushPeers();
    }));

    /* dilanggan selepas pushPeers wujud: SDK sebenar boleh memanggil balik serta-merta (dulu ralat TDZ) */
    offs.push(M.onValue(M.ref(db, '.info/connected'), s => {
      const was = live; live = s.val() === true;
      if (live && !was) { tulisPres(); for (const f of connCb) f() }
      if (was !== live) pushPeers();
    }));
    /* buang mesej lama bilik ini (peraturan membenarkan memadam mesej > 10 minit) */
    M.get(M.query(mRef, M.orderByChild('ts'), M.endAt(now() - 600000))).then(s => {
      const upd = {}; s.forEach(c => { upd[c.key] = null }); if (Object.keys(upd).length) return M.update(mRef, upd);
    }).catch(() => {});

    await tulisPres();
    const kerja = new Set();
    const self = {
      kind: 'fb', me,
      emit(topic, data) {
        if (dead) return Promise.resolve();
        const r = M.push(mRef);
        const p = M.set(r, { u: uid, f: me, t: String(topic).slice(0, 15), d: JSON.stringify(data), ts: M.serverTimestamp() });
        /* pengirim memadam mesejnya sendiri selepas 30 s; bilik tidak membesar */
        const h = setTimeout(() => { kerja.delete(h); M.remove(r).catch(() => {}) }, 30000); kerja.add(h);
        setTimeout(() => fire(topic, { data, peer: me, by: me, isMe: true, sameTab: true, kind: 'viewer', guest: false }), 0);
        return p.catch(e => { console.error('[FB] hantar', e); throw Object.assign(new Error('hantar gagal'), { code: e && e.code === 'PERMISSION_DENIED' ? 'not_permitted' : 'network' }) });
      },
      on(topic, fn) {
        (subs[topic] = subs[topic] || []).push(fn);
        const q = tunda[topic]; if (q && q.length) { delete tunda[topic]; setTimeout(() => { for (const m of q) fire(topic, m) }, 0) }
        return () => { subs[topic] = (subs[topic] || []).filter(f => f !== fn) };
      },
      presence(patch) { mine = Object.assign({}, mine, patch || {}); pushPeers(); return tulisPres() },
      peers() { return list() },
      onPeers(fn) { peerCb.push(fn); setTimeout(pushPeers, 0); return () => { peerCb = peerCb.filter(f => f !== fn) } },
      onConnection(fn) { connCb.push(fn); return () => { connCb = connCb.filter(f => f !== fn) } },
      connected() { return live },
      async join(sub) { return FB._wrap(sub) },
      async leave() {
        dead = true;
        for (const f of offs) { try { f() } catch (e) {} }
        for (const h of kerja) clearTimeout(h);
        try { await M.onDisconnect(myRef).cancel() } catch (e) {}
        try { await M.remove(myRef) } catch (e) {}
      }
    };
    return self;
  },

  /* ruang nama lobi awam — satu untuk semua pemain */
  async ns() {
    if (this.root) return this.root;
    if (!this.on()) return null;
    try { this.root = await this._wrap('lobi') }
    catch (e) {
      console.error('[FB] gagal menyertai lobi:', e);
      this.why = this.why || 'Tidak dapat menyambung ke pelayan permainan.';
      this.root = null;
    }
    return this.root;
  }
};
