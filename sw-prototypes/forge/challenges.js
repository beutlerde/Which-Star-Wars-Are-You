// Puzzle rules are pure so the on-screen droid can always suggest a legal move.
const ringLinks=[[0,1],[1,2],[2]];
function turnRings(rings,lever){
  return rings.map((v,i)=>v+Number(ringLinks[lever].includes(i)));
}
function ringSolution(rings){
  const sequence=[];
  let state=rings.slice();
  for(let i=0;i<3;i++){
    while(state[i]%4){sequence.push(i);state=turnRings(state,i)}
  }
  return sequence;
}
function scrambleRings(){
  const options=[];
  for(let code=1;code<64;code++){
    const rings=[code%4,code>>2&3,code>>4];
    if(rings.some(n=>n===0)||ringSolution(rings).length<6)continue;
    options.push(rings);
  }
  return options[Math.floor(Math.random()*options.length)];
}
function echoPattern(round){
  const pattern=Array.from({length:3},(_,i)=>i);
  for(let j=2;j>0;j--){
    const i=Math.floor(Math.random()*(j+1));
    [pattern[j],pattern[i]]=[pattern[i],pattern[j]];
  }
  for(let i=0;i<round;i++)pattern.push((pattern.at(-1)+1+Math.floor(Math.random()*2))%3);
  return pattern;
}
const maxTrainingTier=19;
function practiceRules(tier,wave,assisted){
  const difficulty=tier*.72+wave;
  const reaction=650+(1500-315*wave)*Math.pow(.89,tier);
  return {
    blocks:4+wave+Math.min(tier,3),
    window:reaction*(assisted?1.65:1),
    speed:1.6+difficulty*.47,
    drift:Math.min(.77,.15+difficulty*.17)*(assisted?.4:1),
    decoys:wave+Math.min(tier,2)
  };
}
