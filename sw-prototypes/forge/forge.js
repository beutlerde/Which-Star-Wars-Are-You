function asset(path){return path}
const $ = id => document.getElementById(id);
const icons = {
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

const catalog = {
  crystal: ['Kyber crystal','Blue','Green','Purple','Yellow','Red','White'],
  emitter: ['Emitter','Sentinel','Turbine','Spire','Vanguard','Talon','Beacon'],
  control: ['Switch','Classic','Slider','Dual','Halo','Matrix','Dial'],
  grip: ['Grip','Ranger','Ridged','Slotted','Leather','Ivory','Circuit'],
  pommel: ['Pommel','Pulse','Vented','Bastion','Flare','Reactor','Ion'],
  finish: ['Finish','Silver','Gunmetal','Copper','Gold','Ceramic','Obsidian']
};
const categories=Object.keys(catalog);
const palette=['#33b6ff','#32ec77','#bb6dff','#ffc92a','#ff493b','#d9eeff'];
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
  if(!power||muted||document.hidden)return;
  const ctx=audio();
  if(!ctx)return;
  const gain=ctx.createGain();
  gain.gain.setValueAtTime(0,ctx.currentTime);
  gain.gain.linearRampToValueAtTime(.036,ctx.currentTime+.38);
  gain.connect(ctx.destination);
  const pitch=[88,98,82,110,73,117][build.crystal];
  const notes=[pitch,pitch+2,pitch*2.015].map(hz=>{
    const osc=ctx.createOscillator();
    osc.frequency.value=hz;osc.type='triangle';
    osc.connect(gain);osc.start();return osc;
  });
  hum={gain,notes,pitch};
}
function soundIcon(){
  const label=muted?'Enable sound':'Mute sound';
  $('sound').innerHTML=icon(muted?'mute':'sound');
  $('sound').title=label;
  $('sound').setAttribute('aria-label',label);
}
$('sound').onclick=()=>{
  muted=!muted;soundIcon();setHum();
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
function enableFitting(button,image,category,index){
  let start,carried,dragged=false;
  function fit(){select({...build,[category]:index},category)}
  button.onclick=e=>{if(!dragged || e.detail===0)fit()};
  button.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    dragged=false;
    start={x:e.clientX,y:e.clientY,id:e.pointerId};
    button.setPointerCapture(e.pointerId);
  };
  function overBench(e){
    const b=viewCanvas.getBoundingClientRect();
    return e.clientY>=b.top && e.clientY<=b.bottom && e.clientX>=b.left && e.clientX<=b.right;
  }
  button.onpointermove=e=>{
    if(start?.id!==e.pointerId)return;
    if(!carried){
      if(Math.hypot(e.clientX-start.x,e.clientY-start.y)<9)return;
      dragged=true;
      carried=image.cloneNode();
      carried.id='carried';
      document.body.append(carried);
    }
    carried.style.left=e.clientX+'px';
    carried.style.top=e.clientY+'px';
    $('studio').classList.toggle('receiving',overBench(e));
    $('hint').textContent=overBench(e)?'Release to fit':'Drag here';
  };
  function end(e){
    if(start?.id!==e.pointerId)return;
    if(e.type==='pointerup' && carried && overBench(e))fit();
    start=null;carried?.remove();carried=null;
    $('studio').classList.remove('receiving');
    $('hint').textContent='Drag to rotate';
  }
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=end;
}

function renderOptions() {
  const options=$('options');
  options.replaceChildren();
  options.setAttribute('aria-labelledby','tab-'+tab);
  catalog[tab].slice(1).forEach((name,i)=>{
    const button=document.createElement('button');
    button.className='part';
    button.style.setProperty('--tint',tab==='crystal'?palette[i]:'#829dbc');
    button.setAttribute('aria-pressed',build[tab]===i);
    const image=document.createElement('img');
    image.alt='';
    image.draggable=false;
    if(tab==='crystal')image.className='gem';
    image.src=asset('art/'+(tab==='crystal'?'kyber':tab)+'-'+i+'.webp');
    button.innerHTML='<span class="part-name">'+name+'</span><span class="tick">'+icon('tick')+'</span>';
    button.prepend(image);
    enableFitting(button,image,tab,i);
    options.append(button);
  });
}
function switchTab(name) {
  tab=name;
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
  if(changed && power)setHum();
  for(const [i,button] of Array.from($('options').children).entries()){
    button.setAttribute('aria-pressed',i===build[tab]);
  }
  document.documentElement.style.setProperty('--energy',palette[build.crystal]);
  model.update(build);
  view.swap=component;
  swapStart=performance.now();
  if(component==='crystal')tone(554+build.crystal*47,1109+build.crystal*94,.51,.095);
  else {
    tone(205,80,.19,.105,'triangle');
    tone(1240,750,.09,.034);
  }
  navigator.vibrate?.(12);
  invalidate();
}
$('randomize').onclick=()=>{
  const next={};
  for(const key of categories)next[key]=Math.floor(Math.random()*(catalog[key].length-1));
  home();select(next,'all');
};
$('ignite').onclick=()=>{
  power=!power;
  home();
  view.swap=null;
  $('ignite').setAttribute('aria-pressed',power);
  $('igniteText').textContent=power?'Retract':'Ignite';
  document.body.classList.toggle('lit',power);
  if(power){
    tone(52,430,.66,.14,'sawtooth');
    tone(120,880,.4,.115,'triangle');
    navigator.vibrate?.([18,30,44]);
  } else tone(430,58,.56,.105,'sawtooth');
  setHum();
  invalidate();
};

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
    Number.isInteger(s.build?.[k]) && s.build[k]>=0 && s.build[k]<catalog[k].length-1));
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
    const img=document.createElement('img');
    img.src=asset('art/kyber-'+item.build.crystal+'.webp');img.alt='';
    const desc=document.createElement('span');desc.textContent=item.name;
    const sub=document.createElement('small');
    sub.textContent=['crystal','emitter','finish'].map(k=>catalog[k][item.build[k]+1]).join(' · ');
    desc.append(sub);load.append(img,desc);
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
