const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const vm=require('node:vm');
const code=['starcraft.js','canyon.js'].map(name=>readFileSync(resolve(__dirname,'../sw-prototypes/forge',name),'utf8')).join('\n');
const {newStarship,canyonRun,canyonBend,canyonLength,academyReward,academyStats}=vm.runInNewContext(code+
  '\n({newStarship,canyonRun,canyonBend,canyonLength,academyReward,academyStats})',{clamp:(v,a,b)=>Math.min(b,Math.max(a,v))});
const fly=(run,seconds,input={})=>{
  for(let j=0;j<seconds*90;j++)run.advance(1/90,{x:0,y:0,...input});
};
test('steering moves the model, releasing levels it, and boost consumes a finite charge',()=>{
  const run=canyonRun(newStarship(0)),{s}=run;
  fly(run,.6,{x:-.8,y:.75,boost:true});
  assert.ok(s.x<-8&&s.y>17&&s.z>10&&s.bank>0);
  assert.ok(s.speed>s.stats.speed&&s.boost<1);
  const left=s.boost;
  fly(run,.9);
  assert.ok(s.boost>left&&Math.abs(s.bank)<.03);
  fly(run,.1,{roll:true});
  assert.ok(Math.abs(s.roll)>0&&s.cooldown>0);
});
test('the front and rear edges of one crate cannot pay twice',()=>{
  const run=canyonRun(newStarship(5)),{s}=run;
  const cache=s.course.find(o=>o.type==='cache');
  Object.assign(s,{x:cache.x,y:cache.y,z:cache.z-75});
  s.course=[cache];fly(run,2.4,{fire:true});
  assert.equal(cache.done,true);assert.equal(s.credits,3);
  assert.equal(s.hits,0);
});
test('a collision can be avoided by steering, rolling or climbing',()=>{
  for(const method of ['none','roll','climb','steer']){
    const run=canyonRun(newStarship(7)),{s}=run;
    const cache=s.course.find(o=>o.type==='cache');
    Object.assign(s,{x:cache.x,y:cache.y,z:cache.z-23,speed:s.stats.speed});
    s.course=[cache];fly(run,.8,{roll:method==='roll',x:method==='steer'?1:0,y:method==='climb'?1:0});
    assert.equal(s.hits,method==='none'?1:0,method);
  }
});
test('checkpoints preserve pickups and hits and cannot be advanced when down',()=>{
  const run=canyonRun(newStarship(0)),{s}=run;
  s.z=1049;s.x=canyonBend(1050);s.credits=18;
  fly(run,.4);assert.equal(s.checkpoint,1050);
  s.shield=1;s.x=200;fly(run,.6);assert.equal(s.status,'down');
  const time=s.elapsed;fly(run,.5);assert.equal(s.elapsed,time);
  run.resume();assert.equal(s.credits,18);assert.equal(s.z,1050);
  assert.equal(s.shield,s.stats.shields);assert.equal(s.hits,1);
  assert.equal(s.elapsed,time+5);
});
test('a straight line is insufficient, but every hull can complete the canyon with steering',()=>{
  const idle=canyonRun(newStarship(0));fly(idle,220);assert.equal(idle.s.status,'down');
  for(let hull=0;hull<13;hull++){
    const run=canyonRun(newStarship(hull)),{s}=run;
    const pillars=s.course.filter(o=>o.type==='spire');
    for(let j=0;j<225*90&&s.status==='flying';j++){
      let z=s.z+11,x=canyonBend(z);
      for(const p of pillars){
        const distance=Math.abs(z-p.z);
        if(distance<132)x+=Math.min(24,(132-distance)*.26);
      }
      run.advance(1/90,{x:Math.max(-1,Math.min(1,(x-s.x)*.17)),y:(21-s.y)*.16,fire:true});
    }
    assert.equal(s.status,'escape','hull '+hull+' at '+s.z);
    assert.ok(s.z>=canyonLength);
    const time=s.elapsed;fly(run,.25);assert.equal(time,s.elapsed);
  }
});
test('free flight can turn around, without damage, and parts tune the ship',()=>{
  const ship=newStarship(0),run=canyonRun(ship,'free');
  fly(run,3,{x:1});assert.ok(run.s.yaw>Math.PI*.8);
  assert.equal(run.s.hits,0);
  const stats=academyStats(ship),upgrade=academyStats({...ship,engine:4,wings:5,crew:2});
  assert.ok(upgrade.speed>stats.speed&&upgrade.shields>stats.shields&&upgrade.magnet>stats.magnet);
});
test('the first finish, repeat wins, stars and rare part bonuses are distinct',()=>{
  const s=canyonRun(newStarship(0)).s;s.credits=31;
  assert.deepEqual({...academyReward(s,true)},{stars:3,xp:100,credits:81});
  s.hits=1;s.craft.special=13;
  assert.deepEqual({...academyReward(s,false)},{stars:2,xp:50,credits:51});
});
