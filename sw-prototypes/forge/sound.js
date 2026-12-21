// Short licensed mechanical samples with original pitch envelopes and synthesized calls.
const sounds=(()=>{
  const cache=new Map(),playing=new Set();
  let phrase=0;
  async function sample(name,level=.2,rate=1,delay=0){
    const ctx=audio();
    if(!ctx)return;
    const when=ctx.currentTime+delay;
    try{
      if(!cache.has(name))cache.set(name,fetch(asset('art/'+name+'.mp3')).then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes)));
      const buffer=await cache.get(name);
      if(muted||document.hidden||ctx.currentTime>when+.52)return;
      const node=ctx.createBufferSource(),gain=ctx.createGain();
      node.buffer=buffer;node.playbackRate.value=rate;gain.gain.value=level;
      node.connect(gain).connect(ctx.destination);
      playing.add(node);node.onended=()=>playing.delete(node);node.start(Math.max(ctx.currentTime,when));
    }catch{cache.delete(name)}
  }
  function sweep(start,peak,end,seconds,volume,wobble=0){
    const ctx=audio();if(!ctx)return;
    const now=ctx.currentTime,osc=ctx.createOscillator(),amp=ctx.createGain();
    osc.frequency.setValueAtTime(start,now);
    osc.frequency.exponentialRampToValueAtTime(peak,now+seconds*.44);
    osc.frequency.exponentialRampToValueAtTime(end,now+seconds);
    if(wobble){
      const mod=ctx.createOscillator(),depth=ctx.createGain();
      mod.frequency.value=22;depth.gain.value=wobble;mod.connect(depth).connect(osc.frequency);
      mod.start();mod.stop(now+seconds);
    }
    amp.gain.setValueAtTime(.0001,now);amp.gain.exponentialRampToValueAtTime(volume,now+.011);
    amp.gain.exponentialRampToValueAtTime(.0001,now+seconds);
    osc.connect(amp).connect(ctx.destination);osc.start();osc.stop(now+seconds);
    playing.add(osc);osc.onended=()=>playing.delete(osc);
  }
  function call(voice,notes){
    const token=++phrase;
    const speed=[94,78,158,168,138,116][voice],pitch=[1.33,1.26,1.19,1.18,1.49,1.08][voice];
    sample('talk',.153,1.25+voice*.081);
    notes.forEach((hz,i)=>setTimeout(()=>{
      if(phrase!==token||muted||document.hidden)return;
      const f=hz*pitch*(.97+Math.random()*.06),last=i===notes.length-1;
      sweep(f*.89,f*(i%2?.78:1.36),last?f*.53:f*1.09,speed*(last?.0039:.00177),.101,voice===2?19:49);
      if(last||i===0)sweep(f*1.62,f*2.07,f*1.39,.126,.032);
    },i*speed));
  }
  function blade(on){
    sample('arc',on?.51:.29,on?1.27:1.81);
    sample('surge',.31,on?.96:1.35);
    sample('lock',.117,1.74);
    if(on){sweep(76,356,108,.88,.18,10);sweep(842,1351,189,.399,.065,55)}
    else sweep(430,179,48,.574,.143,14);
  }
  function silence(){phrase++;for(const node of playing)node.stop();playing.clear()}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()});
  return {blade,sample,call,silence};
})();
