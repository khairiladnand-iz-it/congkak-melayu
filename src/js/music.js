/* ===== ARAHAN AUDIO =====
   Muzik latar: empat lagu Melayu tradisional bergelung (LAGU, dijana dengan ElevenLabs): senja = asli (menu),
   riang = zapin (perlawanan), wira = gamelan Melayu (Kembara dan Hikayat), silat = gendang dan serunai (tikam). Kesan bunyi ialah rakaman (BUNYI); leitmotif, dan sandaran bila
   rakaman belum dimuat, disintesis di sini.
   Rantaian: lagu -> lbus -> pemampat; alat -> bas (mus/sfx) -> [kering + dewan(convolver)] -> pemampat -> keluar */
const Mus=(()=>{
  const SC=[0,1,3,7,8],ROOT=146.83;              /* pelog-ringkas pada D */
  const fr=d=>ROOT*Math.pow(2,(SC[((d%5)+5)%5]+12*Math.floor(d/5))/12);
  let ctx=null,sbus=null,wet=null,nb=null,ir=null,timer=null,
      mood='menu',on=false,started=false,heat=0,hT=0,vol=1,bisu=0;
  const LOW=(()=>{try{const c=navigator.hardwareConcurrency||4;
    return c<=4&&/Android|iPhone|iPad|iPod/i.test(navigator.userAgent||'')}catch(e){return false}})();
  const ac=()=>{if(ctx)return ctx;const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
    ctx=Snd.ctx=Snd.ctx||new C();return ctx};
  const noise=()=>{if(nb)return nb;const n=ctx.sampleRate;nb=ctx.createBuffer(1,n,n);
    const d=nb.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return nb};
  /* dewan batu istana: impuls sintetik (stereo, awal + ekor) */
  const impulse=()=>{if(ir)return ir;const sr=ctx.sampleRate,len=Math.floor(sr*(LOW?1.1:2.1));
    ir=ctx.createBuffer(2,len,sr);
    for(let c=0;c<2;c++){const d=ir.getChannelData(c);
      for(let i=0;i<len;i++){const x=i/len;
        d[i]=(Math.random()*2-1)*Math.pow(1-x,2.6)*(1-x*.25);}
      /* pantulan awal dinding */
      for(const[ms,a]of[[11,.5],[19,.42],[29,.34],[43,.26],[61,.2]]){
        const k=Math.floor(sr*(ms+c*3)/1000);if(k<len)d[k]+=a*(c?-1:1)}
    }
    return ir};
  const out=d=>d||sbus||ctx.destination;

  /* ---------- alat muzik ---------- */
  /* gong ageng / suwukan: separa-harmonik, degupan halus */
  function gong(f,t,v,d,dest){
    const P=[[1,1],[2.01,.5],[2.76,.45],[4.07,.25],[5.4,.15],[7.3,.08]];
    P.forEach(([m,a],k)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';
      o.frequency.setValueAtTime(f*m*1.014,t);o.frequency.exponentialRampToValueAtTime(f*m,t+.5);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*a,t+.014);
      g.gain.exponentialRampToValueAtTime(.0001,t+d/(1+k*.32));
      o.connect(g);g.connect(out(dest));o.start(t);o.stop(t+d+.1)});
    /* hembusan udara saat dipalu */
    const n=ctx.createBufferSource(),ng=ctx.createGain(),nf=ctx.createBiquadFilter();
    n.buffer=noise();nf.type='lowpass';nf.frequency.value=700;
    ng.gain.setValueAtTime(v*.5,t);ng.gain.exponentialRampToValueAtTime(.0001,t+.17);
    n.connect(nf);nf.connect(ng);ng.connect(out(dest));n.start(t,Math.random()*.4);n.stop(t+.2)}
  /* kempul: gong gantung sederhana, lebih pendek */
  function kempul(f,t,v,dest){[[1,1],[2.4,.4],[3.6,.2],[5.8,.1]].forEach(([m,a])=>{
    const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=f*m;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*a,t+.008);
    g.gain.exponentialRampToValueAtTime(.0001,t+1.9/m);
    o.connect(g);g.connect(out(dest));o.start(t);o.stop(t+2.1)})}
  /* bonang / canang: periuk tembaga kecil */
  function bonang(f,t,v,dest){[[1,1],[2.32,.35],[3.9,.18],[6.1,.07]].forEach(([m,a])=>{
    const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=f*m;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*a,t+.005);
    g.gain.exponentialRampToValueAtTime(.0001,t+.9/m*1.6);
    o.connect(g);g.connect(out(dest));o.start(t);o.stop(t+1)})}
  /* saron: bilah gangsa — serangan keras, nada tak-harmonik, dimatikan tangan */
  function saron(f,t,v,dest,hold){
    const dur=hold||.46;
    [[1,1],[2.76,.5],[5.4,.28],[8.93,.12]].forEach(([m,a])=>{
      const o=ctx.createOscillator(),g=ctx.createGain();o.type=m>4?'square':'triangle';
      o.frequency.value=f*m;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*a*(m>4?.2:1),t+.004);
      g.gain.exponentialRampToValueAtTime(.0001,t+dur/(1+(m-1)*.5));
      o.connect(g);g.connect(out(dest));o.start(t);o.stop(t+dur+.06)});
    const k=ctx.createBufferSource(),kg=ctx.createGain(),kf=ctx.createBiquadFilter();
    k.buffer=noise();kf.type='bandpass';kf.frequency.value=3400;kf.Q.value=1.1;
    kg.gain.setValueAtTime(v*.3,t);kg.gain.exponentialRampToValueAtTime(.0001,t+.04);
    k.connect(kf);kf.connect(kg);kg.connect(out(dest));k.start(t,Math.random()*.3);k.stop(t+.06)}
  /* gambus: petikan tali */
  function petik(f,t,v,dest){
    const o=ctx.createOscillator(),o2=ctx.createOscillator(),g=ctx.createGain(),lp=ctx.createBiquadFilter();
    o.type='sawtooth';o2.type='triangle';o.frequency.value=f;o2.frequency.value=f*2.003;
    lp.type='lowpass';lp.frequency.setValueAtTime(3800,t);lp.frequency.exponentialRampToValueAtTime(900,t+.5);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);
    g.gain.exponentialRampToValueAtTime(.0001,t+1.1);
    o.connect(lp);o2.connect(lp);lp.connect(g);g.connect(out(dest));
    [o,o2].forEach(x=>{x.start(t);x.stop(t+1.2)})}
  /* suling: seruling bambu, nafas + getar */
  function suling(f,t,d,v,dest){
    const o=ctx.createOscillator(),o2=ctx.createOscillator(),g=ctx.createGain(),
      l=ctx.createOscillator(),lg=ctx.createGain(),lp=ctx.createBiquadFilter();
    o.type='triangle';o2.type='sine';o.frequency.setValueAtTime(f*.985,t);
    o.frequency.linearRampToValueAtTime(f,t+.07);o2.frequency.value=f*2;
    l.frequency.value=5.2;lg.gain.value=f*.013;l.connect(lg);lg.connect(o.frequency);lg.connect(o2.frequency);
    lp.type='lowpass';lp.frequency.value=2600;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.09);
    g.gain.setValueAtTime(v*.85,t+d*.6);g.gain.linearRampToValueAtTime(0,t+d);
    o.connect(lp);o2.connect(lp);lp.connect(g);g.connect(out(dest));
    [o,o2,l].forEach(x=>{x.start(t);x.stop(t+d+.05)});
    const n=ctx.createBufferSource(),ng=ctx.createGain(),nf=ctx.createBiquadFilter();
    n.buffer=noise();nf.type='bandpass';nf.frequency.value=f*2;nf.Q.value=3;
    ng.gain.setValueAtTime(0,t);ng.gain.linearRampToValueAtTime(v*.2,t+.05);ng.gain.linearRampToValueAtTime(0,t+d);
    n.connect(nf);nf.connect(ng);ng.connect(out(dest));n.start(t);n.stop(t+d+.05)}
  /* serunai: hobo Melayu — nyaring, menusuk */
  function serunai(f,t,d,v,dest){
    const o=ctx.createOscillator(),g=ctx.createGain(),b=ctx.createBiquadFilter(),
      b2=ctx.createBiquadFilter(),l=ctx.createOscillator(),lg=ctx.createGain();
    o.type='sawtooth';o.frequency.setValueAtTime(f*.97,t);o.frequency.linearRampToValueAtTime(f,t+.06);
    l.frequency.value=6;lg.gain.value=f*.016;l.connect(lg);lg.connect(o.frequency);
    b.type='bandpass';b.frequency.value=1250;b.Q.value=2.2;
    b2.type='peaking';b2.frequency.value=2300;b2.gain.value=6;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.03);
    g.gain.setValueAtTime(v,t+d*.7);g.gain.linearRampToValueAtTime(0,t+d);
    o.connect(b);b.connect(b2);b2.connect(g);g.connect(out(dest));
    o.start(t);l.start(t);o.stop(t+d+.05);l.stop(t+d+.05)}
  /* rebab: tali digesek — dron ketegangan */
  function rebab(f,t,d,v,dest){
    const o=ctx.createOscillator(),o2=ctx.createOscillator(),g=ctx.createGain(),
      bp=ctx.createBiquadFilter(),l=ctx.createOscillator(),lg=ctx.createGain();
    o.type='sawtooth';o2.type='sawtooth';o.frequency.value=f;o2.frequency.value=f*1.006;
    l.frequency.value=4.4;lg.gain.value=f*.01;l.connect(lg);lg.connect(o.frequency);
    bp.type='bandpass';bp.frequency.value=f*3.2;bp.Q.value=1.6;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.22);
    g.gain.setValueAtTime(v*.9,t+d*.75);g.gain.linearRampToValueAtTime(0,t+d);
    o.connect(bp);o2.connect(bp);bp.connect(g);g.connect(out(dest));
    [o,o2,l].forEach(x=>{x.start(t);x.stop(t+d+.06)})}
  /* gendang */
  function drum(k,t,v,dest){
    if(k==='dung'||k==='dang'||k==='duk'){
      const o=ctx.createOscillator(),g=ctx.createGain(),
        f0=k==='dung'?150:k==='duk'?110:220;
      o.type='sine';o.frequency.setValueAtTime(f0*1.5,t);
      o.frequency.exponentialRampToValueAtTime(f0*.5,t+(k==='duk'?.3:.22));
      g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+.32);
      o.connect(g);g.connect(out(dest));o.start(t);o.stop(t+.38)}
    const n=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();
    n.buffer=noise();f.type='bandpass';
    f.frequency.value=k==='tak'?2400:k==='tik'?4200:900;f.Q.value=1.2;
    g.gain.setValueAtTime(k==='tak'?v*.8:k==='tik'?v*.45:v*.25,t);
    g.gain.exponentialRampToValueAtTime(.0001,t+(k==='tak'?.09:.06));
    n.connect(f);f.connect(g);g.connect(out(dest));n.start(t,Math.random()*.5);n.stop(t+.12)}
  /* kerincing: gegaran logam kecil */
  function kerincing(t,v,dest){
    const n=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();
    n.buffer=noise();f.type='highpass';f.frequency.value=5200;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);
    g.gain.exponentialRampToValueAtTime(.0001,t+.1);
    n.connect(f);f.connect(g);g.connect(out(dest));n.start(t,Math.random()*.5);n.stop(t+.14)}

  /* ---------- alat Melayu asli (rujukan: muzik latar "Instrumental Melayu Asli") ---------- */
  /* tangga nada asli: minor harmonik pada D. Langkah 'tambah' Bb→C# memberi warna lagu asli */
  const SA=[0,2,3,5,7,8,11];
  const fa=d=>ROOT*Math.pow(2,(SA[((d%7)+7)%7]+12*Math.floor(d/7))/12);
  /* pentatonik sape Borneo */
  const SP=[0,2,4,7,9];
  const fp=d=>ROOT*Math.pow(2,(SP[((d%5)+5)%5]+12*Math.floor(d/5))/12);
  const st12=n=>ROOT*Math.pow(2,n/12);
  /* biola: dua tali gergaji dengan formant badan kayu, vibrato yang masuk lewat,
     dan cengkok — not hiasan dari atas yang menjadi ciri gesekan lagu asli */
  function biola(f,t,d,v,dest,orn){
    const g=ctx.createGain(),b1=ctx.createBiquadFilter(),b2=ctx.createBiquadFilter(),lp=ctx.createBiquadFilter(),
      o=ctx.createOscillator(),o2=ctx.createOscillator(),l=ctx.createOscillator(),lg=ctx.createGain();
    o.type='sawtooth';o2.type='sawtooth';o2.detune.value=7;
    if(orn){for(const x of[o,o2]){x.frequency.setValueAtTime(orn,t);x.frequency.setValueAtTime(f,t+.075)}}
    else{for(const x of[o,o2]){x.frequency.setValueAtTime(f*.985,t);x.frequency.linearRampToValueAtTime(f,t+.06)}}
    l.frequency.value=5.6;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*.012,t+Math.min(.4,d*.5));
    l.connect(lg);lg.connect(o.frequency);lg.connect(o2.frequency);
    b1.type='peaking';b1.frequency.value=1050;b1.Q.value=1.1;b1.gain.value=7;
    b2.type='peaking';b2.frequency.value=2800;b2.Q.value=1.4;b2.gain.value=4;
    lp.type='lowpass';lp.frequency.value=4800;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.09);
    g.gain.setValueAtTime(v*.9,t+d*.72);g.gain.linearRampToValueAtTime(0,t+d);
    o.connect(b1);o2.connect(b1);b1.connect(b2);b2.connect(lp);lp.connect(g);g.connect(out(dest));
    [o,o2,l].forEach(x=>{x.start(t);x.stop(t+d+.06)})}
  /* akordion: buluh berganda (musette, sedikit sumbang) dengan tremolo tiupan */
  function akordion(fs,t,d,v,dest){
    const g=ctx.createGain(),lp=ctx.createBiquadFilter(),tr=ctx.createOscillator(),tg=ctx.createGain(),os=[];
    lp.type='lowpass';lp.frequency.value=2300;lp.Q.value=.6;
    tr.frequency.value=4.8;tg.gain.value=v*.22;tr.connect(tg);tg.connect(g.gain);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.1);
    g.gain.setValueAtTime(v,t+d*.82);g.gain.linearRampToValueAtTime(0,t+d);
    fs.slice(0,LOW?2:3).forEach(f=>{for(const dt of LOW?[5]:[-5,5]){const o=ctx.createOscillator();
      o.type='square';o.frequency.value=f;o.detune.value=dt;o.connect(lp);os.push(o)}});
    lp.connect(g);g.connect(out(dest));[...os,tr].forEach(x=>{x.start(t);x.stop(t+d+.06)})}
  /* rebana / rapa'i: 'dum' bas di tengah, 'tung' terbuka, 'pak' tepuk di bibir */
  function rebana(k,t,v,dest){
    if(k!=='pak'){const o=ctx.createOscillator(),g=ctx.createGain(),f0=k==='dum'?92:186;
      o.type='sine';o.frequency.setValueAtTime(f0*1.7,t);o.frequency.exponentialRampToValueAtTime(f0,t+.045);
      g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+(k==='dum'?.42:.24));
      o.connect(g);g.connect(out(dest));o.start(t);o.stop(t+.46)}
    const n=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();
    n.buffer=noise();f.type='bandpass';f.frequency.value=k==='pak'?1750:k==='dum'?480:1050;f.Q.value=1.3;
    g.gain.setValueAtTime(v*(k==='pak'?.95:.3),t);g.gain.exponentialRampToValueAtTime(.0001,t+(k==='pak'?.11:.06));
    n.connect(f);f.connect(g);g.connect(out(dest));n.start(t,Math.random()*.5);n.stop(t+.14)}
  /* sape: kecapi Orang Ulu, petikan terang dengan dengung panjang */
  function sape(f,t,v,dest){
    const o=ctx.createOscillator(),o2=ctx.createOscillator(),g2=ctx.createGain(),g=ctx.createGain(),lp=ctx.createBiquadFilter();
    o.type='triangle';o2.type='square';o.frequency.value=f;o2.frequency.value=f*2.004;g2.gain.value=.1;
    lp.type='lowpass';lp.frequency.setValueAtTime(4200,t);lp.frequency.exponentialRampToValueAtTime(1100,t+.9);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+1.9);
    o.connect(lp);o2.connect(g2);g2.connect(lp);lp.connect(g);g.connect(out(dest));
    [o,o2].forEach(x=>{x.start(t);x.stop(t+2)})}

  /* ---------- gaya leitmotif ikut asal pahlawan (selari dengan indeks HEROES) ---------- */
  const HG=['asli','asli','asli','asli','asli','asli','asli','asli','asli','asli',
            'kelantan','asli','kelantan','asli','borneo','aceh','pantai','asli'];
  /* motif pendek setiap pahlawan: darjah tangga nada gaya mereka, diputar mengikut indeks */
  const MOTIF=[[7,9,10,11,10],[11,10,9,7,6,7],[4,7,9,8,7],[7,8,9,11,9,7],[4,6,7,9,11],[0,4,7,9,7],
               [7,9,11,9,8,7],[9,8,7,6,7],[4,5,7,8,7,5],[7,11,10,9,7],[0,2,3,5,3],[9,10,11,10,9,7],
               [5,4,3,2,0],[11,9,7,9,11],[0,2,4,2,0],[7,7,9,7,5,4],[9,7,5,4,7],[7,8,9,8,7,6,7]];

  /* paras lagu setiap suasana (fail pada -18 LUFS) */
  const M={menu:{l:'senja',v:.46},game:{l:'riang',v:.42},kembara:{l:'wira',v:.46},win:{l:'riang',v:.55},duel:{l:'silat',v:.6}};
  const LV=m=>M[m||mood].v*vol,LJ=()=>on&&!bisu?LV()*(1+.12*heat):0;
  /* asli: i–iv–V–i, i–VI–V–i (Dm, Gm, A, Bb) */
  const CH=[[0,3,7],[5,8,12],[7,11,14],[0,3,7],[0,3,7],[-4,0,3],[7,11,14],[0,3,7]];
  /* ---------- lagu bergelung ----------
     Data mampat disimpan; paling banyak dua lagu dinyahkod serentak (~15 MB setiap satu dalam ingatan).
     Kedudukan diingati, jadi muzik perlawanan bersambung selepas duel dan bukan bermula semula. */
  const L={};let kini=null,lbus=null;
  function ambil(n){
    const X=L[n]||(L[n]={pos:0});if(X.buf)return Promise.resolve(X.buf);if(X.janji)return X.janji;
    const u=LAGU.u[n],bait=X.raw?Promise.resolve(X.raw):/^data:/.test(u)?Promise.resolve().then(()=>{const b=atob(u.slice(u.indexOf(',')+1)),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer})
      :Promise.resolve().then(()=>fetch(u)).then(r=>{if(!r.ok)throw new Error('muzik '+r.status);return r.arrayBuffer()});
    return X.janji=bait.then(raw=>{X.raw=raw;return new Promise((ya,tak)=>{const p=ctx.decodeAudioData(raw.slice(0),ya,tak);if(p&&p.catch)p.catch(tak)})})
      .then(b=>{X.buf=b;X.janji=null;X.guna=Date.now();
        const ada=Object.keys(L).filter(k=>L[k].buf&&k!==n&&(!kini||kini.n!==k)).sort((a,b)=>L[a].guna-L[b].guna);while(ada.length>1)L[ada.shift()].buf=null;
        return b},e=>{X.janji=null;throw e});
  }
  function henti(pudar){
    if(!kini)return;const k=kini,X=L[k.n],T=LAGU.T[k.n],t=ctx.currentTime;kini=null;
    if(k.s){X.pos=(k.dari+t-k.t0)%T;k.g.gain.cancelScheduledValues(t);k.g.gain.setTargetAtTime(0,t,pudar/3);k.s.stop(t+pudar*1.6)}
  }
  /* lagu tikam dinyahkod awal supaya ia masuk serta-merta pada tikam pertama, walau apa pun cara perlawanan dibuka */
  const siapTikam=()=>{if(on&&(mood==='game'||mood==='kembara'))ambil('silat').catch(()=>{})};
  function main(pudar=1.2){
    const n=on&&M[mood].l;if(!n){henti(.5);return}
    if(kini&&kini.n===n){siapTikam();return}henti(pudar);const k=kini={n};
    ambil(n).then(b=>{if(kini!==k)return;const X=L[n],T=LAGU.T[n],t=ctx.currentTime+.03,s=k.s=ctx.createBufferSource(),g=k.g=ctx.createGain();X.guna=Date.now();
      s.buffer=b;s.loop=true;s.loopStart=LAGU.mula;s.loopEnd=LAGU.mula+T;k.dari=X.pos;k.t0=t;
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+pudar);s.connect(g);g.connect(lbus);s.start(t,LAGU.mula+X.pos);siapTikam()},
      ()=>{if(kini===k)kini=null}); /* tiada rangkaian: senyap, cuba lagi pada sentuhan atau suasana seterusnya */
  }
  function tick(){
    if(!on||!ctx)return;
    if(hT){const k=Math.min(1,(ctx.currentTime-hT)/10);heat=Math.max(0,heat*(1-k*.004))}}
  function bus(){
    if(sbus)return;
    const cmp=ctx.createDynamicsCompressor();
    cmp.threshold.value=-14;cmp.knee.value=18;cmp.ratio.value=4;cmp.attack.value=.006;cmp.release.value=.22;
    const air=ctx.createBiquadFilter();air.type='highshelf';air.frequency.value=5200;air.gain.value=2.5;
    cmp.connect(air);air.connect(ctx.destination);
    lbus=ctx.createGain();lbus.gain.value=0;lbus.connect(cmp); /* lagu sudah ada gemanya sendiri */
    sbus=ctx.createGain();sbus.gain.value=1;sbus.connect(cmp);
    /* kirim dewan: muzik + kesan bunyi berkongsi ruang yang sama */
    wet=ctx.createGain();wet.gain.value=LOW?.16:.26;
    try{const cv=ctx.createConvolver();cv.buffer=impulse();wet.connect(cv);cv.connect(cmp)}
    catch(e){const dl=ctx.createDelay(1),fb=ctx.createGain();dl.delayTime.value=.26;fb.gain.value=.3;
      wet.connect(dl);dl.connect(fb);fb.connect(dl);dl.connect(cmp)}
    sbus.connect(wet);
  }
  return{
    get on(){return on},get heatv(){return heat},
    /* naikkan ketegangan: 0..1, reda sendiri */
    hot(x){heat=Math.max(heat,Math.min(1,+x||0));hT=ctx?ctx.currentTime:0;this._paras(.6)},
    cool(){heat=0},
    gain(v){vol=Math.max(0,Math.min(1.4,+v||0));this._paras(.3)},
    /* hala bas lagu ke paras suasana semasa */
    _paras(tc){if(!ctx||!lbus)return;const t=ctx.currentTime;lbus.gain.cancelScheduledValues(t);lbus.gain.setTargetAtTime(LJ(),t,tc)},
    /* lagu latar beralih ruang kepada muzik menang/kalah selama s saat, kemudian masuk semula */
    rehat(s){if(!on||!ctx)return;clearTimeout(bisu);bisu=setTimeout(()=>{bisu=0;this._paras(.8)},s*1000);this._paras(.12)},
    start(){ /* mesti dipanggil selepas sentuhan pengguna */
      if(!cfg.music)return;if(on){if(!kini&&M[mood].l)main();return}if(!ac())return;
      try{ctx.resume&&ctx.resume()}catch(e){}
      bus();Snd.sedia();Snd.siapJurus();on=true;started=true;
      clearInterval(timer);timer=setInterval(tick,90);this._paras(.25);main(1.5)},
    stop(){if(cfg.mute)Snd.padam();if(!ctx||!lbus)return;on=false;clearInterval(timer);henti(.6);this._paras(.25)},
    set(m){if(!M[m]||m===mood)return;const o=mood;mood=m;
      if(o==='duel'||m==='duel')heat=m==='duel'?.35:0;
      if(!on||!ctx)return;
      if(m!=='win'&&m!=='menu'){clearTimeout(bisu);bisu=0;Snd.padam()}
      if(m==='duel'&&L.silat)L.silat.pos=0; /* duel sentiasa bermula dari awal lagu */
      this._paras(.18);main(m==='duel'?.12:o==='duel'?.7:1.2)},
    get suasana(){return mood},kedudukan:n=>L[n]?L[n].pos:0,get lagu(){return kini&&kini.s?kini.n:null},laguUntuk:m=>M[m]&&M[m].l||null,
    gayaOf:i=>HG[i]||'asli',
    /* leitmotif pahlawan: motif pendek dalam alat gaya mereka */
    motif(i,v=.09){if(Snd.mute||!ac())return;const g=HG[i]||'asli',m=MOTIF[i%MOTIF.length],t=ctx.currentTime+.05,d=Mus.fx,q=.17;
      m.forEach((x,k)=>{const tt=t+k*q,last=k===m.length-1,dd=last?.9:q*1.05;
        if(g==='borneo')sape(fp(x+5),tt,v*.9,d);
        else if(g==='kelantan')rebab(fr(x+5),tt,dd,v*.7,d);
        else if(g==='aceh')serunai(fa(x+7),tt,dd,v*.75,d);
        else if(g==='pantai')suling(fa(x+7),tt,dd,v*1.1,d);
        else biola(fa(x+7),tt,dd,v*.6,d,k===0?fa(x+8):0)});
      if(g==='asli')akordion(CH[0].map(st12),t,q*m.length+.6,.008,d)},
    /* tunduk muzik seketika supaya hentaman penting kedengaran (keutamaan campuran) */
    duck(k=.45){if(!on||!lbus||!ctx)return;const t=ctx.currentTime,v=LJ();
      lbus.gain.cancelScheduledValues(t);lbus.gain.setTargetAtTime(v*k,t,.012);lbus.gain.setTargetAtTime(v,t+.14,.28)},
    tick,sync(){if(cfg.music&&!cfg.mute)this.start();else this.stop()},
    sfx:{gong,kempul,bonang,saron,petik,drum,serunai,suling,rebab,kerincing,biola,akordion,rebana,sape},
    ac,noise,get ctx(){return ctx},
    get fx(){bus();return sbus||(ctx?ctx.destination:null)}
  }
})();

/* ===== KESAN BUNYI: semuanya melalui bas sfx supaya sekata & bergema sama ===== */
/* paras rakaman (puncak fail -3 dBFS), ditala terhadap bunyi sintetik asal dan lagu latar */
const PARAS={biji:.3,rumah:.34,kocak:.34,tembak:.5,ui:.14,gong:2.6,gendang:.95,chime:.42,clang:1.6,whoosh:.38,tikam:1.25,tangkis:.42,perisai:.5,jurus:.64,level:.45,kalah:.5,menang:.8,
  senjata:{luk:.42,cakar:.36,tusuk:.3,kilau:.34,tujah:.42,libas:.42,taming:1}};
Object.assign(Snd,{
  /* had suara: isyarat biasa ditolak bila terlalu banyak dalam 100 ms (cth. taburan biji laju);
     isyarat penting (kr=true: hentaman, tangkis, menang) sentiasa lalu */
  _w:0,_n:0,
  _ok(kr){if(this.mute)return false;const now=Date.now();if(now-this._w>100){this._w=now;this._n=0}
    if(++this._n>12&&!kr)return false;const c=Mus.ac();if(!c)return false;
    try{c.resume&&c.resume()}catch(e){}return true},
  _d(){return Mus.fx||Mus.ctx.destination},
  /* rakaman (BUNYI): dinyahkod sekali selepas sentuhan pertama. Sebelum siap, atau tanpa rangkaian,
     _r memulangkan false dan bunyi sintetik yang asal mengambil alih, jadi tiada isyarat yang hilang. */
  _b:{},_akhir:{},_sd:0,
  sedia(){if(this._sd||typeof BUNYI==='undefined')return;const c=Mus.ac();if(!c||!c.decodeAudioData)return;this._sd=1;
    for(const n in BUNYI)if(!/^jurus_(?!balas)/.test(n))this._muat(n)},
  /* nyahkod satu rakaman; kegagalan boleh dicuba lagi kemudian */
  _jm:{},
  _muat(n){if(typeof BUNYI==='undefined'||!BUNYI[n]||this._b[n]||this._jm[n])return;const c=Mus.ctx,u=BUNYI[n];if(!c||!c.decodeAudioData)return;this._jm[n]=1;
      (/^data:/.test(u)?Promise.resolve().then(()=>{const b=atob(u.slice(u.indexOf(',')+1)),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer})
        :Promise.resolve().then(()=>fetch(u)).then(r=>{if(!r.ok)throw new Error('bunyi '+r.status);return r.arrayBuffer()}))
      .then(raw=>new Promise((ya,tak)=>{const p=c.decodeAudioData(raw,ya,tak);if(p&&p.catch)p.catch(tak)}))
      .then(b=>{this._b[n]=b},()=>{this._jm[n]=0})},
  /* ---------- jurus ----------
     Setiap jurus ada rakamannya sendiri (jurus_<nama>). Hanya jurus dua pahlawan yang sedang bertarung dan jurus
     ganjaran yang dipakai dinyahkod, supaya ingatan telefon tidak dipenuhi 46 rakaman. */
  _jk:{multi:'keris_taming_sari',x:'amuk_jebat',rain:'panah_seribu',rings:'titah_menggegar',stamp:'gulungan_titah',stomp:'harimau_melaka',petals:'tarian_teratai',
    ink:'tinta_bertuah',aura:'amuk_berdarah',wave:'ombak_perkasa'}, /* avatar sendiri: ikut jenis kesan */
  namaJurus(sk){const n='jurus_'+String(sk&&sk.n||'').toLowerCase().replace(/[^a-z0-9]+/g,'_');
    return typeof BUNYI!=='undefined'&&BUNYI[n]?n:'jurus_'+(this._jk[sk&&sk.k]||'amuk_jebat')},
  siapJurus(){if(!Mus.ctx||Screen.cur!=='match')return;
    for(const i of cfg.p)for(const s of(HEROES[i]&&HEROES[i].sk)||[])this._muat(this.namaJurus(s));
    if(typeof GEM!=='undefined')for(const g of[Prof.d.gem,Prof.d.gem2])if(GEM[g])this._muat(this.namaJurus(GEM[g]))},
  jurus(sk){if(!this._ok(true))return;const n=this.namaJurus(sk);Mus.duck(.45);if(this._r(n,PARAS.jurus))return;
    this._muat(n);this.whoosh(.4);this.gong(82,.34)},
  /* Balas Maut: tangkisan sempurna yang membalas */
  balas(){if(!this._ok(true))return;Mus.duck(.45);if(this._r('jurus_balas_maut',PARAS.jurus))return;this.clang(.3);this.gong(150,.3)},
  /* mainkan rakaman n; k = bilangan variasi (rawak, tidak berulang berturut-turut) */
  _r(n,v,{k=0,r=1,t=0,d=0}={}){
    if(k){let i;do i=1+Math.floor(Math.random()*k);while(i===this._akhir[n]);this._akhir[n]=i;n+='_'+i}
    const b=this._b[n];if(!b)return false;const c=Mus.ctx,s=c.createBufferSource(),g=c.createGain(),t0=c.currentTime+t;
    s.buffer=b;s.playbackRate.value=r;g.gain.setValueAtTime(v,t0);
    if(d&&b.duration/r>d){g.gain.setValueAtTime(v,t0+d*.6);g.gain.linearRampToValueAtTime(0,t0+d)}
    s.connect(g);g.connect(this._d());s.start(t0);if(d)s.stop(t0+d+.02);if(b.duration>5)this._pjg={s,g};return true},
  /* pudarkan muzik menang/kalah yang masih berbunyi (main semula, bunyi dimatikan) */
  padam(){const p=this._pjg;this._pjg=null;if(!p||!Mus.ctx)return;const t=Mus.ctx.currentTime;try{p.g.gain.cancelScheduledValues(t);p.g.gain.setTargetAtTime(0,t,.1);p.s.stop(t+.6)}catch(e){}},
  _had:(x,a,b)=>Math.max(a,Math.min(b,x)),
  gong(f=110,v=.3){if(!this._ok()||this._r('gong',v*PARAS.gong,{r:this._had(f/110,.75,1.5)}))return;Mus.sfx.gong(f,Mus.ctx.currentTime,v,3.2,this._d())},
  drum(k='dung',v=.3){if(!this._ok())return;const r={dung:1,duk:.8,dang:1.4}[k];if(r&&this._r('gendang',v*PARAS.gendang,{k:2,r}))return;Mus.sfx.drum(k,Mus.ctx.currentTime,v,this._d())},
  /* biji jatuh ke lubang kayu: nada mengikut bilangan biji supaya terasa "mengisi" */
  knock(n){if(!this._ok())return;const k=Math.max(0,Math.min(9,(n|0)));
    if(this._r('biji_jatuh',PARAS.biji,{k:5,r:.9+k*.03+Math.random()*.06}))return;
    const c=Mus.ctx,t=c.currentTime,d=this._d(),f=300+k*26+Math.random()*40;
    const o=c.createOscillator(),g=c.createGain(),bp=c.createBiquadFilter();
    o.type='triangle';o.frequency.setValueAtTime(f*1.7,t);o.frequency.exponentialRampToValueAtTime(f,t+.03);
    bp.type='bandpass';bp.frequency.value=f*2.4;bp.Q.value=1.4;
    g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.0001,t+.085);
    o.connect(bp);bp.connect(g);g.connect(d);o.start(t);o.stop(t+.1);
    /* kulit biji saga berlaga */
    const nz=c.createBufferSource(),ng=c.createGain(),nf=c.createBiquadFilter();
    nz.buffer=Mus.noise();nf.type='bandpass';nf.frequency.value=2600+Math.random()*900;nf.Q.value=.9;
    ng.gain.setValueAtTime(.07,t);ng.gain.exponentialRampToValueAtTime(.0001,t+.045);
    nz.connect(nf);nf.connect(ng);ng.connect(d);nz.start(t,Math.random()*.4);nz.stop(t+.06)},
  /* biji masuk rumah ibu: lebih dalam daripada lubang biasa */
  rumah(n){if(this.mute)return;if(!this._b.biji_rumah_1)return this.knock(n);if(this._ok())this._r('biji_rumah',PARAS.rumah,{k:3,r:.94+Math.random()*.1})},
  /* rampasan mencurah ke rumah ibu, t saat dari sekarang */
  tembak(t=0){if(this._ok(true))this._r('biji_tembak',PARAS.tembak,{t})},
  /* kocak segenggam biji */
  sow(n=5){if(!this._ok()||this._r('biji_kocak',PARAS.kocak*(.7+.05*Math.min(9,n)),{k:2,d:.55}))return;const c=Mus.ctx,t=c.currentTime,d=this._d();
    for(let i=0;i<Math.min(9,n);i++){const nz=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();
      nz.buffer=Mus.noise();f.type='bandpass';f.frequency.value=1800+Math.random()*2200;f.Q.value=1.1;
      const tt=t+i*.022+Math.random()*.012;
      g.gain.setValueAtTime(.05,tt);g.gain.exponentialRampToValueAtTime(.0001,tt+.05);
      nz.connect(f);f.connect(g);g.connect(d);nz.start(tt,Math.random()*.4);nz.stop(tt+.07)}},
  chime(){if(!this._ok()||this._r('chime',PARAS.chime))return;const c=Mus.ctx,t=c.currentTime,d=this._d();
    [0,3,7,12].forEach((s,i)=>Mus.sfx.bonang(293.66*Math.pow(2,s/12),t+i*.09,.12,d))},
  clang(v=.14){if(!this._ok()||this._r('tangkis',v*PARAS.clang,{r:1.12}))return;const c=Mus.ctx,t=c.currentTime,d=this._d();
    [[1,1],[2.76,.7],[5.4,.5],[8.9,.3]].forEach(([m,a])=>{
      const o=c.createOscillator(),g=c.createGain();o.type='square';o.frequency.value=1250*m;
      g.gain.setValueAtTime(v*a*.25,t);g.gain.exponentialRampToValueAtTime(.0001,t+.28);
      o.connect(g);g.connect(d);o.start(t);o.stop(t+.3)})},
  whoosh(dd=.35,up){if(!this._ok()||this._r('whoosh',PARAS.whoosh,{r:this._had(.35/dd,.75,1.5)*(up===false?1.12:1)}))return;const c=Mus.ctx,t=c.currentTime,d=this._d(),
    n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    n.buffer=Mus.noise();f.type='bandpass';f.Q.value=1.4;
    f.frequency.setValueAtTime(up===false?3200:400,t);
    f.frequency.exponentialRampToValueAtTime(up===false?400:3200,t+dd);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+dd*.5);g.gain.linearRampToValueAtTime(0,t+dd);
    n.connect(f);f.connect(g);g.connect(d);n.start(t);n.stop(t+dd+.05)},
  /* bunyi antara muka: ketukan kayu halus */
  ui(hi){if(!this._ok()||this._r('ui_tekan',PARAS.ui,{k:3,r:hi?1.2:.95}))return;const c=Mus.ctx,t=c.currentTime,d=this._d(),
    o=c.createOscillator(),g=c.createGain();
    o.type='sine';o.frequency.setValueAtTime(hi?880:520,t);
    o.frequency.exponentialRampToValueAtTime(hi?660:390,t+.06);
    g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.0001,t+.09);
    o.connect(g);g.connect(d);o.start(t);o.stop(t+.11)},
  hit(){Mus.duck(.5);this.drum('dung',.34);this.drum('tak',.3);this.clang(.1);Mus.hot(.5)},
  /* tikam: gesekan logam + hentakan + gong rendah */
  tikam(n){if(!this._ok(true))return;const c=Mus.ctx,t=c.currentTime,d=this._d();
    const big=Math.min(1,(n||3)/8);Mus.duck(.4);
    if(this._r('tikam',PARAS.tikam*(.8+.2*big),{r:1.06-.12*big})){Mus.hot(.55+.3*big);return}
    this.whoosh(.22);this.drum('dung',.42);
    Mus.sfx.gong(98,t+.04,.3,2.6,d);
    if(big>.4)Mus.sfx.kempul(146.83,t+.1,.18*big,d);
    this.clang(.1+.12*big);Mus.hot(.55+.3*big)},
  /* tangkis sempurna: logam bertemu logam */
  parry(){if(!this._ok(true))return;if(this._r('tangkis',PARAS.tangkis)){Mus.hot(.6);return}const c=Mus.ctx,t=c.currentTime,d=this._d();
    [[1,1],[2.1,.8],[3.7,.6],[6.4,.35],[9.8,.2]].forEach(([m,a])=>{
      const o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.value=1900*m;
      g.gain.setValueAtTime(.08*a,t);g.gain.exponentialRampToValueAtTime(.0001,t+.5/m);
      o.connect(g);g.connect(d);o.start(t);o.stop(t+.55)});
    this.drum('tak',.2);Mus.hot(.6)},
  /* perisai menahan: bunyi tumpul */
  block(){if(!this._ok(true)||this._r('perisai',PARAS.perisai))return;const c=Mus.ctx,t=c.currentTime,d=this._d(),
    n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    n.buffer=Mus.noise();f.type='lowpass';f.frequency.setValueAtTime(1400,t);
    f.frequency.exponentialRampToValueAtTime(260,t+.2);
    g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.0001,t+.24);
    n.connect(f);f.connect(g);g.connect(d);n.start(t);n.stop(t+.26);
    this.drum('duk',.26)},
  /* naik level / lencana */
  level(){if(!this._ok(true)||this._r('naik_level',PARAS.level))return;const c=Mus.ctx,t=c.currentTime,d=this._d();
    [0,4,7,12,16].forEach((s,i)=>Mus.sfx.saron(293.66*Math.pow(2,s/12),t+i*.1,.12,d,.5));
    Mus.sfx.kempul(220,t+.1,.14,d)},
  lose(){if(!this._ok(true))return;if(this._r('kalah',PARAS.kalah)){Mus.rehat(5.2);return}const c=Mus.ctx,t=c.currentTime,d=this._d();
    Mus.sfx.gong(82,t,.3,4,d);
    [0,-2,-5].forEach((s,i)=>Mus.sfx.suling(220*Math.pow(2,s/12),t+.2+i*.42,.6,.08,d))},
  /* bunyi senjata pusaka: dipadankan dengan kesan visual wFx dalam Duel */
  senjata(fx){if(!this._ok(true))return;const c=Mus.ctx,t=c.currentTime,d=this._d(),S=Mus.sfx;Mus.duck(.4);
    if(this._r('senjata_'+fx,PARAS.senjata[fx]||.4))return;
    if(fx==='luk'){this.clang(.12);S.saron(1174.7,t+.02,.07,d,.3);S.saron(1396.9,t+.09,.05,d,.3)}
    else if(fx==='cakar'){for(let i=0;i<3;i++)setTimeout(()=>this.whoosh(.09,false),i*55);this.drum('tik',.2)}
    else if(fx==='tusuk'){this.drum('tik',.34);this.clang(.07);setTimeout(()=>{this.drum('tik',.3);this.clang(.06)},110)}
    else if(fx==='kilau'){S.bonang(1760,t,.08,d);S.bonang(2349,t+.06,.05,d);S.kerincing(t,.08,d)}
    else if(fx==='tujah'){this.whoosh(.3);setTimeout(()=>{this.drum('duk',.4);this.drum('dang',.2)},180)}
    else if(fx==='libas'){this.whoosh(.2,false);this.drum('dung',.4);this.sow(6)}
    else if(fx==='taming'){const n=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();
      n.buffer=Mus.noise();f.type='lowpass';f.frequency.setValueAtTime(900,t);f.frequency.exponentialRampToValueAtTime(120,t+1.2);
      g.gain.setValueAtTime(.32,t);g.gain.exponentialRampToValueAtTime(.0001,t+1.3);n.connect(f);f.connect(g);g.connect(d);n.start(t);n.stop(t+1.35);
      S.gong(73.4,t+.03,.3,3,d);S.kempul(146.83,t+.12,.14,d);this.clang(.16)}},
  fanfare(){if(!this._ok(true))return;if(this._r('menang',PARAS.menang)){Mus.rehat(7.8);return}const c=Mus.ctx,t=c.currentTime,d=this._d();
    Mus.sfx.gong(110,t,.34,4.4,d);
    [0,3,5,7,8,12,15].forEach((s,i)=>{Mus.sfx.saron(293.66*Math.pow(2,s/12),t+.25+i*.13,.12,d,.46);
      Mus.sfx.bonang(293.66*Math.pow(2,s/12)*2,t+.25+i*.13,.05,d)});
    Mus.sfx.kerincing(t+.2,.06,d);Mus.sfx.kerincing(t+1.3,.06,d)}
});
