// Never reorder the first four entries. Their indices are in Droid Bay saves.
// Each location supplies a default crystal, atmosphere, local landmark and arrival.
const journeyWorlds=[
  ['Tatooine',0,'#ffc379','Twin suns','Dune Sea','Two suns slip below the dunes. A signal is coming from under the sand.'],
  ['Naboo',1,'#53e2a0','Lake country','Lake Paonga','A ripple crosses the lake. Something underneath is calling your name.'],
  ['Coruscant',2,'#b491ff','City lights','Temple District','Between the towers, one beacon flashes a message meant for you.'],
  ['Mandalore',5,'#9ad6ff','Crystal plains','Living Waters','The crystal plains ring like a bell. Follow the echo to the forge.'],
  ['Hoth',13,'#d7f2ff','Ice fields','Echo Base','A faint chirp comes through the snow. A little friend needs power.'],
  ['Mustafar',7,'#ff8659','Lava rivers','Fire Falls','Beyond the lava falls, a tiny light blinks in the dark.'],
  ['Endor',8,'#aade89','Forest moon','Ewok Village','The treetops are humming. A new friend is waiting among the roots.'],
  ['Kamino',6,'#a0e3ff','Storm seas','Tipoca City','A flash of lightning lights up a workshop above the waves.'],
  ['Kashyyyk',1,'#69cfaa','Giant trees','Kachirho','A cable winds down a giant tree. Its end is still sparking.'],
  ['Geonosis',7,'#ffb07d','Rock spires','Spire Canyons','A signal bounces between the spires. The old workshop is awake.'],
  ['Dathomir',9,'#ff94ae','Crimson mist','Singing Mountain','A bright spark dances through the red mist. Follow it into the cliffs.'],
  ['Bespin',3,'#ffe5a2','Golden clouds','Cloud City','A gust parts the clouds. The landing lights are on just for you.'],
  ['Ahch-To',20,'#65d4eb','Ocean islands','Temple Island','Waves wash against the stone steps. Something inside is singing.'],
  ['Dagobah',11,'#addf8c','Misty swamps','Dragonsnake Bog','Tiny lights flicker across the swamp. One of them beeps back.'],
  ['Felucia',12,'#eaa4ff','Giant flowers','Fungal Forest','A flower opens as you pass. A hidden door opens with it.'],
  ['Crait',14,'#ffb3aa','Salt flats','Crystal Caves','A red trail cuts through the salt. It leads to a buried workshop.'],
  ['Jedha',3,'#ffdf9c','Ancient ruins','Pilgrim Road','Every step on the old road makes the stones sing a little louder.'],
  ['Scarif',6,'#60e7cf','Blue lagoons','Citadel Lagoon','A wave leaves a glowing power cell at your feet.'],
  ['Alderaan',15,'#b7dbff','Snowy peaks','Aldera','A little signal crosses the mountain valley. It sounds like a hello.'],
  ['Ilum',13,'#99edff','Frozen caves','Crystal Canyon','A song rises through the ice. You will need a friend to find its source.']
];
// Each four-panel matte is addressed in reading order, independent of the
// save indices. Preload only the selected hall during the flight.
const templeSheets={
  core:[0,6,4,5],lake:[1,2,3,7],islands:[11,12,13,17],canyons:[9,10,15,16],forest:[8,14,18,19]
};
function templeFor(world){
  const [sheet,ids]=Object.entries(templeSheets).find(([,ids])=>ids.includes(world));
  return {url:asset('art/temples-'+sheet+'.webp'),quadrant:ids.indexOf(world)};
}
function beaconColors(world){
  const home=journeyWorlds[world][1];
  const other=[1,2,0,3,9,6,7,13].filter(i=>i!==home);
  return [other[world%other.length],home,other[(world+1)%other.length]];
}
const traits=['Brave','Curious','Goofy'];
function personality(bot){
  return traits.includes(bot.trait)?bot.trait:'Curious';
}
function welcome(bot){
  if(bot.memory?.rescued)return 'Remember the little glider we saved? I still hear its song.';
  return {
    Brave:'I’ll light the way. Let’s go into the crystal cave together!',
    Curious:'I picked up a song under the temple. Can we find out who’s singing?',
    Goofy:'My knees are rattling. Wait, do I have knees? Let’s find that cave!'
  }[personality(bot)];
}

function createJourney({getBot,land,pair,react,fitCrystal}){
  const worlds=journeyWorlds,voyage=$('voyage'),field=$('space-stage'),targets=$('targets');
  const routes=[
    ['ceremony','Homeworld','globe'],['droid','Droid Bay','head'],['trials','Kyber trials','crystal'],
    ['forge','Saber Forge','crest'],['training','Saber training','bolt'],['oath','Knighting','gear'],['holocron','My holocron','finish']
  ];
  const waiters=new Set();
  let engine,q,scene='',drag,hint,flightFrame,session;
  function later(fn,delay){
    const id=setTimeout(()=>{waiters.delete(id);fn()},delay);
    waiters.add(id);
  }
  function cleanup(){
    for(const id of waiters)clearTimeout(id);
    waiters.clear();cancelAnimationFrame(flightFrame);
    if(viewCanvas.parentNode===field)$('studio').insertBefore(viewCanvas,$('buddy'));
    targets.replaceChildren();$('commands').replaceChildren();$('projection').hidden=true;
    voyage.classList.remove('flying');drag=null;hint=null;
    $('land').disabled=false;$('mission-detail').textContent='';
    engine?.stop();
  }
  function stop(){
    cleanup();voyage.hidden=true;scene='';
    for(const dlg of [$('star-map'),$('directory')])if(dlg.open)dlg.close();
  }
  function button(parent,label,fn,className='outline',symbol){
    const b=document.createElement('button');b.type='button';b.className=className;
    b.textContent=label;b.onclick=fn;
    if(symbol)b.insertAdjacentHTML('beforeend',icon(symbol));
    parent.append(b);return b;
  }
  const primary=(label,fn,symbol='next')=>button($('commands'),label,fn,'primary',symbol);
  const secondary=(label,fn)=>button($('commands'),label,fn);
  function hit(label,[x,y],diameter,fn,caption=''){
    const el=button(targets,caption,fn,'target');
    el.setAttribute('aria-label',label);
    el.style.left=(3+x)/6*100+'%';el.style.top=(3-y)/6*100+'%';
    el.style.width=diameter/6*100+'%';
    if(caption){const tag=document.createElement('span');tag.textContent=caption;el.replaceChildren(tag)}
    return el;
  }
  function go(hash){
    if(location.hash!=='#'+hash)location.hash=hash;
    else if(!voyage.hidden)open(hash);
  }
  function sceneStart(name,chapter,title,detail=''){
    cleanup();scene=name;voyage.hidden=false;
    voyage.dataset.scene=name;
    const hall=templeFor(q.world);
    if(['arrival','oath','holocron'].includes(name)){
      voyage.style.setProperty('--hall','url("'+hall.url+'")');
      voyage.style.setProperty('--window-x',hall.quadrant%2?'99.4%':'.6%');
      voyage.style.setProperty('--window-y',hall.quadrant<2?'.6%':'99.4%');
    }
    $('chapter').textContent=chapter;$('objective').textContent=title;
    $('mission-detail').textContent=detail;
    $('planet-controls').hidden=$('galaxy').hidden=name!=='sky';
    $('log').hidden=name==='sky';
    $('guide').hidden=['sky','arrival'].includes(name);
    $('words').textContent='';$('speaker').textContent='';
    voyage.style.setProperty('--sky',worlds[q.world][2]);
    engine ||= createJourneyStage($('cosmos'));
    engine.show(name,q);
    $('objective').focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function save(patch){
    const bot=getBot();
    bot.memory={...bot.memory,...patch};pair();
  }
  function speak(text){
    const bot=getBot();
    $('speaker').textContent=bot.name+'   /   '+personality(bot);
    $('words').textContent=text;
  }
  function project(){
    react(personality(getBot())==='Goofy'?'spin':'wave');
    const display=$('projection');
    display.hidden=false;
    display.innerHTML=icon(({courage:'bolt',compassion:'head',wisdom:'orbit',training:'focus',holocron:'finish'})[scene]||'crystal');
    display.style.setProperty('--beam',getBot().light);
    if(hint)hint();
    later(()=>display.hidden=true,2400);
  }
  $('guide').onclick=project;
  $('voyage-sound').onclick=()=>$('sound').click();
  $('chapters').onclick=$('forge-chapters').onclick=()=>{
    const bot=getBot(),list=$('routes');list.replaceChildren();
    routes.forEach(([key,title,glyph],i)=>{
      const row=button(list,title,()=>{
        $('directory').close();
        if(key==='forge'&&!voyage.hidden&&bot.memory?.gem!==undefined&&session!==bot.id)fitCrystal(bot.memory.gem);
        go(key);
      },'outline','next');
      row.insertAdjacentHTML('afterbegin',icon(glyph));
      if(key===location.hash.slice(1)||(!location.hash&&key==='forge'))row.setAttribute('aria-current','page');
      if(i===2&&bot.memory?.level)row.title='Trials complete '+Math.min(bot.memory.level,3)+' of 3';
    });
    $('directory').showModal();
  };
  $('close-route').onclick=()=>$('directory').close();
  $('all-worlds').onclick=()=>{
    $('star-map').showModal();$('destinations').children[q.world].scrollIntoView({block:'nearest'});
  };
  $('close-map').onclick=()=>$('star-map').close();
  for(const id of ['planets','destinations']){
    worlds.forEach(([name],index)=>{
      const el=button($(id),name,()=>{$('star-map').close();choose(index)},'planet');
      const pic=new Image();pic.src=asset('art/world-'+index+'.webp');pic.alt='';pic.draggable=false;el.prepend(pic);
    });
  }
  function melody(notes,hz,delay=142){
    if(muted)return;
    audio();
    notes.forEach((n,i)=>later(()=>{
      if(!document.hidden)tone(hz*n,hz*n,1.72,.064);
    },i*delay));
  }
  function choose(index,quiet=false){
    if(q.flight)return;
    q.world=(index+worlds.length)%worlds.length;
    const [name,id,color,climate,landmark]=worlds[q.world];
    q.tilt=q.yaw=0;
    if(scene!=='sky')sceneStart('sky','01   /   The awakening','Choose your homeworld');
    else engine.show('sky',q);
    if(!quiet)tone(280,crystals[id][1]*6,.44,.065);
    voyage.style.setProperty('--sky',color);
    $('region').textContent=climate;
    $('planet-name').textContent=name;
    $('terrain').textContent=landmark;
    for(const list of [$('planets'),$('destinations')]){
      [...list.children].forEach((el,i)=>el.setAttribute('aria-pressed',String(q.world===i)));
    }
    const strip=$('planets'),selected=strip.children[q.world];
    strip.scrollLeft=selected.offsetLeft-(strip.clientWidth-selected.offsetWidth)/2;
    $('land').setAttribute('aria-label','Land on '+name);
    $('mission-detail').innerHTML=icon('orbit')+'Drag to rotate · Tap to land';
  }
  $('prev-world').onclick=()=>choose(q.world-1);
  $('next-world').onclick=()=>choose(q.world+1);
  $('galaxy').onsubmit=e=>{e.preventDefault();fly()};
  field.onpointerdown=e=>{
    if(!['sky','arrival','oath','holocron'].includes(scene)||e.target.closest('button')||e.button!==0||!e.isPrimary||q.flight)return;
    drag={x:e.clientX,y:e.clientY,yaw:q.yaw,tilt:q.tilt,id:e.pointerId};
    field.setPointerCapture(e.pointerId);
  };
  field.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)>6)drag.moved=true;
    if(drag.moved){
      q.yaw=drag.yaw+dx*.014;q.tilt=clamp(drag.tilt+dy*.012,-1.38,1.38);engine.cue();
    }
  };
  field.onpointercancel=()=>drag=null;
  field.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    if(scene==='sky'&&!drag.moved)fly();
    drag=null;
  };
  function fly(){
    if(q.flight||scene!=='sky')return;
    $('pilot').blur();$('land').disabled=true;q.flight=.001;
    const backdrop=new Image();backdrop.src=templeFor(q.world).url;
    voyage.classList.add('flying');
    tone(61,322,.94,.105,'triangle');tone(316,59,1.2,.062);
    const start=performance.now();
    function approach(now){
      q.flight=reduced.matches?1:clamp((now-start)/1260,0,1);
      engine.cue();
      if(q.flight<1)flightFrame=requestAnimationFrame(approach);
      else arrive();
    }
    flightFrame=requestAnimationFrame(approach);
  }
  function arrive(){
    const [name,id,,climate,landmark,intro]=worlds[q.world];
    const pilot=$('pilot').value.trim()||'Captain';
    land(q.world,pilot);
    q.flight=q.tilt=q.yaw=0;
    sceneStart('arrival',name+'   /   '+landmark,'Welcome, '+pilot,'Temple of the '+climate.replace(/\b\w/g,c=>c.toUpperCase()));
    $('speaker').textContent='Incoming transmission';$('words').textContent=intro;
    primary('Build my droid',()=>go('droid'));
    secondary('Change world',()=>open('ceremony'));
    melody([1,1.5,2,2.5+q.world%3*.25,3],crystals[id][1]*1.65,227);
  }
  function startTrial(index){
    q.bits=[0,0,0];
    const [kind,title,detail]=[
      ['courage','Courage','Light all three beacons.'],
      ['compassion','Compassion','Lift the rocks to free the little glider.'],
      ['wisdom','Wisdom','Turn the rings until the three lights point up.']
    ][index];
    sceneStart(kind,'Kyber trials   /   0'+(index+1)+' of 03',title,detail);
    const bot=getBot(),style=personality(bot);
    const lines={
      Brave:['We can do this together. Which light will you reach for first?','That little glider is scared. Let’s show it we’re here to help.','Take your time. A steady hand can open this door.'],
      Curious:['Listen! Each light sings a different note. Which one calls to you?','I hear a little squeak. Can you lift those rocks with the Force?','I think these marks make a key. Try lining them up under the arrow.'],
      Goofy:['It’s dark in here. I forgot my night-light. Can you turn these on?','My sensors say this rock is squeaking. No, wait, there’s a friend under it!','Round and round! I’m dizzy. Tap a ring to turn it.']
    };
    speak(lines[style][index]);
    const actions=[];
    const tips=[
      'Tap each glowing crystal. Start with your favorite color.',
      'Tap the blue marks on the rocks, or swipe them up.',
      'Tap the gold light on each ring. Stop when it turns blue at the top.'
    ];
    hint=()=>{
      const i=index===2?q.rings.findIndex(n=>n%4):q.bits.findIndex(v=>!v);
      if(i<0)return;
      const el=actions[i];
      el.classList.add('pointed');later(()=>el.classList.remove('pointed'),2000);speak(tips[index]);
    };
    secondary('Ask '+bot.name,project);
    function success(){
      hint=null;targets.replaceChildren();$('commands').replaceChildren();$('projection').hidden=true;
      $('mission-detail').textContent=['The path is open.','The glider is free!','The door is open.'][index];
      const level=index+1;
      save({level,chosen:q.crystal,...(index===1?{rescued:true}:{})});
      react(index===1||style==='Goofy'?'spin':'wave',false);
      melody([1,1.25,1.5,2],220+index*44);
      speak([
        'You lit a path for both of us, '+bot.pilot+'. I’ll remember which light you chose first.',
        'Look at those ears! I think you just made a friend, '+bot.pilot+'.',
        'Do you hear that, '+bot.pilot+'? Something in the wall is calling you.'
      ][index]);
      primary(index===2?'Follow the song':'Continue',()=>index===2?reveal():startTrial(index+1));
    }
    if(index<2){
      const sites=index?rockSites:beaconSites;
      sites.forEach((site,i)=>{
        const label=index?'Lift rock '+(i+1):'Light '+crystals[q.colors[i]][0]+' beacon';
        function tap(){
          if(q.bits[i])return;
          if(!index&&!q.bits.some(Boolean))q.crystal=q.colors[i];
          q.bits[i]=performance.now();engine.cue();
          if(index)tone(110,670,.59,.071,'triangle');
          else tone(294*(1+i*.25),294*(1+i*.25),1.37,.091);
          react(i===1&&style==='Goofy'?'spin':'wave',false);
          el.disabled=true;el.classList.remove('pointed');
          if(index)el.hidden=true;else el.innerHTML='<span>'+icon('tick')+'</span>';
          if(q.bits.every(Boolean))success();
        }
        const el=hit(label,site,1.82,tap,index?'Lift':'Light');
        actions.push(el);
        if(index){
          let y;
          el.onpointerdown=e=>{y=e.clientY;el.setPointerCapture(e.pointerId)};
          el.onpointerup=e=>{if(y-e.clientY>20)tap()};
        }
      });
    }else{
      q.rings=[3,1,2];
      const sizes=['Inner','Middle','Outer'];
      for(let i=0;i<3;i++){
        const el=hit('Turn '+sizes[i].toLowerCase()+' ring',[0,0],2.26+i*1.15,()=>{
          if(q.rings[i]%4===0)return;
          q.rings[i]++;q.bits[i]=performance.now();engine.cue();
          el.classList.remove('pointed');
          const done=q.rings[i]%4===0;
          if(done){el.disabled=true;react('wave',false)}
          tone(done?660:180,done?990:278,done?.55:.14,.069);
          if(q.rings.every(n=>n%4===0))success();
        });
        el.classList.add('dial');el.style.zIndex=3-i;actions.push(el);
      }
    }
  }
  function reveal(){
    const bot=getBot(),name=crystals[q.crystal][0];
    sceneStart('reveal','Kyber trials   /   The calling','Listen to the crystal');
    speak('One crystal is singing the same note as your first beacon…');
    melody([1,1.5,2,2.5,3,4,5],crystals[q.crystal][1]*2,344);
    function collect(){
      save({level:4,gem:q.crystal,visits:(bot.memory?.visits||0)+1});
      session=bot.id;
      fitCrystal(q.crystal);go('forge');
    }
    later(()=>{
      $('objective').textContent=name+' kyber';
      $('mission-detail').textContent='The crystal chose you.';
      speak('It’s yours, '+bot.pilot+'! Take it to the forge. You can still change its color there.');
      hit('Take the floating crystal',[0,0],4.46,collect);
      primary('Take to the forge',collect,'crest');react('wave',false);
    },reduced.matches?70:2760);
  }
  function trials(){
    const bot=getBot(),memory=bot.memory||{},level=memory.level||0;
    const first=worlds[bot.world][1];
    q.colors=beaconColors(bot.world);
    const resume=()=>{
      q.crystal=memory.chosen??first;
      if(level<3)startTrial(level);
      else reveal();
    };
    if(!level)return resume();
    sceneStart('returning','Kyber trials   /   The crystal cave','Welcome back, '+bot.pilot);
    const name=crystals[memory.gem??memory.chosen??first][0];
    speak(level===4?'I remember your '+name.toLowerCase()+' crystal and the little glider we saved. Want to hear the cave again?':
      'You finished '+level+' of 3 trials. I saved our spot.');
    primary(level===4?'Use '+name+' kyber':'Continue trials',()=>{
      if(level!==4)return resume();
      session=bot.id;fitCrystal(memory.gem);go('forge');
    });
    secondary('Play again',()=>startTrial(0));
  }
  function renderBlade(){
    if(scene!=='training'||!targets.clientWidth)return;
    const size=targets.clientWidth;
    viewCanvas.style.setProperty('--side',size+'px');
    if(!viewCanvas.clientWidth)return;
    model.render({...view,angle:-.535,blade:1,focus:1,zoom:1,yaw:0,roll:0,lift:0,separation:0,swap:null,
      width:viewCanvas.clientWidth,height:viewCanvas.clientHeight});
  }
  new ResizeObserver(renderBlade).observe(targets);
  function training(){
    sceneStart('training','Saber training   /   The practice hall','Deflect the lights','Tap the glowing remote five times.');
    q.hit=0;q.strike=0;
    field.insertBefore(viewCanvas,targets);viewCanvas.tabIndex=-1;viewCanvas.setAttribute('aria-hidden','true');
    viewCanvas.style.setProperty('--angle','-57deg');renderBlade();
    speak('Eyes on the red light, '+getBot().pilot+'. Your saber will follow your tap.');
    const bot=getBot();
    save({saber:{...build}});
    function next(){
      const [x,y]=trainingSites[q.hit];
      const el=hit('Deflect light '+(q.hit+1),[x,y],1.68,()=>{
        el.remove();hint=null;
        q.strike=performance.now();
        const angle=-Math.atan2(2.1+y,x);
        viewCanvas.style.setProperty('--angle',angle+'rad');
        tone(95,540,.3,.1,'triangle');tone(1140,304,.38,.058);
        react(q.hit%2?'wave':'spin',false);
        later(()=>{
          q.hit++;q.strike=0;engine.cue();$('mission-detail').textContent=q.hit+' of 5 deflected';
          if(q.hit===5){
            $('objective').textContent='Training complete';speak('Five perfect blocks! '+bot.pilot+', it’s time to bring in your co-pilot.');
            save({trained:true});
            primary('Knighting',()=>go('oath'));secondary('Train again',training);melody([1,1.5,2,3],220);
          }else{
            viewCanvas.style.setProperty('--angle',q.hit%2?'-126deg':'-54deg');
            if(q.hit===3)speak(personality(bot)==='Goofy'?'Whoa! You almost gave me a haircut. Two more!':'Just two more. You’ve got this!');
            next();
          }
        },reduced.matches?100:346);
      });
      el.classList.add('remote-target');
      hint=()=>{el.classList.add('pointed');speak('Tap the red eye inside the glowing circle.')};
    }
    next();
  }
  function oath(){
    const bot=getBot();
    sceneStart('oath','The knighting   /   A promise','Stand together','I will be brave, help others, and listen before I act.');
    speak('Say the promise together. Then each of you can tap a seal.');
    const wrap=document.createElement('div');wrap.id='promise';
    const note=document.createElement('input');
    note.autocomplete='off';note.maxLength=92;note.placeholder='A note from Dad (optional)';
    note.setAttribute('aria-label','A note from Dad');note.value=bot.memory?.note||'';
    wrap.append(note);$('commands').append(wrap);
    const seals=['Young Jedi','Dad'].map(label=>{
      const seal=button(wrap,label,()=>{
        if(seal.disabled)return;
        seal.disabled=true;seal.classList.add('sealed');
        tone(240,680,.71,.074);
        if(seals.every(s=>s.disabled)){
          save({knighted:true,note:note.value.trim()});
          go('holocron');
        }
      });
      seal.onpointerup=e=>{if(e.pointerType==='touch'&&document.elementFromPoint(e.clientX,e.clientY)===seal)seal.click()};
      return seal;
    });
    hint=()=>speak('You can tap both seals yourself, or take turns with Dad.');
  }
  function holocron(){
    const bot=getBot(),memory=bot.memory||{},home=worlds[bot.world][0];
    const name=crystals[q.crystal][0];
    sceneStart('holocron','My holocron   /   '+home,memory.knighted?'Rise, Jedi '+bot.pilot:bot.pilot+'’s journey',
      [bot.name,name+' kyber',Math.min(3,memory.level||0)+'\u00a0of\u00a03\u00a0trials',memory.trained?'Training complete':''].filter(Boolean).join('   ·   '));
    speak(memory.note?'Dad says “'+memory.note+'”':memory.knighted?'I’ll always be your co-pilot, '+bot.pilot+'. May the Force be with you.':
      'I’ll keep our adventure here. Come back after your trials to see what changes.');
    if(memory.knighted){
      melody([1,1.5,2,2.5,3,4],146.83,245);
      primary('Save keepsake',()=>keepsake(bot,home,name),'save');
    }else primary('Continue',()=>{
      if(memory.trained)return go('oath');
      if(memory.level!==4)return go('trials');
      fitCrystal(memory.gem);go('forge');
    });
    secondary('Kyber trials',()=>go('trials'));
    hint=()=>speak(memory.rescued?'I remember the day we saved a cave glider together on '+home+'.':'Our story started on '+home+'.');
  }
  function keepsake(bot,home,name){
    const paper=document.createElement('canvas');paper.width=1280;paper.height=920;
    const c=paper.getContext('2d'),color=palette[q.crystal];
    const light=c.createRadialGradient(640,50,12,640,150,780);
    light.addColorStop(0,'#163750');light.addColorStop(1,'#040910');c.fillStyle=light;c.fillRect(0,0,1280,920);
    for(let i=0;i<346;i++){
      c.fillStyle='rgba(194,225,255,'+(.39+.29*Math.sin(543*i))+')';
      c.fillRect((i*509)%1280,(i*i*47)%920,i%3+.2,i%3+.2);
    }
    c.strokeStyle='#deb97b';c.lineWidth=3;c.strokeRect(39,39,1202,842);c.lineWidth=1;c.strokeRect(53,53,1174,814);
    c.translate(640,0);c.textAlign='center';
    function line(message,y,size,tint,face='Rajdhani'){
      c.font='700 '+size+'px '+face+', sans-serif';c.fillStyle=tint;c.fillText(message,0,y,1080);
    }
    c.shadowColor=color;c.shadowBlur=32;c.fillStyle=color;
    c.beginPath();c.moveTo(0,86);c.lineTo(36,144);c.lineTo(0,201);c.lineTo(-36,144);c.closePath();c.fill();c.stroke();
    c.shadowBlur=0;
    line('THE JEDI CEREMONY',270,34,'#ffdea6','Orbitron');
    line(bot.pilot,391,84,'#ffffff','Orbitron');
    line('Jedi Knight of '+home,473,53,'#b9ecff');
    line('I will be brave, help others, and listen before I act.',564,42,'#e4eef9');
    const note=bot.memory?.note;
    if(note){
      const split=note.lastIndexOf(' ',50);
      const mid=note.length>46?(split>29?split:46):note.length;
      line('“'+note.slice(0,mid)+(mid===note.length?'”':''),649,39,'#ffdea6');
      if(mid<note.length)line(note.slice(mid).trim()+'”',696,39,'#ffdea6');
      line('— Dad',742,31,'#ffdea6');
    }
    line(bot.name+'   ·   '+name+' kyber   ·   '+home,826,35,'#b3d3e2');
    const link=document.createElement('a');link.href=paper.toDataURL('image/png');link.download='Jedi-Ceremony.png';
    document.body.append(link);link.click();link.remove();
  }
  function open(hash){
    const bot=getBot(),memory=bot.memory||{};
    q={world:bot.world,crystal:memory.saber?.crystal??memory.gem??worlds[bot.world][1],yaw:0,tilt:0,flight:0,bits:[0,0,0],rings:[3,1,2],hit:0};
    if(hash==='ceremony'){
      $('pilot').value=bot.pilot==='Captain'?'':bot.pilot;
      choose(bot.world,true);
    }else if(hash==='trials')trials();
    else if(hash==='training'){q.crystal=build.crystal;training()}
    else if(hash==='oath')oath();
    else holocron();
  }
  return {open,stop};
}
