// Puzzle rules are pure so the on-screen droid can always suggest a legal move.
const ringLinks=[[0,1],[1,2],[2]];
function turnRings(rings,lever){
  return rings.map((v,i)=>v+Number(ringLinks[lever].includes(i)));
}
function ringSolution(rings,stops=4){
  const sequence=[];
  let state=rings.slice();
  for(let i=0;i<3;i++){
    while(state[i]%stops){sequence.push(i);state=turnRings(state,i)}
  }
  return sequence;
}
function scrambleRings(stops=4){
  // Reject positions with short solutions. The fallback takes three full turns minus three moves.
  for(let tries=0;tries<50;tries++){
    const rings=Array.from({length:3},()=>1+Math.floor(Math.random()*(stops-1)));
    if(ringSolution(rings,stops).length>=2*stops-2)return rings;
  }
  return [1,2,2];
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
