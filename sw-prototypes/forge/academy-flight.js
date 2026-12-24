function createAcademy({panel,title,button,leave,choose,interior,canvas,buddy}){
  const game=$('canyon'),hud=$('academy-hud'),top=$('flight-top'),sortie=$('sortie');
  const stick=$('stick'),com=$('comlink'),bars=$('hull-bars'),seatSwitch=$('seat-switch');
  const keyboard=new Set(),pads=new Map(),touch={x:0,y:0};
  const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0')+'.'+Math.floor(t*10)%10;
  let world='desert',mission=null,held=false;
  const botButton=$('copilot'),power=$('power-move');
  const recordBook=()=>world==='city'?hangarData.city:hangarData.academy;
  let state='off',view,craft,shipName,run,t=0,seat=false,assist=false,warp=0;
  let pointer=null,origin,alert=0,flash=0,tip=0,award,roll=false,looked=false,tapFire=false;
  function release(){
    held=false;keyboard.clear();pads.clear();touch.x=touch.y=0;pointer=null;roll=tapFire=false;
    stick.firstElementChild.style.transform='none';
    for(const b of hud.querySelectorAll('button'))b.classList.remove('held');
  }
  function hide(){
    lastScene='';state='off';game.hidden=hud.hidden=true;top.hidden=false;
    sortie.removeAttribute('data-academy');release();
  }
  function stop(){
    hide();view?.dispose();view=null;run=null;
  }
  function open(selected,bot,name){
    craft=selected;shipName=name;
    if(location.hash==='#coruscant'||location.hash==='#squadron')world='city';
    view ||= canyonView(game,craft,bot);
    if(!view)return false;
    com.querySelector('img').src=craft.crew?buddy.src:asset('art/bot-body-'+bot.body+'.webp');
    botButton.querySelector('img').src=com.querySelector('img').src;
    botButton.querySelector('strong').textContent=bot.name||'Co-pilot';
    game.hidden=false;home();
    if(/^#(squadron|pair=.*)$/.test(location.hash))squadron.open();
    return true;
  }
  function screen(next,...text){
    lastScene='';release();state=next;sortie.dataset.academy=next;hud.hidden=true;top.hidden=next!=='home';
    title(...text);
    panel.scrollTop=0;
  }
  function home(){
    seat=false;warp=flash=0;mission=null;
    const city=world==='city';
    run=canyonRun(craft,'mission',false,feedback,world);
    screen('home','Starfighter Academy','Tatooine Canyon Run','Follow the gold credits to escape the canyon.');
    panel.querySelector('h2').innerHTML=city?'Coruscant<br>Galactic Pursuit':'Tatooine<br>Canyon Run';
    if(city)panel.querySelector('p').textContent='Tag the getaway ship 5 times. Tap your droid to lock on.';
    const tabs=document.createElement('div');tabs.className='world-toggle';panel.prepend(tabs);
    for(const [id,label] of [['desert','Tatooine'],['city','Coruscant']]){
      const b=button(label,()=>{world=id;home()},false,tabs);
      b.setAttribute('aria-pressed',world===id);
    }
    const squad=$('squad-entry');
    squadron.attach(m=>{mission=m;world=m.world;start(m.goal==='time'?'race':'mission')},pending=>{
      squad.textContent=pending?'New from Dad':'Dad’s Squadron';squad.classList.toggle('waiting',pending);
    });
    const play=button('Fly '+shipName,()=>start('mission'),true);
    play.id='fly-canyon';play.prepend(mark('ship'));
    const list=document.createElement('div');list.className='paths';panel.append(list);
    button('Free flight',()=>start('free'),false,list);
    button('Time trial',()=>start('race'),false,list);
    const options=document.createElement('div');options.className='aux';panel.append(options);
    const slow=button('Slow mode',()=>{
      assist=!assist;slow.setAttribute('aria-pressed',assist);
    },false,options);
    slow.setAttribute('aria-pressed',assist);
    button('Cockpit',interior,false,options);
    button('Drills',choose,false,options);
    const {best,stars}=recordBook();
    if(best||stars){
      const record=document.createElement('div');record.className='best';
      record.textContent=[stars?'★'.repeat(stars)+'☆'.repeat(3-stars):'',best?'Best time '+clock(best):''].filter(Boolean).join('   /   ');
      panel.append(record);
    }
  }
  function mark(key){
    const span=document.createElement('span');span.innerHTML=icon(key);return span;
  }
  function message(text,seconds=2){
    com.lastElementChild.textContent=text;alert=seconds;com.hidden=false;
  }
  function feedback(event,o){
    if(event==='scan'){message(run.s.city?'Lock on · Hold Fire!':'Shield up · Credit magnet on');sounds.sample('talk',.21,1.32)}
    if(event==='force')message('Hold Force to lift the boulder!',20);
    if(event==='lifted')message('You did it!  +5 CR');
    if(event==='incoming')message('Wait for green, then deflect!',1.8);
    if(event==='early')message('Wait for green!',.55);
    if(event==='parry'||event==='tag'){
      message(run.s.locks===5?'Target disabled! Reach the jump gate.':(event==='parry'?'Reflected! ':'Tagged! ')+run.s.locks+' of 5');
      sounds.sample('lock',.21,1.58);
    }
    if(event==='shot')sounds.sample('arc',.07,1.79);
    if(event==='roll')sounds.sample('servo',.15,1.12);
    if(event==='boost')sounds.sample('launch',.24,1.38);
    if(event==='hit'){
      flash=.42;sounds.sample('lock',.29,.81);message('Shield hit! Steer clear.',1.15);
    }
    if(event==='repair'){message('Shield restored');sounds.sample('surge',.16,1.67)}
    if(event==='credit')sounds.sample('talk',.085,1.46+run.s.credits%3*.2);
    if(event==='blast'||event==='debris'){
      view.burst(o);sounds.sample('surge',.23,.83);
      if(event==='blast')message('Cargo collected   +3 CR',1.25);
    }
    if(event==='turn')message('Returning to the canyon');
    if(event==='checkpoint'&&!run.s.bolt)message('Checkpoint '+Math.round(run.s.z/1050)+' of 5',1.2);
  }
  function play(){
    lastScene='';state='play';sortie.dataset.academy='play';panel.hidden=top.hidden=true;hud.hidden=false;
    canvas.focus({preventScroll:true});
  }
  function start(mode){
    run=canyonRun(craft,mode,mode!=='race'&&assist,feedback,world,hangarData.bond);
    if(mission?.craft)run.s.wing=mission.craft;
    const s=run.s;
    warp=flash=tip=0;seat=false;looked=false;
    seatSwitch.setAttribute('aria-pressed','false');
    bars.replaceChildren(...Array.from({length:s.stats.shields},()=>document.createElement('i')));
    bars.hidden=mode==='free';
    $('cannon').lastChild.textContent=craft.guns===5?'Pulse':'Fire';
    release();play();readout(s,0);sounds.sample('launch',.27);
    message(mode==='free'?'Explore safely. No damage or timer.':mode==='race'?'Race to the exit. Boost on straights!':matchMedia('(pointer:coarse)').matches?'Drag the blue stick to steer.':'Steer with arrows or WASD.',4);
  }
  function pause(){
    if(state!=='play')return;
    screen('pause','Flight paused',shipName,run.s.city?'Tag the target 5 times. Tap your droid to lock on. Tap Deflect when green. Keyboard controls include Q for Droid and F for Deflect.':matchMedia('(pointer:coarse)').matches?'Drag to steer. Hold Fire to break crates. Roll to dodge a hit.':'Arrows steer. Space fires. Shift boosts. R rolls. C switches cameras. Q scans. Hold F to lift.');
    button('Resume',play,true);
    button('Restart',()=>start(run.s.mode));button('Academy',home);button('Hangar',leave);
  }
  function down(){
    if(run.s.status==='lost'){
      screen('down','Target escaped','One more pass','Tag the ship five times. Tap your droid, then hold Fire. Your hits still count.');
      button('Retry checkpoint',()=>{run.resume();play()},true);button('Academy',home);return;
    }
    screen('down','Shields depleted','Try that turn again','You keep the credits you found on this run. Watch for blue shield pickups.');
    button(run.s.checkpoint?'Retry checkpoint':'Try again',()=>{run.resume();play()},true);
    if(!run.s.assist&&run.s.mode==='mission')button('Resume in slow mode',()=>{run.s.assist=true;run.resume();play()});
    button('Academy',home);
  }
  function complete(){
    const s=run.s,book=recordBook();
    state='warp';release();hud.hidden=true;
    award=academyReward(s,!book.stars);
    book.stars=Math.max(book.stars,award.stars);
    if(s.mode==='race'&&(!book.best||s.elapsed<book.best)){book.best=s.elapsed;award.record=true}
    if(mission)award.family=squadron.claim(mission,s);
    hangarData.bond=Math.min(50,hangarData.bond+1);
    if(!s.city&&!hangarData.records[1]){hangarData.records[1]=1;award.unlock=true}
    journeyAccount.award(award.xp,award.credits);persistHangar();
    sounds.sample('launch',.45,1.18);
  }
  function result(){
    const s=run.s;
    screen('win','★'.repeat(award.stars)+'☆'.repeat(3-award.stars)+'   /   '+clock(s.elapsed),
      award.record?'New best time':'Jump complete','+'+award.xp+' XP   ·   +'+award.credits+' Imperial Credits');
    const feats=document.createElement('div');feats.className='feats';
    feats.textContent='✓ Escape   '+(s.credits>=30?'✓':'○')+' Find 30 CR   '+(!s.hits?'✓':'○')+' No hits';
    panel.append(feats);
    elMessage('Droid bond '+hangarData.bond+(hangarData.bond<10?' · Faster recharge':' · Max recharge'));
    function elMessage(text){
      const el=document.createElement('small');el.textContent=text;panel.append(el);return el;
    }
    if(award.family){
      const msg=elMessage('Checking Dad’s bonus…');award.family.then(text=>{msg.textContent=text;if(run?.s===s&&text.includes('complete!'))mission=null});
    }
    if(award.unlock){
      const part=document.createElement('small');part.textContent='Trail satellites unlocked';panel.append(part);
    }
    button('Fly again',()=>start(s.mode),true);
    button('Academy',home);button('Hangar',leave);
  }
  function switchView(){
    seat=!seat;seatSwitch.setAttribute('aria-pressed',seat);
    message(seat?'Pilot seat':'Chase camera',1);
  }
  $('squad-entry').onclick=squadron.open;
  botButton.onclick=()=>{if(state==='play')run.partner()};
  power.onpointerdown=e=>{
    power.setPointerCapture(e.pointerId);held=true;run.power();
  };
  power.onpointerup=power.onpointercancel=power.onlostpointercapture=()=>held=false;
  power.onclick=e=>{if(e.detail===0)run.power()};
  seatSwitch.onclick=switchView;$('hold-flight').onclick=pause;
  function steer(e){
    const dx=e.clientX-origin.x,dy=e.clientY-origin.y,dist=Math.max(origin.r,Math.hypot(dx,dy));
    touch.x=dx/dist;touch.y=-dy/dist;
    stick.firstElementChild.style.transform='translate('+touch.x*origin.r+'px,'+(-touch.y*origin.r)+'px)';
  }
  hud.onpointerdown=e=>{
    if(state!=='play')return;
    const b=e.target.closest('button');
    if(b){
      if(!b.dataset.control)return;
      b.setPointerCapture(e.pointerId);pads.set(e.pointerId,b.dataset.control);b.classList.add('held');
      if(b.dataset.control==='roll')roll=true;
      if(b.dataset.control==='fire')tapFire=true;
    }else if(pointer===null){
      const rect=stick.getBoundingClientRect(),fixed=stick.contains(e.target);
      origin={x:fixed?rect.left+rect.width/2:e.clientX,y:fixed?rect.top+rect.height/2:e.clientY,r:rect.width*.34};
      pointer=e.pointerId;hud.setPointerCapture(pointer);steer(e);
    }
  };
  hud.onpointermove=e=>{if(e.pointerId===pointer)steer(e)};
  hud.onpointerup=hud.onpointercancel=hud.onlostpointercapture=e=>{
    if(e.pointerId===pointer){
      pointer=null;touch.x=touch.y=0;stick.firstElementChild.style.transform='none';
    }
    if(pads.delete(e.pointerId))e.target.classList.remove('held');
  };
  hud.oncontextmenu=e=>e.preventDefault();
  const controls=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','Space','KeyR','ShiftLeft','ShiftRight','KeyC','Escape','KeyP','KeyQ','KeyF'];
  window.addEventListener('keydown',e=>{
    if(state!=='play'||!controls.includes(e.code))return;
    e.preventDefault();
    if(e.repeat)return;
    if(e.code==='Escape'||e.code==='KeyP')return pause();
    if(e.code==='KeyC')return switchView();
    if(e.code==='KeyQ')run.partner();
    if(e.code==='KeyF')run.power();
    if(e.code==='KeyR')roll=true;
    if(e.code==='Space')tapFire=true;
    keyboard.add(e.code);
  });
  window.addEventListener('keyup',e=>keyboard.delete(e.code));
  window.addEventListener('blur',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  function input(){
    const key=(a,b)=>Number(keyboard.has(a)||keyboard.has(b));
    const pressed=Array.from(pads.values());
    return {x:clamp(touch.x+key('ArrowRight','KeyD')-key('ArrowLeft','KeyA'),-1,1),
      y:clamp(touch.y+key('ArrowUp','KeyW')-key('ArrowDown','KeyS'),-1,1),
      boost:key('ShiftLeft','ShiftRight')||pressed.includes('boost'),
      force:held||keyboard.has('KeyF'),fire:tapFire||keyboard.has('Space')||pressed.includes('fire'),roll};
  }
  function readout(s,dt){
    const free=s.mode==='free';
    $('cr-score').textContent=s.credits+(free?' found':' CR');
    for(const [i,bar] of Array.from(bars.children).entries())bar.style.opacity=i<s.shield?'1':'.19';
    $('sector').textContent=free?'Free flight':s.mode==='race'?clock(s.elapsed):
      ['Moisture farms','Split canyon','Crawler pass','Stone bridges','Needle peaks','Escape'][Math.floor(s.z/1050)]||'Escape';
    if(s.city&&!free)$('sector').textContent='Tags '+s.locks+'/5'+(s.mode==='race'?' · '+clock(s.elapsed):'');
    botButton.classList.toggle('ready',!s.ability);botButton.classList.toggle('scanning',s.scan>0);
    botButton.querySelector('span').textContent=s.scan?'Scanning':s.ability?Math.ceil(s.ability)+'s':'Tap to scan';
    power.hidden=!s.action;
    if(s.action){
      const lift=s.action==='lift',ready=lift||s.bolt?.time<=.52;
      power.classList.toggle('ready',ready);
      power.textContent=lift?'Hold Force · '+Math.floor(s.lift*100)+'%':ready?'Deflect!':'Wait…';
      power.style.setProperty('--amount',100*(lift?s.lift:1-(s.bolt?.time||0)/(s.bolt?.delay||1))+'%');
    }
    $('race-progress').lastElementChild.hidden=free;
    $('race-progress').querySelector('i').style.transform='scaleX('+clamp(s.z/canyonLength,0,1)+')';
    $('throttle').querySelector('b').textContent=Math.round(s.speed*3.6)+' km/h';
    $('throttle').querySelector('i').style.transform='scaleX('+s.boost+')';
    $('barrel').style.opacity=s.cooldown>0?'.52':'1';
    $('burn').classList.toggle('held',!!s.boosting);
    $('cannon').classList.toggle('held',s.fire>.04);
    alert-=dt;flash=Math.max(0,flash-dt);
    hud.style.boxShadow=flash>0?'inset 0 0 65px rgba(255,56,14,'+flash*2+')':'none';
    if(alert<=0)com.hidden=true;
    if(s.city&&!free){
      const cityTips=[[105,'Tap your droid, then hold Fire!'],[545,'Stay clear of crossing speeders.'],[1090,'Tap your droid to recharge shields.'],[5900,'Head for the jump gate!']];
      while(tip<cityTips.length&&s.z>cityTips[tip][0])message(cityTips[tip++][1],2.2);
    }else if(!free&&!s.force){
      const tips=[[185,'Push up to climb. Pull down to dive.'],[350,'Fly under the bridge!'],[485,'Hold Fire to blast the crate.'],[715,'Blue pickups repair shields.'],[910,'Boost for speed. Roll to dodge!'],[1030,'Pick a side around the spire!'],[2620,'Climb over the crawler or go right.'],[5780,'Climb for the last credits!'],[6060,'Jump locked. Punch it!']];
      while(tip<tips.length&&s.z>tips[tip][0])message(tips[tip++][1],2.55);
    }
  }
  let lastScene='';
  function step(dt,w,h,ctx){
    ctx.clearRect(0,0,w,h);
    if(state==='off')return false;
    const s=run.s;
    if(state==='play'){
      const i=input();
      if(s.mode==='mission'&&!looked&&(i.x||i.y||i.boost||i.fire||i.roll)){looked=true;message(s.city?'Chase the pink ship. Hold Fire!':'Follow the gold credits!',2)}
      // Flight waits for the first input so the opening lesson can't run away.
      if(looked||s.mode!=='mission'||s.elapsed>0){
        for(let left=dt;left>0;left-=1/90){run.advance(Math.min(left,1/90),i);i.roll=false}
        roll=tapFire=false;readout(s,dt);
        if(s.status==='down'||s.status==='lost')down();
        if(s.status==='escape')complete();
      }
    }else if(state==='warp'){
      warp+=dt/(reduced.matches?.42:2.15);
      if(warp>=1){warp=0;result()}
    }
    const frozen=['pause','down','win'].includes(state);
    const still=frozen||state==='home'||(!looked&&s.mode==='mission'&&s.elapsed===0);
    const frame=state+'/'+w+'/'+h+'/'+seat;
    if(!still||lastScene!==frame){
      t+=frozen?0:dt;
      view.draw(s,w,h,t,frozen?0:dt,seat&&state!=='warp',warp,state==='home');
      lastScene=frame;
    }
    if(state==='warp'&&!reduced.matches){
      const k=clamp((warp-.32)/.6,0,1);
      ctx.save();ctx.translate(w*.5,h*.49);
      const fog=ctx.createRadialGradient(0,0,0,0,0,Math.max(w,h)*.61);
      fog.addColorStop(0,'#c9ffff');fog.addColorStop(.08,'#287fff');fog.addColorStop(.52,'#07255b');fog.addColorStop(1,'#02071a');
      ctx.globalAlpha=Math.min(1,k*2.2);ctx.fillStyle=fog;ctx.fillRect(-w,-h,w*2,h*2);
      for(let j=0;j<230;j++){
        const a=j*2.3999,x=Math.cos(a)*w,y=Math.sin(a)*h,d=((j*.391+k*1.35)%1)**2;
        ctx.globalAlpha=k*(1-d);ctx.strokeStyle=j%3?'#bdefff':'#4794ff';ctx.lineWidth=1+j%4;
        ctx.beginPath();ctx.moveTo(x*d,y*d);ctx.lineTo(x*d*1.84,y*d*1.84);ctx.stroke();
      }
      ctx.restore();
    }
    return seat&&state!=='warp';
  }
  return {open,step,hide,stop,ready:()=>!!view};
}
