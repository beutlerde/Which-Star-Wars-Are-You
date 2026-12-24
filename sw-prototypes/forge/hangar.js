const hangarKey='sw_hangar_v1';
function matchingShip(craft){
  const design=JSON.stringify(craft);
  return hangarData.fleet.find(s=>JSON.stringify(s.craft)===design);
}
function shipPicture(craft){
  return matchingShip(craft)?.image||asset('art/yard-hull'+craft.hull+'.webp');
}
function loadHangar(storage){
  let data;
  try{data=JSON.parse(storage.getItem(hangarKey))}catch{}
  const fleet=[];
  if(Array.isArray(data?.fleet)){
    for(const row of data.fleet.slice(0,24)){
      const craft=readStarship(row?.craft);
      if(craft&&typeof row.name==='string'&&row.name.trim()){
        const image=typeof row.image==='string'&&row.image.length<120000&&/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(row.image)?row.image:null;
        fleet.push({name:row.name.trim().slice(0,22),craft,image});
      }
    }
  }
  const records=flightLessons.map((_,i)=>Number.isSafeInteger(data?.records?.[i])?Math.min(99,Math.max(0,data.records[i])):0);
  return {craft:readStarship(data?.craft)||newStarship(),fleet,records,assigned:!!data?.assigned};
}
const hangarData=loadHangar((()=>{try{return localStorage}catch{}})());
function persistHangar(){
  try{localStorage.setItem(hangarKey,JSON.stringify(hangarData));return true}
  catch{notify('Storage unavailable. This ship lasts for this visit.');return false}
}
function yardRenderer(canvas){
  const T=THREE,ctx=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  const engine=ctx&&new T.WebGLRenderer({canvas,context:ctx,alpha:true,antialias:true});
  const flat=!engine&&canvas.getContext('2d'),scene=new T.Scene(),view=new T.PerspectiveCamera(28,1,.1,90);
  const rig=new T.Group();scene.add(rig);
  let obj,width,height,extent,center,old;
  if(engine){
    engine.toneMapping=T.ACESFilmicToneMapping;engine.toneMappingExposure=1.15;
    lightWorkshop(T,scene,engine);
    scene.add(new T.HemisphereLight(0xddeaff,0x938574,.81));
    const rim=new T.DirectionalLight(0xffcb83,1.7);rim.position.set(-2,2,-6);scene.add(rim);
  }
  function dispose(){
    if(!obj)return;
    obj.ship.traverse(o=>{
      if(o.isMesh)o.geometry.dispose();
      if(o.material){o.material.map?.dispose();o.material.bumpMap?.dispose();o.material.dispose()}
    });
    rig.clear();obj=null;
  }
  function rebuild(c,bot){
    dispose();
    obj=assembleStarship(T,c,bot);
    const ship=obj.ship;rig.add(ship);
    center=obj.bounds.getCenter(new T.Vector3());
    ship.position.copy(center).negate();
    const d=obj.bounds.getSize(new T.Vector3());
    extent=Math.max(d.x,d.y,d.z);
    old=null;
  }
  // A simple depth-sorted projection also shows the actual selected parts without WebGL.
  function project(){
    flat.clearRect(0,0,canvas.width,canvas.height);
    rig.updateMatrixWorld(true);view.updateMatrixWorld();
    const pv=new T.Matrix4().multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);
    const items=[],v=new T.Vector3();
    rig.traverse(o=>{
      if(!o.isMesh)return;
      let colors=o.material.userData.shades;
      if(!colors)colors=o.material.userData.shades=Array.from({length:12},(_,i)=>o.material.color.clone().multiplyScalar(.25+i*.11).getStyle());
      const mat=new T.Matrix4().multiplyMatrices(pv,o.matrixWorld);
      const pos=o.geometry.attributes.position,idx=o.geometry.index?.array;
      const pts=[];
      for(let i=0;i<pos.count;i++){
        v.fromBufferAttribute(pos,i).applyMatrix4(mat);pts.push([(1+v.x)*canvas.width/2,(1-v.y)*canvas.height/2,v.z]);
      }
      for(let j=0;j<(idx?.length||pos.count);j+=3){
        const a=pts[idx?idx[j]:j],b=pts[idx?idx[j+1]:j+1],c=pts[idx?idx[j+2]:j+2];
        if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))<.38)continue;
        v.fromBufferAttribute(o.geometry.attributes.normal,idx?idx[j]:j).transformDirection(o.matrixWorld);
        items.push([a[2]+b[2]+c[2],a,b,c,colors[Math.round(clamp(5+v.y*4-v.x*2+v.z*2,0,11))]]);
      }
    });
    items.sort((a,b)=>b[0]-a[0]);
    for(const [,a,b,c,color] of items){
      flat.fillStyle=flat.strokeStyle=color;flat.lineWidth=.58;
      flat.beginPath();flat.moveTo(a[0],a[1]);flat.lineTo(b[0],b[1]);flat.lineTo(c[0],c[1]);flat.closePath();flat.fill();flat.stroke();
    }
  }
  function draw(w,h,{yaw,pitch,zoom,roll=-.09,t=0,key,travel=0,burn,fold=0,launch=0}){
    if(!obj||!w||!h)return;
    if(width!==w||height!==h){
      width=w;height=h;
      const ratio=Math.min(2,devicePixelRatio||1,1650/Math.max(w,h));
      if(engine){engine.setPixelRatio(ratio);engine.setSize(w,h,false)}
      else{canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)}
      old=null;
    }
    if(old)obj.animate(t,key,travel,burn,fold);
    rig.rotation.set(pitch,yaw,roll,'ZXY');
    if(!old){
      rig.position.set(0,0,0);obj.animate(0);
      // Fit the default three-quarter pose tightly, then preserve scale during a drag.
      const rotation=rig.rotation.clone();
      rig.rotation.set(.497,hangarData.craft.hull===2?-1.05:-.704,-.103,'ZXY');
      rig.updateMatrixWorld(true);
      const b=new T.Box3().setFromObject(rig,true),dim=b.getSize(new T.Vector3());
      const ratio=Math.max(dim.x/(w*.89),dim.y/(h*(h<316?.49:.572)),extent/(h*1.29));
      old={dist:ratio*h*2.01+dim.z*.258,offset:b.getCenter(new T.Vector3())};
      rig.rotation.copy(rotation);obj.animate(t,key,travel,burn,fold);
    }
    const lift=!reduced.matches&&engine?.032*Math.sin(t*1.67):0;
    view.aspect=w/h;view.position.set(0,0,old.dist/zoom);
    view.updateProjectionMatrix();
    const off=old.offset;
    rig.position.set(-off.x,-off.y+lift+(h<330?.033:.022)*view.position.z+launch*.94,-launch*launch*52);
    if(engine)engine.render(scene,view);else project();
  }
  // Photograph the fitted parts or passenger with the same lights as the workbench.
  function portrait(crew=false){
    if(crew&&!obj.passenger)return null;
    obj.animate(0);
    const tile=document.createElement('canvas');
    tile.width=tile.height=crew?256:180;
    const copy=(crew?obj.passenger:obj.ship).clone();
    copy.position.set(0,0,0);copy.rotation.set(0,0,0);
    rig.clear();rig.add(copy);rig.position.set(0,0,0);
    rig.rotation.set(crew?.085:.497,crew?-.34:hangarData.craft.hull===2?-1.05:-.704,crew?0:-.103,'ZXY');
    try{
      const b=new T.Box3().setFromObject(rig,true),d=b.getSize(new T.Vector3());
      rig.position.copy(b.getCenter(new T.Vector3())).negate();
      const size=Math.min(canvas.height,canvas.width);
      view.aspect=canvas.width/canvas.height;
      view.position.set(0,0,Math.max(d.x,d.y)*2.15*canvas.height/size+d.z*.39);
      view.updateProjectionMatrix();
      if(engine)engine.render(scene,view);else project();
      tile.getContext('2d').drawImage(canvas,(canvas.width-size)/2,(canvas.height-size)/2,size,size,0,0,tile.width,tile.height);
      return tile.toDataURL('image/webp',.9);
    }finally{
      rig.clear();rig.add(obj.ship);rig.position.set(0,0,0);
    }
  }
  return {rebuild,draw,dispose,portrait,flat:!!flat};
}
function createHangar(getBot){
  const yard=$('shipyard'),canvas=$('vessel'),row=$('dock-info'),cards=$('fittings'),dialog=$('yard-modal'),content=$('yard-content');
  const state=hangarData;
  const labels=['Hull','Wings','Engine','Cockpit','Guns','Paint','Crew'],symbols=['ship','wings','drive','cockpit','optic','coat','head'];
  const keys=Object.keys(shipParts),past=[],future=[],touches=new Map();
  let renderer,flights,key='hull',page=0,frame=0,idle=0,spinStart,from,pose,change='',pinch,launchAt,folded=false,flight=false;
  function button(parent,name,action,cls='outline',symbol){
    const el=document.createElement('button');el.type='button';el.className=cls;el.textContent=name;el.onclick=action;
    if(symbol)el.insertAdjacentHTML('afterbegin',icon(symbol));parent.append(el);return el;
  }
  function factoryPose(){
    return {yaw:state.craft.hull===2?-1.05:-.704,pitch:.497,zoom:1};
  }
  function cue(){
    if(!frame&&!yard.hidden&&!flight)frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(yard.hidden||flight||document.hidden)return;
    const still=reduced.matches,duration=still?1:clamp((now-spinStart)/1190,0,1);
    const launch=launchAt?clamp((now-launchAt)/(still?200:2230),0,1):0;
    const v=pose;
    const ease=n=>n*n*(3-2*n);
    const aim=launch?ease(Math.min(1,launch*2.1)):0;
    const extension=change==='wings'?(folded?ease(duration):1-ease(duration)):Number(folded);
    const heat=launch?Math.min(1,.1+launch*3):change==='engine'?.1+Math.sin(Math.PI*duration):.045;
    const x=from&&duration<1?1-ease(Math.min(duration*1.67,1)):0;
    const yaw=v.yaw+(from?from.yaw-v.yaw:0)*x,pitch=v.pitch+(from?from.pitch-v.pitch:0)*x;
    renderer.draw(canvas.clientWidth,canvas.clientHeight,{
      yaw:yaw+(Math.PI/2-yaw)*aim,pitch:pitch+(.181-pitch)*aim,
      zoom:v.zoom+(1-v.zoom)*aim,launch:still?0:Math.max(0,(launch-.47)*2.06),burn:heat,
      roll:-.103*(1-aim)+(change==='paint'?.079*Math.sin(2*Math.PI*duration):0),
      t:still?0:now/1000,fold:extension*(1-aim),key:change,travel:(1-Math.min(1,duration*1.9))**2
    });
    if(launch>=1){launchAt=null;openFlight(false);return}
    if(launch||duration<1)cue();
    else if(!renderer.flat&&!still)idle=setTimeout(cue,48);
  }
  function updateTools(){
    $('undo-ship').disabled=!past.length;$('redo-ship').disabled=!future.length;
    $('reset-ship').disabled=JSON.stringify(state.craft)===JSON.stringify(newStarship(state.craft.hull));
    const [name,model]=hullCatalog[state.craft.hull];
    const saved=matchingShip(state.craft);
    $('ship-title').textContent=saved?.name||name;
    $('hull-model').textContent=saved&&saved.name!==name?name:model;
  }
  function rebuild(part=''){
    const c=state.craft;
    renderer.rebuild(c,getBot());change=part;spinStart=performance.now();
    from=null;
    if(part==='hull'||!pose||!part){pose=factoryPose();folded=false}
    else if(part==='engine'||part==='cockpit'||part==='crew'||part==='guns'||part==='paint'||part==='wings'){
      from=pose;
      pose={...factoryPose(),yaw:part==='engine'?2.339:part==='cockpit'?-1.016:factoryPose().yaw,
        pitch:part==='crew'?.746:part==='wings'?.616:.428};
      if(part==='wings')folded=false;
    }
    updateTools();cue();
  }
  function commit(c,part=''){
    if(JSON.stringify(c)!==JSON.stringify(state.craft)){
      past.push(state.craft);if(past.length>80)past.shift();
      future.length=0;state.craft=c;persistHangar();
    }
    rebuild(part);show(key);
    if(part==='engine')sounds.sample('launch',.29,1.35-.076*c.engine);
    else if(part==='guns')sounds.sample('lock',.2,1.06);
    else if(part==='crew'&&c.crew&&!muted)sounds.sample('talk',.103,1.25);
    else if(part){sounds.sample('servo',.2,1.27);sounds.sample('lock',.18,1.17,.31)}
  }
  function history(back,forward){
    if(!back.length)return;
    forward.push(state.craft);state.craft=back.pop();persistHangar();rebuild();show(key);
  }
  function modal(title){
    $('yard-heading').textContent=title;content.replaceChildren();
    if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
  }
  $('close-yard').onclick=()=>dialog.close();
  function paintMenu(){
    modal('Custom paint');
    const chosen=shipColors(state.craft).slice();
    ['Hull','Stripes','Trim','Engine glow'].forEach((name,i)=>{
      const label=document.createElement('label');label.className='lacquer';label.textContent=name;
      const color=document.createElement('input');color.type='color';color.value=chosen[i];
      color.oninput=()=>{chosen[i]=color.value};
      label.append(color);content.append(label);
    });
    let wear=state.craft.wear;
    choices(['Pristine','Used','Weathered'],wear,n=>wear=n);
    button(content,'Apply paint',()=>{dialog.close();commit({...state.craft,colors:chosen},'paint')},'primary');
  }
  function choices(names,sel,choose){
    const div=document.createElement('div');div.className='yard-row';content.append(div);
    names.forEach((name,i)=>{
      const b=button(div,name,()=>{
        [...div.children].forEach((node,j)=>node.setAttribute('aria-pressed',i===j));choose(i);
      });
      b.setAttribute('aria-pressed',sel===i);
    });
  }
  function cabinMenu(){
    modal('Cockpit interior');
    let {seat,ornament}=state.craft;
    content.append('Seat and console');choices(['Graphite','Leather','Ivory'],seat,i=>seat=i);
    content.append('Dashboard');choices(['Radar','Crystal','Trophy'],ornament,i=>ornament=i);
    button(content,'Step inside',()=>{dialog.close();commit({...state.craft,seat,ornament});openFlight(true)},'primary');
  }
  function saveMenu(){
    modal('Name your ship');
    const f=document.createElement('form'),label=document.createElement('label'),input=document.createElement('input');
    label.textContent='Ship name';input.maxLength=22;input.placeholder=hullCatalog[state.craft.hull][0];input.autocomplete='off';
    label.append(input);f.append(label);content.append(f);
    f.append('Your saved ship can fly on the homeworld map.');
    const save=button(f,'Save to my ships',null,'primary','save');save.type='submit';
    f.onsubmit=e=>{
      e.preventDefault();
      const name=input.value.trim()||input.placeholder;
      function storeShip(){
        state.fleet=state.fleet.filter(r=>r.name!==name);
        state.fleet.unshift({name,craft:state.craft,image:renderer.portrait()});state.assigned=true;updateTools();cue();
        dialog.close();if(persistHangar())notify(name+' saved · Ready for flight');
      }
      if(state.fleet.some(r=>r.name===name)){
        modal('Replace this ship?');content.append('Update your saved '+name+' with the current design?');
        button(content,'Replace',storeShip,'primary');button(content,'Choose another name',saveMenu);
      }else if(state.fleet.length>=24){
        modal('Hangar full');content.append('Remove a saved ship to make room. Your current design is safe.');
        button(content,'My ships',library);
      }else storeShip();
    };
  }
  function library(){
    modal('My ships');
    if(!state.fleet.length)content.append('Your hangar is waiting. Save your first ship to keep a copy here.');
    for(const saved of state.fleet){
      const div=document.createElement('div');div.className='yard-row';content.append(div);
      const b=button(div,'',()=>{
        dialog.close();state.assigned=true;commit(saved.craft);persistHangar();show('hull');
        notify(saved.name+' ready');
      });
      const img=new Image();img.alt='';img.src=saved.image||shipPicture(saved.craft);
      const span=document.createElement('span'),small=document.createElement('small');
      span.textContent=saved.name;small.textContent=hullCatalog[saved.craft.hull][0]+' · '+(saved.craft.colors?'Custom paint':shipPaints[saved.craft.paint][0]);
      span.append(small);b.append(img,span);
      const del=button(div,'',()=>{
        modal('Remove ship?');content.append('Remove '+saved.name+' from My ships?');
        button(content,'Remove',()=>{state.fleet=state.fleet.filter(r=>r!==saved);updateTools();persistHangar();library()},'primary');
        button(content,'Cancel',library);
      },'round','trash');del.setAttribute('aria-label','Remove '+saved.name);
    }
    button(content,'Save current ship',saveMenu,'primary');
    button(content,'Fly to a homeworld',()=>{state.assigned=true;persistHangar();location.hash='homeworld'});
  }
  function card(parent,k,i){
    const b=button(parent,shipParts[k][i],()=>{
      if(dialog.open)dialog.close();commit(shipPart(state.craft,k,i),k);
    },'fixture');
    if(k==='paint'){
      const sw=document.createElement('span');sw.className='swatches';
      for(const color of shipPaints[i].slice(1)){
        const chip=document.createElement('i');chip.style.backgroundColor=color;sw.append(chip);
      }
      b.prepend(sw);
    }else{
      const img=new Image();img.alt='';img.draggable=false;img.src=asset('art/yard-'+k+i+'.webp');b.prepend(img);
    }
    b.insertAdjacentHTML('beforeend',icon('tick'));b.dataset.option=i;
    b.setAttribute('aria-pressed',state.craft[k]===i&&!(k==='paint'&&state.craft.colors));
  }
  function show(k,start){
    key=k;row.replaceChildren();cards.replaceChildren();
    const opts=shipParts[k],n=opts.length;
    page=start??Math.min(Math.floor(state.craft[k]/6)*6,n-6);
    [...$('craft-tabs').children].forEach((el,i)=>el.setAttribute('aria-pressed',keys[i]===k));
    if(n>6){
      const prev=button(row,'',()=>show(k,page?Math.floor((page-1)/6)*6:n-6),'round','previous');
      prev.setAttribute('aria-label','Previous options');
      row.append((page+1)+'–'+(page+6)+' of '+n);
      const next=button(row,'',()=>show(k,page+6<n?Math.min(n-6,page+6):0),'round','next');
      next.setAttribute('aria-label','More options');
      if(k==='paint')button(row,'Custom',paintMenu,'outline','coat');
      button(row,'View all',()=>{
        modal(k==='hull'?'Choose a hull':'Paint schemes');
        const grid=document.createElement('div');grid.className='ship-grid';content.append(grid);
        opts.forEach((_,i)=>card(grid,k,i));
      },'outline','grid');
    }else if(k==='crew'){
      row.append(state.craft.crew?getBot().name+' · '+opts[state.craft.crew]:'Flying solo');
      button(row,'Droid Bay',()=>location.hash='droid','outline','head');
    }else if(k==='cockpit'){
      row.append('Canopy glass');button(row,'Interior',cabinMenu,'outline','cockpit');
    }else if(k==='wings'){
      row.append('Choose a wing style');
      if(![2].includes(state.craft.hull))button(row,folded?'Open wings':'Fold wings',()=>{
        folded=!folded;change='wings';spinStart=performance.now();from=null;cue();show(k);sounds.sample('servo',.21,.94);
      },'outline','wings');
    }else row.append(k==='engine'?'Tap an engine to test the thrust':'Choose your defense');
    for(let i=page;i<Math.min(n,page+6);i++)card(cards,k,i);
  }
  keys.forEach((k,i)=>button($('craft-tabs'),labels[i],()=>show(k),'',symbols[i]));
  $('yard-library').onclick=library;$('save-ship').onclick=saveMenu;
  $('undo-ship').onclick=()=>history(past,future);$('redo-ship').onclick=()=>history(future,past);
  $('reset-ship').onclick=()=>{
    modal('Restore this hull?');content.append('Return to the factory parts and paint. Your saved ships stay in My ships.');
    button(content,'Restore original',()=>{dialog.close();commit(newStarship(state.craft.hull))},'primary');
    button(content,'Cancel',()=>dialog.close());
  };
  $('yard-chapters').onclick=()=>$('forge-chapters').click();
  $('yard-sound').onclick=()=>$('sound').click();
  function adjust(){
    from=null;pose.pitch=clamp(pose.pitch,-1.46,1.46);
    pose.zoom=clamp(pose.zoom,.59,2.6);pose.yaw%=2*Math.PI;cue();
  }
  $('align-ship').onclick=()=>{pose=factoryPose();adjust()};
  $('zoom-ship').onclick=()=>{pose.zoom=pose.zoom>1?1:1.73;adjust()};
  const distance=()=>{const [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)};
  canvas.onpointerdown=e=>{
    if(launchAt)return;
    touches.set(e.pointerId,e);canvas.setPointerCapture(e.pointerId);
    if(touches.size===2)pinch=distance()/pose.zoom;
  };
  canvas.onpointermove=e=>{
    const last=touches.get(e.pointerId);if(!last||launchAt)return;
    touches.set(e.pointerId,e);
    if(touches.size===2)pose.zoom=distance()/Math.max(1,pinch);
    else{pose.yaw+=(e.x-last.x)*.012;pose.pitch+=(e.y-last.y)*.009}
    adjust();
  };
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>touches.delete(e.pointerId);
  canvas.onwheel=e=>{e.preventDefault();pose.zoom*=Math.exp(-e.deltaY*.002);adjust()};
  canvas.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();pose.yaw+=e.key==='ArrowLeft'?-.19:e.key==='ArrowRight'?.19:0;
    pose.pitch+=e.key==='ArrowUp'?-.118:e.key==='ArrowDown'?.118:0;adjust();
  };
  function openFlight(inside){
    flight=true;cancelAnimationFrame(frame);frame=0;
    yard.classList.remove('departing');yard.classList.add('flying');
    $('sortie').hidden=false;$('drydock').inert=$('dock-deck').inert=true;
    flights ||= createFlight(getBot,returnToDock);
    flights.open(inside,renderer.portrait(true));
  }
  function returnToDock(){
    flight=false;$('sortie').hidden=true;flights?.stop();yard.classList.remove('departing','flying');
    $('drydock').inert=$('dock-deck').inert=false;launchAt=null;cue();
  }
  $('cab-view').onclick=()=>openFlight(true);
  $('take-off').onclick=()=>{
    if(launchAt)return;
    state.assigned=true;persistHangar();launchAt=performance.now();
    $('drydock').inert=$('dock-deck').inert=true;
    $('launch-status').textContent=(getBot().pilot||'Captain')+' · Cleared for launch';
    yard.classList.add('departing');sounds.sample('launch',.58);cue();
  };
  new ResizeObserver(cue).observe(canvas);
  document.addEventListener('visibilitychange',()=>{if(!yard.hidden&&launchAt&&document.hidden)returnToDock();cue()});
  function open(){
    yard.hidden=false;renderer ||= yardRenderer(canvas);
    rebuild();show('hull');
  }
  function stop(){
    if(yard.hidden)return;
    if(dialog.open)dialog.close();
    yard.hidden=true;returnToDock();renderer.dispose();
    cancelAnimationFrame(frame);clearTimeout(idle);frame=0;touches.clear();
  }
  return {open,stop};
}
