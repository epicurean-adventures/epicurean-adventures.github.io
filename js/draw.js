// draw.js - the drawing camera (draw.html). Prints are kept in this browser (IndexedDB)
// until Yunyi posts them. Posting itself is in draw-post.js.
{
const KINDS={look:['Around me','What is in front of you?','What did you see?'],thought:['Thought','What is on your mind?','Write the thought down'],found:['Discovery','What did you just find out?','What did you discover?']};
const COLORS=['#f0432a','#ff8a2b','#ffc928','#8a5a34','#f0c9a0','#f7a6b8','#d92f6b','#8d5fd3','#2c7be5','#8fd0ea','#2f9e8f','#8fbe4c','#3f7a3a','#9a958a','#1d1b16','#ffffff'];
const INKS=['#1d1b16','#2450c8','#e0362a','#7b776c','#7a4a28','#2c7a4b'];
const INK='#1d1b16',W=1080,H=1350,$=id=>document.getElementById(id);
const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c},cx=c=>c.getContext('2d');
for(const i of['C','L','I']){$(i).width=W;$(i).height=H}
const C=cx($('C')),L=cx($('L')),I=cx($('I'));
/* ---- Strokes are stored as text: x and y take 2 characters, width takes 1 ---- */
const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const n2=v=>{v=Math.max(0,Math.min(4095,Math.round(v)+1000));return A[v>>6]+A[v&63]};
const enc=p=>p.map(q=>n2(q[0])+n2(q[1])+A[Math.max(1,Math.min(63,Math.round(q[2]*60)))]).join('');
const dec=s=>{const r=[];for(let i=0;i+4<s.length;i+=5)r.push([(A.indexOf(s[i])<<6)+A.indexOf(s[i+1])-1000,(A.indexOf(s[i+2])<<6)+A.indexOf(s[i+3])-1000,A.indexOf(s[i+4])/60]);return r};

/* ---- One filled shape per stroke: circles joined by quads, all wound one way ---- */
function shape(p,size){
  const P=new Path2D(),s=[];
  for(let i=0;i<p.length;i++){
    if(!i){s.push(p[0]);continue}
    const a=p[i-2]||p[i-1],b=p[i-1],c=p[i],d=p[i+1]||c,n=Math.max(1,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/6));
    for(let k=1;k<=n;k++){const t=k/n,u=t*t,v=u*t,f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*u+(3*b[j]-a[j]-3*c[j]+d[j])*v);
      s.push([f(0),f(1),b[2]+(c[2]-b[2])*t])}
  }
  let q=null;
  for(const e of s){const r=Math.max(.8,e[2]*size/2);P.moveTo(e[0]+r,e[1]);P.arc(e[0],e[1],r,0,7);P.closePath();
    if(q){const dx=e[0]-q[0],dy=e[1]-q[1],l=Math.hypot(dx,dy);if(l>.01){const x=-dy/l,y=dx/l;P.moveTo(q[0]-x*q[2],q[1]-y*q[2]);P.lineTo(e[0]-x*r,e[1]-y*r);P.lineTo(e[0]+x*r,e[1]+y*r);P.lineTo(q[0]+x*q[2],q[1]+y*q[2]);P.closePath()}}
    q=[e[0],e[1],r]}
  return P;
}
const paint=(c,P,color)=>{c.fillStyle=color;c.fill(P)};
const wipe=(c,P)=>{c.globalCompositeOperation='destination-out';c.fill(P);c.globalCompositeOperation='source-over'};

/* ---- Bucket: fills the area inside the lines, then tucks the colour under them ---- */
function flood(c,k,x,y,color){
  x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=W||y>=H)return'out';
  const kd=k.getImageData(0,0,W,H).data,im=c.getImageData(0,0,W,H),d=im.data,s=y*W+x;
  if(kd[s*4+3]>90)return'line';
  const o=[0,1,2,3].map(j=>d[s*4+j]),m=new Uint8Array(W*H);
  const ok=i=>!m[i]&&kd[i*4+3]<=90&&(o[3]<20?d[i*4+3]<128:d[i*4+3]>=128&&Math.abs(d[i*4]-o[0])+Math.abs(d[i*4+1]-o[1])+Math.abs(d[i*4+2]-o[2])<48);
  const st=[s];let x0=x,x1=x,y0=y,y1=y;
  while(st.length){let i=st.pop();if(!ok(i))continue;
    const row=(i/W|0)*W,yy=row/W;let l=i,r=i;while(l>row&&ok(l-1))l--;while(r<row+W-1&&ok(r+1))r++;
    if(o[3]<20&&(l===row||r===row+W-1||yy===0||yy===H-1))return'leak';
    x0=Math.min(x0,l-row);x1=Math.max(x1,r-row);y0=Math.min(y0,yy);y1=Math.max(y1,yy);
    for(let j=l;j<=r;j++)m[j]=1;
    for(const e of[-W,W]){if(row+e<0||row+e>=W*H)continue;let on=false;for(let j=l+e;j<=r+e;j++){const g=ok(j);if(g&&!on)st.push(j);on=g}}
  }
  x0=Math.max(1,x0-5);y0=Math.max(1,y0-5);x1=Math.min(W-2,x1+5);y1=Math.min(H-2,y1+5);
  for(let n=1;n<5;n++)for(let yy=y0;yy<=y1;yy++)for(let i=yy*W+x0,e=yy*W+x1;i<=e;i++)if(!m[i]&&(m[i-1]===n||m[i+1]===n||m[i-W]===n||m[i+W]===n))m[i]=n+1;
  const v=parseInt(color.slice(1),16),R=v>>16,G=v>>8&255,B=v&255;
  for(let yy=y0-1;yy<=y1+1;yy++)for(let i=yy*W+x0-1,e=yy*W+x1+1;i<=e;i++)if(m[i]){const j=i*4,a=m[i]===1?0:d[j+3]/255;d[j]=d[j]*a+R*(1-a);d[j+1]=d[j+1]*a+G*(1-a);d[j+2]=d[j+2]*a+B*(1-a);d[j+3]=255}
  c.putImageData(im,0,0);
}
/* An op: {t:tool, s:size, c:colour, m:eraser mode, p:points} */
function apply(o,c,k){
  if(o.t==='clear'){c.clearRect(0,0,W,H);k.clearRect(0,0,W,H);return}
  if(o.t==='fill')return flood(c,k,o.x,o.y,o.c);
  const P=o.P||shape(dec(o.p),o.s);
  if(o.t==='ink')paint(k,P,o.c||INK);else if(o.t==='col')paint(c,P,o.c);
  else{if(o.m!=='line')wipe(c,P);if(o.m!=='col')wipe(k,P)}
}

const join=(a,b,w,white=true)=>{const o=document.createElement('canvas');o.width=w;o.height=w*H/W;const x=cx(o);x.imageSmoothingQuality='high';if(white){x.fillStyle='#fff';x.fillRect(0,0,o.width,o.height)}x.drawImage(a,0,0,o.width,o.height);x.drawImage(b,0,0,o.width,o.height);return o};
const flat=(ops,w=W,white=true)=>{const a=mk(),b=mk();for(const o of ops)apply(o,cx(a),cx(b));return join(a,b,w,white)};

/* ---- State. Unsent entries and the unfinished drawing also stay on this device ---- */
const store={get(k){try{return JSON.parse(localStorage.getItem('draw:'+k))}catch{return null}},set(k,v){try{localStorage.setItem('draw:'+k,JSON.stringify(v));return true}catch{return false}},del(k){try{localStorage.removeItem('draw:'+k)}catch{}}};
const T=Object.assign({tool:'ink',pen:'even',ink:INK,color:COLORS[0],era:'all',steady:true,s_ink:15,s_col:60,s_era:54},store.get('tools'));
if(!T.even){T.even=1;T.pen='even';store.set('tools',T)}   // the even line became the standard pen
let B=Object.assign({id:null,kind:'look',ops:[]},store.get('draft')),stash=null,redo=[],marks=[],view={s:1,x:0,y:0},live=null,g=null;
const E=new Map(),inks=new Map(),PUT=window.DiaryPost;   // entries by id, and their strokes once loaded
const keep=()=>store.set('tools',T),inked=o=>o.length>0&&o.at(-1).t!=='clear';
let tt;const toast=m=>{try{$('toast').hidePopover();$('toast').showPopover()}catch{}$('toast').textContent=m;$('toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>{$('toast').classList.remove('on');try{$('toast').hidePopover()}catch{}},3400)};
const list=()=>[...E.values()].filter(e=>!e.gone).sort((a,b)=>b.at-a.at);
const dkey=t=>{const d=new Date(t);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const fmt=(t,o)=>new Date(t).toLocaleDateString('en-US',o),clock=t=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});

/* ---- Paper ---- */
function mark(n){if(n%12||marks.some(m=>m.n===n))return;const m=marks.length>2?marks.shift():{c:mk(),k:mk()};m.n=n;for(const[a,b]of[[m.c,$('C')],[m.k,$('I')]]){cx(a).clearRect(0,0,W,H);cx(a).drawImage(b,0,0)}marks.push(m)}
function replay(){marks=marks.filter(m=>m.n<=B.ops.length);const m=marks.at(-1);C.clearRect(0,0,W,H);I.clearRect(0,0,W,H);if(m){C.drawImage(m.c,0,0);I.drawImage(m.k,0,0)}for(let i=m?m.n:0;i<B.ops.length;i++){apply(B.ops[i],C,I);mark(i+1)}look()}
function commit(o){const e=apply(o,C,I);if(e){toast({leak:'The colour would spill out through a gap. Close the line first.',line:'Tap inside the outline to fill it.',out:'Tap on the paper to fill.'}[e]);return}delete o.P;B.ops=[...B.ops,o];redo=[];mark(B.ops.length);changed()}
function changed(){look();clearTimeout(changed.t);changed.t=setTimeout(draft,500)}
function draft(){if(!store.set('draft',B)&&!draft.told){draft.told=1;toast('This phone is out of space for the unfinished drawing. Press the red button to keep it.')}}
function board(b){B=b;marks=[];redo=[];untrace();view={s:1,x:0,y:0};place();replay();modes();draft()}
function look(){const e=!inked(B.ops)&&!live;$('hint').hidden=!e;$('hint').firstElementChild.textContent=$('trace').hidden?KINDS[B.kind][1]:'';$('undo').disabled=!B.ops.length;$('redo').disabled=!redo.length;
  const d=B.id&&E.get(B.id);$('today').textContent=d?'Changing '+fmt(d.at,{month:'short',day:'numeric'}):fmt(Date.now(),{weekday:'long',month:'long',day:'numeric'})}
const at=e=>{const r=$('paper').getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]};
function add(x,y,e,last){const p=live.p,q=p.at(-1),brush=live.t==='ink'&&T.pen==='brush';
  if(!q){p.push([x,y,brush?.5:1]);return}
  if(T.steady&&!last){x=q[0]+(x-q[0])*.45;y=q[1]+(y-q[1])*.45}
  const l=Math.hypot(x-q[0],y-q[1]);if(l<3)return;live.len+=l;let w=1;
  if(brush){const v=l/Math.max(4,e.timeStamp-live.ts)/(W/($('paper').offsetWidth||360));w=e.pointerType==='pen'&&e.pressure?.25+e.pressure*.9:Math.max(.42,1.08-v*.5);w=Math.min(w,.4+live.len/60);w=q[2]+(w-q[2])*.3}
  live.ts=e.timeStamp;p.push([x,y,Math.min(1.05,w)])}
function drawLive(){if(!live)return;live.raf=0;
  if(live.t==='era'){const P=shape(live.p.slice(Math.max(0,live.shown-2)),live.s);live.shown=live.p.length;if(live.m!=='line')wipe(C,P);if(live.m!=='col')wipe(I,P)}
  else{L.clearRect(0,0,W,H);paint(L,shape(live.p,live.s),live.c)}}
function cancel(){if(!live)return;const e=live.t==='era';cancelAnimationFrame(live.raf);live=null;L.clearRect(0,0,W,H);if(e)replay();look()}
const fingers=new Map();
$('board').addEventListener('pointerdown',e=>{
  if(e.target.closest('button')||e.button>0)return;e.preventDefault();tray(false);
  try{$('board').setPointerCapture(e.pointerId)}catch{}
  fingers.set(e.pointerId,[e.clientX,e.clientY]);
  if(fingers.size===2){cancel();const[a,b]=[...fingers.values()];g={d:Math.hypot(a[0]-b[0],a[1]-b[1]),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,v:{...view},t:e.timeStamp,m:0};return}
  if(fingers.size>2||g)return;const[x,y]=at(e);
  if(T.tool==='fill'){live={t:'tap',x,y,p:[]};return}
  live={t:T.tool,s:T['s_'+T.tool],c:T.tool==='ink'?T.ink:T.color,m:T.era,p:[],len:0,shown:0,ts:e.timeStamp,id:e.pointerId};
  $('L').style.zIndex=T.tool==='ink'?2:0;$('I').style.zIndex=1;$('hint').hidden=true;add(x,y,e);drawLive()});
$('board').addEventListener('pointermove',e=>{
  if(!fingers.has(e.pointerId))return;fingers.set(e.pointerId,[e.clientX,e.clientY]);
  if(g){if(fingers.size<2)return;const[a,b]=[...fingers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;g.m=Math.max(g.m,Math.abs(d-g.d),Math.hypot(x-g.x,y-g.y));if(g.m<8)return;
    const o=home(),s=Math.max(1,Math.min(6,g.v.s*d/g.d));view={s,x:x-o.x-(g.x-o.x-g.v.x)/g.v.s*s,y:y-o.y-(g.y-o.y-g.v.y)/g.v.s*s};place();return}
  if(!live||live.t==='tap'||live.id!==e.pointerId)return;
  const v=e.getCoalescedEvents?.();for(const q of v?.length?v:[e]){const[x,y]=at(q);add(x,y,q)}live.raf||=requestAnimationFrame(drawLive)});
function up(e){
  if(!fingers.delete(e.pointerId))return;
  if(g){if(!fingers.size){if(g.m<8&&e.timeStamp-g.t<320&&e.type==='pointerup')undo();g=null}return}
  if(!live)return;if(e.type==='pointercancel')return cancel();
  if(live.t==='tap'){const o={t:'fill',x:Math.round(live.x),y:Math.round(live.y),c:T.color};live=null;commit(o);return}
  const[x,y]=at(e);add(x,y,e,true);cancelAnimationFrame(live.raf);
  if(live.t==='ink'&&T.pen==='brush'){if(live.p.length>1&&live.len>25){let l=0;for(let i=live.p.length-1;i>0;i--){const p=live.p[i],q=live.p[i-1];p[2]=Math.min(p[2],.36+l/70);l+=Math.hypot(p[0]-q[0],p[1]-q[1]);if(l>50)break}}else for(const p of live.p)p[2]=1}
  const o={t:live.t,s:live.s,p:enc(live.p)};if(o.t==='era')o.m=live.m;else o.c=live.c;live=null;L.clearRect(0,0,W,H);commit(o)}
$('board').addEventListener('pointerup',up);$('board').addEventListener('pointercancel',up);
document.addEventListener('touchmove',e=>{if(e.target.closest?.('#board'))e.preventDefault()},{passive:false});document.addEventListener('gesturestart',e=>e.preventDefault());
const home=()=>{const r=$('board').getBoundingClientRect(),p=$('paper');return{x:r.left+(r.width-p.offsetWidth)/2,y:r.top+(r.height-p.offsetHeight)/2}};
function place(){const p=$('paper'),w=p.offsetWidth,h=p.offsetHeight;if(view.s<1.02)view={s:1,x:0,y:0};else{const k=view.s-1;view.x=Math.min(w*.3,Math.max(-w*k-w*.3,view.x));view.y=Math.min(h*.3,Math.max(-h*k-h*.3,view.y))}p.style.transform=view.s===1?'':`translate(${view.x}px,${view.y}px) scale(${view.s})`;$('fit').hidden=view.s===1}
$('fit').onclick=()=>{view={s:1,x:0,y:0};place()};
const roBoard=new ResizeObserver(()=>{const b=$('board');if(!b.clientWidth)return;const w=Math.floor(Math.min(b.clientWidth,b.clientHeight*W/H));$('paper').style.width=w+'px';$('paper').style.height=Math.floor(w*H/W)+'px';place();dot()});roBoard.observe($('board'));

/* ---- Tools ---- */
const btn=(t,p,f)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-pressed',p);b.onclick=f;return b};
function tray(o){$('tray').hidden=!o;$('mix').setAttribute('aria-expanded',o)}
function tools(){
  document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===T.tool));
  const o=$('cols'),x=o.scrollLeft;o.textContent='';const k=T.tool==='ink'?'ink':'color';
  const pills=(a,key)=>a.forEach(([v,n])=>{const b=btn(n,T[key]===v,()=>{T[key]=v;keep();tools()});b.className='pill';o.append(b)});
  if(T.tool==='era')pills([['all','Everything'],['col','Colour only'],['line','Lines only']],'era');
  else{const P=k==='ink'?INKS:COLORS;
    for(const c of P){const b=btn('',c===T[k],()=>{T[k]=c;keep();tools()});b.className='sw';b.setAttribute('aria-label','Colour '+c);const i=document.createElement('b');i.style.background=c;b.append(i);o.append(b)}
    const l=document.createElement('label'),own=!P.includes(T[k]);l.className='sw';l.setAttribute('aria-pressed',own);l.innerHTML='<b></b><input id="pick" type="color" aria-label="Choose any colour">';l.firstChild.style.background=own?T[k]:'conic-gradient(#f0432a,#ffc928,#8fbe4c,#2c7be5,#d92f6b,#f0432a)';l.lastChild.value=T[k];l.lastChild.onchange=e=>{T[k]=e.target.value;keep();tools()};o.append(l);
    if(k==='ink')pills([['even','Even line'],['brush','Brush']],'pen')}
  o.scrollLeft=x;$('size').hidden=T.tool==='fill';$('range').value=T['s_'+T.tool]||20;dot()}
function dot(){const c=T.tool==='ink'?T.ink:T.tool==='era'?'#fff':T.color,n=Math.max(3,Math.min(36,(T['s_'+T.tool]||0)*$('paper').offsetWidth/W));$('dot').firstChild.style.cssText=`width:${n}px;height:${n}px;background:${c}`;$('mix').firstChild.style.background=c}
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{const same=T.tool===b.dataset.tool;T.tool=b.dataset.tool;keep();tools();if(same)tray($('tray').hidden)});
$('mix').onclick=()=>tray($('tray').hidden);$('range').oninput=e=>{T['s_'+T.tool]=+e.target.value;dot();keep()};
function modes(){$('modes').textContent='';for(const k in KINDS){const b=btn(KINDS[k][0],k===B.kind,()=>{B.kind=k;modes();changed()});$('modes').append(b)}}
function undo(){if(!B.ops.length)return;redo.push(B.ops.at(-1));B.ops=B.ops.slice(0,-1);replay();changed()}
$('undo').onclick=undo;$('redo').onclick=()=>{const r=redo.slice(0,-1),o=redo.at(-1);if(!o)return;commit(o);redo=r;look()};
$('more').onclick=()=>{$('steady').textContent='Steady my lines: '+(T.steady?'on':'off');$('untrace').hidden=$('trace').hidden;$('clear').disabled=!inked(B.ops);$('link').textContent=PUT.connected?'Disconnect from the website':'Connect to the website';$('menu').showModal()};
$('mclose').onclick=()=>$('menu').close();$('steady').onclick=e=>{T.steady=!T.steady;keep();e.target.textContent='Steady my lines: '+(T.steady?'on':'off')};
$('clear').onclick=()=>{commit({t:'clear'});$('menu').close();toast('The paper is clear. Undo brings the drawing back.')};
$('photo').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;untrace();$('trace').src=URL.createObjectURL(f);$('trace').hidden=false;$('menu').close();look();toast('The photo is only a guide. It is not kept in the diary.')};
function untrace(){const t=$('trace');if(t.src)URL.revokeObjectURL(t.src);t.removeAttribute('src');t.hidden=true}
$('untrace').onclick=()=>{untrace();$('menu').close();look()};

/* ---- The shutter turns the paper into a dated print ---- */
$('shutter').onclick=()=>{
  const full=inked(B.ops);if(!full&&(B.id||B.kind!=='thought')){toast('Draw something first. In Thought you can also keep just words.');return}
  tray(false);const id=B.id||Date.now().toString(36)+Math.random().toString(36).slice(2,6),old=E.get(id)||{at:Date.now(),text:'',place:''};
  const e={...old,id,kind:B.kind,edited:true,thumb:full?join($('C'),$('I'),360).toDataURL('image/png'):'',ink:full};
  const text=JSON.stringify(B.ops);if(text.length>250000){toast('This drawing has too many strokes to keep. Try undoing some colouring.');return}
  inks.set(id,B.ops);E.set(id,e);if(full)send(id,true);
  $('flash').classList.remove('go');void $('flash').offsetWidth;$('flash').classList.add('go');
  const n=stash||{id:null,kind:B.kind,ops:[]};stash=null;board(n);last();show(id,true)};

/* ---- One print, open ---- */
let open=null;
function show(id,fresh){const e=E.get(id);if(!e)return;open=id;
  $('pic').hidden=!e.ink;$('pic').src=e.thumb||'';$('note').value=e.text||'';$('note').rows=e.ink?2:6;$('place').value=e.place||'';acts();$('again').hidden=!e.ink;$('del').textContent='Delete';$('del').dataset.s='';
  $('when').textContent=fmt(e.at,{weekday:'long',month:'long',day:'numeric',year:'numeric'})+' at '+clock(e.at);kinds();
  if(!$('dev').open)$('dev').showModal();$('dev').scrollTop=0;if(!e.ink)$('note').focus();else $('ok').focus();
  if(e.ink)strokes(id).then(o=>{if(open===id&&o)$('pic').src=flat(o,800).toDataURL()}).catch(()=>{})}
function kinds(){const e=E.get(open);$('card').style.setProperty('--k',`var(--${e.kind})`);$('note').placeholder=KINDS[e.kind][2];$('kinds').textContent='';for(const k in KINDS)$('kinds').append(btn(KINDS[k][0],k===e.kind,()=>{edit({kind:k});kinds()}))}
function edit(o){const id=open;if(!E.has(id))return;E.set(id,{...E.get(id),...o,edited:true});acts();clearTimeout(edit.t);edit.t=setTimeout(()=>send(id),700);edit.id=id}
const flush=()=>{if(edit.id){clearTimeout(edit.t);const e=E.get(edit.id);if(e&&(e.ink||e.text.trim()))send(edit.id);edit.id=null}};
$('note').oninput=e=>edit({text:e.target.value});$('place').oninput=e=>edit({place:e.target.value});
$('dev').onclose=()=>{const e=E.get(open);clearTimeout(edit.t);if(e&&!e.ink&&!e.text.trim()&&!e.gone&&!e.posted){drop(open);edit.id=null}flush();open=null;last();if(!$('book').hidden)pages()};
$('ok').onclick=()=>$('dev').close();
async function strokes(id){if(inks.has(id))return inks.get(id);const o=await ask(box('ink').get(id));if(o)inks.set(id,o);return o}
$('again').onclick=async()=>{const id=open,e=E.get(id);let o;try{o=await strokes(id)}catch{}if(!o){toast('The strokes could not be read from this browser.');return}
  if(!B.id&&inked(B.ops))stash=B;if(stash)store.set('stash',stash);$('dev').close();location.hash='';route();board({id,kind:e.kind,ops:o})};
$('del').onclick=async()=>{const id=open,e=E.get(id);if(!$('del').dataset.s){$('del').dataset.s=1;$('del').textContent=e.posted?'Tap again to delete it here and online':'Tap again to delete';return}
  if(e.posted){if(!PUT.connected)return setup('');if(!await run(id,()=>PUT.remove(id),'Deleted here and on the website.'))return}edit.id=null;clearTimeout(edit.t);drop(id);$('dev').close()};
$('save').onclick=async()=>{const e=E.get(open),b=await picture(e),n='drawing-'+dkey(e.at)+'.png',f=new File([b],n,{type:'image/png'});if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch{}return}const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)};
function drop(id){E.set(id,{...E.get(id),gone:true});if(B.id===id)board(stash||{id:null,kind:'look',ops:[]});send(id)}
async function picture(e){const o=await strokes(e.id).catch(()=>null);try{await document.fonts.load('700 60px Caveat')}catch{}
  const c=document.createElement('canvas'),x=cx(c),lines=[];x.font='700 60px Caveat,cursive';let l='';for(const w of (e.text||'').split(/(\s+|(?<=[\u3400-\u9fff]))/)){if(w.includes('\n')||x.measureText(l+w).width>W-20){lines.push(l.trim());l=w.trim()}else l+=w}if(l.trim())lines.push(l.trim());
  const h=e.ink?H:0;c.width=W+120;c.height=h+190+lines.length*66;x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);if(o&&e.ink)x.drawImage(flat(o),60,60);x.fillStyle='#1d1b16';x.font='700 60px Caveat,cursive';lines.forEach((t,i)=>x.fillText(t,64,h+126+i*66));x.font='500 30px Figtree,sans-serif';x.fillStyle='#5d5748';x.fillText([fmt(e.at,{month:'long',day:'numeric',year:'numeric'}),e.place].filter(Boolean).join(', '),64,c.height-44);return new Promise(r=>c.toBlob(r,'image/png'))}

/* ---- Keeping: every print is kept in this browser until it is posted ---- */
let idb=null,ready=false,posting=0;
const ask=q=>new Promise((y,n)=>{q.onsuccess=()=>y(q.result);q.onerror=()=>n(q.error)});
const box=(n,m='readonly')=>idb.transaction(n,m).objectStore(n);
const plain=({id,at,kind,text,place,thumb,ink,posted,edited})=>({id,at,kind,text,place,thumb,ink,posted:!!posted,edited:!!edited});
async function send(id,ink){const e=E.get(id);state();try{if(!idb)throw 0;if(e.gone){await ask(box('entries','readwrite').delete(id));await ask(box('ink','readwrite').delete(id));E.delete(id);inks.delete(id)}
    else{if(ink)await ask(box('ink','readwrite').put(inks.get(id),id));await ask(box('entries','readwrite').put(plain(e)))}}
  catch{toast('This browser could not keep the drawing. Save the picture or post it before you leave.')}state();last()}
function state(){const n=list().filter(e=>!e.posted).length;$('state').textContent=posting?'Posting…':n?n+' not posted':'';$('count').textContent=list().length}
(async()=>{try{const q=indexedDB.open('drawing-diary',1);q.onupgradeneeded=()=>{q.result.createObjectStore('entries',{keyPath:'id'});q.result.createObjectStore('ink')};idb=await ask(q);for(const e of await ask(box('entries').getAll()))if(!E.has(e.id))E.set(e.id,e);navigator.storage?.persist?.().catch(()=>{})}
  catch{toast('This browser cannot keep drawings. Try a normal window that is not private.')}ready=true;last();if(!$('book').hidden)pages()})();

/* ---- Posting: one tap makes one commit on the website's main branch ---- */
function acts(){const e=E.get(open);if(!e)return;const on=e.posted&&!e.edited;$('post').hidden=on;$('post').disabled=posting>0;$('post').textContent=posting?'Posting…':e.posted?'Post the changes':'Post to the website';$('down').hidden=!e.posted;$('down').disabled=posting>0;$('ok').textContent=e.posted?'Close':'Keep it to myself';
  $('tell').textContent=on?'This is on the website.':'Posting shows the drawing, note, place and date to everyone.'}
const b64=c=>c.toDataURL('image/png').split(',')[1];
async function run(id,job,done){if(posting)return false;posting++;acts();state();let ok=false;try{await job();ok=true;toast(done)}catch(x){if(x.setup)setup(x.message);else toast(x.message||'That did not work. Check your connection and try again.')}posting--;await send(id);acts();if(!$('book').hidden&&!open)pages();return ok}
$('post').onclick=async()=>{const id=open;if(!PUT.connected)return setup('');flush();const e=E.get(id);if(!e.ink&&!e.text.trim()){toast('Write something first.');return}
  const was=[e.text,e.place,e.kind,e.thumb].join('|');
  await run(id,async()=>{const o=e.ink?await strokes(id):null;if(e.ink&&!o)throw Error('The drawing could not be read from this browser.');
    const big=o&&flat(o),d=new Date(e.at),p=n=>String(n).padStart(2,'0');let small=null;if(big){small=document.createElement('canvas');small.width=480;small.height=600;const x=cx(small);x.imageSmoothingQuality='high';x.drawImage(big,0,0,480,600)}
    await PUT.post({id,date:[d.getFullYear(),p(d.getMonth()+1),p(d.getDate())].join('-'),kind:e.kind,text:e.text.trim()||null,place:e.place.trim()||null},big&&b64(big),small&&b64(small));
    const n=E.get(id);E.set(id,{...n,posted:true,edited:[n.text,n.place,n.kind,n.thumb].join('|')!==was})},'Posted! It shows on the website in a minute or two.')};
$('down').onclick=()=>{const id=open;if(!PUT.connected)return setup('');run(id,async()=>{await PUT.remove(id);E.set(id,{...E.get(id),posted:false,edited:false})},'It is coming off the website. You still have it here.')};
function setup(m){$('make').href=PUT.keyPage;$('keymsg').textContent=m;$('key').value='';$('setup').showModal()}
$('keyno').onclick=()=>$('setup').close();
$('keyf').onsubmit=async e=>{e.preventDefault();const k=$('key').value.trim();if(!k)return;$('keygo').disabled=true;$('keymsg').textContent='Checking…';try{await PUT.connect(k);$('setup').close();toast('Connected. You can post now.')}catch(x){$('keymsg').textContent=x.message}$('keygo').disabled=false;$('key').value=''};
$('link').onclick=()=>{$('menu').close();if(PUT.connected){PUT.disconnect();toast('The key is removed from this browser. You can also delete it on GitHub.')}else setup('')};

/* ---- The diary ---- */
let kind='all',day=null,cal=false,shown=40,month=new Date();
function last(){const e=list().find(e=>e.thumb),b=$('last');b.textContent='';if(e){const i=new Image;i.src=e.thumb;i.alt='';b.append(i)}else{const s=document.createElement('span');s.textContent='Diary';b.append(s)}state()}
function print(e){const b=document.createElement('button');b.type='button';b.className='print'+(e.ink?'':' words')+(e.posted?' up':'');b.style.setProperty('--k',`var(--${e.kind})`);if(e.thumb){const i=new Image;i.src=e.thumb;i.alt=e.text||KINDS[e.kind][0];b.append(i)}
  if(e.text){const p=document.createElement('p');p.textContent=e.text;b.append(p)}const s=document.createElement('small');s.textContent=[clock(e.at),e.place].filter(Boolean).join(', ');b.append(s);b.onclick=()=>show(e.id);return b}
function pages(){
  const box=$('pages'),q=$('find').value.trim().toLowerCase(),y=box.scrollTop;box.textContent='';$('view').textContent=cal?'Days':'Calendar';
  $('filters').textContent='';if(day)$('filters').append(btn('Only '+fmt(day,{month:'short',day:'numeric'})+'  ×',true,()=>{day=null;pages()}));
  for(const[k,n]of[['all','Everything'],...Object.entries(KINDS).map(([k,v])=>[k,v[0]])])$('filters').append(btn(n,k===kind,()=>{kind=k;shown=40;pages()}));
  const all=list().filter(e=>(kind==='all'||e.kind===kind)&&(!q||(e.text+' '+e.place).toLowerCase().includes(q)));
  if(cal)return calendar(box,all);
  const L=all.filter(e=>!day||dkey(e.at)===dkey(day));
  if(!L.length){const p=document.createElement('p');p.id='none';p.textContent=E.size?'Nothing matches that yet.':ready?'Your first drawing will appear here. Look around and draw one small thing.':'Opening your diary…';box.append(p);return}
  let k='',grid;for(const e of L.slice(0,shown)){if(dkey(e.at)!==k){k=dkey(e.at);const h=document.createElement('h2'),t=Date.now();h.textContent=k===dkey(t)?'Today':k===dkey(new Date().setDate(new Date().getDate()-1))?'Yesterday':fmt(e.at,{weekday:'long',month:'long',day:'numeric',...(new Date(e.at).getFullYear()!==new Date().getFullYear()&&{year:'numeric'})});grid=document.createElement('div');grid.className='day';box.append(h,grid)}grid.append(print(e))}
  if(L.length>shown){const b=btn('Show older drawings',false,()=>{shown+=40;pages()});b.className='key';b.style.margin='24px auto 0';b.style.display='block';box.append(b)}box.scrollTop=y}
function calendar(box,all){const Y=month.getFullYear(),M=month.getMonth(),by={};for(const e of all)(by[dkey(e.at)]||=[]).push(e);
  const head=document.createElement('div');head.id='month';const go=n=>()=>{month=new Date(Y,M+n,1);pages()},a=btn('‹',false,go(-1)),z=btn('›',false,go(1)),h=document.createElement('h2');a.className=z.className='key';a.setAttribute('aria-label','Previous month');z.setAttribute('aria-label','Next month');h.textContent=fmt(month,{month:'long',year:'numeric'});head.append(a,h,z);
  const c=document.createElement('div');c.id='cal';for(const d of['S','M','T','W','T','F','S']){const b=document.createElement('b');b.textContent=d;c.append(b)}
  for(let i=0;i<new Date(Y,M,1).getDay();i++){const s=document.createElement('span');s.style.visibility='hidden';c.append(s)}
  for(let d=1;d<=new Date(Y,M+1,0).getDate();d++){const D=new Date(Y,M,d),es=by[dkey(D)],b=document.createElement(es?'button':'span'),i=document.createElement('i');i.textContent=d;
    if(es){b.type='button';b.setAttribute('aria-label',fmt(D,{month:'long',day:'numeric'})+', '+es.length+' in the diary');const t=es.find(e=>e.thumb);if(t){const m=new Image;m.src=t.thumb;m.alt='';b.append(m)}if(es.length>1){const n=document.createElement('em');n.textContent=es.length;b.append(n)}b.onclick=()=>{day=D;cal=false;pages();$('pages').scrollTop=0}}
    if(dkey(D)===dkey(Date.now()))b.className='now';b.append(i);c.append(b)}box.append(head,c)}
function route(){const b=location.hash==='#diary';$('book').hidden=!b;$('cam').hidden=b;if(b){day=null;pages()}else look()}
addEventListener('hashchange',route);$('last').onclick=()=>{location.hash='diary';route()};$('back').onclick=()=>{location.hash='';route()};
$('view').onclick=()=>{cal=!cal;day=null;pages();$('pages').scrollTop=0};$('find').oninput=()=>{shown=40;pages()};
addEventListener('pagehide',()=>{draft();flush()});document.addEventListener('visibilitychange',()=>{if(document.hidden){draft();flush()}else look()});
stash=B.id?store.get('stash'):null;tools();modes();replay();last();route();
}
