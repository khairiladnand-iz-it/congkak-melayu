/* Bahasa: padanan kamus (tepat, hiasan hujung, corak #, ayat bercantum) tanpa DOM sebenar. */
let ok=true;const chk=(c,m)=>{if(!c){ok=false;console.log('FAIL',m)}};
const f=t=>I18N.find(t);
chk(I18N.lang==='ms','lalai Bahasa Melayu');
chk(TR('Main Sekarang')==='Main Sekarang','TR tidak menukar apa-apa dalam BM');
chk(f('Main Sekarang')==='Play Now','padanan tepat');
chk(f('⚑ Kembara')==='⚑ Journey','emoji di depan dikekalkan');
chk(f('Faham!')==='Got it!','tanda baca di hujung dikekalkan');
chk(f(' Tutup ')===' Close ','ruang di hujung dikekalkan');
chk(f('Peringkat 7 terbuka')==='Stage 7 unlocked','corak angka');
chk(f('Hang Tuah mula dahulu. Tekan lubang yang bercahaya.')==='Hang Tuah goes first. Tap a glowing hole.','corak nama');
chk(f('Giliran Hang Jebat.')==="Hang Jebat's turn.",'corak nama di hujung');
chk(f('Misi selesai: Menang 2 perlawanan · +130 XP')==='Mission complete: Win 2 matches · +130 XP','nilai dalam corak diterjemah juga');
chk(f('0 / 80 XP ke level 2 · 0 menang daripada 0 perlawanan')==='0 / 80 XP to level 2 · 0 wins out of 0 matches','ayat bercantum ·');
chk(f('+1 biji bonus serangan · lawan dapat +1 biji kerana bertahan')==='+1 attack bonus seeds · opponent gets +1 seeds for defending','corak pendek tidak menelan ayat bercantum');
chk(f('Khairil')===null,'nama pemain tidak disentuh');
chk(f('12')===null,'angka sahaja tidak disentuh');
/* setiap nilai kamus mesti ada, tiada kunci kosong, # seimbang */
let bad=0;for(const k in I18N_EN){const v=I18N_EN[k];if(!v||!String(v).trim())bad++;
  if((k.match(/#/g)||[]).length!==(v.match(/#/g)||[]).length){bad++;console.log('FAIL # tidak seimbang:',k)}}
chk(bad===0,'kamus bersih');
chk(Object.keys(I18N_EN).length>1500,'kamus lengkap ('+Object.keys(I18N_EN).length+')');
/* tiada nilai yang masih Melayu */
const MW=/\b(yang|dan|anda|untuk|tidak|dengan|sahaja|kerana|daripada)\b/;
const melayu=Object.entries(I18N_EN).filter(([k,v])=>MW.test(v)&&!/Melayu|Takkan|Hikayat|Sulalatus|Bismillah|bahasa/.test(v));
chk(melayu.length===0,'nilai Inggeris tidak mengandungi ayat Melayu: '+melayu.slice(0,3).map(x=>x[1]).join(' | '));
console.log(ok?'I18N OK':'I18N GAGAL');console.log('TESTS DONE');
