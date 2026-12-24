const flightLessons=[
  ['Asteroid run','Steer through blue rings and avoid the rocks.'],
  ['Canyon race','Follow the gates as the canyon twists.'],
  ['Laser dodge','Dodge the red bolts. Collect blue energy.'],
  ['Escort','Shoot the mines before they reach the transport.'],
  ['Space battle','Line up your sights and fire at the drones.'],
  ['Landing','Follow the moving pad and hold the center.']
];
function flightRules(index,wins,assisted=false,shield=false){
  const rank=Math.min(12,wins+1);
  return {rank,shields:shield?4:3,count:6+Math.floor(rank/3),
    interval:(index===1?1.96:2.18)*(1-.044*(rank-1))*(assisted?1.48:1),
    aim:(assisted?.191:.14)-.003*(rank-1),hold:3.2+rank*.29};
}
function flightPayout(rank,id){
  const bonus=rareParts[id]?.bonus;
  return {xp:20+rank*5+(bonus==='speed'?10:0),credits:10+rank*5+(bonus==='salvage'?5:0),extra:bonus==='shield'?1:0};
}
function createFlight(getBot,leave,showRare){
  const tour=$('tour-ship'),rooms=new Image();
  rooms.src=asset('art/boarding.webp');
  let reward=0;
  const canvas=$('spaceflight'),ctx=canvas.getContext('2d'),panel=$('flight-panel'),stats=$('flight-stats'),cue=$('flight-cue');
  const pause=$('flight-pause'),fire=$('fire-ship'),keys=new Set(),pi=Math.PI,stars=[];
  const ship=()=>hangarData.craft;
  let mode,lesson=0,rule,stage,record,assisted=false,frame=0,last,time,age,elapsed,reticle,target,pilot;
  let width,height,span,shield,laps,hit,delay,feedback,flash,bolt=0,held=false,progress;
  const sky=new Image(),planet=new Image(),freighter=new Image(),buddy=new Image();
  sky.src=asset('art/deep-space.webp');freighter.src=asset('art/yard-hull9.webp');
  for(let i=0;i<210;i++)stars.push([Math.random()*2*pi,Math.random(),Math.random()]);
  function stop(){
    mode='off';tour.hidden=deck.hidden=true;cancelAnimationFrame(frame);frame=0;held=false;keys.clear();
  }
  function open(inside,portrait){
    stop();pilot=getBot();planet.src=asset('art/world-'+pilot.world+'.webp');buddy.src=portrait||asset('art/bot-body-'+pilot.body+'.webp');
    reticle={x:0,y:0};target={x:0,y:0};time=0;last=0;flash=bolt=feedback=0;
    gem.src=asset('art/kyber-0.webp');
    crystalSprite(pilot.memory?.gem??0).then(src=>gem.src=src).catch(()=>{});
    shipName=matchingShip(ship())?.name||hullCatalog[ship().hull][0];
    if(inside)interior();else choose();
    frame=requestAnimationFrame(render);
  }
  function title(kicker,title,detail){
    panel.hidden=false;panel.replaceChildren();
    for(const [tag,label] of [['small',kicker],['h2',title],['p',detail]]){
      const el=document.createElement(tag);el.textContent=label;panel.append(el);
    }
    fire.hidden=pause.hidden=true;stats.textContent=cue.textContent='';
    keys.clear();held=false;
  }
  function button(label,run,main=false,parent=panel){
    const b=document.createElement('button');b.textContent=label;b.className=main?'primary':'outline';
    b.onclick=run;parent.append(b);return b;
  }
  function interior(){
    mode='cabin';deck.hidden=false;tour.hidden=ship().hull>3;project(tour.hidden?1:3);
    deck.children[1].textContent=ship().crew?'Crew':'Kyber';
    panel.hidden=true;pause.hidden=true;cue.textContent='';
    fire.textContent='Flight school';fire.hidden=false;
  }
  function choose(){
    mode='select';tour.hidden=deck.hidden=true;jump=0;
    title('Flight school',hullCatalog[ship().hull][0],(pilot.pilot||'Captain')+', pick a mission.'+(ship().crew?' '+pilot.name+' is on board.':''));
    const grid=document.createElement('div');grid.className='courses';panel.append(grid);
    flightLessons.forEach(([name],i)=>{
      const b=button(name,()=>brief(i),false,grid);b.dataset.course=i;
      const tag=document.createElement('span');tag.textContent=hangarData.records[i]?'Rank '+Math.min(12,hangarData.records[i]+1):'First flight';b.append(tag);
    });
    button('View cockpit',interior);
  }
  function brief(i){
    lesson=i;mode='brief';const firing=i===3||i===4;
    rule=flightRules(i,hangarData.records[i],assisted,ship().guns===5);
    rule.shields+=flightPayout(rule.rank,ship().special).extra;
    const prize=rareParts.find(item=>item?.mission===i);
    const fitted=rareParts[ship().special];
    const goal=i===5?'Stay locked for '+rule.hold.toFixed(1)+' seconds.':'Clear '+rule.count+' targets with '+rule.shields+' shields.';
    title('Rank '+rule.rank,flightLessons[i][0],flightLessons[i][1]+' '+goal+
      (fitted?' '+fitted.name+' · '+rareBenefits[fitted.bonus]+'.':'')+
      (prize&&!hangarData.records[i]?' First win earns '+prize.name+'.':''));
    const instruction=document.createElement('div');instruction.textContent=(firing?'Tap a target or drag to aim and fire.':'Drag anywhere to steer.')+' Arrow keys'+(firing?' and Space':'')+' work too.';
    panel.append(instruction);
    button('Start flight',start,true);
    const b=button(assisted?'Slow mode on':'Slow mode off',()=>{assisted=!assisted;brief(i)});
    b.setAttribute('aria-pressed',assisted);
    button('Other missions',choose);
  }
  function start(){
    mode='play';tapTime=0;stage=0;elapsed=0;age=0;laps=progress=delay=flash=feedback=bolt=0;
    shield=rule.shields;reticle={x:0,y:0};target={x:0,y:0};held=false;panel.hidden=true;
    pause.hidden=false;pause.textContent='Pause';fire.hidden=lesson!==3&&lesson!==4;
    fire.textContent=ship().guns===5?'Pulse':'Fire';
    canvas.focus({preventScroll:true});next();hud();
  }
  function next(){
    stage++;age=0;hit=false;
    const a=stage*2.38+lesson*.63;
    record={x:.54*Math.sin(a),y:.436*Math.cos(1.53*a),drift:.11*Math.cos(a*1.9),bad:lesson===2&&stage%3!==0};
    if(lesson===1){record.x=.61*Math.sin(stage*1.6);record.y=.148*Math.cos(stage*2)}
    if(record.bad){record.x=reticle.x;record.y=reticle.y}
    if(lesson===3)record.y=-.29;
  }
  function hud(){
    stats.textContent=lesson===5?progress.toFixed(1)+' / '+rule.hold.toFixed(1)+' s':laps+' / '+rule.count+'   ·   '+shield+' shields';
    if(feedback<=0)cue.textContent=lesson===5?'Keep the dot on the pad':record.bad?'Dodge the red bolt':lesson===3?'Protect the transport':lesson===4?'Hit the drone':lesson===2?'Catch blue energy':'Fly through the ring';
  }
  function finish(win){
    if(mode!=='play')return;
    mode=win?'warp':'lost';age=0;fire.hidden=pause.hidden=true;cue.textContent='';stats.textContent='';
    if(!win){
      title('Shields depleted','Try again',laps+' of '+rule.count+' clear. '+(assisted?'Watch the center of each target.':'Try Slow mode for more time.'));
      button('Retry flight',start,true);button('Flight settings',()=>brief(lesson));button('Missions',choose);return;
    }
    const {xp,credits}=flightPayout(rule.rank,ship().special);
    reward=hangarData.records[lesson]?0:rareParts.findIndex(item=>item?.mission===lesson);
    hangarData.records[lesson]=Math.min(99,hangarData.records[lesson]+1);
    journeyAccount.award(xp,credits);persistHangar();
    sounds.sample('launch',.47,1.21);
  }
  function debrief(){
    mode='done';
    const {xp,credits}=flightPayout(rule.rank,ship().special);
    title('Rank '+rule.rank+' complete',lesson===5?'Touchdown':'Jump complete',
      flightLessons[lesson][0]+'  ·  +'+xp+' XP  ·  +'+credits+' Imperial Credits');
    if(reward>0)button('New · '+rareParts[reward].name,()=>showRare(reward));
    button('Next mission',()=>brief((lesson+1)%flightLessons.length),true);
    button('Fly again',()=>brief(lesson));button('All missions',choose);
  }
  function pauseRun(){
    if(mode==='play'){
      mode='pause';title('Flight paused',flightLessons[lesson][0],'Your progress is safe while you pause.');
      button('Resume',()=>{mode='play';pause.hidden=false;fire.hidden=![3,4].includes(lesson);panel.hidden=true;hud();canvas.focus({preventScroll:true})},true);
      button('Change mission',choose);
    }
  }
  pause.onclick=pauseRun;$('back-dock').onclick=leave;
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseRun();last=0});
  let tapTime=0;
  const steer=e=>{
    const rect=canvas.getBoundingClientRect();
    target.x=clamp((e.clientX-rect.left-width*.5)/span,-.817,.817);
    target.y=clamp((e.clientY-rect.top-height*.43)/span,-.621,.621);
  };
  canvas.onpointerdown=e=>{
    if(mode!=='play')return;
    canvas.setPointerCapture(e.pointerId);steer(e);held=true;tapTime=.27;
  };
  canvas.onpointermove=e=>{if(mode==='play'&&canvas.hasPointerCapture(e.pointerId))steer(e)};
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{held=false};
  fire.onpointerdown=e=>{fire.setPointerCapture(e.pointerId);keys.add('Space')};
  fire.onpointerup=fire.onlostpointercapture=fire.onpointercancel=()=>keys.delete('Space');
  fire.onclick=()=>{if(mode==='cabin')choose()};
  window.addEventListener('keydown',e=>{
    if(mode!=='play')return;
    if(e.key==='Escape'||e.key==='p'){pauseRun();return}
    if(e.key.startsWith('Arrow')||e.code==='Space'){e.preventDefault();keys.add(e.code)}
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  function gate(){
    const p=clamp(age/rule.interval,0,1);
    if(lesson===5){
      const phase=elapsed*(assisted?.62:1)*(1.08+rule.rank*.066);
      return {x:.496*Math.sin(phase),y:.276*Math.cos(phase*1.47),p:progress/rule.hold};
    }
    let x=record.x,y=record.y;
    if(lesson===4){x+=.121*Math.sin(age*4.2);y+=.13*Math.sin(age*3.84)}
    if(lesson===3){x*=1-p*.75;y+=p*.59}
    if(lesson<=1){x+=record.drift*(1-p)}
    return {x,y,p};
  }
  function step(dt){
    elapsed+=dt;age+=dt;
    tapTime-=dt;feedback-=dt;flash-=dt;delay-=dt;bolt-=dt;
    if(keys.has('ArrowLeft'))target.x-=1.29*dt;
    if(keys.has('ArrowRight'))target.x+=1.29*dt;
    if(keys.has('ArrowUp'))target.y-=1.29*dt;
    if(keys.has('ArrowDown'))target.y+=1.29*dt;
    for(const k of ['x','y']){
      const limit=k==='x'?.817:.621;
      target[k]=clamp(target[k],-limit,limit);
      reticle[k]+=(target[k]-reticle[k])*(1-Math.exp(-dt*13.2));
    }
    const {x,y,p}=gate(),distance=Math.hypot(x-reticle.x,y-reticle.y);
    if(lesson===5){
      progress=clamp(progress+dt*(distance<=rule.aim?1:-.19),0,rule.hold);
      hud();if(progress>=rule.hold)finish(true);return;
    }
    if(hit){if(age>.39)next();hud();return}
    const shooting=lesson===3||lesson===4;
    if(shooting&&(held||tapTime>0||keys.has('Space'))&&delay<=0){
      delay=[.236,.158,.29,.118,.377,.32][ship().guns];bolt=.112;
      sounds.sample('arc',.069,2.04);
      if(distance<rule.aim*(ship().guns===4?1.39:1))hit=true;
    }
    if(hit||p>=1){
      const pass=shooting?hit:record.bad?distance>.222:distance<rule.aim*1.23;
      if(pass){laps++;feedback=.43;cue.textContent=record.bad?'Clean dodge!':shooting?'Direct hit!':'On course!';
        sounds.sample('talk',.079,1.46)}
      else{shield--;flash=.35;feedback=.39;cue.textContent='Shield hit';sounds.sample('lock',.24,.68)}
      hit=true;age=0;hud();
      if(shield===0||laps>=rule.count)finish(shield>0);
    }
    hud();
  }
  function path(points,color,line=0){
    ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    if(line){ctx.lineWidth=line;ctx.strokeStyle=color;ctx.stroke()}
    else{ctx.closePath();ctx.fillStyle=color;ctx.fill()}
  }
  function circle(x,y,r,c,l=0){
    ctx.beginPath();ctx.arc(x,y,Math.max(0,r),0,2*pi);
    if(l){ctx.strokeStyle=c;ctx.lineWidth=l;ctx.stroke()}else{ctx.fillStyle=c;ctx.fill()}
  }
  function text(label,x,y,color,sz=14){
    ctx.fillStyle=color;ctx.textAlign='center';ctx.font='600 '+sz+'px Rajdhani, sans-serif';ctx.fillText(label,x,y);
  }
  function surface(){
    const w=width,h=height;
    const g=ctx.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#081426');g.addColorStop(1,'#19294c');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    if(sky.naturalWidth){
      const scale=Math.max(w/sky.naturalWidth,h/sky.naturalHeight);
      const a=sky.naturalWidth*scale,b=sky.naturalHeight*scale;
      ctx.globalAlpha=.84;ctx.drawImage(sky,(w-a)*(.5+.16*Math.sin(time*.086)),(h-b)/2,a,b);ctx.globalAlpha=1;
    }
    if(mode==='play'&&lesson===1){
      const horizon=h*.416,mid=w*.5-reticle.x*span*.12;
      const dusk=ctx.createLinearGradient(0,0,0,h*.8);
      dusk.addColorStop(0,'#193860');dusk.addColorStop(.34,'#e49258');dusk.addColorStop(.52,'#ffe6a7');
      dusk.addColorStop(.53,'#ba6241');dusk.addColorStop(.74,'#9e482a');dusk.addColorStop(1,'#311627');
      ctx.fillStyle=dusk;ctx.fillRect(0,0,w,h);
      ctx.save();ctx.shadowColor='#ffb45b';ctx.shadowBlur=34;
      circle(mid-w*.22,h*.264,span*.123,'#fff4d1');circle(mid-w*.104,h*.24,span*.047,'#ffdc8b');ctx.restore();
      // Distant mesas, then successively closer layers of fractured sandstone.
      for(let j=0;j<2;j++){
        const ridge=[[0,horizon+2]];
        for(let i=0;i<=72;i++){
          const x=i/72*w,y=horizon-span*(.07+.039*Math.sin(i*.32+j*3)+.024*Math.sin(i*.97)+.02*Math.cos(4*i));
          ridge.push([x,y+j*span*.041]);
        }
        path([...ridge,[w,horizon+2]],j?'#cc744f':'#df9561');
      }
      const scroll=reduced.matches?0:elapsed*(3.45+.12*rule.rank);
      for(let i=0;i<96;i++){
        const d=(.754*i+scroll*.072)%1,off=Math.sin(i*187.4);
        const x=mid+off*d*span*1.94,y=horizon+h*.44*d*d;
        path([[x,y],[x+off*d*span*.042,y+h*.017*d*d]],i%2?'#ffd5985a':'#471d2777',1.6*d);
      }
      for(let i=28;i>=0;i--){
        const k=i+1.28-scroll%1,index=i+Math.floor(scroll),scale=span*1.84/k;
        for(const s of [-1,1]){
          const corner=.058*Math.sin(index*1.95+s*.95);
          const x=mid+scale*(s*(.65+corner)+.138*Math.sin(.39*k+elapsed*.65)-.24*reticle.x),y=horizon+scale*.48;
          const end=s<0?0:w,l=scale*(.71+.24*Math.cos(index*.78+s)+corner);
          const ledge=[[x,y],[x+s*l*.15,y-l*.24],[x+s*l*.19,y-l*.58],[x+s*l*.22,y-l*.59],[x+s*l*.245,y-l*.92],[x+s*l*.31,y-l]];
          const face=ctx.createLinearGradient(0,y-l,0,y);
          face.addColorStop(0,s>0?'#ef9251':'#a94930');face.addColorStop(1,s>0?'#6d3024':'#371a23');
          path([[end,y],...ledge,[end,y-l]],face);
          path([...ledge,[x+s*l*.54,y-l*.88],[x+s*l*.47,y-l*.45],[x+s*l*.42,y-l*.22],[x+s*l*.53,y]],index%2?'#36172566':'#74302899');
          for(const [v,t] of ledge.slice(2)){
            path([[v,t],[v+s*l*.71,t-l*.04],[v+s*l*.11,t+l*.023]],'#ffc07452');
          }
          path([[x,y],[x+s*l,y-l*.02],[x+s*l,y+l*.079],[x-s*l*.11,y+l*.054]],'#3215254d');
        }
      }
      const haze=ctx.createLinearGradient(0,horizon-span*.23,0,horizon+span*.35);
      haze.addColorStop(0,'#ffc78000');haze.addColorStop(.4,'#ffbb7677');haze.addColorStop(1,'#ffa05300');
      ctx.fillStyle=haze;ctx.fillRect(0,0,w,h);
      return;
    }
    const warp=reduced.matches?0:mode==='warp'?Math.sin(pi*age/1.86):mode==='cabin'&&jump>0?Math.sin(pi*jump/2.6):0;
    if(planet.naturalWidth&&warp<.42&&!(mode==='cabin'&&display===0)){
      const d=Math.min(width,height)*.677;
      ctx.drawImage(planet,w*.71-reticle.x*19,h*.071-reticle.y*19,d,d);
    }
    for(const [ang,depth,brightness] of stars){
      const p=(depth+time*(.064+brightness*.06))%1,k=span*.14/(1.01-p);
      const x=w/2-reticle.x*41,y=h*.43-reticle.y*36,dx=Math.sin(ang)*k,dy=Math.cos(ang)*k;
      const l=1.009+warp*2.87;
      path([[x+dx,y+dy],[x+dx*l,y+dy*l]],brightness>.5?'#94dbff':'#f3fdff',.44+brightness*1.15+warp*.76);
    }
    if(warp>0){ctx.fillStyle='rgba(92,180,255,'+warp*.34+')';ctx.fillRect(0,0,w,h)}
  }
  const dash=new Image(),frameArt=new Image(),gem=new Image();
  dash.src=asset('art/bridge.webp');frameArt.src=asset('art/canopy.webp');
  const deck=$('bridge-controls');
  let display=0,signal=0,jump=0,shipName;
  function project(i){
    stats.textContent=i===3?hullCatalog[ship().hull][0]:partList(ship(),'cockpit')[ship().cockpit];
    tour.textContent=i===3?'Controls':'Cabin';
    display=i;signal=0;jump=i===2?2.6:0;
    [...deck.children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  }
  function operate(i){
    if(mode!=='cabin')return;
    project(i);sounds.sample(i===2?'launch':i===1&&ship().crew?'talk':'lock',.28,i===0?1.37:1);
  }
  [...deck.children].forEach((b,i)=>b.onclick=()=>operate(i));
  tour.onclick=()=>operate(display===3?1:3);
  function cockpit(){
    const c=ship(),w=width,h=height,u=Math.min(w,h),paint=shipColors(c),glow=screenColors[c.cockpit];
    const trim=['#536077','#cb7950','#f6e1ad'][c.seat],cyan=c.cockpit?glow:'#83e4ff';
    const cabin=mode==='cabin',wide=w>h*1.25;
    const heightDeck=Math.min((cabin?.365:.294)*h,w*.68);
    const base=h+(cabin?0:heightDeck*.074),y=base-heightDeck;
    const top=y+heightDeck*.253,emitterY=y+heightDeck*.599;
    const lit=ctx.createRadialGradient(w/2,top,0,w/2,top,u*.91);
    lit.addColorStop(0,cyan+'2a');lit.addColorStop(.85,glow+'00');
    ctx.fillStyle=lit;ctx.fillRect(0,0,w,h);
    if(cabin&&display===3&&rooms.naturalWidth){
      const sw=rooms.naturalWidth/2,sh=rooms.naturalHeight/2;
      const roomH=y+heightDeck*.56,roomW=Math.max(w,roomH*.9);
      const dh=Math.max(roomH,w*.67);
      ctx.drawImage(rooms,(c.hull%2)*sw+2,Math.floor(c.hull/2)*sh+2,sw-4,sh-4,
        (w-roomW)/2,(roomH-dh)/2,roomW,dh);
    }else if(frameArt.naturalWidth){
      const arch=[0,1,2,1,2,0][c.cockpit];
      const left=[0,-.037,.019][arch]*w;
      ctx.drawImage(frameArt,left,-h*.008,w-2*left,h*.98);
      for(const s of [-1,1]){
        const inset=[.066,.036,.084][arch]*w;
        ctx.save();ctx.translate(w*.5,0);ctx.scale(s,1);
        const x=w*.5-inset;
        const rail=[[x-27,h*.025],[x,h*.122],[x,top],[x-22,emitterY]];
        path(rail,'#0a0f18',9);path(rail,trim,5);path(rail,paint[1],2);
        ctx.shadowBlur=7;ctx.shadowColor=cyan;
        for(let j=0;j<6;j++)path([[x,h*.24+j*7],[x,h*.24+4+j*7]],j===Math.floor(time*6)%6?'white':cyan,3);
        ctx.restore();
      }
    }
    // Instrument positions are measured on the panel art in normalized coordinates.
    ctx.fillStyle='#060e15';ctx.fillRect(0,base-heightDeck*.35,w,heightDeck*.35);
    if(dash.naturalWidth){
      ctx.drawImage(dash,0,y,w,heightDeck);
      ctx.save();ctx.globalCompositeOperation='screen';
      const x=.209*w,cy=y+heightDeck*.539;
      ctx.save();ctx.translate(x,cy);ctx.scale(w,heightDeck);
      ctx.lineWidth=.002;ctx.strokeStyle='#70ffff';
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(time*2)*.047,Math.sin(time*2)*.089);ctx.stroke();ctx.restore();
      for(let j=0;j<4;j++){
        const a=j*1.87+time*.56;
        circle(w*(.774+.044*Math.cos(a)),cy+heightDeck*.048*Math.sin(a)-w*.012*Math.cos(a),1.9,j===1?'#ffbe6b':'#94ffff');
      }
      for(let j=0;j<7;j++){
        const on=Math.sin(j*2+time*4)>.32;
        ctx.shadowBlur=9;ctx.shadowColor=on?paint[3]:trim;
        ctx.fillStyle=on?paint[3]+'ac':trim+'2c';
        ctx.fillRect(w*(.458+j*.016),y+heightDeck*.35,.01*w,.012*heightDeck);
      }
      ctx.restore();
    }
    if(c.ornament!==0){
      const dx=.769*w,dy=y+.534*heightDeck,r=Math.min(.059*w,.096*heightDeck);
      ctx.save();ctx.translate(dx,dy);
      ctx.fillStyle='#041a24';ctx.fillRect(-.065*w,-.081*heightDeck,.13*w,.163*heightDeck);
      ctx.shadowBlur=6;
      if(c.ornament===1&&gem.naturalWidth){
        ctx.shadowColor=cyan;ctx.drawImage(gem,-r,-r,2*r,2*r);
      }else if(c.ornament===2){
        ctx.shadowColor='#e2b26d';
        ctx.scale(r,r);ctx.strokeStyle='#ffc86b';ctx.lineWidth=.073;
        for(const side of [-1,1]){
          ctx.beginPath();ctx.arc(side*.395,-.26,.24,0,2*pi);ctx.stroke();
        }
        path([[-.51,-.594],[.51,-.594],[.33,.014],[0,.253],[-.326,.012]],'#facc70');
        path([[0,.24],[0,.58]],'#facc70',.114);
        path([[-.316,.58],[.316,.58]],'#facc70',.104);
      }
      ctx.restore();
    }
    if(!cabin)return;
    deck.style.top=(y+heightDeck*(wide?.475:.535))+'px';
    deck.style.height=Math.max(39,heightDeck*.198)+'px';
    if(display===3)return;
    const space=top-h*.15,scale=Math.min(space*.68,u*.458);
    const bottom=top-space*.1,center=w*.5;
    const scroll=reduced.matches?1:Math.min(1,signal*2.4);
    const bob=reduced.matches?0:Math.sin(time*1.88)*4;
    const mid=bottom-scale*.5+bob;
    const world=journeyWorlds[pilot.world];
    const image=display===0?planet:display===1&&c.crew?buddy:gem;
    const label=display===0?world[0]+'  /  '+world[4]:display===2?(jump>0?'Jump to lightspeed':'Jump complete'):c.crew?pilot.name+'  /  '+shipParts.crew[c.crew]:'Kyber online';
    const primary=display===2?paint[3]:'#77edff';
    const beam=ctx.createLinearGradient(0,mid-scale*.44,0,emitterY);
    beam.addColorStop(0,'#44eaff00');beam.addColorStop(.62,'#61edff21');beam.addColorStop(1,'#55fdffa1');
    ctx.save();ctx.globalCompositeOperation='screen';
    path([[center-w*.055,emitterY],[center-scale*.56,mid-scale*.44],[center+scale*.56,mid-scale*.44],[center+w*.055,emitterY]],beam);
    ctx.shadowBlur=15;ctx.shadowColor=primary;
    for(let i=0;i<16;i++){
      const t=(time*.54+i*.176)%1;
      circle(center+Math.sin(i*5.2)*scale*(.066+t*.31),emitterY-(emitterY-mid)*t,1.15,'#c7fbffb0');
    }
    ctx.restore();
    ctx.save();ctx.translate(center,mid);
    ctx.strokeStyle=primary;ctx.shadowBlur=13;ctx.shadowColor=primary;
    for(let i=0;i<3;i++){
      ctx.globalAlpha=.84-i*.24;
      ctx.beginPath();ctx.ellipse(0,scale*(.455+i*.041),scale*(.379+i*.051),scale*.054,0,0,2*pi);ctx.stroke();
    }
    ctx.globalAlpha=.96;
    if(display===2){
      for(let j=0;j<6;j++){
        const d=scale*(.155+((time*.54+j/6)%1)*.394);
        ctx.beginPath();ctx.arc(0,0,d,time+j,time+j+4.32);ctx.stroke();
      }
      text(jump>0?'HYPERDRIVE':'READY',0,6,'#e8faff',17);
    }else if(image.naturalWidth){
      ctx.beginPath();ctx.rect(-scale/2,scale*(.5-scroll),scale,scale*scroll);ctx.clip();
      ctx.drawImage(image,-scale/2,-scale/2,scale,scale);
      ctx.fillStyle='#8af8ff21';ctx.shadowBlur=0;
      for(let i=-scale*.44;i<scale*.48;i+=4)ctx.fillRect(-scale*.35,i,scale*.7,1);
    }
    ctx.restore();
    ctx.save();ctx.shadowColor='#000';ctx.shadowBlur=6;
    const labelY=mid-.62*scale;
    text(label,center,labelY,primary,Math.min(19,w*.044));
    if(!wide)text((pilot.pilot+'   /   '+shipName).toUpperCase(),center,labelY-26,'#ffdc9d',Math.min(17,w*.038));
    ctx.restore();
  }
  function drawMission(){
    const {x,y,p}=gate(),u=span;
    const cx=width*.5,cy=height*.43;
    const ax=cx+x*u,ay=cy+y*u,mx=cx+reticle.x*u,my=cy+reticle.y*u;
    const r=u*(.064+.15*p*p),tint=shipColors(ship())[3],cyan='#7ef0ff';
    if(lesson===0){
      for(let j=0;j<16;j++){
        const a=pi*(j*.161+.435),d=(.37*j+elapsed*.227)%1;
        const q=.17*u/(1.08-d),xx=cx+Math.sin(a)*q-31*reticle.x,yy=cy+Math.cos(a)*q-46*reticle.y;
        if(Math.hypot(xx-ax,yy-ay)<r+q*.22)continue;
        const b=q*.185;
        const rock=ctx.createRadialGradient(xx-b*.5,yy-b*.51,0,xx,yy,b);
        rock.addColorStop(0,'#9b938a');rock.addColorStop(1,'#141b28');
        const pts=Array.from({length:10},(_,i)=>[xx+b*Math.sin(i*.628+a)*(.9+.14*Math.cos(i*5)),yy+b*Math.cos(i*.628+a)*(.84+.12*Math.sin(i*3.4))]);
        path(pts,rock);path([pts[0],pts[1],[xx,yy],pts[3]],'#08091055');
      }
    }
    if(lesson===3&&freighter.naturalWidth)ctx.drawImage(freighter,cx-u*.164,cy+u*.255,u*.328,u*.228);
    if(hit){
      for(let j=0;j<13;j++)circle(mx+Math.cos(j*2.4)*age*u*.71,my+Math.sin(j*2.4)*age*u*.71,Math.max(0,3-age*7),flash>0?'#ff4134':cyan);
    }else{
      ctx.save();ctx.shadowBlur=14;ctx.shadowColor=record.bad||[3,4].includes(lesson)?'#ff482d':'#39deff';
      if(record.bad){
        circle(ax,ay,r,'#ff3030',3);circle(ax,ay,r*.56,'#fb3829');circle(ax,ay,r*.27,'#fff7d3');
      }else if(lesson===3||lesson===4){
        ctx.translate(ax,ay);ctx.rotate(time*.61);ctx.fillStyle='#586779';
        ctx.fillRect(-r,-r*.09,2*r,r*.18);
        for(const s of [-1,1]){
          path([[s*r*.79,-r*.523],[s*r*1.09,-r*.69],[s*r*1.11,r*.69],[s*r*.79,r*.59]],'#8894a5');
          circle(s*r*.894,0,r*.129,'#ff522f');
        }
        circle(0,0,r*.597,'#142232');circle(0,0,r*.447,'#e44327',3);circle(0,0,r*.202,'#ffede1');
      }else{
        if(lesson===5){
          const pad=u*(.184+.084*p);
          ctx.save();ctx.shadowBlur=0;
          circle(ax,ay,pad*1.05,'#142235');circle(ax,ay,pad,'#718497',pad*.076);
          circle(ax,ay,pad*.89,'#193648');circle(ax,ay,pad*.76,'#09131f',pad*.12);
          for(let j=0;j<24;j++){
            const a=j*pi/12;
            path([[ax+Math.cos(a)*pad*.88,ay+Math.sin(a)*pad*.88],[ax+Math.cos(a)*pad,ay+Math.sin(a)*pad]],'#10212e',2);
            if(j%3===0)circle(ax+Math.cos(a)*pad*.744,ay+Math.sin(a)*pad*.744,pad*.046,'#ffc875');
          }
          ctx.restore();
          circle(ax,ay,pad*.577,cyan,2);text('H',ax,ay+8,'#9ce9fc',27);
          ctx.beginPath();ctx.arc(ax,ay,pad*1.115,-pi/2,2*pi*p-pi/2);
          ctx.strokeStyle='#92ffb1';ctx.lineWidth=6;ctx.stroke();
        }else{
          circle(ax,ay,r,'#02576e66');circle(ax,ay,r,cyan,4);circle(ax,ay,r*.891,'#248ba6',2);
          circle(ax,ay,3,cyan);
          for(let j=0;j<8;j++){
            const a=j*pi/4+time*.75;
            path([[ax+Math.cos(a)*r*.8,ay+Math.sin(a)*r*.8],[ax+Math.cos(a)*r*1.14,ay+Math.sin(a)*r*1.14]],'#f3faff',2);
          }
        }
      }
      ctx.restore();
    }
    if(bolt>0)for(const k of [-1,1]){
      const l=ship().guns===3?2:1;
      for(let j=0;j<l;j++){
        path([[cx+width*k*(.379-j*.054),height*.79],[mx,my]],tint,5);
        path([[cx+width*k*(.379-j*.054),height*.79],[mx,my]],'#fff',1.4);
      }
    }
    ctx.save();ctx.shadowColor='#000';ctx.shadowBlur=3;
    const locked=Math.hypot(x-reticle.x,y-reticle.y)<rule.aim;
    for(let i=0;i<4;i++){
      const a=i*pi/2;
      path([[mx+Math.sin(a)*7,my+Math.cos(a)*7],[mx+Math.sin(a)*21,my+Math.cos(a)*21]],'#fff',2.5);
    }
    circle(mx,my,13,locked&&!record.bad?'#81ff90':'#ffe89b',2.4);
    circle(mx,my,3,'#fff');
    ctx.restore();
    if(flash>0){ctx.fillStyle='rgba(251,61,36,'+flash*.64+')';ctx.fillRect(0,0,width,height)}
  }
  function render(now){
    if(mode==='off')return;
    const dt=last?Math.min(.07,(now-last)/1000):0;last=now;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(w!==width||h!==height){
      const px=Math.min(2,devicePixelRatio||1,1600/Math.max(w,h));
      width=w;height=h;span=Math.min(width*.538,height*.421);
      canvas.width=width*px;canvas.height=height*px;
      ctx.setTransform(px,0,0,px,0,0);
    }
    if(mode!=='pause'&&!reduced.matches)time+=dt;
    if(mode==='cabin'){signal+=dt;jump=Math.max(0,jump-dt)}
    if(mode==='play')step(dt);
    else if(mode==='warp'){age+=dt;if(age>(reduced.matches?.24:1.86))debrief()}
    surface();if(mode==='play')drawMission();cockpit();
    frame=requestAnimationFrame(render);
  }
  return {open,stop};
}
