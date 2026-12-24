// Custom notes travel in the fragment of an explicitly shared link. Fragments
// are readable by anyone with the URL, and are never sent to the static host.
const familyMessage=(()=>{
  const key='sw_jedi_delivery_v1',form=$('dad-form'),modal=$('dad-dialog'),note=$('dad-note');
  let pending='',draft='';
  try{pending=sessionStorage.getItem(key)||localStorage.getItem(key)||''}catch{}
  function remember(text,device=false){
    pending=text;
    try{
      sessionStorage.setItem(key,text);
      if(device)localStorage.setItem(key,text);
    }catch{}
  }
  function consume(){
    const message=pending;pending='';
    try{
      sessionStorage.removeItem(key);
      if(localStorage.getItem(key)===message)localStorage.removeItem(key);
    }catch{}
    return message;
  }
  function route(input){
    if(!input.startsWith('gift='))return input;
    try{
      const raw=input.slice(5);
      if(raw.length>750)throw Error();
      const bytes=Uint8Array.from(atob(raw.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
      const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes).trim();
      if(!text||text.length>92)throw Error();
      remember(text);
      notify('A message is waiting for your knighting.');
    }catch{notify('That message link is incomplete. Ask Dad to resend it.')}
    try{history.replaceState(null,'','#ceremony')}catch{}
    return 'ceremony';
  }
  function link(){
    const bytes=new TextEncoder().encode(note.value.trim());
    const payload=btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    const base=location.protocol==='file:'?'https://saber-forge.kenectchatgp-1599.chatgpt.site/':location.href.split('#')[0];
    return base+'#gift='+payload;
  }
  function reset(){
    $('dad-output').hidden=true;$('dad-status').textContent='';
    $('make-link').disabled=$('leave-here').disabled=!note.value.trim();
    $('note-size').textContent=note.value.length+' / 92';
  }
  const modes=$('dad-modes').children;
  const selectors=dadPhrases.map((lines,i)=>{
    const select=document.createElement('select');
    select.setAttribute('aria-label',['Greeting','Milestone','Sign off'][i]);
    lines.forEach((text,n)=>select.add(new Option(text,n)));
    $('phrase-picks').append(select);
    select.onchange=updateDigits;
    return select;
  });
  function updateDigits(){
    $('dad-digits').textContent=dadCode(...selectors.map(el=>Number(el.value)));
  }
  function changeMode(mode){
    for(const btn of modes)btn.setAttribute('aria-pressed',btn.dataset.mode===mode);
    form.hidden=mode!=='link';
    $('dad-send').hidden=mode!=='send';
    $('dad-receive').hidden=mode!=='receive';
    $('pin-error').textContent='';
  }
  for(const btn of modes)btn.onclick=()=>changeMode(btn.dataset.mode);
  $('dad-receive').onsubmit=e=>{
    e.preventDefault();
    const text=readDadCode($('dad-pin').value.trim());
    if(!text){$('pin-error').textContent='Check the four numbers with Dad and try again.';return}
    remember(text,true);close();
    if(location.hash==='#oath')$('words').textContent='Your surprise from Dad is ready. Make your promise to open it.';
    notify('Your surprise is ready for your knighting.');
  };
  function open(mode='send'){
    note.value=draft;reset();$('dad-pin').value='';updateDigits();changeMode(mode);modal.showModal();
    if(mode==='receive')$('dad-pin').focus();
  }
  function close(){
    draft=note.value;modal.close();
    if(location.hash==='#dad')location.hash='ceremony';
  }
  $('close-dad').onclick=close;
  modal.oncancel=e=>{e.preventDefault();close()};
  note.oninput=reset;
  form.onsubmit=e=>{
    e.preventDefault();
    if(!note.value.trim())return;
    $('dad-link').value=link();$('dad-output').hidden=false;
    $('dad-share').hidden=!navigator.share;
    $('dad-status').textContent=navigator.share?'Use Share link to send via Messages or AirDrop. Or copy the link and text it to him.':'Tap Copy link, then paste it into a message for him.';
  };
  $('dad-copy').onclick=async()=>{
    try{
      await navigator.clipboard.writeText($('dad-link').value);
      $('dad-status').textContent='Copied. Paste the link into a message for him.';
    }catch{
      $('dad-link').focus();$('dad-link').select();
      $('dad-status').textContent='Select and copy the link above.';
    }
  };
  $('dad-share').onclick=async()=>{
    try{await navigator.share({title:'Your Jedi ceremony',url:$('dad-link').value})}
    catch(e){if(e.name!=='AbortError')$('dad-status').textContent='Use Copy link to share instead.'}
  };
  $('leave-here').onclick=()=>{
    remember(note.value.trim(),true);close();notify('Your note is ready for the next knighting on this device.');
  };
  return {open,route,consume,waiting:()=>!!pending};
})();
