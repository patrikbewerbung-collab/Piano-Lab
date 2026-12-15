// Run node test.cjs alongside index.html. No network or microphone required.
const assert=require("node:assert/strict");
const code=require("node:fs").readFileSync(__dirname+"/index.html","utf8").split("<script>")[1].split("</script>")[0];
const stub={style:{},children:[],animate(){return {finished:Promise.resolve()}},setAttribute(){},appendChild(){},remove(){}};
const document={getElementById:()=>stub,querySelectorAll:()=>[],createElementNS:()=>stub};
class Element {}
Element.prototype.animate=stub.animate;
const location={search:""}, localStorage={getItem(){return null}};
// Feed the embedded processor real 128-sample render quanta and check frame boundaries.
const processor=code.split('new Blob([`')[1].split('`],')[0];
for(const sampleRate of [44100,48000]){
  let Tap;
  const messages=[];
  class AudioWorkletProcessor { port={postMessage:data=>messages.push(structuredClone(data))}; }
  const registerProcessor=(name,cls)=>{ Tap=cls; };
  let currentFrame=0;
  eval(processor);
  const tap=new Tap(), size=Math.round(sampleRate*.012);
  for(;currentFrame<sampleRate;currentFrame+=128)
    tap.process([[Float32Array.from({length:128},(_,i)=>currentFrame+i)]]);
  assert.equal(messages.length,Math.floor(currentFrame/size));
  messages.forEach(({samples,end},i)=>{
    assert.equal(samples[0],i*size);
    assert.equal(samples.at(-1),(i+1)*size-1);
    assert.equal(end,(i+1)*size/sampleRate);
  });
}
console.log("Worklet chunking and audio timestamps passed");
eval(code.split("/* ---------- wiring")[0]+code.slice(code.indexOf("let midiPort"),code.indexOf('$("midi").onclick'))+';('+suite.toString()+')()');
function suite(){
  cfg.auto=false; cfg.ripple=false; cfg.sound=false;
  started=true; shown=Array.from({length:10},()=>({paths:[],pop:stub}));
  let time=0;
  function setup(sr=48000){
    ctx={sampleRate:sr}; live.sr2=sr/2; tbuf=new Float32Array(8192); xb=new Float32Array(2048); nsdf=new Float32Array(1024);
    task={kind:"single",notes:[dia("C5")],idx:0}; LOG.length=0; time+=300; live.rSlow=0;
  }
  function play(m,ms,amp=.1,tail=null){
    const sr=ctx.sampleRate,n=Math.round(.012*sr);
    const tone=(k,t)=>[1,.46,.24,.13,.07].reduce((s,w,i)=>s+w*Math.sin(2*Math.PI*hzOf(k)*(i+1)*t),0);
    for(let b=0;b<Math.round(ms/12);b++){
      tbuf.copyWithin(0,n);
      for(let i=0;i<n;i++){
        const t=(b*n+i)/sr;
        tbuf[tbuf.length-n+i]=m===null?0:amp*(tone(m,t)*Math.exp(-2*t)+(tail===null?0:.35*tone(tail,t)*Math.exp(-6*t)));
      }
      time+=12; analyse(time);
    }
  }
  let total=0;
  for(const method of ["mpm","yin"]) for(const rate of [44100,48000]){
    cfg.method=method;
    for(let key=40;key<=84;key++){
      setup(rate); play(null,120); play(key,240,key%2?.014:.15);
      assert.deepEqual(LOG.map(x=>x.heard),[midiName(key)],method+" "+rate+" "+key);
      assert.equal(LOG[0].ok,key===72); total++;
    }
  }
  console.log(total,"isolated key tests passed");
  cfg.method="mpm";
  setup(); play(71,180); play(72,180); assert.deepEqual(LOG.map(e=>e.ok),[false,true]);
  setup(); play(60,1500); assert.equal(LOG.length,1);
  play(60,200,.25); assert.equal(LOG.length,2);
  setup(); task={kind:"phrase",notes:["C4","D4","E4","F4"].map(dia),idx:0};
  for(let i=0;i<4;i++) play([60,62,64,65][i],180,.1,[null,60,62,64][i]);
  assert.deepEqual(LOG.map(e=>e.heard),["C4","D4","E4","F4"]); assert.equal(task.idx,4);
  setup(); midiPort={}; midiEvent({data:[144,71,100]}); midiEvent({data:[144,71,0]}); midiEvent({data:[144,72,100]});
  assert.deepEqual(LOG.map(e=>e.ok),[false,true]); midiPort=null;
  task={kind:"chord",notes:["C4","E4","G4"].map(dia),idx:0};
  an={fftSize:8192,getFloatFrequencyData(){}}; fbuf=new Float32Array(4096);
  for(const keys of [[60,64,67],[60,64],[60,64,67,71]]){
    fbuf.fill(-100);
    for(const k of keys) fbuf[Math.round(hzOf(k)*8192/48000)]=-24;
    fbuf[Math.round(hzOf(60)*3*8192/48000)]=-34;
    assert.equal(compareChord(chordKeys()).ok,keys.length===3);
  }
  console.log("Correction, sustained and repeated notes, overlapping phrase, MIDI and chord checks passed");
}
