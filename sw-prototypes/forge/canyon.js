// Distances are metres along the route. Rendering maps (x, altitude, distance)
// to (x, y, -z). All collisions use these same world coordinates.
const canyonLength=6300;
function canyonBend(z){
  const amount=clamp((z-160)/520,0,1);
  return amount*(43*Math.sin(z*.006)+23*Math.sin(z*.0123)+12*Math.sin(z*.019));
}
function canyonWidth(z){
  return 46+7*Math.cos(.007*z)+23*Math.max(0,1-z/790)+
    22*Math.max(0,1-Math.abs(z-3100)/490)+Math.max(0,(z-5800)*.18);
}
function canyonAltitude(z){
  return 13+6*Math.sin(z*.013)+Math.max(0,Math.min(29,(z-5770)*.072));
}
function canyonCourse(){
  const objects=[];
  const add=(type,x,y,z,w,h,d=w)=>objects.push({type,x,y,z,w,h,d});
  const forks=[1210,2440,3890,5360];
  for(const z of forks)add('spire',canyonBend(z),0,z,13,60,23);
  for(const z of [475,1690,3340,4400,5680])add('arch',canyonBend(z),0,z,32,27,9);
  add('crawler',canyonBend(2840)-12,0,2840,20,16,8);
  function trail(z,side=0){
    return canyonBend(z)+(side?side*26:Math.sin(z*.021)*10);
  }
  for(let z=94;z<6100;z+=152){
    const split=forks.some(f=>Math.abs(f-z)<125);
    for(const side of split?[-1,1]:[0]){
      for(let j=0;j<3;j++){
        const p=z+19*j;
        add('credit',trail(p,side),canyonAltitude(p),p,1.4,1.4,1.4);
      }
    }
  }
  for(const z of [840,1980,3570,4800,5920])add('repair',trail(z),canyonAltitude(z),z,2,2);
  for(const z of [650,946,1475,1820,2100,2270,2650,3070,3220,3690,4140,4610,4920,5140,5530,5840]){
    add('cache',trail(z),canyonAltitude(z),z,4,4,4);
  }
  return objects.sort((a,b)=>a.z-b.z);
}
function academyStats(c){
  const bonus=rareParts[c.special]?.bonus;
  return {
    speed:[39,37,43,32,46,35,42,44,38,36,35,37,39][c.hull]*[1,1.06,1.03,1.02,1.09,1.04][c.engine],
    turn:[1,.92,1.14,.79,1.13,.93,1.19,1.08,.96,.91,.92,.95,1.02][c.hull]*[1,1.1,1.05,1.03,1.13,.94][c.wings],
    shields:4+Number(c.guns===5)+Number(c.wings===5)+Number(bonus==='shield')+Number(c.hull===3),
    magnet:(c.crew===2?9:6.8)+(bonus==='salvage'?2:0),
    recharge:c.engine===3?.31:.21,boost:c.engine===5?2.08:1.8,
    reload:[.24,.19,.28,.128,.34,.38][c.guns]
  };
}
function academyReward(run,first){
  const bonus=rareParts[run.craft.special]?.bonus;
  return {stars:1+Number(run.credits>=30)+Number(!run.hits),
    xp:(first?100:50)+(bonus==='speed'?10:0),
    credits:(first?50:15)+run.credits+(bonus==='salvage'?5:0)};
}
function canyonRun(craft,mode='mission',assist=false,emit=()=>{},world='desert',bond=0){
  const stats=academyStats(craft),free=mode==='free',course=canyonCourse();
  const city=world==='city';
  if(city){
    for(const o of course)if(!['credit','repair'].includes(o.type))o.done=true;
  }
  const s={craft,city,mode,stats,course,assist,x:0,y:13,z:0,yaw:0,vx:0,vy:0,bank:0,roll:0,
    speed:0,elapsed:0,credits:0,boost:1,boosting:false,rolling:0,cooldown:0,
    immunity:0,shield:stats.shields,hits:0,fire:0,checkpoint:0,status:'flying',bolts:[]};
  let direction=1,empty=false;
  const phase=mode==='race'?0:Math.random()*6.28;
  const traffic=Array.from({length:42},(_,j)=>({z:260+136*j,y:7+(j*13)%26,phase:phase+j*2.64,side:j%2?1:-1,x:0}));
  Object.assign(s,{traffic,quarry:{x:0,y:16,z:78},locks:0,scan:0,protection:0,ability:0,bond,
    lift:0,force:false,reflection:0,bolt:null,deflects:0,action:'',boosts:0});
  let attack=9,tagCooldown=0;
  function partner(){
    if(s.ability>0||s.status!=='flying')return;
    s.ability=Math.max(7,13-bond*.6);s.scan=6;s.protection=3.5;
    if(s.shield<stats.shields)s.shield++;
    s.boost=1;s.boosts++;emit('scan');
  }
  function power(){
    if(s.action!=='deflect'||!s.bolt)return;
    if(s.bolt.time>.52){emit('early');return}
    s.bolt=null;s.deflects++;s.reflection=.45;
    s.locks=Math.min(5,s.locks+1);s.credits+=2;emit('parry');
  }
  function encounter(dt,i){
    for(const key of ['scan','protection','ability','reflection'])s[key]=Math.max(0,s[key]-dt);
    if(free&&!city)return;
    if(!city){
      if(mode==='mission'&&s.z>680&&s.z<810&&s.lift<1){
        if(!s.force)emit('force');
        s.force=true;s.action='lift';
        s.lift=clamp(s.lift+dt*(i.force?.42:-.075),0,1);
        if(s.lift>=1){s.action='';s.force=false;s.credits+=5;emit('lifted')}
      }
      return;
    }
    const q=s.quarry;
    q.z=s.z+60+10*Math.sin(.84*s.elapsed);
    q.x=canyonBend(q.z)+18*Math.sin(.83*s.elapsed+phase);
    q.y=17+8*Math.sin(.71*s.elapsed+phase);
    for(const o of traffic)o.x=canyonBend(o.z)+o.side*68*Math.sin(.88*s.elapsed+o.phase);
    if(free)return;
    if(s.locks===5){s.bolt=null;s.action='';return}
    attack-=dt;
    if(attack<=0&&!s.bolt){
      const delay=(assist?4:2.8)-s.z/6900;
      s.bolt={time:delay,delay,x:q.x,y:q.y,z:q.z};
      attack=9-Math.floor(s.z/1800);s.action='deflect';emit('incoming');
    }
    if(s.bolt){
      s.bolt.time-=dt;
      if(s.bolt.time<=0){s.bolt=null;s.action='';hurt()}
    }else s.action='';
    tagCooldown=Math.max(0,tagCooldown-dt);
    if(i.fire&&tagCooldown<=0&&Math.hypot(s.x-q.x,s.y-q.y)<(s.scan>0?48:14)){
      s.locks++;tagCooldown=12;emit('tag');
    }
  }
  function hurt(){
    if(free||s.protection>0||s.immunity>0||s.rolling>0)return;
    s.shield--;s.hits++;s.immunity=2.5;emit('hit');
    if(!s.shield)s.status='down';
  }
  function resume(){
    if(s.status!=='down'&&s.status!=='lost')return;
    s.z=s.checkpoint;s.x=canyonBend(s.z);s.y=canyonAltitude(s.z);s.vx=s.vy=s.bank=s.speed=0;
    s.bolt=null;s.action='';s.force=false;s.bolts=[];s.immunity=3;s.shield=stats.shields;s.status='flying';s.elapsed+=5;
  }
  function steer(dt,i){
    const damp=1-Math.exp(-dt*6*stats.turn);
    s.vx+=(i.x*34*stats.turn-s.vx)*damp;
    s.vy+=(i.y*23-s.vy)*damp;
    s.bank+=(-i.x*.72-s.bank)*damp;
    s.cooldown=Math.max(0,s.cooldown-dt);
    if(i.roll&&!s.cooldown){
      s.rolling=.66;s.cooldown=2.5;direction=i.x<0?1:-1;emit('roll');
    }
    s.rolling=Math.max(0,s.rolling-dt);
    const t=1-s.rolling/.66;
    s.roll=direction*2*Math.PI*t*t*(3-2*t);
    if(!i.boost||s.boost>=.95)empty=false;
    const boosting=i.boost&&!empty&&s.boost>0;
    if(boosting&&!s.boosting)emit('boost');
    s.boosting=boosting;
    s.boost=clamp(s.boost+dt*(boosting?-.32:stats.recharge),0,1);
    if(!s.boost)empty=true;
    const speed=stats.speed*(s.assist?.72:1)*(boosting?stats.boost:1);
    s.speed+=((s.force?Math.max(0,(735-s.z)*.3):speed)-s.speed)*(1-Math.exp(-dt*3));
    if(free){
      s.yaw+=s.vx*.033*dt;
      s.x+=Math.sin(s.yaw)*s.speed*dt;s.z+=Math.cos(s.yaw)*s.speed*dt;
      if(Math.abs(s.x)>500||s.z< -360||s.z>canyonLength+360){
        s.yaw=Math.atan2(-s.x,clamp(s.z,0,canyonLength)-s.z);
        s.x=clamp(s.x,-500,500);s.z=clamp(s.z,-360,canyonLength+360);emit('turn');
      }
    }else{
      s.x+=s.vx*dt;s.z+=s.speed*dt;
      if(s.force){
        s.z=Math.min(735,s.z);
        s.x+=(canyonBend(792)-s.x)*dt*3;
        s.y+=(13-s.y)*dt*3;
      }
      // Guide the final jump into the centre of the hyperspace corridor.
      if(s.z>6070){
        const k=1-Math.exp(-dt*.018*(s.z-6070));
        s.x+=(canyonBend(canyonLength)-s.x)*k;
        s.y+=(41-s.y)*k;
      }
      const off=s.x-canyonBend(s.z),limit=canyonWidth(s.z)-3;
      if(Math.abs(off)>limit){
        hurt();s.x=canyonBend(s.z)+Math.sign(off)*(limit-2);s.vx=-Math.sign(off)*9;
      }
    }
    s.y=clamp(s.y+s.vy*dt,4,free?116:(city?45:26)+Math.max(0,s.z-5760)*.1);
    // In sightseeing mode the ship rises over the rim instead of hitting an invisible wall.
    if(free&&city){
      const diff=s.x-canyonBend(s.z),border=canyonWidth(s.z)-5;
      if(Math.abs(diff)>border){
        s.x=canyonBend(s.z)+Math.sign(diff)*(border-1);
        s.yaw=Math.atan2(-Math.sign(diff)*.85,Math.cos(s.yaw));
      }
      s.y=Math.min(47,s.y);
    }
    if(free&&!city){
      const edge=Math.abs(s.x-canyonBend(s.z))-canyonWidth(s.z);
      s.y=Math.max(s.y,clamp((edge+42)*2.1,0,94));
    }
  }
  function shoot(dt,i){
    const forwardX=Math.sin(s.yaw),forwardZ=Math.cos(s.yaw);
    s.fire=Math.max(0,s.fire-dt);
    if(i.fire&&!s.fire){
      s.fire=stats.reload;
      let target,best=Infinity;
      for(const o of course){
        if(o.done||o.type!=='cache')continue;
        const x=o.x-s.x,z=o.z-s.z,d=x*forwardX+z*forwardZ;
        const side=Math.hypot(x*forwardZ-z*forwardX,o.y-s.y);
        if(d>0&&d<205&&side<Math.min(40,10+d*.22)&&d<best){target=o;best=d}
      }
      if(city&&!free&&s.locks<5&&Math.hypot(s.x-s.quarry.x,s.y-s.quarry.y)<(s.scan?48:14)){
        target=s.quarry;best=target.z-s.z;
      }
      const length=target?best:180;
      const speed=216;
      s.bolts.push({x:s.x,y:s.y,z:s.z,dx:target?(target.x-s.x)/length:forwardX,
        dy:target?(target.y-s.y)/length:0,dz:target?(target.z-s.z)/length:forwardZ,
        target,left:length,speed});
      emit('shot');
    }
    for(const b of s.bolts){
      const d=dt*b.speed;b.x+=b.dx*d;b.z+=b.dz*d;b.y+=b.dy*d;b.left-=d;
      if(b.left<=2&&b.target&&b.target.type==='cache'&&!b.target.done){
        b.target.done=true;s.credits+=3;emit('blast',b.target);
      }
    }
    s.bolts=s.bolts.filter(b=>b.left>2);
  }
  function advance(dt,input){
    if(s.status!=='flying')return;
    s.elapsed+=dt;s.immunity=Math.max(0,s.immunity-dt);
    encounter(dt,input);steer(dt,input);shoot(dt,input);
    if(city&&!free){
      for(const o of traffic)if(Math.abs(s.z-o.z)<4&&Math.abs(s.x-o.x)<7&&Math.abs(s.y-o.y)<3)hurt();
    }
    for(const o of course){
      const z=Math.abs(s.z-o.z);
      if(o.done||z>o.d+stats.magnet)continue;
      const x=Math.abs(s.x-o.x),y=s.y-o.y;
      if(o.type==='credit'||o.type==='repair'){
        if(Math.hypot(x,y,z)>(s.scan>0?22:stats.magnet))continue;
        o.done=true;
        if(o.type==='credit'){s.credits++;s.boost=Math.min(1,s.boost+.075)}
        else s.shield=Math.min(stats.shields,s.shield+1);
        emit(o.type,o);
      }else if(z<o.d+1){
        if(o.type==='cache'&&x<o.w+1&&Math.abs(y)<o.h+1){hurt();o.done=true;emit('debris',o)}
        if(o.type==='spire'&&x<o.w+2&&s.y<o.h){
          hurt();s.x=o.x+(s.x<o.x?-1:1)*(o.w+2);
        }
        if(o.type==='arch'&&s.y<o.h+14&&(s.y>o.h-2||x>o.w-2&&x<o.w+23)){
          hurt();s.y=Math.min(s.y,o.h-2);s.x=o.x+clamp(s.x-o.x,-o.w+2,o.w-2);
        }
        if(o.type==='crawler'&&x<o.w+2&&s.y<o.h+2){hurt();s.y=o.h+2}
      }
    }
    if(!free&&s.status==='flying'){
      if(s.z>=s.checkpoint+1050&&s.z<canyonLength){s.checkpoint+=1050;emit('checkpoint')}
      if(s.z>=canyonLength){
        if(city&&s.locks<5){s.status='lost';s.checkpoint=5250}
        else s.status='escape';
      }
    }
  }
  return {s,advance,resume,partner,power};
}
