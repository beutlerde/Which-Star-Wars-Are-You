// Each device keeps a different bearer token. The content key only travels
// in the invitation fragment, which browsers omit from HTTP requests.
const squadron=(()=>{
  const slot='sw_squadron_v1',dialog=$('squad-link'),body=$('squad-body');
  const enc=new TextEncoder(),token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
  let link,packet,invite,recorder,onLaunch,notice,polling=false,url,version=0;
  try{link=JSON.parse(localStorage.getItem(slot))}catch{}
  const bin=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  function b64(bytes){
    let raw='';
    for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(raw);
  }
  async function seal(data,id,decrypt=false){
    const key=await crypto.subtle.importKey('raw',Uint8Array.from(link.key.match(/../g),v=>parseInt(v,16)),'AES-GCM',false,['encrypt','decrypt']);
    const iv=decrypt?bin(data.slice(0,16)):crypto.getRandomValues(new Uint8Array(12));
    const opts={name:'AES-GCM',iv,additionalData:enc.encode(id)};
    if(decrypt)return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(opts,key,bin(data.slice(16)))));
    return b64(iv)+b64(new Uint8Array(await crypto.subtle.encrypt(opts,key,enc.encode(JSON.stringify(data)))));
  }
  async function api(action,values={}){
    const response=await fetch('/api/squadron',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action,token:link?.token,...values}),signal:AbortSignal.timeout(12000)});
    if(response.status===403)throw Error('Pairing expired or disconnected. Ask Dad for a fresh invite.');
    if(response.status===409)throw Error('That mission was already claimed or replaced.');
    if(!response.ok)throw Error('No connection. Please try again.');
    return response.json();
  }
  function save(value){
    if(value)localStorage.setItem(slot,JSON.stringify(value));else localStorage.removeItem(slot);
    link=value;
  }
  function el(tag,text='',parent=body){
    const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
  }
  function clean(){
    version++;
    if(recorder?.state==='recording')recorder.stop();
    if(url)URL.revokeObjectURL(url);
    for(const a of body.querySelectorAll('audio'))a.pause();
    body.replaceChildren();$('squad-error').textContent='';
  }
  function error(e){$('squad-error').textContent=e.message||'Could not connect. Try again.'}
  function button(text,fn,main=false){
    const b=el('button',text);b.className=main?'primary':'outline';
    b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){error(e)}finally{b.disabled=false}};
    return b;
  }
  function select(name,choices){
    const label=el('label',name),v=el('select','',label);
    choices.forEach(([value,name])=>el('option',name,v).value=value);
    return v;
  }
  function disconnect(){
    button('Disconnect device',async()=>{
      if(!confirm('Delete this pairing and any waiting mission?'))return;
      try{await api('unlink')}catch(e){if(!e.message.includes('disconnected'))throw e}
      save(null);packet=invite=null;notice?.(false);open();
    });
  }
  function invitation(){
    clean();el('p','Send this private link to his device. Open it in the browser he uses for the game. It works once and expires in 24 hours.');
    const field=el('input');field.readOnly=true;field.setAttribute('aria-label','Private invitation');field.value=invite;
    button('Share invitation',async()=>{
      if(navigator.share)await navigator.share({title:"Dad’s Squadron",url:invite});
      else{field.select();await navigator.clipboard.writeText(invite);$('squad-error').textContent='Copied'}
    },true);
    button('Check pairing',open);disconnect();
  }
  async function create(){
    const admin=link||{role:'dad',token:token(),key:token()};
    const code=token();save(admin);
    await api('invite',{invite:code});
    invite=location.origin+location.pathname+'#pair='+code+'.'+admin.key;
    invitation();
  }
  function join(parts){
    if(link){el('p','This browser is already connected. Use the other device to open this invitation.');return}
    el('p','Join Dad’s Squadron? Only accept a link you received from Dad. He can send missions and see when you complete them.');
    button('Join squadron',async()=>{
      const pilot={role:'pilot',key:parts[2],token:token()};
      localStorage.setItem(slot+'-test','ok');localStorage.removeItem(slot+'-test');
      await api('join',{invite:parts[1],token:pilot.token});
      save(pilot);history.replaceState(null,'','#academy');await open();
    },true);
  }
  async function poll(){
    if(!link||link.role!=='pilot'||polling)return;
    const current=link;
    polling=true;
    try{
      const data=await api('read');
      if(link!==current)return;
      if(data.packet&&data.mission!==packet?.id){
        const payload=await seal(data.packet,data.mission,true);
        if(!['city','desert'].includes(payload.world)||typeof payload.note!=='string')throw Error('Unreadable transmission.');
        packet={...payload,id:data.mission,craft:readStarship(payload.craft)};
      }else if(!data.packet)packet=null;
      notice?.(!!packet);
    }finally{polling=false}
  }
  function recording(onClip){
    if(!window.MediaRecorder||!navigator.mediaDevices?.getUserMedia)return;
    const session=version,record=button('Record a greeting · 10s',async()=>{
      if(recorder?.state==='recording'){recorder.stop();return}
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      const close=()=>stream.getTracks().forEach(track=>track.stop());
      if(session!==version){close();return}
      try{
        const r=new MediaRecorder(stream,{audioBitsPerSecond:32000}),chunks=[];
        recorder=r;
        r.ondataavailable=e=>chunks.push(e.data);
        r.onstop=async()=>{
          close();if(session!==version)return;
          const blob=new Blob(chunks,{type:r.mimeType});
          record.textContent='Record again';
          if(blob.size>218000){error(Error('Clip too large. Record a shorter greeting.'));return}
          if(url)URL.revokeObjectURL(url);
          sample.hidden=false;sample.src=url=URL.createObjectURL(blob);
          onClip({audio:b64(new Uint8Array(await blob.arrayBuffer())),type:r.mimeType});
        };
        r.start();record.textContent='Stop recording';setTimeout(()=>{if(r.state==='recording')r.stop()},10000);
      }catch(e){close();throw e}
    });
    const sample=el('audio');sample.controls=true;sample.hidden=true;
  }
  function compose(status){
    el('p',status.claimed?'Mission completed!':status.mission?'One mission is waiting on his device.':'Connected. Send him his first flight.');
    const world=select('Destination',[['city','Coruscant pursuit'],['desert','Tatooine canyon']]);
    const goal=select('Challenge',[['finish','Finish the mission'],['credits','Collect 30 credits'],['time','Beat my best time']]);
    const note=el('textarea');note.placeholder='A message from Dad';note.maxLength=320;note.setAttribute('aria-label','Message');
    const ships=[{name:hullCatalog[hangarData.craft.hull][0]+' · current build',craft:hangarData.craft},...hangarData.fleet];
    const ship=select('Wingman and ship gift',[...ships.map((item,i)=>[i,item.name]),['none','No ship']]);
    const reward=select('Bonus credits',[0,10,25,50,100].map(n=>[n,n+' CR']));
    let clip;
    recording(v=>clip=v);
    button('Send transmission',async()=>{
      if(recorder?.state==='recording')throw Error('Stop the recording before sending.');
      if(status.mission&&!status.claimed&&!confirm('Replace his unfinished mission?'))return;
      const time=world.value==='city'?hangarData.city.best:hangarData.academy.best;
      if(goal.value==='time'&&!time)throw Error('Complete a time trial on this planet first.');
      const mission=token(),data={world:world.value,goal:goal.value,time,note:note.value,clip,reward:+reward.value,craft:ships[ship.value]?.craft};
      const packet=await seal(data,mission);
      await api('send',{packet,mission});clean();el('p','Sent! He’ll see your transmission when his Academy is online.');button('Check status',open);
    },true);
    disconnect();
  }
  function inbox(){
    if(!packet){el('p','Paired with Dad. No new mission yet.');button('Check for missions',open);disconnect();return}
    const m=packet;
    el('h3',m.world==='city'?'Coruscant pursuit':'Tatooine canyon');
    if(m.note)el('blockquote',m.note);
    if(m.clip&&/^audio\/(mp4|webm|ogg)/.test(m.clip.type)){
      const a=el('audio');a.controls=true;a.src=url=URL.createObjectURL(new Blob([bin(m.clip.audio)],{type:m.clip.type}));
    }
    el('p',m.goal==='time'?'Finish in under '+Number(m.time).toFixed(1)+' seconds.':m.goal==='credits'?'Finish with 30 credits.':'Reach the finish.');
    if(m.craft){
      const pic=el('img');pic.src=asset('art/yard-hull'+m.craft.hull+'.webp');pic.alt='';
      el('p','Dad’s '+hullCatalog[m.craft.hull][0]+' will fly beside you. Finish to keep his build.');
    }
    button('Fly with Dad'+(m.reward?' · +'+m.reward+' CR':''),()=>{dialog.close();onLaunch(m)},true);
    disconnect();
  }
  async function open(){
    clean();if(!dialog.open)dialog.showModal();
    const session=version;
    if(location.protocol==='file:'){el('p','Open the online Academy to link two devices.');return}
    const parts=location.hash.match(/^#pair=([a-f0-9]{64})\.([a-f0-9]{64})$/);
    if(parts){join(parts);return}
    if(!link){
      el('p','Pair once from Dad’s device. He can accept from anywhere. Use the same browser each time. Your encrypted message stays online until he claims it, you replace it, or you disconnect.');
      button('Create private invitation',create,true);return;
    }
    el('p','Checking transmissions…');
    try{
      if(link.role==='dad'){
        const status=await api('status');if(session!==version)return;clean();
        if(status.paired)compose(status);
        else{el('p','Waiting for his device. New invites replace earlier ones.');if(invite)button('Show invitation',invitation);button('New invitation',create);button('Check again',open);disconnect()}
      }else{await poll();if(session!==version)return;clean();inbox()}
    }catch(e){if(session!==version)return;clean();error(e);button('Retry',open);disconnect();
      if(link.role==='dad')button('Renew invitation',create)}
  }
  async function claim(m,s){
    if(!m)return '';
    if(m.goal==='credits'&&s.credits<30||m.goal==='time'&&s.elapsed>=m.time)return 'Try again for Dad’s bonus.';
    try{await api('claim',{mission:m.id})}catch(e){return e.message.includes('already')?'Mission already claimed or replaced.':'Mission pending. Reconnect and fly again.'}
    packet=null;notice?.(false);
    const bonus=[10,25,50,100].includes(m.reward)?m.reward:0;
    journeyAccount.award(0,bonus);
    let result='Dad’s mission complete! +'+bonus+' CR';
    if(m.craft){
      const craft={...m.craft,special:0};
      if(hangarData.fleet.length<24){
        hangarData.fleet.unshift({craft,name:'Dad’s '+hullCatalog[craft.hull][0]});
        result+=' · Ship saved';
      }else{hangarData.gift=craft;result+=' · Free a fleet slot for your gift'}
      persistHangar();
    }
    return result;
  }
  $('squad-close').onclick=()=>dialog.close();
  dialog.onclose=()=>{clean();if(/^#(pair=|squadron)/.test(location.hash))history.replaceState(null,'','#academy')};
  function check(){if(!document.hidden&&!dialog.open)poll().catch(()=>{})}
  setInterval(check,20000);document.addEventListener('visibilitychange',check);
  return {open,claim,attach(fn,cb){onLaunch=fn;notice=cb;notice(!!packet);check()}};
})();
