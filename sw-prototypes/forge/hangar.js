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
  const craft=readStarship(data?.craft)||newStarship();
  for(const item of [craft,...fleet.map(row=>row.craft)]){
    if(item.special&&!earnedPart(hero,records,item.special))item.special=0;
  }
  const best=Number.isFinite(data?.academy?.best)&&data.academy.best>0?data.academy.best:0;
  const stars=[1,2,3].includes(data?.academy?.stars)?data.academy.stars:0;
  const city={stars:[1,2,3].includes(data?.city?.stars)?data.city.stars:0,
    best:Number.isFinite(data?.city?.best)&&data.city.best>0?data.city.best:0};
  const bond=Number.isSafeInteger(data?.bond)?clamp(data.bond,0,50):0;
  return {craft,fleet,records,assigned:!!data?.assigned,academy:{best,stars},city,bond,gift:readStarship(data?.gift)};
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
    rig.traverseVisible(o=>{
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
  // The preview projects each moving barrel's own muzzle through the ship camera.
  const pulse=$('volley'),fx=pulse.getContext('2d');
  function fireEffect(age,w,h){
    if(age==null){if(!pulse.hidden)pulse.hidden=true;return}
    pulse.hidden=false;
    const c=hangarData.craft,kind=c.guns;
    const d=Math.min(2,devicePixelRatio||1);
    if(pulse.width!==Math.round(w*d)||pulse.height!==Math.round(h*d)){
      pulse.width=Math.round(w*d);pulse.height=Math.round(h*d);
    }
    fx.setTransform(d,0,0,d,0,0);fx.clearRect(0,0,w,h);
    const color=['#ff463a','#46ffac','#47caff','#ffb034','#ff7438','#7beaff'][kind];
    fx.globalAlpha=1;fx.lineCap='round';fx.shadowColor=color;fx.shadowBlur=13;
    const point=(g,x,y,z)=>{
      const v=new T.Vector3(x,y,z).applyMatrix4(g.matrixWorld).project(view);
      return [(1+v.x)*w/2,(1-v.y)*h/2];
    };
    function blast(x,y,r,alpha){
      const grad=fx.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,'#fff');grad.addColorStop(.19,color);grad.addColorStop(1,color+'00');
      fx.globalAlpha=alpha;fx.fillStyle=grad;fx.fillRect(x-r,y-r,2*r,2*r);
    }
    if(kind===5){
      const k=age/1.52,r=Math.min(w,h)*(.18+.34*Math.min(1,k*4));
      fx.save();fx.translate(w/2,h*.45);fx.scale(1,.68);fx.globalAlpha=Math.min(1,(1-k)*2);
      const bubble=fx.createRadialGradient(0,0,0,0,0,r);
      bubble.addColorStop(0,'#30c8ff00');bubble.addColorStop(.87,'#30c8ff27');bubble.addColorStop(1,'#70eaff94');
      fx.fillStyle=bubble;fx.strokeStyle=color;fx.lineWidth=1.7;
      fx.beginPath();fx.arc(0,0,r,0,Math.PI*2);fx.fill();fx.stroke();fx.restore();
      return;
    }
    const interval=[.44,.33,.55,.172,.248][kind],count=[3,4,2,7,5][kind];
    for(const [i,[g,x,y,z]] of obj.muzzles.entries()){
      const [mx,my]=point(g,x,y,z),[dx,dy]=point(g,x+.47,y,z);
      if(![mx,my,dx,dy].every(Number.isFinite))continue;
      blast(mx,my,kind===4?6:10,Math.min(.75,(1.51-age)*2));
      for(let j=0;j<count;j++){
        if(kind===4&&i%6!==j%6||kind===3&&i%4!==j%4)continue;
        const p=(age-j*interval-(kind===1?i%2*.11:0))/.45;
        if(p<0||p>=1)continue;
        const dist=Math.max(.1,Math.hypot(dx-mx,dy-my)),vx=(dx-mx)/dist,vy=(dy-my)/dist;
        const len=(kind===4?.47:1)*p*w*1.13,tail=Math.max(0,len-w*(kind===4?.09:.251));
        if(p<.46)blast(mx,my,21,1-p/.46);
        fx.globalAlpha=Math.min(1,3*(1-p));
        for(const [width,tone] of [[kind===2?10:6,color],[2.2,'white']]){
          fx.lineWidth=width;fx.strokeStyle=tone;fx.beginPath();fx.moveTo(mx+vx*tail,my+vy*tail);
          fx.lineTo(mx+vx*len,my+vy*len);fx.stroke();
        }
        if(kind===4)blast(mx+vx*len,my+vy*len,16,1-p);
      }
    }
  }
  function closeUp(type){
    const g=obj.sections.filter(item=>item.type===type).sort((a,b)=>b.z+b.y-a.z-a.y)[0]?.g;
    if(!g)return;
    if(type==='engine'&&[1,3].includes(hangarData.craft.hull)){
      return {g,at:new T.Vector3(-2.18,0,0),span:3.83};
    }
    if(type==='cockpit'){
      const [x,y,z,size]=obj.seats[0];
      return {g,at:new T.Vector3(x,y,z),span:size*1.96};
    }
    if(type==='engine'&&[5,7].includes(hangarData.craft.hull)){
      const [,end]=obj.motors.find(([mount])=>mount===g);
      const l=g.userData.driveLength;
      return {g,at:new T.Vector3((end+l*.27)/2,0,0),span:hangarData.craft.hull===7?3.11:l*1.91};
    }
    const bounds=new T.Box3().makeEmpty();
    for(const m of g.children)if(m.isMesh&&m.material!==undefined){
      if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
      m.updateMatrix();bounds.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrix));
    }
    const dim=bounds.getSize(new T.Vector3());
    return {g,at:bounds.getCenter(new T.Vector3()),span:Math.max(dim.x,dim.y,dim.z)*1.62};
  }
  function draw(w,h,{detail,amount,shot,yaw,pitch,zoom,roll=-.09,t=0,key,travel=0,burn,fold=0,launch=0}){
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
      const home=shipPose(hangarData.craft.hull);
      rig.rotation.set(home.pitch,home.yaw,home.roll,'ZXY');
      rig.updateMatrixWorld(true);
      const b=new T.Box3().setFromObject(rig,true),dim=b.getSize(new T.Vector3());
      const ratio=Math.max(dim.x/(w*.89),dim.y/(h*(h<316?.49:.572)),extent/(h*1.29));
      old={dist:ratio*h*2.01+dim.z*.258,offset:b.getCenter(new T.Vector3())};
      rig.rotation.copy(rotation);obj.animate(t,key,travel,burn,fold);
    }
    const lift=!reduced.matches&&engine?.032*Math.sin(t*1.67):0;
    const off=old.offset.clone();
    let distance=old.dist;
    if(!detail&&key==='wings'&&!launch){
      distance*=h/w>.79?1.181:1.076;
    }
    if(detail&&amount){
      old[detail]??=closeUp(detail);
      const focus=old[detail];
      if(focus){
        const at=focus.at.clone().applyQuaternion(focus.g.quaternion).add(focus.g.position).sub(center).applyQuaternion(rig.quaternion);
        off.lerp(at,amount);
        distance+=(focus.span*2.12*Math.max(1.04,h/w)+at.z-distance)*amount;
      }
    }
    view.aspect=w/h;view.position.set(0,0,distance/zoom);
    view.updateProjectionMatrix();

    rig.position.set(-off.x,-off.y+lift+(h<330?.033:.022)*view.position.z+launch*.94,-launch*launch*52);
    if(engine)engine.render(scene,view);
    else{
      // Reuse the expensive software projection while only the volley is moving.
      const poseKey=[yaw,pitch,roll,zoom,fold,launch,travel,amount,key,detail].join(',');
      if(shot==null||old.still!==poseKey)project();
      old.still=poseKey;
    }
    fireEffect(shot,w,h);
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
    const home=shipPose(hangarData.craft.hull);
    rig.rotation.set(crew?.085:home.pitch,crew?-.34:home.yaw,crew?0:home.roll,'ZXY');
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
  // A different hull starts with its factory silhouette. Keep unfinished
  // builds while browsing so a child can switch back without losing work.
  const drafts=new Map();
  function selectHull(hull){
    if(hull===state.craft.hull)return state.craft;
    const original=newStarship(hull);
    original.crew=state.craft.crew;
    if(compatiblePart(state.craft.special,hull))original.special=state.craft.special;
    return drafts.get(hull)||original;
  }
  const labels=['Hull','Wings','Engine','Cockpit','Guns','Paint','Crew'],symbols=['ship','wings','drive','cockpit','optic','coat','head'];
  const keys=Object.keys(shipParts),past=[],future=[],touches=new Map();
  let renderer,flights,key='hull',page=0,frame=0,idle=0,spinStart,from,pose,change='',pinch,launchAt,folded=false,flight=false;
  function button(parent,name,action,cls='outline',symbol){
    const el=document.createElement('button');el.type='button';el.className=cls;el.textContent=name;el.onclick=action;
    if(symbol)el.insertAdjacentHTML('afterbegin',icon(symbol));parent.append(el);return el;
  }
  let shotAt=null,detail='',focusStart=0;
  const inspectable=['engine','cockpit','guns'];
  function aimPart(k,close){
    detail=close?k:'';
    focusStart=performance.now();from=pose;spinStart=focusStart;
    pose={...factoryPose(),yaw:k==='engine'?2.21:k==='cockpit'?-.658:k==='guns'?-.31:k==='wings'?(state.craft.hull===2?-.906:-.424):factoryPose().yaw,
      pitch:k==='crew'?.746:k==='wings'?(state.craft.wings===3?.595:1.048):k==='guns'?.23:.398};
    if(k==='wings'){folded=false;change='wings'}
    const h=state.craft.hull;
    if(h===1||h===3){
      if(k==='wings')pose={...factoryPose(),pitch:h===1?.791:.6};
      if(k==='engine')pose={...factoryPose(),yaw:1.973,pitch:.209};
      if(k==='cockpit')pose={...factoryPose(),pitch:h===1?.269:.185,yaw:h===1?-.882:-1.012};
      if(k==='guns')pose={...factoryPose(),yaw:-.596,pitch:h===1?.509:.481};
    }
    if(h===10||h===12){
      if(k==='wings')pose={...factoryPose(),yaw:h===10?-1.257:-1.12,pitch:.214};
      if(k==='engine')pose={...factoryPose(),yaw:1.98,pitch:.158};
      if(k==='cockpit')pose={...factoryPose(),yaw:-1.007,pitch:.141};
      if(k==='guns')pose={...factoryPose(),yaw:-.523,pitch:-.122};
    }
    if(k==='special')pose=factoryPose();
    if(k==='guns'&&[2,5,9,11].includes(state.craft.hull))pose.pitch=-.29;
    if(state.craft.hull===2){
      if(k==='engine')pose.yaw=1.95;
      if(k==='guns')pose.yaw=close?-1.06:-.81;
      if(k==='cockpit')pose.yaw=-1.09;
    }
    if(k==='guns'&&close&&[5,7,9,11].includes(state.craft.hull)){
      pose.pitch=-.495;pose.yaw=-.648;
    }
    cue();
  }
  function shoot(){
    shotAt=performance.now();change='';from=null;
    aimPart('guns',false);shotAt+=reduced.matches?0:420;show('guns');
    const kind=state.craft.guns;
    const period=[.44,.33,.55,.172,.248,.6][kind];
    for(let i=0;i<[3,4,2,7,5,1][kind];i++)sounds.sample(kind===5?'surge':'arc',.135,[1.65,1.94,1.16,2.21,1.37,1.17][kind],Math.max(0,(shotAt-performance.now())/1000)+i*period);
    cue();
  }
  function factoryPose(){
    return shipPose(state.craft.hull);
  }
  function cue(){
    if(!frame&&!yard.hidden&&!flight)frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(yard.hidden||flight||document.hidden)return;
    const still=reduced.matches||renderer.flat&&shotAt!==null,duration=still?1:clamp((now-spinStart)/1190,0,1);
    const launch=launchAt?clamp((now-launchAt)/(still?200:2230),0,1):0;
    const v=pose;
    const ease=n=>n*n*(3-2*n);
    const aim=launch?ease(Math.min(1,launch*2.1)):0;
    const extension=change==='wings'?(folded?ease(duration):1-ease(duration)):Number(folded);
    const heat=launch?Math.min(1,.1+launch*3):change==='engine'?.1+Math.sin(Math.PI*duration):.045;
    const x=from&&duration<1?1-ease(Math.min(duration*1.67,1)):0;
    const yaw=v.yaw+(from?from.yaw-v.yaw:0)*x,pitch=v.pitch+(from?from.pitch-v.pitch:0)*x;
    const age=shotAt===null?null:(now-shotAt)/1000;
    if(age>=1.51)shotAt=null;
    renderer.draw(canvas.clientWidth,canvas.clientHeight,{
      detail,amount:(1-aim)*(still?1:ease(clamp((now-focusStart)/710,0,1))),shot:shotAt!==null&&age>=0?age:null,
      yaw:yaw+(Math.PI/2-yaw)*aim,pitch:pitch+(.181-pitch)*aim,
      zoom:v.zoom+(1-v.zoom)*aim,launch:still?0:Math.max(0,(launch-.47)*2.06),burn:heat,
      roll:v.roll*(1-aim)+(change==='paint'?.079*Math.sin(2*Math.PI*duration):0),
      t:still?0:now/1000,fold:extension*(1-aim),key:change,travel:(1-Math.min(1,duration*1.9))**2
    });
    if(launch>=1){launchAt=null;openFlight(false);return}
    if(launch||duration<1||shotAt!==null)cue();
    else if(!renderer.flat&&!still)idle=setTimeout(cue,48);
  }
  function updateTools(){
    $('undo-ship').disabled=!past.length;$('redo-ship').disabled=!future.length;
    $('reset-ship').disabled=JSON.stringify(state.craft)===JSON.stringify(newStarship(state.craft.hull));
    const [name,model]=hullCatalog[state.craft.hull];
    const saved=matchingShip(state.craft);
    $('ship-title').textContent=saved?.name||name;
    $('hull-model').textContent=rareParts[state.craft.special]?.name||(saved&&saved.name!==name?name:model);
  }
  function rebuild(part=''){
    const c=state.craft;
    renderer.rebuild(c,getBot());change=part;spinStart=performance.now();
    from=null;detail='';shotAt=null;
    if(part==='hull'||!pose||!part){pose=factoryPose();folded=false}
    else aimPart(part,inspectable.includes(part));
    updateTools();cue();
  }
  function commit(c,part=''){
    if(JSON.stringify(c)!==JSON.stringify(state.craft)){
      drafts.set(state.craft.hull,state.craft);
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
    drafts.set(state.craft.hull,state.craft);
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
    content.append('Canopy trim');choices(['Graphite','Leather','Ivory'],seat,i=>seat=i);
    content.append('Dashboard display');choices(['Radar','Crystal','Trophy'],ornament,i=>ornament=i);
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
    if(state.gift&&state.fleet.length<24){
      state.fleet.unshift({name:'Dad’s '+hullCatalog[state.gift.hull][0],craft:state.gift});
      state.gift=null;persistHangar();
    }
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
  function shop(selected=0){
    const c=state.craft;
    modal('Rare parts');
    const wallet=document.createElement('div');wallet.className='wallet';
    wallet.textContent=hero.credits+' Imperial Credits   ·   '+rareParts.filter((item,i)=>item&&earnedPart(hero,state.records,i)).length+' / '+(rareParts.length-1)+' collected';
    content.append(wallet);
    const fit=id=>{
      const item=rareParts[id];
      if(item&&!earnedPart(hero,state.records,id))return;
      const build=item&&!compatiblePart(id,c.hull)?selectHull(item.hull):c;
      dialog.close();commit({...build,special:id},'special');show('hull');
      notify(id?item.name+' fitted':'Part stored');
    };
    if(selected){
      const item=rareParts[selected],have=earnedPart(hero,state.records,selected);
      const available=item.hull<0?'All ships':hullCatalog[item.hull][0];
      const art=new Image();art.className='part-hero';content.append(art);
      const preview=i=>{
        art.src=asset('art/'+(i?'':'close-')+'special'+selected+'.webp');
        art.alt=item.name+(i?' on '+hullCatalog[Math.max(0,item.hull)][0]:' close-up');
      };
      preview(0);choices(['Close-up','On ship'],0,preview);
      const name=document.createElement('strong');name.textContent=item.name;content.append(name);
      content.append(available+' · '+rareBenefits[item.bonus],document.createElement('span'));
      content.lastChild.textContent=item.detail;
      if(have){
        if(c.special===selected)button(content,'Remove part',()=>fit(0),'primary');
        else button(content,compatiblePart(selected,c.hull)?'Equip part':'Switch ship & equip',()=>fit(selected),'primary');
      }else if(item.price&&hero.credits>=item.price){
        const buy=button(content,'Buy for '+item.price+' CR',()=>{
          buy.disabled=true;
          if(buyPart(journeyAccount,selected)){shop(selected);sounds.sample('lock',.32)}
          else{buy.disabled=false;buy.textContent='Could not save · Try again'}
        },'primary');
      }else{
        const mission=item.mission??0;
        content.append(item.price?'Earn '+(item.price-hero.credits)+' more credits in Starfighter Academy.':'Win '+flightLessons[mission][0]+' once in any ship to earn this part.');
        button(content,item.price?'Academy':'Play '+flightLessons[mission][0],()=>{
          dialog.close();openFlight(false,!item.price);
          if(!item.price)$('flight-panel').querySelector('[data-course="'+mission+'"]').click();
        },'primary');
      }
      button(content,'All rare parts',()=>shop());
      return;
    }
    content.append('Equip one bonus at a time. Win parts in flight or buy them once with credits.');
    const groups=[c.hull,-1,0,1,2,3];
    for(const hull of new Set(groups)){
      const items=rareParts.map((item,id)=>item?.hull===hull?id:0).filter(Boolean);
      if(!items.length)continue;
      const title=document.createElement('b');title.textContent=hull<0?'All ships':hullCatalog[hull][0];content.append(title);
      for(const id of items){
        const item=rareParts[id],have=earnedPart(hero,state.records,id);
        const b=button(content,'',()=>shop(id),'rare-row');b.dataset.rare=id;
        const img=new Image();img.alt='';img.src=asset('art/close-special'+id+'.webp');
        const desc=document.createElement('span');desc.textContent=item.name;
        const sub=document.createElement('small');sub.textContent=have||item.price?rareBenefits[item.bonus]:flightLessons[item.mission][0];
        const tag=document.createElement('em');tag.textContent=c.special===id?'Fitted':have?'Owned':item.price?item.price+' CR':'Win';
        desc.append(sub);b.append(img,desc,tag);b.setAttribute('aria-pressed',c.special===id);
      }
    }
  }
  function card(parent,k,i){
    const b=button(parent,partList(state.craft,k)[i],()=>{
      if(dialog.open)dialog.close();commit(k==='hull'?selectHull(i):shipPart(state.craft,k,i),k);
    },'fixture');
    if(k==='paint'){
      const sw=document.createElement('span');sw.className='swatches';
      for(const color of shipPaints[i].slice(1)){
        const chip=document.createElement('i');chip.style.backgroundColor=color;sw.append(chip);
      }
      b.prepend(sw);
    }else{
      const img=new Image();img.alt='';img.draggable=false;const h=state.craft.hull;
      const prefix=['wings','engine','cockpit'].includes(k)?'kit'+h+'-':'yard-';
      img.src=asset('art/'+prefix+k+i+'.webp');b.prepend(img);
    }
    b.insertAdjacentHTML('beforeend',icon('tick'));b.dataset.option=i;
    b.setAttribute('aria-pressed',state.craft[k]===i&&!(k==='paint'&&state.craft.colors));
  }
  function show(k,start){
    if(key!==k){
      shotAt=null;change='';
      if(inspectable.includes(k)||k==='wings')aimPart(k,inspectable.includes(k));
      else if(detail||key==='wings'||key==='guns'){detail='';pose=factoryPose();from=null;cue()}
    }
    yard.classList.toggle('inspecting',!!detail);
    key=k;row.replaceChildren();cards.replaceChildren();
    const h=state.craft.hull,kit=hullKits[h];
    const opts=partList(state.craft,k),n=opts.length;
    $('craft-tabs').children[1].lastChild.textContent=kit?.label||'Wings';
    $('craft-tabs').children[3].lastChild.textContent=h===3?'Bridge':'Cockpit';
    page=start??Math.min(Math.floor(state.craft[k]/6)*6,n-6);
    [...$('craft-tabs').children].forEach((el,i)=>el.setAttribute('aria-pressed',keys[i]===k));
    const inspect=()=>button(row,detail?'Whole ship':'Close-up',()=>{
      change='';shotAt=null;aimPart(k,!detail);show(k);
    },'outline',detail?'ship':'magnify');
    if(n>6){
      const prev=button(row,'',()=>show(k,page?Math.floor((page-1)/6)*6:n-6),'round','previous');
      prev.setAttribute('aria-label','Previous options');
      row.append((page+1)+'–'+(page+6)+' of '+n);
      const next=button(row,'',()=>show(k,page+6<n?Math.min(n-6,page+6):0),'round','next');
      next.setAttribute('aria-label','More options');
      if(k==='hull')button(row,'Rare parts',()=>shop(),'outline').id='rare-shop';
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
      button(row,'Interior',cabinMenu,'outline','cockpit');inspect();
    }else if(k==='wings'){
      if(h>0&&h<=3){row.append(kit.label+' · '+opts[state.craft.wings]);button(row,'Rare parts',()=>shop(),'outline')}
      else row.append(kit.label+' · '+opts[state.craft.wings]);
      if(h===0||h>3)button(row,folded?'Open wings':'Fold wings',()=>{
        folded=!folded;change='wings';spinStart=performance.now();from=null;cue();show(k);sounds.sample('servo',.21,.94);
      },'outline','wings');
    }else if(k==='guns'){
      button(row,state.craft.guns===5?'Test shield':'Test fire',shoot,'outline','optic');inspect();
    }else{
      button(row,'Test thrust',()=>{change='engine';spinStart=performance.now();from=null;sounds.sample('launch',.35);cue()},'outline','drive');
      inspect();
    }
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
  $('align-ship').onclick=()=>{detail='';pose=factoryPose();adjust();show(key)};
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
  function openFlight(inside,drills=false){
    flight=true;cancelAnimationFrame(frame);frame=0;
    yard.classList.remove('departing');yard.classList.add('flying');
    $('sortie').hidden=false;$('drydock').inert=$('dock-deck').inert=true;
    flights ||= createFlight(getBot,returnToDock,id=>{returnToDock();shop(id)});
    flights.open(inside,renderer.portrait(true),drills);
  }
  function historyToHangar(){window.history.replaceState(null,'','#hangar')}
  function returnToDock(){
    if(flight&&/^#(academy|coruscant|squadron|pair=.*)$/.test(location.hash))historyToHangar();
    flight=false;$('sortie').hidden=true;flights?.stop();yard.classList.remove('departing','flying');
    $('drydock').inert=$('dock-deck').inert=false;launchAt=null;cue();
  }
  $('cab-view').onclick=()=>openFlight(true);
  $('take-off').onclick=()=>{
    if(launchAt)return;
    shotAt=null;
    state.assigned=true;persistHangar();launchAt=performance.now();
    $('drydock').inert=$('dock-deck').inert=true;
    $('launch-status').textContent=(getBot().pilot||'Captain')+' · Cleared for launch';
    yard.classList.add('departing');sounds.sample('launch',.58);cue();
  };
  new ResizeObserver(cue).observe(canvas);
  document.addEventListener('visibilitychange',()=>{if(!yard.hidden&&launchAt&&document.hidden)returnToDock();cue()});
  function open(academy=false){
    yard.hidden=false;renderer ||= yardRenderer(canvas);
    rebuild();show('hull');
    if(academy)openFlight(false);
  }
  function stop(){
    if(yard.hidden)return;
    if(dialog.open)dialog.close();
    yard.hidden=true;returnToDock();renderer.dispose();
    cancelAnimationFrame(frame);clearTimeout(idle);frame=0;touches.clear();
  }
  return {open,stop};
}
