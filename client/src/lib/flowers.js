/* Gambar bunga & buket dalam SVG. Dipakai di toko, cek pesanan, dan admin. */
/* ====== GAMBAR BUNGA (SVG) ====== */
const ring=(n,d,rx,ry,f,o=0,x='')=>{let s='';for(let i=0;i<n;i++)s+=`<ellipse cy="${-d}" rx="${rx}" ry="${ry}" fill="${f}" transform="rotate(${(o+i*360/n).toFixed(1)})" ${x}/>`;return s};
const pp=(l,w)=>`M0 0C${w} ${-l*.3} ${w*.6} ${-l*.8} 0 ${-l}C${-w*.6} ${-l*.8} ${-w} ${-l*.3} 0 0Z`;
const pring=(n,l,w,f,o=0,x='')=>{let s='';for(let i=0;i<n;i++)s+=`<path d="${pp(l,w)}" fill="${f}" transform="rotate(${(o+i*360/n).toFixed(1)})" ${x}/>`;return s};
const dots=(pts,r,f)=>pts.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`).join('');
let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const cloud=(n,R,s0)=>{seed=s0;const a=[];for(let i=0;i<n;i++){const t=rnd()*6.283,r=Math.sqrt(rnd())*R;a.push([+(Math.cos(t)*r).toFixed(1),+(Math.sin(t)*r*.9-4).toFixed(1)])}return a};
const BB=cloud(28,27,11),HY=cloud(14,16,5),SD=cloud(14,8,3);
export const SH={
 rose:([a,b,c])=>`<circle r="21" fill="${b}"/>${ring(5,12,11,12,a)}${ring(5,6,9,9,c,36)}<circle r="8" fill="${a}"/><path d="M-4 3a6 6 0 1 1 8-6M-1 0a3 3 0 1 1 3 2" fill="none" stroke="${b}" stroke-width="1.6" stroke-linecap="round"/>`,
 peony:([a,b,c])=>`${ring(9,15,10,11,b)}${ring(8,10,9,10,a,20)}${ring(6,5,7,7,c,10)}<circle r="5" fill="${c}"/>`,
 daisy:([p,c])=>`${ring(16,14,4,11,p,0,'stroke="rgba(0,0,0,.1)" stroke-width=".6"')}<circle r="7" fill="${c}"/>${dots([[-2,-2],[2,1],[-1,3],[3,-3]],1,'rgba(0,0,0,.18)')}`,
 aster:([p,c])=>`${ring(24,14,2.6,11,p)}<circle r="6" fill="${c}"/>`,
 sunflower:([p,c,s])=>`${pring(18,31,7,s,10)}${pring(18,29,7,p)}<circle r="12" fill="${c}"/>${dots(SD,1.3,'#2A1708')}`,
 tulip:([a,b])=>`<path d="M-14-4C-17-22-9-31-4-29L0-17L4-29C9-31 17-22 14-4C10 9-10 9-14-4Z" fill="${b}"/><path d="M-7 3C-10-14-3-31 0-31C3-31 10-14 7 3C3 7-3 7-7 3Z" fill="${a}"/>`,
 lily:([p,s,t])=>`${pring(3,31,10,s,60)}${pring(3,30,9,p)}${[0,60,120,180,240,300].map(r=>`<path d="M0-4V-19" stroke="${t}" stroke-width="1.4" transform="rotate(${r})"/>`).join('')}${[20,80,140,200,260,320].map(r=>`<g transform="rotate(${r})"><path d="M0 0V-16" stroke="#C6D67A" stroke-width="1"/><ellipse cy="-17" rx="1.6" ry="2.6" fill="#8A3B12"/></g>`).join('')}`,
 orchid:([p,l,s])=>`${pring(3,25,8,s)}<ellipse cy="-12" rx="11" ry="13" fill="${p}" transform="rotate(68)"/><ellipse cy="-12" rx="11" ry="13" fill="${p}" transform="rotate(-68)"/><path d="M-8 2C-11 15 11 15 8 2C4-2-4-2-8 2Z" fill="${l}"/><circle cy="-2" r="3" fill="#FFE680"/>`,
 krisan:([a,b])=>`${ring(20,17,3.2,8,b)}${ring(16,12,3,7,a,10)}${ring(12,7,2.6,5.5,b,5)}<circle r="4" fill="${a}"/>`,
 carnation:([a,b])=>`${[...Array(18)].map((_,i)=>`<circle cy="-18" r="5" fill="${a}" transform="rotate(${i*20})"/>`).join('')}${ring(14,13,7,8,b)}${ring(10,8,6,7,a,18)}${ring(8,4,4,4,b)}`,
 gerbera:([a,b,c])=>`${ring(22,17,3,11,a)}${ring(16,10,2.5,6,b,8)}<circle r="6" fill="${c}"/><circle r="3" fill="#2B1A0F"/>`,
 hydrangea:([a,b])=>HY.map(([x,y],i)=>`<g transform="translate(${x} ${y})">${ring(4,3.4,2.8,3.6,i%2?a:b,i*20)}<circle r="1" fill="#fff"/></g>`).join(''),
 lisianthus:([a,b])=>`${ring(5,9,11,12,b)}${ring(5,6,9,10,a,36)}<circle r="4" fill="#C9E27A"/>`,
 ranunculus:([a,b,c])=>[20,16,12.5,9,5.5,2.5].map((r,i)=>`<circle r="${r}" fill="${i%2?b:a}" stroke="${c}" stroke-width=".8"/>`).join(''),
 calla:([a,b])=>`<path d="M-12 10C-19-10-10-29 6-31C15-31 19-24 12-20C6-10 10 1 6 11Z" fill="${a}" stroke="#E2DACA"/><path d="M-1 7C-2-6 0-14 2-17C4-12 3 0 2 7Z" fill="${b}"/>`,
 cosmos:([a,c])=>`${ring(8,13,8,13,a)}<circle r="5" fill="${c}"/>${dots([[-2,-1],[2,1],[0,-3]],1.1,'#B8860B')}`,
 chamomile:([p,c])=>[[-11,-6],[10,-9],[1,9]].map(([x,y])=>`<g transform="translate(${x} ${y}) scale(.55)">${ring(14,13,4,10,p,0,'stroke="rgba(0,0,0,.1)" stroke-width=".8"')}<circle r="7" fill="${c}"/></g>`).join(''),
 jasmine:()=>`<ellipse cx="14" cy="10" rx="2.5" ry="5" fill="#B9D59A" transform="rotate(30 14 10)"/>${[[-9,-6],[9,-8],[0,8]].map(([x,y])=>`<g transform="translate(${x} ${y})">${pring(5,10,5,'#fff',0,'stroke="#E4DDCF" stroke-width=".8"')}<circle r="2" fill="#F1E2A0"/></g>`).join('')}`,
 babybreath:()=>`${BB.filter((_,i)=>i%3==0).map(([x,y])=>`<path d="M0 26L${x} ${y}" stroke="#7FA37F" stroke-width=".8"/>`).join('')}${dots(BB,2.4,'#fff')}${dots(BB.slice(0,10),1,'#F1EAD8')}`,
 lavender:([a,b])=>[[-9,6,-.08],[0,0,0],[9,8,.1]].map(([x,top,sk])=>`<g transform="translate(${x} 0) skewX(${sk*60})"><path d="M0 28V${-28+top}" stroke="#6E8F5E" stroke-width="1.4"/>${[...Array(9)].map((_,i)=>`<ellipse cx="${i%2?2.4:-2.4}" cy="${-27+top+i*5}" rx="2.6" ry="4" fill="${i%3?a:b}"/>`).join('')}</g>`).join(''),
 eucalyptus:()=>`<path d="M0 28C-2 10 2-10-2-32M-1 6C8 0 14-10 18-20" stroke="#6D8F7D" stroke-width="1.4" fill="none"/>${[[-7,-28],[5,-22],[-8,-14],[6,-8],[-8,0],[6,8],[-7,16],[13,-16],[18,-24],[10,-6]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i>6?4.5:6}" fill="${i%2?'#9DBDAC':'#86A897'}" stroke="#6D8F7D" stroke-width=".6"/>`).join('')}`,
 fern:()=>`<path d="M0 28Q2 0 3-36" stroke="#2F6B45" stroke-width="1.4" fill="none"/>${[...Array(9)].map((_,i)=>{const y=22-i*7,l=13-i*1.1;return`<ellipse cx="${-l/2+1}" cy="${y}" rx="${l/2}" ry="2.2" fill="#3F8A55" transform="rotate(-18 1 ${y})"/><ellipse cx="${l/2+2}" cy="${y-2}" rx="${l/2}" ry="2.2" fill="#4E9A63" transform="rotate(18 2 ${y-2})"/>`}).join('')}`,
 cotton:()=>`<path d="M0 28V0M0 10L-10-6M0 6L11-10" stroke="#6B4A2E" stroke-width="1.5"/>${[[-10,-10],[11,-14],[0,-2]].map(([x,y])=>`<g transform="translate(${x} ${y})">${pring(5,10,4,'#6B4A2E')}<circle cx="-3" cy="-2" r="5.5" fill="#fff" stroke="#E6DFD5" stroke-width=".7"/><circle cx="3" cy="-3" r="5.5" fill="#fff" stroke="#E6DFD5" stroke-width=".7"/><circle cy="2" r="5.5" fill="#FDFBF7" stroke="#E6DFD5" stroke-width=".7"/></g>`).join('')}`
};


/* Data katalog diisi dari API lewat setCatalog() */
export let F=[],FM={},WR=[],RB=[],SET={cardPrice:0,delivery:[],maxStems:40,minStems:3};
const headCache={};
export function setCatalog(c){
 F=c.flowers;FM=Object.fromEntries(F.map(f=>[f.id,f]));WR=c.wraps;RB=c.ribbons;SET=c.settings;
 for(const k in headCache)delete headCache[k];
}
export const head=id=>FM[id]?(headCache[id]||(headCache[id]=SH[FM[id].s](FM[id].c))):'';
export const thumb=id=>`<svg viewBox="-36 -36 72 72" aria-hidden="true">${head(id)}</svg>`;
export const KAT={utama:'Bunga utama',kecil:'Bunga kecil',daun:'Daun & pengisi'};
export const TINT={Merah:'#FBE0E5',Pink:'#FCE6EF',Putih:'#F3EDE6',Oranye:'#FDE7D9',Kuning:'#FFF4CC',Ungu:'#EEE5F7',Biru:'#E3ECFA',Hijau:'#E3EFE6'};
export const rp=n=>'Rp'+new Intl.NumberFormat('id-ID').format(n||0);
export const wrapOf=d=>WR.find(x=>x.id===d.wrap)||WR[0];
export const ribOf=d=>RB.find(x=>x.id===d.rib)||RB[0];
export const priceOf=d=>d.items.reduce((a,i)=>a+(FM[i.f]?FM[i.f].p:0),0)+(d.items.length?wrapOf(d).p+ribOf(d).p+(d.card?SET.cardPrice:0):0);
export const sizeOf=n=>n<=7?'Mini':n<=15?'Sedang':n<=25?'Besar':'Jumbo';
export const countOf=d=>{const g={};d.items.forEach(i=>g[i.f]=(g[i.f]||0)+1);return g};

/* ====== RENDER BUKET ====== */
export const LAYER={daun:0,kecil:1,utama:2};
export function bouquetSVG(d,pre,o={}){
 const w=wrapOf(d),r=ribOf(d);
 const items=d.items.map((it,i)=>({...it,i})).sort((a,b)=>a.l-b.l);
 const anim=o.anim;
 let s=`<svg viewBox="0 0 400 480" xmlns="http://www.w3.org/2000/svg" ${o.cls?`class="${o.cls}"`:''} aria-label="Rancangan buket"><defs><pattern id="${pre}n" width="12" height="7" patternUnits="userSpaceOnUse"><rect width="8" height="1.3" y="2" fill="#8E826A" opacity=".45"/><rect width="5" height="1.3" y="5" x="3" fill="#8E826A" opacity=".3"/></pattern><pattern id="${pre}d" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="2.4" fill="#fff" opacity=".85"/></pattern></defs>`;
 const back='M62 162C100 104 156 128 200 106C244 128 300 104 338 162L252 352H148Z';
 s+=`<g class="${anim?'wrapin':''}"><path d="${back}" fill="${w.b}"/>${w.pat?`<path d="${back}" fill="url(#${pre+w.pat})"/>`:''}<path d="M62 162C100 104 156 128 200 106C244 128 300 104 338 162" fill="none" stroke="${w.a}" stroke-width="5" opacity=".7"/></g>`;
 s+='<g>'+items.map((it,k)=>{const x=it.x,y=it.y+8;return`<path ${anim?`class="grow" style="--d:${300+k*70}ms"`:''} d="M${x.toFixed(1)} ${y.toFixed(1)}Q${(x*.35+130).toFixed(1)} ${(y+(352-y)*.55).toFixed(1)} 200 354" stroke="${k%2?'#4C7A4E':'#5E8C58'}" stroke-width="3" fill="none" stroke-linecap="round"/>`}).join('')+'</g>';
 s+=items.map((it,k)=>{const pop=anim||(o.pop&&o.pop[it.id]!=null);const dl=anim?400+k*90:(o.pop&&o.pop[it.id])||0;
  return`<g data-i="${it.i}" transform="translate(${it.x.toFixed(1)} ${it.y.toFixed(1)}) rotate(${it.r}) scale(${it.s})"><g class="hd${pop?' pop':''}" style="--d:${dl}ms">${head(it.f)}</g>${o.sel===it.i?'<circle r="33" class="ring"/>':''}</g>`}).join('');
 const front='M90 252C140 286 260 286 310 252L234 460H166Z';
 s+=`<g class="${anim?'wrapin':''}" style="${anim?'animation-delay:150ms':''}"><path d="${front}" fill="${w.a}"/>${w.pat?`<path d="${front}" fill="url(#${pre+w.pat})"/>`:''}<path d="M90 252C126 272 168 280 200 280L178 460H166Z" fill="${w.b}" opacity=".55"/><path d="M90 252C140 286 260 286 310 252" fill="none" stroke="${w.b}" stroke-width="2"/></g>`;
 if(d.card)s+=`<g transform="translate(266 306) rotate(12)"><rect x="-24" y="-17" width="48" height="34" rx="3" fill="#fff" stroke="#E2C6CF"/><path d="M-15-6h30M-15 0h24M-15 6h16" stroke="#C99AA8" stroke-width="1.6"/><path d="M14 9c-3-3-6-1-4 2l4 3 4-3c2-3-1-5-4-2z" fill="#E26A93"/></g>`;
 const st=r.c==='#FFFFFF'?'#D8CDC8':'rgba(0,0,0,.25)';
 s+=`<g stroke="${st}" stroke-width="1"><path d="M196 358L172 408L183 404L189 414L201 362Z" fill="${r.c}"/><path d="M204 358L228 408L217 404L211 414L199 362Z" fill="${r.c}"/><path d="M200 354C174 330 156 340 165 358C172 372 192 362 200 354Z" fill="${r.c}"/><path d="M200 354C226 330 244 340 235 358C228 372 208 362 200 354Z" fill="${r.c}"/><rect x="192" y="346" width="16" height="16" rx="5" fill="${r.c}"/></g></svg>`;
 return s;
}

