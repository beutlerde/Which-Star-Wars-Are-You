// Droid builds and journey progress are local to this browser.
(()=>{
  const worlds=journeyWorlds;
  const parts={
    body:['R2-D2','BB-9E','Crawler','Scout probe','Walker','Hauler','C-3PO','B1 battle','Pit droid','Gonk','Mouse','K-2SO',
      'BB-8','Chopper','IG-11','HK-47','BD-1','D-O','L3-37','Probe','B2 super','Droideka','B1 security','2-1B','R5 unit',
      'Sentry','Dark trooper','Viper','Power droid','Red protocol','Green R-unit'],
    head:['Alloy dome','Split dome','Taper','Box','Visor','Turret','Protocol','B1','Pit hood','Power box','Wedge','Security','IG stack','Explorer','Cone','Probe','Angular','Helmet','B2 armor','2-1B','Droideka'],
    optic:['Survey','Twin','Beacon','Hood','Tracker','Scan bar','Gold eyes','Scout','Mono','Readout','Strip','Patrol','Binocular','Scope','Slits','Triad','Medic','Red ring','B2 slit','Stalks'],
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

  function valid(row){
    return row&&typeof row.name==='string'&&typeof row.pilot==='string'&&typeof row.id==='string'&&
      Number.isInteger(row.world)&&worlds[row.world]&&
      keys.every(k=>Number.isInteger(row[k])&&!!parts[k][row[k]])&&
      paints.every(k=>/^#[0-9a-f]{6}$/i.test(row[k]));
  }
  function loadFleet(){
    try{
      return JSON.parse(localStorage.getItem(storage)).filter(valid).map(row=>{
        // Only replace the previous complete stock pair. Keep combinations the pilot chose.
        const legacy={20:[11,14],21:[16,14],23:[11,16]}[row.body];
        if(legacy&&row.head===legacy[0]&&row.optic===legacy[1]){
          [row.head,row.optic]=droidKits[row.body];
        }
        const m=row.memory;
        if(!m||typeof m!=='object')return row;
        const crystal=i=>Number.isInteger(i)&&i>=0&&i<crystals.length;
        const ok=categories.every(k=>Number.isInteger(m.saber?.[k])&&m.saber[k]>=0&&m.saber[k]<catalog[k].length-1);
        if(!ok)delete m.saber;
        else m.saber.paint=validPaint(m.saber.paint);
        if(!crystal(m.gem))delete m.gem;
        if(!crystal(m.chosen))delete m.chosen;
        if(!Number.isInteger(m.level)||m.level<0||m.level>4)m.level=0;
        if(typeof m.note!=='string')delete m.note;
        return row;
      });
    }catch{return []}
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
  let timer,bubbleTimer,edits,paintBefore,radioTimer;
  const radio=$('radio-waves');
  function stopSignal(){
    clearTimeout(radioTimer);radio.hidden=true;
  }
  function transmit(){
    stopSignal();
    if(zoom>1)magnify(1); // Keep the antenna in frame after a close-up.
    radio.dataset.module=bot.gear;
    radio.hidden=false;
    // Replay even if the child taps the same antenna twice.
    for(const animation of radio.getAnimations({subtree:true})){animation.cancel();animation.play()}
    radioTimer=setTimeout(stopSignal,reduced.matches?1280:2300);
    cue();
  }
  function stock(){return factoryDesign(bot.body,palette[worlds[bot.world][1]])}
  function syncEdits(){
    $('undo-bot').disabled=!edits.canUndo;
    $('redo-bot').disabled=!edits.canRedo;
    $('revert-bot').disabled=!edits.differs(edits.original,bot)&&!edits.differs(stock(),bot);
  }
  function restore(design){
    if(!design)return;
    const kitChanged=bot.body!==design.body;
    if(kitChanged&&!bot.id&&bot.name===parts.body[bot.body])bot.name=parts.body[design.body];
    Object.assign(bot,design);
    stopSignal();partKey='';partChange=-Infinity;
    if(kitChanged)resetPose();
    refresh();showParts(category);syncEdits();
  }
  $('undo-bot').onclick=()=>restore(edits.undo(bot));
  $('redo-bot').onclick=()=>restore(edits.redo(bot));
  const restoreDialog=$('restore-design');
  $('cancel-restore').onclick=()=>restoreDialog.close();
  $('revert-bot').onclick=()=>{
    const kit=stock();
    for(const [id,design] of [['restore-start',edits.original],['restore-kit',kit]]){
      const row=$(id);
      row.hidden=id==='restore-kit'&&!edits.differs(kit,edits.original);
      row.disabled=!edits.differs(design,bot);
      row.querySelector('img').src=source('body',design.body);
      row.querySelector('small').textContent=parts.body[design.body]+' · '+(row.disabled?'Already fitted':parts.voice[design.voice]);
      row.onclick=()=>{
        restoreDialog.close();
        edits.record(droidDesign(bot),design);restore(design);
        notify('Design restored · Undo to go back');
      };
    }
    restoreDialog.showModal();
  };
  document.addEventListener('keydown',e=>{
    if(mode!=='builder'||document.querySelector('dialog[open]')||!(e.ctrlKey||e.metaKey)||e.altKey)return;
    const key=e.key.toLowerCase();
    if(key!=='z'&&key!=='y')return;
    e.preventDefault();$(key==='y'||e.shiftKey?'redo-bot':'undo-bot').click();
  });
  function chirp(i=bot.voice){
    if(!muted)sounds.call(i,notes[i]);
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
    const mini=mode==='forge'||mode==='journey';
    if(!machine||document.hidden||(mode==='forge'&&!active)||!canvas.clientWidth)return;
    const still=reduced.matches,elapsed=(now-started)/1000;
    const u=clamp(elapsed/(action==='spin'?1.32:1.78),0,1),curve=u*u*(3-2*u);
    const happy=action&&u<1?Math.min(1,u*5,(1-u)*4):0;
    const boot=mode==='waking',tBoot=(now-wakeTime)/1000;
    const ramp=(a,b)=>{const f=clamp((tBoot-a)/(b-a),0,1);return f*f*(3-2*f)};
    const rise=boot&&!still?ramp(0,.84)-ramp(1.32,2.31):0;
    const awake=boot&&!still?ramp(2.53,2.71)-.72*ramp(2.79,2.91)+.72*ramp(2.97,3.21):1;
    const scan=boot&&!still?ramp(3.17,3.83)-2*ramp(3.86,4.54)+ramp(4.64,5.42):0;
    const sleep=mode==='link-up'?1:1-awake;
    const closeUp=boot&&!still?ramp(2.36,3.46)-ramp(4.68,5.51):0;
    if(boot)$('charge-fill').style.transform='scaleX('+clamp((still?8:tBoot)/5.64,0,1)+')';
    const spin=action==='spin'&&!still?curve*Math.PI*2:0;
    const lift=still?0:Math.sin(Math.PI*u)*happy*(action==='spin'?.34:.16);
    const fit=still||mode!=='builder'?1:clamp((now-partChange)/1040,0,1);
    const motion=Math.sin(Math.PI*fit)**2;
    const swap=Math.max(0,1-fit*1.82)**2*.52;
    const focus=partKey==='optic'||partKey==='head';
    const blink=partKey==='optic'?Math.max(0,Math.sin((fit-.18)*Math.PI*4))**6:0;
    const test=partKey==='voice'?motion*Math.sin(fit*24):0;
    if(mode==='builder'&&category==='finish'&&pendingFinishes.length&&!sheet)paintPreviews();
    const point=machine.render({transmit:!radio.hidden,w:canvas.clientWidth,h:canvas.clientHeight,t:still?0:now*.001,yaw:mini?.31:yaw+rise*1.103+scan*.077+(partKey==='finish'?2*Math.PI*fit:0),
      zoom:mini?1:zoom-.14*rise+.66*closeUp+(focus?.29:-.05)*motion,pitch:mini?0:pitch,look:mini?.63:look+1.56*scan+test+motion*(focus?1.7:0),sleep:Math.max(sleep,blink),assembly:rise,joy:still?Number(action!==''&&u<1):happy,
      wave:still?0:happy,spin,lift,swap,fit,blink,motion,which:partKey,mini,energy:mode==='forge'&&power?palette[build.crystal]:null});
    if(point){
      radio.style.left=point[0]+'px';radio.style.top=point[1]+'px';
    }
    clearTimeout(nextFrame);
    if(!still||action&&u<1||boot)nextFrame=setTimeout(cue,mini&&u===1?100:32);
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
    else if(mode==='link-up')tone(220,370,.24,.065);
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
  function fitPart(key,i,before=droidDesign(bot)){
    stopSignal();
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
    edits.record(before,bot);syncEdits();
    partKey=key;partChange=performance.now();
    if(key==='gear')transmit();
    refresh();syncParts();
    if(key==='body'&&i===6)react('wave',false);
    if(key==='voice')react();
    else{
      sounds.sample('servo',.23,{body:.67,head:.91,optic:1.58,gear:1.27,finish:.78}[key]);
      sounds.sample('lock',.16,key==='body'?.71:1.38,.37);
      if(key==='gear')sounds.sample('talk',.154,1.21);
      if(key==='optic')chirp();
    }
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
  // Sliders can emit hundreds of input events. Treat the whole palette visit as one edit.
  $('bot-colors').onclick=()=>{paintBefore=droidDesign(bot);$('bot-paint').showModal()};
  $('bot-paint').onclose=()=>{
    if(paintBefore){edits.record(paintBefore,bot);paintBefore=null;syncEdits()}
  };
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
    if(key!=='gear')stopSignal();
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
      hint.textContent=key==='voice'?'Tap to try a voice':key==='gear'?'Tap to send a signal':'Tap a part or drag it onto your droid';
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
    el.onclick=()=>{showParts(key);if(key==='gear')transmit()};
    el.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
      const next=keys[(i+(e.key==='ArrowLeft'?-1:1)+keys.length)%keys.length];
      const tab=$('bot-tab-'+next);tab.click();tab.focus();
    };
    $('bot-tabs').append(el);
  });
  $('mix-bot').onclick=()=>{
    const before=droidDesign(bot);
    for(const k of [...modules,'voice'])bot[k]=Math.floor(Math.random()*parts[k].length);
    fitPart('finish',Math.floor(Math.random()*finishes.length),before);showParts(category);resetPose();react('spin');
  };

  function setTrait(value){
    bot.trait=value;
    [...$('traits').children].forEach((btn,i)=>btn.setAttribute('aria-pressed',String(value===traits[i])));
  }
  [...$('traits').children].forEach((btn,i)=>{
    btn.onclick=()=>{
      if(mode!=='link-up')return;
      setTrait(traits[i]);
      $('signal').textContent=['Ready for adventure','Always asking why','Loves a good joke'][i];
      react(i===2?'spin':'wave',false);chirp([2,3,1][i]);
    };
  });
  function step(next){
    clearTimeout(timer);
    mode=next;
    for(const name of ['builder','link-up','bond'])$(name).hidden=name!==next;
    $('ignition').hidden=next!=='waking';
    hangar.dataset.mode=next;
    hangar.dataset.phase='';
    stopSignal();
    $('edit-tools').hidden=$('bot-tools').hidden=next!=='builder';
    if(next==='builder'){edits ||= droidEdits(bot);syncEdits()}
    $('signal').textContent='';
    hangar.classList.toggle('charging',next==='waking');
    resetPose();
    if(next==='builder')showParts(category);
    if(next==='link-up'){
      setTrait(personality(bot));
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
      $('first-words').textContent=welcome(bot);
      react('wave');
    }
    refresh();
  }
  $('back-worlds').onclick=()=>{location.hash='homeworld'};
  $('to-cave').onclick=()=>{location.hash='trials'};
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
    wakeTime=performance.now();
    $('boot-label').textContent=bot.name+'   /   '+personality(bot);
    const stages=[
      [0,'assemble','Fitting the last pieces',62,267],
      [1280,'lock','Locking the head in place',374,87],
      [2270,'core','A heartbeat in the core',72,156],
      [2600,'eyes','Optics online',222,1137],
      [3210,'scan','Looking for you',450,833],
      [4550,'found','I see you, '+bot.pilot+'!',586,1115]
    ];
    function advance(n){
      if(mode!=='waking')return;
      if(n===stages.length){step('bond');return}
      const [start,phase,line,hz,end]=stages[n];
      hangar.dataset.phase=phase;$('boot-line').textContent=line;
      if(!document.hidden){
        if(n<2)sounds.sample(n?'lock':'servo',.26,.78);
        if(n===3)sounds.sample('talk',.23,1.6);
        tone(hz,end,n===0?1.66:.64,.073,'triangle');
        if(n===2||n===3)navigator.vibrate?.([28,74,22]);
        if(n===4||n===5)chirp();
      }
      timer=setTimeout(()=>advance(n+1),(stages[n+1]?.[0]||5670)-start);
    }
    advance(reduced.matches?5:0);
  }
  for(let j=0;j<30;j++){
    const spark=document.createElement('i');
    spark.style.setProperty('--x',((j*71)%92+4)+'%');
    spark.style.setProperty('--lag',-(j%13)*.17+'s');
    $('scan').append(spark);
  }
  $('skip-boot').onclick=()=>{if(mode==='waking')step('bond')};
  cells.forEach(cell=>{
    cell.onclick=()=>charge(cell);
    // Each touch gets its own pointer, even when both players tap at once.
    cell.onpointerup=e=>{if(e.pointerType==='touch'&&document.elementFromPoint(e.clientX,e.clientY)===cell)charge(cell)};
  });
  $('fleet-close').onclick=()=>$('hangar-list').close();
  $('another').onclick=()=>{
    $('hangar-list').close();
    bot=fresh();edits=null;category='body';
    location.hash='ceremony';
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
        $('hangar-list').close();bot={...row};edits=null;pair();worldChosen=true;step('bond');
      };
      del.className='outline';del.innerHTML=icon('trash');del.setAttribute('aria-label','Remove '+row.name);
      del.onclick=()=>{
        if(!del.dataset.confirm){del.textContent='Remove?';del.dataset.confirm=1;return}
        fleet=fleet.filter(d=>d.id!==row.id);saveFleet();active=fleet[0];
        if(row.id===bot.id){bot={...active||fresh()};edits=null;step(active?'bond':'builder')}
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
  buddy.onclick=()=>{
    react(personality(active)==='Goofy'?'spin':'wave');
    say(active.memory?.rescued?'Remember '+(scoutNames[active.memory.scout]||'Tavi')+', the scout we saved, '+active.pilot+'?':active.name+' reporting for duty, '+active.pilot+'!');
  };
  window.addEventListener('kyberchange',()=>{
    if(mode==='forge'&&active)react('wave',false);
  });
  $('ignite').addEventListener('click',()=>{
    forgeTouched=true;
    if(!active||mode!=='forge')return;
    $('practice').hidden=!power;
    if(power){react('spin');say('Ready to train, '+active.pilot+'?')}
    else{say('');react('wave',false)}
  });
  $('forge').addEventListener('click',e=>{
    if(e.target.closest('#options,#randomize,#save,#library,#colors'))forgeTouched=true;
  });
  function fitCrystal(crystal){
    if(power)$('ignite').click();
    openPaint(false);home();select({...build,crystal},'crystal');switchTab('crystal');
    worldChosen=false;forgeTouched=true;
  }
  const story=createJourney({
    getBot:()=>bot,pair,react,fitCrystal,
    land(world,pilot){
      if(bot.id&&(world!==bot.world||pilot!==bot.pilot)){
        // Start a separate journey and preserve the current design.
        bot={...bot,id:'',memory:undefined};edits=null;
      }
      if(bot.world!==world){bot.light=palette[worlds[world][1]];edits=null}
      Object.assign(bot,{world,pilot});
      worldChosen=true;
    }
  });
  $('practice').onclick=()=>{location.hash=pendingLesson(bot.memory)||'training'};
  const yard=createHangar(()=>bot);
  function room(){
    const academy=/^#(academy|coruscant|squadron|pair=.*)$/.test(location.hash);
    const route=academy?'hangar':familyMessage.route(location.hash.slice(1))||'ceremony';
    stopSignal();
    for(const dlg of [restoreDialog,$('bot-paint'),$('hangar-list')])if(dlg.open)dlg.close();
    if($('dad-dialog').open)$('dad-dialog').close();
    const inBay=['droid','droid-finish','c3po'].includes(route);
    const traveling=['dad','depot','ceremony','homeworld','trials','compassion','scouts','balance','handstand','jedi','training','oath','holocron'].includes(route);
    story.stop();yard.stop();
    viewCanvas.tabIndex=0;viewCanvas.removeAttribute('aria-hidden');
    if(route==='c3po'){
      const [head,optic,gear,finish,shell,stripe]=droidKits[6];
      edits=null;bot={...fresh(),body:6,head,optic,gear,finish,shell,stripe,name:'C-3PO'};
    }
    $('forge').hidden=inBay||traveling||route==='hangar';$('bay').hidden=!inBay;
    setHum();clearTimeout(timer);resetPose();say('');
    if(route==='hangar'){mode='hangar';yard.open(academy);return}
    if(traveling){
      mode='journey';
      $('guide').append(canvas);canvas.tabIndex=-1;canvas.setAttribute('aria-hidden',true);
      if(route==='training'&&!forgeTouched&&bot.memory?.saber)select({...bot.memory.saber},'all');
      story.open(route==='dad'?'ceremony':route);
      if(route==='dad')familyMessage.open();
      else if(!['ceremony','homeworld','jedi','depot','scouts'].includes(route))refresh();
    }else if(inBay){
      $('mount').append(canvas);canvas.tabIndex=0;canvas.removeAttribute('aria-hidden');
      category=route==='droid-finish'?'finish':'body';
      step('builder');
      if(route==='c3po')react('wave',false);
    }else{
      mode='forge';buddy.hidden=!active;$('practice').hidden=!active||!power;
      if(active){
        buddy.append(canvas);canvas.tabIndex=-1;canvas.setAttribute('aria-hidden',true);
        buddy.setAttribute('aria-label','Talk to '+active.name);refresh();
        if(active.memory?.level===4&&!power)say('Build your saber, then ignite it to train!');
      }
      resize();
    }
  }
  $('to-bay').onclick=()=>{location.hash=active?'droid':'ceremony'};
  $('to-depot').onclick=()=>{location.hash='depot'};
  $('to-forge').onclick=()=>{location.hash='forge'};
  $('next-forge').onclick=()=>{
    if(bot.memory?.gem!==undefined&&!forgeTouched)fitCrystal(bot.memory.gem);
    else if(worldChosen&&!forgeTouched){
      select({...build,crystal:worlds[bot.world][1]},'crystal');switchTab('crystal');
      worldChosen=false;
    }
    location.hash='forge';
  };
  window.addEventListener('hashchange',room);
  room();
})();
