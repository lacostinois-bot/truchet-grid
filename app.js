{
const $=id=>document.getElementById(id);
const F=Truchet.families();
const V=F.flatMap((f,fi)=>f.variants.map((v,vi)=>({fi,vi,shape:v,name:f.name+(f.variants.length>1?' '+(vi+1):'')})));
const idx=(fi,vi)=>V.findIndex(o=>o.fi==fi&&o.vi==vi);
const D=V.map(o=>Truchet.tileD(o.shape,100));          // cached unit paths at 100
const PC=V.map(o=>Truchet.pieces(o.shape,100));        // per-shape paths + edges they reach
const P=(g,n,ink,paper,multi)=>({g,n,ink,paper,multi});
const PAL=[P('Basics','Ink','#111216','#ffffff'),P('Basics','Cobalt','#1d3fd6','#ffffff'),P('Basics','Tomato','#e8452c','#fff6ee'),P('Basics','Forest','#14532d','#eef5ea'),P('Basics','Plum','#5b1e5e','#f7eef5'),P('Basics','Teal','#0f766e','#ecfdf8'),P('Basics','Night','#f1f1f4','#111216'),P('Basics','Gold','#f2c230','#1a1a40'),P('Basics','Neon','#b8ff3c','#0d0d0d'),P('Basics','Blush','#ffffff','#e7577a'),
 // Wes Anderson two-colour pairs (unnamed)
 P('wes','','#5B1A18','#F1BB7B'),
 P('wes','','#FD6467','#5B1A18'),
 P('wes','','#5B1A18','#D67236'),
 P('wes','','#7294D4','#E6A0C4'),
 P('wes','','#C6CDF7','#7294D4'),
 P('wes','','#24281A','#F3DF6C'),
 P('wes','','#CEAB07','#24281A'),
 P('wes','','#C27D38','#29211F'),
 P('wes','','#29211F','#CCC591'),
 P('wes','','#9C964A','#FAD77B'),
 P('wes','','#F4B5BD','#85D4E3'),
 P('wes','','#C93312','#FAEFD1'),
 P('wes','','#FAEFD1','#899DA4'),
 P('wes','','#74A089','#FDDDA0'),
 P('wes','','#9A8822','#F5CDB4'),
 P('wes','','#046C9A','#ECCBAE'),
 P('wes','','#F2AD00','#00A08A'),
 P('wes','','#EBCC2A','#3B9AB2'),
 P('wes','','#F21A00','#78B7C5'),
 P('wes','','#B40F20','#E2D200'),
 P('wes','','#46ACC8','#DD8D29'),
 P('wes','','#446455','#FDD262'),
 P('wes','','#C7B19C','#446455'),
 P('wes','','#0F0D0E','#CCBA72'),
 P('wes','','#79402E','#D9D0D3'),
 P('wes','','#FAD510','#273046'),
 P('wes','','#FAD510','#CB2314'),
 P('wes','','#D8B70A','#02401B'),
 P('wes','','#81A88D','#972D07'),
];
let S={c:10,r:8,cells:null,ink:'#111216',paper:'#ffffff',grid:true,mark:true,brush:0,tool:'paint',multi:null,mode:false,seed:1};
try{const L=JSON.parse(localStorage.getItem('truchet-ed')||'null');if(L)Object.assign(S,L)}catch(e){}
if(S.tool=='erase')S.tool='paint';
S.mode=false;S.multi=null;
const save=()=>{try{localStorage.setItem('truchet-ed',JSON.stringify(S))}catch(e){}};
const rnd=n=>Math.floor(Math.random()*n);
const rv=fi=>idx(fi,rnd(F[fi].variants.length));
// ---------- presets ----------
const PRE={
  'Classic arcs':(x,y)=>rv(0),
  'Random':      (x,y)=>rv(rnd(7)),
  'Rings':       (x,y)=>idx(0,(x+y)%2),
  'Waves':       (x,y)=>idx(0,x%2),
  'Pipes':       (x,y)=>Math.random()<.72?rv(0):idx(4,0),   // dot-free tiles only: every pipe connects, no dead ends
  'Pearls':      (x,y)=>idx(1,0),
  'Lattice':     (x,y)=>idx(4,0),
  'Stars & dots':(x,y)=>(x+y)%2?idx(3,0):idx(2,0),
  'Weave':       (x,y)=>idx(1,(x+y)%2),
  'Blobs':       (x,y)=>rv([3,6,5][rnd(3)]),
  'Fill brush':  ()=>S.brush,
  'Clear':       ()=>-1,
};
let hist=[],fut=[];
const snap=()=>{hist.push(JSON.stringify(S.cells));if(hist.length>100)hist.shift();fut=[]};
function applyPreset(name){snap();const f=PRE[name];S.cells=[...Array(S.r)].map((_,y)=>[...Array(S.c)].map((_,x)=>f(x,y)));draw()}
function resize(c,r){c=Math.max(1,Math.min(60,c|0||1));r=Math.max(1,Math.min(60,r|0||1));if(c==S.c&&r==S.r)return;snap();
  S.cells=[...Array(r)].map((_,y)=>[...Array(c)].map((_,x)=>S.cells[y]?.[x]??-1));S.c=c;S.r=r;draw()}

// ---------- render ----------
const U=100;
function boardInner(forExport){
  const tr=(d,ox,oy)=>d.replace(/([ML])([-\d.]+) ([-\d.]+)|(A[-\d.]+ [-\d.]+ \d \d \d )([-\d.]+) ([-\d.]+)/g,(m,c,x,y,a,ax,ay)=>c?`${c}${+(+x+ox).toFixed(3)} ${+(+y+oy).toFixed(3)}`:`${a}${+(+ax+ox).toFixed(3)} ${+(+ay+oy).toFixed(3)}`);
  let d='',e='',fills='';
  const multi=S.mode&&S.multi&&S.multi.length>1;
  if(multi){
    // union-find over tile edges: shapes that meet across an edge share a colour
    const C=S.c,par=new Int32Array(C*S.r*4).map((_,i)=>i);
    const find=i=>{while(par[i]!=i)i=par[i]=par[par[i]];return i},join=(a,b)=>{par[find(a)]=find(b)};
    const id=(x,y,k)=>((y*C+x)*4+k);
    S.cells.forEach((row,y)=>row.forEach((v,x)=>{
      if(x<C-1)join(id(x,y,1),id(x+1,y,3));if(y<S.r-1)join(id(x,y,2),id(x,y+1,0));
      if(v>=0)for(const p of PC[v])for(let k=1;k<p.touch.length;k++)join(id(x,y,p.touch[0]),id(x,y,p.touch[k]))}));
    const byCol=S.multi.map(()=>''),K=S.multi.length;
    const hash=n=>{n=Math.imul(n^S.seed*2654435761,2246822519);n^=n>>>13;n=Math.imul(n,3266489917);return((n^n>>>16)>>>0)%K};
    S.cells.forEach((row,y)=>row.forEach((v,x)=>{if(v>=0)for(const p of PC[v])byCol[hash(find(id(x,y,p.touch[0])))]+=tr(p.d,x*U,y*U)}));
    fills=byCol.map((dd,i)=>dd?`<path d="${dd}" fill="${S.multi[i]}"/>`:'').join('');
  }
  S.cells.forEach((row,y)=>row.forEach((v,x)=>{if(v>=0){if(!multi)d+=tr(D[v],x*U,y*U)}else if(S.mark&&!forExport)e+=`M${x*U+46} ${y*U+50}h8M${x*U+50} ${y*U+46}v8`}));
  const W=S.c*U,H=S.r*U;let g='';
  if(S.grid&&!forExport){let p='';for(let k=1;k<S.c;k++)p+=`M${k*U} 0V${H}`;for(let k=1;k<S.r;k++)p+=`M0 ${k*U}H${W}`;
    g=`<path d="${p}" stroke="${S.ink}" stroke-opacity=".22" fill="none" vector-effect="non-scaling-stroke"/>`}
  const em=e?`<path d="${e}" stroke="${S.ink}" stroke-opacity=".35" stroke-width="3" fill="none"/>`:'';
  return `<rect width="${W}" height="${H}" fill="${S.paper}"/>${multi?fills:`<path d="${d}" fill="${S.ink}"/>`}${g}${em}`;
}
function draw(){
  const b=$('b');b.setAttribute('viewBox',`0 0 ${S.c*U} ${S.r*U}`);
  const box=b.parentElement.clientWidth-40;const cell=Math.max(14,Math.min(90,Math.floor(Math.min(box/S.c,(innerHeight*.74)/S.r))));
  b.style.width=S.c*cell+'px';b.style.height=S.r*cell+'px';
  b.innerHTML=boardInner(false)+`<rect id="hov" width="${U}" height="${U}" fill="${S.ink}" fill-opacity=".12" style="display:none;pointer-events:none"/>`;
  $('cols').value=S.c;$('rows').value=S.r;$('grid').checked=S.grid;$('emptyMark').checked=S.mark;$('ink').value=S.ink;$('paper').value=S.paper;
  $('tiles').innerHTML=V.map((o,i)=>`<button aria-pressed="${i==S.brush}" data-v="${i}" title="${o.name}" aria-label="${o.name}"><svg viewBox="0 0 100 100"><rect width="100" height="100" fill="${S.paper}"/><path d="${D[i]}" fill="${S.ink}"/></svg></button>`).join('');
  $('tname').textContent='· '+V[S.brush].name;
  $('tools').innerHTML=[['paint','Paint'],['rotate','Rotate'],['cycle','Cycle'],['random','Random']].map(([k,l])=>`<button data-t="${k}" aria-pressed="${S.tool==k}">${l}</button>`).join('');
  const swb=(p,i)=>{const cs=p.multi||[p.ink];const st=cs.map((c,k)=>`${c} ${50+k*50/cs.length}% ${50+(k+1)*50/cs.length}%`).join(',');
    return `<button data-i="${i}" title="${p.n||p.ink+' on '+p.paper}" aria-label="${p.n||p.ink+' on '+p.paper}" aria-pressed="${p.ink==S.ink&&p.paper==S.paper}" style="background:linear-gradient(135deg,${p.paper} 50%,${st})"></button>`};
  $('sw').innerHTML=['Basics','wes'].map(g=>PAL.map((p,i)=>p.g==g?swb(p,i):'').join('')).join('<div class="grp"></div>');
  const sel=PAL.find(p=>p.ink==S.ink&&p.paper==S.paper);$('pname').textContent=sel&&sel.n?'· '+sel.n:'';
  $('undo').disabled=!hist.length;$('redo').disabled=!fut.length;save();
}
$('presets').innerHTML=Object.keys(PRE).map(k=>`<button data-p="${k}">${k}</button>`).join('');
// ---------- interaction ----------
const rotNext=v=>{const o=V[v];return idx(o.fi,(o.vi+1)%F[o.fi].variants.length)};
function cellAt(ev){const r=$('b').getBoundingClientRect();const x=Math.floor((ev.clientX-r.left)/r.width*S.c),y=Math.floor((ev.clientY-r.top)/r.height*S.r);return x>=0&&y>=0&&x<S.c&&y<S.r?[x,y]:null}
let down=false,last='',tool=null;
function act(x,y,t,back){const c=S.cells[y][x],n=V.length;
  if(t=='cycle')S.cells[y][x]=c<0?(back?n-1:0):(c+(back?n-1:1))%n;else if(t=='random')S.cells[y][x]=rnd(n);else 
  if(t=='paint')S.cells[y][x]=S.brush;else if(t=='erase')S.cells[y][x]=-1;else if(t=='rotate'&&c>=0)S.cells[y][x]=rotNext(c)}
const B=$('b');
B.addEventListener('contextmenu',e=>e.preventDefault());
B.addEventListener('pointerdown',e=>{const p=cellAt(e);if(!p)return;B.setPointerCapture(e.pointerId);down=true;tool=e.button==2?'rotate':S.tool;snap();last=p+'';act(...p,tool,e.shiftKey);draw()});
B.addEventListener('pointermove',e=>{const p=cellAt(e),h=$('hov');
  if(h){if(p){h.style.display='';h.setAttribute('x',p[0]*U);h.setAttribute('y',p[1]*U)}else h.style.display='none'}
  if(!down||!p||p+''==last||tool=='rotate'||tool=='cycle')return;last=p+'';act(...p,tool);draw()});
const up=()=>{down=false};B.addEventListener('pointerup',up);B.addEventListener('pointercancel',up);
B.addEventListener('pointerleave',()=>{const h=$('hov');if(h)h.style.display='none'});
$('presets').addEventListener('click',e=>{const b=e.target.closest('button');if(b)applyPreset(b.dataset.p)});
$('tiles').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.brush=+b.dataset.v;S.tool='paint';draw()});
$('tools').addEventListener('click',e=>{const b=e.target.closest('button');if(b){S.tool=b.dataset.t;draw()}});
$('sw').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const p=PAL[b.dataset.i];S.ink=p.ink;S.paper=p.paper;draw()});
$('ink').addEventListener('input',e=>{S.ink=e.target.value;draw()});$('paper').addEventListener('input',e=>{S.paper=e.target.value;draw()});
function invert(){[S.ink,S.paper]=[S.paper,S.ink];draw()}
$('swap').onclick=invert;
$('grid').onchange=e=>{S.grid=e.target.checked;draw()};$('emptyMark').onchange=e=>{S.mark=e.target.checked;draw()};
$('cols').addEventListener('change',e=>resize(+e.target.value,S.r));$('rows').addEventListener('change',e=>resize(S.c,+e.target.value));
function undo(){if(!hist.length)return;fut.push(JSON.stringify(S.cells));S.cells=JSON.parse(hist.pop());S.r=S.cells.length;S.c=S.cells[0].length;draw()}
function redo(){if(!fut.length)return;hist.push(JSON.stringify(S.cells));S.cells=JSON.parse(fut.pop());S.r=S.cells.length;S.c=S.cells[0].length;draw()}
$('undo').onclick=undo;$('redo').onclick=redo;
const exportSVG=()=>{const W=S.c*U,H=S.r*U;return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${boardInner(true)}</svg>`};
const fname=ext=>`truchet-${S.c}x${S.r}.${ext}`;
function dl(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);$('status').textContent=`Saved ${name}.`}
$('dlsvg').onclick=()=>dl(fname('svg'),new Blob([exportSVG()],{type:'image/svg+xml'}));
$('dlpng').onclick=()=>{const px=Math.max(20,Math.min(200,Math.floor(6000/Math.max(S.c,S.r))));const W=S.c*px,H=S.r*px;
  const img=new Image();img.onload=()=>{const cv=document.createElement('canvas');cv.width=W;cv.height=H;cv.getContext('2d').drawImage(img,0,0,W,H);
    URL.revokeObjectURL(img.src);cv.toBlob(b=>dl(fname('png'),b),'image/png')};
  img.src=URL.createObjectURL(new Blob([exportSVG()],{type:'image/svg+xml'}))};
$('copy').onclick=async()=>{const txt=exportSVG();
  try{await navigator.clipboard.writeText(txt);$('status').textContent=`Copied a ${S.c} × ${S.r} SVG. Paste it into a .svg file or your design tool.`;$('out').style.display='none'}
  catch(err){const o=$('out');o.value=txt;o.style.display='block';o.select();$('status').textContent='Clipboard blocked here, so the code is below. Select all and copy.'}};
addEventListener('keydown',e=>{if(e.target.matches('input,textarea'))return;const k=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&k=='z'){e.preventDefault();e.shiftKey?redo():undo();return}
  if((e.ctrlKey||e.metaKey)&&k=='y'){e.preventDefault();redo();return}
  if(k=='r'){S.brush=rotNext(S.brush);S.tool='paint';draw()}
  else if(k>='1'&&k<='7'){S.brush=idx(+k-1,0);S.tool='paint';draw()}
  else if('ptcd'.includes(k)&&k){S.tool={p:'paint',t:'rotate',c:'cycle',d:'random'}[k];draw()}
  else if(k=='i')invert();});
let rz;new ResizeObserver(()=>{clearTimeout(rz);rz=setTimeout(draw,60)}).observe($('b').parentElement);
if(!S.cells||S.cells.length!=S.r||!S.cells[0]||S.cells[0].length!=S.c){applyPreset('Classic arcs');hist=[]}
draw();
}
