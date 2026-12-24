/* Simulated kick and snare: a recorded drum on every hit found, on its own track next to the original.
   Sounds: Big Rusty Drums by Karoryfer Samples (CC0), the same files as the playable drums. */
globalThis.DrumSim=(()=>{
// takes in each file, as start and length in seconds: soft ones, then loud ones
const SETS=[
  {id:'kick',len:1.3,soft:[.1,1.5,2.9],loud:[4.3,5.7,7.1],band:[45,110],lp:130,hp:0,reach:6,drive:1.6},
  {id:'snare',len:1.3,soft:[.1,1.5,2.9,4.3],loud:[5.7,7.1,8.5,9.9],band:[150,7000],lp:420,hp:120,reach:3,drive:2}
];
const files={},banks={};
const file=id=>files[id]??=fetch('sounds/'+id+'.mp3').then(r=>{if(!r.ok)throw Error(id+' '+r.status);return r.arrayBuffer()}).catch(e=>{delete files[id];throw e});
const rms=(d,n)=>{let e=0;for(let i=0;i<n;i++)e+=d[i]*d[i];return Math.sqrt(e/n)};
async function bank(S,sr){
  const buf=await new OfflineAudioContext(1,1,sr).decodeAudioData((await file(S.id)).slice(0)),d=buf.getChannelData(0);
  // browsers add a different delay when they open an MP3: find where the first take really begins
  const end=Math.round((S.soft[0]+S.len)*sr);let top=0,i=0;for(let j=0;j<end;j++)top=Math.max(top,Math.abs(d[j]));while(Math.abs(d[i])<top*.1)i++;
  const shift=i/sr-S.soft[0]-.001,cut=t=>d.slice(Math.max(0,Math.round((t+shift)*sr)),Math.round((t+shift+S.len)*sr)),soft=S.soft.map(cut),loud=S.loud.map(cut),n=Math.round(.1*sr),mean=a=>a.reduce((s,x)=>s+rms(x,n),0)/a.length;
  // every take at the same level: the hits of the recording decide how loud each one is
  const ref=mean(loud);for(const x of[...soft,...loud]){const g=ref/rms(x,n);let p=0;for(let j=0;j<x.length;j++)p=Math.max(p,Math.abs(x[j]*=g));
    // rounds the sharp tip of the hit, which would force the whole mix down
    const k=S.drive/p;for(let j=0;j<x.length;j++)x[j]=Math.tanh(x[j]*k)/k}
  return{soft,loud};
}
const load=(S,sr)=>banks[S.id+sr]??=bank(S,sr).catch(e=>{delete banks[S.id+sr];throw e});
// energy of one sound between two frequencies, in dB, measured like the hits in drums.js: 18 ms into the window
function energy(x,sr,[f,g]){
  const N=sr>60000?8192:4096,o=Math.round(.018*sr),hz=sr/N;let s=0;
  for(let k=Math.round(f/hz);k<g/hz;k++){const w=2*Math.PI*k/N,c=2*Math.cos(w);let a=0,b=0;for(let i=0;i<N;i++){const v=(i<o?0:x[i-o]||0)*(.5-.5*Math.cos(2*Math.PI*i/N))+c*a-b;b=a;a=v}s+=a*a+b*b-c*a*b}
  return 10*Math.log10(s+1e-20);
}
const band=(x,sr,lp,hp)=>{const a=1-Math.exp(-2*Math.PI*lp/sr),h=hp?1-Math.exp(-2*Math.PI*hp/sr):0,o=new Float32Array(x.length);let u=0,v=0,w=0;for(let i=0;i<x.length;i++){u+=a*(x[i]-u);v+=a*(u-v);w+=h*(v-w);o[i]=v-w}return o};
/* The small shift, and the polarity, with which the new sound adds to the recorded one instead of cancelling it */
function align(S,x,chs,sr,hits){
  const D=8,ms=sr/1000,n=Math.round(60*ms/D),pre=Math.round(12*ms/D),R=Math.round(S.reach*ms/D),thin=a=>{const o=new Float32Array(Math.floor(a.length/D));for(let i=0;i<o.length;i++)o[i]=a[i*D];return o};
  const y=thin(band(x.slice(0,Math.round(80*ms)),sr,S.lp,S.hp)),sum=new Float64Array(R*2+1);
  for(let q=0;q<hits.length;q+=Math.max(1,Math.floor(hits.length/60))){
    const o=Math.round(hits[q]*ms)-pre*D-200*D,seg=new Float32Array(200*D+(pre+n+R)*D);for(const c of chs)for(let i=0;i<seg.length;i++)seg[i]+=c[o+i]||0;
    const r=thin(band(seg,sr,S.lp,S.hp)).subarray(200);let e=1e-9;for(const v of r)e+=v*v;e=Math.sqrt(e);
    for(let s=-R;s<=R;s++){let c=0;for(let i=0;i<n;i++){const j=pre+s+i;if(j>=0)c+=y[i]*(r[j]||0)}sum[s+R]+=c/e}
  }
  let best=0,at=0;for(let s=-R;s<=R;s++){const v=sum[s+R]*(1-.25*Math.abs(s)/R);if(Math.abs(v)>Math.abs(best)){best=v;at=s}}
  return{shift:at*D,sign:best<0?-1:1};
}
/* One buffer with two channels: the kick track and the snare track.
   want: how loud each sound should be next to the whole kit, in dB */
async function make(read,length,sr,kit,want){
  const sets=await Promise.all(SETS.map((S,c)=>kit.hits[c].length?load(S,sr):null)),chs=read(),out=new AudioBuffer({numberOfChannels:2,length,sampleRate:sr}),ms=sr/1000;
  SETS.forEach((S,c)=>{
    const L=kit.hits[c],B=sets[c];if(!B)return;
    const d=out.getChannelData(c),{shift,sign}=align(S,B.loud[0],chs,sr,L),g=sign*10**((kit.all+want[c]-energy(B.loud[0],sr,S.band))/20),fade=Math.round(.012*sr);
    L.forEach((t,j)=>{
      const v=Math.min(1.35,kit.vel[c][j]);if(!(v>.08))return;const set=v<.55?B.soft:B.loud,x=set[j%set.length],o=Math.round(t*ms)+shift,z=j+1<L.length?Math.round(L[j+1]*ms)+shift-o:1/0; // the next hit stops this one
      for(let i=Math.max(0,-o),e=Math.min(x.length,length-o,z+fade);i<e;i++)d[o+i]+=x[i]*g*v*(i>z?1-(i-z)/fade:1);
    });
  });
  return out;
}
return{make};
})();
