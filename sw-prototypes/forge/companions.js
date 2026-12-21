// The platform, character picker, and handstand all use the same rigs.
// The root of each character sits at the soles of their feet.
function forceFriend(T,base,baby,lesson=false){
  const {group,paint,lit,oval,loft,hoop,path,box,leather,brass,dark,hide}=costumeTools(T);
  const {sweep,pack}=sculpt(T);
  const skin=paint(baby?0x97ca86:0x88a538),rim=paint(baby?0xb3df97:0xa2b946);
  const shade=paint(baby?0x629864:0x627844),ear=paint(baby?0xe9957a:0xbb8560);
  const white=paint(0xfff6d6),silver=paint(0xebe6c9),ink=paint(0x171320,68,0x353a49);
  const iris=paint(baby?0x673720:0x754320),spark=lit(0xfffffa),copper=paint(0xca863b);
  const wool=paint(0xf0d4a9),trim=paint(0xd2a373),robe=paint(baby?0xb87b46:0xf2debe),seam=paint(baby?0x8d5633:0xb18a46);
  const height=baby?1.23:1.88,body=group(base),brow=group(base,0,height+.496,.086);
  const skull=group(brow),eyes=[],ears=[],arms=[];
  skin.emissive.copy(skin.color).multiplyScalar(.14);
  if(!baby)brow.scale.set(1.08,1.075,1.06);
  if(baby)brow.scale.set(1.14,1.08,1.12);
  // Taper the jaw, broaden the forehead and flare out the cheekbones.
  loft(skull,skin,[[-.641,.002,.002,.128],[-.615,.23,.277,.177],[-.56,.379,.411,.127],
    [-.451,.534,.534,.088],[-.274,.692,.631,.044],[-.113,.781,.67,.012],[.035,.805,.678],
    [.236,.777,.662],[.393,.707,.615],[.547,.576,.545],[.659,.399,.391],[.722,.173,.181],[.74,.002,.002]],48);
  const mouth=group(brow,0,-.391,.669);
  sweep(mouth,dark,[[-.181,.037,-.032,.001],[0,0,0,.019],[.186,.039,-.034,.001]]);
  sweep(mouth,rim,[[-.127,-.019,-.037,.001],[.017,-.042,-.011,.028],[.127,-.019,-.034,.001]]);
  sweep(skull,skin,[[0,.142,.651,.013],[0,-.08,.671,.053],[0,-.201,.695,baby?.079:.124],[0,-.247,.676,.032]],.96);
  for(const s of [-1,1]){
    // A rolled green rim and recessed coral pinna share the bend of the ear.
    const wing=group(brow,s*.632,.002,-.019);ears.push([wing,s]);
    if(!baby)wing.scale.set(.77,.92,1);
    const tip=baby?1.42:1.22;
    sweep(wing,skin,[[-s*.065,-.038,-.052,.163],[s*.209,-.071,-.013,.352],[s*.521,.004,-.013,.289],
      [s*.876,.139,-.077,.169],[s*1.09,baby?.19:.269,-.119,.098],[s*tip,baby?.224:.391,-.123,.002]],.42,18);
    sweep(wing,ear,[[s*.074,-.036,.093,.019],[s*.278,-.068,.094,.244],[s*.548,.013,.063,.191],
      [s*.88,.155,-.034,.103],[s*(tip-.091),baby?.222:.356,-.113,.002]],.32);
    sweep(wing,rim,[[s*.025,.207,.079,.004],[s*.28,.251,.089,.046],[s*.652,.269,.034,.044],
      [s*(tip-.081),baby?.237:.387,-.107,.003]]);
    sweep(wing,skin,[[s*.139,-.226,.12,.028],[s*.232,-.15,.161,.059],[s*.416,-.092,.123,.024],[s*.6,.027,.107,.001]]);
    const socket=group(brow,s*.343,-.068,.607);eyes.push(socket);
    socket.scale.z=baby?.88:.801;socket.rotation.y=s*.49;socket.rotation.z=s*(baby?.104:-.115);
    oval(socket,shade,0,.022,0,.266,.238,.12);
    oval(socket,baby?iris:white,0,.004,.027,.243,.203,.132);
    oval(socket,iris,-s*.026,baby?.009:-.007,.091,baby?.228:.143,baby?.196:.167,.095);
    oval(socket,copper,-s*.031,-.069,.144,baby?.176:.104,baby?.104:.081,.047);
    oval(socket,ink,-s*.028,baby?.033:.002,.13,baby?.203:.105,baby?.167:.132,.086);
    oval(socket,spark,-.074,.085,.207,.043,.041,.018);
    oval(socket,spark,.036,-.035,.213,.016);
    for(const v of [-1,1]){
      const h=v>0?(baby?.206:.167):-.192;
      sweep(socket,v>0?skin:rim,[[-.247,.009,.067,.007],[-.183,h*.801,.099,.028],[0,h,.103,.043],[.176,h*.76,.098,.034],[.25,.01,.069,.003]]);
    }
    sweep(skull,skin,[[s*.072,.088,.687,.015],[s*.233,baby?.187:.099,.639,.091],
      [s*.437,baby?.194:.139,.563,.105],[s*.643,.155,.412,.049],[s*.721,.189,.323,.002]]);
    oval(skull,shade,s*(baby?.039:.074),-.223,baby?.744:.762,.018,.009,.007);
    if(!baby){
      sweep(skull,rim,[[s*.087,.134,.699,.001],[s*.284,.161,.649,.031],[s*.497,.177,.526,.028],[s*.73,.233,.304,.001]]);
      sweep(skull,rim,[[s*.061,.08,.678,.004],[s*.151,.132,.699,.022],[s*.38,.207,.608,.016],[s*.627,.245,.447,.002]]);
      sweep(skull,shade,[[s*.184,-.268,.654,.002],[s*.319,-.304,.608,.018],[s*.481,-.254,.535,.026],[s*.58,-.187,.473,.002]]);
      sweep(skull,rim,[[s*.207,-.302,.646,.002],[s*.331,-.342,.597,.017],[s*.521,-.273,.49,.009],[s*.58,-.227,.445,.001]]);
      sweep(skull,shade,[[s*.139,-.227,.662,.002],[s*.217,-.292,.64,.013],[s*.284,-.395,.561,.014],[s*.271,-.452,.52,.001]]);
      sweep(skull,rim,[[s*.223,-.289,.667,.001],[s*.32,-.338,.604,.026],[s*.403,-.347,.573,.003]]);
      for(let j=0;j<11;j++){
        const y=.462-j*.063;
        sweep(skull,j%2?silver:white,[[s*.465,y,-.058,.021],[s*.689,y+.049,-.067,.046],[s*(.758+.043*(j%3)),y+.086-.019*j,-.13,.029],[s*(.815+.044*(j%3)),y+.17-.027*j,-.23,.001]]);
      }
    }
    // Clawed feet and draped outer robe over the under-tunic.
    const leg=group(body,s*(baby?.222:.258),0,.015);
    loft(leg,leather,[[.108,.137,.116],[.311,.192,.176],[.67,.22,.206]]);
    oval(leg,skin,0,.124,.106,.172,.136,.261);
    for(let j=-1;j<=1;j++){
      const toe=group(leg,j*.107,.062,.284);toe.rotation.y=j*.374;
      oval(toe,skin,0,.011,.018,.07,.068,.135);
      oval(toe,wool,0,.028,.122,.044,.038,.076);
    }
    const arm=group(base,s*.419,height-.213,.039);arms.push([arm,s]);
    const len=baby?.596:.884;
    loft(arm,robe,[[-len,.006,.006],[-len+.009,.279,.283],[-len+.297,.216,.248],[-.078,.237,.232],[.102,.152,.159],[.171,.011,.016]]);
    loft(arm,baby?wool:trim,[[-len-.026,.216,.22],[-len-.018,.306,.304],[-len+.088,.287,.294],[-len+.126,.219,.234]]);
    for(const k of [-1,1])sweep(arm,seam,[[k*.118,-len+.099,.25,.002],[k*.129,-len*.59,.183,.018],[k*.05,-.118,.223,.001]]);
    const hand=group(arm,0,-len-.041,.058);
    oval(hand,skin,0,0,.02,.136,.128,.121);
    for(let j=-1;j<=1;j++){
      const digit=group(hand,.086*j,-.078,.068);digit.rotation.z=j*.341;
      oval(digit,skin,0,-.045,.011,.053,.123,.059);
      oval(digit,wool,0,-.147,.006,.027,.047,.028);
    }
    if(!baby){
      sweep(skull,skin,[[s*.064,.103,.675,.001],[s*.122,.239,.666,.031],[s*.244,.324,.621,.012],[s*.298,.351,.576,.001]]);
      sweep(body,robe,[[s*.546,.193,.279,.025],[s*.46,.45,.263,.213],[s*.306,1.024,.319,.124],[s*.318,1.509,.318,.155],[s*.392,1.77,.19,.168],[s*.25,1.897,-.016,.043]],.85);
      sweep(body,trim,[[s*.491,.214,.391,.004],[s*.306,.554,.412,.034],[s*.178,1.095,.423,.042],[s*.181,1.545,.433,.044],[s*.269,1.818,.307,.015]]);
      sweep(body,hide,[[s*.141,1.061,.459,.042],[-s*.169,1.432,.412,.086],[-s*.234,1.721,.367,.076],[-s*.228,1.842,.05,.001]]);
    }
  }
  if(!baby)for(let j=0;j<3;j++){
    const y=.302+.081*j,z=[.645,.622,.59][j];
    sweep(skull,skin,[[-.437,y+.018,z-.141,.001],[-.224,y+.057,z-.045,.023],[0,y,z,.027],[.224,y+.057,z-.045,.023],[.437,y+.018,z-.141,.001]]);
  }
  loft(body,baby?robe:leather,[[.173,.53,.363],[.203,.674,.444],[.257,.69,.449],[height*.63,.476,.371],[height-.237,.54,.392],[height,.306,.253]]);
  loft(body,seam,[[.213,.688,.454],[.263,.693,.452]]);
  if(baby){
    for(const s of [-1,1]){
      sweep(body,seam,[[s*.421,.24,.344,.001],[s*.315,.53,.35,.042],[s*.304,.817,.312,.001]]);
      sweep(body,trim,[[s*.489,.24,.306,.001],[s*.374,.55,.334,.038],[s*.364,.817,.311,.001]]);
    }
    loft(body,wool,[[.843,.549,.454],[.875,.659,.521],[1.126,.666,.55],[1.226,.526,.421]]);
    sweep(body,trim,[[-.184,.224,.435,.012],[-.122,.592,.412,.041],[-.104,.891,.463,.028],[.152,1.196,.545,.014]]);
    for(let i=0;i<17;i++){
      const a=(i-8)*.195;
      oval(body,wool,.636*Math.sin(a),1.06+.059*Math.sin(a),.491*Math.cos(a),.121,.159,.106);
    }
  }else{
    loft(body,dark,[[.942,.541,.364],[1.089,.526,.358]]);
    for(const s of [-1,1]){
      sweep(body,trim,[[s*.593,.294,.337,.017],[s*.504,.681,.368,.034],[s*.401,1.216,.292,.002]]);
      sweep(body,hide,[[s*.164,.236,.432,.002],[s*.114,.526,.439,.047],[s*.079,.791,.421,.018],[s*.086,1.028,.431,.001]]);
      sweep(body,robe,[[s*.62,.224,.18,.005],[s*.601,.337,.178,.126],[s*.493,.856,.214,.098],[s*.446,1.319,.213,.098],[s*.376,1.63,.138,.107],[s*.314,1.771,.015,.008]]);
    }
    path(body,leather,.022,[[-.278,1.826,.272],[-.184,1.558,.463],[.031,1.306,.504],[.212,1.525,.457],[.271,1.792,.33]]);
    box(body,brass,.039,1.291,.515,.092,.152,.022);
    box(body,brass,0,1.014,.471,.176,.117,.026);
    if(!lesson){
      sweep(body,leather,[[.098,0,.812,.045],[.141,.399,.825,.038],[.105,.721,.834,.055],[.161,.941,.849,.088],[.045,1.081,.843,.116],[.089,1.27,.841,.108]],1);
      oval(body,hide,.066,1.239,.84,.165,.114,.139);
    }
  }
  for(const part of [body,skull,...eyes,...ears.map(r=>r[0]),...arms.map(r=>r[0])])pack(part);
  return (t,lean=0)=>{
    const breath=Math.sin(t*1.86),blink=Math.max(0,Math.sin(t*1.12))**131;
    brow.position.y=height+.496+.021*breath;
    brow.rotation.set(.044*breath,.139*Math.sin(t*.872),lean*.48+.045*Math.sin(t*1.6));
    eyes.forEach(eye=>eye.scale.y=(baby?1:.762)*(1-.93*blink));
    for(const [wing,s] of ears)wing.rotation.z=s*(.04*breath+.066*Math.sin(t*2.82))-.33*lean;
    for(const [arm,s] of arms){
      arm.rotation.z=s*(lesson?1.24:baby?.67:s>0?.364:.296)+.04*breath+lean*.9;
      arm.rotation.x=lesson?-.33:baby?-.792:s<0?-.676:-.285;
      if(baby&&s===1){arm.rotation.z=1.42+breath*.22;arm.rotation.x=-.88}
      if(!lesson&&!baby){
        const reach=new T.Vector3(.077-s*.419,s<0?-.339:-.477,.748);
        arm.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),reach.normalize());
        arm.scale.y=.934;
      }
    }
  };
}

// Faceted visor and cheek plates lie on the curved helmet instead of a face decal.
function helmetFriend(T,base,id){
  const {group,paint,lit,oval,loft,hoop,path,box,leather,brass,dark,hide,metal}=costumeTools(T);
  const {sweep,pack,surface}=sculpt(T);
  const clone=id===2,storm=id===3,boba=id===5,hunter=id>=4;
  const shell=paint(boba?0x5c7759:hunter?0xaab2b9:0xe4e7e6,43,hunter?0xc7d3df:0x748c9d);
  const bevel=paint(boba?0x93a380:hunter?0x676874:0xbdc4cd,54,0x99bdde);
  const stripe=paint(clone?0x2964ab:boba?0x973934:storm?0x242a30:0xc3ccd3,39,0x627286);
  const liner=paint(0x121824),glass=paint(0x080f16,55,0x344856),edge=paint(0x45566c,27);
  const red=lit(0xef6243),suit=paint(boba?0x71767a:hunter?0x423736:0x242332),cape=paint(boba?0x5a4636:0x383239);
  const body=group(base),head=group(base,0,3.655,.037),arms=[];
  // Wind the plates outwards and bevel the edges.
  function plate(g,m,pts,z,d=.044){
    const shape=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)));
    const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelThickness:.009,bevelSize:.008,bevelSegments:2});
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+z-p.getX(i)**2*.566);
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,m);g.add(mesh);
  }
  loft(body,suit,[[.993,.241,.239],[1.326,.522,.352],[1.938,.439,.331],[2.476,.571,.387],[2.687,.642,.332],[2.903,.34,.289],[3.255,.212,.222]]);
  loft(body,liner,[[2.716,.338,.323],[3.266,.328,.312]]);
  loft(body,hunter?leather:shell,[[1.371,.553,.407],[1.599,.522,.386]]);
  loft(body,hunter?suit:bevel,[[1.631,.441,.338],[2.222,.498,.36]]);
  if(hunter){
    loft(body,cape,[[2.698,.543,.418],[2.785,.688,.44],[3.041,.513,.428],[3.157,.379,.331]]);
    for(let j=0;j<5;j++){
      const x=(j-2)*.241;
      sweep(body,cape,[[x-.44,.286+.077*(j%3),-.59,.103],[x-.331,.964,-.487,.243],[x-.174,1.841,-.474,.218],[x,2.732,-.313,.214]],.42);
    }
    if(boba){
      box(body,shell,0,2.437,-.548,1.176,1.117,.461);
      for(const s of [-1,1])oval(body,bevel,s*.484,2.384,-.547,.213,.846,.201);
    }
  }
  for(const s of [-1,1]){
    const mirror=pts=>pts.map(([x,y])=>[s*x,y]);
    const leg=group(body,s*.31,1.29);leg.rotation.z=s*(s>0?.098:.182);leg.rotation.y=s*.246;
    loft(leg,suit,[[-1.226,.116,.136],[-.952,.17,.184],[-.64,.19,.183],[-.33,.217,.22],[.09,.251,.253]]);
    loft(leg,hunter?leather:shell,[[-1.115,.179,.194],[-.849,.201,.207],[-.64,.235,.227],[-.579,.204,.201]]);
    loft(leg,boba?suit:shell,[[-.44,.203,.232],[-.132,.244,.248],[.024,.249,.24]]);
    oval(leg,hunter?leather:shell,0,-1.156,.088,.219,.132,.356);
    box(leg,liner,0,-1.253,.089,.423,.061,.613);
    box(leg,boba?brass:shell,0,-.515,.184,.301,.224,.126,.084);
    box(leg,bevel,0,-.788,.191,.044,.272,.039);
    loft(leg,hunter?bevel:edge,[[-1.08,.189,.201],[-1.042,.192,.207]]);
    for(const z of [-.12,.12])oval(leg,metal,s*.201,-.55,z,.032,.039,.027);
    sweep(leg,bevel,[[-.142,-.529,.241,.001],[0,-.577,.256,.017],[.142,-.529,.241,.001]]);
    box(leg,hunter?dark:bevel,0,-1.126,.287,.323,.09,.081);
    if(hunter)for(const y of [-.84,-.943])box(leg,hide,0,y,.188,.324,.072,.041);
    plate(body,shell,mirror([[.034,2.226],[.131,2.146],[.44,2.156],[.607,2.453],[.479,2.676],[.209,2.716],[.034,2.619]]),.452,.098);
    plate(body,hunter?bevel:shell,mirror([[.027,2.093],[.129,2.023],[.382,2.04],[.326,1.751],[.02,1.672]]),.412);
    plate(body,bevel,mirror([[.111,2.234],[.414,2.251],[.553,2.478],[.446,2.211],[.153,2.19]]),.525);
    for(const z of [2.258,2.599])oval(body,metal,s*.112,z,.559,.019,.019,.012);
    if(clone)plate(body,stripe,mirror([[.116,2.403],[.441,2.57],[.463,2.492],[.13,2.327]]),.561);
    for(let j=0;j<3;j++){
      const x=.191+j*.155;
      box(body,hunter?hide:bevel,s*x,1.473,.409-.54*x*x,.131,.239,.12).rotation.y=s*x;
      box(body,hunter?leather:shell,s*x,1.536,.479-.54*x*x,.133,.093,.031).rotation.y=s*x;
    }
    const arm=group(base,s*.674,2.536,0);arms.push([arm,s]);
    loft(arm,liner,[[-1.299,.148,.146],[-.796,.157,.162],[-.182,.187,.189],[.091,.143,.154]]);
    loft(arm,boba?suit:shell,[[-.569,.176,.185],[-.511,.195,.203],[-.252,.217,.226]]);
    loft(arm,boba?stripe:shell,[[-1.198,.157,.159],[-1.054,.189,.179],[-.731,.208,.206],[-.699,.161,.152]]);
    oval(arm,boba?brass:clone?stripe:shell,0,-.057,0,.286,.317,.328);
    loft(arm,boba?brass:clone?stripe:shell,[[-.306,.267,.263],[-.097,.291,.331]]);
    loft(arm,bevel,[[-.339,.257,.261],[-.281,.277,.271]]);
    for(const n of [0,1]){
      const y=-.358-n*.159;
      loft(arm,hunter?hide:bevel,[[y-.024,.204,.213],[y,.204,.213]]);
    }
    box(arm,hunter?metal:bevel,0,-.866,.172,.181,.324,.061);
    for(let j=0;j<3;j++)box(arm,j===0&&hunter?red:edge,0,-.781-j*.054,.212,.119,.021,.022);
    oval(arm,liner,0,-1.313,.033,.157,.183,.163);
    oval(arm,liner,-s*.119,-1.299,.132,.061,.114,.067);
    for(let j=0;j<4;j++)oval(arm,suit,0,-1.423,-.092+j*.066,.137,.097,.044);
  }
  box(body,hunter?brass:bevel,0,1.463,.427,.24,.224,.067);
  box(body,hunter?metal:shell,0,1.463,.466,.161,.142,.028);
  if(hunter){
    sweep(body,leather,[[-.486,1.356,.302,.06],[-.232,1.729,.507,.087],[.094,2.162,.591,.091],[.428,2.632,.49,.093],[.493,2.886,.336,.047]]);
    for(let j=0;j<5;j++)box(body,brass,.064+j*.046,2.117+j*.068,.677-j*.012,.127,.039,.036).rotation.z=-.582;
    plate(body,liner,[[-.389,2.451],[-.189,2.451],[-.189,2.493],[-.389,2.493]],.561);
  }
  loft(head,shell,[[-.672,.513,.477],[-.604,.661,.551],[-.106,.707,.633],[.17,.718,.664],[.337,.692,.617],[.498,.609,.534],[.643,.458,.386],[.732,.29,.24],[.784,.016,.016]],48);
  for(const s of [-1,1]){
    const mirror=pts=>pts.map(([x,y])=>[s*x,y]);
    box(head,hunter?bevel:shell,s*.695,-.097,.012,.136,.532,.31,.065);
    box(head,boba?brass:edge,s*.759,-.06,.021,.045,.32,.154);
    if(hunter||clone){
      plate(head,boba||clone?stripe:bevel,mirror([[0,.202],[.657,.184],[.628,-.127],[.236,-.251],[.155,-.649],[0,-.687]]),.678,.068);
      plate(head,glass,mirror([[0,.119],[.627,.097],[.572,-.028],[.104,-.123],[.075,-.649],[0,-.672]]),.754);
      plate(head,edge,mirror([[.13,.101],[.604,.08],[.492,.054],[.148,.07]]),.763);
      plate(head,edge,mirror([[.225,-.61],[.316,-.266],[.605,-.132],[.571,-.414],[.463,-.531]]),.583);
      plate(head,shell,mirror([[.176,-.648],[.282,-.313],[.445,-.453],[.541,-.549],[.462,-.631]]),.641);
      if(clone){
        plate(head,liner,mirror([[0,-.501],[.474,-.414],[.408,-.315],[0,-.368]]),.771);
        oval(head,bevel,s*.453,-.449,.53,.159,.143,.183);
        oval(head,liner,s*.452,-.457,.698,.095,.081,.031);
      }
    }else{
      plate(head,glass,mirror([[.034,.033],[.321,.128],[.577,.076],[.546,-.053],[.318,-.137],[.127,-.099]]),.704,.079);
      plate(head,edge,mirror([[.108,.023],[.354,.094],[.496,.067],[.234,.017]]),.764);
      plate(head,bevel,mirror([[.052,-.113],[.354,-.169],[.571,-.078],[.539,-.299],[.326,-.394],[.105,-.28]]),.62);
      sweep(head,shell,[[s*.661,-.233,.187,.108],[s*.591,-.391,.461,.141],[s*.404,-.519,.567,.153],[s*.19,-.559,.643,.109]],1.08);
      for(let j=0;j<4;j++)box(head,edge,s*(.469+j*.043),-.399+j*.024,.702-j*.038,.012,.082,.012).rotation.z=-s*.354;
      plate(head,liner,mirror([[0,-.179],[.364,-.37],[.309,-.429],[0,-.299]]),.719);
      for(let j=0;j<3;j++)box(head,bevel,s*(.056+j*.093),-.273-j*.044,.768-j*.014,.033,.105,.018);
      oval(head,liner,s*.235,-.551,.754,.079,.071,.077);
      oval(head,metal,s*.235,-.551,.831,.049,.046,.017);
    }
  }
  if(!hunter){
    box(head,liner,0,-.569,.735,.252,.169,.112);
    for(let i=-2;i<=2;i++)box(head,edge,i*.042,-.569,.79,.018,.104,.011);
    if(storm)loft(head,glass,[[.137,.73,.714],[.219,.725,.721]]);
    else sweep(head,stripe,[[0,.18,.725,.134],[0,.507,.564,.137],[0,.746,.278,.107],[0,.787,.011,.088],[0,.702,-.33,.053]],.52);
  }
  if(boba){
    box(head,metal,.74,.63,0,.05,1.033,.052);
    box(head,liner,.701,1.102,.018,.235,.143,.152);
    box(head,red,.718,1.102,.097,.116,.041,.019);
    for(let j=0;j<5;j++)box(head,brass,-.249-j*.056,.309,.623-j*.024,.026,.114,.021);
  }
  pack(body);pack(head);arms.forEach(([arm])=>pack(arm));
  return t=>{
    head.rotation.y=.143*Math.sin(t*1.22);head.rotation.z=.038*Math.cos(t*1.26);
    for(const [arm,s] of arms){
      const signal=Math.max(0,Math.sin(.831*t+.32))**5;
      arm.rotation.z=s*((s<0?.213:.305)+.04*Math.sin(t*1.47));
      arm.rotation.x=s<0?-.182:-.391;
      if(s>0){arm.rotation.x-=signal*.81;arm.rotation.z+=signal*.32}
    }
  };
}
