function asset(path){return path}
const $ = id => document.getElementById(id);
const icons = {
  ship:'<path d="m12 2 3 10 7 6v2l-9-3v4h-2v-4l-9 3v-2l7-6zM7 10v4m10-4v4M12 8v4"/>',
  wings:'<path d="M2 5l8 4v10l-8-8zM22 5l-8 4v10l8-8zM2 8l8 5m12-5-8 5"/>',
  cockpit:'<path d="m2 16 2-8 4-4h8l4 4 2 8-4 4H6zM10 4 8 15m6-11 2 11M3 17l5-2h8l5 2"/>',
  drive:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 3v4m9 5h-4M7 12H3m9 9v-4"/>',
  coat:'<path d="M12 3a9 9 0 0 0 0 18c3 0 1-3 3-5s6 1 6-4a9 9 0 0 0-9-9Z"/><circle cx="8" cy="9" r="1"/><circle cx="13" cy="7" r="1"/><circle cx="17" cy="11" r="1"/><circle cx="7" cy="14" r="1"/>',
  undo:'<path d="M9 5 3 11l6 6M3 11h11a7 7 0 0 1 7 7"/>',
  redo:'<path d="m15 5 6 6-6 6m6-6H10a7 7 0 0 0-7 7"/>',
  revert:'<path d="M3 4v6h6M3.4 10a9 9 0 1 1 1.9 8M12 7v5l3 2"/>',
  head:'<rect x="3" y="7" width="18" height="13" rx="4"/><path d="M9 12v3m6-3v3M12 7V4m-11 8v3m22-3v3"/><circle cx="12" cy="3" r="1"/>',
  body:'<path d="M8 5V3h8v2m-9 14v2h10v-2M3 6h18v10l-3 3H6l-3-3z"/><circle cx="12" cy="12" r="3"/>',
  magnify:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M10 7v6m-3-3h6"/>',
  optic:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m10 11 1-1"/>',
  gear:'<path d="M5 20h14M9 20l3-11 3 11M7 4a7 7 0 0 0 0 10M17 4a7 7 0 0 1 0 10M4 1a11 11 0 0 0 0 16M20 1a11 11 0 0 1 0 16"/><circle cx="12" cy="9" r="2"/>',
  voice:'<path d="M2 10v4m4-8v12m4-15v18m4-12v6m4-9v12m4-8v4"/>',
  globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  bolt:'<path d="M14 1 4 14h7l-1 9 10-13h-7z"/>',
  previous:'<path d="m15 5-7 7 7 7"/>',
  next:'<path d="m9 5 7 7-7 7"/>',
  grid:'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
  crest:'<path fill="currentColor" stroke="none" d="m12 0 1 4-1 12-1-12ZM2 4l5 5 3 7-5-4Zm20 0-5 5-3 7 5-4ZM.8 10l5 5 5 3 1.2 5-7-5zm22.4 0-5 5-5 3-1.2 5 7-5Z"/><path d="M8.5 5.8h7" stroke-width="1"/>',
  sound:'<path d="m11 4-6 5H2v6h3l6 5zM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/>',
  mute:'<path d="m11 4-6 5H2v6h3l6 5zM16 9l6 6m0-6-6 6"/>',
  collection:'<path d="M3 8h18v12H3zM5 5h14M8 2h8M10 12h4"/>',
  shuffle:'<path d="M3 6h3c4 0 7 12 11 12h4m-3-3 3 3-3 3M3 18h3c1.7 0 3-1.7 4.2-3.5M14 9.5C15 7.5 16.5 6 18 6h3m-3-3 3 3-3 3"/>',
  orbit:'<path d="M9 7c-4 .5-7 2.5-7 5s4.5 5 10 5 10-2 10-5c0-2.3-2.7-4.2-6.5-4.8M6.5 4 10 7 7.5 10"/><circle cx="12" cy="12" r="1.3"/>',
  minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',
  focus:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/><circle cx="12" cy="12" r="3"/>',
  power:'<path stroke-width="2.1" d="M12 2v10m-5-7a9 9 0 1 0 10 0"/>',
  save:'<path d="M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-4-7 4z"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  crystal:'<path d="m12 1 7 6-1 10-6 6-6-6L5 7zM5 7l4 1 3-7 3 7 4-1m-10 1 .5 8 2.5 7 2.5-7 .5-8M6 17l3.5-1h5l3.5 1"/>',
  emitter:'<path d="m4 8 16-5v11H4zM6 17h12M7 20h10M8 10v2m4-3v3m4-4v4"/>',
  control:'<rect x="3" y="6" width="18" height="12" rx="6"/><circle cx="15" cy="12" r="3"/>',
  grip:'<path d="M6 3h12v18H6zM6 7l12-3M6 11l12-3M6 15l12-3M6 19l12-3"/>',
  pommel:'<path d="M5 4h14v12l-3 4H8l-3-4zM5 8h14M5 12h14M5 16h14"/>',
  finish:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10m-5-7 2 1m-2-5 2 1"/>',
  tick:'<path stroke-width="2.5" d="m5 12 4.5 4.5L19 7"/>'
};
function icon(name) {
  return '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
}
$('crest').innerHTML=icon('crest');
document.querySelectorAll('[data-icon]').forEach(node=>node.innerHTML=icon(node.dataset.icon));

const viewCanvas=$('view');
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const libraryKey='sw_forge_collection_v1';
let tab='crystal';
let build=Object.fromEntries(categories.map(k=>[k,0]));
let power=false;
let muted=false;
let model;
let noticeTimer;
const view={width:0,height:0,angle:.202,roll:0,yaw:-.19,zoom:1,lift:0,time:0,
            focus:0,blade:0,separation:0,swap:null};
function notify(text){
  $('notice').textContent=text;
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>$('notice').textContent='',2300);
}

// Oscillators ramp both pitch and volume so even rapid taps start and stop cleanly.
let audioContext, hum;
function audio() {
  if(muted)return;
  const Context=window.AudioContext || window.webkitAudioContext;
  if(!Context)return;
  audioContext ||= new Context();
  if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
  return audioContext;
}
function tone(start,end,duration,level,type='sine') {
  const ctx=audio();
  if(!ctx)return;
  const osc=ctx.createOscillator(),volume=ctx.createGain(),now=ctx.currentTime;
  osc.type=type;
  osc.frequency.setValueAtTime(start,now);
  osc.frequency.exponentialRampToValueAtTime(end,now+duration);
  volume.gain.setValueAtTime(.0001,now);
  volume.gain.exponentialRampToValueAtTime(level,now+.012);
  volume.gain.exponentialRampToValueAtTime(.0001,now+duration);
  osc.connect(volume).connect(ctx.destination);
  osc.start(now);
  osc.stop(now+duration);
}
function setHum() {
  if(hum){
    const now=audioContext.currentTime;
    hum.gain.gain.setTargetAtTime(0,now,.025);
    hum.notes.forEach(osc=>osc.stop(now+.18));
    hum=null;
  }
  if(!power||muted||document.hidden||$('forge').hidden)return;
  const ctx=audio();
  if(!ctx)return;
  const gain=ctx.createGain();
  gain.gain.setValueAtTime(0,ctx.currentTime);
  gain.gain.linearRampToValueAtTime(.036,ctx.currentTime+.38);
  gain.connect(ctx.destination);
  const pitch=89+crystals[build.crystal][1]*.17;
  const notes=[pitch,pitch+1.59,pitch*2.015,pitch*.503].map(hz=>{
    const osc=ctx.createOscillator();
    osc.frequency.value=hz;osc.type='triangle';
    osc.connect(gain);osc.start();return osc;
  });
  hum={gain,notes,pitch};
}
function soundIcon(){
  const label=muted?'Enable sound':'Mute sound';
  for(const btn of [$('sound'),$('bot-sound'),$('voyage-sound'),$('yard-sound')]){
    btn.innerHTML=icon(muted?'mute':'sound');
    btn.title=label;
    btn.setAttribute('aria-label',label);
  }
}
$('sound').onclick=()=>{
  muted=!muted;if(muted)sounds.silence();soundIcon();setHum();
  if(!muted)tone(440,780,.17,.07);
};
soundIcon();
document.addEventListener('visibilitychange',setHum);

const clamp=(value,a,b)=>Math.max(a,Math.min(b,value));
function home(){
  Object.assign(view,{angle:.202,roll:0,yaw:-.19,zoom:1});
  updateZoom();
  invalidate();
}
function updateZoom(){
  $('out').disabled=view.zoom<=.62;
  $('in').disabled=view.zoom>=1.85;
}
function zoomTo(value){
  view.zoom=clamp(value,.62,1.85);
  updateZoom();
  invalidate();
}
$('out').onclick=()=>zoomTo(view.zoom-.2);
$('in').onclick=()=>zoomTo(view.zoom+.2);
// Browsers can suppress a synthesized click immediately after a fast fling.
$('home').onpointerup=e=>{if(e.pointerType==='touch')home()};
$('home').onclick=home;
const pointers=new Map();
function spread(){
  const [a,b]=[...pointers.values()];
  return Math.hypot(a.x-b.x,a.y-b.y);
}
viewCanvas.onpointerdown=e=>{
  const {pointerId:id,clientX:x,clientY:y}=e;
  pointers.set(id,{x,y,startX:x,startY:y,tap:pointers.size===0});
  if(pointers.size>1)for(const p of pointers.values())p.tap=false;
  viewCanvas.setPointerCapture(id);
};
viewCanvas.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);
  if(!prev)return;
  const initial=pointers.size===2?spread():0;
  const dx=e.clientX-prev.x,dy=e.clientY-prev.y;
  Object.assign(prev,{x:e.clientX,y:e.clientY});
  if(Math.hypot(e.clientX-prev.startX,e.clientY-prev.startY)>6)prev.tap=false;
  if(pointers.size===2) {
    if(initial>2)zoomTo(view.zoom*spread()/initial);
  } else {
    if(sideView){
      view.angle=clamp(view.angle+(dx-dy)*.005,-1.3,1.3);
      invalidate();return;
    }
    view.roll+=dy*.015;
    view.yaw=clamp(view.yaw+dx*.007,-1.32,1.32);
    view.angle=clamp(view.angle+dy*.001,-.49,.62);
    if(hum){
      hum.notes[0].frequency.setTargetAtTime(hum.pitch+Math.min(80,Math.hypot(dx,dy)*2),audioContext.currentTime,.024);
      hum.notes[0].frequency.setTargetAtTime(hum.pitch,audioContext.currentTime+.045,.05);
    }
    invalidate();
  }
};
viewCanvas.onpointerup=e=>{
  if(!pointers.get(e.pointerId)?.tap)return;
  const p=model.switchPoint(), rect=viewCanvas.getBoundingClientRect();
  if(Math.hypot(p.x-(e.clientX-rect.left),p.y-(e.clientY-rect.top))<Math.max(24,rect.width*.021)){
    $('ignite').click();
  }
};
viewCanvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
viewCanvas.addEventListener('wheel',e=>{
  e.preventDefault();zoomTo(view.zoom*Math.exp(-e.deltaY*.001));
},{passive:false});
viewCanvas.onkeydown=e=>{
  if(sideView&&e.key.startsWith('Arrow')){
    e.preventDefault();
    view.angle=clamp(view.angle+(['ArrowLeft','ArrowDown'].includes(e.key)?-.1:.1),-1.3,1.3);
    invalidate();return;
  }
  switch(e.key){
    case 'ArrowLeft':view.yaw=Math.max(-1.32,view.yaw-.1);break;
    case 'ArrowRight':view.yaw=Math.min(1.32,view.yaw+.1);break;
    case 'ArrowUp':view.roll-=.25;break;
    case 'ArrowDown':view.roll+=.25;break;
    case 'Home':home();break;
    default:return;
  }
  e.preventDefault();invalidate();
};

// A tap fits a component immediately. A drop anywhere over the workbench
// fits it into the correct socket, even if a small finger covers the hilt.
function enableFitting(button,image,fit,bench=$('studio'),hint=$('hint'),page=pageBy){
  let start,carried,dragged=false;
  button.onclick=e=>{if(!dragged || e.detail===0)fit()};
  button.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    dragged=false;
    start={x:e.clientX,y:e.clientY,id:e.pointerId};
    button.setPointerCapture(e.pointerId);
  };
  function overBench(e){
    const b=bench.getBoundingClientRect();
    return e.clientY>=b.top && e.clientY<=b.bottom && e.clientX>=b.left && e.clientX<=b.right;
  }
  button.onpointermove=e=>{
    if(start?.id!==e.pointerId)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(!carried && e.pointerType==='touch' && Math.abs(dx)>14 && Math.abs(dx)>1.5*Math.abs(dy)){
      start.paging=true;
      dragged=true;
    }
    if(start.paging)return;
    if(!carried){
      if(Math.hypot(dx,dy)<16)return;
      dragged=true;
      carried=image.cloneNode();
      carried.id='carried';
      document.body.append(carried);
    }
    carried.style.left=e.clientX+'px';
    carried.style.top=e.clientY+'px';
    bench.classList.toggle('receiving',overBench(e));
    hint.textContent=overBench(e)?'Release to fit':'Drag here';
  };
  function end(e){
    if(start?.id!==e.pointerId)return;
    if(e.type==='pointerup'){
      if(carried && overBench(e))fit();
      else if(start.paging && Math.abs(e.clientX-start.x)>36)page(e.clientX<start.x?1:-1);
    }
    start=null;carried?.remove();carried=null;
    bench.classList.remove('receiving');
    hint.textContent='Drag to rotate';
  }
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=end;
}

// Keep the original large touch targets. Pages overlap by one part so the
// last page is full, and swiping horizontally leaves upward drags free to fit.
const slots=6;
const stride=slots-1;
let first=0;
const total=()=>catalog[tab].length-1;
function revealSelected(){
  first=Math.floor(Math.max(0,build[tab]-1)/stride)*stride;
}
function pageBy(step){
  const end=total()-slots;
  first=step<0?(first===0?end:Math.max(0,first-stride)):(first===end?0:Math.min(first+stride,end));
  renderOptions();
  tone(370,570,.088,.046);
}
$('previous').onclick=()=>pageBy(-1);
$('next').onclick=()=>pageBy(1);
$('options').onkeydown=e=>{
  if(!['PageUp','PageDown'].includes(e.key))return;
  e.preventDefault();
  pageBy(e.key==='PageUp'?-1:1);
  $('options').firstElementChild.focus();
};

// Draw the same transparent sprite everywhere, including a drag in progress.
// The artwork encodes brightness over black. Move it into alpha so even a
// composited, scrolling iOS dialog needs no filters or backdrop blending.
const gemSources=new Map(),gemSprites=new Map();
function crystalSprite(index){
  if(gemSprites.has(index))return gemSprites.get(index);
  const source=index<6?index:0;
  if(!gemSources.has(source)){
    const image=new Image();
    image.src=asset('art/kyber-'+source+'.webp');
    gemSources.set(source,image.decode().then(()=>image));
  }
  const sprite=gemSources.get(source).then(texture=>{
    const size=224;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(texture,0,0,size,size);
    const pixels=ctx.getImageData(0,0,size,size);
    const rgba=pixels.data;
    const colors=darkCore(index)?['#dceaff','#514689','#3b375b','#b0bdff']:crystals[index].slice(2);
    const stops=colors.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)));
    for(let p=0;p<rgba.length;p+=4){
      const r=rgba[p],g=rgba[p+1],b=rgba[p+2];
      const light=Math.max(r,g,b);
      if(light<=10){rgba[p+3]=0;continue}
      const alpha=light/255;
      if(index<6){
        for(let k=0;k<3;k++)rgba[p+k]/=alpha;
      }else{
        // Project the color stops along the long axis of the crystal.
        const x=(p/4%size)/size,y=Math.floor(p/4/size)/size;
        const t=clamp(.52*(x-.5)+.88*(.5-y)+.5,0,1)*(stops.length-1);
        const a=Math.floor(t),next=Math.min(stops.length-1,a+1);
        // Preserve the cut stone's white glints and translucent midtones.
        const glint=Math.min(1,(r*.86+g*.14)/light);
        for(let k=0;k<3;k++){
          const tint=stops[a][k]+(stops[next][k]-stops[a][k])*(t-a);
          rgba[p+k]=tint+(255-tint)*glint;
        }
      }
      rgba[p+3]=light;
    }
    ctx.putImageData(pixels,0,0);
    return canvas.toDataURL();
  });
  gemSprites.set(index,sprite);
  return sprite;
}
function artwork(category,i){
  const image=document.createElement('img');
  image.alt='';
  image.draggable=false;
  if(category==='crystal'){
    image.className='gem';
    crystalSprite(i).then(src=>image.src=src).catch(()=>{
      // A local folder opened with file:// can deny canvas pixel access.
      image.classList.add('unprocessed');
      image.src=asset('art/kyber-'+(i<6?i:5)+'.webp');
    });
  }else image.src=asset('art/'+category+'-'+i+'.webp');
  return image;
}
function makeOption(category,i,expanded){
  const button=document.createElement('button');
  button.className='part';
  button.dataset.index=i;
  button.style.setProperty('--tint',category==='crystal'?palette[i]:'#829dbc');
  button.setAttribute('aria-pressed',build[category]===i);
  const image=artwork(category,i);
  button.innerHTML='<span class="part-name">'+catalog[category][i+1]+'</span><span class="tick">'+icon('tick')+'</span>';
  button.prepend(image);
  if(expanded)button.onclick=()=>{
    $('gallery').close();
    select({...build,[category]:i},category);
  };
  else enableFitting(button,image,()=>select({...build,[category]:i},category));
  return button;
}
function renderOptions(){
  const options=$('options');
  options.replaceChildren();
  options.setAttribute('aria-labelledby','tab-'+tab);
  for(let i=first;i<Math.min(first+slots,total());i++)options.append(makeOption(tab,i,false));
  $('range').textContent=(first+1)+'–'+Math.min(first+slots,total())+' of '+total();
}
$('browse').onclick=()=>{
  const grid=$('grid');
  $('gallery-title').textContent=catalog[tab][0];
  $('count').textContent=total()+' choices';
  grid.replaceChildren();
  for(let i=0;i<total();i++)grid.append(makeOption(tab,i,true));
  $('gallery').showModal();
  grid.scrollTop=0;
  grid.children[build[tab]].scrollIntoView({block:'nearest'});
};
$('gallery-close').onclick=()=>$('gallery').close();
$('gallery').onclick=e=>{
  if(e.target!==$('gallery'))return;
  const rect=e.target.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)e.target.close();
};
$('gallery').onclose=()=>$('grid').replaceChildren();
function switchTab(name) {
  tab=name;
  revealSelected();
  for(const btn of $('tabs').children){
    const selected=btn.id==='tab-'+name;
    btn.setAttribute('aria-selected',selected);
    btn.tabIndex=selected?0:-1;
  }
  renderOptions();
}
categories.forEach((name,i)=>{
  const button=document.createElement('button');
  button.id='tab-'+name;
  button.setAttribute('role','tab');button.setAttribute('aria-controls','options');
  button.innerHTML=icon(name)+'<span>'+catalog[name][0]+'</span>';
  button.onclick=()=>{switchTab(name);tone(550,380,.085,.05);};
  button.onkeydown=e=>{
    const next={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:categories.length-1}[e.key];
    if(next===undefined)return;
    e.preventDefault();
    switchTab(categories[(next+categories.length)%categories.length]);
    $('tab-'+tab).focus();
  };
  $('tabs').append(button);
});
switchTab(tab);
let swapStart=-Infinity, frame=0, last=0;
function select(next,component){
  const changed=next.crystal!==build.crystal;
  build=next;
  syncPaint();
  if(changed && power)setHum();
  if(build[tab]<first||build[tab]>=first+slots){
    revealSelected();
    renderOptions();
  }else{
    for(const button of $('options').children){
      button.setAttribute('aria-pressed',Number(button.dataset.index)===build[tab]);
    }
  }
  document.documentElement.style.setProperty('--energy',palette[build.crystal]);
  model.update(build);
  if(changed)window.dispatchEvent(new Event('kyberchange'));
  view.swap=component;
  swapStart=performance.now();
  if(component==='crystal')tone(crystals[build.crystal][1]*6,crystals[build.crystal][1]*12,.51,.095);
  else {
    tone(205,80,.19,.105,'triangle');
    tone(1240,750,.09,.034);
  }
  if(navigator.userActivation?.hasBeenActive)navigator.vibrate?.(12);
  invalidate();
}
$('randomize').onclick=()=>{
  const next={};
  for(const key of categories)next[key]=Math.floor(Math.random()*(catalog[key].length-1));
  if(build.paint)next.paint=build.paint;
  home();select(next,'all');
};
$('ignite').onclick=()=>{
  power=!power;
  home();
  view.swap=null;
  $('ignite').setAttribute('aria-pressed',power);
  $('igniteText').textContent=power?'Retract':'Ignite';
  document.body.classList.toggle('lit',power);
  sounds.blade(power);
  if(power)navigator.vibrate?.([18,30,44]);
  setHum();
  invalidate();
};

// Paint is stored separately from the six original part indices. Changing
// a shape keeps its paint. Returning to Original follows Finish again.
let paintZone='grip';
const paintKeys=Object.keys(paintZones);
function setPaintZone(key){
  paintZone=key;
  syncPaint();
}
function setPaint(color,clearAll=false){
  const paint=clearAll?{}:{...build.paint};
  if(color)paint[paintZone]=color;
  else delete paint[paintZone];
  const next={...build};
  if(Object.keys(paint).length)next.paint=paint;
  else delete next.paint;
  build=next;
  model.update(build);
  syncPaint();
  invalidate();
}
function syncPaint(){
  for(const button of $('zones').children){
    const name=button.dataset.zone;
    const active=paintZone===name;
    button.setAttribute('aria-pressed',active);
    button.style.setProperty('--dot',build.paint?.[name]||'transparent');
    button.classList.toggle('tinted',!!build.paint?.[name]);
  }
  const color=build.paint?.[paintZone]||null;
  const preset=swatches.findIndex(([,hex])=>hex===color);
  const label=preset===-1?color.toUpperCase():swatches[preset][0];
  $('color-label').textContent=paintZones[paintZone]+' · '+label;
  $('reset-paint').disabled=!build.paint;
  for(const [i,button] of Array.from($('swatches').children).entries()){
    if(button.tagName==='BUTTON')button.setAttribute('aria-pressed',preset===i);
  }
  $('custom-chip').classList.toggle('chosen',preset===-1);
  $('custom-chip').style.setProperty('--custom',preset===-1?color:'');
  $('custom-color').value=color||palette[build.crystal];
  $('colors').classList.toggle('tinted',!!build.paint);
}
function openPaint(open){
  if(open&&paintKeys.includes(tab))paintZone=tab;
  $('colors').setAttribute('aria-expanded',open);
  $('parts-bar').hidden=$('options').hidden=open;
  $('paint-bar').hidden=$('paint-options').hidden=!open;
  if(open)syncPaint();
  else $('colors').focus({preventScroll:true});
}
$('colors').onclick=()=>openPaint($('paint-bar').hidden);
$('done-paint').onclick=()=>openPaint(false);
$('reset-paint').onclick=()=>setPaint(null,true);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('paint-bar').hidden&&!$('drawer').open)openPaint(false);
});
for(const key of paintKeys){
  const button=document.createElement('button');
  button.dataset.zone=key;
  button.innerHTML=icon(key==='trim'?'finish':key)+'<span>'+paintZones[key]+'</span>';
  button.onclick=()=>setPaintZone(key);
  $('zones').append(button);
}
for(const [name,hex] of swatches){
  const button=document.createElement('button');
  button.title=name;
  button.setAttribute('aria-label',name);
  const disc=document.createElement('span');
  disc.className='chip'+(hex?'':' original');
  if(hex)disc.style.setProperty('--paint',hex);
  disc.innerHTML=icon('tick');
  if(['Gold','Lime','Aqua','White','Steel'].includes(name))disc.style.color='#041624';
  const label=document.createElement('span');
  label.className='color-name';label.textContent=name;
  button.append(disc,label);
  button.onclick=()=>{setPaint(hex);tone(332,594,.11,.048)};
  $('swatches').insertBefore(button,$('custom-chip'));
}
$('custom-color').oninput=e=>setPaint(e.target.value);
$('custom-color').onchange=e=>setPaint(e.target.value);
syncPaint();

const dialog=$('drawer');
dialog.setAttribute('aria-labelledby','dialog-title');
function openDialog(save){
  $('message').textContent='';
  $('dialog-title').textContent=save?'Save saber':'My sabers';
  $('naming').hidden=!save;
  $('saved').hidden=save;
  dialog.showModal();
}
function readCollection(){
  const parsed=JSON.parse(localStorage.getItem(libraryKey)||'[]');
  if(!Array.isArray(parsed))throw Error('Unavailable collection');
  return parsed.filter(s=>typeof s?.name==='string' && categories.every(k=>
    Number.isInteger(s.build?.[k]) && s.build[k]>=0 && s.build[k]<catalog[k].length-1)).map(item=>{
    const paint=validPaint(item.build.paint);
    if(Object.keys(paint).length)item.build.paint=paint;
    else delete item.build.paint;
    return item;
  });
}
function writeCollection(rows) {
  try{localStorage.setItem(libraryKey,JSON.stringify(rows));return true}
  catch{$('message').textContent='Storage is full or disabled. Allow storage to save this saber.';return false}
}
$('close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog) {
  const rect=dialog.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close();
}};
$('save').onclick=()=>{
  openDialog(true);
  $('saber-name').value=catalog.crystal[build.crystal+1]+' '+catalog.emitter[build.emitter+1];
  $('saber-name').select();
};
$('naming').onsubmit=e=>{
  e.preventDefault();
  const name=$('saber-name').value.trim();
  if(!name){$('message').textContent='Give your saber a name.';return}
  try{
    const rows=readCollection();
    rows.unshift({name,build:{...build}});
    if(!writeCollection(rows))return;
    dialog.close();notify('Saved to My sabers');tone(390,780,.41,.065);
  }catch{$('message').textContent='Allow device storage to save your saber.'}
};
function showCollection() {
  const saved=$('saved');
  saved.replaceChildren();
  let rows;
  try{rows=readCollection()}catch{$('message').textContent='Could not open this device’s collection.';return}
  if(!rows.length){
    $('message').textContent='Save a saber to keep it on this device.';
    return;
  }
  for(const [i,item] of rows.entries()){
    const row=document.createElement('div');
    row.className='saved-row';
    const load=document.createElement('button');
    const img=artwork('crystal',item.build.crystal);
    const desc=document.createElement('span');desc.textContent=item.name;
    const sub=document.createElement('small');
    sub.textContent=['crystal','emitter','finish'].map(k=>catalog[k][item.build[k]+1]).join(' · ');
    desc.append(sub);
    if(item.build.paint){
      const colors=document.createElement('span');
      colors.className='saved-colors';
      for(const [zone,hex] of Object.entries(item.build.paint)){
        const dot=document.createElement('span');
        dot.style.backgroundColor=hex;
        dot.title=paintZones[zone]+' '+hex;
        colors.append(dot);
      }
      desc.append(colors);
    }
    load.append(img,desc);
    load.onclick=()=>{dialog.close();home();select({...item.build},'all');};
    const remove=document.createElement('button');
    remove.className='round';remove.innerHTML=icon('trash');remove.setAttribute('aria-label','Delete '+item.name);
    remove.onclick=()=>{
      remove.textContent='Delete?';remove.className='outline';
      remove.onclick=()=>{
        const next=rows.filter((_,idx)=>idx!==i);
        if(writeCollection(next))showCollection();
      };
    };
    row.append(load,remove);saved.append(row);
  }
}
$('library').onclick=()=>{openDialog(false);showCollection()};
window.addEventListener('storage',e=>{
  if(e.key===libraryKey && dialog.open && !$('saved').hidden)showCollection();
});

function invalidate(){
  if(!frame)frame=requestAnimationFrame(draw);
}
function draw(now){
  frame=0;
  if($('forge').hidden)return;
  const dt=Math.min(.083,(now-last)/1000);
  last=now;
  const direction=power?1:-1;
  const speed=reduced.matches?1:dt*1.86;
  view.focus=clamp(view.focus+direction*speed,0,1);
  view.blade=clamp((view.focus-.19)*1.235,0,1);
  if(view.focus===1)view.blade=1;
  const phase=clamp((now-swapStart)/540,0,1);
  view.separation=(view.swap&&!reduced.matches)?Math.sin(phase*Math.PI)*(1-phase)*1.42:0;
  view.time=reduced.matches?0:now*.001;
  view.lift=.039*Math.sin(view.time*1.28);
  model.render(view);
  if(!reduced.matches) {
    if(phase<1 || (view.focus>0 && view.focus<1))invalidate();
    else if(!idle)idle=setTimeout(()=>{idle=0;invalidate()},36);
  }
}
function resize(){
  view.width=viewCanvas.clientWidth;
  view.height=viewCanvas.clientHeight;
  invalidate();
}
let idle=0;
const context=viewCanvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
const sideView=!context;
model=sideView?createSideView(viewCanvas,invalidate):createModel(viewCanvas,context);
reduced.addEventListener('change',invalidate);
model.update(build);
new ResizeObserver(resize).observe(viewCanvas);
resize();
