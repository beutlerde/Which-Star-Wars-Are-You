// Dimensions use the same local units for independent part previews and the assembled droid.
const droidKits=[
  // head, optics, comms, finish, shell, trim, neck height, head scale
  [0,0,5,4,'#eeefed','#154db8',.688,1],
  [1,2,1,1,'#353f4b','#8795a1',.613,.74],
  [2,2,2,4,'#f2e7cf','#a23530',.688,.91],
  [3,3,3,5,'#333844','#707b8a',.893,.78],
  [4,4,4,4,'#e5dbc5','#6b7252',.688,.815],
  [5,5,5,4,'#f2e7cf','#bd7929',.688,.993],
  [6,6,5,3,'#e1a345','#734721',1.323,.33],
  [7,7,5,16,'#d9bc90','#956135',1.081,.419],
  [8,8,5,18,'#c96021','#fff2c9',1.022,.71],
  [9,9,5,21,'#858078','#60564a',-.154,1],
  [10,10,5,12,'#393d47','#1e242c',-.131,1],
  [11,11,5,5,'#22252a','#343b43',1.035,.344],
  [1,8,1,4,'#e9e4db','#eb6909',.613,.76],
  [2,15,0,4,'#ddd4bf','#d25d0d',.515,1],
  [12,17,5,21,'#777d80','#494949',.989,.461],
  [16,14,5,9,'#bc5b30','#753920',1,.488],
  [13,12,5,4,'#ebe5d7','#c9391e',.84,1.11],
  [14,13,5,4,'#d9d8c4','#286f53',.991,.896],
  [4,5,5,21,'#b5bec3','#858585',.94,.577],
  [15,15,0,1,'#3d4145','#6b6d6c',.48,1.07],
  [18,18,5,1,'#4d5e72','#253546',.778,.345],
  [20,19,5,9,'#92583c','#c58558',.849,.526],
  [7,7,5,4,'#dac299','#a92d1e',1.081,.419],
  [19,16,5,21,'#9eb5bf','#536577',1.075,.408],
  [2,0,0,4,'#e2e1d9','#b6261b',.688,1],
  [15,17,2,5,'#292c36','#991b22',.572,.641],
  [17,14,5,5,'#20232c','#343846',1.013,.507],
  [15,2,1,1,'#282c36','#4c5057',.48,1],
  [9,10,3,1,'#353c44','#50555e',-.154,1],
  [6,6,5,6,'#bc2926','#7f1814',1.323,.33],
  [1,3,5,4,'#eeefe4','#699b0f',.688,1]
];
// z and y of the sensor face, y of the communications socket.
const droidMounts=[[.918,.58,.868],[.891,.58,.878],[.817,.58,.954],[.776,.58,.984],[.785,.58,1],[.842,.58,.984],
  [.724,1.001,1.617],[.867,1.189,1.374],[.47,.49,1.276],[.866,.55,1.046],[1.271,.344,.812],[.768,.944,1.68],
  [.526,.902,1.636],[.601,.49,.887],[.796,.558,1.09],[1.016,.568,.963],[.695,1.108,1.586],[.746,.94,1.579],
  [1.274,.762,1.064],[.689,1.075,1.563],[1.483,.715,1.25]];

// A design snapshot excludes the pilot, droid identity, personality and journey.
// Capture kit paint flags too, so the *next* chassis swap respects custom colors.
function droidDesign(bot){
  const {body,head,optic,gear,finish,voice,shell,stripe,light,shellSet,trimSet}=bot;
  return {body,head,optic,gear,finish,voice,shell,stripe,light,shellSet,trimSet};
}
function factoryDesign(body,light){
  const [head,optic,gear,finish,shell,stripe]=droidKits[body];
  return droidDesign({body,head,optic,gear,finish,voice:0,shell,stripe,light});
}
function droidEdits(bot){
  const original=droidDesign(bot),past=[],future=[];
  const differs=(a,b)=>Object.keys(a).some(k=>a[k]!==b[k]);
  function record(before,after){
    if(!differs(before,after))return;
    past.push(before);
    if(past.length>80)past.shift();
    future.length=0;
  }
  function move(from,to,current){
    if(!from.length)return;
    to.push(droidDesign(current));
    return from.pop();
  }
  return {original,record,differs,
    undo:current=>move(past,future,current),redo:current=>move(future,past,current),
    get canUndo(){return past.length>0},get canRedo(){return future.length>0}};
}

// Local emitter tips shared by the 3D and fallback workbenches.
const transmitterTips=[[.765,0],[.765,0],[.269,.192],[.22,0],[.52,.21],[.25,0]];

function droidScale(bot){
  const kit=droidKits[bot.body];
  if(bot.head===kit[0])return kit[7];
  const taller=[6,7,11,12,16,17,18,19,20].includes(bot.head);
  return Math.min(kit[7]*(taller?.91:1.065),taller?.734:1.04);
}
function droidSpan(bot,mini){
  return mini?4.9:bot.body===10?4.08:[9,28].includes(bot.body)?4.88:5.49;
}
function droidLift(body){
  return [9,28].includes(body)?.398:body===10?.217:body===13?.09:0;
}

function createDroidModel(canvas,invalidate,passenger){
  const T=THREE;
  const context=canvas?.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!context&&!passenger)return createFlatDroid(canvas,null,invalidate);
  const engine=context&&new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  if(engine){
    engine.setPixelRatio(Math.min(2,devicePixelRatio||1));
    engine.toneMapping=T.ACESFilmicToneMapping;
    engine.toneMappingExposure=1.15;
  }
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.1,70);
  camera.position.set(0,.36,10);
  camera.lookAt(0,0,0);
  if(engine)lightWorkshop(T,scene,engine);
  scene.add(new T.HemisphereLight(0xe0efff,0xa58276,.85));
  const rim=new T.DirectionalLight(0xffc292,2.2);
  rim.position.set(-3,3,-4);scene.add(rim);

  const grain=machiningLines(T);
  const paint=(color,roughness=.34,metalness=.46)=>new T.MeshStandardMaterial({color,roughness,metalness,bumpMap:grain,bumpScale:.008});
  const lit=color=>new T.MeshBasicMaterial({color,toneMapped:false});
  const shell=paint(0xf4e8cf,.29,.38),color=paint(0xef6217,.28,.44),trim=paint(0xc3c9d4,.29,.92);
  const metal=paint(0x697780,.28,.89),joint=paint(0x303942,.35,.8),rubber=paint(0x17212b,.59,.18);
  const glass=paint(0x030713,.115,.57),black=paint(0x050a11,.5,.23),brass=paint(0xc78640,.31,.85);
  const led=lit(0x45c5ff),white=lit(0xe9ffff),amber=lit(0xffac45);
  const both=[-1,1],pi=Math.PI;
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
  }
  function add(g,geo,mat,x,y,z){
    const m=new T.Mesh(geo,mat);g.add(m);m.position.set(x,y,z);return m;
  }
  // A rounded box with planar centers. Project only the vertices beyond
  // the inset rectangle onto a sphere to maintain a continuous bevel.
  function box(g,x,y,z,w,h,d,r,mat){
    r=Math.min(r,w*.499,h*.499,d*.499);
    if(!r)return add(g,new T.BoxGeometry(w,h,d),mat,x,y,z);
    const n=r>.1?8:4;
    const geo=new T.BoxGeometry(1,1,1,n,n,n);
    const a=geo.attributes.position,b=geo.attributes.normal;
    const core=new T.Vector3(),off=new T.Vector3();
    for(let k=0;k<a.count;k++){
      off.fromBufferAttribute(a,k);
      core.set(Math.sign(off.x)*(w*.5-r),Math.sign(off.y)*(h*.5-r),Math.sign(off.z)*(d*.5-r));
      // Split each face across its flat span, preserving accurate corner radii.
      for(const axis of ['x','y','z'])off[axis]=Math.sign(off[axis])*Math.max(0,Math.abs(off[axis])*2-2/n);
      off.normalize();
      b.setXYZ(k,off.x,off.y,off.z);
      core.addScaledVector(off,r);
      a.setXYZ(k,core.x,core.y,core.z);
    }
    return add(g,geo,mat,x,y,z);
  }
  function can(g,x,y,z,r,h,mat,axis='y',r2=r,n=36){
    const m=add(g,new T.CylinderGeometry(r,r2,h,n),mat,x,y,z);
    if(axis==='z')m.rotation.x=pi/2;
    if(axis==='x')m.rotation.z=-pi/2;
    return m;
  }
  function ball(g,x,y,z,w,h,d,mat){
    const m=add(g,new T.SphereGeometry(1,32,20),mat,x,y,z);
    m.scale.set(w,h,d);return m;
  }
  function ring(g,x,y,z,r,tube,mat,axis='z'){
    const m=add(g,new T.TorusGeometry(r,tube,10,44),mat,x,y,z);
    if(axis==='x')m.rotation.y=pi/2;
    if(axis==='y')m.rotation.x=pi/2;
    return m;
  }
  function stud(g,x,y,z,r=.033){
    can(g,x,y,z,r*1.24,.016,black,'z',r*1.24,12);
    can(g,x,y,z+.01,r,.018,trim,'z',r,8);
    box(g,x,y,z+.021,r*1.44,.009,.008,0,black).rotation.z=.6;
  }
  function vent(g,x,y,z,count,w,step){
    for(let j=0;j<count;j++)box(g,x,y+(j-(count-1)/2)*step,z,w,.032,.021,.008,black);
  }
  const alloy=paint(0xb5bdc4,.33,.88),copper=paint(0xb86f39,.36,.82);
  const red=lit(0xff503a),blue=paint(0x092447,.17,.65);
  const tau=2*pi;
  function around(g,a,y,r){
    const station=group(g,Math.sin(a)*r,y,Math.cos(a)*r);
    station.rotation.y=a;return station;
  }
  function band(g,y,r,h,mat,n=64){return can(g,0,y,0,r,h,mat,'y',r,n)}
  function panel(g,a,y,r,w,h,mat){
    const seat=around(g,a,y,r);
    box(seat,0,0,0,w+.022,h+.022,.042,.012,rubber);
    box(seat,0,0,.019,w,h,.045,.018,mat);
    return seat;
  }
  function cable(g,pts,t,mat){
    const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    add(g,new T.TubeGeometry(curve,22,t,8,false),mat,0,0,0);
  }
  // Concentric iris, lens hood, retaining bolts and a glass dome catch the softboxes.
  function lens(g,x,y,z,r,kind=0){
    const m=group(g,x,y,z);m.scale.setScalar(r);
    can(m,0,0,.02,1,.57,joint,'z',.96);
    can(m,0,0,.27,.94,.21,alloy,'z');
    can(m,0,0,.38,.87,.2,black,'z');
    ring(m,0,0,.472,.83,.043,kind===2?brass:metal);
    ring(m,0,0,.483,.711,.021,kind===1?led:trim);
    ball(m,0,0,.46,.67,.67,.29,kind===1?blue:glass);
    if(!kind)ball(m,.04,-.035,.741,.105,.105,.029,led);
    if(kind===2)ball(m,0,0,.737,.24,.24,.04,led);
    ball(m,-.215,.272,.715,.125,.054,.015,white).rotation.z=.36;
    for(let j=0;j<6;j++)can(m,Math.sin(j*pi/3)*.932,Math.cos(j*pi/3)*.932,.38,.045,.024,black,'z',.045,6);
  }
  // The sensor pack is removable, independent of the shell underneath.
  function optic(g,v){
    if(v>=6)return customOptic(g,v);
    if(v===0||v===3){
      box(g,0,0,-.06,.81,.626,.26,.064,v===0?color:metal);
      box(g,0,.269,.072,.73,.05,.09,.017,trim);
      lens(g,-.065,0,.093,.287,v===3?1:0);
      for(let j=0;j<3;j++)box(g,.287,-.136+j*.112,.08,.087,.062,.023,.008,[led,amber,rubber][j]);
      if(v===3)box(g,-.05,.263,.22,.66,.083,.34,.029,color);
    }else if(v===1||v===4){
      box(g,0,0,-.055,.95,.58,.245,.097,metal);
      for(const s of both)lens(g,s*.235,0,.133,.231,v===1?0:2);
      if(v===4)for(const s of both)box(g,s*.266,.205,.178,.492,.077,.32,.027,color).rotation.z=.19*s;
    }else if(v===2){
      lens(g,0,0,.035,.37,2);
      ring(g,0,0,.021,.377,.041,color);
    }else{
      box(g,0,0,-.025,1.043,.445,.256,.059,metal);
      box(g,0,0,.11,.95,.34,.071,.022,black);
      lens(g,.271,0,.132,.155,1);
      for(let j=0;j<8;j++)box(g,-.38+j*.058,0,.158,.032,.083,.016,0,j<6?led:red);
      box(g,0,.221,.08,1.09,.07,.255,.018,color);
    }
  }
  // The lower bearing is the common mounting point on every neck.
  function head(g,v){
    if(v>=6)return customHead(g,v);
    const R=[1,.94,.94,.89,.97,.9][v];
    for(const [y,r,h,m] of [[.012,.84,.12,rubber],[.093,R,.075,trim],[.172,R-.006,.101,color],[.231,R,.026,joint]])band(g,y,r,h,m);
    if(v===0||v===1){
      const height=v===0?.822:.92;
      const dome=add(g,new T.SphereGeometry(R,64,24,0,tau,0,pi*.5),v===1?metal:alloy,0,.238,0);
      dome.scale.y=height/R;
      // Separate curved metal tiles, with narrow gaps revealing the under-shell.
      for(let j=0;j<12;j++){
        for(const [lat,length] of [[.244,.64],[.919,.616]]){
          const mat=lat<.5?(j%3===1?color:v?shell:trim):(j%4===0?metal:v?trim:shell);
          const tile=add(g,new T.SphereGeometry(R+.017,12,9,j*pi/6+.014,pi/6-.03,lat,length),mat,0,.238,0);
          tile.scale.y=height/R;
        }
      }
      band(g,height+.238,.235,.057,joint);
      band(g,height+.283,.198,.04,color);
      band(g,height+.31,.117,.025,trim);
    }else if(v===2||v===5){
      const n=v===2?56:10,cap=v===2?.631:.83;
      can(g,0,.594,0,cap,.733,shell,'y',R,n);
      can(g,0,.776,0,cap+.045,.16,color,'y',cap+.12,n);
      band(g,.963,cap+.043,.095,metal,n);
      band(g,1.026,cap,.054,alloy,n);
      band(g,1.057,.42,.042,color,n);
      for(let j=1;j<10;j++){
        const f=panel(g,j*tau/10,.51,v===2?.822:.865,.31,.346,j===5?color:alloy);
        f.rotation.order='YXZ';f.rotation.x=v===2?.37:.11;
        vent(f,0,0,.046,4,.23,.06);
      }
    }else{
      const w=v===3?1.764:1.965;
      box(g,0,.582,0,w,.756,1.52,v===3?.132:.31,shell);
      box(g,0,.624,0,w+.038,.266,1.565,.111,color);
      box(g,0,.954,0,w-.11,.103,1.42,.046,metal);
      box(g,0,1.016,0,w-.31,.068,1.082,.033,trim);
      for(let j=-3;j<=3;j++)box(g,j*.126,1.053,0,.063,.021,.695,.008,rubber);
      if(v===4)box(g,0,.877,.791,1.966,.098,.511,.031,alloy);
      for(const s of both){
        can(g,s*w/2,.6,0,.261,.224,joint,'x');
        can(g,s*(w/2+.119),.6,0,.184,.065,brass,'x');
        can(g,s*(w/2+.155),.6,0,.121,.074,metal,'x');
      }
    }
    if(v!==3&&v!==4){
      for(let j=0;j<20;j++){
        const p=around(g,j*pi/10,.169,R);
        box(p,0,0,0,j%4===0?.143:.064,.046,.022,.007,j%4===0?led:rubber);
      }
      const f=around(g,-.93,.459,R-.039);
      lens(f,0,0,0,.16,1);
      const diodes=around(g,.911,.422,R-.041);
      box(diodes,0,0,0,.384,.218,.106,.026,joint);
      for(let j=0;j<4;j++)box(diodes,-.124+j*.082,0,.057,.054,.141,.013,0,[led,led,amber,red][j]);
    }
  }
  function gear(g,v){
    band(g,.045,.139,.133,metal);
    band(g,.119,.121,.055,brass);
    if(v===0||v===1){
      for(let j=0;j<=v;j++){
        const h=j?.39:.606;
        can(g,j*.15,h/2+.115,0,.028,h,metal);
        can(g,j*.15,h+.098,0,.041,.114,trim);
        can(g,j*.15,h+.159,0,.037,.026,red);
      }
    }else if(v===2){
      can(g,0,.25,0,.056,.251,metal);
      const dish=group(g,0,.423,0);dish.rotation.x=.68;
      can(dish,0,0,0,.303,.133,shell,'z',.092);
      ring(dish,0,0,.073,.278,.027,color);
      can(dish,0,0,.138,.034,.193,trim,'z');
      ball(dish,0,0,.246,.046,.046,.05,led);
    }else if(v===3){
      band(g,.219,.157,.138,led);band(g,.303,.178,.052,color);band(g,.349,.118,.045,trim);
    }else if(v===4){
      band(g,.293,.082,.337,trim);band(g,.349,.115,.091,joint);
      box(g,0,.524,0,.405,.235,.24,.033,color);
      lens(g,0,.52,.142,.099);
    }else{
      band(g,.18,.138,.097,alloy);band(g,.25,.104,.061,joint);
    }
  }
  function foot(g,x,y,z,w){
    const f=group(g,x,y,z);
    box(f,0,.084,0,w,.159,1.29,.051,rubber);
    box(f,0,.198,0,w+.02,.143,1.34,.043,metal);
    box(f,0,.37,-.092,w-.04,.295,.92,.047,shell);
    box(f,0,.294,.436,w-.041,.158,.448,.026,shell).rotation.x=.46;
    for(const s of both){
      box(f,s*w*.31,.334,.421,.078,.117,.453,.014,color).rotation.x=.46;
      box(f,s*w*.32,.196,.675,.103,.056,.02,.009,amber);
    }
    vent(f,0,.178,.681,2,w*.34,.047);
  }
  function outriggers(g,s,v){
    const leg=group(g,s*1.258,0,0);
    can(leg,0,.14,0,.346,.741,metal,'x');
    box(leg,0,-.33,0,.531,1.191,.725,.09,shell);
    can(leg,0,.141,0,.381,.545,shell,'x');
    for(const [x,r,h,m] of [[.291,.321,.069,color],[.33,.257,.083,joint],[.384,.193,.048,trim],[.422,.13,.053,brass],[.454,.079,.024,metal]]){
      can(leg,x*s,.14,0,r,h,m,'x');
    }
    box(leg,0,-.778,0,.396,1.39,.535,.043,alloy);
    box(leg,0,-.454,.373,.314,.833,.093,.025,color);
    box(leg,0,-.34,.424,.163,.47,.056,.017,metal);
    vent(leg,0,-.338,.462,5,.115,.073);
    for(const a of both)stud(leg,a*.17,.091,.367,.031);
    box(leg,0,-1.158,0,.533,.466,.661,.061,shell);
    can(leg,s*.265,-1.16,0,.221,.118,joint,'x');
    can(leg,s*.333,-1.16,0,.152,.065,trim,'x');
    for(const a of both){
      const x=a*.104;
      cable(leg,[[x,-.826,.386],[x,-.99,.487],[x,-1.276,.359],[x,-1.469,.31]],.036,v===0?copper:metal);
      can(leg,x,-.846,.374,.063,.084,brass);
    }
    box(leg,s*.245,-.62,0,.091,.611,.42,.019,color);
    for(let j=-1;j<=1;j++)can(leg,s*.32,-.603,j*.125,.041,.525,trim);
    foot(leg,0,-1.896,0,.74);
  }
  function barrel(g,v){
    band(g,-.208,.982,1.707,joint);
    for(const [y,r,h,m] of [[.612,.999,.147,alloy],[.548,1.013,.062,metal],[.486,1.012,.049,color],[-.81,1.008,.081,alloy],[-.888,1,.071,color],[-.988,.955,.118,metal]])band(g,y,r,h,m);
    for(let j=0;j<16;j++){
      const a=j*tau/16;
      if(j===0)continue;
      const tile=panel(g,a,-.166,.974,.359,1.186,shell);
      const upper=panel(g,a,.254,1.006,.266,.237,j%4===1?color:alloy);
      vent(upper,0,.008,.046,3,.196,.053);
      const hatch=panel(g,a,-.247,1.012,.245,.645,j%5===1?metal:shell);
      box(hatch,0,.237,.05,.155,.057,.024,.006,j%3?color:brass);
      if(j%3===1)for(let k=0;k<5;k++)box(hatch,0,-.168+k*.068,.053,.157,.034,.028,.005,alloy);
      for(const s of both)stud(tile,s*.104,-.521,.041,.023);
    }
    const core=panel(g,0,-.163,1.005,.391,1.239,color);
    for(const s of both){
      const slot=around(g,s*.31,.22,1.037);
      for(const j of both){
        box(slot,0,j*.084,.033,.568,.139,.106,.025,shell);
        box(slot,0,j*.084,.088,.531,.073,.043,.015,color);
      }
    }
    for(let j=0;j<2;j++){
      box(core,0,.351-j*.383,.066,.32,.292,.084,.028,joint);
      vent(core,0,.351-j*.383,.119,4,.253,.054);
      for(const s of both)box(core,s*.12,.351-j*.383,.132,.018,.23,.02,.005,alloy);
    }
    lens(core,0,-.409,.106,.147,1);
    can(g,0,-1.237,.38,.195,.64,metal);
    for(let j=0;j<5;j++)can(g,0,-1.153-.068*j,.38,.217,.025,trim);
    foot(g,0,-1.902,.535,.627);
    for(const s of both)outriggers(g,s,v);
  }
  function sphere(g){
    const r=1.264;
    ball(g,0,0,0,r-.018,r-.018,r-.018,joint);
    for(let j=0;j<8;j++)for(let k=0;k<4;k++){
      const tile=add(g,new T.SphereGeometry(r,14,12,j*pi/4+.008,pi/4-.016,k*pi/4+.008,pi/4-.016),
        j%4===1?color:(k===0||k===3)&&j%2===0?alloy:shell,0,0,0);
      tile.rotation.y=.39;
    }
    // Access plates sit flush in the two bands between the rolling hubs.
    for(let j=0;j<4;j++)for(const s of both){
      const hatch=around(g,pi/4+j*pi/2,0,0);
      hatch.rotation.order='YXZ';hatch.rotation.x=s*.606;
      const part=group(hatch,0,0,r-.017);
      box(part,0,0,0,.323,.261,.035,.011,joint);
      box(part,0,0,.019,.29,.218,.027,.011,alloy);
      vent(part,0,0,.032,3,.163,.054);
      for(const x of both)stud(part,x*.115,0,.032,.017);
    }
    for(let j=0;j<6;j++){
      const plate=group(g,0,0,0);
      if(j<4)plate.rotation.y=j*pi/2;
      else plate.rotation.x=j===4?pi/2:-pi/2;
      // Nested hatches follow the rolling envelope.
      for(const [radius,mat] of [[.59,joint],[.555,color],[.416,metal],[.386,shell],[.212,trim],[.165,joint]]){
        const z=Math.sqrt(r*r-radius*radius);
        can(plate,0,0,z+.005,radius,.043,mat,'z',radius,48);
        ring(plate,0,0,z+.021,radius,.013,mat);
      }
      for(let i=0;i<4;i++){
        const f=group(plate,0,0,0);f.rotation.z=i*pi/2;
        box(f,0,.477,1.19,.109,.157,.044,.011,trim).rotation.x=-.39;
        box(f,0,.291,1.247,.154,.15,.044,.014,i%2?alloy:color).rotation.x=-.23;
        stud(f,0,.497,1.215,.027);
      }
      can(plate,0,0,1.287,.103,.063,brass,'z',.103,6);
      can(plate,0,0,1.323,.058,.014,rubber,'z');
    }
  }
  // Interchangeable sensor plates are positioned in local head coordinates.
  // A series of elliptical sections describes the continuous casting. Each
  // station sets height, half width, front and back depth, and squareness.
  function casting(g,rows,material,shape){
    const slices=52,verts=[],uv=[],ids=[];
    const curve=new T.CatmullRomCurve3(rows.map(([y,w,f])=>new T.Vector3(w,y,f)),false,'catmullrom',.38);
    const steps=4*(rows.length-1);
    for(let i=0;i<=steps;i++){
      const q=i/4,j=Math.min(rows.length-2,Math.floor(q)),t=q-j;
      const interpolate=(k,d)=>(rows[j][k]??d)*(1-t)+(rows[j+1][k]??d)*t;
      const {x:w,y,z:f}=curve.getPoint(i/steps),b=interpolate(3,0),p=interpolate(4,1);
      const power=u=>Math.sign(u)*Math.abs(u)**p;
      for(let k=0;k<=slices;k++){
        const a=tau*k/slices-pi,c=Math.cos(a);
        const x=w*power(Math.sin(a)),z=(c>=0?f:b)*power(c);
        verts.push(x,y,z+(shape&&z>0?shape(x,y,z):0));
        uv.push(k/slices,i/steps);
        if(k<slices&&i<steps){
          const n=i*(slices+1)+k,m=n+slices+1;
          ids.push(n,n+1,m,m,n+1,m+1);
        }
      }
    }
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geom.setIndex(ids);geom.computeVertexNormals();
    add(g,geom,material,0,0,0);
  }
  const eyeGold=lit(0xffed99),iris=lit(0xebbe61),wireRed=paint(0x942815),wireBlue=paint(0x183e6c);
  function protocolEyes(g){
    for(const s of both){
      const eye=group(g,s*.292,0,.014);eye.rotation.y=s*.107;eye.scale.set(.68,.707,.816);
      can(eye,0,0,-.061,.344,.169,color,'z');
      can(eye,0,0,.026,.284,.064,brass,'z');
      ring(eye,0,0,.066,.282,.018,brass);
      ring(eye,0,0,.071,.247,.012,color);
      can(eye,0,0,.077,.227,.023,eyeGold,'z');
      for(let j=-5;j<=5;j++){
        const h=Math.sqrt(.222**2-(.039*j)**2)*2;
        box(eye,j*.039,0,.092,.012,h,.013,0,iris);
      }
      ring(eye,0,0,.102,.066,.014,color);
      can(eye,0,0,.111,.045,.019,black,'z');
    }
  }
  function protocolHead(g){
    casting(g,[
      [.006,.149,.427,.285],[.069,.343,.699,.374,.82],[.203,.481,.816,.545,.79],
      [.355,.532,.863,.688,.77],[.597,.579,.852,.799,.79],[.736,.666,.8,.824,.78],
      [.996,.685,.738,.847,.79],[1.257,.712,.743,.829,.84],[1.492,.664,.679,.743,.94],
      [1.684,.546,.536,.592],[1.824,.359,.364,.411],[1.897,.124,.124,.162],[1.911,0,0,0]
    ],shell);
    // The raised orbital rim is pressed into the forehead, bridging the eyes.
    for(const s of both){
      cable(g,[[0,1.108,.778],[s*.133,1.205,.752],[s*.32,1.254,.683],[s*.507,1.172,.59],[s*.637,1.029,.408],[s*.678,.952,.238]],.049,brass);
      cable(g,[[s*.634,1.085,.398],[s*.622,.832,.446],[s*.513,.611,.587],[s*.473,.372,.543],[s*.362,.11,.532]],.014,color);
      const ear=group(g,s*.649,.874,-.016);ear.scale.setScalar(.74);
      for(const [x,r,w,m] of [[0,.216,.128,color],[.061,.185,.071,shell],[.103,.126,.043,brass],[.128,.101,.029,shell]]){
        can(ear,s*x,0,0,r,w,m,'x');
      }
      box(ear,s*.136,0,0,.021,.128,.032,.009,color);
      const seam=group(g,0,0,0);
      cable(seam,[[s*.135,1.9,-.02],[s*.516,1.7,-.028],[s*.702,1.355,-.037],[s*.714,1.123,-.021],[s*.661,.669,.007],[s*.499,.319,.077],[s*.329,.106,.249]],.011,brass);
    }
    const bridge=group(g,0,.77,.828);
    can(bridge,0,.043,.001,.038,.341,shell,'y',.097,4).rotation.x=-.219;
    box(bridge,0,-.123,.054,.104,.023,.058,.009,brass);

    box(g,0,.372,.866,.289,.074,.041,.013,color);
    box(g,0,.378,.891,.256,.056,.017,.006,black);
    box(g,0,.32,.866,.264,.019,.037,.013,shell);

    band(g,1.913,.082,.052,brass);
    band(g,1.947,.049,.024,shell);
  }
  // Local elbow coordinates let the hand greet the pilot without moving the upper arm.
  function link(g,from,to,r1,r2,m,n=32){
    const a=new T.Vector3(...from),b=new T.Vector3(...to),p=a.clone().lerp(b,.5);
    const link=can(g,p.x,p.y,p.z,r2,a.distanceTo(b),m,'y',r1,n);
    link.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
    return link;
  }
  function hand(g){
    box(g,0,.074,0,.202,.166,.099,.033,shell);
    box(g,0,.076,.05,.132,.106,.023,.017,brass);
    for(let j=0;j<4;j++){
      const k=j-1.5,h=[.116,.158,.171,.153][j];
      const finger=group(g,k*.051,.143,0);
      finger.rotation.z=-k*.123;
      link(finger,[0,0,0],[0,h*.51,.006],.022,.022,shell,14);
      can(finger,0,h*.525,.007,.023,.045,color,'x');
      link(finger,[0,h*.56,.007],[0,h*.88,.021],.022,.019,shell,14);
      can(finger,0,h*.875,.022,.018,.038,color,'x');
      link(finger,[0,h*.89,.021],[0,h,.033],.019,.016,shell,14);
      ball(finger,0,h,.033,.016,.015,.016,shell);
    }
    link(g,[.075,.057,0],[.133,.108,.042],.034,.028,shell);
    ball(g,.131,.11,.044,.028,.026,.023,color);
    link(g,[.133,.109,.045],[.167,.171,.065],.026,.021,shell);
    ball(g,.168,.171,.066,.022,.023,.022,shell);
  }
  function forearm(g){
    can(g,0,0,0,.113,.236,shell,'z');
    can(g,0,0,.116,.062,.021,color,'z');
    can(g,0,0,.131,.032,.018,brass,'z');
    link(g,[0,.037,0],[0,.529,0],.107,.078,shell);
    box(g,0,.271,.084,.098,.407,.029,.016,shell).rotation.x=-.052;
    for(const x of both)box(g,x*.052,.259,.092,.008,.364,.009,.003,brass).rotation.x=-.052;
    band(g,.497,.087,.017,color);
    band(g,.536,.079,.055,shell);
    band(g,.568,.084,.018,joint);
    const palm=group(g,0,.581,0);
    palm.rotation.z=.145;
    hand(palm);
  }
  function protocolArms(g){
    for(const s of both){
      const shoulder=[.378*s,s<0?1.035:.958,0];
      const jointPos=s<0?[-.973,1.276,.043]:[1.006,.729,.019];
      const at=t=>shoulder.map((a,i)=>a*(1-t)+jointPos[i]*t);
      ball(g,...shoulder,.134,.148,.152,brass);
      link(g,at(-.03),at(.113),.187,.175,color);
      link(g,at(.045),at(.182),.177,.148,shell);
      link(g,at(.173),at(.26),.131,.107,rubber);
      link(g,at(.218),at(.981),.114,.081,shell);
      for(const i of [.25,.32,.783,.84])link(g,at(i),at(i+.031),.128-.043*i,.128-.043*i,i===.32?brass:shell);
      if(s===1){
        const bent=group(g,...jointPos);
        bent.rotation.order='ZXY';bent.rotation.z=2.564;bent.rotation.x=.885;
        forearm(bent);
        link(g,[.637,.811,.073],[.868,.662,.141],.025,.025,shell);
        link(g,[.867,.662,.142],[.921,.612,.343],.016,.016,brass);
      }else{
        link(g,[-.618,1.163,.036],[-.779,1.343,.041],.024,.024,shell);
        link(g,[-.779,1.342,.041],[-.965,1.574,.04],.014,.014,brass);
      }
    }
  }
  function protocolBody(g){
    const torso=group(g,0,0,0);
    torso.scale.set(.862,1,1);
    torso.rotation.z=-.042;
    protocolCasting(torso);
    protocolArms(g);
  }
  function protocolCasting(g){
    // Broad rib cage, inset diaphragm and a separate exposed cable bundle.
    casting(g,[
      [.215,.282,.195,.182],[.259,.35,.254,.203],[.441,.372,.267,.22],
      [.605,.39,.252,.235],[.748,.434,.272,.267],[.944,.486,.294,.26,.94],
      [1.071,.501,.248,.244],[1.139,.406,.209,.205],[1.197,.224,.166,.175],[1.207,.145,.127,.136]
    ],shell,(x,y,z)=>{
      const rib=Math.exp(-(((Math.abs(x)-.235)/.212)**2+((y-.912)/.174)**2));
      return z*(.092*rib-.018*Math.exp(-((x/.074)**2)))*Math.min(1,Math.max(0,(y-.55)*9));
    });
    cable(g,[[0,1.19,.162],[0,1.115,.227],[0,.967,.293],[0,.853,.287],[0,.782,.27]],.009,color);
    for(const s of both){
      const ridge=[[.021*s,.781,.275],[.163*s,.748,.262],[.285*s,.682,.191],[.389*s,.599,.04]];
      cable(g,ridge,.013,color);
      cable(g,ridge.map(([x,y,z])=>[x,y+.023,z]),.012,shell);
      cable(g,[[.119*s,1.177,.143],[.297*s,1.129,.162],[.433*s,1.104,.136]],.012,brass);
      can(g,s*.131,1.295,0,.022,.186,shell);
    }
    can(g,0,1.286,0,.135,.265,brass);
    for(let i=0;i<6;i++)band(g,1.217+i*.029,.141,.019,i%2?color:shell);
    band(g,1.205,.197,.044,shell);
    band(g,1.233,.166,.017,color);
    can(g,0,.506,.197,.268,.165,shell,'z');
    for(const [r,t,m] of [[.253,.015,brass],[.227,.019,shell],[.199,.009,color],[.184,.009,shell]])ring(g,0,.504,.285,r,t,m);
    ball(g,0,.501,.277,.177,.177,.022,shell);
    for(const r of [.131,.106,.072,.041])ring(g,0,.504,.3,r,.011,r===.106?color:shell);
    can(g,0,.504,.309,.032,.021,brass,'z');
    can(g,0,.504,.323,.012,.017,black,'z');
    for(const s of both)link(g,[s*.224,1.165,.14],[s*.161,1.368,.091],.017,.019,brass);
    for(const s of both)stud(g,s*.307,.343,.152,.018);
    can(g,0,.064,0,.231,.417,rubber).scale.z=.79;
    for(let i=0;i<18;i++){
      const a=(i-8.5)*.187;
      const wrap=(angle,y,r)=>[Math.sin(angle)*r,y,Math.cos(angle)*r*.829];
      cable(g,[wrap(a,.288,.263),wrap(a-.139,.194,.237),wrap(a+.053,.057,.236),wrap(a+.215,-.085,.28)],.012+(i%3)*.003,
        [wireRed,brass,joint,wireBlue,copper,black,trim][i%7]);
    }
    cable(g,[[-.25,.168,.099],[-.118,.089,.209],[.083,.077,.205],[.253,.005,.109]],.017,wireRed);
    casting(g,[[-.392,.143,.098,.117],[-.341,.234,.195,.175],[-.199,.332,.251,.205],[-.078,.353,.247,.21],[-.021,.289,.208,.194]],shell);
    // Two continuous chevron bands follow the curve of the pelvic casting.
    for(let j=0;j<2;j++){
      const vertices=[],uv=[],ids=[];
      for(let i=0;i<=44;i++){
        const a=(i/44-.5)*pi,x=.358*Math.sin(a),z=.274*Math.cos(a);
        const y=-.123+.154*Math.abs(Math.sin(a))**1.38-.092*j;
        for(const [inset,h] of [[.87,.012],[1.02,.012],[1,-.079],[.905,-.096]]){
          vertices.push(x*inset,y+h,z*inset);
          uv.push(i/44,(h+.096)/.108);
        }
        for(let k=0;k<3&&i<44;k++){
          const n=i*4+k;
          ids.push(n,n+1,n+4,n+4,n+1,n+5);
        }
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setIndex(ids);geo.computeVertexNormals();add(g,geo,shell,0,0,0);
    }
    for(const s of both){
      const leg=group(g,s*.216,-.274,s<0?.089:-.116);
      leg.rotation.z=s*.196+.046;
      leg.rotation.x=s<0?-.109:.09;
      ball(leg,0,0,0,.147,.135,.143,joint);
      can(leg,0,-.388,0,.18,.641,shell,'y',.133);
      for(let j=0;j<3;j++)can(leg,0,-.3-j*.039,0,.169-j*.003,.016,j===1?brass:shell);
      can(leg,0,-.091,0,.164,.112,shell);
      can(leg,0,-.658,0,.124,.036,color);
      box(leg,.127*s,-.392,0,.022,.528,.053,.009,brass).rotation.z=-s*.066;
      const knee=group(leg,0,-.782,.012);
      knee.rotation.z=-s*.081;
      knee.rotation.x=s<0?-.075:.045;
      can(knee,0,0,0,.131,.412,shell,'x');
      for(const side of both)can(knee,.179*side,0,0,.147,.073,shell,'x');
      can(knee,0,0,0,.123,.263,color,'x');
      can(knee,s*.133,0,0,.093,.047,shell,'x');
      can(knee,s*.164,0,0,.051,.024,brass,'x');
      box(knee,0,-.073,.133,.14,.149,.042,.014,color);
      box(knee,0,-.073,.154,.119,.128,.039,.014,shell);
      const shin=shell;
      can(knee,0,-.464,0,.139,.666,shin,'y',.093);
      ball(knee,0,-.319,-.053,.136,.281,.137,shin);
      for(const j of both)box(knee,.097*j,-.467,-.018,.019,.487,.035,.008,shin).rotation.z=-j*.071;
      can(knee,0,-.251,0,.124,.297,shin,'y',.137);
      box(knee,0,-.431,.108,.036,.572,.028,.009,shin).rotation.x=.055;
      for(let j=0;j<3;j++)can(knee,0,-.731-j*.045,0,.106,.026,j===0?color:shin);
      const foot=group(knee,0,-.92,.046);foot.rotation.y=s*.236;
      foot.rotation.z=-s*.115;
      foot.rotation.x=s<0?.184:-.135;
      ball(foot,0,.035,.064,.147,.103,.261,shell);
      box(foot,0,-.063,.032,.259,.076,.436,.029,metal);
      box(foot,0,.013,.026,.246,.119,.431,.045,shin);
      box(foot,0,.068,-.049,.216,.139,.221,.043,shin);
      for(const j of both)box(foot,j*.041,.063,.154,.009,.012,.139,0,color);
    }
  }
  function scoutHead(g,v){
    if(v===12){
      // Stacked sensor cylinders.
      band(g,.804,.496,1.656,metal);
      for(let j=0;j<9;j++){
        band(g,j*.187+.071,j%3?.546:.59,.151,j%3?shell:color);
        for(let i=0;i<6;i++){
          const socket=around(g,(i+j*.4)*pi/3,.071+j*.187,.551);
          if(j%3)box(socket,0,0,0,.081,.086,.033,.006,joint);
          else lens(socket,0,0,0,.087,1);
        }
      }
      can(g,0,1.742,0,.25,.323,shell,'y',.504);
      band(g,1.929,.235,.068,color);
    }else if(v===13){
      // Binocular housing on a two-legged scout.
      box(g,0,.45,0,2.073,.854,1.04,.166,shell);
      box(g,0,.496,.328,2.145,.819,.563,.093,joint);
      for(const s of both){
        box(g,.55*s,.891,0,.248,.051,.921,.013,color);
        can(g,1.107*s,.51,0,.318,.192,color,'x');
        can(g,1.218*s,.51,0,.245,.082,alloy,'x');
        can(g,1.261*s,.51,0,.183,.077,joint,'x');
        can(g,1.117*s,1.002,-.23,.024,.974,metal).rotation.z=-s*.271;
      }
    }else if(v===14){
      can(g,0,.56,0,.406,1.582,shell,'z',.862,48);
      can(g,0,.56,-.803,.843,.131,color,'z');
      can(g,0,.56,-.902,.754,.106,metal,'z');
      for(const s of both){
        box(g,.547*s,.92,-.142,.071,.131,.576,.021,joint).rotation.y=-.29*s;
        const rod=group(g,.294*s,1.09,-.772);rod.rotation.x=-.834;
        can(rod,0,.377,0,.025,.856,metal);
      }
    }else if(v===15){
      band(g,.334,1.031,.373,shell);
      band(g,.078,.877,.195,metal);
      band(g,.577,1.074,.132,color);
      ball(g,0,.655,0,1.006,.452,1.006,shell);
      band(g,1.104,.259,.09,alloy);
      for(let j=1;j<10;j++){
        const socket=around(g,j*tau/10,.53,.991);
        lens(socket,0,0,0,j%2?.241:.153,j%3===0?1:0);
      }
    }else if(v===16){
      casting(g,[[.029,.211,.206,.17],[.113,.319,.568,.403,.61],[.54,.419,.72,.426,.63],
        [.875,.664,.692,.592,.45],[1.331,.746,.698,.692,.65],[1.571,.711,.586,.54,.56],[1.646,.059,.121,.16]],shell);
      box(g,0,.392,.684,.46,.401,.177,.054,color);
      vent(g,0,.387,.785,6,.354,.055);
      for(const s of both){
        const plate=group(g,s*.671,1.227,0);plate.rotation.z=-s*.21;
        box(plate,0,0,0,.339,.733,.948,.081,shell);
        can(plate,.153*s,.061,-.076,.189,.077,metal,'x');
        link(g,[.722*s,1.583,.502],[.406*s,.53,.596],.155,.078,shell,6);
        link(g,[.42*s,1.398,.639],[.099*s,1.224,.771],.077,.031,color,6);
        link(g,[.41*s,.951,.586],[.243*s,.473,.723],.064,.033,metal,6);
        stud(g,.564*s,1.401,.671,.04);
      }
    }else{
      ball(g,0,.853,0,.826,.946,.781,shell);
      box(g,0,.711,.126,1.55,1.103,1.127,.239,shell);
      box(g,0,.347,.597,.88,.625,.462,.108,joint);
      for(const s of both){
        box(g,.502*s,.413,.61,.248,.756,.39,.09,shell).rotation.z=-s*.398;
        can(g,.446*s,.204,.842,.122,.094,metal,'z');
        box(g,.401*s,1.168,.681,.89,.159,.301,.058,color).rotation.z=s*.16;
      }
      vent(g,0,.321,.852,4,.45,.076);
      for(const s of both){
        ring(g,.446*s,.204,.897,.096,.019,metal);
        can(g,.446*s,.204,.893,.062,.026,black,'z');
        link(g,[s*.07,.775,.846],[s*.57,.966,.752],.049,.077,color,7);
        box(g,.63*s,.71,.527,.166,.293,.267,.062,joint);
      }
    }
  }
  function scoutOptic(g,v){
    if(v===12){
      for(const s of both){
        lens(g,.512*s,.019,.031,.426,s===1?0:1);
        ring(g,.512*s,.019,.138,.421,.061,shell);
      }
    }else if(v===13){
      lens(g,0,0,.028,.418,2);
      ring(g,0,0,.183,.404,.061,color);
    }else if(v===14){
      for(const s of both){
        box(g,.296*s,.012,0,.531,.194,.171,.043,joint).rotation.z=.183*s;
        box(g,.273*s,.017,.092,.366,.063,.034,.009,red).rotation.z=.188*s;
      }
    }else if(v===15){
      lens(g,0,0,.101,.331,0);
      for(const s of both)lens(g,s*.486,-.114,-.036,.144,1);
    }else{
      lens(g,0,0,.013,.284,1);
      ring(g,0,0,.142,.253,.032,red);
    }
  }
  function oneWheel(g){
    const wheel=group(g,0,-.769,0);
    for(const s of both){
      can(wheel,.313*s,0,0,1.042,.215,rubber,'x',1.042,64);
      can(wheel,.417*s,0,0,.887,.061,shell,'x');
      can(wheel,.458*s,0,0,.685,.062,color,'x');
      can(wheel,.506*s,0,0,.484,.048,shell,'x');
      can(wheel,.562*s,0,0,.287,.068,metal,'x');
      for(let j=0;j<14;j++){
        const f=group(wheel,.479*s,0,0);f.rotation.x=j*pi/7;
        box(f,0,.611,0,.051,.137,.051,.011,joint);
      }
      const strut=group(wheel,.558*s,0,0);strut.rotation.x=-.385;
      box(strut,0,.642,0,.121,1.337,.231,.04,color);
      box(strut,0,1.246,.206,.131,.288,.589,.041,metal);
    }
    can(wheel,0,0,0,1.018,.458,metal,'x',1.018,56);
    for(let j=0;j<42;j++){
      const t=group(wheel,0,0,0);t.rotation.x=j*tau/42;
      box(t,0,1.022,0,.478,.044,.093,.012,rubber);
    }
    box(g,0,.486,-.193,1.216,.18,.431,.038,shell);
    can(g,0,.809,-.164,.119,.676,metal);
    can(g,0,.944,-.119,.181,.292,color);
  }
  function twoLegged(g){
    box(g,0,.252,0,1.073,.809,1.338,.202,shell);
    box(g,0,.185,0,.616,.864,1.387,.149,color);
    box(g,0,.068,.676,.482,.433,.121,.034,metal);
    vent(g,0,.08,.75,5,.342,.062);
    for(const s of both){
      const leg=group(g,.66*s,.193,0);
      for(let j=0;j<2;j++){
        const pivot=group(leg,0,-j*.87,j*.446);
        can(pivot,0,0,0,.251,.422,joint,'x');
        can(pivot,s*.229,0,0,.196,.105,shell,'x');
        can(pivot,s*.276,0,0,.11,.049,color,'x');
        const bone=group(pivot,0,0,0);bone.rotation.x=j?.586:-.467;
        can(bone,0,-.495,0,.107,.951,metal);
        box(bone,0,-.454,0,.262,.482,.283,.051,shell);
        box(bone,.145*s,-.454,0,.052,.404,.121,.013,color);
      }
      box(leg,0,-1.774,-.048,.285,.379,.38,.048,color);
      for(const t of both)box(leg,.161*t,-1.94,.08,.167,.17,.681,.032,shell);
    }
    can(g,0,.707,.115,.22,.508,metal);
    band(g,.88,.269,.126,color);
  }
  function spider(g,v){
    const sentry=v===25;
    if(sentry){
      ball(g,0,.072,0,.95,.957,.95,shell);
      band(g,.141,.974,.148,metal);
      band(g,-.047,.965,.053,color);
    }else{
      can(g,0,.041,0,1.075,.847,shell,'y',.761);
      for(let j=-1;j<=1;j++)band(g,.047+j*.179,.96+j*.06,.059,metal);
      for(let j=0;j<12;j++){
        const panel=around(g,j*pi/6,.087,.947);
        box(panel,0,0,0,.327,.502,.104,.025,j%3?joint:color);
        vent(panel,0,0,.065,4,.251,.068);
      }
    }
    const count=sentry?3:v===27?7:5;
    for(let i=0;i<count;i++){
      const arm=around(g,tau*i/count+.55,sentry?-.413:-.321,.612);
      const upper=group(arm,0,0,0);upper.rotation.x=sentry?-.812:-.503;
      const h=v===27?1.062:.832;
      can(upper,0,0,0,.181,.466,joint,'x');
      can(upper,0,-.413,0,.089,.835,metal);
      can(upper,0,-.362,0,.133,.417,shell);
      const fore=group(upper,0,-.839,0);fore.rotation.x=sentry?1.055:.715;
      can(fore,0,0,0,.139,.256,joint,'x');
      can(fore,0,-h/2,0,.055,h,alloy);
      can(fore,0,-.265,0,.102,.334,color);
      for(const s of both)box(fore,s*.061,-h,0,.06,.202,.088,.014,metal).rotation.z=s*.331;
    }
  }
  function destroyer(g){
    ball(g,0,-.397,0,.557,.515,.631,metal);
    for(let j=0;j<3;j++){
      const leg=around(g,j*tau/3+pi,-.38,.495);
      const thigh=group(leg,0,0,0);thigh.rotation.x=-1.391;
      can(thigh,0,-.551,0,.151,1.109,shell,'y',.086);
      can(leg,0,-.212,1.1,.186,.277,metal,'x');
      can(leg,0,-.903,1.059,.162,1.46,metal,'y',.038).rotation.x=.067;
    }
    for(let j=0;j<10;j++){
      const rib=group(g,0,.681,.116);rib.rotation.x=.49+j*.224;
      box(rib,0,-1.095,0,.845,.241,.23,.071,shell);
      for(const s of both){
        const lip=group(rib,s*.51,-1.021,0);lip.rotation.z=s*.46;
        box(lip,0,0,0,.369,.177,.239,.045,shell);
        box(lip,.095*s,-.092,0,.061,.022,.152,.006,metal);
      }
      box(rib,0,-1.223,0,.491,.053,.188,.017,color);
    }
    for(const s of both){
      can(g,.572*s,.62,-.399,.342,.327,metal,'x');
      box(g,.97*s,.293,-.133,.321,1.236,.471,.089,shell).rotation.z=s*.527;
      for(const t of both){
        can(g,1.228*s,-.044+t*.152,.586,.112,1.71,metal,'z');
        can(g,1.228*s,-.044+t*.152,1.281,.132,.361,joint,'z');
      }
    }
    can(g,0,.387,-.132,.124,1.226,joint);
    for(let i=0;i<9;i++)can(g,0,.107+i*.093,-.126,.154,.046,metal);
    for(const s of both){
      link(g,[s*.193,-.057,.402],[s*.53,.596,-.243],.05,.105,metal);
      link(g,[s*.071,.02,.349],[s*.116,.762,.124],.04,.026,brass);
      cable(g,[[s*.228,.041,.342],[s*.489,.143,.276],[s*.658,.431,.042],[s*.727,.667,-.299]],.043,joint);
      for(const t of both){
        for(let j=0;j<5;j++)can(g,1.228*s,-.044+t*.152,.651+j*.096,.123,.034,joint,'z');
        can(g,1.228*s,-.044+t*.152,1.468,.084,.024,black,'z');
      }
    }
  }
  function customOptic(g,v){
    if(v===18){
      box(g,0,0,0,.866,.147,.115,.052,black);
      box(g,0,0,.06,.578,.027,.033,.009,red);
      can(g,-.22,0,.071,.071,.046,red,'z');
      return;
    }
    if(v===19){
      for(const [x,y] of [[-.46,-.117],[0,.162],[.46,-.117]]){
        can(g,x,y,0,.139,.223,metal,'z');
        can(g,x,y,.112,.107,.041,black,'z');
        ball(g,x,y,.133,.083,.083,.059,red);
      }
      return;
    }
    if(v===16||v===11){
      const medic=v===16;
      for(const s of both){
        const eye=group(g,s*(medic?.31:.353),0,-.026);eye.rotation.y=.307*s;
        const radius=medic?.148:.124;
        if(medic)box(eye,0,0,-.036,.448,.369,.147,.071,joint).rotation.z=-s*.171;
        can(eye,0,0,-.028,radius*1.31,.143,black,'z');
        ring(eye,0,0,.047,radius,.032,medic?trim:joint);
        can(eye,0,0,.045,radius*.85,.021,medic?brass:joint,'z');
        ball(eye,0,0,.068,radius*.647,radius*.647,.044,medic?amber:white);
        can(eye,0,0,.116,radius*(medic?.335:.15),.015,medic?eyeGold:metal,'z');
        ball(eye,-.023,.029,.127,.016,.016,.012,white);
      }
      return;
    }
    if(v===7){
      for(const s of both){
        const eye=group(g,s*.295,0,-.013);eye.rotation.set(.15,.56*s,.36*s);
        ball(eye,0,0,0,.173,.066,.061,black);
        box(eye,0,0,.058,.103,.018,.012,.004,glass);
      }
      return;
    }
    if(v>=12)return scoutOptic(g,v);
    if(v===6)return protocolEyes(g);
    if(v===8){
      lens(g,0,0,.019,.482,0);
      ring(g,0,0,.172,.48,.034,shell);
    }else if(v===9){
      box(g,0,0,.022,.894,.502,.199,.04,joint);
      box(g,0,0,.12,.727,.392,.067,.021,rubber);
      vent(g,-.115,.017,.157,5,.368,.052);
      for(let j=0;j<3;j++)box(g,.224,.112-j*.109,.174,.149,.058,.051,.006,j===0?led:brass);
    }else{
      box(g,0,0,.029,1.168,.26,.194,.027,black);
      for(let j=-5;j<=5;j++)box(g,j*.093,0,.143,.067,.122,.021,0,j===-4?red:j===4?led:metal);
    }
  }
  // Dedicated castings for the tall droids. Every face has its own removable
  // sensor plate, registered to the front surface in droidMounts.
  function securityHead(g){
    band(g,.09,.36,.28,metal);
    casting(g,[[.04,.08,.47,.25],[.11,.36,.62,.29,.66],[.39,.51,.72,.46,.67],
      [.61,.66,.78,.65,.78],[1.05,.814,.82,.84,.85],[1.39,.79,.73,.79],
      [1.69,.59,.55,.64],[1.83,.316,.32,.38],[1.875,.005,.005,.005]],shell);
    for(const s of both){
      // Sunken auditory cylinders and jaw struts taper below the cheeks.
      for(const [x,r,w,m] of [[.781,.257,.142,joint],[.853,.205,.048,metal],[.88,.167,.027,black],[.899,.136,.027,shell]])
        can(g,s*x,.85,-.1,r,w,m,'x');
      link(g,[s*.73,.79,.053],[s*.395,.146,.4],.116,.066,color,8);
      link(g,[s*.497,.593,.643],[s*.239,.148,.649],.09,.042,joint,8);
      link(g,[s*.386,.71,.688],[s*.251,.431,.743],.046,.037,metal,6);
      stud(g,s*.469,.729,.666,.029);
      const rim=group(g,s*.63,1.255,.534);rim.rotation.y=s*.78;
      box(rim,0,0,0,.284,.035,.032,.01,joint);
      box(rim,-.123*s,.055,0,.032,.131,.029,.009,metal);
    }
    box(g,0,.423,.721,.373,.171,.066,.029,joint);
    box(g,0,.42,.765,.284,.06,.019,.016,black);
    box(g,0,.265,.705,.204,.065,.044,.01,metal);
    box(g,0,1.236,.789,.192,.034,.018,.003,joint);
  }
  function infantryHead(g){
    // The cranial shell sweeps back behind the neck. The long beak pitches
    // forward from the brow, ending in a small open microphone.
    const shield=group(g,0,.874,-.24);
    shield.rotation.x=pi/2;
    casting(shield,[[-1.07,.05,.093,.09],[-1,.298,.344,.26],[-.78,.418,.458,.38,.72],
      [-.4,.458,.475,.456,.73],[.18,.529,.575,.621,.78],[.614,.537,.53,.595,.69],
      [.893,.466,.351,.441,.62],[1.034,.324,.263,.271,.82],[1.053,.004,.015,.02]],shell);
    const face=group(g,0,1.097,.522);face.rotation.x=-.69;
    casting(face,[[-1.39,.031,.076,.067],[-1.368,.214,.261,.239,.75],[-1.27,.266,.281,.283,.68],
      [-.866,.308,.317,.326,.72],[-.345,.434,.383,.438,.79],[.007,.483,.39,.403,.72],
      [.286,.416,.27,.349],[.364,.13,.076,.071]],shell);
    can(face,0,-1.38,0,.188,.093,color,'y',.185,12);
    can(face,0,-1.434,0,.144,.045,joint,'y',.116,16);
    for(const s of both){
      box(g,s*.392,.664,-.912,.162,.85,.321,.062,shell).rotation.x=.04;
      can(g,s*.462,.705,-.857,.117,.06,metal,'x');
      can(g,s*.496,.705,-.857,.082,.027,brass,'x');
      box(g,s*.485,1.047,-.377,.047,.273,.072,.011,color);
      link(face,[s*.406,-.286,.14],[s*.241,-1.219,.141],.024,.017,color,7);
      box(face,s*.235,-.855,.234,.043,.347,.061,.017,black).rotation.z=-s*.128;
      for(let j=0;j<3;j++)box(g,s*.435,1.183-j*.059,-.709,.033,.022,.144,.008,joint);
    }
    box(g,0,1.465,-.161,.273,.048,.582,.019,color);
    box(g,0,1.498,-.14,.183,.022,.429,.01,shell);
  }
  function armoredHead(g){
    // The B2's head nests low inside the yoke. There is no humanoid neck.
    casting(g,[[-.09,.18,.3,.26],[.01,.375,1.067,.39,.72],[.45,.529,1.347,.57,.73],
      [.89,.576,1.263,.702,.8],[1.125,.521,1.02,.64],[1.334,.384,.699,.53],[1.464,.025,.07,.1]],shell);
    for(const s of both){
      box(g,s*.447,.582,.978,.163,.713,.271,.058,color).rotation.z=-s*.182;
      can(g,s*.548,.694,.722,.18,.114,joint,'x');
      can(g,s*.617,.694,.722,.126,.024,metal,'x');
      stud(g,.282*s,1.001,1.048,.035);
    }
    box(g,0,.359,1.303,.394,.276,.061,.032,color);
    vent(g,0,.341,1.34,3,.316,.071);
    box(g,0,1.148,1.006,.224,.069,.049,.015,metal);
  }
  function medicalHead(g){
    // Cast brow, exposed cheek hinges, a ventilator and low pressure return.
    band(g,.049,.366,.225,joint);
    casting(g,[[.091,.191,.32,.257],[.213,.425,.61,.423,.58],[.458,.562,.665,.544,.73],
      [.912,.677,.709,.654,.67],[1.26,.716,.682,.639,.7],[1.569,.613,.538,.57,.79],
      [1.747,.354,.347,.351],[1.789,.025,.03,.03]],shell);
    for(const s of both){
      can(g,s*.673,.936,-.085,.298,.178,metal,'x');
      can(g,s*.769,.935,-.085,.237,.042,shell,'x');
      ring(g,s*.802,.935,-.085,.174,.026,alloy,'x');
      box(g,s*.533,.63,.441,.138,.646,.261,.036,metal).rotation.z=-s*.219;
      box(g,s*.446,.557,.623,.158,.387,.121,.046,shell).rotation.z=-s*.213;
      link(g,[.256*s,.258,.579],[s*.365,.67,.74],.033,.048,trim);
      stud(g,s*.47,.689,.695,.045);
    }
    box(g,0,.623,.716,.349,.68,.194,.079,joint);
    box(g,0,.81,.833,.28,.247,.146,.036,alloy);
    vent(g,0,.531,.825,6,.283,.065);
    for(let j=0;j<6;j++)box(g,0,.368+j*.065,.854,.238,.027,.035,.003,alloy);
    can(g,0,.234,.752,.125,.151,metal,'z');
    cable(g,[[0,.234,.843],[0,.058,.935],[0,-.175,.852],[0,-.41,.61],[0,-.56,.398]],.069,rubber);
    for(let j=0;j<6;j++)can(g,0,.11-.056*j,.925-.005*(j-1)**2,.078,.023,alloy);
  }
  function wheelHead(g){
    // Hunched spine, mantis-like central casting and projecting ocular stalks.
    cable(g,[[0,.13,-.44],[0,.955,-.322],[0,1.186,.192],[0,.724,1.254]],.192,joint);
    for(let j=0;j<6;j++){
      const cap=group(g,0,-.17,-.188);cap.rotation.x=.05+j*.197;
      box(cap,0,1.474,0,.78-.053*j,.231,.366,.069,shell);
      box(cap,0,1.603,0,.214,.039,.205,.013,color);
    }
    for(const s of both){
      link(g,[s*.347,1.206,.253],[s*.145,.579,1.261],.107,.052,metal);
      link(g,[s*.159,.63,1.264],[s*.104,.04,1.394],.121,.056,shell,8);
      link(g,[s*.143,.73,1.02],[s*.476,.575,1.508],.073,.047,joint);
    }
    box(g,0,.345,1.282,.263,.485,.251,.072,joint);
  }
  function customHead(g,v){
    if(v===7)return infantryHead(g);
    if(v===11)return securityHead(g);
    if(v===18)return armoredHead(g);
    if(v===19)return medicalHead(g);
    if(v===20)return wheelHead(g);
    if(v>=12)return scoutHead(g,v);
    if(v===6)return protocolHead(g);
    if(v===8){
      ball(g,0,.44,0,.488,.469,.556,joint);
      can(g,0,.754,0,1.03,.135,metal);
      can(g,0,.847,0,.977,.088,shell,'y',1.089);
      add(g,new T.SphereGeometry(.953,52,18,0,tau,0,pi*.5),shell,0,.89,0).scale.y=.618;
      band(g,.916,.964,.088,color);
      band(g,1.476,.238,.061,trim);
      for(const s of both)can(g,.502*s,.433,0,.184,.27,brass,'x');
    }else{
      const mouse=v===10;
      const w=mouse?1.998:2.117,h=mouse?.785:1.041,d=mouse?2.8:1.759;
      box(g,0,.04,0,w+.157,.145,d+.171,.05,metal);
      const cover=box(g,0,h/2,0,w,h,d,.077,shell);
      const attr=cover.geometry.attributes.position;
      for(let j=0;j<attr.count;j++){
        const t=attr.getY(j)/h+.5;
        attr.setXYZ(j,attr.getX(j)*(1-t*(mouse?.21:.084)),attr.getY(j),attr.getZ(j)*(1-t*(mouse?.233:.051)));
      }
      cover.geometry.computeVertexNormals();
      box(g,0,h,.04,w*.728,.096,d*.657,.039,color);
      for(let j=0;j<8;j++)box(g,0,h+.055,(j-3.5)*.115,.985,.025,.061,.008,black);
      for(const s of both){
        const side=group(g,s*w*(mouse?.444:.476),h*.546,0);
        side.rotation.y=s*pi*.5;
        box(side,0,0,0,mouse?1.579:1.162,h*.502,.18,.035,metal);
        vent(side,0,0,.101,4,mouse?1.424:.864,h*.101);
        if(!mouse)box(g,.763*s,.529,.853,.131,.53,.104,.024,color);
      }
      if(!mouse){
        cable(g,[[-.389,h,.484],[-.37,h+.217,.49],[.37,h+.217,.49],[.389,h,.484]],.048,metal);
        for(let j=0;j<3;j++)box(g,.576,.42+j*.147,.895,.141,.078,.042,.009,j===2?red:joint);
      }
    }
  }
  function utility(g,v){
    const mouse=v===10;
    const d=mouse?2.918:1.831,w=mouse?2.08:2.178;
    box(g,0,-.21,0,w+.085,.216,d+.094,.047,joint);
    box(g,0,-.338,0,w,.109,d,.031,color);
    box(g,0,mouse?-.583:-.794,0,w-.097,mouse?.444:.944,d-.115,.057,shell);
    for(const s of both){
      if(mouse){
        for(const z of both){
          can(g,.834*s,-.823,z*.89,.365,.205,rubber,'x');
          can(g,.945*s,-.823,z*.89,.233,.069,alloy,'x');
          can(g,.984*s,-.823,z*.89,.121,.062,joint,'x');
        }
      }else{
        can(g,s*.521,-1.486,0,.253,.778,metal);
        for(let j=0;j<5;j++)can(g,s*.521,-1.273-.104*j,0,.302,.067,rubber);
        for(let k=-1;k<=1;k++)box(g,s*.521+k*.258,-1.869,.037,.227,.3,1.04,.053,metal);
        box(g,s*.733,-.719,.871,.344,.341,.056,.012,color);
        vent(g,s*.733,-.729,.917,3,.222,.068);
        for(let j=0;j<3;j++)box(g,s*.733,-1.018+j*.084,.897,.291,.037,.016,0,alloy);
      }
    }
    for(let j=-2;j<=2;j++)box(g,j*.106,mouse?-.545:-.683,d/2-.041,.066,.066,.056,.007,j===-2?led:trim);
  }
  function humanoid(g,v){
    if(v===6||v===29)return protocolBody(g);
    const slender=[7,14,22].includes(v),pit=v===8,heavy=[20,26].includes(v);
    const w=slender?.37:pit?.432:heavy?.722:v===23?.49:.601;
    // Collar plates and exposed actuator rods.
    can(g,0,v===20?.584:.826,0,slender?.087:v===11?.087:.128,v===20?.59:.732,joint);
    for(let j=0;j<(v===20?0:4);j++)band(g,.744+j*.081,slender?.111:v===11?.104:.141,.032,metal,20);
    for(const s of both)can(g,s*(slender?.08:v===11?.085:.125),.84,0,.026,v===20?.132:.417,metal);
    if(slender){
      box(g,0,.391,-.203,.598,.96,.356,.083,color);
      if(v!==14)for(const s of both)can(g,.23*s,.998,-.348,.021,s===1?1.349:1.023,metal);
      if(v===14){
        for(let j=0;j<9;j++){
          const x=(j-4)*.081;
          can(g,x,.436+x,.295,.048,.328,brass).rotation.z=.453;
        }
        for(let j=-1;j<=1;j++)band(g,.759+j*.081,.201,.066,metal);
      }
      box(g,0,.467,.054,.515,.521,.425,.075,shell);
      box(g,0,.277,.183,.32,.533,.243,.049,shell).rotation.x=.227;
      vent(g,0,.316,.31,4,.183,.044);
      if(v!==14){
        for(const s of both){
          link(g,[s*.086,.941,.065],[s*.181,.583,.219],.026,.041,shell,12);
          box(g,.222*s,.428,.226,.06,.324,.108,.022,color);
          can(g,.245*s,.552,.021,.125,.29,metal,'x');
          stud(g,.139*s,.594,.275,.019);
        }
        for(let j=0;j<5;j++)box(g,0,.725-.104*j,-.394,.45,.047,.067,.014,metal);
      }
    }else if(v===11){
      casting(g,[[-.03,.24,.136,.138],[.116,.34,.22,.207],[.481,.58,.305,.245,.69],
        [.654,.581,.285,.249,.65],[.772,.308,.167,.215],[.814,.15,.138,.152]],shell);
      band(g,.795,.209,.064,joint);
      for(const s of both){
        link(g,[.51*s,.671,.221],[.069*s,.539,.321],.014,.023,metal,7);
        link(g,[.455*s,.335,.247],[.296*s,.118,.16],.017,.019,joint);
        for(let j=0;j<3;j++)box(g,.31*s,.52-j*.045,.298,.142,.02,.014,0,joint);
        box(g,s*.741,.455,0,.174,.376,.394,.065,shell).rotation.z=s*.124;
        can(g,s*.852,.498,0,.117,.027,alloy,'x');
        can(g,s*.867,.498,0,.091,.024,rubber,'x');
        for(let n=0;n<6;n++){
          const a=n*tau/6;
          can(g,s*.883,.498+.051*Math.cos(a),.051*Math.sin(a),.014,.018,trim,'x');
        }
      }
      box(g,0,.316,.273,.201,.165,.046,.019,color);
      vent(g,0,.317,.303,3,.134,.041);
    }else{
      box(g,0,.377,0,w*1.746,.706,.504,.125,shell);
      can(g,0,.324,0,w*.948,.699,shell,'y',w*.635,12).scale.z=.74;
      if(heavy){
        if(v===20){
          casting(g,[[.02,.336,.293,.29],[.339,.626,.458,.411,.76],[.708,.832,.485,.413],
            [.93,.809,.364,.402],[1.116,.577,.191,.306],[1.158,.372,.109,.195]],shell);
          for(const s of both){
            ball(g,s*.513,.878,-.055,.412,.346,.372,shell);
            link(g,[s*.079,.159,.438],[s*.548,.718,.401],.034,.055,color,6);
            link(g,[s*.596,.821,.331],[s*.29,1.137,.183],.018,.037,metal);
            for(let j=0;j<4;j++)box(g,s*.899,.696-j*.049,.329,.251,.023,.04,.003,joint);
          }
          can(g,.381,.765,.43,.073,.071,joint,'z');
          can(g,.381,.765,.478,.048,.031,red,'z');
        }else ball(g,0,.559,0,.813,.622,.456,shell);
        for(const s of both){
          ball(g,s*.857,.646,0,.323,.393,.371,shell);
          ring(g,s*.981,.635,0,.323,.019,joint,'x');
          can(g,1.144*s,.646,0,.149,.079,metal,'x');
          can(g,1.19*s,.646,0,.091,.039,joint,'x');
          box(g,s*.31,.518,.408,.481,.121,.076,.034,color).rotation.z=.212*s;
        }
        if(v!==20)can(g,.253,.7,.436,.04,.062,red,'z');
        for(let j=0;j<4;j++)box(g,0,.246-j*.093,.342,.532-j*.047,.073,.148,.025,joint);
      }else if(v===23){
        band(g,.735,.302,.109,alloy);
        for(const s of both){
          link(g,[s*.185,.87,.105],[s*.411,.522,.148],.025,.051,trim);
          cable(g,[[s*.114,.104,.27],[s*.344,-.019,.342],[s*.341,-.328,.234],[s*.173,-.446,.205]],.037,alloy);
          can(g,.417*s,.418,.214,.07,.132,metal,'z');
        }
        box(g,0,.468,.376,.604,.387,.104,.043,alloy);
        box(g,0,.468,.432,.46,.294,.043,.023,rubber);
        for(let j=-1;j<=1;j++)box(g,j*.132,.524,.469,.084,.066,.043,.01,j===0?red:led);
        vent(g,0,.403,.471,3,.337,.047);
      }else{
        box(g,0,.439,.29,w*1.343,.307,.154,.041,color);
        vent(g,0,.462,.383,3,w*.883,.058);
        box(g,0,.234,.265,.224,.072,.066,.008,led);
      }
    }
    if(v===23){
      for(let j=0;j<6;j++)can(g,0,-.012-j*.064,0,.269,.029,metal);
      for(const sign of both){
        can(g,.19*sign,-.19,.225,.029,.425,trim);
        can(g,.14*sign,-.19,.204,.013,.425,copper);
      }
      box(g,0,.183,.329,.291,.107,.153,.022,metal);
      can(g,0,.178,.411,.039,.038,amber,'z');
    }
    can(g,0,-.219,0,w*.352,.599,joint);
    for(let j=0;j<7;j++){
      const x=(j-3)*w*.139;
      cable(g,[[x,.069,.189],[x*1.114,-.167,.147],[x*.692,-.295,.135],[x,-.438,.207]],.021,[brass,copper,metal,rubber][j%4]);
    }
    can(g,0,-.471,0,w*.729,.274,shell,'y',w*.503,10);
    for(const s of both){
      const leg=group(g,w*.478*s,-.563,0);
      ball(leg,0,0,0,.145,.144,.15,metal);
      for(let j=0;j<2;j++){
        const section=group(leg,0,-.317-j*.607,-.013);
        section.rotation.x=j?-.125:.125;
        can(section,0,0,0,.086,.637,joint);
        can(section,0,.009,0,slender?.109:.169,.464,shell,'y',slender?.075:.121,12);
        box(section,0,.023,slender?.09:.145,.083,.407,.053,.01,color);
        can(section,0,-.274,0,.127,.304,metal,'x');
        can(section,s*.156,-.274,0,.084,.031,brass,'x');
      }
      box(leg,0,-1.279,.071,.302,.188,.52,.042,shell);
      box(leg,0,-1.366,.091,.326,.064,.563,.021,rubber);
      const arm=group(g,s*(w+.064),.555,0);
      arm.rotation.z=s*.13;
      ball(arm,0,0,0,.182,.179,.179,metal);
      can(arm,s*.05,0,0,slender?.189:.228,.229,shell,'x');
      can(arm,s*.173,0,0,.116,.041,color,'x');
      if(heavy){
        can(arm,0,-.314,0,.241,.536,shell,'y',.173);

      }
      can(arm,0,-.389,0,.082,.596,metal);
      can(arm,0,-.353,0,slender?.087:.138,.336,shell);
      if(v===11||slender)for(const side of both){
        can(arm,side*.084,-.381,.058,.026,.518,trim);
        can(arm,side*.084,-.464,.058,.034,.193,joint);
      }
      const elbow=group(arm,0,-.64,0);
      elbow.rotation.x=s===1?-.67:-.237;
      can(elbow,0,0,0,.134,.25,metal,'x');
      can(elbow,.128*s,0,0,.081,.031,brass,'x');
      if(heavy){
        for(const side of both){
          can(elbow,side*.066,-.369,.164,.064,.468,metal);
          can(elbow,side*.066,-.605,.164,.053,.086,black);
        }
        can(elbow,0,-.351,0,.179,.543,shell,'y',.141);
        for(let i=0;i<4;i++)band(elbow,-.303-i*.056,.177,.033,color);
      }
      can(elbow,0,-.297,0,.081,.523,joint);
      can(elbow,0,-.277,0,slender?.101:.128,.377,shell,'y',.097,12);
      for(let j=0;j<3;j++)can(elbow,0,-.398-j*.047,0,.103,.02,color);
      box(elbow,0,-.596,0,.151,.155,.174,.023,shell);
      for(let j=-1;j<=1;j++)box(elbow,-.016*s,-.741,j*.058,.061,.158,.049,.012,shell).rotation.z=-s*.211;
      box(elbow,-.078*s,-.667,.085,.063,.133,.057,.011,metal);
    }
  }
  function chassis(g,v){
    if(v===12)return sphere(g);
    if(v===13||v===24||v===30){
      barrel(g,v);
      if(v===13)for(const s of both)box(g,1.268*s,-.5,.381,.298,.732,.059,.021,shell);
      // Batch positions inside a child so joint offsets stay independent.
      if(v===13){
        const inner=new T.Group();inner.add(...g.children.slice());g.add(inner);
        inner.scale.y=.868;inner.position.y=-.082;
      }
      return;
    }
    if(v===16)return twoLegged(g);
    if(v===17)return oneWheel(g);
    if([19,25,27].includes(v))return spider(g,v);
    if(v===21)return destroyer(g);
    if([9,10,28].includes(v))return utility(g,v);
    if(v>=6)return humanoid(g,v);
    if(v===0){barrel(g,v);return}
    if(v===1){sphere(g);return}
    const hover=v===3,walker=v===4;
    if(hover)for(let j=0;j<4;j++){
      const leg=around(g,(j+.5)*pi/2,-.54,.366);
      const upper=group(leg,0,0,0);upper.rotation.x=-.87;
      can(upper,0,-.393,0,.076,.82,metal);
      can(upper,0,-.193,0,.127,.321,joint);
      const claw=group(upper,0,-.77,0);claw.rotation.x=1.183;
      can(claw,0,0,0,.109,.215,joint,'x');
      can(claw,0,-.364,0,.054,.738,alloy);
      for(const s of both)box(claw,s*.068,-.76,0,.052,.219,.08,.011,rubber).rotation.z=-s*.45;
    }
    const width=hover?1.58:walker?1.385:2.116;
    const base=group(g,0,hover?.214:0,0);
    if(v===5){
      can(base,0,-.153,0,1.166,1.37,shell,'y',.762,12);
      band(base,.478,1.19,.123,color,12);
      band(base,-.816,.816,.13,metal,12);
    }else{
      box(base,0,-.041,0,width,1.045,1.55,.137,shell);
      box(base,0,-.481,0,width+.056,.172,1.613,.066,color);
      box(base,0,.418,0,width+.024,.163,1.57,.065,alloy);
    }
    band(base,.569,.703,.201,joint);
    band(base,.62,.738,.044,brass);
    for(const s of both){
      const station=group(base,0,0,0);if(s===-1)station.rotation.y=pi;
      const z=v===5?1.023:.781;
      box(station,0,-.028,z,width*.744,.707,.139,.042,metal);
      box(station,0,-.022,z+.079,width*.71,.63,.092,.03,shell);
      for(let j=-1;j<=1;j++){
        const part=group(station,j*width*.221,0,z+.14);
        box(part,0,0,0,width*.194,.487,.085,.026,j===0?color:joint);
        if(j===0)lens(part,0,.037,.057,.127,1);
        else{
          vent(part,0,.026,.049,5,width*.139,.073);
          box(part,0,-.182,.054,.154,.035,.025,.008,j>0?led:amber);
        }
      }
      for(const sign of both){
        stud(station,sign*width*.321,.266,z+.13,.021);
        stud(station,sign*width*.321,-.309,z+.13,.021);
        const handle=sign*width*.365;
        cable(station,[[handle,.48,.159],[handle,.594,.2],[handle,.605,.617],[handle,.47,.644]],.025,brass);
      }
      const p=group(base,s*(width/2+.041),-.079,0);
      if(hover){
        for(let k=0;k<10;k++){
          const fin=around(group(p,s*.469,0,0),k*tau/10,0,.321);
          box(fin,0,0,0,.089,.49,.058,.019,metal);
          box(fin,0,0,.032,.04,.231,.014,0,joint);
        }
        can(p,s*.155,0,0,.171,.6,metal,'x');
        can(p,s*.469,0,0,.321,.953,shell);
        for(let j=-1;j<=1;j++)can(p,s*.469,j*.281,0,.344,.143,j?color:metal);
        can(p,s*.469,-.472,0,.27,.134,led);
        for(let j=0;j<5;j++)can(p,s*.469,.504+j*.06,0,.263-j*.035,.051,j%2?alloy:rubber);
      }else if(walker){
        can(p,.139*s,0,0,.311,.566,joint,'x');
        const leg=group(p,.262*s,0,0);
        for(let j=0;j<2;j++){
          box(leg,0,-.356-j*.643,-.171,.365,.861,.344,.042,j===0?color:metal).rotation.x=j?.445:-.445;
          can(leg,0,-j*.719,-j*.36,.245,.493,alloy,'x');
          can(leg,s*.26,-j*.719,-j*.36,.158,.071,joint,'x');
          can(leg,s*.306,-j*.719,-j*.36,.083,.073,brass,'x');
        }
        foot(leg,0,-1.82,0,.608);
      }else{
        const x=s*(v===5?.04:.09);
        box(p,x,-.759,0,.458,1.125,.893,.061,alloy);
        box(p,x,-.454,.461,.368,.852,.097,.045,color);
        vent(p,x,-.413,.52,6,.239,.074);
        can(p,x,0,0,.345,.631,joint,'x');
        can(p,x+s*.324,0,0,.238,.056,brass,'x');
        for(const t of both){
          can(p,x,-1.297,t*.583,.44,.658,black,'x');
          can(p,x+s*.338,-1.297,t*.583,.306,.087,metal,'x');
          can(p,x+s*.388,-1.297,t*.583,.21,.054,shell,'x');
          can(p,x+s*.417,-1.297,t*.583,.106,.063,color,'x');
          for(let k=0;k<10;k++){
            const f=group(p,x,-1.297,t*.583);
            f.rotation.x=t*pi*k/9;
            box(f,0,.457,0,.717,.085,.136,.013,rubber);
          }
        }
        for(let j=-3;j<=3;j++)for(const t of both)box(p,x,-1.297+t*.454,j*.152,.715,.089,.131,.015,rubber);
        box(p,x,-1.294,0,.612,.778,1.236,.022,metal);
      }
    }
    if(hover){
      for(let j=0;j<5;j++)band(base,-.615-j*.113,.629-j*.063,.119,j===4?led:j%2?alloy:joint);
    }else{
      box(base,0,-.725,0,width*.69,.432,1.263,.08,metal);
      for(let j=-3;j<=3;j++){
        box(base,j*.119,-.81,.623,.068,.209,.091,.017,joint);
        box(base,j*.119,-.81,.669,.038,.126,.017,.006,j===0?led:alloy);
      }
      for(const s of both)cable(base,[[s*.46,-.854,.53],[s*.49,-1.041,.402],[s*.516,-.97,-.081],[s*.46,-.863,-.43]],.036,copper);
    }
  }

  const root=group(scene,0,0,0),neck=group(root,0,.67,0);
  const joints={body:group(root,0,0,0),head:group(neck,0,0,0),optic:group(neck,0,.58,.89),gear:group(neck,.519,.833,-.227)};
  const makers={body:chassis,head,optic,gear};
  let design;
  function applyFinish(config){
    shell.color.set(config.shell);color.color.set(config.stripe);
    const finish=finishes[config.finish]||finishes[4];
    shell.roughness=config.finish===3?.42:finish[3];
    shell.metalness=config.finish===3?.823:finish[4];
  }
  function update(config){
    design=config;
    applyFinish(config);
    for(const [key,parent] of Object.entries(joints)){
      const id=config[key],old=parent.userData.unit;
      if(old?.userData.id===id)continue;
      if(old){
        parent.remove(old);
        old.traverse(m=>m.geometry?.dispose());
      }
      const unit=new T.Group();
      makers[key](unit,id);
      batchStatic(T,unit);
      if(key==='body'&&[6,29].includes(id)){
        const arm=new T.Group();
        forearm(arm);batchStatic(T,arm);
        arm.position.set(-.973,1.276,.043);
        arm.rotation.z=.151;
        arm.name='greeting';
        unit.add(arm);
      }
      parent.add(unit);unit.userData.id=id;parent.userData.unit=unit;
    }
    const [depth,height,socket]=droidMounts[config.head];
    joints.optic.position.set(0,height,depth);
    joints.gear.position.set([6,11,12,16,17].includes(config.head)?.38:.519,socket,-.227);
    joints.gear.visible=config.gear!==5||![7,11,18,19,20].includes(config.head);
    joints.gear.scale.setScalar(config.gear===5?.42:1);
    neck.scale.setScalar(droidScale(config));
  }
  function render(pose){
    const {w,h,mini}=pose;
    if(w<1||h<1)return;
    const zoom=pose.zoom||1;
    const key=[w,h,mini,design.body,zoom].join(':');
    if(canvas.dataset.size!==key){
      canvas.dataset.size=key;engine.setSize(w,h,false);
      camera.aspect=w/h;
      const span=Math.max(droidSpan(design,mini),4.555*h/w);
      const focus=(1-1/zoom)*Math.max(.59,droidKits[design.body][6]*1.65);
      camera.position.y=.36+focus;camera.lookAt(0,focus,0);
      camera.fov=2*Math.atan(span/zoom/20)*180/pi;
      camera.updateProjectionMatrix();
    }
    positionDroid(pose);
    engine.render(scene,camera);
    if(pose.transmit){
      const [y,z]=transmitterTips[design.gear];
      const tip=new T.Vector3(0,y,z).applyMatrix4(joints.gear.userData.unit.matrixWorld).project(camera);
      return [(1+tip.x)*w/2,(1-tip.y)*h/2];
    }
  }
  function positionDroid({t,yaw,pitch,look,sleep,joy,wave,spin,lift,swap,which,energy,assembly=0,fit=1,blink=0,motion=0}){
    white.color.set(0xe9ffff).multiplyScalar(1-.94*sleep);
    red.color.set(0xff503a).multiplyScalar(1-.96*sleep);
    amber.color.set(0xffac45).multiplyScalar(1-.94*sleep);
    eyeGold.color.set(energy||0xffed99).multiplyScalar(1.52-1.39*sleep);
    const roller=[1,12].includes(design.body),hover=[3,19,25,27].includes(design.body);
    led.color.set(energy||design.light).multiplyScalar((1-.94*sleep)*(1+.55*joy));
    root.rotation.set(.065+pitch,yaw+spin,0,'YXZ');
    root.position.y=lift*(hover||roller?1:.22)+(hover?.108*Math.sin(t*2.4):0);
    const fixed=[9,10,28].includes(design.body);
    root.position.y+=droidLift(design.body);
    neck.position.y=droidKits[design.body][6];
    neck.position.z=design.body===20?.143:design.body===21?.156:0;
    neck.rotation.set(.09*sleep-(roller||hover?.128:.05)*joy,
      look*.32+.059*Math.sin(t*1.62)+wave*(design.head===6?.173:.59)*Math.sin(t*9.31),roller?.163*wave:.025*wave);
    if(design.head===6)neck.rotation.z=-.149+.036*Math.sin(t*1.47)+.092*wave;
    if(design.body===6||design.body===29){
      neck.position.x=.053;
      const arm=joints.body.userData.unit.getObjectByName('greeting');
      arm.rotation.z=.147+.027*Math.sin(t*2.3)+wave*.236*Math.sin(t*13);
      arm.rotation.x=wave*.17;
      root.position.y-=.058;
    }else neck.position.x=0;
    if(design.body===20)neck.rotation.y*=.22;
    if(fixed)neck.rotation.set(0,wave*.035*Math.sin(t*9),0);
    joints.body.position.y=roller?-.611:0;
    joints.body.rotation.set(roller?.273+Math.sin(t*1.24)*.17+joy*.58:0,roller?-.17:0,roller?-.115:0);
    joints.gear.rotation.z=.055*Math.sin(t*2.1)+.21*wave;
    for(const [key,joint] of Object.entries(joints)){
      const fitting=key===which;
      const travel=fitting?motion:0;
      const unit=joint.userData.unit;
      unit.rotation.set(0,key==='head'?-swap*1.24:key==='gear'?travel*4:0,key==='body'?travel*.085:0);
      const extend=key==='optic'?travel*.49+.169*travel*Math.sin(fit*21):0;
      unit.scale.set(1,key==='optic'?1-.88*blink:key==='gear'?1-.66*travel:1,1+extend);
      const d=(fitting?swap:0)+extend+assembly*({body:.32,head:.514,gear:1.017,optic:1.026}[key]);
      joint.userData.unit.position.set(0,key==='body'?-d:key==='optic'?0:d,key==='optic'?d:0);
    }
  }

  if(passenger){
    update(passenger);positionDroid(droidPortrait(passenger));
    return root;
  }

  // Use the existing renderer and the assembled meshes. Paint a row of small
  // views in the back buffer immediately before the normal workshop frame.
  const portrait=new T.OrthographicCamera(-2,2,2,-2,.1,40);
  const sheet=document.createElement('canvas'),tile=document.createElement('canvas');
  const atlas=sheet.getContext('2d',{willReadFrequently:true});
  const brush=tile.getContext('2d',{willReadFrequently:true});
  function finishImages(variants){
    positionDroid(droidPortrait(design));
    const bounds=new T.Box3().setFromObject(root,true);
    const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
    portrait.position.set(center.x,center.y,10);
    portrait.zoom=3.76/Math.max(size.x,size.y);
    portrait.updateProjectionMatrix();
    const ratio=engine.getPixelRatio();
    if(!canvas.dataset.size)engine.setSize(canvas.clientWidth,canvas.clientHeight,false);
    // Read back a whole sheet once per batch, even on high-DPI phones.
    const cols=3,rows=2;
    const pixels=Math.min(192,Math.floor(canvas.width/cols),Math.floor(canvas.height/rows));
    if(!pixels)return null;
    if(tile.width!==pixels){
      tile.width=tile.height=pixels;
      sheet.width=cols*pixels;sheet.height=rows*pixels;
    }
    const rect=engine.getViewport(new T.Vector4());
    const scissor=engine.getScissor(new T.Vector4());
    engine.setScissorTest(true);
    try{
      variants.forEach((variant,i)=>{
        applyFinish(variant);
        const x=i%cols*pixels,y=(rows-1-Math.floor(i/cols))*pixels;
        engine.setScissor(x/ratio,y/ratio,pixels/ratio,pixels/ratio);
        engine.setViewport(x/ratio,y/ratio,pixels/ratio,pixels/ratio);
        engine.render(scene,portrait);
      });
      atlas.clearRect(0,0,sheet.width,sheet.height);
      atlas.drawImage(canvas,0,canvas.height-sheet.height,sheet.width,sheet.height,
        0,0,sheet.width,sheet.height);
    }finally{
      engine.setScissorTest(false);
      engine.setScissor(scissor);
      engine.setViewport(rect);
      applyFinish(design);
    }
    return variants.map((_,i)=>{
      brush.clearRect(0,0,pixels,pixels);
      brush.drawImage(sheet,-(i%cols)*pixels,-Math.floor(i/cols)*pixels);
      return tile.toDataURL();
    });
  }
  return {update,render,finishImages};
}

function droidPortrait(row){
  return {w:196,h:196,t:0,yaw:row.body===6?-.13:-.29,pitch:0,look:.22,sleep:0,joy:0,
    wave:0,spin:0,lift:0,swap:0,which:'',mini:true,energy:null};
}

// For devices without WebGL, layer orthographic renders of the same meshes.
// Each offset is the center of the cropped image, in local model units.
function createFlatDroid(canvas,sharedSources,invalidate){
  const thumbnail=!!sharedSources;
  const centers={"body":[[0.066,-0.61],[0.001,0],[0.055,-0.613],[-0.005,-0.488],[0.067,-0.618],[0.055,-0.613],[-0.115,0.04],[-0.008,-0.144],[-0.008,-0.368],[0.008,-1.04],[0.008,-0.621],[-0.008,-0.397],[0.001,0],[0.062,-0.612],[-0.008,-0.396],[-0.008,-0.396],[-0.026,-0.453],[0.035,-0.326],[-0.008,-0.369],[0.056,-0.742],[-0.026,-0.378],[-0.162,-0.158],[-0.008,-0.144],[-0.008,-0.395],[0.066,-0.61],[-0.113,-0.465],[-0.026,-0.396],[0.019,-0.855],[0.008,-1.04],[-0.115,0.04],[0.066,-0.61]],"head":[[-0.02,0.519],[-0.022,0.568],[-0.022,0.497],[-0.024,0.493],[-0.061,0.494],[-0.028,0.5],[-0.049,0.966],[0.022,0.658],[-0.032,0.745],[-0.002,0.604],[-0.002,0.374],[-0.006,0.896],[-0.021,0.957],[-0.02,0.747],[0.197,0.754],[0.011,0.539],[-0.061,0.833],[-0.14,0.85],[-0.155,0.677],[-0.014,0.57],[-0.27,0.696]],"optic":[[0.017,0.004],[-0.009,0.004],[-0.006,-0.002],[-0.021,0.004],[-0.049,0.004],[-0.026,0.017],[0.01,0.002],[0.019,0.003],[-0.033,-0.013],[-0.006,-0.002],[-0.008,-0.002],[0.008,0.003],[-0.039,0.009],[-0.044,-0.014],[0,0.016],[0.011,-0.015],[0.028,0.002],[-0.017,-0.009],[0,0],[0.005,0.018]],"gear":[[-0.002,0.373],[0.012,0.373],[-0.031,0.285],[-0.012,0.174],[-0.021,0.309],[-0.004,0.128]]};
  const ctx=canvas.getContext('2d'),sources=sharedSources||new Map(),sprites=new Map();
  let design,pose;
  function update(row){design=row}
  function tint(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))}
  function image(key){
    const src=asset('art/bot-flat-'+key+'-'+design[key]+'.webp');
    if(!sources.has(src)){
      const img=new Image();
      img.onload=()=>{if(invalidate)invalidate();else if(pose)render(pose)};
      img.src=src;sources.set(src,img);
    }
    const img=sources.get(src);
    if(!img.naturalWidth)return;
    const light=pose.energy||design.light;
    const code=[design[key],design.shell,design.stripe,design.finish,light,pose.sleep>.55].join();
    if(sprites.get(key)?.code===code)return sprites.get(key).art;
    const art=document.createElement('canvas'),brush=art.getContext('2d');
    const downsample=thumbnail?4:1;
    art.width=Math.ceil(img.naturalWidth/downsample);art.height=Math.ceil(img.naturalHeight/downsample);
    brush.drawImage(img,0,0,art.width,art.height);
    const ink=tint(design.stripe),shell=tint(design.shell),led=tint(light);
    try{
      const map=brush.getImageData(0,0,art.width,art.height),data=map.data;
      for(let p=0;p<data.length;p+=4){
        const [r,g,b]=[data[p],data[p+1],data[p+2]];
        if(!data[p+3])continue;
        const isLight=g>r+65&&b>r+70;
        const trim=r>g+37&&g>b+6;
        const coat=(r>b+4&&r-g<38&&r>72)||(design.finish===3&&r>126&&g>=b-3);
        if(!isLight&&!trim&&!coat)continue;
        const target=isLight?led:trim?ink:shell;
        const strength=isLight?(pose.sleep>.55?.24:1):r/(trim?194:237);
        const glint=isLight?0:Math.max(0,b-218)*1.3;
        for(let j=0;j<3;j++)data[p+j]=target[j]*strength+glint;
      }
      brush.putImageData(map,0,0);
    }catch{/* file:// may disallow pixel readback. Keep the original material. */}
    sprites.set(key,{code,art});return art;
  }
  function render(next){
    pose=next;
    const {w,h,t,mini,spin,yaw,look,wave,joy,lift,swap,which,zoom=1}=pose;
    if(!w||!h)return;
    const ratio=thumbnail?1:Math.min(devicePixelRatio||1,2);
    if(canvas.width!==w*ratio||canvas.height!==h*ratio){canvas.width=w*ratio;canvas.height=h*ratio}
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
    const unit=Math.min(h/droidSpan(design,mini),w/4.555)*zoom;
    const neck=droidKits[design.body][6],optic=droidMounts[design.head];
    ctx.translate(w*.5,h*.5+unit*((1-1/zoom)*Math.max(.59,neck*1.65)-lift-droidLift(design.body)));
    ctx.scale(unit,unit);
    ctx.scale(Math.cos(yaw+spin)>.01?1:-1,1);
    ctx.rotate(Math.sin(yaw+.29+spin)*.09);
    function piece(key,x,y,scale=1){
      const art=image(key);if(!art)return;
      const [cx,cy]=centers[key][design[key]];
      ctx.save();ctx.translate(x,-y-(which===key?swap:0));ctx.scale(scale,scale*(key==='optic'?1-.87*(pose.blink||0):1));
      const resolution=thumbnail?50:200;
      const width=art.width/resolution,height=art.height/resolution;
      ctx.drawImage(art,cx-width/2,-cy-height/2,width,height);
      ctx.restore();
    }
    const roll=[1,12].includes(design.body);
    ctx.save();
    if(roll){ctx.translate(0,.611);ctx.rotate(-.21+Math.sin(t)*.12+joy*.34)}
    piece('body',0,0);ctx.restore();
    ctx.translate(look*.049,-neck-(pose.assembly||0)*.45);
    ctx.rotate((design.head===6?.107:0)+Math.sin(t)*.026+wave*Math.sin(t*9)*.107);
    const size=droidScale(design);ctx.scale(size,size);
    piece('head',0,0);
    piece('optic',-.267*optic[0],optic[1]-.07*optic[0]);
    const factor=design.gear===5?.42:1;
    if(design.gear!==5||![7,11,18,19,20].includes(design.head))piece('gear',.529,optic[2],factor);
    if(pose.transmit){
      const tip=ctx.getTransform().transformPoint({x:.529,y:-optic[2]-transmitterTips[design.gear][0]*factor-(which==='gear'?swap:0)});
      return [tip.x/ratio,tip.y/ratio];
    }
  }
  // Compose from the same decoded layers as the flat workbench. Avoid
  // recoloring the original full-resolution layers for every gallery card.
  let preview,tile;
  function finishImages(variants){
    if(!tile){
      tile=document.createElement('canvas');
      preview=createFlatDroid(tile,sources);
    }
    const layers=['body','head','optic','gear'].map(key=>{
      const src=asset('art/bot-flat-'+key+'-'+design[key]+'.webp');
      return sources.get(src);
    });
    if(layers.some(img=>!img?.naturalWidth))return null;
    return variants.map(variant=>{
      preview.update(variant);
      preview.render(droidPortrait(variant));
      return tile.toDataURL();
    });
  }
  return {update,render,finishImages};
}
