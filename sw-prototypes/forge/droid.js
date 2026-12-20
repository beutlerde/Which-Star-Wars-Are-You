// Keep the ceremony local. The only information in a share link is the room.
(()=>{
  const worlds=[
    ['Tatooine',0,'#ffc379','Twin suns'],
    ['Naboo',1,'#53e2a0','Lake country'],
    ['Coruscant',2,'#b491ff','City lights'],
    ['Mandalore',5,'#9ad6ff','Crystal plains']
  ];
  const parts={
    body:['R2-D2','BB-9E','Crawler','Scout probe','Walker','Hauler','C-3PO','B1 battle','Pit droid','Gonk','Mouse','K-2SO',
      'BB-8','Chopper','IG-11','HK-47','BD-1','D-O','L3-37','Probe','B2 super','Droideka','B1 security','2-1B','R5 unit',
      'Sentry','Dark trooper','Viper','Power droid','Red protocol','Green R-unit'],
    head:['Alloy dome','Split dome','Taper','Box','Visor','Turret','Protocol','B1','Pit hood','Power box','Wedge','Security','IG stack','Explorer','Cone','Probe','Angular','Helmet'],
    optic:['Survey','Twin','Beacon','Hood','Tracker','Scan bar','Gold eyes','Scout','Mono','Readout','Strip','Patrol','Binocular','Scope','Slits','Triad','Medic','Red ring'],
    gear:['Aerial','Relay','Dish','Strobe','Scope','Socket'],
    finish:finishes.map(row=>row[0]),
    voice:['Chirp','Giggle','Rumble','Whistle','Echo','Melody']
  };
  const order=[0,6,12,11,13,16,14,15,17,18,10,19,7,20,21,22,23,9,8,24,25,26,27,28,1,2,3,4,5,29,30];
  const choices=key=>key==='body'?order:parts[key].map((_,i)=>i);
  const labels=['Chassis','Head','Optics','Comms','Finish','Voice'];
  const hex=n=>'#'+n.toString(16).padStart(6,'0');
  const notes=[
    [520,980,810,1280],[840,1220,840,1220,1570],[196,247,165,294],
    [659,988,1318,1175],[980,740,980,740],[523,659,784,1047,1568]
  ];
  const names=['Pip','Sprocket','Fizz','Bolt','Mochi','Ziggy','Scout','Tinker','Pixel','Orbit','Biscuit','Bop'];
  const channels={shell:'Shell',stripe:'Trim',light:'Lights'};
  const keys=Object.keys(parts),modules=keys.slice(0,4),paints=Object.keys(channels);
  const source=(part,i)=>asset('art/bot-'+part+'-'+i+'.webp');
  const storage='sw_forge_droids_v1';
  const canvas=$('bot'),hangar=$('hangar'),buddy=$('buddy');
  const cells=[...document.querySelectorAll('.cell')];

  // Each homeworld has its own surface, atmosphere and terminator.
  function planet(canvas,id){
    const ctx=canvas.getContext('2d'),r=90;
    canvas.width=canvas.height=r*2;
    const pixels=ctx.createImageData(r*2,r*2);
    const tones=[[[167,96,53],[255,223,159]],[[16,87,155],[117,177,91]],
      [[42,49,99],[160,147,177]],[[56,120,155],[210,231,248]]];
    const [low,high]=tones[id];
    const hash=(x,y)=>Math.abs(Math.sin(x*155.13+y*384.39)*45235.45)%1;
    const mix=(a,b,k)=>a+(b-a)*k;
    function noise(x,y){
      const X=Math.floor(x),Y=Math.floor(y);
      return mix(mix(hash(X,Y),hash(X+1,Y),x-X),mix(hash(X,Y+1),hash(X+1,Y+1),x-X),y-Y);
    }
    for(let py=0;py<r*2;py++)for(let px=0;px<r*2;px++){
      const x=(px-r)/r,y=(py-r)/r,z2=1-x*x-y*y;
      if(z2<0)continue;
      const z=Math.sqrt(z2),u=Math.atan2(x,z)+3,v=Math.asin(y)+u*.3;
      const light=clamp(.56*z-.55*x-.65*y,0,1);
      const rim=(1-z)**3;
      let f=0;
      for(let s=3;s<130;s*=2)f+=noise(u*s,v*s)*(1.7/s)**.89;
      const cloud=Math.max(0,noise(u*7,(v+.2*f)*18)+.25*f-.76);
      if(id===0)f=.6*f+.27*noise(u*2,12*v+4*f);
      if(id===1)f=clamp((f-.595)*14,0,1);
      const street=id===2&&(hash(Math.floor(u*50),Math.floor(v*70))>.87||Math.sin(v*120)>.986);
      for(let k=0;k<3;k++){
        const ground=mix(low[k],high[k],f)+cloud*(id===1?290:100);
        const glow=street?[238,160,56][k]*(1-light):0;
        pixels.data[(py*2*r+px)*4+k]=ground*(.14+1.05*light)+glow+rim*(k*22+55+65*light);
      }
      pixels.data[(py*2*r+px)*4+3]=Math.min(255,z2*16000);
    }
    ctx.putImageData(pixels,0,0);
  }

  function valid(row){
    return row&&typeof row.name==='string'&&typeof row.pilot==='string'&&typeof row.id==='string'&&
      Number.isInteger(row.world)&&worlds[row.world]&&
      keys.every(k=>Number.isInteger(row[k])&&!!parts[k][row[k]])&&
      paints.every(k=>/^#[0-9a-f]{6}$/i.test(row[k]));
  }
  function loadFleet(){
    try{return JSON.parse(localStorage.getItem(storage)).filter(valid)}catch{return []}
  }
  function saveFleet(){
    try{localStorage.setItem(storage,JSON.stringify(fleet));return true}
    catch{notify('Storage is full or unavailable. Your droid is here for this visit.');return false}
  }
  function fresh(){
    return {id:'',name:'Pip',pilot:'Captain',world:0,head:0,body:0,optic:0,gear:5,finish:4,voice:0,
      shell:droidKits[0][4],stripe:droidKits[0][5],light:palette[worlds[0][1]]};
  }
  let fleet=loadFleet(),active=fleet[0],bot={...active||fresh()};
  let mode='forge',category='body',machine,worldChosen=false,forgeTouched=false;
  let action='',started=0,partChange=-Infinity,partKey='',wakeTime=-Infinity;
  let yaw=-.29,pitch=0,look=.22,zoom=1,request=0,nextFrame=0,drag;
  let timer,beeps=[],bubbleTimer;
  function chirp(i=bot.voice){
    beeps.forEach(clearTimeout);
    if(muted)return;
    audio();
    const tune=notes[i],speed=[94,74,165,166,142,120][i];
    beeps=tune.map((hz,j)=>setTimeout(()=>{
      if(!document.hidden)tone(hz,i===3?tune[j+1]||hz:hz*(j%2?.91:1.12),
        speed*.0016,.078*(i===4&&j>1?.36:1),[1,2,5].includes(i)?'triangle':'sine');
    },speed*j));
  }
  function cue(){
    if(!request)request=requestAnimationFrame(drawBot);
  }
  function react(kind='wave',sound=true){
    action=kind;started=performance.now();
    if(sound)chirp(mode==='forge'?active.voice:bot.voice);
    cue();
  }
  function resetPose(){
    yaw=bot.body===6?-.131:-.29;pitch=0;look=.22;zoom=1;
    $('close-look').setAttribute('aria-pressed',false);
    action='';drag=null;cue();
  }
  function refresh(){
    machine ||= createDroidModel(canvas,cue);
    machine.update(mode==='forge'?active:bot);
    hangar.style.setProperty('--signal',bot.light);
    hangar.dataset.frame=bot.body;
    cue();
  }
  function drawBot(now){
    request=0;
    const mini=mode==='forge';
    if(!machine||document.hidden||(mini&&!active))return;
    const still=reduced.matches,elapsed=(now-started)/1000;
    const u=clamp(elapsed/(action==='spin'?1.32:1.78),0,1),curve=u*u*(3-2*u);
    const happy=action&&u<1?Math.min(1,u*5,(1-u)*4):0;
    const waking=clamp((now-wakeTime)/660,0,1);
    const sleep=mode==='arrival'||mode==='link-up'?1:mode==='waking'&&!still?1-waking:0;
    const spin=action==='spin'&&!still?curve*Math.PI*2:0;
    const lift=still?0:Math.sin(Math.PI*u)*happy*(action==='spin'?.34:.16);
    const swap=still?0:Math.pow(1-clamp((now-partChange)/410,0,1),2)*.35;
    if(mode==='builder'&&category==='finish'&&pendingFinishes.length&&!sheet)paintPreviews();
    machine.render({w:canvas.clientWidth,h:canvas.clientHeight,t:still?0:now*.001,yaw:mini?.31:yaw,
      zoom:mini?1:zoom,pitch:mini?0:pitch,look:mini?.63:look,sleep,joy:still?Number(action!==''&&u<1):happy,
      wave:still?0:happy,spin,lift,swap,which:partKey,mini,energy:mini&&power?palette[build.crystal]:null});
    clearTimeout(nextFrame);
    if(!still||action&&u<1)nextFrame=setTimeout(cue,mini&&u===1?100:32);
  }
  new ResizeObserver(cue).observe(canvas);
  reduced.addEventListener('change',cue);
  document.addEventListener('visibilitychange',cue);
  canvas.onpointerdown=e=>{
    if(mode==='forge'||!e.isPrimary||e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,yaw,pitch,id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(mode==='forge')return;
    if(drag?.id===e.pointerId){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(Math.hypot(dx,dy)>5)drag.moved=true;
      if(drag.moved){yaw=drag.yaw+dx*.014;pitch=clamp(drag.pitch+dy*.007,-.7,.7)}
    }else look=clamp(3*e.offsetX/canvas.clientWidth-1.5,-1,1);
    cue();
  };
  function interact(){
    if(mode==='builder'||mode==='bond')react();
    else if(mode==='arrival'||mode==='link-up')tone(220,370,.24,.065);
  }
  canvas.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    if(!drag.moved)interact();
    drag=null;
  };
  canvas.onpointercancel=()=>drag=null;
  canvas.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){yaw+=e.key==='ArrowLeft'?-.25:.25;cue()}
    else if(e.key===' '||e.key==='Enter'){e.preventDefault();interact()}
  };
  $('bot-sound').onclick=()=>$('sound').click();
  $('bot-home').onclick=resetPose;
  function magnify(value){
    zoom=clamp(value,1,2.65);
    $('close-look').setAttribute('aria-pressed',zoom>1);
    cue();
  }
  $('close-look').onclick=()=>magnify(zoom>1?1:2.34);
  canvas.addEventListener('wheel',e=>{
    if(mode!=='builder')return;
    e.preventDefault();magnify(zoom*Math.exp(-e.deltaY*.0027));
  },{passive:false});

  // Fitting a finish and drawing its preview must use exactly the same colors.
  function finishPalette(i){
    const [,shell,trim]=finishes[i];
    return {finish:i,shell:hex(shell),stripe:hex(trim)};
  }

  // Cache only one assembly. Paging and View all reuse its portraits, and
  // changing any fitted module or light starts a fresh set.
  const finishCache=new Map();
  let sheet;
  // The first three unmodified kits have pre-rendered sheets for a fast
  // first visit. Any different parts or lights use the live model instead.
  function loadFinishSheet(){
    sheet=null;
    const [head,optic,gear]=droidKits[bot.body];
    if(![0,6,12].includes(bot.body)||bot.light!==palette[0]||
       head!==bot.head||optic!==bot.optic||gear!==bot.gear)return;
    const image=sheet=new Image();
    image.onload=()=>{
      if(sheet!==image)return;
      const tile=document.createElement('canvas');
      tile.width=tile.height=image.naturalWidth/6;
      const ctx=tile.getContext('2d',{willReadFrequently:true});
      try{
        for(let i=0;i<finishes.length;i++){
          ctx.clearRect(0,0,tile.width,tile.height);
          ctx.drawImage(image,-(i%6)*tile.width,-Math.floor(i/6)*tile.height);
          finishCache.set(i,tile.toDataURL());
        }
      }catch{
        // Local file permissions may prevent pixel reads. Render live.
        finishCache.clear();
      }
      sheet=null;
      if(category==='finish'&&mode==='builder')queuePreviews();
    };
    image.onerror=()=>{if(sheet===image){sheet=null;cue()}};
    image.src=asset('art/bot-finish-'+bot.body+'.webp');
  }
  let previewKey='',pendingFinishes=[];
  function queuePreviews(){
    const key=[bot.body,bot.head,bot.optic,bot.gear,bot.light].join();
    if(key!==previewKey){
      previewKey=key;
      finishCache.clear();
      loadFinishSheet();
    }
    const cards=document.querySelectorAll('#bot-options .droid-finish, #grid .droid-finish');
    const missing=new Set();
    for(const img of cards){
      const i=Number(img.parentElement.dataset.index);
      if(finishCache.has(i)){
        if(!img.hasAttribute('src'))img.src=finishCache.get(i);
      }else{
        img.removeAttribute('src');
        missing.add(i);
      }
    }
    pendingFinishes=[...missing];
    if(pendingFinishes.length)cue();
  }
  function paintPreviews(){
    const indices=pendingFinishes.slice(0,6);
    const images=machine.finishImages(indices.map(i=>({...bot,...finishPalette(i)})));
    if(!images)return;
    indices.forEach((i,j)=>finishCache.set(i,images[j]));
    queuePreviews();
  }
  $('gallery').addEventListener('close',()=>{
    if(mode==='builder'&&category==='finish')queuePreviews();
  });

  function selectedPart(key){
    // A kit's factory paint or a custom color can share a preset's texture
    // without matching its colors. Only mark an exact preset as applied.
    if(key==='finish'){
      const {shell,stripe}=finishPalette(bot.finish);
      if(shell!==bot.shell||stripe!==bot.stripe)return -1;
    }
    return bot[key];
  }
  function syncParts(){
    const index=selectedPart(category);
    [...$('bot-options').children].forEach((el,i)=>el.setAttribute('aria-pressed',Number(el.dataset.index)===index));
    for(const field of $('bot-channels').querySelectorAll('input')){
      field.value=bot[field.name];
      field.style.setProperty('--paint',field.value);
    }
  }
  function pageDroids(direction){
    const list=choices(category),limit=list.length-6;
    if(!limit)return;
    const start=list.indexOf(Number($('bot-options').firstElementChild.dataset.index));
    const stride=list.length%6===0?6:5;
    if(direction>0)showParts(category,start===limit?0:Math.min(limit,start+stride));
    else showParts(category,start?Math.max(0,start-stride):limit);
  }
  function fitPart(key,i){
    if(key==='body'&&(!bot.id&&[parts.body[bot.body],'Pip'].includes(bot.name)))bot.name=parts.body[i];
    bot[key]=i;
    if(key==='body'){
      // Each starter kit fits the preview. Keep the pilot's custom colors.
      const [head,optic,gear,finish,shell,stripe]=droidKits[i];
      Object.assign(bot,{head,optic,gear});
      resetPose();
      if(!bot.shellSet)Object.assign(bot,{finish,shell});
      if(!bot.trimSet)bot.stripe=stripe;
    }else if(key==='finish'){
      Object.assign(bot,finishPalette(i));
      bot.trimSet=bot.shellSet=true;
    }
    partKey=key;partChange=performance.now();
    refresh();syncParts();
    if(key==='body'&&i===6)react('wave',false);
    if(key==='voice')react();
    else{tone(175,103,.16,.09,'triangle');tone(940,1210,.08,.045)}
  }
  for(const k of paints){
    const label=document.createElement('label'),field=document.createElement('input');
    label.textContent=channels[k];field.type='color';field.name=k;
    field.oninput=field.onchange=()=>{
      bot[k]=field.value;
      if(k==='stripe')bot.trimSet=true;
      if(k==='shell')bot.shellSet=true;
      refresh();syncParts();
      if(k==='light'&&category==='finish')queuePreviews();
    };
    label.append(field);$('bot-channels').append(label);
  }
  $('bot-colors').onclick=()=>$('bot-paint').showModal();
  $('paint-close').onclick=$('paint-apply').onclick=()=>$('bot-paint').close();
  function option(key,i,expanded=false){
    const btn=document.createElement('button');
    btn.className='part';btn.dataset.index=i;
    btn.setAttribute('aria-pressed',selectedPart(key)===i);
    const fit=()=>{
      fitPart(key,i);
      if(expanded){showParts(key);$('gallery').close()}
    };
    if(key==='voice'){
      let bars='';
      for(let j=0;j<17;j++){
        const amp=4+Math.abs(Math.sin((j+1)*(i+1)*.47))*Math.sin(j*Math.PI/16)*24;
        bars+='<path d="M'+(3+j*6)+' '+(32-amp)+'v'+2*amp+'"/>';
      }
      btn.innerHTML='<svg class="waveform" viewBox="0 0 102 64" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-width="3">'+bars+'</svg>';
    }else{
      const img=new Image();
      img.alt='';img.draggable=false;
      if(key==='finish'){
        img.className='droid-finish';
        const {shell,stripe}=finishPalette(i);
        btn.style.setProperty('--tint',shell);
        btn.style.setProperty('--accent',stripe);
      }else img.src=source(key,i);
      btn.append(img);
      if(!expanded)enableFitting(btn,img,fit,hangar,$('bot-hint'),pageDroids);
    }
    if(expanded||key==='voice')btn.onclick=fit;
    btn.insertAdjacentHTML('beforeend','<span class="part-name">'+parts[key][i]+'</span><span class="tick">'+icon('tick')+'</span>');
    return btn;
  }
  function allParts(){
    const list=choices(category);
    $('gallery-title').textContent=labels[keys.indexOf(category)];
    $('count').textContent=list.length+' choices';
    $('grid').replaceChildren(...list.map(i=>option(category,i,true)));
    if(category==='finish')queuePreviews();
    $('gallery').showModal();
    $('grid').scrollTop=0;
    $('grid').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  }
  function showParts(key,start){
    const list=choices(key),limit=list.length-6;
    if(start===undefined)start=Math.min(Math.floor(list.indexOf(bot[key])/6)*6,limit);
    category=key;
    for(const el of $('bot-tabs').children){
      const current=el.dataset.key===key;
      el.setAttribute('aria-selected',current);
      el.tabIndex=current?0:-1;
    }
    const info=$('bot-info'),tray=$('bot-options');
    tray.replaceChildren();info.replaceChildren();
    tray.setAttribute('aria-labelledby','bot-tab-'+key);
    if(limit>0){
      info.innerHTML='<div class="pager"><button aria-label="Previous parts">'+icon('previous')+'</button><span>'+(start+1)+'–'+(start+6)+' of '+list.length+'</span><button aria-label="Next parts">'+icon('next')+'</button><button class="outline">'+icon('grid')+'View all</button></div>';
      const [prev,next,all]=info.querySelectorAll('button');
      prev.onclick=()=>pageDroids(-1);
      next.onclick=()=>pageDroids(1);
      all.onclick=allParts;
    }else{
      const hint=document.createElement('span');
      hint.textContent=key==='voice'?'Tap to try a voice':'Tap a part or drag it onto your droid';
      info.append(hint);
    }
    tray.replaceChildren(...list.slice(start,start+6).map(i=>option(key,i)));
    if(key==='finish')queuePreviews();
    syncParts();
  }
  keys.forEach((key,i)=>{
    const el=document.createElement('button');
    el.id='bot-tab-'+key;el.dataset.key=key;el.setAttribute('role','tab');el.setAttribute('aria-controls','bot-options');
    el.innerHTML=icon(key)+labels[i];
    el.onclick=()=>showParts(key);
    el.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
      const next=keys[(i+(e.key==='ArrowLeft'?-1:1)+keys.length)%keys.length];
      showParts(next);$('bot-tab-'+next).focus();
    };
    $('bot-tabs').append(el);
  });
  $('mix-bot').onclick=()=>{
    for(const k of [...modules,'voice'])bot[k]=Math.floor(Math.random()*parts[k].length);
    fitPart('finish',Math.floor(Math.random()*finishes.length));showParts(category);resetPose();react('spin');
  };

  function chooseWorld(i){
    bot.world=i;
    bot.light=palette[worlds[i][1]];
    worldChosen=true;
    [...$('worlds').children].forEach((el,j)=>el.setAttribute('aria-pressed',i===j));
    $('signal').textContent=worlds[i][3]+' signal received';
    refresh();
  }
  worlds.forEach(([world,crystal,tint],i)=>{
    const btn=document.createElement('button'),image=document.createElement('canvas');
    btn.type='button';planet(image,i);btn.append(image,world);
    btn.style.setProperty('--planet',tint+'69');
    btn.onclick=()=>{chooseWorld(i);tone(280,crystals[crystal][1]*9,.4,.065)};
    $('worlds').append(btn);
  });
  function step(next){
    clearTimeout(timer);
    mode=next;
    for(const name of ['arrival','builder','link-up','bond'])$(name).hidden=name!==next&&!(name==='link-up'&&next==='waking');
    $('bot-tools').hidden=next!=='builder';
    $('signal').textContent='';
    hangar.classList.toggle('charging',next==='waking');
    resetPose();
    if(next==='arrival'){
      $('pilot').value=bot.pilot==='Captain'?'':bot.pilot;
      chooseWorld(bot.world);
    }
    if(next==='builder')showParts(category);
    if(next==='link-up'){
      $('bot-name').value=bot.name;
      $('bot-name').disabled=$('rename').disabled=$('rebuild').disabled=false;
      for(const cell of cells){cell.setAttribute('aria-pressed',false);cell.disabled=false}
      $('signal').textContent='Awaiting power';
    }
    if(next==='bond'){
      $('greet').innerHTML=icon('voice')+([6,29].includes(bot.body)?'Wave':'Beep');
      $('signal').textContent='Companion online';
      $('paired').textContent=worlds[bot.world][0]+'  /  '+parts.body[bot.body];
      $('hello').textContent='Hi, '+bot.pilot+'! I’m '+bot.name+'.';
      $('first-words').textContent='Take me to the forge. My lights will match your blade!';
      react('wave');
    }
    refresh();
  }
  $('arrival').onsubmit=e=>{
    e.preventDefault();bot.pilot=$('pilot').value.trim()||'Captain';
    step('builder');tone(248,745,.42,.056);
  };
  $('back-worlds').onclick=()=>step('arrival');
  $('wake').onclick=()=>{step('link-up');tone(440,110,.37,.057)};
  $('rename').onclick=()=>{
    const pool=names.filter(n=>n!==$('bot-name').value);
    $('bot-name').value=pool[Math.floor(Math.random()*pool.length)];tone(660,860,.14,.045);
  };
  $('rebuild').onclick=()=>{bot.name=$('bot-name').value.trim()||'Pip';step('builder')};
  $('revise').onclick=()=>step('builder');
  $('greet').onclick=()=>react();
  $('dance').onclick=()=>react('spin');
  function pair(){
    bot.id ||= Date.now().toString(36);
    active={...bot};
    fleet=[active,...fleet.filter(row=>row.id!==bot.id)];
    saveFleet();
  }
  function charge(cell){
    if(mode!=='link-up'||cell.disabled)return;
    cell.setAttribute('aria-pressed',true);cell.disabled=true;
    if(cells.some(c=>!c.disabled)){
      $('signal').textContent='One more spark';
      tone(125,480,.48,.09,'triangle');
      hangar.classList.add('charging');return;
    }
    bot.name=$('bot-name').value.trim()||'Pip';
    $('bot-name').disabled=$('rename').disabled=$('rebuild').disabled=true;
    pair();step('waking');
    $('signal').textContent='Powering up';
    wakeTime=performance.now();
    tone(68,513,.72,.09,'triangle');tone(230,1310,.57,.042);
    navigator.vibrate?.([15,20,35]);
    timer=setTimeout(()=>step('bond'),reduced.matches?120:790);
  }
  cells.forEach(cell=>{
    cell.onclick=()=>charge(cell);
    // Each touch gets its own pointer, even when both players tap at once.
    cell.onpointerup=e=>{if(e.pointerType==='touch'&&document.elementFromPoint(e.clientX,e.clientY)===cell)charge(cell)};
  });
  $('fleet-close').onclick=()=>$('hangar-list').close();
  $('another').onclick=()=>{
    $('hangar-list').close();
    bot=fresh();category='body';
    step('arrival');
  };
  function listFleet(){
    const list=$('robots');list.replaceChildren();
    if(!fleet.length)list.textContent='Wake your first droid to save it on this device.';
    fleet.forEach(row=>{
      const line=document.createElement('div'),load=document.createElement('button'),del=document.createElement('button');
      line.className='saved-row';
      const img=new Image(),label=document.createElement('span'),meta=document.createElement('small');
      img.src=source('body',row.body);img.alt='';
      label.textContent=row.name;meta.textContent=row.pilot+' · '+worlds[row.world][0]+' · '+parts.voice[row.voice];
      label.append(meta);load.append(img,label);
      load.onclick=()=>{
        $('hangar-list').close();bot={...row};pair();worldChosen=true;step('bond');
      };
      del.className='outline';del.innerHTML=icon('trash');del.setAttribute('aria-label','Remove '+row.name);
      del.onclick=()=>{
        if(!del.dataset.confirm){del.textContent='Remove?';del.dataset.confirm=1;return}
        fleet=fleet.filter(d=>d.id!==row.id);saveFleet();active=fleet[0];
        if(row.id===bot.id){bot={...active||fresh()};step(active?'bond':'arrival')}
        listFleet();
      };
      line.append(load,del);list.append(line);
    });
  }
  $('fleet').onclick=()=>{listFleet();$('hangar-list').showModal()};

  function say(text){
    clearTimeout(bubbleTimer);
    $('transmission').textContent=text;
    bubbleTimer=setTimeout(()=>$('transmission').textContent='',2700);
  }
  buddy.onclick=()=>{react();say(active.name+' reporting for duty, '+active.pilot+'!')};
  window.addEventListener('kyberchange',()=>{
    if(mode==='forge'&&active)react('wave',false);
  });
  $('ignite').addEventListener('click',()=>{
    forgeTouched=true;
    if(!active||mode!=='forge')return;
    if(power){react('spin');say('Rise, '+active.pilot+'!')}
    else{say('');react('wave',false)}
  });
  $('forge').addEventListener('click',e=>{
    if(e.target.closest('#options,#randomize,#save,#library,#colors'))forgeTouched=true;
  });
  function room(){
    const inBay=['#ceremony','#droid','#droid-finish','#c3po'].includes(location.hash);
    if(location.hash==='#ceremony'&&bot.id)bot=fresh();
    if(location.hash==='#c3po'){
      const [head,optic,gear,finish,shell,stripe]=droidKits[6];
      bot={...fresh(),body:6,head,optic,gear,finish,shell,stripe,name:'C-3PO'};
    }
    $('forge').hidden=inBay;$('bay').hidden=!inBay;
    setHum();clearTimeout(timer);resetPose();say('');
    if(inBay){
      $('mount').append(canvas);canvas.tabIndex=0;canvas.removeAttribute('aria-hidden');
      category=location.hash==='#droid-finish'?'finish':'body';
      step(location.hash==='#ceremony'?'arrival':'builder');
      if(location.hash==='#c3po')react('wave',false);
    }else{
      mode='forge';buddy.hidden=!active;
      if(active){
        buddy.append(canvas);canvas.tabIndex=-1;canvas.setAttribute('aria-hidden',true);
        buddy.setAttribute('aria-label','Talk to '+active.name);refresh();
      }
      resize();
    }
  }
  $('to-bay').onclick=()=>{location.hash=active?'droid':'ceremony'};
  $('to-forge').onclick=()=>{location.hash='forge'};
  $('next-forge').onclick=()=>{
    if(worldChosen&&!forgeTouched){
      select({...build,crystal:worlds[bot.world][1]},'crystal');switchTab('crystal');
      worldChosen=false;
    }
    location.hash='forge';
  };
  window.addEventListener('hashchange',room);
  room();
})();
