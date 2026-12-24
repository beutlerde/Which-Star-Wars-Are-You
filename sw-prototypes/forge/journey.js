// Never reorder the first four entries. Their indices are in Droid Bay saves.
// Each location supplies a default crystal, atmosphere, local landmark and arrival.
const journeyWorlds=[
  ['Tatooine',0,'#ffc379','Twin suns','Lars Homestead','A vaporator near Luke’s childhood home is picking up a signal. A droid could decode it.'],
  ['Naboo',1,'#53e2a0','Lake country','Lake Paonga','A ripple crosses the lake. Something underneath is calling your name.'],
  ['Coruscant',2,'#b491ff','City lights','Jedi Temple & Galactic Senate','A beacon flashes between the Jedi Temple and the Senate. Can your droid trace it?'],
  ['Mandalore',5,'#9ad6ff','Crystal plains','Living Waters','The crystal plains ring like a bell. Follow the echo to the forge.'],
  ['Hoth',13,'#d7f2ff','Ice fields','Echo Base','A faint chirp comes through the snow. A little friend needs power.'],
  ['Mustafar',7,'#ff8659','Lava rivers','Fortress Vader','A distress call is coming from the far side of the lava river. You’ll need a droid to find it.'],
  ['Endor',8,'#aade89','Forest moon','Ewok Village','The treetops are humming. A new friend is waiting among the roots.'],
  ['Kamino',6,'#a0e3ff','Storm seas','Tipoca City','A flash of lightning lights up a workshop above the waves.'],
  ['Kashyyyk',1,'#69cfaa','Giant trees','Kachirho','A cable winds down a giant tree. Its end is still sparking.'],
  ['Geonosis',7,'#ffb07d','Rock spires','Spire Canyons','A signal bounces between the spires. The old workshop is awake.'],
  ['Dathomir',9,'#ff94ae','Crimson mist','Nightsister Forest','A tiny light dances through the green mist. It blinks in a pattern only a droid would know.'],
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
  const site=[0,2,5,10].indexOf(world);
  if(site!==-1)return {url:asset('art/landmarks.webp'),quadrant:site,local:true};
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
  if(bot.memory?.rescued)return 'Remember '+(scoutNames[bot.memory.scout]||'Tavi')+'? Another map of the caves just arrived!';
  return {
    Brave:'I’ll light the way. Let’s go into the crystal cave together!',
    Curious:'I picked up a song under the temple. Can we find out who’s singing?',
    Goofy:'My knees are rattling. Wait, do I have knees? Let’s find that cave!'
  }[personality(bot)];
}

function createJourney({getBot,land,pair,react,fitCrystal}){
  const worlds=journeyWorlds,voyage=$('voyage'),field=$('space-stage'),targets=$('targets');
  const routes=[
    ['ceremony','Create my Jedi','crest'],['homeworld','Homeworld','globe'],['droid','Droid Bay','head'],['depot','Droid Depot · Companions','collection'],['trials','Kyber trials','crystal'],
    ['scouts','Choose a cave scout','head'],['forge','Saber Forge','crest'],['training','Saber training','bolt'],['balance','Boulder balance','orbit'],['handstand','Handstand','head'],['oath','Knighting','gear'],['holocron','My holocron','finish'],['hangar','Starship Hangar','ship']
  ];
  const waiters=new Set();
  let ship=0,namedBot;
  // Keep one editable name from the wardrobe all the way to landing.
  const pilotField=$('pilot'),pilotLabel=pilotField.labels[0];
  pilotField.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&scene==='jedi'){e.preventDefault();pilotField.blur()}
  });
  try{const choice=Number(localStorage.getItem('sw_ship'));if(flightDeck[choice])ship=choice}catch{}
  let engine,q,scene='',drag,hint,flightFrame,session,playFrame;
  function later(fn,delay){
    const id=setTimeout(()=>{waiters.delete(id);fn()},delay);
    waiters.add(id);
  }
  function cleanup(){
    for(const id of waiters)clearTimeout(id);
    sounds.dropStone();cancelAnimationFrame(playFrame);field.classList.remove('shield-hit');
    waiters.clear();cancelAnimationFrame(flightFrame);
    if(viewCanvas.parentNode===field)$('studio').insertBefore(viewCanvas,$('buddy'));
    targets.replaceChildren();$('commands').replaceChildren();$('projection').hidden=true;
    voyage.classList.remove('flying');drag=null;hint=null;
    $('land').disabled=false;$('mission-detail').textContent='';
    engine?.stop();
  }
  function stop(){
    cleanup();voyage.hidden=true;scene='';
    for(const dlg of [$('star-map'),$('directory'),$('ships'),$('kyber-picker')])if(dlg.open)dlg.close();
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
  function displayLevel(){
    $('level-chip').textContent='Lv '+journeyAccount.level+' · '+hero.credits+' CR';
    $('level-chip').setAttribute('aria-label','My Jedi, level '+journeyAccount.level+', '+hero.xp+' XP and '+hero.credits+' credits');
    $('level-chip').title='My Jedi · '+hero.xp+' XP · '+hero.credits+' Imperial Credits';
  }
  $('level-chip').onclick=()=>go('jedi');
  function earn(xp,credits){
    const up=journeyAccount.award(xp,credits);
    $('earnings').textContent=(up?'Level '+journeyAccount.level+' unlocked!  ·  ':'')+'+'+xp+' XP  ·  +'+credits+' Imperial Credits';
    displayLevel();
    if(up)melody([1,1.5,2,3],196,180);
  }
  function sceneStart(name,chapter,title,detail=''){
    cleanup();scene=name;voyage.hidden=false;
    voyage.dataset.scene=name;displayLevel();$('earnings').textContent='';
    const intro=name==='jedi'&&q.intro;
    $('identity').hidden=!intro;
    if(intro)$('identity').append(pilotLabel,pilotField);
    else if(pilotField.parentNode!==$('landing'))$('landing').prepend(pilotLabel,pilotField);
    $('outfitter').hidden=!['jedi','scouts','depot'].includes(name);
    $('outfit-tools').hidden=name!=='jedi';
    $('inspect').hidden=!['jedi','depot'].includes(name);
    $('inspect').setAttribute('aria-pressed','false');
    $('inspect').onclick=()=>{
      q.close=!q.close;
      $('inspect').setAttribute('aria-pressed',String(q.close));
      engine.cue();
    };
    $('ally').hidden=true;
    if(hero.look.Crew&&['training','courage','compassion','wisdom','balance','holocron'].includes(name)){
      $('ally').replaceChildren(crewImage(hero.look.Crew));$('ally').hidden=false;
    }
    const hall=templeFor(q.world);
    voyage.dataset.local=String(!!hall.local);
    $('ship-choice').hidden=name!=='sky';
    if(['arrival','oath','holocron'].includes(name)){
      voyage.style.setProperty('--hall','url("'+hall.url+'")');
      voyage.style.setProperty('--window-x',hall.quadrant%2?'99.4%':'.6%');
      voyage.style.setProperty('--window-y',hall.quadrant<2?'.6%':'99.4%');
    }
    $('chapter').textContent=chapter;$('objective').textContent=title;
    $('mission-detail').textContent=detail;
    $('planet-controls').hidden=$('galaxy').hidden=name!=='sky';
    $('log').hidden=['jedi','sky','scouts','depot'].includes(name);
    $('guide').hidden=['sky','arrival'].includes(name);
    $('words').textContent='';$('speaker').textContent='';
    voyage.style.setProperty('--sky',worlds[q.world][2]);
    engine ||= createJourneyStage($('cosmos'));
    if($('outfitter').hidden)engine.show(name,q);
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
      if(key===(!location.hash||location.hash==='#jedi'?'ceremony':location.hash.slice(1)))row.setAttribute('aria-current','page');
      if(key==='trials'&&bot.memory?.level)row.title='Trials complete '+Math.min(bot.memory.level,3)+' of 3';
    });
    const dad=button(list,'A note from Dad',()=>{$('directory').close();familyMessage.open()},'outline','next');
    dad.insertAdjacentHTML('afterbegin',icon('save'));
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
    if(scene!=='sky')sceneStart('sky','02   /   The awakening','Choose your homeworld');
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
  function identifyShip(){
    const el=$('ship-choice');
    const name=hangarData.assigned?hullCatalog[hangarData.craft.hull][0]:flightDeck[ship][0];
    el.innerHTML=icon('orbit')+name+icon('next');
    el.setAttribute('aria-label','Choose ship. Flying the '+name);
    [...$('ship-list').children].forEach((row,i)=>row.setAttribute('aria-pressed',String(i===(hangarData.assigned?flightDeck.length:ship))));
  }
  flightDeck.forEach(([name,file],i)=>{
    const b=button($('ship-list'),name,()=>{
      hangarData.assigned=false;persistHangar();q.custom=null;
      $('ships').close();ship=q.ship=i;identifyShip();engine.show('sky',q);
      try{localStorage.setItem('sw_ship',String(i))}catch{}
      tone(84,290,.54,.068,'triangle');
    },'planet');
    const img=new Image();img.alt='';img.src=asset('art/ship-'+file+'.webp');b.prepend(img);
  });
  const customRow=button($('ship-list'),'My hangar ship',()=>{
    $('ships').close();hangarData.assigned=true;persistHangar();q.custom=hangarData.craft;
    identifyShip();engine.show('sky',q);
  },'planet');
  const customImage=new Image();customImage.alt='';customRow.prepend(customImage);
  button($('ship-list'),'Starship Hangar',()=>{$('ships').close();go('hangar')},'planet','ship');
  $('ship-choice').onclick=()=>{
    customImage.src=shipPicture(hangarData.craft);
    $('ships').showModal();
  };
  $('close-kyber').onclick=()=>$('kyber-picker').close();
  $('close-ships').onclick=()=>$('ships').close();
  $('prev-world').onclick=()=>choose(q.world-1);
  $('next-world').onclick=()=>choose(q.world+1);
  $('galaxy').onsubmit=e=>{e.preventDefault();fly()};
  field.onpointerdown=e=>{
    if(!['sky','arrival','oath','holocron','jedi','scouts','depot'].includes(scene)||e.target.closest('button')||e.button!==0||!e.isPrimary||q.flight)return;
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
    const local=templeFor(q.world).local;
    sceneStart('arrival',local?name:name+'   /   '+landmark,'Welcome, '+pilot,
      local?landmark:'Temple of the '+climate.replace(/\b\w/g,c=>c.toUpperCase()));
    $('speaker').textContent='Incoming transmission';$('words').textContent=intro;
    primary('Build my droid',()=>go('droid'));
    secondary('My Jedi',()=>go('jedi'));
    secondary('Change world',()=>open('homeworld'));
    melody([1,1.5,2,2.5+q.world%3*.25,3],crystals[id][1]*1.65,227);
  }
  // Pause the active challenge when the document or a native dialog hides it.
  function gameLoop(run){
    cancelAnimationFrame(playFrame);
    let last=performance.now();
    function tick(now){
      // Physics needs small steps. Let the scripted lift follow real time
      // even on a slow renderer. Pause both clocks while a menu is open.
      const dt=clamp(now-last,0,q.lifting?500:105);last=now;
      const paused=document.hidden||!!document.querySelector('dialog[open]');
      if(q.lifting)sounds.stonePower(paused?0:q.lifting.ms);
      if(!paused&&run(dt)===false)return;
      playFrame=requestAnimationFrame(tick);
    }
    playFrame=requestAnimationFrame(tick);
  }
  function meter(id,parent=$('mission-detail')){
    const div=document.createElement('div');div.id=id;parent.append(div);return div;
  }
  function startTrial(index,practice=false){
    q.bits=[0,0,0];q.waveAt=0;q.scout=hero.scout;
    const friend=scoutNames[q.scout],rules=trialRules(journeyAccount.level);
    q.stops=rules.stops;q.rockPulse=0;q.lifting=null;
    const [kind,title,detail]=[
      ['courage','Choose your kyber','Tap the color you want to earn.'],
      ['compassion','Compassion','Lift all three rocks to free '+friend+'.'],
      ['wisdom','Wisdom','Line up the lights under the arrow.']
    ][index];
    sceneStart(kind,'Kyber trials   /   0'+(index+1)+' of 03',title,detail);
    const bot=getBot(),style=personality(bot),status=$('mission-detail'),controls=$('commands');
    const titles=['Courage','Compassion','Wisdom'];
    function prompt(text){
      speak(text);
      react(style==='Goofy'?'spin':'wave',false);
    }
    function success(){
      hint=null;cancelAnimationFrame(playFrame);targets.replaceChildren();controls.replaceChildren();$('projection').hidden=true;
      $('objective').textContent=titles[index];
      status.textContent=['The path is open.',friend+' is free!','The door is open.'][index];
      if(!practice)save({level:index+1,chosen:q.crystal,...(index===1?{rescued:true,scout:q.scout}:{})});
      earn([30,30,40][index],[15,20,25][index]);
      melody([1,1.25,1.5,2],220+index*44);
      if(index===1){
        greetScout();
        primary(practice?'Kyber trials':'Continue',()=>practice?go('trials'):startTrial(2));
        return;
      }
      prompt(index===0?
        'You remembered every note, '+bot.pilot+'! Your '+crystals[q.crystal][0].toLowerCase()+' crystal is calling us.':
        'Do you hear that, '+bot.pilot+'? A crystal in the wall is singing your song.'
      );
      primary(index===2?'Follow the song':'Continue',()=>index===2?reveal():startTrial(index+1));
    }
    function greetScout(){
      let count=0;
      const replies=[
        ['“Thanks, '+bot.pilot+'! Next time I’ll check the ceiling before I sing.”',
          '“You found me, '+bot.pilot+'! My lights must be brighter than I thought.”',
          '“Thanks, '+bot.pilot+'! I’ll stick to flying. Caves are too low.”'][q.scout],
        '“You speak scout! That wave means ‘friends’ where I come from.”',
        '“I mapped every tunnel in this cave. Twice. I got a little lost.”',
        '“Hear that hum? The crystals sing back if you listen.”'
      ];
      function reply(){
        $('speaker').textContent=friend+'   /   '+scoutRoles[q.scout];
        $('words').textContent=replies[count%replies.length];
        if(!muted){
          const chirps=count%2?[724,416,655,886]:[434,771,537,892];
          const line=count;
          chirps.forEach((hz,i)=>later(()=>{
            if(count===line&&!document.hidden)tone(hz,hz*(i===3?.76:1.29),.165,.046,'triangle');
          },(line?0:690)+i*114));
        }
      }
      function wave(){
        const now=performance.now();
        if(q.waveAt&&now-q.waveAt<810)return;
        q.waveAt=now;count++;reply();engine.cue();
      }
      reply();
      hit('Wave to '+friend,[0,.33],3.8,wave);
      secondary('Wave to '+friend,wave);
      hint=()=>speak(friend+' is waving! Tap to wave back.');
    }
    if(index===0){
      speak('These colors come from '+worlds[q.world][0]+'. Pick one now, then win it in the trials.');
      const chooseCrystal=id=>{
        $('kyber-picker').close();
        q.crystal=id;
        if(!q.colors.includes(id))q.colors[1]=id;
        targets.replaceChildren();controls.replaceChildren();
        engine.show(kind,q);
        tone(crystals[id][1]*5,crystals[id][1]*7,1,.071);
        $('objective').textContent='Courage';
        memoryGame();
      };
      for(const [i,site] of beaconSites.entries()){
        const id=q.colors[i],name=crystals[id][0];
        hit('Choose '+name+' kyber',site,1.82,()=>chooseCrystal(id),name);
      }
      secondary('All 31 colors',()=>{
        const list=$('kyber-list');list.replaceChildren();
        crystals.forEach(([name],i)=>{
          const el=button(list,name,()=>chooseCrystal(i),'planet');
          el.prepend(artwork('crystal',i));
        });
        $('kyber-picker').showModal();list.scrollTop=0;
      });
      hint=()=>speak('Your choice sets the color of the crystal that flies to you at the end.');
      function memoryGame(){
        let round=0,pattern=echoPattern(rules.extra),played=0,phase='ready',stepTime=0,beat=-1;
        const notes=[329.63,440,554.37];
        const labels=['Left','Middle','Right'];
        const taps=beaconSites.map((site,i)=>hit('Echo '+labels[i],site,1.79,()=>tap(i),labels[i]));
        const replay=primary('Listen',play,'voice');
        const assist=secondary('Hint',project);
        function lights(active=-1){
          taps.forEach((el,i)=>{
            el.classList.toggle('singing',active===i);
            el.style.setProperty('--key',palette[q.colors[i]]);
            el.disabled=phase!=='echo';
            q.bits[i]=i===active?1:0;
          });
          if(active!==-1)tone(notes[active],notes[active],.64,.105);
          engine.cue();
        }
        function report(cue){
          status.textContent='Round '+(round+1)+' / 3   ·   '+cue;
          const row=meter('echo-marks');
          for(let i=0;i<pattern.length;i++){
            const dot=document.createElement('b');dot.className=i<played?'played':i===beat?'now':'';row.append(dot);
          }
        }
        function play(){
          if(phase==='listen'||phase==='pass')return;
          played=0;phase='listen';stepTime=-305;beat=-1;
          replay.disabled=true;assist.disabled=true;
          lights();report('Watch the lights');speak('Watch and listen. Your turn comes next.');
          const interval=[870,735,620][round]*rules.beat+(hero.look.Crew===6?130:0)+(reduced.matches?180:0);
          gameLoop(dt=>{
            stepTime+=dt;
            if(stepTime<0)return;
            const n=Math.floor(stepTime/interval);
            if(n>=pattern.length){
              phase='echo';beat=-1;lights();report('Your turn');
              replay.textContent='Replay';replay.disabled=assist.disabled=false;
              speak('Tap the crystals in the same order.');return false;
            }
            if(n!==beat){
              beat=n;lights(pattern[n]);report(labels[pattern[n]]);
            }else if(stepTime%interval>interval*.67&&q.bits.some(Boolean))lights();
          });
        }
        function tap(i){
          if(phase!=='echo')return;
          if(i!==pattern[played]){
            phase='miss';lights();tone(221,98,.41,.076);
            prompt('Almost! Listen again. You’ll keep the rounds you finished.');
            replay.textContent='Try again';report('Try again');return;
          }
          played++;lights(i);report('Your turn');
          const progress=played;
          later(()=>{if(phase==='echo'&&progress===played)lights()},245);
          if(played!==pattern.length)return;
          phase='pass';lights();melody([1,1.5,2],294);
          if(++round===3){q.bits=[1,1,1];engine.cue();success();return}
          phase='ready';played=0;pattern=echoPattern(round+rules.extra);
          report('Listen for '+pattern.length+' notes');prompt('You got it! This one is a little longer.');
          replay.textContent='Next pattern';
        }
        hint=()=>{
          if(phase==='echo'){
            const i=pattern[played];lights(i);speak('Next, tap the '+labels[i].toLowerCase()+' crystal.');
          }else if(phase!=='listen')speak('Press Listen or Try again to hear the pattern.');
        };
        report('Listen for '+pattern.length+' notes');lights();
        prompt(crystals[q.crystal][0]+' kyber! Remember the notes and echo them back. Three rounds open the path.');
      }
    }else if(index===1){
      const rocks=rockSites.map((site,i)=>hit('Lift rock '+(i+1),site,1.78,()=>lift(i),'Lift'));
      let count=0,phase=0,center=0,width=0,position=0,assisted=false,cooldown=0;
      const gauge=meter('force-gauge',controls);
      const band=meter('force-band',gauge),needle=meter('force-pointer',gauge);
      const liftButton=primary('Lift rock',()=>lift(q.bits.findIndex(v=>!v)),'bolt');
      const help=secondary('Slow down',()=>{assisted=!assisted;help.textContent=assisted?'Normal speed':'Slow down';update()});
      function update(){
        width=[.31,.25,.185][count]*rules.band+(hero.look.Crew===1?.045:0)+(assisted?.104:0);
        band.style.width=width*100+'%';band.style.left=(center-width/2)*100+'%';
        status.textContent=count+' / 3 lifted   ·   Tap Lift inside the green zone';
      }
      function reset(){
        center=[.68,.29,.61][count]+Math.random()*.105-.052;update();
      }
      function lift(i){
        if(i<0||q.bits[i]||cooldown>0||q.lifting)return;
        q.rockPulse=performance.now();q.rockIndex=i;engine.cue();
        if(Math.abs(position-center)>width/2){
          tone(175,75,.4,.067);cooldown=560;gauge.classList.add('miss');
          speak('The rock slipped! Wait for the marker to cross the green band.');
          return;
        }
        q.lifting={i,ms:0,quiet:reduced.matches};q.charging=false;q.rockPulse=0;
        rocks.forEach(rock=>rock.hidden=true);
        liftButton.disabled=help.disabled=true;
        liftButton.classList.remove('on-beat');
        gauge.classList.add('lifting');
        status.textContent='Feel the weight of the stone…';
        liftButton.textContent='Lifting…';
        speak(['Easy now. Let it rise.','Steady… you can hold it there.','One last lift. I can see '+friend+'!'][count]);
        if(reduced.matches)tone(74,128,.68,.083,'triangle');
        else sounds.liftStone();
      }
      hint=()=>{
        if(q.lifting)return;
        if(!assisted)help.click();speak('I slowed it down. Tap Lift when the white line is in the green band.');
      };
      reset();speak(friend+', the '+scoutRoles[q.scout].toLowerCase()+', is trapped! Tap Lift when the line reaches green.');
      gameLoop(dt=>{
        if(q.lifting){
          const lift=q.lifting;
          lift.ms+=dt;
          lift.pose=forceLift(lift.ms,lift.i,lift.quiet);
          if(lift.ms>=1900&&lift.ms-dt<1900){
            status.textContent='Hold it steady…';tone(310,464,1.23,.04);
          }
          if(lift.ms>=2680&&lift.ms-dt<2680)status.textContent='Guide it to the side…';
          engine.cue();
          if(!lift.pose.done)return;
          sounds.dropStone();q.bits[lift.i]=performance.now();q.lifting=null;count++;
          if(count===3){success();return false}
          rocks.forEach((rock,i)=>rock.hidden=!!q.bits[i]);
          gauge.classList.remove('lifting');liftButton.innerHTML='Lift rock'+icon('bolt');
          liftButton.disabled=help.disabled=false;
          phase=0;position=0;reset();react('wave',false);
          speak(count===1?friend+' can move! The next rock is heavier.':'Last one! The green band is smaller now.');
          return;
        }
        cooldown=Math.max(0,cooldown-dt);
        if(!cooldown)gauge.classList.remove('miss');
        phase+=dt*rules.sway/(1570-count*245)*(assisted||reduced.matches?.59:1);
        position=1-Math.abs(phase%2-1);
        q.charging=cooldown===0&&Math.abs(position-center)<=width/2;
        needle.style.left=position*100+'%';liftButton.classList.toggle('on-beat',q.charging);
      });
    }else{
      const start=scrambleRings(q.stops),sizes=['Inner','Middle','Outer'],actions=[];
      q.rings=start.slice();engine.cue();
      let turns=0;
      function report(){
        status.textContent='Lights at the top   '+q.rings.filter(n=>n%q.stops===0).length+' / 3   ·   '+turns+' turns';
        actions.forEach((el,i)=>el.setAttribute('aria-label','Turn '+sizes[i].toLowerCase()+' ring, currently at '+(q.rings[i]%q.stops===0?'top':'position '+(1+q.rings[i]%q.stops)+' of '+q.stops)));
      }
      for(let i=0;i<3;i++){
        const el=hit(sizes[i],[0,0],2.26+i*1.15,()=>{
          q.rings=turnRings(q.rings,i);turns++;
          for(const j of ringLinks[i])q.bits[j]=performance.now();
          actions.forEach(b=>b.classList.remove('pointed'));
          engine.cue();report();
          tone(165*(i+1),245*(i+1),.29,.072);
          if(q.rings.every(n=>n%q.stops===0))success();
        });
        el.classList.add('dial');el.style.zIndex=3-i;actions.push(el);
      }
      secondary('Hint',project);secondary('Reset rings',()=>{q.rings=start.slice();turns=0;q.bits.fill(0);engine.cue();report();actions.forEach(b=>b.classList.remove('pointed'))});
      report();
      speak('Move all three lights to the top. The inner and middle rings each turn the next ring too.');
      hint=()=>{
        const next=ringSolution(q.rings,q.stops)[0];
        actions.forEach((el,j)=>el.classList.toggle('pointed',j===next));
        speak('Turn the '+sizes[next].toLowerCase()+' ring. Solve from the inside out.');
      };
    }
  }
  function reveal(){
    const bot=getBot(),name=crystals[q.crystal][0];
    sceneStart('reveal','Kyber trials   /   The calling','Listen to the crystal');
    speak('Listen! The crystal you chose is singing back to you…');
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
    speak(level===4?'I remember your '+name.toLowerCase()+' crystal and our friend '+(scoutNames[memory.scout]||'Tavi')+'. Want to hear the cave again?':
      'You finished '+level+' of 3 trials. I saved our spot.');
    primary(level===4?'Use '+name+' kyber':'Continue trials',()=>{
      if(level!==4)return resume();
      session=bot.id;fitCrystal(memory.gem);go('forge');
    });
    secondary('Play again',()=>{q.colors=beaconColors(bot.world);startTrial(0)});
  }
  function renderBlade(){
    if(scene!=='training'||!targets.clientWidth)return;
    const size=targets.clientWidth;
    viewCanvas.style.setProperty('--side',size+'px');
    if(!viewCanvas.clientWidth)return;
    model.render({...view,angle:-.535,blade:1,focus:1,zoom:1,yaw:0,roll:0,lift:0,separation:0,swap:null,
      width:viewCanvas.clientWidth,height:viewCanvas.clientHeight});
  }
  // The saber canvas also has a resize observer. Size it on the next frame.
  new ResizeObserver(()=>{if(scene==='training')requestAnimationFrame(renderBlade)}).observe(targets);
  function training(){
    const bot=getBot(),tier=Math.max(0,Math.min(maxTrainingTier,Number(bot.memory?.rank)||0));
    q.hit=0;q.strike=0;q.remote=[-1.46,1.1];q.charge=0;q.decoy=false;
    sceneStart('training','Jedi training   /   01 of 03','Deflect the lights');
    field.insertBefore(viewCanvas,targets);viewCanvas.tabIndex=-1;viewCanvas.setAttribute('aria-hidden','true');
    viewCanvas.style.setProperty('--angle','-57deg');renderBlade();
    save({saber:{...build}});
    const status=$('mission-detail'),controls=$('commands');
    const shields=hero.look.Crew===2?4:3;
    let wave=0,hits=0,lives=shields,score=0,chain=0,best=0,assisted=false,paused=false,mode='ready';
    let deck=[],cursor=0,timeout=0,clock=0,anchor=0,shot,elapsed=0,pointsAtStart=0;
    const rules=()=>{
      const r=practiceRules(tier,wave,assisted);
      r.window*= (1-.008*(journeyAccount.level-1))*(hero.look.Crew===4?1.16:1);
      return r;
    };
    const record=Number(bot.memory?.highScore)||0;
    function hud(){
      status.textContent='Rank '+(tier+1)+'  ·  Wave '+(wave+1)+'/3  ·  '+hits+'/'+rules().blocks+' blocks  ·  '+score+' pts';
      const row=meter('shields');
      row.setAttribute('aria-label',lives+' shields left');
      for(let j=0;j<shields;j++){
        const pip=document.createElement('i');if(j<lives)pip.className='live';row.append(pip);
      }
      const label=document.createElement('span');label.textContent=chain?'Streak ×'+chain:'Shields';row.append(label);
    }
    function pause(value){
      paused=value;
      if(shot)shot.disabled=value;
      const ctrl=$('pause-duel');
      if(ctrl)ctrl.textContent=value?'Resume':'Pause';
      if(value)speak('Paused. Take a breath. Tap Resume when you’re ready.');
      else speak('Wait for Block. Gold is perfect. Let blue pass.');
    }
    function aim(){
      const [x,y]=trainingSites[anchor],r=rules();
      const a=clock*.001*r.speed;
      q.remote=[
        clamp(x+(reduced.matches?0:r.drift*Math.sin(a)),-2.12,2.12),
        clamp(y+(reduced.matches?0:r.drift*.53*Math.cos(1.31*a)),.2,2.09)
      ];
      shot.style.left=(3+q.remote[0])/6*100+'%';shot.style.top=(3-q.remote[1])/6*100+'%';
      shot.style.setProperty('--charge',q.charge*360+'deg');
      const label=q.decoy?'Let pass':q.charge<r.open?'Wait':q.charge<r.perfect?'Block!':'Perfect!';
      shot.querySelector('span').textContent=label;
      shot.classList.toggle('charging',!q.decoy&&q.charge<r.open);
      shot.classList.toggle('perfect',!q.decoy&&q.charge>=r.perfect);
    }
    function launch(){
      let next=Math.floor(Math.random()*trainingSites.length);
      if(next===anchor)next=(anchor+2)%trainingSites.length;
      anchor=next;elapsed=0;q.strike=q.charge=0;
      q.decoy=deck[cursor];mode='live';
      shot=hit(q.decoy?'Hold your fire':'Deflect red light',trainingSites[anchor],1.56,()=>{
        if(mode!=='live'||paused)return;
        resolve(!q.decoy&&q.charge>=rules().open);
      },q.decoy?'Hold':'Block');
      shot.classList.add('incoming');shot.classList.toggle('feint',q.decoy);
      shot.onpointerdown=e=>{
        if(e.isPrimary&&e.button===0){e.preventDefault();shot.click()}
      };
      aim();engine.cue();
      tone(q.decoy?820:250,q.decoy?524:415,.18,.054);
    }
    function resolve(right){
      mode='cool';timeout=rules().rest+(right?0:250);
      const perfect=!q.decoy&&q.charge>=rules().perfect&&right;
      const [x,y]=q.remote;shot.remove();shot=null;
      if(!q.decoy||!right)viewCanvas.style.setProperty('--angle',(-Math.atan2(2.1+y,x))+'rad');
      if(right){
        chain++;best=Math.max(best,chain);
        const points=q.decoy?80:100+(perfect?140:0)+Math.min(chain,8)*10;
        score+=Math.round(points*(assisted?.65:1));
        if(!q.decoy){
          hits++;q.strike=performance.now();
          tone(94,604,.34,.119,'triangle');tone(1230,346,.38,.052);
          if(perfect)speak('Perfect reflection! +140 bonus points.');
          else if(chain>=3)speak(chain+' in a row! Keep going.');
        }else{
          speak('Good restraint. You let the blue light pass.');tone(440,880,.31,.061);
        }
        if(chain%3===0)react('wave',false);
      }else{
        chain=0;lives--;
        if(!q.decoy)deck.push(false);
        tone(169,49,.54,.094,'triangle');
        field.classList.add('shield-hit');
        speak(q.decoy?'Blue is friendly. Don’t tap it.':q.charge<rules().open?'Too early. Wait for Block!':'Too late. Tap while Block or Perfect is showing.');
        navigator.vibrate?.(35);
      }
      cursor++;
      hud();engine.cue();
    }
    function tick(dt){
      if(paused)return;
      clock+=dt;
      if(mode==='live'){
        elapsed+=dt;
        q.charge=Math.min(1,elapsed/rules().window);
        aim();if(reduced.matches)engine.cue();
        if(q.charge>=1)resolve(q.decoy);
      }else if(mode==='cool'){
        timeout-=dt;
        if(timeout>0)return;
        field.classList.remove('shield-hit');q.strike=0;
        if(!lives||cursor===deck.length){
          intermission();return false;
        }
        viewCanvas.style.setProperty('--angle',anchor%2?'-128deg':'-51deg');
        launch();
      }
    }
    function slowControl(){
      const slow=secondary(assisted?'Full speed':'Slow mode',()=>{
        const progress=elapsed/rules().window;
        assisted=!assisted;elapsed=progress*rules().window;
        slow.textContent=assisted?'Full speed':'Slow mode';
        speak(assisted?'Longer blocks and slower travel. You’ll get fewer points.':'Wait for Block. Let blue pass.');
      });
    }
    function start(){
      controls.replaceChildren();targets.replaceChildren();paused=false;
      $('earnings').textContent='';$('objective').textContent='Deflect the lights';
      hits=0;lives=shields;cursor=0;score=pointsAtStart;chain=0;
      const r=rules();
      deck=Array(r.blocks).fill(false);
      for(let i=0;i<r.decoys;i++)deck.splice(1+Math.floor(Math.random()*(deck.length-1)),0,true);
      hud();speak('Wait for Block. Gold earns a bonus. Let blue pass.');
      secondary('Pause',()=>pause(!paused)).id='pause-duel';slowControl();
      launch();gameLoop(tick);
    }
    function intermission(){
      mode='ready';controls.replaceChildren();q.remote=null;engine.cue();
      if(!lives){
        $('objective').textContent='Shields down';
        promptRetry();primary('Retry wave',start);slowControl();return;
      }
      earn(20+5*wave,10+5*wave+(hero.look.Crew===3?5:0));
      melody([1,1.25,1.5,2],261);react('spin',false);
      if(wave<2){
        const cleared=wave+1;wave++;pointsAtStart=score;
        $('objective').textContent='Wave '+cleared+' clear';
        speak(wave===1?'Blue is friendly. Wait for Block on red.':'More blue decoys ahead. Watch for faster turns and shorter blocks!');
        primary('Start wave '+(wave+1),start);slowControl();
      }else{
        $('objective').textContent='Saber lesson clear';
        save({lesson:'balance',rank:Math.min(maxTrainingTier,tier+1),highScore:Math.max(score,record)});
        status.textContent=score+' points   ·   Best streak '+best+'   ·   Record '+Math.max(record,score);
        speak('Great blocks, '+bot.pilot+'! Now use the Force to hold a boulder steady.');
        primary('Boulder balance',()=>go('balance'));secondary(tier===maxTrainingTier?'Replay rank 20':'Rank '+(tier+2),training);
      }
    }
    function promptRetry(){
      speak('Your cleared waves are safe. Try again with fresh shields, or use Slow mode.');
    }
    hint=()=>{
      if(mode==='live'&&!paused)pause(true);
      speak('Wait through amber. Tap Block or Perfect. Let blue pass. Slow mode gives you more time.');
    };
    hud();speak('Wait for Block, then tap. Gold gives bonus points. Let blue pass. Best score '+record+'.');
    primary('Start wave 1',start);slowControl();
  }
  function oath(){
    const bot=getBot();
    sceneStart('oath','The knighting   /   Your promise','One last promise','“I will be brave, help others, and listen before I act.”');
    speak('Say the promise out loud or in your heart. Then tap the glowing seal.'+
      (familyMessage.waiting()?' A message from Dad is waiting!':' I’ll stand with you.'));
    function swear(){
      const note=familyMessage.consume()||bot.memory?.note||'';
      save({knighted:true,note,lesson:null});
      tone(131,523,1.25,.085,'triangle');react('wave',false);
      go('holocron');
    }
    hit('Seal your promise',[0,0],3.92,swear).classList.add('vow');
    primary('I promise',swear,'crest');
    secondary('Dad’s code',()=>familyMessage.open('receive'));
    hint=()=>speak('You can finish on your own. Tap I promise when you’re ready.');
  }
  function holocron(){
    const bot=getBot(),memory=bot.memory||{},home=worlds[bot.world][0];
    const name=crystals[q.crystal][0];
    sceneStart('holocron','My holocron   /   '+home,memory.knighted?'Rise, Jedi '+bot.pilot:bot.pilot+'’s journey',
      [bot.name,name+' kyber',Math.min(3,memory.level||0)+'\u00a0of\u00a03\u00a0trials',memory.trained?'Training complete':''].filter(Boolean).join('   ·   '));
    speak(memory.note?'“'+memory.note+'”':memory.knighted?'I’ll always be your co-pilot, '+bot.pilot+'. May the Force be with you.':
      'I’ll keep our adventure here. Come back after your trials to see what changes.');
    if(memory.knighted){
      if(memory.note)$('speaker').textContent='A message from Dad';
      react('spin',false);melody([1,1.5,2,2.5,3,4],146.83,245);
      primary('Starship Hangar',()=>go('hangar'),'ship');
      secondary('Save keepsake',()=>keepsake(bot,home,name));
      if(navigator.share&&navigator.canShare)secondary('Share keepsake',()=>keepsake(bot,home,name,true));
    }else primary('Continue',()=>{
      if(pendingLesson(memory))return go(pendingLesson(memory));
      if(memory.trained)return go('oath');
      if(memory.level!==4)return go('trials');
      fitCrystal(memory.gem);go('forge');
    });
    if(!memory.knighted)secondary('Kyber trials',()=>go('trials'));
    hint=()=>{
      if(memory.note){speak('“'+memory.note+'”');$('speaker').textContent='A message from Dad'}
      else speak(memory.rescued?'I remember the day we saved '+(scoutNames[memory.scout]||'Tavi')+' together on '+home+'.':'Our story started on '+home+'.');
    };
  }
  function keepsake(bot,home,name,share=false){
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
    if(share){
      paper.toBlob(async blob=>{
        try{
          const files=[new File([blob],'Jedi-Ceremony.png',{type:'image/png'})];
          if(!blob||!navigator.canShare({files}))throw Error();
          await navigator.share({title:'My knighting',files});
        }catch(e){if(e.name!=='AbortError')notify('Save the keepsake and share it from your photos.')}
      });return;
    }
    const link=document.createElement('a');link.href=paper.toDataURL('image/png');link.download='Jedi-Ceremony.png';
    document.body.append(link);link.click();link.remove();
  }
  function open(hash){
    const bot=getBot(),memory=bot.memory||{};
    q={ship,world:bot.world,crystal:memory.saber?.crystal??memory.gem??worlds[bot.world][1],yaw:0,tilt:0,flight:0,bits:[0,0,0],rings:[3,1,2],hit:0};
    if(namedBot!==bot){
      pilotField.value=bot.pilot==='Captain'?'':bot.pilot;
      namedBot=bot;
    }
    q.intro=hash==='ceremony';
    if(q.intro)hash='jedi';
    const lesson=pendingLesson(memory);
    if(hash==='homeworld'){
      q.custom=hangarData.assigned?hangarData.craft:null;
      identifyShip();choose(bot.world,true);
    }else if(hash==='trials')trials();
    else if(hash==='handstand'){
      q.handstand=true;q.lean=0;
      sceneStart('handstand','Jedi training   /   03 of 03','Hold the handstand');
      const complete=lesson==='handstand'||lesson==='oath'?()=>save({trained:true,lesson:'oath'}):null;
      runHandstand({q,engine,primary,secondary,go,gameLoop,speak,earn,complete});
    }
    else if(hash==='balance'){
      q.band=Math.max(.39,.78-.021*(journeyAccount.level-1));q.height=-1.77;
      sceneStart('balance','Jedi training   /   02 of 03','Boulder balance');
      const complete=lesson==='balance'||lesson==='handstand'?()=>save({lesson:'handstand'}):null;
      runBalance({q,engine,primary,secondary,go,gameLoop,speak,earn,complete});
    }else if(['jedi','scouts','depot'].includes(hash)){
      q.scout=hero.scout;q.crew=hero.look.Crew||1;
      sceneStart(hash,hash==='depot'?'Droid Depot   /   Companions':hash==='jedi'?'Jedi wardrobe':'Compassion   /   Cast','');
      openWardrobe({q,engine,go,getBot,scouts:hash==='scouts',depot:hash==='depot',displayLevel});
    }
    else if(hash==='compassion')startTrial(1,true);
    else if(hash==='training'){q.crystal=build.crystal;training()}
    else if(hash==='oath')oath();
    else holocron();
  }
  return {open,stop};
}
