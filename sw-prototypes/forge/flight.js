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
function createFlight(getBot,leave){
  const canvas=$('spaceflight'),ctx=canvas.getContext('2d'),panel=$('flight-panel'),stats=$('flight-stats'),cue=$('flight-cue');
  const pause=$('flight-pause'),fire=$('fire-ship'),keys=new Set(),pi=Math.PI,stars=[];
  const ship=()=>hangarData.craft;
  let mode,lesson=0,rule,stage,record,assisted=false,frame=0,last,time,age,elapsed,reticle,target,pilot;
  let width,height,span,shield,laps,hit,delay,feedback,flash,bolt=0,held=false,progress;
  const sky=new Image(),planet=new Image(),freighter=new Image(),buddy=new Image();
  sky.src=asset('art/deep-space.webp');freighter.src=asset('art/yard-hull9.webp');
  for(let i=0;i<210;i++)stars.push([Math.random()*2*pi,Math.random(),Math.random()]);
  function stop(){
    mode='off';cancelAnimationFrame(frame);frame=0;held=false;keys.clear();
  }
  function open(inside,portrait){
    stop();pilot=getBot();planet.src=asset('art/world-'+pilot.world+'.webp');buddy.src=portrait||asset('art/bot-body-'+pilot.body+'.webp');
    reticle={x:0,y:0};target={x:0,y:0};time=0;last=0;flash=bolt=feedback=0;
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
    mode='cabin';panel.hidden=true;pause.hidden=true;cue.textContent='';
    stats.textContent=hullCatalog[ship().hull][0];fire.textContent='Flight school';fire.hidden=false;
  }
  function choose(){
    mode='select';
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
    const goal=i===5?'Stay locked for '+rule.hold.toFixed(1)+' seconds.':'Clear '+rule.count+' targets with '+rule.shields+' shields.';
    title('Rank '+rule.rank,flightLessons[i][0],flightLessons[i][1]+' '+goal);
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
    const xp=20+rule.rank*5,credits=10+rule.rank*5;
    hangarData.records[lesson]=Math.min(99,hangarData.records[lesson]+1);
    journeyAccount.award(xp,credits);persistHangar();
    sounds.sample('launch',.47,1.21);
  }
  function debrief(){
    mode='done';
    title('Rank '+rule.rank+' complete',lesson===5?'Touchdown':'Jump complete',
      flightLessons[lesson][0]+'  ·  +'+(20+rule.rank*5)+' XP  ·  +'+(10+rule.rank*5)+' Imperial Credits');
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
    if(sky.naturalWidth){ctx.globalAlpha=.74;ctx.drawImage(sky,0,0,w,h);ctx.globalAlpha=1}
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
    const warp=mode==='warp'&&!reduced.matches?Math.sin(pi*age/1.86):0;
    if(planet.naturalWidth&&warp<.42){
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
  function cockpit(){
    const c=ship(),w=width,h=height,u=Math.min(w,h),paint=shipColors(c),glow=screenColors[c.cockpit];
    const trim=['#293447','#714339','#b8ac95'][c.seat],cyan=c.cockpit?glow:'#83e4ff';
    for(const s of [-1,1]){
      ctx.save();ctx.translate(w/2,0);ctx.scale(s,1);
      const edge=[[w*.263,-5],[w*.475,h*.245],[w*.51,h*.586],[w*.371,h*.77]];
      path(edge,'#03080e',u*.085);path(edge,'#435264',u*.051);path(edge,'#15222f',u*.042);path(edge,paint[1],u*.008);
      const rail=[[w*.311,h*.77],[w*.478,h*.653],[w*.513,h*.62]];
      path(rail,'#070f18',u*.06);path(rail,'#546778',u*.012);
      ctx.restore();
    }
    ctx.save();ctx.translate(0,h);
    const high=Math.min(h*.263,u*.484);
    const metal=ctx.createLinearGradient(0,-high,0,0);
    metal.addColorStop(0,'#627587');metal.addColorStop(.05,'#1d2c3a');metal.addColorStop(.17,'#0b141f');metal.addColorStop(1,'#04070b');
    path([[0,0],[0,-high*.97],[w*.145,-high*.933],[w*.24,-high*.824],[w*.37,-high],[w*.63,-high],[w*.76,-high*.824],[w*.855,-high*.933],[w,-high*.97],[w,0]],metal);
    const r=Math.min(high*.232,u*.11),y=-high*.652;
    for(const s of [-1,1]){
      ctx.save();ctx.translate(w*.5,0);ctx.scale(s,1);
      path([[.18*w,0],[.28*w,-high*.897],[.352*w,-high*.872],[.29*w,0]],'#090d15');
      path([[.206*w,0],[.276*w,-high*.73],[.315*w,-high*.709],[.268*w,0]],trim);
      const x=.391*w;
      ctx.fillStyle='#263441';ctx.fillRect(x-r*1.01,y-r*.68,2.1*r,1.49*r);
      ctx.fillStyle='#040810';ctx.fillRect(x-r*.93,y-r*.61,1.94*r,1.33*r);
      for(let i=0;i<10;i++){
        ctx.fillStyle=i>7?'#ffac4d':cyan;
        const bar=r*(.43+.252*Math.sin(i*1.24+time*3));
        ctx.fillRect(x-r*.81+i*r*.17,y+r*.41-bar,r*.101,bar);
      }
      for(let i=0;i<5;i++){
        const xx=x-r*.856+i*r*.413;
        circle(xx,y+r*1.09,r*.164,'#445267');circle(xx,y+r*1.09,r*.115,i%2?'#0c121f':paint[3]);
      }
      ctx.restore();
    }
    ctx.translate(w*.5,y);circle(0,0,r*1.26,'#020509');circle(0,0,r*1.14,'#687d8a',2);circle(0,0,r,'#08202e');
    if(c.ornament===0){
      for(let i=1;i<=3;i++)circle(0,0,r*i/3,cyan+'84',1);
      path([[0,0],[Math.sin(time*1.7)*r,Math.cos(time*1.7)*r]],cyan,2);
      for(let j=0;j<3;j++)circle(r*Math.cos(j*2.5)*.59,r*Math.sin(j*2.5)*.61,2,'#ffcb7b');
    }else if(c.ornament===1){
      path([[0,-r*.92],[r*.45,-.36*r],[r*.32,.512*r],[0,.84*r],[-.4*r,.11*r]],paint[3]);
      path([[0,-r*.92],[.12*r,.29*r],[-.4*r,.11*r]],'#fff9');
    }else{
      path([[-.58*r,-.55*r],[.58*r,-.55*r],[.35*r,.15*r],[0,.43*r],[-.35*r,.15*r]],'#ffcc71');
      path([[0,r*.35],[0,r*.74]],'#f4c569',4);path([[-r*.37,r*.7],[r*.37,r*.7]],'#ffe2a1',3);
    }
    ctx.restore();
    if(mode==='cabin'){
      text('PILOT   /   '+pilot.pilot.toUpperCase(),w*.5,h*.172,'#ffe0a0',17);
      if(c.crew&&buddy.naturalWidth){
        const s=Math.min(u*.42,h*.297),bottom=h*.4+s*.5;
        ctx.save();
        ctx.shadowColor=cyan;ctx.shadowBlur=12;ctx.strokeStyle=cyan;
        ctx.fillStyle='#173c5599';ctx.beginPath();ctx.ellipse(w*.5,bottom-s*.063,s*.39,s*.067,0,0,pi*2);ctx.fill();ctx.stroke();
        ctx.drawImage(buddy,w*.5-s/2,bottom-s,s,s);ctx.restore();
        text(pilot.name+' online',w*.5,bottom+h*.043,cyan,18);
      }
      text(['Graphite','Leather','Ivory'][c.seat]+' console',w*.5,h*.65,'#cfebf6',16);
    }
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
    if(mode==='play')step(dt);
    else if(mode==='warp'){age+=dt;if(age>(reduced.matches?.24:1.86))debrief()}
    surface();if(mode==='play')drawMission();cockpit();
    frame=requestAnimationFrame(render);
  }
  return {open,stop};
}
