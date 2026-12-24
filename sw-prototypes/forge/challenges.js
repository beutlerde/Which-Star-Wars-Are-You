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
  const reaction=735+(1040-235*wave)*Math.pow(.868,tier);
  return {
    blocks:5+wave+Math.min(tier,4),
    open:assisted?.09:Math.min(.53,.18+.078*wave+.014*tier),
    perfect:assisted?.56:Math.min(.82,.67+.036*wave+.006*tier),
    rest:Math.max(145,405-tier*11-wave*59),
    window:reaction*(assisted?1.65:1),
    speed:1.6+difficulty*.47,
    drift:Math.min(.77,.15+difficulty*.17)*(assisted?.4:1),
    decoys:wave+Math.min(tier,2)
  };
}

// The rescue and both renderers follow one pausable clock. Keep each rock solid
// and at full size until it has cleared the scout and travelled out of frame.
function forceLift(ms,index,quiet=false){
  const smooth=(a,b)=>{
    const u=Math.max(0,Math.min(1,(ms-a)/(b-a)));
    return u*u*(3-2*u);
  };
  const weight=[1.32,1.22,1.32][index];
  if(quiet)return {x:0,y:0,roll:0,glow:1,alpha:1-smooth(170,830),done:ms>=850};
  const rise=smooth(540,2110),float=smooth(1500,2260)*(1-smooth(2620,3410));
  const send=smooth(2530,4380),side=index===0?-1:1;
  const shake=smooth(0,360)*(1-smooth(490,1650));
  return {
    x:side*(rise*(index===1?.58:.67)+send*5.4)+.042*shake*Math.sin(ms*.055),
    y:weight*rise+.065*float*Math.sin((ms-1910)*.006)+.029*shake*Math.cos(ms*.037)
      +.87*Math.sin(send*Math.PI)-.49*send,
    roll:side*(rise*.26+send*.84)+.026*Math.sin(ms*.019)*shake,
    glow:smooth(0,650)*(1-smooth(3000,4230)),alpha:1-smooth(3730,4320),done:ms>=4380
  };
}

// A phone call is enough to carry a preset note. Keep this order stable across
// releases. Three phrase choices and one typo check, never a password.
const dadPhrases=[
  ['I’m proud of you.', 'I love you, buddy.', 'I miss you, kiddo.', 'You did it!', 'What a brave heart!', 'You make me smile.', 'Way to go, Jedi!', 'I believe in you.', 'I’m cheering for you.', 'My favorite Jedi!'],
  ['You kept trying.', 'You helped a friend.', 'You chose kindness.', 'You faced your fears.', 'You found your balance.', 'You listened to the Force.', 'You built your own saber.', 'You finished the trials.', 'You saved the day.', 'You found your calm.'],
  ['I’m always on your team.', 'Big hug from Dad.', 'Tell me all about it soon!', 'I wish I was there.', 'I can’t wait to see you!', 'I’m with you, even far away.', 'I love you so much.', 'Let’s train together soon.', 'May the Force be with you.', 'You’re my hero.']
];
function dadCode(a,b,c){
  return ''+a+b+c+((a*3+b*7+c+4)%10);
}
function readDadCode(code){
  if(!/^\d{4}$/.test(code)||dadCode(...Array.from(code,Number))!==code)return '';
  return dadPhrases.map((choices,i)=>choices[code[i]]).join(' ');
}

// Only resume a checkpoint earned in the guided training sequence.
function pendingLesson(memory){
  return ['balance','handstand','oath'].includes(memory?.lesson)?memory.lesson:null;
}
