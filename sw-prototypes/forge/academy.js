// Portraits are generated from the rotatable models in the Depot.
function crewImage(i){
  const img=new Image();img.alt=wardrobe.Crew[i][0];img.src=asset('art/crew-'+i+'.webp');return img;
}
function openWardrobe({q,engine,go,getBot,scouts,depot,displayLevel}){
  const tabs=$('closet-tabs'),list=$('looks'),desc=$('outfit-desc'),actions=$('wear-actions');
  let tab=depot?'Crew':'Robes',candidate=depot?(hero.look.Crew||1):null,recalled=-1;
  function button(parent,label,fn,style='outline'){
    const el=document.createElement('button');
    el.type='button';el.textContent=label;el.className=style;el.onclick=fn;parent.append(el);return el;
  }
  function refresh(){
    engine.show(depot?'depot':scouts?'scouts':'jedi',q);
  }
  function stats(){
    displayLevel();
    if(q.intro){
      $('chapter').textContent='01   /   The ceremony';
      $('objective').textContent='Create your Jedi';
      $('mission-detail').textContent='';
      return;
    }
    $('chapter').textContent='Level '+journeyAccount.level+'   /   '+hero.credits+' Imperial Credits';
    $('objective').textContent=(getBot().pilot==='Captain'?'My Jedi':getBot().pilot);
    $('mission-detail').textContent=journeyAccount.level===20?'Jedi Master · '+hero.xp+' XP':
      hero.xp+' XP  ·  '+(100-hero.xp%100)+' to level '+(journeyAccount.level+1);
  }
  function saveLook(){
    const look={...hero.look};
    hero.closet=[look,...hero.closet.filter(row=>Object.keys(wardrobe).some(k=>k!=='Crew'&&row[k]!==look[k]))].slice(0,6);
    journeyAccount.save();desc.textContent='Saved to My looks · '+hero.closet.length+' of 6';tone(391,780,.253,.045);
  }
  function stage(){
    tabs.replaceChildren();list.replaceChildren();actions.replaceChildren();desc.textContent='';
    if(scouts){
      $('objective').textContent=scoutNames[q.scout];
      $('mission-detail').textContent=scoutRoles[q.scout]+'   ·   Drag to rotate';
      scoutNames.forEach((name,i)=>{
        const card=button(list,name,()=>{
          q.scout=i;q.yaw=q.tilt=0;stage();refresh();tone(511,707+i*126,.24,.054);
        },'look-tile');
        card.setAttribute('aria-pressed',q.scout===i);
        const img=new Image();img.src=asset('art/scout-'+(7*i+3)+'.webp');img.alt='';card.prepend(img);
      });
      desc.textContent='Choose who you’ll rescue in Compassion.';
      button(actions,'Chapters',()=>$('chapters').click());
      button(actions,'Rescue '+scoutNames[q.scout],()=>{
        hero.scout=q.scout;journeyAccount.save();go('compassion');
      },'primary');
      return;
    }
    if(depot){
      displayLevel();
      q.crew=candidate;
      $('objective').textContent=wardrobe.Crew[q.crew][0];
      const [name,level,cost,,perk]=wardrobe.Crew[q.crew];
      const owned=journeyAccount.owns('Crew',q.crew),equipped=hero.look.Crew===q.crew;
      const locked=level>journeyAccount.level,missing=cost-hero.credits;
      $('mission-detail').textContent=(owned?(equipped?'On your team':'Unlocked'):'Level '+level+'   ·   '+cost+' CR')+'   ·   Drag to rotate';
      desc.textContent=perk;
      wardrobe.Crew.forEach(([label,lv,price],i)=>{
        if(!i)return;
        const card=button(list,label,()=>{
          candidate=i;q.yaw=q.tilt=0;stage();refresh();
        },'look-tile');
        const pic=crewImage(i);pic.alt='';card.prepend(pic);
        card.setAttribute('aria-pressed',candidate===i);
        const note=document.createElement('small');
        note.textContent=hero.look.Crew===i?'On team':journeyAccount.owns('Crew',i)?'Owned':lv>journeyAccount.level?'Level '+lv:price+' CR';
        if(!journeyAccount.owns('Crew',i))note.className='price';
        card.append(note);
      });
      button(actions,'Droid Bay',()=>go('droid'));
      const choose=button(actions,equipped?'Travel solo':owned?'Join team':locked?'Level '+level+' required':missing>0?'Need '+missing+' CR':'Unlock · '+cost+' CR',()=>{
        if(journeyAccount.equip('Crew',equipped?0:q.crew,true)){
          stage();tone(392,1175,.434,.069);
          desc.textContent=equipped?'Your droid will still travel with you.':name+' joined your team!';
        }
      },'primary');
      choose.disabled=!owned&&(locked||missing>0);
      centerCard();
      return;
    }
    stats();
    const categories=Object.keys(wardrobe).filter(k=>k!=='Crew');
    for(const key of categories){
      const b=button(tabs,({Face:'Skin',Color:'Hair dye'})[key]||key,()=>{tab=key;candidate=null;stage();refresh()},'closet-tab');
      b.setAttribute('aria-pressed',key===tab);
    }
    let confirm=false;
    q.look={...hero.look};
    if(tab==='Saved'){
      for(const [i,row] of hero.closet.entries()){
        const card=button(list,'Look '+(i+1),()=>{
          hero.look={...row,Crew:hero.look.Crew};journeyAccount.save();recalled=i;stage();refresh();
        },'look-tile');
        card.setAttribute('aria-pressed',i===recalled);
        const stack=document.createElement('i');
        stack.style.background='linear-gradient(130deg,'+wardrobe.Robes[row.Robes][3]+' 53%,'+wardrobe.Pants[row.Pants][3]+' 53%)';card.prepend(stack);
      }
      desc.textContent=hero.closet.length?'Choose a saved look to wear it.':'Save a look to add it here.';
    }else{
      const options=wardrobe[tab];
      const selected=candidate??hero.look[tab];
      const [name,level,cost,,perk]=options[selected];
      options.forEach(([label,lv,price,color],i)=>{
        const owned=journeyAccount.owns(tab,i);
        const card=button(list,label,()=>{
          candidate=i;
          if(owned){journeyAccount.equip(tab,i);candidate=null;tone(383,541,.15,.05)}
          stage();refresh();
        },'look-tile');
        card.setAttribute('aria-pressed',selected===i);
        if(tab==='Hair'){
          const hairstyle=document.createElement('img');hairstyle.alt='';hairstyle.src=asset('art/hair-'+i+'.webp');card.prepend(hairstyle);
        }else{
          const fabric=document.createElement('i');fabric.style.backgroundColor=color;card.prepend(fabric);
        }
        const note=document.createElement('small');
        note.textContent=owned?(hero.look[tab]===i?'Equipped':'Owned'):lv>journeyAccount.level?'Level '+lv:price+' CR';
        if(!owned)note.className='price';
        card.append(note);
      });
      desc.textContent=perk||name+'  ·  Drag to turn your Jedi.';
      if(candidate!==null&&!journeyAccount.owns(tab,candidate)){
        q.look[tab]=candidate;
        confirm=true;
        const locked=journeyAccount.level<level,missing=cost-hero.credits;
        desc.textContent='Preview · '+(perk||name)+' · '+cost+' CR';
        button(actions,'Back',()=>{candidate=null;stage();refresh()});
        const buy=button(actions,locked?'Level '+level+' required':missing>0?'Need '+missing+' CR':'Buy for '+cost+' CR',()=>{
          if(journeyAccount.equip(tab,candidate,true)){
            candidate=null;stage();refresh();tone(392,1175,.434,.069);desc.textContent=name+' unlocked · '+hero.credits+' CR left';
          }
        },'primary');
        buy.disabled=locked||missing>0;
      }
    }
    if(!confirm){
      button(actions,'Save look',saveLook);
      const next=pendingLesson(getBot().memory);
      if(next)button(actions,'Resume',()=>go(next));
      else if(!q.intro)button(actions,'Train',()=>go('training'));
      button(actions,q.intro&&!next?'Choose homeworld':'Homeworld',()=>go('homeworld'),'primary');
    }
    centerCard();
  }
  function centerCard(){
    const current=list.querySelector('[aria-pressed="true"]');
    list.scrollLeft=current?current.offsetLeft-(list.clientWidth-current.clientWidth)/2:0;
  }
  $('album').onclick=()=>{tab='Saved';candidate=null;stage();refresh()};
  $('mix').onclick=()=>{
    for(const [key,items] of Object.entries(wardrobe)){
      if(key==='Crew')continue;
      const available=items.map((_,i)=>i).filter(i=>journeyAccount.owns(key,i));
      hero.look[key]=available[Math.floor(Math.random()*available.length)];
    }
    tab='Robes';candidate=null;journeyAccount.save();stage();refresh();
  };
  stage();refresh();
}
function runBalance({q,engine,primary,secondary,go,gameLoop,speak,earn,complete}){
  const rule=trialRules(journeyAccount.level),status=$('mission-detail');
  const radius=q.band=Math.max(.39,.78-.021*(journeyAccount.level-1));
  q.height=-1.77;
  const meter=document.createElement('meter');
  meter.min=-1.77;meter.max=1.77;meter.low=-radius;meter.high=radius;meter.optimum=0;
  meter.id='altitude';meter.setAttribute('aria-label','Boulder height');
  let held=false,started=false,time=0,v=0,elapsed=0;
  function show(){
    meter.value=q.height;
    status.textContent=time.toFixed(1)+' / '+rule.hold.toFixed(1)+' seconds in the ring';
    status.append(meter);
  }
  show();speak('Hold Lift to raise the stone. Release to lower it. Keep its crystal in the ring.');
  const lift=primary('Hold to lift',()=>{},'bolt');lift.style.touchAction='none';
  function hold(on){
    held=on;lift.classList.toggle('on-beat',on);
    if(on&&!started){started=true;gameLoop(tick);sounds.sample('arc',.19,.75)}
  }
  lift.onpointerdown=e=>{if(e.isPrimary){lift.setPointerCapture(e.pointerId);hold(true)}};
  lift.onlostpointercapture=lift.onpointercancel=lift.onpointerup=()=>hold(false);
  lift.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();hold(true)}};
  lift.onkeyup=lift.onblur=()=>hold(false);
  if(!complete)secondary('Handstand',()=>go('handstand'));
  function tick(ms){
    const dt=ms*.001;elapsed+=dt;
    v+=((held?11:-8)+Math.sin(elapsed*3.7)*rule.extra*.91-v*3.42)*dt;
    q.height=clamp(q.height+v*dt,-1.77,1.77);
    if(Math.abs(q.height)>=1.77)v=0;
    if(Math.abs(q.height)<=radius)time+=dt;
    else time=Math.max(0,time-dt*.36);
    show();engine.cue();
    if(time>=rule.hold){
      $('commands').replaceChildren();
      $('objective').textContent='Steady hands';
      status.textContent='Boulder balanced';q.height=0;
      earn(25,15+(hero.look.Crew===5?10:0));tone(294,880,.74,.11);
      if(complete){
        complete();
        speak('You held the boulder steady! Now balance Yoda on your boot.');
        primary('Handstand',()=>go('handstand'));secondary('Try again',()=>go('balance'));
      }else{
        speak('You kept the boulder steady. The trick was knowing when to let go.');
        primary('Try again',()=>go('balance'));secondary('My Jedi',()=>go('jedi'));
      }
      return false;
    }
  }
}

// Rotate about the planted hands. The mentor is part of the same rig.
function runHandstand({q,engine,primary,secondary,go,gameLoop,speak,earn,complete}){
  const status=$('mission-detail'),limit=.127,need=4+(journeyAccount.level-1)*.18;
  let elapsed=0,progress=0,speed=0;
  function refresh(){
    status.textContent=progress.toFixed(1)+' / '+need.toFixed(1)+' steady seconds';
    engine.cue();
  }
  refresh();
  speak('Balance Yoda on your boot. If the dot drifts right, tap left to bring it back to green.');
  primary('Start lesson',()=>{
    $('commands').replaceChildren();
    const bar=document.createElement('div');bar.id='spirit-level';
    const dot=document.createElement('i');dot.style.left='50%';bar.append(dot);$('commands').append(bar);
    for(const sign of [-1,1]){
      secondary(sign===-1?'Lean left':'Lean right',()=>{
        q.lean=clamp(q.lean+.073*sign,-.384,.384);
        speed=sign*.095;refresh();
      });
    }
    gameLoop(dt=>{
      const step=dt/1000;
      elapsed+=step;
      const wind=elapsed*(1.68+journeyAccount.level*.064);
      speed+=step*((.62+journeyAccount.level*.028)*Math.sin(wind+.69)+.286*Math.cos(wind*1.74)-speed*3.1+q.lean*1.39);
      q.lean=clamp(q.lean+speed*step,-.384,.384);
      const good=Math.abs(q.lean)<limit;
      progress=Math.max(0,progress+step*(good?1:-.22));
      dot.style.left=(50+q.lean*120)+'%';
      dot.classList.toggle('centered',good);
      refresh();
      if(progress<need)return;
      q.lean=0;refresh();bar.remove();
      $('objective').textContent='Perfect balance';
      $('commands').replaceChildren();
      tone(381,804,.612,.07);earn(30,20);
      if(complete){
        complete();
        status.textContent='All three lessons complete';
        speak('You found your balance. You’re ready to make your Jedi promise!');
        primary('Knighting',()=>go('oath'));secondary('Train again',()=>go('handstand'));
      }else{
        status.textContent='Lesson complete';
        speak('You felt the shift and found your center. That takes focus.');
        primary('Train again',()=>go('handstand'));secondary('Boulder balance',()=>go('balance'));
      }
      return false;
    });
  });
  if(!complete)secondary('Boulder balance',()=>go('balance'));
}
