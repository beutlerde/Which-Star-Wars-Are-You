// Store bearer-token digests and opaque, device-encrypted transmissions only.
const reply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
const deny=()=>reply({error:'Link expired or disconnected.'},403);
const valid=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
async function digest(s){
  const a=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));
  return Array.from(new Uint8Array(a),v=>v.toString(16).padStart(2,'0')).join('');
}
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname!=='/api/squadron'){
    if(env.ASSETS)return env.ASSETS.fetch(request);
    return new Response('Not found',{status:404});
  }
  if(request.method!=='POST'||request.headers.get('origin')!==url.origin||
    request.headers.get('content-type')!=='application/json')return deny();
  if(+request.headers.get('content-length')>420000)return reply({},413);
  try{
    const raw=await request.text();
    if(raw.length>420000)return reply({},413);
    const {action,token,invite,mission,packet}=JSON.parse(raw);
    if(!valid(token))return deny();
    const key=await digest(token),now=Date.now(),db=env.DB;
    const row=(sql,...values)=>db.prepare(sql).bind(...values).first();
    if(action==='invite'&&valid(invite)){
      await db.prepare('DELETE FROM squadron WHERE pilot IS NULL AND expires < ?').bind(now).run();
      const expires=now+86400000;
      const ok=await row('INSERT INTO squadron(parent,invite,expires) VALUES(?,?,?) ON CONFLICT(parent) DO UPDATE SET invite=excluded.invite,expires=excluded.expires WHERE pilot IS NULL RETURNING expires',key,await digest(invite),expires);
      return ok?reply(ok):deny();
    }
    if(action==='join'&&valid(invite)){
      const ok=await row('UPDATE squadron SET pilot=?,invite=NULL WHERE invite=? AND pilot IS NULL AND expires>? RETURNING expires',key,await digest(invite),now);
      return ok?reply({paired:true}):deny();
    }
    if(action==='status'){
      const data=await row('SELECT pilot IS NOT NULL AS paired,expires,mission,claimed FROM squadron WHERE parent=?',key);
      return data?reply(data):deny();
    }
    if(action==='send'&&valid(mission)&&typeof packet==='string'&&packet.length<410000){
      const ok=await row('UPDATE squadron SET packet=?,mission=?,claimed=0 WHERE parent=? AND pilot IS NOT NULL RETURNING mission',packet,mission,key);
      return ok?reply(ok):deny();
    }
    if(action==='read'){
      const data=await row('SELECT packet,mission,claimed FROM squadron WHERE pilot=?',key);
      return data?reply(data):deny();
    }
    if(action==='claim'&&valid(mission)){
      const ok=await row('UPDATE squadron SET claimed=1,packet=NULL WHERE pilot=? AND mission=? AND claimed=0 RETURNING claimed',key,mission);
      return ok?reply(ok):reply({error:'Mission already collected or replaced.'},409);
    }
    if(action==='unlink'){
      await db.prepare('DELETE FROM squadron WHERE pilot=? OR parent=?').bind(key,key).run();
      return reply({ok:true});
    }
    return deny();
  }catch{return reply({error:'Squadron unavailable. Try again.'},503)}
 }
};
