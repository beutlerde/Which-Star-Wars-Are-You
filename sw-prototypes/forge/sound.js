// Short licensed mechanical samples with original pitch envelopes and synthesized calls.
const sounds=(()=>{
  const cache=new Map(),playing=new Set();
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
  // Schedule on the audio clock, including the gaps between syllables.
  // Each personality has its own register, articulation and melodic shape.
  const voices=new Set();
  function call(voice,notes){
    const ctx=audio();if(!ctx)return;
    for(const node of voices)node.stop();
    voices.clear();
    const start=ctx.currentTime+.009;
    function syllable(at,duration,type,pitches,level,attack=.009,release=.045,vibrato=0){
      const osc=ctx.createOscillator(),gain=ctx.createGain(),t=start+at;
      osc.type=type;
      osc.frequency.setValueAtTime(pitches[0],t);
      pitches.slice(1).forEach((hz,i)=>osc.frequency.exponentialRampToValueAtTime(hz,t+duration*(i+1)/(pitches.length-1)));
      gain.gain.setValueAtTime(0,t);
      gain.gain.linearRampToValueAtTime(level,t+attack);
      gain.gain.linearRampToValueAtTime(level*.81,t+duration-release);
      gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
      function play(node){
        playing.add(node);voices.add(node);
        node.onended=()=>{playing.delete(node);voices.delete(node)};
        node.start(t);node.stop(t+duration+.002);
      }
      if(vibrato){
        const lfo=ctx.createOscillator(),depth=ctx.createGain();
        lfo.frequency.value=voice===2?14:6.3;depth.gain.value=vibrato;
        lfo.connect(depth).connect(osc.frequency);play(lfo);
      }
      osc.connect(gain).connect(ctx.destination);play(osc);
    }
    switch(voice){
      case 0: // Clipped uplink followed by a questioning chirp.
        syllable(0,.074,'square',[820,1020],.035);
        syllable(.095,.082,'sine',[1880,1440],.079);
        syllable(.217,.235,'sine',[807,967,1820,1530],.088,.01,.07,35);
        break;
      case 1:
        for(let j=0;j<4;j++){
          const f=notes[j]*.83;
          syllable(j*.143,.121,'triangle',[f*.78,f*1.5,f*.56],.106);
          syllable(j*.143+.03,.079,'sine',[f*1.74,f],.029);
        }
        break;
      case 2:
        for(const [at,len,hz] of [[0,.38,126],[.436,.51,91]]){
          syllable(at,len,'triangle',[hz*.76,hz*1.4,hz*.82],.147,.036,.13,7);
          syllable(at,len,'sawtooth',[hz*2.06,hz*2.7,hz*1.27],.031,.04,.11,12);
        }
        break;
      case 3:
        syllable(0,1.014,'sine',[596,938,1349,1356,1346,1012,633],.082,.112,.19,23);
        break;
      case 4:
        for(let j=0;j<4;j++){
          const vol=.084*.53**j;
          syllable(.263*j,.095,'square',[587,587],vol*.47);
          syllable(.263*j+.103,.139,'sine',[880,880,760],vol);
        }
        break;
      case 5:
        notes.forEach((f,i)=>{
          const t=i*.159+(i===4?.143:0);
          syllable(t,.473,'sine',[f,f],.084,.006,.44);
          syllable(t,.233,'sine',[f*2.012,f*2],.026,.004,.213);
        });
    }
  }
  function blade(on){
    sample('arc',on?.51:.29,on?1.27:1.81);
    sample('surge',.31,on?.96:1.35);
    sample('lock',.117,1.74);
    if(on){sweep(76,356,108,.88,.18,10);sweep(842,1351,189,.399,.065,55)}
    else sweep(430,179,48,.574,.143,14);
  }
  // Follow the stone's pausable lift instead of playing a fixed-length clip.
  let stone=[];
  function liftStone(){
    const ctx=audio();if(!ctx)return;
    dropStone();
    stone=[72,146,219].map((hz,i)=>{
      const node=ctx.createOscillator(),amp=ctx.createGain();
      node.type=i?'sine':'triangle';node.frequency.value=hz;amp.gain.value=0;
      node.connect(amp).connect(ctx.destination);node.start();
      return {node,amp,hz};
    });
  }
  function stonePower(ms){
    const weight=Math.min(1,ms/640,Math.max(0,(4240-ms)/1180));
    stone.forEach(({node,amp,hz},i)=>{
      const now=node.context.currentTime;
      node.frequency.setTargetAtTime(hz*(1+.35*Math.min(1,ms/2100)+.023*Math.sin(ms*.027+i)),now,.073);
      amp.gain.setTargetAtTime(weight*(.81+.16*Math.sin(ms*.009+i))*[.075,.052,.028][i],now,.049);
    });
  }
  function dropStone(){
    stonePower(0);
    for(const {node} of stone)node.stop(node.context.currentTime+.19);
    stone=[];
  }
  function silence(){dropStone();voices.clear();for(const node of playing)node.stop();playing.clear()}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()});
  return {blade,sample,call,silence,liftStone,stonePower,dropStone};
})();
