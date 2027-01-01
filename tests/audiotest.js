/* Audio: gaya muzik dan leitmotif selari dengan pahlawan; API bunyi senjata wujud. */
let ok=true;const chk=(c,m)=>{if(!c){ok=false;console.log('FAIL',m)}};
for(let i=0;i<NBASE;i++)chk(['asli','kelantan','borneo','aceh','pantai'].includes(Mus.gayaOf(i)),`pahlawan ${i} ada gaya muzik`);
chk(Mus.gayaOf(14)==='borneo','Puteri Santubong: sape Borneo');
chk(Mus.gayaOf(15)==='aceh','Laksamana Malahayati: rapa\'i Aceh');
chk(Mus.gayaOf(16)==='pantai','Mahsuri: suling pantai');
chk(Mus.gayaOf(10)==='kelantan'&&Mus.gayaOf(12)==='kelantan','Kelantan: gamelan & rebab');
chk(Mus.gayaOf(0)==='asli','Hang Tuah: asli');
chk(Mus.gayaOf(999)==='asli','avatar sendiri jatuh balik ke asli');
chk(typeof Mus.motif==='function'&&typeof Mus.duck==='function','motif & tunduk muzik wujud');
for(const w of SENJATA)chk(['luk','cakar','tusuk','kilau','tujah','libas','taming'].includes(w.fx),`${w.n}: ada bunyi senjata`);
chk(typeof Snd.senjata==='function','Snd.senjata wujud');
/* tiada konteks audio dalam ujian: semua panggilan mesti senyap tanpa ralat */
try{Mus.motif(3);Mus.duck();Snd.senjata('taming');for(let i=0;i<30;i++)Snd.knock(3)}catch(e){chk(false,'panggilan audio tanpa konteks: '+e.message)}
for(const[m,l]of[['menu','senja'],['game','riang'],['kembara','wira'],['win','riang'],['duel','silat']])chk(Mus.laguUntuk(m)===l,`suasana ${m}: lagu ${l}`);
for(const n of['senja','riang','wira','silat'])chk(LAGU.u[n]&&LAGU.T[n]>20,`fail lagu ${n} dan panjang gelungnya`);
/* rakaman: setiap isyarat yang dipanggil kod ada failnya, termasuk semua variasi dan senjata */
for(const[n,k]of[['biji_jatuh',5],['biji_rumah',3],['biji_kocak',2],['ui_tekan',3],['gendang',2]])for(let i=1;i<=k;i++)chk(BUNYI[n+'_'+i],`rakaman ${n}_${i}`);
for(const n of['biji_tembak','gong','chime','whoosh','tikam','tangkis','perisai','naik_level','menang','kalah'])chk(BUNYI[n],`rakaman ${n}`);
for(const w of SENJATA)chk(BUNYI['senjata_'+w.fx]&&PARAS.senjata[w.fx],`rakaman senjata ${w.fx}`);
/* setiap jurus pahlawan dan jurus ganjaran ada rakaman sendiri; tiada dua jurus berkongsi bunyi */
{const J=[...HEROES.slice(0,NBASE).flatMap(h=>h.sk),...GEM],N=J.map(s=>Snd.namaJurus(s));
 J.forEach((s,i)=>chk(N[i]==='jurus_'+s.n.toLowerCase().replace(/[^a-z0-9]+/g,'_')&&BUNYI[N[i]],`rakaman jurus ${s.n}`));
 chk(new Set(N).size===J.length&&J.length===46,`46 bunyi jurus berlainan (${new Set(N).size}/${J.length})`);chk(BUNYI.jurus_balas_maut,'rakaman Balas Maut');
 for(const k in FXK)if(!GEM.some(g=>g.k===k)||Snd._jk[k])chk(BUNYI[Snd.namaJurus({n:'Jurus Ali',k})],`avatar sendiri: bunyi jenis ${k}`);
 chk(BUNYI[Snd.namaJurus({n:'x',k:'entah'})],'jenis tidak dikenali ada sandaran')}
/* REGRESI: laluan rakaman dengan nod tiruan ketat (stop sebelum start melontar ralat, seperti pelayar) */
{const ctx0=Mus.ac,log=[];const P=()=>({setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){},value:0});
 const nod=()=>{let m=0;return{gain:P(),playbackRate:P(),connect(){},start(){m=1},stop(){if(!m)throw new Error('stop sebelum start')}}};
 const d0=Snd._d,ok0=Snd._ok;Snd._d=()=>({});Snd._ok=()=>true;const k=Object.getOwnPropertyDescriptor(Mus,'ctx');
 Object.defineProperty(Mus,'ctx',{configurable:true,get:()=>({currentTime:0,createBufferSource:nod,createGain:nod})});
 for(const n in BUNYI)Snd._b[n]={duration:n==='menang'?8.9:1};
 try{Snd.sow(7);Snd.knock(3);Snd.rumah(3);Snd.tembak(.2);Snd.ui(1);Snd.gong();Snd.drum('dung');Snd.chime();Snd.clang();Snd.whoosh();Snd.tikam(5);Snd.parry();Snd.block();Snd.level();Snd.lose();Snd.fanfare();Snd.padam();for(const w of SENJATA)Snd.senjata(w.fx);for(const s of HEROES[0].sk)Snd.jurus(s);Snd.balas()}
 catch(e){chk(false,'laluan rakaman: '+e.message)}
 Object.defineProperty(Mus,'ctx',k);Snd._d=d0;Snd._ok=ok0;Snd._b={};}
Mus.set('kembara');chk(Mus.suasana==='kembara','suasana bertukar tanpa konteks audio');Mus.set('menu');
console.log(ok?'AUDIO OK':'AUDIO GAGAL');console.log('TESTS DONE');
