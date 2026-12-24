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
// Artwork and instrument coordinates in hullCatalog order. All dials use a
// 1024 × 512 design space, independent of the source strip and device scale.
const flightPanels=[
  {sheet:'deck-rebel',row:[1,504],radar:[236,282,57],screen:[795,276,59],tint:'#70ffbe',dial:'trench'},
  {sheet:'bridge',row:[0,887],radar:[215,277,45],screen:[794,277,57],tint:'#73edff',dial:'freighter'},
  {sheet:'deck-rebel',row:[511,1020],radar:[231,248,58],screen:[801,244,60],tint:'#ff6269',dial:'intercept'},
  {sheet:'deck-rebel',row:[1026,1535],radar:[188,246,61],screen:[842,246,59],tint:'#7ddaff',dial:'fleet'},
  {sheet:'deck-racer',row:[513,1017],radar:[238,234,56],screen:[792,231,52],tint:'#a9ff7c',dial:'chase'},
  {sheet:'deck-racer',row:[1025,1535],radar:[204,233,73],screen:[806,239,69],tint:'#ffbd50',dial:'cells'},
  {sheet:'deck-republic',row:[0,506],radar:[209,345,51],screen:[823,341,48],tint:'#e7a6ff',dial:'compass'},
  {sheet:'deck-racer',row:[0,507],radar:[173,322,50],screen:[850,321,50],tint:'#6efff4',dial:'speed'},
  {sheet:'deck-republic',row:[511,1017],radar:[512,289,94],screen:[786,158,41],tint:'#aeff87',dial:'recon'},
  {sheet:'deck-frontier',row:[0,504],radar:[187,299,46],screen:[826,294,46],tint:'#ffd992',dial:'thrust'},
  {sheet:'deck-frontier',row:[510,1023],radar:[210,250,59],screen:[811,250,54],tint:'#91d7ff',dial:'nav'},
  {sheet:'deck-republic',row:[1022,1535],radar:[166,255,57],screen:[863,256,65],tint:'#9bff97',dial:'terrain'},
  {sheet:'deck-frontier',row:[1028,1535],radar:[257,213,91],screen:[756,160,41],tint:'#ffb45c',dial:'hunter'}
];
function cabinTile(hull){
  // The original four flagship interiors occupy a two-by-two sheet.
  const first=hull<4,n=first?2:3,i=first?hull:hull-4;
  return {sheet:first?'boarding':'deck-cabins',n,col:i%n,row:Math.floor(i/n)};
}
// Project the same equirectangular surface used on the galaxy map once per
// homeworld. Reuse the lit globe in the pilot window and the scan hologram.
function pilotGlobe(map,world){
  const globe=document.createElement('canvas');
  globe.width=map.naturalWidth;globe.height=map.naturalHeight;
  const g=globe.getContext('2d'),w=globe.width,h=globe.height;
  g.drawImage(map,0,0);
  const land=g.getImageData(0,0,w,h).data;
  const n=576,rad=n*.46,lit=world===2||world===5;
  globe.width=globe.height=n;
  const result=g.createImageData(n,n),rgba=result.data;
  for(let j=0;j<n;j++){
    const y=(j+.5-n*.5)/rad;
    if(Math.abs(y)>1)continue;
    const v=Math.floor(h*(.5+Math.asin(y)/Math.PI));
    for(let i=0;i<n;i++){
      const x=(i+.5-n*.5)/rad,d=1-x*x-y*y;
      if(d<=0)continue;
      const z=Math.sqrt(d),u=Math.floor(w*(.5+Math.atan2(x,z)/(2*Math.PI)));
      const source=(v*w+u)*4,dest=(j*n+i)*4;
      const sun=Math.max(0,Math.min(1,(-.72*x-.56*y+.48*z+.24)/1.07));
      const light=sun*sun*(3-2*sun),rim=(1-z)**3;
      const intensity=.09+light+(lit&&land[source]>148?1-light:0);
      const edge=rim*(.47+light)+rim**3*.61;
      rgba[dest]=land[source]*intensity+edge*124+2;
      rgba[dest+1]=land[source+1]*intensity+edge*174+6;
      rgba[dest+2]=land[source+2]*intensity+edge*255+14;
      rgba[dest+3]=Math.min(255,d*rad*128);
    }
  }
  g.putImageData(result,0,0);
  return globe;
}
function createFlight(getBot,leave,showRare){
  const tour=$('tour-ship');
  let rooms,dash,layout,tile;
  let reward=0;
  const canvas=$('spaceflight'),ctx=canvas.getContext('2d'),panel=$('flight-panel'),stats=$('flight-stats'),cue=$('flight-cue');
  const pause=$('flight-pause'),fire=$('fire-ship'),keys=new Set(),pi=Math.PI,stars=[];
  const ship=()=>hangarData.craft;
  let mode,lesson=0,rule,stage,record,assisted=false,frame=0,last,time,age,elapsed,reticle,target,pilot;
  let width,height,span,shield,laps,hit,delay,feedback,flash,bolt=0,held=false,progress;
  let globe,orbit;
  const sky=new Image(),planet=new Image(),freighter=new Image(),buddy=new Image();
  sky.src=asset('art/deep-space.webp');freighter.src=asset('art/yard-hull9.webp');
  for(let i=0;i<210;i++)stars.push([Math.random()*2*pi,Math.random(),Math.random()]);
  const academy=createAcademy({panel,title,button,leave,choose,interior,canvas,buddy});
  function stop(){
    academy.stop();mode='off';tour.hidden=deck.hidden=true;cancelAnimationFrame(frame);frame=0;held=false;keys.clear();
  }
  function open(inside,portrait,drills=false){
    stop();pilot=getBot();planet.src=asset('art/world-'+pilot.world+'.webp');buddy.src=portrait||asset('art/bot-body-'+pilot.body+'.webp');
    reticle={x:0,y:0};target={x:0,y:0};time=0;last=0;flash=bolt=feedback=0;
    gem.src=asset('art/kyber-0.webp');
    crystalSprite(pilot.memory?.gem??0).then(src=>gem.src=src).catch(()=>{});
    if(orbit!==pilot.world&&pilot.world!==9){
      orbit=pilot.world;globe=null;
      const map=new Image(),world=orbit;
      map.onload=()=>{if(orbit===world)globe=pilotGlobe(map,world)};
      map.src=asset('art/orbit-'+world+'.webp');
    }
    if(pilot.world===9){orbit=9;globe=null} // The Geonosis portrait includes its rings.
    layout=flightPanels[ship().hull];tile=cabinTile(ship().hull);
    dash=new Image();dash.src=asset('art/'+layout.sheet+'.webp');
    rooms=new Image();rooms.src=asset('art/'+tile.sheet+'.webp');
    deck.style.setProperty('--console',layout.tint);
    shipName=matchingShip(ship())?.name||hullCatalog[ship().hull][0];
    if(inside)interior();else if(drills)choose();else school();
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
  function school(){
    tour.hidden=deck.hidden=true;mode='academy';
    if(!academy.open(ship(),pilot,shipName)){
      choose();
      panel.querySelector('p').textContent='The canyon needs WebGL 2. You can still play the six cockpit drills here.';
    }
  }
  function interior(){
    academy.hide();
    mode='cabin';deck.hidden=false;tour.hidden=false;project(4);
    deck.children[1].textContent=ship().crew?'Crew':'Kyber';
    panel.hidden=true;pause.hidden=true;cue.textContent='';
    fire.textContent='Academy';fire.hidden=false;
  }
  function choose(){
    academy.hide();mode='select';tour.hidden=deck.hidden=true;jump=0;
    title('Cockpit drills',hullCatalog[ship().hull][0],(pilot.pilot||'Captain')+', pick a mission.'+(ship().crew?' '+pilot.name+' is on board.':''));
    const grid=document.createElement('div');grid.className='courses';panel.append(grid);
    flightLessons.forEach(([name],i)=>{
      const b=button(name,()=>brief(i),false,grid);b.dataset.course=i;
      const tag=document.createElement('span');tag.textContent=hangarData.records[i]?'Rank '+Math.min(12,hangarData.records[i]+1):'First flight';b.append(tag);
    });
    if(academy.ready())button('Starfighter Academy',school,true);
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
  fire.onclick=()=>{if(mode==='cabin')school()};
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
    for(const [ang,depth,brightness] of stars){
      const p=(depth+time*(.064+brightness*.06))%1,k=span*.14/(1.01-p);
      const x=w/2-reticle.x*41,y=h*.43-reticle.y*36,dx=Math.sin(ang)*k,dy=Math.cos(ang)*k;
      const l=1.009+warp*2.87;
      path([[x+dx,y+dy],[x+dx*l,y+dy*l]],brightness>.5?'#94dbff':'#f3fdff',.44+brightness*1.15+warp*.76);
    }
    if((planet.naturalWidth||globe)&&warp<.42&&!(mode==='cabin'&&display===0)){
      const seat=mode==='cabin'&&display===4;
      const d=seat?Math.min(w*.76,deck.offsetTop*.51):Math.min(w,h)*.677;
      const x=seat?w*.47-d*.5+Math.cos(time*.161)*w*.092:w*.71-reticle.x*19;
      const y=seat?deck.offsetTop*.4-d*.5+Math.sin(time*.24)*11:h*.071-reticle.y*19;
      const centerX=x+d/2,centerY=y+d/2;
      const aura=ctx.createRadialGradient(centerX,centerY,d*.43,centerX,centerY,d*.59);
      aura.addColorStop(0,'#a1dfff80');aura.addColorStop(.34,'#5194e02a');aura.addColorStop(1,'#396ea800');
      circle(centerX,centerY,d*.59,aura);
      ctx.drawImage(globe||planet,x,y,d,d);
    }
    if(warp>0){ctx.fillStyle='rgba(92,180,255,'+warp*.34+')';ctx.fillRect(0,0,w,h)}
  }
  const frameArt=new Image(),gem=new Image();
  frameArt.src=asset('art/canopy.webp');
  const deck=$('bridge-controls');
  let display=0,signal=0,jump=0,shipName;
  function project(i){
    stats.textContent=i>=3?hullCatalog[ship().hull][0]:partList(ship(),'cockpit')[ship().cockpit];
    tour.textContent=i===3?'Pilot seat':'Cabin';
    display=i;signal=0;jump=i===2?2.6:0;
    [...deck.children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  }
  function operate(i){
    if(mode!=='cabin')return;
    project(display===i&&i<3?4:i);sounds.sample(i===2?'launch':i===1&&ship().crew?'talk':'lock',.28,i===0?1.37:1);
  }
  [...deck.children].forEach((b,i)=>b.onclick=()=>operate(i));
  tour.onclick=()=>operate(display===3?4:3);
  function instruments(c,layout,paint,cyan){
    const {radar:[rx,ry,range],screen:[sx,sy,r],tint,dial}=layout;
    const active=mode==='play',scanning=mode==='cabin'&&display===0;
    const point=active?gate():null;
    const t=time,boost=mode==='warp'||(mode==='cabin'&&jump>0);
    const phase=boost?1:active?point.p:.47+.25*Math.sin(t*1.3);
    const color=active&&flash>0?'#ff4933':tint;
    const bearing=dial==='recon'?-pi*(.5+.47*Math.cos(t*1.4)):t*1.85;
    function needle(x,y,angle,length,hue){
      path([[x,y],[x+length*Math.cos(angle),y+length*Math.sin(angle)]],hue,3);
      circle(x,y,4,hue);
    }
    function cursor(x,y,size,hue){
      circle(x,y,size,hue,2);
      for(const s of [-1,1]){
        path([[x+s*(size-5),y],[x+s*(size+7),y]],hue,2);
        path([[x,y+s*(size-5)],[x,y+s*(size+7)]],hue,2);
      }
    }
    ctx.save();ctx.globalCompositeOperation='screen';
    // Mirror the mission target on the scope. The ARC-170 has a half-dial.
    ctx.save();ctx.translate(rx,ry);
    if(dial==='recon'){ctx.scale(1.55,1);ctx.beginPath();ctx.rect(-range,-range*1.1,range*2,range*1.1);ctx.clip()}
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,range,bearing-.59,bearing);ctx.fillStyle=color+'33';ctx.fill();
    needle(0,0,bearing,range,color);
    if(active){
      const dy=dial==='recon'?(point.y-1)*.49:point.y;
      circle(point.x*range,dy*range,6,record.bad?'#ff4933':'#fff');
    }else if(scanning)circle(0,0,range*(t%1),color,2);
    ctx.restore();
    const x=active?reticle.x:Math.cos(t*.84)*.45;
    const y=active?reticle.y:Math.sin(t*1.2)*.29;
    switch(dial){
      case 'trench':cursor(513+x*79,197+y*64,bolt>0?11:20,'#ff715f');break;
      case 'freighter':
        for(let j=0;j<7;j++){
          ctx.fillStyle=paint[3]+(Math.sin(j*2+t*4)>.32?'db':'22');
          ctx.fillRect(469+j*16,179,10,7);
        }
        break;
      case 'intercept':cursor(513+x*80,234+y*80,22,'#ff5f58');break;
      case 'fleet':
        for(let j=0;j<3;j++)circle(482+129*Math.sin(t*.47+j*2),230+76*Math.cos(t*.47+j*2),5,color);
        break;
      case 'chase':cursor(513+x*71,200+y*49,14,'#ffc464');break;
      case 'cells':
        for(let j=0;j<4;j++){
          ctx.fillStyle=phase*4>j?'#ffba47a8':'#ff891424';
          ctx.fillRect(418+55*j,203,21,37);
        }
        break;
      case 'compass':needle(513,211,t*.48,69,color);break;
      case 'speed':needle(514,249,pi*(1.13+phase*.75),79,color);break;
      case 'recon':circle(514,92,10+25*(t%1),color,2);break;
      case 'thrust':
        needle(374,224,pi*(1.12+phase*.78),41,color);
        needle(648,224,pi*(1.12+phase*.78),41,color);
        break;
      case 'nav':circle(513,211,15+79*((t*.45)%1),color,3);break;
      case 'terrain':cursor(512+x*120,218+y*81,17,color);break;
      case 'hunter':cursor(rx+x*65,ry+y*61,20,color);break;
    }
    if(!c.ornament){
      // The freighter's secondary display is an orbital plot.
      if(dial==='freighter'){
        for(let i=0;i<4;i++){
          const a=i*1.87+t*.56;
          circle(sx+45*Math.cos(a),sy+23*Math.sin(a)-12*Math.cos(a),4,i===1?'#ffbe6b':color);
        }
      }else{
        ctx.fillStyle=color+'70';ctx.fillRect(sx-r,sy+r*Math.sin(t*2.6),2*r,2.8);
      }
    }
    ctx.restore();
    if(!c.ornament)return;
    ctx.save();ctx.translate(sx,sy);
    ctx.fillStyle='#03131a';ctx.fillRect(-r*1.13,-r,2.26*r,2*r);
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
  // The pilot looks through the canopy. The separate cabin camera sits
  // behind the seats, so that photograph already contains its own controls.
  function windowFrame(c,w,h,trim){
    const cx=w/2,cy=h*.535,u=Math.min(w,h),size=Math.max(6,u*.033);
    const accent=c.colors||c.paint!==hullCatalog[c.hull][2]?shipColors(c)[0]:
      ['#e0ddd3','#978778','#394355','#8593a2','#922838','#bd9145','#ece2d3','#ffb518','#a74438','#887769','#e6ebf1','#6a7156','#5d8a7a'][c.hull];
    function support(pts,scale=1){
      const width=size*scale;
      path(pts,'#000712',width*1.33);
      path(pts,accent,width);
      path(pts,'#151922',width*.79);
      path(pts,trim,width*.54);
      path(pts,'#080f19',width*.29);
    }
    ctx.save();ctx.lineJoin='round';
    if(c.hull===2||c.hull===1){
      const tie=c.hull===2,r=u*(tie?.315:.459);
      const points=[],n=tie?8:64;
      for(let i=0;i<=n;i++){
        const a=(i/n+.0625)*2*pi,dx=Math.cos(a)*r,dy=Math.sin(a)*r;
        points.push([cx+dx,cy+dy]);
        if(i%(n/8)===0)support([[cx+dx,cy+dy],[cx+dx*5,cy+dy*5]],tie?.76:.95);
      }
      support(points,1.18);
    }else if(c.hull===7||c.hull===6||c.hull===12){
      const arch=[];
      for(let j=0;j<=64;j++){
        const a=pi*j/64;
        arch.push([cx+.48*w*Math.cos(a),h*(.78-.755*Math.sin(a))]);
      }
      support(arch,c.hull===7?.74:1.2);
      if(c.hull===12)support([[cx,0],[cx,h*.026]],1.3);
    }else{
      const [shoulder,foot]=({0:[.31,.115],3:[.105,.246],4:[.38,.04],5:[.205,.125],8:[.109,.27],9:[.272,.22],10:[.18,.068],11:[.212,.04]})[c.hull];
      for(const sign of [-1,1]){
        const a=cx+sign*w*(.5-shoulder),b=cx+sign*w*(.5-foot);
        support([[a,-12],[b,h*.91],[cx+sign*w*.5,h*1.02]],c.hull===3?1.47:1);
        if([0,5,9,11].includes(c.hull))support([[a+(b-a)*.36,h*.31],[cx+sign*w*.5,h*.24]],.82);
      }
      if(c.hull===3)support([[0,h*.184],[w,h*.184]]);
    }
    ctx.restore();
  }
  function sideConsole(left,w,y,h,accent){
    // Recessed vents and lamps fill the extra width on tablets and desktops.
    for(const sign of [-1,1]){
      ctx.save();ctx.translate(sign<0?left+1:w-left-1,y);ctx.scale(sign,1);
      const metal=ctx.createLinearGradient(0,h*.18,0,h);
      for(const [at,col] of [[0,'#222931'],[.24,'#45505d'],[.28,'#0b0e13'],[.8,'#18212a'],[1,'#05090e']])metal.addColorStop(at,col);
      const edge=[[0,h*.48],[left*.58,h*.36],[left,h*.065]];
      path([...edge,[left,h],[0,h]],metal);
      path(edge,'#060b13',8);path(edge,'#84919d',2);
      const unit=Math.max(9,h*.087);
      for(let x=unit;x<left-unit;x+=unit){
        ctx.fillStyle='#020409';ctx.fillRect(x,h*.54,unit*.7,h*.26);
        ctx.fillStyle='#516172';ctx.fillRect(x,h*.8,unit*.7,1);
        ctx.fillStyle=Math.sin(time*1.8+x)>.24?accent:'#34404a';ctx.fillRect(x,h*.88,unit*.6,h*.034);
      }
      ctx.restore();
    }
  }
  function cockpit(){
    const c=ship(),w=width,h=height,u=Math.min(w,h),paint=shipColors(c),glow=screenColors[c.cockpit];
    const trim=['#536077','#cb7950','#f6e1ad'][c.seat],cyan=c.cockpit?glow:'#83e4ff';
    const cabin=mode==='cabin',wide=w>h*1.25;
    const base=cabin?deck.offsetTop:h;
    const heightDeck=Math.min((cabin?.39:.287)*base,w*.535);
    const widthDeck=Math.min(w,heightDeck*2.56);
    const y=base-heightDeck,top=y+heightDeck*.14,emitterY=y+heightDeck*.35;
    const lit=ctx.createRadialGradient(w/2,top,0,w/2,top,u*.91);
    lit.addColorStop(0,cyan+'2a');lit.addColorStop(.85,glow+'00');
    ctx.fillStyle=lit;ctx.fillRect(0,0,w,h);
    if(cabin&&display===3&&rooms.naturalWidth){
      const sw=rooms.naturalWidth/tile.n,sh=rooms.naturalHeight/tile.n;
      const roomH=Math.max(base,w*.7),roomW=Math.max(w,base*.91);
      ctx.drawImage(rooms,tile.col*sw+3,tile.row*sh+3,sw-6,sh-6,
        (w-roomW)/2,(base-roomH)*.47,roomW,roomH);
      return;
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
    if(cabin&&display===4)windowFrame(c,w,y+.48*heightDeck,trim);
    const left=(w-widthDeck)*.5;
    ctx.fillStyle='#060e15';ctx.fillRect(0,base-heightDeck*.39,w,heightDeck*.39+1);
    if(left>0)sideConsole(left,w,y,heightDeck,layout.tint);
    if(dash.naturalWidth){
      const [start,end]=layout.row;
      ctx.drawImage(dash,0,start,dash.naturalWidth,end-start,left,y,widthDeck,heightDeck);
      ctx.save();ctx.translate(left,y);ctx.scale(widthDeck/1024,heightDeck/512);
      instruments(c,layout,paint,cyan);
      ctx.restore();
    }
    if(!cabin||display>=3)return;
    const space=top-h*.15,scale=Math.min(space*.68,u*.458);
    const bottom=top-space*.1,center=w*.5;
    const scroll=reduced.matches?1:Math.min(1,signal*2.4);
    const bob=reduced.matches?0:Math.sin(time*1.88)*4;
    const mid=bottom-scale*.5+bob;
    const world=journeyWorlds[pilot.world];
    const image=display===0?(globe||planet):display===1&&c.crew?buddy:gem;
    const label=display===0?world[0]+'  /  '+world[4]:display===2?(jump>0?'Jump to lightspeed':'Jump complete'):c.crew?pilot.name+'  /  '+shipParts.crew[c.crew]:'Kyber online';
    const primary=display===2?paint[3]:layout.tint;
    const beam=ctx.createLinearGradient(0,mid-scale*.44,0,emitterY);
    beam.addColorStop(0,primary+'00');beam.addColorStop(.62,primary+'21');beam.addColorStop(1,primary+'a1');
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
    }else if(image===globe||image.naturalWidth){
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
    if(mode==='academy'){
      if(academy.step(dt,width,height,ctx))cockpit();
    }else{surface();if(mode==='play')drawMission();cockpit()}
    frame=requestAnimationFrame(render);
  }
  return {open,stop};
}
