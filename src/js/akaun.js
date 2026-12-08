/* ===== AKAUN PEMAIN: log masuk Google / Facebook =====
   Tujuan: kemajuan (XP, level, lencana, Hikayat, Kembara) tidak hilang bila pelayar dikosongkan
   atau pemain bertukar telefon. Kemajuan digabung ikut nilai tertinggi (Prof.merge), jadi
   log masuk pada peranti kedua tidak pernah memadam apa-apa.
   Instagram tiada log masuk sendiri untuk aplikasi pihak ketiga; akaun Instagram biasanya
   dipaut ke Facebook, jadi butang Facebook meliputinya. */
const Akaun = {
  KEY: 'cm15fb', ralat: '', sibuk: false,
  el() { return document.getElementById('akaun') },
  init() {
    const b = document.getElementById('akb');
    if (b) b.hidden = !(typeof FB !== 'undefined' && FB.on());
    if (typeof FB === 'undefined' || !FB.on()) return;
    FB.dengar(u => {
      this.label();
      /* log masuk melalui lencongan (pop-up disekat) selesai selepas muat semula */
      if (u && !u.isAnonymous && Store.kind !== 'fb') { this.tanda(true); Store.reset(); Prof.sync().then(() => this.paint()).catch(() => {}) }
      this.paint();
    });
    this.label();
  },
  tanda(on) { try { on ? localStorage.setItem(this.KEY, '1') : localStorage.removeItem(this.KEY) } catch (e) {} },
  label() {
    const b = document.getElementById('akb'); if (!b) return;
    const n = FB.masuk() ? FB.nama().split(/\s+/)[0] : '';
    b.innerHTML = n ? '👤 <span translate="no">' + esc(n.slice(0, 14)) + '</span>' : '👤 Log Masuk';
  },
  buka() {
    const o = this.el(); if (!o) return;
    this.ralat = ''; o.hidden = false; this.paint();
    if (typeof FB !== 'undefined' && FB.on() && !FB.ready) FB.load().then(() => { this.label(); this.paint() }).catch(() => this.paint());
  },
  tutup() { const o = this.el(); if (o) o.hidden = true; if (!document.getElementById('prof').hidden) Prof.open() },
  ikonG: '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>',
  ikonF: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#fff" d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.5 1.6-1.5h1.7V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1v2.4H7.7V14h2.7v8z"/></svg>',
  paint() {
    const o = this.el(); if (!o || o.hidden) return;
    let b = '';
    if (typeof FB === 'undefined' || !FB.on()) {
      b = `<p class="hnote">Log masuk akaun belum tersedia dalam versi ini. Kemajuan disimpan dalam pelayar ini.</p>`;
    } else if (FB.masuk()) {
      const u = FB.user, nm = FB.nama() || 'Pemain', pv = FB.penyedia() === 'facebook' ? 'Facebook' : 'Google';
      b = `<div class="akp">${u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">` : '<i>👤</i>'}
          <div><b translate="no">${esc(nm)}</b><small>Log masuk dengan ${pv}</small></div></div>
        <p class="akok">☁️ ${Store.on && Store.kind === 'fb' ? 'Kemajuan anda disimpan dalam akaun ini dan disegerakkan antara peranti.' : 'Menyegerakkan kemajuan…'}</p>
        <div class="center"><button class="btn sm" data-ak="keluar">Log Keluar</button> <button class="btn sm" data-ak="tutup">Tutup</button></div>`;
    } else {
      b = `<p class="hnote">Log masuk supaya level, lencana, Kembara dan Hikayat anda tidak hilang — walaupun anda tukar telefon atau kosongkan pelayar. Kemajuan dalam pelayar ini digabungkan ke dalam akaun anda.</p>
        <div class="akbtn">
          <button class="btn akg" data-ak="google"${this.sibuk ? ' disabled' : ''}>${this.ikonG}<span>Teruskan dengan Google</span></button>
          <button class="btn akf" data-ak="facebook"${this.sibuk ? ' disabled' : ''}>${this.ikonF}<span>Teruskan dengan Facebook</span></button>
        </div>
        <p class="aknota">Pengguna Instagram: log masuk dengan Facebook yang dipaut ke akaun Instagram anda.</p>
        ${this.sibuk ? '<p class="hnote">Membuka tetingkap log masuk…</p>' : ''}
        <p class="aknota">Kami hanya menyimpan nama paparan dan kemajuan permainan. <a href="privasi.html" target="_blank" rel="noopener">Dasar Privasi</a></p>
        <div class="center"><button class="btn sm" data-ak="tutup">Tutup</button></div>`;
    }
    o.innerHTML = `<div class="panel akn" role="dialog" aria-modal="true" aria-labelledby="akh"><h2 id="akh">Akaun Pemain</h2>
      ${this.ralat ? `<p class="nerr">${esc(this.ralat)}</p>${FB.err ? `<p class="akdx" translate="no">${esc(FB.err)}</p>` : ''}` : ''}${b}</div>`;
  },
  async klik(e) {
    const t = e.target, b = t.closest && t.closest('[data-ak]');
    if (t.id === 'akaun') return this.tutup();
    if (!b || b.disabled) return;
    const k = b.dataset.ak;
    if (k === 'tutup') return this.tutup();
    if (k === 'keluar') {
      await FB.logout(); this.tanda(false); Store.reset(); Store.why = 'pelayar ini sahaja'; Prof.saveLocal();
      Toast.show('Anda telah log keluar. Kemajuan masih ada dalam pelayar ini.');
      this.label(); this.paint(); return;
    }
    if (k === 'google' || k === 'facebook') {
      this.ralat = ''; this.sibuk = true; this.paint();
      this.tanda(true);                       /* jika pelayar melencong, log masuk disambung selepas muat semula */
      const err = await FB.login(k);
      this.sibuk = false;
      if (err) { this.ralat = err; if (!FB.masuk()) this.tanda(false); this.paint(); return }
      Store.reset(); await Prof.sync();
      if (typeof Lobi !== 'undefined' && Lobi.ready) Lobi.push();
      Toast.show(Store.on ? 'Log masuk berjaya. Kemajuan anda kini disimpan dalam akaun.' : 'Log masuk berjaya, tetapi kemajuan belum dapat disimpan. Cuba lagi nanti.');
      this.label(); this.paint();
    }
  }
};
document.addEventListener('click', e => { const o = document.getElementById('akaun'); if (o && !o.hidden && o.contains(e.target)) Akaun.klik(e) });
