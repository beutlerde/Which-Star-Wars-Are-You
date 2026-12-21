// Tavi, an amphibious scout. Character rig in the cave's six-unit coordinate system.
function costumeTools(T){
  const pi=Math.PI,vector=p=>new T.Vector3(...p);
  const paint=(color,gloss=14,specular=0x27201c)=>new T.MeshPhongMaterial({color,shininess:gloss,specular});
  const lit=color=>new T.MeshBasicMaterial({color});
  const leather=paint(0x653e34),hide=paint(0x915736),dark=paint(0x281f25);
  const metal=paint(0x606273,45,0xe8f1ff),brass=paint(0xd49852,44,0xffe4a2);
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  };
  function piece(parent,geo,mat,x=0,y=0,z=0){
    const obj=new T.Mesh(geo,mat);obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  function oval(parent,mat,x,y,z,a,b=a,c=a){
    const n=Math.max(a,b,c)>.23?28:14;
    const obj=piece(parent,new T.SphereGeometry(1,n,n*.5),mat,x,y,z);
    obj.scale.set(a,b,c);return obj;
  }
  function hoop(parent,mat,x,y,z,r,d){
    return piece(parent,new T.TorusGeometry(r,d,8,36),mat,x,y,z);
  }
  function path(parent,mat,r,points){
    const curve=new T.CatmullRomCurve3(points.map(vector));
    return piece(parent,new T.TubeGeometry(curve,points.length*4,r,8,false),mat);
  }
  function box(parent,mat,x,y,z,w,h,d,round=.035){
    const shape=new T.Shape(),a=w/2,b=h/2,r=Math.min(round,a,b);
    shape.moveTo(-a+r,-b);shape.lineTo(a-r,-b);shape.quadraticCurveTo(a,-b,a,-b+r);
    shape.lineTo(a,b-r);shape.quadraticCurveTo(a,b,a-r,b);shape.lineTo(-a+r,b);
    shape.quadraticCurveTo(-a,b,-a,b-r);shape.lineTo(-a,-b+r);shape.quadraticCurveTo(-a,-b,-a+r,-b);
    return piece(parent,new T.ExtrudeGeometry(shape,{depth:d,bevelSize:.009,bevelThickness:.009,bevelSegments:2,curveSegments:3}),mat,x,y,z-d*.5);
  }
  // Horizontal cross sections, with an offset along Z to sculpt the cheeks and snout.
  function loft(parent,mat,rows,n=32){
    const vertices=[],indices=[],uv=[];
    rows.forEach(([y,xr,zr,z=0],j)=>{
      for(let i=0;i<n;i++){
        const a=i*2*pi/n;
        vertices.push(Math.sin(a)*xr,y,z+Math.cos(a)*zr);
        uv.push(i/n,j/(rows.length-1));
        if(j>0){
          const k=j*n+i,h=j*n+(i+1)%n;
          indices.push(k-n,h-n,k,k,h-n,h);
        }
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);geo.computeVertexNormals();
    return piece(parent,geo,mat);
  }
  return {paint,lit,group,piece,oval,hoop,path,box,loft,dark,brass,metal,leather,hide};
}

function createCaveScout(T,root,flare,variant=0){
  const {paint,lit,group,piece,oval,hoop,path,box,loft,dark,brass,metal,leather,hide}=costumeTools(T);
  const pi=Math.PI,moon=variant===1,sun=variant===2;
  const skin=paint([0x85b978,0xa784dc,0xe48140][variant]),throat=paint(sun?0xffdfa2:moon?0xe6dbff:0xffdea3);
  const spot=paint(moon?0x392564:sun?0x613721:0x37654f),scale=paint(moon?0x6854ad:sun?0xb15122:0x558463);
  const rust=paint(0xb34928),saffron=paint(moon?0x1a657e:sun?0xe4dfc8:0xeb982f),red=paint(moon?0x26b6b5:sun?0x164573:0xcf4526),rim=paint(moon?0x82fafa:0xffba51);
  const cloth=paint(variant?0x4c516d:0xd6bf98),lamp=lit(0x9bfbff),white=lit(0xfffaff);
  const iris=paint(moon?0x268fbd:sun?0x8fc647:0xf69b25),ink=paint(0x0d1420,88,0x52677b);
  const actor=group(root),trunk=group(actor,0,-1),head=group(trunk,0,2.09,.04);
  const shadow=oval(root,new T.MeshBasicMaterial({color:0x031423,opacity:.58,transparent:true,depthWrite:false}),0,-2.27,-.62,1.26,.155,.12);
  const pool=flare(root,0x66faff,0,-2.31,-.75,3.74,.54);pool.scale.y=.45;
  const ripples=[0,1].map(()=>hoop(root,new T.MeshBasicMaterial({color:0x81daff,transparent:true,depthWrite:false}),0,-2.29,-.93,1,.012));
  const tail=group(trunk,-.16,-.11,-.35);
  tail.visible=!sun;
  path(tail,scale,.122,[[0,0,0],[-.59,-.45,-.02],[-1.27,-.63,0],[-1.66,-.36,.17],[-1.67,.06,.37]]);
  for(let i=0;i<3;i++)oval(tail,skin,-1.66,-.31+i*.15,.2+i*.064,.129,.047,.127);
  const tip=oval(tail,saffron,-1.57,.21,.41,.157,.36,.075);tip.rotation.z=-.44;
  path(tail,red,.027,[[-1.68,0,.477],[-1.58,.23,.48],[-1.47,.4,.45]]);

  // Flight suit, gaiters and boots. The feet stay planted as the upper body turns.
  for(const s of [-1,1]){
    const leg=group(actor,s*.327,-1,.015);leg.rotation.z=s*.128;leg.rotation.y=s*.25;
    loft(leg,cloth,[[-.86,.14,.15],[-.65,.204,.22],[-.54,.207,.231],[-.47,.19,.231],[-.42,.23,.228],[-.32,.21,.22],[-.15,.25,.253],[0,.185,.19]]);
    loft(leg,leather,[[-1.13,.195,.245],[-.79,.19,.21],[-.62,.222,.231],[-.61,.238,.24],[-.53,.245,.25],[-.528,.16,.17]]);
    box(leg,hide,0,-.765,.185,.28,.318,.08);
    for(const y of [-.69,-.81])box(leg,dark,0,y,.223,.305,.045,.045);
    box(leg,brass,s*.14,-.69,.25,.085,.07,.04);
    const boot=group(leg,0,-1.109,.131);boot.rotation.z=-s*.128;
    oval(boot,dark,0,-.084,0,.302,.115,.45);
    oval(boot,hide,0,.007,0,.291,.192,.443);
    oval(boot,leather,0,-.024,.225,.291,.137,.284);
    path(boot,brass,.015,[[-.224,-.085,.36],[0,-.086,.486],[.224,-.085,.36]]);
  }
  box(trunk,leather,0,.67,-.42,1.37,1.075,.446,.173);
  box(trunk,hide,0,.945,-.415,1.42,.45,.47,.13);
  // Collapsible receiver with a light at the tip.
  path(trunk,metal,.022,[[.597,1.13,-.42],[.8,1.69,-.43],[1.11,2.66,-.64]]);
  oval(trunk,brass,1.11,2.66,-.64,.062,.092,.062);
  oval(trunk,lamp,1.135,2.724,-.64,.042);
  loft(trunk,cloth,[[-.24,.02,.03],[-.23,.415,.291],[0,.522,.37],[.51,.49,.355],[.88,.592,.384],[1.137,.381,.24],[1.21,.02,.02]]);
  loft(trunk,leather,[[-.117,.55,.392],[.056,.543,.39],[.09,.41,.288]]);
  box(trunk,brass,0,-.013,.395,.27,.184,.073);
  box(trunk,dark,0,-.005,.44,.195,.112,.019);
  for(let j=-1;j<=1;j++)box(trunk,j?metal:lamp,j*.054,-.005,.452,.024,.066,.019);
  for(const s of [-1,1]){
    const panel=group(trunk,s*.33,.057,.126);panel.rotation.y=s*.41;
    loft(panel,saffron,[[0,.23,.15],[.079,.265,.183],[.48,.222,.24],[.78,.305,.243],[.95,.275,.18],[1.064,.142,.13],[1.1,.01,.012]]);
    path(panel,rust,.027,[[-s*.143,.09,.174],[-s*.138,.47,.228],[-s*.145,.74,.238],[-s*.08,.9,.182]]);
    box(panel,rust,0,.31,.23,.181,.208,.057,.018);
    box(panel,rim,0,.381,.26,.2,.06,.034,.014);
    const pouch=group(trunk,s*.474,-.085,.239);pouch.rotation.y=s*.446;
    box(pouch,leather,0,0,0,.235,.266,.187);
    box(pouch,hide,0,.069,.095,.249,.141,.055);
    oval(pouch,brass,0,.038,.13,.03,.03,.01);
  }
  // A leather cross-body harness and a little powered map reader.
  const sling=group(trunk,0,.483,.457);sling.rotation.z=-.714;
  box(sling,leather,0,0,0,.168,1.258,.047);
  for(const s of [-1,1])box(sling,hide,s*.057,0,.028,.01,1.217,.006);
  box(sling,brass,0,.303,.042,.207,.203,.028);
  box(sling,leather,0,.303,.061,.13,.128,.023);
  const nav=group(trunk,-.239,.341,.546);nav.rotation.z=-.21;
  box(nav,metal,0,0,0,.346,.369,.091);
  box(nav,dark,0,0,.054,.269,.282,.04);
  hoop(nav,brass,0,.027,.084,.094,.017);
  piece(nav,new T.OctahedronGeometry(.064),lamp,0,.027,.099).scale.y=1.29;
  flare(nav,0x36faff,0,.037,.129,.51,.82);
  for(let j=-1;j<=1;j++)oval(nav,j===1?red:lamp,j*.055,-.101,.083,.013);
  for(let j=0;j<3;j++){
    const fold=hoop(trunk,j===0?rust:red,0,.98+.076*j,.032,.519-.052*j,.132);
    fold.rotation.x=1.571;fold.rotation.z=-.16+j*.093;fold.scale.y=.873;
  }
  oval(trunk,red,-.488,.953,.343,.22,.182,.168);
  path(trunk,red,.115,[[-.47,.949,.33],[-.71,.86,.158],[-.94,.714,-.11],[-1.12,.729,-.35]]);

  oval(trunk,throat,0,1.28,.03,.367,.448,.305);
  // Rounded, wide cheek plates, a cream throat and a forward lower jaw.
  loft(head,skin,[[-.735,.01,.01,.04],[-.701,.45,.489,.051],[-.577,.777,.723,.056],
    [-.371,.999,.821,.064],[-.157,1.089,.848,.04],[.107,1.07,.803,.01],[.381,.977,.759],
    [.6,.857,.677],[.76,.699,.585],[.867,.49,.41],[.92,.259,.211],[.931,0,0]],64);
  const jaw=group(head,0,-.474,.52);
  oval(jaw,throat,0,-.033,-.005,.812,.301,.495);
  oval(head,skin,0,-.287,.702,.791,.231,.421);
  for(const s of [-1,1]){
    oval(head,scale,s*.14,-.238,1.093,.071,.039,.019).rotation.z=-.42*s;
    oval(head,spot,s*.144,-.24,1.108,.047,.025,.013).rotation.z=-.42*s;
  }
  const mouth=group(head,0,-.443,.794);
  const smile=group(mouth),worried=group(mouth);
  // Shape the smile around the muzzle so that the profile stays readable on head turns.
  const smileLine=[[-.627,.076,.115],[-.41,-.011,.246],[0,-.055,.29],[.41,-.011,.246],[.627,.076,.115]];
  path(smile,dark,.022,smileLine);
  path(worried,leather,.023,[[-.461,-.079,.157],[-.277,-.015,.273],[0,0,.29],[.277,-.015,.273],[.461,-.079,.157]]);
  // Upper edge stays in place while the lower lip follows the hanging jaw.
  const lipGeo=new T.PlaneGeometry(1,1,32,1),edge=lipGeo.attributes.position;
  piece(smile,lipGeo,lit(0x321823));
  const tongue=oval(smile,lit(0xd46453),0,0,.3,.181,.045,.027);
  function grin(gap){
    for(let j=0;j<=32;j++){
      const u=j/16-1,curve=1-u*u;
      const y=.076-.131*curve,z=.116+.179*curve;
      edge.setXYZ(j,.625*u,y,z);
      edge.setXYZ(j+33,.625*u,y-gap*curve*curve,z-.023*curve);
    }
    edge.needsUpdate=true;
    tongue.position.y=-.047-gap*.762;
    tongue.scale.y=.221*gap;
  }
  const fins=[],eyes=[],arms=[];
  for(const s of [-1,1]){
    // Four curved spines stretch a single scalloped membrane on each cheek.
    const fin=group(head,s*.85,-.099,-.073);fin.scale.x=s;fins.push(fin);
    if(moon){
      // A pair of folded auditory sails with bright sensory filaments.
      for(let j=0;j<3;j++){
        const sail=group(fin,0,.32-j*.29,-.12);
        sail.rotation.z=-1.02-j*.49;
        const h=.788-.132*j;
        oval(sail,scale,0,h*.54,0,.167,h*.625,.114);
        oval(sail,red,0,h*.65,.055,.113,h*.475,.089);
        oval(sail,lamp,0,h*1.04,.101,.043);
      }
      path(head,spot,.048,[[s*.32,.58,0],[s*.48,.959,-.1],[s*.702,1.172,-.2]]);
      oval(head,rim,s*.702,1.172,-.2,.113);
      oval(head,lamp,s*.688,1.223,-.142,.052);
      path(head,throat,.034,[[s*.119,.682,.593],[s*.002,.558,.736],[s*.124,.423,.727]]);
    }else if(sun){
      // Big swept triangular ears, cheek tufts and a flight headset.
      const ear=group(fin,.014,.49,-.21);ear.rotation.z=-.59;
      loft(ear,skin,[[-.28,.174,.134],[.19,.448,.266],[.5,.397,.226],[1.14,.035,.03],[1.18,0,0]]);
      loft(ear,rust,[[.159,.168,.07,.212],[.322,.265,.087,.187],[.947,.01,.008,.108]]);
      oval(fin,dark,.201,.024,.024,.241,.319,.245);
      hoop(fin,brass,.201,.024,.22,.169,.028);
      oval(fin,red,.201,.024,.231,.136,.138,.04);
      for(let n=0;n<3;n++){
        const tuft=group(head,s*(.789-.06*n),-.208-n*.143,.3);
        tuft.rotation.z=-s*(1.797+.18*n);
        loft(tuft,throat,[[-.12,.216,.221],[.1,.202,.168],[.432,.001,.001]]);
      }
    }else{
    function web(u,v){
      const a=.607-v*1.463;
      const length=1.219-.424*v-.143*Math.abs(Math.sin(v*pi*3));
      return [length*u*Math.cos(a),(.5-v)*.359+length*u*Math.sin(a)+.114*u*u,
        -.52*u+.087*Math.sin(v*pi*3)*u+.126*Math.sin(u*pi)];
    }
    const data=[],cols=[],faces=[];
    for(let j=0;j<=36;j++){
      const v=j/36;
      for(let i=0;i<=12;i++){
        const u=i/12,k=j*13+i;
        data.push(...web(u,v));
        const col=new T.Color(0x913127).lerp(new T.Color(0xff7650),u).lerp(new T.Color(0xffcf62),Math.max(0,u-.76)*3.6);
        cols.push(col.r,col.g,col.b);
        if(j&&i)faces.push(k-14,k-13,k,k-14,k,k-1);
      }
    }
    const sheet=new T.BufferGeometry();
    sheet.setAttribute('position',new T.Float32BufferAttribute(data,3));
    sheet.setAttribute('color',new T.Float32BufferAttribute(cols,3));
    sheet.setIndex(faces);sheet.computeVertexNormals();
    piece(fin,sheet,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x331c12,emissive:0x581908}));
    for(let j=0;j<=3;j++){
      const line=Array.from({length:9},(_,k)=>web(k/8,j/3));
      path(fin,j===0?skin:saffron,j===0?.065:.03,line);
      oval(fin,rim,...line[8],j===0?.069:.032);
    }
    const edge=Array.from({length:37},(_,k)=>web(1,k/36));
    path(fin,rim,.021,edge);
    for(let j=1;j<=3;j++){
      const [x,y,z]=web(.74,(j-.5)/3);
      oval(fin,throat,x,y,z+.012,.033,.033,.021);
    }
    }
    // Pigment along the temples and under the eyes.
    for(const [x,y,z,r] of [[.961,.083,.403,.098],[.899,-.133,.536,.083],[.991,-.201,.376,.054],
      [.816,-.229,.633,.041],[.737,-.263,.723,.037],[.873,-.317,.492,.043],[.325,.503,.684,.064]]){
      oval(head,spot,x*s,y,z,r,r*.73,r*.484).rotation.y=s*.69;
    }
    for(const [x,y,z] of [[.785,-.145,.698],[.659,-.219,.896],[.534,-.26,1.01],[.866,-.257,.553]]){
      oval(head,throat,s*x,y,z,.036,.023,.027);
    }
    const socket=group(head,s*.49,.099,.627);
    socket.rotation.y=s*.092;
    oval(socket,scale,0,0,0,.457,.429,.255);
    oval(socket,spot,0,0,.067,.406,.381,.274);
    const lid=group(socket,0,0,.101);
    oval(lid,throat,0,0,.005,.371,.348,.274);
    const gaze=group(lid,-s*.037,0,.146);
    oval(gaze,dark,0,0,0,.309,.316,.178);
    oval(gaze,iris,0,0,.034,.284,.289,.17);
    oval(gaze,rim,0,-.032,.078,.238,.244,.13);
    oval(gaze,ink,0,.014,.091,.177,.237,.155);
    oval(gaze,white,-.074,.124,.222,.063,.054,.018);
    oval(gaze,lamp,.082,-.093,.215,.025,.026,.016);
    const brow=group(socket,0,.32,.155);
    path(brow,spot,.042,[[-.3,.014,0],[-.164,.095,.072],[.025,.11,.098],[.269,.04,.019]]);
    eyes.push({lid,brow,gaze,s});

    if(!variant){
    // Brass pilot goggles with layered dark lenses, a bridge and a strap.
    path(head,leather,.094,[[s*.63,.771,.396],[s*.874,.6,.091],[s*.923,.463,-.132],[s*.715,.386,-.541]]);
    const lens=group(head,s*.367,.791,.386);lens.rotation.y=s*.31;lens.rotation.x=-.25;
    oval(lens,leather,0,0,0,.385,.361,.26);
    hoop(lens,dark,0,0,.114,.298,.072);
    hoop(lens,brass,0,0,.176,.303,.042);
    hoop(lens,metal,0,0,.196,.251,.021);
    oval(lens,ink,0,0,.175,.246,.247,.093);
    oval(lens,lit(0x386581),-.027,.081,.248,.194,.057,.015).rotation.z=.291;
    oval(lens,lit(0xb8efff),-.1,.097,.268,.081,.015,.01).rotation.z=.291;
    for(let j=0;j<6;j++)oval(lens,dark,.306*Math.cos(j*pi/3),.306*Math.sin(j*pi/3),.216,.017);
    box(head,brass,s*.796,.624,.233,.148,.168,.162);

    }
    // Each arm has a separate elbow and wrist so the hand can wave past the gills.
    const shoulder=group(trunk,s*.566,.838,.003);
    oval(shoulder,saffron,0,-.129,0,.234,.305,.259);
    oval(shoulder,cloth,0,-.364,0,.181,.312,.208);
    path(shoulder,rust,.036,[[-.14,-.198,.151],[0,-.232,.248],[.14,-.198,.151]]);
    const elbow=group(shoulder,0,-.548,0);
    oval(elbow,cloth,0,-.196,0,.172,.363,.17);
    loft(elbow,leather,[[-.58,.162,.151],[-.296,.192,.197],[-.252,.178,.18]]);
    box(elbow,brass,0,-.369,.162,.196,.129,.057);
    box(elbow,dark,0,-.369,.196,.142,.085,.022);
    oval(elbow,lamp,0,-.369,.209,.028);
    const hand=group(elbow,0,-.588,0);hand.scale.x=s;
    oval(hand,skin,0,-.151,0,.174,.217,.094);
    for(let i=-1;i<=1;i++){
      const x=i*.159,y=-.533+Math.abs(i)*.089;
      path(hand,skin,.049,[[i*.085,-.201,0],[x*.814,-.333,.018],[x,y,.067]]);
      oval(hand,skin,x,y,.067,.068,.077,.064);
      oval(hand,throat,x,y,.119,.045,.048,.018);
    }
    path(hand,skin,.062,[[.073,-.114,0],[.211,-.151,.04],[.281,-.239,.09]]);
    oval(hand,skin,.28,-.243,.09,.072);
    arms.push({s,shoulder,elbow,hand});
  }
  if(!variant)box(head,brass,0,.819,.539,.196,.101,.107);
  else if(moon){
    for(const s of [-1,1])oval(head,lamp,s*.221,.576,.683,.052);
    oval(head,brass,0,.614,.676,.133,.157,.054);
    oval(head,lamp,0,.614,.726,.094,.108,.043);
    head.scale.set(.882,1.039,.965);
  }else{
    oval(head,dark,0,-.258,1.119,.157,.098,.086);
    for(const j of [-1,0,1]){
      const ridge=group(head,j*.205,.74,.19);ridge.rotation.z=-j*.53;
      loft(ridge,skin,[[0,.218,.226],[.125,.149,.166],[.404-.081*Math.abs(j),.002,.002]]);
    }
    path(head,metal,.033,[[1,-.126,.137],[.937,-.48,.666],[.646,-.529,.969]]);
    oval(head,dark,.618,-.531,.976,.13,.08,.067);
    oval(head,lamp,.574,-.51,1.04,.031);
  }

  // Batch the small fasteners, lenses and suit panels, leaving joints and
  // the flexible face separate. Bake each group in its own local frame.
  const joints=new Set([trunk,head,tail,jaw,mouth,...fins]);
  eyes.forEach(({lid,brow,gaze})=>[lid.parent,lid,brow,gaze].forEach(part=>joints.add(part)));
  arms.forEach(({shoulder,elbow,hand})=>[shoulder,elbow,hand].forEach(part=>joints.add(part)));
  joints.add(actor);
  for(const joint of joints){
    if(joint===mouth||joint===jaw||fins.includes(joint))continue;
    const batch=new T.Group();
    for(const child of [...joint.children]){
      if(!joints.has(child)&&child!==nav)batch.add(child);
    }
    if(batch.children.length>1)batchStatic(T,batch);
    joint.add(batch);
  }

  // Pose by the actual time of each rescue. There are no animation timers to leak into Wisdom.
  return function pose(t,lifts,freed,waved,still){
    const safe=lifts===3;
    const smooth=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)};
    const stand=safe?smooth((freed-.15)/.58):0;
    const relief=stand+(1-stand)*Math.min(2,lifts)*.241;
    const leap=safe&&!still?Math.max(0,1-((freed-.61)/.313)**2):0;
    const hello=safe?Math.min(freed-.65,waved,3):0;
    const wave=still?0:smooth(hello/.28)*(1-smooth((hello-1.56)/.64));
    const talk=safe&&!still&&hello>0&&hello<1.63;
    const wobble=still?0:Math.sin(t*2.33);
    const shiver=still?0:(1-stand)*Math.sin(t*21)*.013;
    actor.position.y=leap*.297;
    shadow.scale.x=1.26-leap*.452;
    trunk.rotation.z=(1-stand)*(-.034+shiver)+stand*.046*wobble+leap*.11;
    trunk.position.y=-1+.034*wobble;
    head.position.y=1.979+.092*relief+.024*wobble;
    head.rotation.set((1-stand)*.114-.112*leap,still?-.124:Math.sin(1.4*t)*.146-.094,
      -.085+.178*stand+.048*wobble-.183*leap+shiver);
    tail.rotation.z=.134*wobble-.11*stand;
    for(const [i,fin] of fins.entries()){
      const s=i?1:-1;
      fin.rotation.y=s*(.048+.379*(1-relief));
      fin.rotation.z=s*(-.04-.49*(1-relief)+.105*lifts/3+.071*Math.sin(t*3.57+i)+leap*.26);
    }
    worried.visible=!safe;smile.visible=safe;
    const gap=talk?.53+.435*Math.sin(22*hello):.24;
    if(safe)grin(.067+.106*gap);
    jaw.position.y=-.474-(safe?.072*gap:0);
    for(const {lid,brow,gaze,s} of eyes){
      const blink=still?0:Math.max(0,Math.cos(1.891*t-2.2))**258;
      lid.scale.y=1-.968*blink;
      gaze.visible=blink<.68;
      gaze.position.x=-s*.039+.039*Math.sin(t*1.42);
      gaze.position.y=(1-stand)*(-.047+.012*lifts)+.018*stand;
      brow.rotation.z=s*(-.299+.326*relief);
      brow.position.y=.316+.033*leap+.026*wobble;
    }
    for(const {s,shoulder,elbow,hand} of arms){
      const high=s===1?stand:0;
      shoulder.position.z=.003+.198*high;
      shoulder.rotation.z=s*(.44+.405*stand+.481*high+.087*wobble+.45*leap+.061*wave);
      elbow.rotation.x=-.697+.33*high;
      elbow.rotation.z=s*(-.61-.32*stand+high*1.87+.36*leap+.217*wave*Math.sin(hello*12));
      hand.rotation.z=s*(high*.492-.125+.072*wobble+wave*.32*Math.sin(hello*12+.7));
    }
    ripples.forEach((ring,i)=>{
      const phase=(t*.514+i*.5)%1;
      ring.scale.set(1+phase, .115+.168*phase,1);
      ring.material.opacity=stand*.47*(1-phase);
    });
  };
}
