// One local Jedi profile shared across builds. Changing a chassis doesn't spend or reset rewards.
const scoutNames=['Tavi','Luma','Ruzo'];
const scoutRoles=['Cave scout','Night tracker','Desert pilot'];
const wardrobe={
  Robes:[
    ['Temple',1,0,'#dabc92'],['Sandstone',1,0,'#ae744b'],['Forest',1,0,'#506d54'],['Midnight',2,35,'#304672'],
    ['Ember',4,55,'#98392b'],['Guardian',7,80,'#242235'],['Sun guard',10,95,'#ecac38'],['Master',16,140,'#eee9df']],
  Pants:[['Tunic brown',1,0,'#684634'],['Slate',1,0,'#3a465c'],['Moss',1,0,'#364939'],['Shadow',2,20,'#151e2c'],['Canvas',3,25,'#dcc297'],['Wine',5,30,'#652e3f']],
  Hair:[['Padawan',1,0],['Windswept',2,25],['Coils',3,35],['High bun',5,60],['Pilot',8,80],['Crest',12,110]],
  Face:[['Warm',1,0,'#ca8150'],['Fair',1,0,'#f9cc9d'],['Honey',1,0,'#e2a46a'],['Bronze',1,0,'#9b583a'],['Deep',1,0,'#663c33'],['Olive',1,0,'#c09468']],
  Color:[['Chestnut',1,0,'#5b301d'],['Black',1,0,'#231b1d'],['Golden',1,0,'#e0a947'],['Ginger',1,0,'#ae4827'],['Ash',1,0,'#92725a'],['Silver',6,40,'#d7d8dc']],
  Crew:[
    ['Solo',1,0,'','Your droid is with you.'],
    ['Grogu',2,30,'grogu','A wider landing zone for each Force lift.'],
    ['Clone trooper',3,40,'clone','One extra shield in each saber wave.'],
    ['Stormtrooper',4,50,'storm','Five extra credits per saber wave.'],
    ['Mandalorian',6,85,'mando','More time to block incoming lights.'],
    ['Boba Fett',9,100,'boba','Ten extra credits for balancing a boulder.'],
    ['Yoda',13,150,'yoda','More time to study each memory pattern.']]
};
function jediLevel(xp){return 1+Math.min(19,Math.floor(xp/100))}
function trialRules(level){
  const step=level-1;
  return {extra:Math.floor(step/4),beat:1-step*.018,sway:1+step*.043,
    band:1-step*.025,stops:4+Math.floor(step/4),hold:3+step*.2};
}
function makeJourneyProfile(storage){
  const key='sw_ceremony_profile_v1';
  let data;
  try{data=JSON.parse(storage?.getItem(key))}catch{}
  const valid=n=>Number.isSafeInteger(n)&&n>=0;
  const profile={xp:valid(data?.xp)?data.xp:0,credits:valid(data?.credits)?data.credits:0,
    scout:scoutNames[data?.scout]?Number(data.scout):0,owned:[],shipParts:Array.isArray(data?.shipParts)?[...new Set(data.shipParts.filter(n=>valid(n)&&n>0&&n<=14))]:[],look:{},closet:[]};
  const owns=(k,i)=>!!wardrobe[k]?.[i]&&(!wardrobe[k][i][2]||profile.owned.includes(k+i));
  const clean=look=>Object.fromEntries(Object.keys(wardrobe).map(k=>[k,valid(look?.[k])&&owns(k,look[k])?look[k]:0]));
  for(const [k,list] of Object.entries(wardrobe))list.forEach((item,i)=>{
    if(item[1]<=jediLevel(profile.xp)&&Array.isArray(data?.owned)&&data.owned.includes(k+i))profile.owned.push(k+i);
  });
  profile.look=clean(data?.look);
  if(Array.isArray(data?.closet))profile.closet=data.closet.slice(0,6).map(clean);
  function save(){
    try{storage.setItem(key,JSON.stringify(profile));return true}
    catch{if(typeof notify==='function')notify('Storage unavailable. Rewards last for this visit.');return false}
  }
  function award(xp,credits){
    const before=jediLevel(profile.xp);
    profile.xp+=xp;profile.credits+=credits;save();
    return jediLevel(profile.xp)>before;
  }
  function equip(k,i,buy=false){
    const item=wardrobe[k]?.[i];
    if(!item||item[1]>jediLevel(profile.xp))return false;
    if(!owns(k,i)){
      if(!buy||profile.credits<item[2])return false;
      profile.credits-=item[2];profile.owned.push(k+i);
    }
    profile.look[k]=i;save();return true;
  }
  return {profile,save,equip,owns,award,get level(){return jediLevel(profile.xp)}};
}
const journeyAccount=makeJourneyProfile((()=>{try{return localStorage}catch{return null}})());
const hero=journeyAccount.profile;
