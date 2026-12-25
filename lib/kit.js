/* The playable drums: a kit seen from above or sixteen pads, and a recorder with one track.
   Sounds: Big Rusty Drums by Karoryfer Samples and Virtuosity Drums by Versilian Studios, both CC0. */
/* ---------- the drawing ----------
   It runs in a worker, away from the page: on a phone, drawing takes so long that the next taps would wait for it, and sound late.
   Self-contained for this reason. alone: true in the worker, false when the browser can't do it and the page has to draw. */
function kitPainter(cv,alone){
const PAPER='#fdfdfc',INK='#121212',PI=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sheet=()=>alone?new OffscreenCanvas(1,1):document.createElement('canvas');
const g=cv.getContext('2d'),hits={},dirty=new Set(); // hits: the last one on each piece, with its time and point relative to the centre
let all=[],W=0,H=0,D=1,scale=1,ox=0,oy=0,tall=false,cell=3,pads=false,hatOpen=false,floorArt=null,art={};
const isOpen=p=>p.what?!!p.open:hatOpen;
const M4=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],bayer=(x,y)=>{const a=M4[(y&3)*4+(x&3)];return(a+(((x>>2&1)*2+(y>>2&1)*3)%4)/4+.5)/16.5};
const place=p=>p.what?p.at2:tall?p.t:p.w,light=(a)=>Math.cos(a+PI*.75); // light from the top left
const smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
/* Darkness of a piece at a point, from 0 (paper) to 1 (ink); -1 outside. x, y in piece radii; px: size of one dot; m: its movement */
const SHADE={
  drum(p,x,y,px,m){
    const q=Math.hypot(x,y),a=Math.atan2(y,x);
    if(q>1){const n=p.k==='floor'||p.k==='snare'?10:8,k=Math.abs(((a/(2*PI)*n+n+.5)%1)-.5)/n*2*PI*q;return q<1.075&&k<.055?1:-1}
    if(q>1-px*1.1)return 1;
    if(q>.9)return clamp(.42-.5*light(a),.04,.95);
    if(q>.9-px*1.2)return 1;
    let d=p.head+(p.head>.2?-.2*(x+y)*-.7+.04:.16*smooth(.5,.9,q)*(1+light(a))+(q<.4?.12*(1-smooth(.1,.4,q)):0));
    if(p.head>.2){d=p.head+.17*(x+y);if(Math.abs(q-.74)<px*.55)d+=.35;if(Math.abs(x-y*.25+.42)<.07&&q<.7)d-=.3}
    if(m){const r=Math.hypot(x-m.x*.8,y-m.y*.8),f=m.t/.42;d+=(p.head>.2?.5:.62)*m.p*(1-f)*Math.sin((r-f*2.6)*13)*smooth(0,.25,f*2.6+.3-r)}
    return clamp(d,0,1);
  },
  // the snare with a stick across its rim
  rim(p,x,y,px,m){
    const lift=m?.09*m.p*Math.exp(-m.t/.07):0,l=(x*.9+(y+lift)*-.44),n=Math.abs(x*.44+(y+lift)*.9-.12);
    if(n<.085&&l>-.78&&l<1.05)return n>.085-px*1.1||l<-.78+px||l>1.05-px?1:.06;
    return SHADE.drum(p,x,y,px,m);
  },
  pedal:(p,x,y,px,m)=>SHADE.barrel(p,x*.24,1.5+y*.52,px*.4,m),
  cymbal(p,x,y,px,m){
    let tilt=0,ph=0;if(m){ph=Math.atan2(m.y,m.x);tilt=.62*m.p*Math.exp(-m.t/.42)*Math.cos(m.t*(p.k==='hat'?34:17));if(p.k==='hat'&&!isOpen(p))tilt*=.25;const u=x*Math.cos(ph)+y*Math.sin(ph),k=1/Math.cos(tilt)-1;x+=u*k*Math.cos(ph);y+=u*k*Math.sin(ph)}
    const q=Math.hypot(x,y),a=Math.atan2(y,x);if(q>1)return -1;
    if(q>1-px*1.05)return 1;
    if(q<px*1.6)return 1;
    if(q<p.bell-px)return clamp(.45-.55*light(a)*(.35+q/p.bell),.02,.9);
    if(q<p.bell)return .95;
    let s=p.at+tilt*2.2*Math.sin(a-ph+.6),flip=p.china&&q>.76;
    if(p.china&&Math.abs(q-.76)<px*.6)return .95;
    const beam=Math.pow(Math.abs(Math.cos(a-s-(flip?PI/2:0))),7),side=Math.pow(Math.abs(Math.cos(a-s-1.15)),16);
    let d=p.base+.1-.62*beam-.28*side+.09*Math.sin(q*(p.k==='ride'?60:42));
    if(p.rivets){const n=p.rivets,k=((a/(2*PI)*n+n)%1-.5)/n*2*PI*.87,r=Math.hypot(k,q-.87);if(r<.034)return 1;if(r<.075)return 0}
    return clamp(d,.03,.92);
  },
  barrel(p,x,y,px,m){
    // the drum lies on its side: a shell with a hoop at each end; y from -.95 (front) to 1 (drummer's side), then the pedal
    const sh=m?.035*m.p*Math.exp(-m.t/.1)*Math.cos(m.t*70):0;const X=x*(1+sh),e=Math.abs(X);
    if(y>1.02){const press=m?m.p*Math.exp(-m.t/.09):0,py=y-1.02;
      if(e<.03&&py<.3)return 1;if(e>.1&&e<.14&&py<.2)return 1;
      const w=.13+.05*smooth(.2,.9,py);if(py>.16&&py<.98&&e<w){if(e>w-px||py<.16+px||py>.98-px)return 1;return clamp((Math.floor((py+.02)*12)%2&&e<w-.05?.75:.18)+press*.6,0,1)}
      return -1}
    if(y<-.95)return -1;
    const hoop=y<-.83||y>.9;if(e>(hoop?1.03:.97))return -1;
    if(hoop)return Math.abs(y+.95)<px||Math.abs(y-1.02)<px||Math.abs(y+.83)<px||Math.abs(y-.9)<px?1:clamp(.55+.5*(X*X)-.55*Math.exp(-((X+.35)**2)/.02),.1,1);
    let d=.32+.62*X*X-.34*Math.exp(-((X+.4)**2)/.03);
    if(e>.97-px)return 1;
    for(const l of[-.72,0,.72]){const k=Math.abs(X-l);if(k<.045&&(Math.abs(y+.42)<.13||Math.abs(y-.5)<.13))return k<.045-px?.1:1;if(k<px*.7)return .95}
    if(m)d+=.55*m.p*(1-m.t/.42)*Math.sin((1-y-m.t*7)*9);
    return clamp(d,.02,.95);
  },
  cowbell(p,x,y,px,m){
    if(m){const k=.13*m.p*Math.exp(-m.t/.13)*Math.sin(m.t*75),c=x;x=x-y*k;y=y+c*k}
    if(y>.92&&y<1.5&&Math.abs(x)<.07)return 1;
    const w=.42+.24*(y+1)/2,e=Math.abs(x);if(y<-1||y>1||e>w)return -1; // narrow end away, open mouth towards the drummer
    if(e>w-px*1.2||y<-1+px*1.2)return 1;if(y>.8)return .96;if(y>.8-px)return .1;
    return clamp(.62-.55*Math.exp(-((x+.16)**2)/.012)+.35*x+(m?.4*(1-m.t/.42):0)*Math.sin(y*14-(m?m.t*60:0)),.05,.92);
  },
  tamb(p,x,y,px,m){
    const spin=m?.16*m.p*Math.exp(-m.t/.16)*Math.sin(m.t*62):0,q=Math.hypot(x,y),a=Math.atan2(y,x)+spin,n=6,k=((a/(2*PI)*n+n)%1-.5)/n*2*PI*.88;
    const c=Math.hypot(k,q-.88);if(c<.2){if(c>.2-px*1.1)return 1;if(c<.05)return 1;return clamp(.35-.4*light(Math.atan2(q-.88,k)+spin*9),.02,.9)}
    if(q>1||q<.76)return -1;if(q>1-px*1.1||q<.76+px*1.1)return 1;return .62-.3*light(a);
  }
};
const box=p=>p.type==='barrel'?[-1.08,-1,1.08,2.05]:p.type==='cowbell'?[-.95,-1.1,.95,1.5]:p.type==='pedal'?[-.8,-1.1,.8,1.1]:[-1.12,-1.12,1.12,1.12];
function paint(p,m){
  const [x0,y0,r0]=place(p),r=r0*scale,cx=Math.round((ox+x0*scale)/cell),cy=Math.round((oy+y0*scale)/cell),b=box(p),i0=Math.floor(b[0]*r/cell),j0=Math.floor(b[1]*r/cell),i1=Math.ceil(b[2]*r/cell),j1=Math.ceil(b[3]*r/cell),px=cell/r;
  const a=art[p.id]??={c:sheet(),s:sheet()},w=(i1-i0+1)*cell*D,h=(j1-j0+1)*cell*D;
  for(const c of[a.c,a.s])if(c.width!==Math.ceil(w)||c.height!==Math.ceil(h)){c.width=Math.ceil(w);c.height=Math.ceil(h)}
  const k=a.c.getContext('2d'),s=a.s.getContext('2d'),q=cell*D,dot=Math.max(1,q*.84);k.clearRect(0,0,w+1,h+1);s.clearRect(0,0,w+1,h+1);
  const shade=SHADE[p.type],dark=[];k.fillStyle=PAPER;s.fillStyle='#000';
  const draw=(fn,dx=0,dy=0)=>{dark.length=0;k.fillStyle=PAPER;for(let j=j0;j<=j1;j++){let run=null;for(let i=i0;i<=i1+1;i++){const d=i>i1?-1:fn(p,(i-dx)*px,(j-dy)*px,px,m);if(d>=0){run??=i;if(d>bayer(cx+i,cy+j))dark.push(i,j)}else if(run!==null){for(const z of[k,s])z.fillRect((run-i0)*q,(j-j0)*q,(i-run)*q,q);run=null}}}
    k.fillStyle=INK;for(let n=0;n<dark.length;n+=2)k.fillRect((dark[n]-i0)*q,(dark[n+1]-j0)*q,dot,dot)};
  if(p.k==='hat'&&p.type==='cymbal'&&isOpen(p))draw(shade,2,2); // the lower cymbal shows when the pair is open
  draw(shade);
  a.x=(cx+i0)*cell;a.y=(cy+j0)*cell;a.w=w/D;a.h=h/D;
}
// the rug, the stool and the stands: painted small in greys, then turned into dots
function paintFloor(){
  const w=Math.ceil(W/cell),h=Math.ceil(H/cell),t=sheet();t.width=w;t.height=h;const c=t.getContext('2d',{willReadFrequently:true}),s=scale/cell;
  c.fillStyle='#fff';c.fillRect(0,0,w,h);c.setTransform(s,0,0,s,ox/cell,oy/cell);
  const grey=v=>{const k=Math.round(255*(1-v));return`rgb(${k} ${k} ${k})`},[RW,RH]=tall?[640,930]:[1000,700];
  const rug=tall?[26,40,RW-52,RH-60]:[40,46,RW-80,RH-76];
  c.fillStyle=grey(.055);c.fillRect(...rug);
  for(const [o,wd,v]of[[10,10,.34],[28,4,.5],[44,22,.2],[74,3,.4]]){c.strokeStyle=grey(v);c.lineWidth=wd;c.strokeRect(rug[0]+o,rug[1]+o,rug[2]-2*o,rug[3]-2*o)}
  c.fillStyle=grey(.36);for(let x=rug[0]+4;x<rug[0]+rug[2];x+=9){c.fillRect(x,rug[1]-11,3,11);c.fillRect(x,rug[1]+rug[3],3,11)}
  c.lineCap='round';const line=(w,v,...p)=>{c.strokeStyle=grey(v);c.lineWidth=w;c.beginPath();p.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x,y));c.stroke()};
  for(const p of all){const [x,y,r]=place(p);
    if(p.stand){const f=tall?.8:1,X=x+p.stand[0]*f,Y=y+p.stand[1]*f;for(const a of[.5,2.6,4.7])line(6,.95,[X,Y],[X+Math.cos(a)*r*.72,Y+Math.sin(a)*r*.72]);line(7,1,[x,y],[X,Y]);c.fillStyle='#000';c.beginPath();c.arc(X,Y,8,0,7);c.fill()}
    if(p.id==='floor')for(const a of[.6,2.7,4.8]){line(9,1,[x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.9],[x+Math.cos(a)*r*1.17,y+Math.sin(a)*r*1.17])}
    if(p.id==='snare')for(const a of[.9,3,5.1])line(8,1,[x,y],[x+Math.cos(a)*r*1.24,y+Math.sin(a)*r*1.24]);
    if(p.type==='barrel')for(const k of[-1,1])line(9,1,[x+k*r*.9,y-r*.4],[x+k*r*1.25,y-r*.85]);
  }
  if(!tall){const x=500,y=606,r=66; // the stool, with a pair of sticks on it
    c.fillStyle='rgb(0 0 0/.3)';c.beginPath();c.arc(x+9,y+12,r,0,7);c.fill();
    const gr=c.createRadialGradient(x-22,y-24,4,x,y,r);gr.addColorStop(0,grey(.5));gr.addColorStop(1,grey(.86));c.fillStyle=gr;c.beginPath();c.arc(x,y,r,0,7);c.fill();
    c.strokeStyle='#000';c.lineWidth=5;c.stroke();for(const [a,b,e,f]of[[415,632,590,566],[424,652,598,596]]){line(15,1,[a,b],[e,f]);line(8,0,[a,b],[e,f]);line(13,1,[a,b],[a-1,b]);line(8,0,[a,b],[a-1,b])}
  }
  const d=c.getImageData(0,0,w,h).data;floorArt=sheet();floorArt.width=cv.width;floorArt.height=cv.height;const k=floorArt.getContext('2d'),q=cell*D,dot=Math.max(1,q*.84);k.fillStyle=INK;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(1-d[(j*w+i)*4]/255>bayer(i,j))k.fillRect(i*q,j*q,dot,dot);
}
/* ---------- animation: runs only while something moves ---------- */
let raf=0;const LIFE={cymbal:1900,drum:420,rim:420,barrel:420,pedal:420,cowbell:420,tamb:700};
// a pause between frames: about 30 a second, fewer where drawing is slow
let rest=25;const next=globalThis.requestAnimationFrame||(f=>setTimeout(()=>f(performance.now()),16));
const wake=()=>{raf||=setTimeout(()=>next(frame),rest)};
function frame(){
  raf=0;if(!cv.width)return;const now=performance.now();let busy=false;
  for(const p of all){const z=hits[p.id];if(!art[p.id])return;
    if(z){const t=(now-z.at)/1000;if(t*1000>LIFE[p.type]){delete hits[p.id];paint(p)}else{paint(p,{...z,t:Math.max(0,t)});busy=true}}
    else if(dirty.has(p.id))paint(p)}
  dirty.clear();
  g.setTransform(1,0,0,1,0,0);g.fillStyle=PAPER;g.fillRect(0,0,cv.width,cv.height);g.imageSmoothingEnabled=false;if(floorArt)g.drawImage(floorArt,0,0);g.setTransform(D,0,0,D,0,0);
  for(const p of all){const a=art[p.id],o=p.h*scale*1.15;
    if(p.what)padFace(p,now);
    g.globalAlpha=.2;g.drawImage(a.s,a.x+o*.75,a.y+o,a.w,a.h);g.globalAlpha=1;g.drawImage(a.c,a.x,a.y,a.w,a.h)}
  // where the stick lands
  for(const p of all){const z=hits[p.id];if(!z?.sx)continue;const t=(now-z.at)/130;if(t>1)continue;g.fillStyle=INK;for(let i=0;i<8;i++){const a=i*PI/4+.2;for(let n=0;n<3;n++){const r=9+t*17+n*cell*1.3;g.fillRect(Math.round((z.sx+Math.cos(a)*r)/cell)*cell,Math.round((z.sy+Math.sin(a)*r)/cell)*cell,cell*.9,cell*.9)}}}
  rest=Math.max(25,(performance.now()-now)*(alone?1.2:3));if(busy)wake();
}
// a pad: a white key with its shadow, which fills with dots when it is hit
function padFace(p,now){
  const [x,y,w,h]=p.box,z=hits[p.id],t=z?(now-z.at)/320:1,down=t<.3?2:0;
  g.fillStyle='rgb(0 0 0/.18)';g.fillRect(x+4-down,y+5-down,w,h);g.fillStyle=PAPER;g.fillRect(x,y,w,h);
  if(t<1){const [cx,cy]=p.at2,far=Math.hypot(w,h)/2;g.fillStyle=INK;for(let j=Math.ceil(y/cell);(j+1)*cell<=y+h-24;j++)for(let i=Math.ceil(x/cell);(i+1)*cell<=x+w;i++){const q=Math.hypot(i*cell-cx,j*cell-cy)/far;if((1-t)*1.05-Math.max(0,q-t*4)*2>bayer(i,j))g.fillRect(i*cell,j*cell,cell*.86,cell*.86)}}
  g.strokeStyle=INK;g.lineWidth=t<1?3:1.5;g.strokeRect(x,y,w,h);
}
return{
  layout(L){({all,W,H,D,scale,ox,oy,tall,cell,pads,hatOpen}=L);cv.width=Math.round(W*D);cv.height=Math.round(H*D);art={};floorArt=null;for(const k in hits)delete hits[k];if(!pads)paintFloor();for(const p of all)paint(p);frame()},
  hit(id,z){z.at=performance.now();hits[id]=z;wake()},
  hat(o){hatOpen=o;dirty.add('hat');wake()}
};
}
// the painter in its worker, or here if the browser can't: the calls are the same
function hirePainter(cv){
  const queue=[];let call=null;
  const start=f=>{call=f;for(const a of queue.splice(0))f(...a)},here=()=>{if(call)return;const P=kitPainter(cv,false);start((f,...a)=>P[f](...a))};
  try{
    if(!cv.transferControlToOffscreen)throw 0;
    const u=URL.createObjectURL(new Blob([`${kitPainter};let P;onmessage=({data:[f,...a]})=>{if(f==='canvas')P=kitPainter(a[0],true);else P[f](...a)};new OffscreenCanvas(1,1).getContext('2d').fillRect(0,0,1,1);postMessage(1)`],{type:'text/javascript'})),w=new Worker(u),late=setTimeout(()=>{w.terminate();here()},2500);
    w.onerror=e=>{if(call)return;e.preventDefault?.();console.warn('Drawing in the page:',e.message);clearTimeout(late);w.terminate();here()}; // once it has the canvas, it keeps it
    w.onmessage=()=>{clearTimeout(late);URL.revokeObjectURL(u);const c=cv.transferControlToOffscreen();w.postMessage(['canvas',c],[c]);start((...a)=>w.postMessage(a))};
  }catch{here()}
  return(...a)=>call?call(...a):queue.push(a);
}

globalThis.DrumKit=(ctx,host,{encode,save,home})=>{
const PI=Math.PI,calm=matchMedia('(prefers-reduced-motion:reduce)');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const ICON={play:'M2 1h2v1h2v1h2v1h1v3H8v1H6v1H4v1H2z',stop:'M1 1h9v9H1z',save:'M5 0h1v5h1v1H6v1H5V6H4V5h1zM3 4h1v1H3zM7 4h1v1H7zM0 7h1v3h9V7h1v4H0z'},icon=n=>`<svg width="18" height="18" viewBox="0 0 11 11" aria-hidden="true"><path d="${ICON[n]}" fill="currentColor"/></svg>`;
host.innerHTML=`<header><button id="d-home"><svg width="14" height="14" viewBox="0 0 7 7" aria-hidden="true"><path d="M3 0h1v1H3zM2 1h1v1H2zM1 2h1v1H1zM0 3h7v1H0zM1 4h1v1H1zM2 5h1v1H2zM3 6h1v1H3z" fill="currentColor"/></svg><span>Home</span></button><p id="d-now" role="status">Loading sounds…</p><div class="seg" role="group" aria-label="Layout"><button id="d-asKit">Kit</button><button id="d-asPads">Pads</button></div></header>
<div id="d-stage"><canvas id="d-kit" aria-hidden="true"></canvas></div>
<div id="d-foot"><p id="d-late" role="status" hidden></p><div class="rec" role="group" aria-label="Recorder"><button id="d-rec"><i></i><span></span></button><button id="d-play"></button><button id="d-save"></button><p id="d-hint">Records what you play, as one audio track.</p></div>
<div class="tools"><div id="d-pedal"><span class="name">Hi-hat</span><div class="seg" role="group" aria-label="Hi-hat"><button id="d-closed" aria-pressed="true">Closed</button><button id="d-open" aria-pressed="false">Open</button></div></div><button id="d-labels">Labels</button><label><span class="name">Volume</span><input id="d-vol" type="range" min="0" max="100" value="80" aria-label="Volume"></label><p id="d-tip"></p></div></div>`;
const $=i=>document.getElementById('d-'+i);

/* ---------- the kit ----------
   w: x, y, size in the wide layout (1000 x 700); t: the same in the tall one (640 x 930), for phones.
   Later pieces lie on top of earlier ones. h: height above the floor, which sets how far the shadow falls. */
const KIT=[
  {id:'kick',name:'Kick',key:'Space',type:'barrel',w:[480,212,142],t:[322,330,130],h:3},
  {id:'floor',name:'Floor tom',key:'H',type:'drum',w:[708,462,108],t:[324,812,104],h:7,head:.5},
  {id:'snare',name:'Snare',key:'D',type:'drum',w:[304,456,92],t:[116,700,108],h:7,head:.05},
  {id:'tom1',name:'High tom',key:'T',type:'drum',w:[402,268,68],t:[236,388,76],h:9,head:.42},
  {id:'tom2',name:'Mid tom',key:'Y',type:'drum',w:[560,266,76],t:[404,384,84],h:9,head:.46},
  {id:'cowbell',name:'Cowbell',key:'G',type:'cowbell',w:[481,112,50],t:[318,122,54],h:8},
  {id:'tamb',name:'Tambourine',key:'Q',type:'tamb',w:[146,420,62],t:[84,500,64],h:10,stand:[-24,40]},
  {id:'hat',name:'Hi-hat',key:'J',type:'cymbal',w:[904,562,84],t:[536,802,98],h:10,bell:.2,base:.42,at:.6,stand:[-20,30]},
  {id:'ride',name:'Ride',key:'K',type:'cymbal',w:[868,352,122],t:[522,566,117],h:12,bell:.22,base:.56,at:.95,stand:[60,110]},
  {id:'crash1',name:'Crash 1',key:'W',type:'cymbal',w:[228,196,110],t:[131,150,127],h:15,bell:.17,base:.4,at:.3,stand:[-70,-85]},
  {id:'crash2',name:'Crash 2',key:'I',type:'cymbal',w:[716,168,112],t:[506,142,128],h:15,bell:.17,base:.44,at:1.3,stand:[20,-105],rivets:6},
  {id:'china',name:'China',key:'O',type:'cymbal',w:[902,118,90],t:[546,352,92],h:18,bell:.22,base:.5,at:2.1,stand:[50,-75],china:true}
];
for(const p of KIT)p.k=p.id;
const by=Object.fromEntries(KIT.map(p=>[p.id,p]));
const CODES={Space:'kick',KeyB:'kick',KeyD:'snare',KeyF:'rim',KeyJ:'hat',KeyU:'open',KeyA:'hat',KeyS:'open',KeyT:'tom1',KeyY:'tom2',KeyH:'floor',KeyW:'crash1',KeyI:'crash2',KeyK:'ride',KeyL:'bell',KeyO:'china',KeyG:'cowbell',KeyQ:'tamb'};
// other sounds a piece can make: which sound, which piece moves, what to call it
const EXTRA={rim:['stick','snare','Snare rim'],open:['open','hat','Open hi-hat'],bell:['bell','ride','Ride bell'],foot:['foot','hat','Hi-hat pedal']};
/* ---------- the pads ----------
   Four rows of four, the most played at the bottom; on the computer keyboard they are the four rows of keys on the left.
   z: size inside the pad; dy: shift */
const PADS=[['crash1','1'],['crash2','2'],['china','3'],['ride','4'],['tom1','Q'],['tom2','W'],['floor','E'],['bell','R'],['cowbell','A'],['tamb','S'],['rim','D'],['foot','F'],['kick','Z'],['snare','X'],['hat','C'],['open','V']].map(([what,key],i)=>{
  const b=by[what]||by[EXTRA[what][1]],p={...b,id:'p-'+what,what,key,i,name:EXTRA[what]?.[2]||b.name,h:5,z:1,dy:0};
  if(what==='kick')Object.assign(p,{z:.66,dy:-.52});if(what==='cowbell')Object.assign(p,{z:.92,dy:-.15});
  if(what==='rim')p.type='rim';if(what==='foot')p.type='pedal';if(what==='bell')Object.assign(p,{bell:.52,base:.62,at:.5});if(what==='open')p.open=true;
  return p});
const SHORT={tamb:'Tamb.',foot:'Pedal',open:'Open hat',rim:'Rim',bell:'Bell'}; // names that fit a pad on a phone
let hatOpen=false,mode='kit';
const pieces=()=>mode==='pads'?PADS:KIT;

/* ---------- sound ----------
   Each file holds several takes of one drum. g: volume; h: softer to louder groups of takes, as [start, length] in seconds. */
const SOUNDS={"kick":{"g":1.617,"h":[[[0.1,1.3],[1.5,1.3],[2.9,1.3]],[[4.3,1.3],[5.7,1.3],[7.1,1.3]]]},"snare":{"g":2.038,"h":[[[0.1,1.3],[1.5,1.3],[2.9,1.3],[4.3,1.3]],[[5.7,1.3],[7.1,1.3],[8.5,1.3],[9.9,1.3]]]},"stick":{"g":1.317,"h":[[[0.1,0.6],[0.8,0.6],[1.5,0.6],[2.2,0.6]]]},"hat":{"g":1.164,"h":[[[0.1,0.5],[0.7,0.5],[1.3,0.5],[1.9,0.5]],[[2.5,0.5],[3.1,0.5],[3.7,0.5],[4.3,0.5]]]},"open":{"g":0.795,"h":[[[0.1,3.0],[3.2,3.0]],[[6.3,3.0],[9.4,3.0]]]},"foot":{"g":0.491,"h":[[[0.1,0.5],[0.7,0.5],[1.3,0.5]]]},"tom1":{"g":1.732,"h":[[[0.1,1.6],[1.8,1.6],[3.5,1.6]],[[5.2,1.6],[6.9,1.6],[8.6,1.6]]]},"tom2":{"g":1.193,"h":[[[0.1,1.9],[2.1,1.9],[4.1,1.9]],[[6.1,1.9],[8.1,1.9],[10.1,1.9]]]},"floor":{"g":1.128,"h":[[[0.1,2.102],[2.302,2.102],[4.504,2.102]],[[6.705,2.102],[8.907,2.102],[11.109,2.102]]]},"crash1":{"g":1.086,"h":[[[0.1,4.5],[4.7,4.5]],[[9.3,4.5],[13.9,4.5]]]},"crash2":{"g":0.594,"h":[[[0.1,4.8],[5.0,4.8]],[[9.9,4.8],[14.8,4.8]]]},"ride":{"g":1.119,"h":[[[0.1,3.5],[3.7,3.5],[7.3,3.5]],[[10.9,3.5],[14.5,3.5],[18.1,3.5]]]},"bell":{"g":1.468,"h":[[[0.1,3.2],[3.4,3.2],[6.7,3.2]]]},"china":{"g":0.615,"h":[[[0.1,3.6],[3.8,3.6]],[[7.5,3.6],[11.2,3.6]]]},"cowbell":{"g":0.809,"h":[[[0.1,0.8],[1.0,0.8],[1.9,0.8],[2.8,0.8],[3.7,0.8]]]},"tamb":{"g":0.678,"h":[[[0.1,0.6],[0.8,0.6],[1.5,0.6],[2.2,0.6],[2.9,0.6],[3.6,0.6]]]}};
const PAN={kick:0,snare:-.12,stick:-.12,hat:.45,open:.45,foot:.45,tom1:-.18,tom2:.14,floor:.36,crash1:-.4,crash2:.32,ride:.5,bell:.5,china:.6,cowbell:0,tamb:-.6};
// the same chain plays live and makes the recording: a small wooden room, so the pieces sit together, then a limiter.
// It rounds the peaks above -5 dB instead of using a compressor, which would add 6 ms of delay. The curve covers a range of ±4
const SOFT=Float32Array.from({length:8193},(_,i)=>{const x=(i/4096-1)*4,a=Math.abs(x);return Math.sign(x)*(a<.56?a:.56+.44*Math.tanh((a-.56)/.44))});
function chain(c){
  const bus=c.createGain(),room=c.createGain(),lim=c.createWaveShaper(),out=c.createGain(),n=Math.round(c.sampleRate*.55),ir=c.createBuffer(2,n,c.sampleRate),cv=c.createConvolver();
  lim.curve=SOFT;bus.gain.value=.5*1.37/4;room.gain.value=.16;out.gain.value=.78;
  for(let k=0;k<2;k++){const d=ir.getChannelData(k);let lp=0;for(let i=Math.round(c.sampleRate*.007);i<n;i++){lp+=.35*(Math.random()*2-1-lp);d[i]=lp*Math.exp(-i/c.sampleRate/.09)}}
  cv.buffer=ir;bus.connect(lim);bus.connect(cv).connect(room).connect(lim);lim.connect(out);return{bus,out};
}
const live=chain(ctx),vol=ctx.createGain();live.out.connect(vol).connect(ctx.destination);
const bank={},playing=[],last={};
async function loadSound(id){
  const r=await fetch('sounds/'+id+'.mp3');if(!r.ok)throw Error(id+' '+r.status);
  const buf=await ctx.decodeAudioData(await r.arrayBuffer()),d=buf.getChannelData(0),[t0,len]=SOUNDS[id].h[0][0];
  // browsers add a different delay when they open an MP3: find where the first take really begins
  const end=Math.min(d.length,Math.round((t0+len)*buf.sampleRate));let top=0;for(let i=0;i<end;i++)top=Math.max(top,Math.abs(d[i]));
  let i=0;while(i<end&&Math.abs(d[i])<top*.1)i++;
  bank[id]={buf,shift:i/buf.sampleRate-t0-.001};
}
// n: the sound, its loudness group g, its take k, its volume v
function sound(c,bus,n,when){
  const b=bank[n.id],s=c.createBufferSource(),a=c.createGain(),[at,len]=SOUNDS[n.id].h[n.g][n.k];s.buffer=b.buf;a.gain.value=n.v;s.connect(a);
  if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=PAN[n.id];a.connect(p).connect(bus)}else a.connect(bus);
  s.start(when,Math.max(0,at+b.shift),len);return{s,a};
}
function voice(what,id,soft){
  if(!bank[id])return;
  const S=SOUNDS[id],g=soft?0:S.h.length-1,takes=S.h[g].length;let k=Math.random()*takes|0;if(takes>1&&last[id]===k)k=(k+1)%takes;last[id]=k;
  if(id==='hat'||id==='foot')for(const v of playing.filter(v=>v.id==='open'))fade(v,.045); // closing the hi-hat stops its ring
  const same=playing.filter(v=>v.id===id);if(same.length>7)fade(same[0],.05);
  const n={what,id,g,k,v:S.g*(.92+Math.random()*.16),t:ctx.currentTime},v={id,n,...sound(ctx,live.bus,n,0)};
  playing.push(v);v.s.onended=()=>{const i=playing.indexOf(v);if(i>=0)playing.splice(i,1);v.a.disconnect()};
  if(tape)tape.notes.push(n);
}
function fade(v,t){const i=playing.indexOf(v);if(i>=0)playing.splice(i,1);v.n.cut=ctx.currentTime;v.n.len=t;hush(v,ctx.currentTime,t)}
const hush=(v,at,t)=>{v.a.gain.setTargetAtTime(0,at,t/3);try{v.s.stop(at+t*2)}catch{}};
// browsers keep the sound off until the first touch: that first hit waits for it
function play(what,id,soft){
  if(ctx.state==='running')return voice(what,id,soft);
  const t=performance.now();ctx.resume().then(()=>{if(performance.now()-t<900)voice(what,id,soft)}).catch(()=>{});
}

/* ---------- recorder ----------
   It keeps the hits, not the microphone: the track is then played back from them in one go, clean and free of background noise. */
const LONGEST=300;
let tape=null,take=null,run=null,ticker=0,saving=false,jobN=0;
function buttons(){
  const on=!!tape,has=!!take&&!on;
  $('rec').classList.toggle('on',on);$('rec').disabled=!on&&ready<1;$('rec').lastElementChild.textContent=on?'Stop '+clock(ctx.currentTime-tape.t0):take?'New':'Record';$('rec').setAttribute('aria-label',on?'Stop recording':take?'Record a new track, in place of this one':'Record');
  $('play').hidden=$('save').hidden=!has;$('hint').hidden=has;
  if(has){$('play').innerHTML=icon(run?'stop':'play')+(run?'Stop':'Play '+clock(take.dur));$('play').disabled=!take.buf;$('save').innerHTML=icon('save')+'<span>'+(take.file?'Download':'Preparing…')+'</span>';$('save').disabled=!take.file||saving;$('save').setAttribute('aria-label',take.file?'Download audio':'Preparing the audio')}
}
const hint=t=>{$('hint').textContent=t};
function record(){
  stopTake();ctx.resume().catch(()=>{});tape={t0:ctx.currentTime,notes:[]};hint('Recording: play something.');
  ticker=setInterval(()=>{if(ctx.currentTime-tape.t0>=LONGEST)finish();else buttons()},250);buttons();
}
async function finish(){
  if(!tape)return;const {notes}=tape;tape=null;clearInterval(ticker);
  if(!notes.length){hint(take?'':'Nothing was played. Press Record, then hit a drum.');return buttons()} // the last track stays
  const n=++jobN,t0=notes[0].t-.05,ends=notes.map(n=>Math.min(n.t+SOUNDS[n.id].h[n.g][n.k][1],n.cut?n.cut+n.len*2:1/0)),dur=Math.max(...ends)-t0+.5,mine=take={dur,notes:notes.map(n=>({...n,t:n.t-t0,cut:n.cut&&n.cut-t0})),buf:null,file:null};
  buttons();
  try{
    const sr=[44100,48000].includes(ctx.sampleRate)?ctx.sampleRate:48000,oc=new OfflineAudioContext(2,Math.ceil(dur*sr),sr),c=chain(oc);c.out.connect(oc.destination);
    for(const n of mine.notes){const v=sound(oc,c.bus,n,n.t);if(n.cut)hush(v,n.cut,n.len)}
    const buf=await oc.startRendering(),ch=[0,1].map(i=>buf.getChannelData(i));let top=1e-4;for(const d of ch)for(let i=0;i<d.length;i++)top=Math.max(top,Math.abs(d[i]));
    const g=Math.min(2,.86/top);for(const d of ch)for(let i=0;i<d.length;i++)d[i]*=g;
    if(n!==jobN)return;mine.buf=buf;buttons();
    const blob=await encode(ch.map(d=>d.slice()),sr);if(n!==jobN)return;
    const d=new Date(),z=v=>String(v).padStart(2,'0');mine.file={data:blob,filename:`drums-${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.mp3`};
  }catch(e){console.error(e);if(n===jobN){take=null;hint('The track couldn’t be made. Try a shorter one.')}}
  buttons();
}
function playTake(){
  if(run)return stopTake();
  ctx.resume().catch(()=>{});const s=ctx.createBufferSource();s.buffer=take.buf;s.connect(vol);s.start();run={s,t0:ctx.currentTime,i:0};follow();s.onended=()=>{if(run?.s===s){run=null;buttons()}};buttons();
}
// the drums move with the recording too
function follow(){if(!run)return;const t=ctx.currentTime-run.t0;for(const n=take.notes;run.i<n.length&&n[run.i].t<=t;run.i++)show(n[run.i].what);requestAnimationFrame(follow)}
function stopTake(){if(!run)return;const {s}=run;run=null;try{s.stop()}catch{}buttons()}

/* ---------- playing ---------- */
let said=0;
function show(what,x,y,soft,sx,sy){ // x, y: on the piece; sx, sy: on the screen
  if(calm.matches)return;const a=Math.random()*2*PI;draw('hit',mode==='pads'?'p-'+what:EXTRA[what]?.[1]||what,{x:x??Math.cos(a)*.5,y:y??Math.sin(a)*.5,p:soft?.6:1,sx,sy});
}
function strike(what,x,y,soft,sx,sy){ // x, y from -1 to 1. The sound goes first
  if(what==='hat'&&hatOpen&&mode==='kit')what='open';
  play(what,EXTRA[what]?.[0]||what,soft);
  if(!failed&&ready){$('now').textContent=EXTRA[what]?.[2]||by[what].name;clearTimeout(said);said=setTimeout(rest,1600)}
  show(what,x,y,soft,sx,sy);
}
// Bluetooth headphones receive the sound late, and nothing here can change that: say so
function late(){const ms=Math.round((ctx.outputLatency||0)*100)*10,on=ctx.state==='running'&&ms>=($('late').hidden?120:90);if(on)$('late').textContent=`This device plays sound ${ms} ms late. If you use Bluetooth, switch to the speaker or a cable.`;$('late').hidden=!on}
const rest=()=>{late();if(!failed)$('now').textContent=ready<total?`Loading sounds ${ready}/${total}`:'Play'};
function setHat(o){if(hatOpen===o)return;hatOpen=o;$('open').setAttribute('aria-pressed',o);$('closed').setAttribute('aria-pressed',!o);if(!o)strike('foot',0,0);draw('hat',o)}

/* ---------- where everything goes ---------- */
const cv=$('kit'),draw=hirePainter(cv);
let W=0,H=0,scale=1,ox=0,oy=0,tall=false;
const place=p=>p.what?p.at2:tall?p.t:p.w;
function layout(){
  const b=$('stage').getBoundingClientRect(),D=Math.min(3,devicePixelRatio||1);let cell;if(!b.width||!b.height)return;
  W=b.width;H=b.height;
  const e=$('stage'),pads=mode==='pads';e.classList.toggle('sixteen',pads);
  if(pads){
    // pads stay close to square, and grow with the screen
    const m=12,gap=10,w=Math.min((W-2*m-3*gap)/4,(H-2*m-3*gap)/4*1.5),h=Math.min((H-2*m-3*gap)/4,w*1.35),x0=(W-4*w-3*gap)/2,y0=(H-4*h-3*gap)/2,bar=24;scale=1;ox=oy=0;cell=Math.round(clamp(Math.min(w,h)/52,1.8,3)*D)/D;
    for(const p of PADS){const x=x0+(p.i%4)*(w+gap),y=y0+(p.i>>2)*(h+gap),r=Math.min(w,h-bar)*.4;p.box=[x,y,w,h];p.at2=[x+w/2,y+(h-bar)/2+p.dy*r*p.z,r*p.z];const l=$('b-'+p.id);Object.assign(l.style,{left:x+1+'px',top:y+h-bar+'px',width:w-2+'px',height:bar-1+'px'})}
  }else{
    const fit=(w,h)=>Math.min((W-8)/w,(H-8)/h);tall=fit(640,930)*110>fit(1000,700)*100; // whichever makes the drums bigger
    const [w,h]=tall?[640,930]:[1000,700];scale=fit(w,h);ox=(W-w*scale)/2;oy=(H-h*scale)/2;cell=Math.round(clamp(scale*3.3,2,3.4)*D)/D;
    e.classList.toggle('tiny',!tall&&scale<.62);
    for(const p of KIT){const [x,y,r]=place(p),l=$('b-'+p.id);l.style.left=clamp(ox+x*scale,40,W-40)+'px';l.style.top=oy+(y+(p.type==='barrel'?1.5*r:p.type==='cowbell'?-.3*r:p.id==='tamb'?0:p.id==='hat'||p.type==='drum'?.45*r:.5*r))*scale+'px'}
  }
  draw('layout',{all:pieces(),W,H,D,scale,ox,oy,tall,cell,pads,hatOpen});
}
/* ---------- input ---------- */
function find(X,Y){
  if(mode==='pads'){const p=PADS.find(({box:[x,y,w,h]})=>X>=x-5&&X<=x+w+5&&Y>=y-5&&Y<=y+h+5);return p&&{p,u:0,v:0,q:0}}
  for(let i=KIT.length-1;i>=0;i--){const p=KIT[i],[px,py,r]=place(p),x=(X-ox)/scale-px,y=(Y-oy)/scale-py,u=x/r,v=y/r,q=Math.hypot(u,v);
    if(p.type==='barrel'?Math.abs(u)<=1.04&&v>=-.97&&v<=1.05||Math.abs(u)<.3&&v>1&&v<2.1:p.type==='cowbell'?Math.abs(u)<.75&&Math.abs(v)<1.1:q<=1.04)return{p,u,v,q}}
}
cv.addEventListener('pointerdown',e=>{
  if(e.button>0)return;e.preventDefault();if(document.activeElement!==document.body)document.activeElement.blur();
  const b=cv.getBoundingClientRect(),X=e.clientX-b.left,Y=e.clientY-b.top,f=find(X,Y);if(!f)return;const{p,u,v,q}=f;
  if(p.what)return void strike(p.what);
  const what=p.id==='snare'&&q>.86?'rim':p.id==='ride'&&q<.25?'bell':p.id;
  strike(what,u,v,p.type==='drum'?q>.66&&what!=='rim':p.type==='cymbal'?q<.38&&what!=='bell':false,X,Y);
});
cv.addEventListener('contextmenu',e=>e.preventDefault());
const PADKEY=Object.fromEntries(PADS.map(p=>[(p.key>'9'?'Key':'Digit')+p.key,p.what]));PADKEY.Space='kick';
addEventListener('keydown',e=>{
  if(host.hidden||e.ctrlKey||e.metaKey||e.altKey)return;const id=(mode==='pads'?PADKEY:CODES)[e.code];if(!id)return;
  if(e.code==='Space'&&e.target.closest?.('#d-foot,header'))return; // Space still presses a selected control
  e.preventDefault();if(!e.repeat)strike(id,undefined,undefined,e.shiftKey);
});
const remember=()=>{try{localStorage.setItem('drumkit',JSON.stringify({labels:!$('stage').classList.contains('bare'),vol:+$('vol').value,mode}))}catch{}};
const setLabels=v=>{$('stage').classList.toggle('bare',!v);$('labels').setAttribute('aria-pressed',v)},setVol=v=>{$('vol').value=v;$('vol').style.setProperty('--p',v+'%');vol.gain.setTargetAtTime((v/80)**2,ctx.currentTime,.01)};
function setMode(m){
  mode=m;$('asKit').setAttribute('aria-pressed',m==='kit');$('asPads').setAttribute('aria-pressed',m==='pads');$('pedal').hidden=$('labels').hidden=m==='pads';
  $('tip').textContent=m==='pads'?'With the keyboard, hold Shift to play softly.':'Hit the snare’s rim or the ride’s bell for a different sound.';
  for(const b of $('stage').querySelectorAll('button'))b.remove();
  $('stage').insertAdjacentHTML('beforeend',pieces().map(p=>`<button id="d-b-${p.id}" aria-label="${p.name}"><span>${p.what&&SHORT[p.what]||p.name}</span><b>${p.key}</b></button>`).join(''));
  for(const p of pieces())$('b-'+p.id).onclick=()=>strike(p.what||p.id);
  layout();
}
$('asKit').onclick=()=>{setMode('kit');remember()};$('asPads').onclick=()=>{setMode('pads');remember()};
$('home').onclick=home;$('closed').onclick=()=>setHat(false);$('open').onclick=()=>setHat(true);
$('labels').onclick=()=>{setLabels($('stage').classList.contains('bare'));remember()};
$('vol').oninput=e=>{setVol(+e.target.value);remember()};
$('rec').onclick=()=>tape?finish():record();$('play').onclick=playTake;
$('save').onclick=async()=>{const f=take.file;saving=true;buttons();try{const t=await save(f);if(t)$('now').textContent=t}finally{saving=false;buttons()}clearTimeout(said);said=setTimeout(rest,4000)};
for(const b of host.querySelectorAll('header button,#d-foot button,#d-foot input'))b.addEventListener('pointerup',()=>setTimeout(()=>b.blur())); // so Space goes back to the kick

/* ---------- start ---------- */
let kept={};try{kept=JSON.parse(localStorage.getItem('drumkit'))||{}}catch{}
const ids=Object.keys(SOUNDS),total=ids.length;let ready=0,failed=false;
setLabels(kept.labels??matchMedia('(min-height:560px)').matches);setVol(clamp(+(kept.vol??80),0,100));setMode(kept.mode==='pads'?'pads':'kit');buttons();
Promise.allSettled(ids.map(id=>loadSound(id).then(()=>{ready++;rest();if(ready===1)buttons()}))).then(r=>{const bad=r.filter(x=>x.status==='rejected');if(bad.length){failed=true;bad.forEach(x=>console.error(x.reason));$('now').textContent='Some sounds didn’t load: reload the page'}});
const watch=new ResizeObserver(layout);watch.observe($('stage'));
return{leave(){finish();stopTake();for(const v of[...playing])fade(v,.1)}};
};
