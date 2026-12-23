/* Jana src/assets/pesisir.json (garis pantai peta Hikayat) daripada Natural Earth 1:10m (domain awam).
   npm i world-atlas@2 topojson-client@3   kemudian   node tools/pesisir.mjs <folder node_modules>
   Perincian tinggi di Selat Melaka dan Semenanjung, sederhana di Nusantara, kasar di luar.
   Pengekodan: algoritma "polyline" pada 0.01 darjah, satu rentetan bagi setiap poligon. */
import fs from 'fs';import path from 'path';import {createRequire} from 'module';
const nm=path.resolve(process.argv[2]||'node_modules'),req=createRequire(nm+'/x.js'),tj=req('topojson-client');
const W=JSON.parse(fs.readFileSync(nm+'/world-atlas/land-10m.json')),land=tj.feature(W,W.objects.land);
const B=[40,-25,160,55];
const zon=(x,y)=>x>94.5&&x<106.5&&y>-6.5&&y<8?[.011,.0012]:x>94&&x<120&&y>-10&&y<16?[.03,.012]:[.1,.2];
const potong=P=>{for(const[k,v,s]of[[0,B[0],1],[0,B[2],-1],[1,B[1],1],[1,B[3],-1]]){const o=[],dl=p=>(p[k]-v)*s>=0;
  P.forEach((a,i)=>{const b=P[(i+1)%P.length],A=dl(a),C=dl(b);if(A)o.push(a);if(A!==C){const t=(v-a[k])/(b[k]-a[k]);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}});P=o;if(!P.length)break}return P};
const rdp=P=>{const K=new Uint8Array(P.length);K[0]=K[P.length-1]=1;const S=[[0,P.length-1]];
  while(S.length){const[a,b]=S.pop();let m=0,j=-1;const[ax,ay]=P[a],dx=P[b][0]-ax,dy=P[b][1]-ay,L=dx*dx+dy*dy;
    for(let i=a+1;i<b;i++){const[x,y]=P[i],t=L?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/L)):0,d=Math.hypot(x-ax-dx*t,y-ay-dy*t)/zon(x,y)[0];if(d>m){m=d;j=i}}
    if(m>1){K[j]=1;S.push([a,j],[j,b])}}return P.filter((_,i)=>K[i])};
const luas=P=>Math.abs(P.reduce((s,a,i)=>{const b=P[(i+1)%P.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2);
const kod=P=>{let s='',px=0,py=0;const e=v=>{v=v<0?~(v<<1):v<<1;while(v>=32){s+=String.fromCharCode((32|v&31)+63);v>>=5}s+=String.fromCharCode(v+63)};
  for(const[x,y]of P){const X=Math.round(x*100),Y=Math.round(y*100);e(X-px);e(Y-py);px=X;py=Y}return s};
const out=[];let n=0;
for(const f of land.features||[land])for(const poly of f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[f.geometry.coordinates]){
  let P=potong(poly[0].slice(0,-1));if(P.length<4)continue;
  /* mulakan pada titik paling kiri supaya RDP ada dua sauh yang jauh */
  const c=P[0],far=P.reduce((m,p,i)=>Math.hypot(p[0]-c[0],p[1]-c[1])>Math.hypot(P[m][0]-c[0],P[m][1]-c[1])?i:m,0);
  if(luas(P)<zon(c[0],c[1])[1])continue;
  P=rdp(P.slice(0,far+1)).slice(0,-1).concat(rdp(P.slice(far).concat([c])).slice(0,-1));
  if(P.length<4)continue;n+=P.length;out.push(P)}
out.sort((a,b)=>luas(b)-luas(a));const j=JSON.stringify(out.map(kod));fs.writeFileSync('src/assets/pesisir.json',j);
console.log(out.length,'poligon',n,'titik',(j.length/1024).toFixed(1)+' KB');
