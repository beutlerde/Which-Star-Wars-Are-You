// A small, articulated training figure. Clothes sit on the same skeleton for every look.
function makeJedi(T,root,flare,q){
  const {group,paint,lit,piece,oval,hoop,path,box,loft,metal,hide,dark,leather,brass}=costumeTools(T);
  const {sweep,surface}=sculpt(T);
  const look=q.look||hero.look,style=look.Hair;
  const color=k=>wardrobe[k][look[k]][3];
  const skin=paint(color('Face')),hair=paint(color('Color')),robe=paint(color('Robes')),pants=paint(color('Pants'));
  const shade=(mat,f)=>paint(mat.color.clone().multiplyScalar(f));
  const seam=shade(robe,.49),lining=shade(robe,1.57),cloth=paint(0xe7cea3),lip=shade(skin,.48),lock=shade(hair,1.27);
  const eye=paint(0x140f1b,99,0x3c2522),shine=lit(0xfffaff);
  const accent=paint([0x187780,0x653627,0x97bd71,0x5688b5,0xf39f3d,0x9f5271,0x953928,0xab7730][look.Robes]);
  skin.emissive.copy(skin.color).multiplyScalar(.29);
  hair.emissive.copy(hair.color).multiplyScalar(.066);
  const balancing=q.handstand;
  const pivot=group(root),figure=group(pivot),coat=group(figure),torso=group(figure,0,-.488);
  if(balancing){
    pivot.position.y=-2.424;figure.rotation.z=Math.PI;
    figure.scale.setScalar(.763);figure.position.y=2.025;
  }
  const skull=group(torso,0,1.988,.012),face=group(skull),cut=group(skull),eyes=[];
  const arms=[],legs=[];
  skull.scale.setScalar(1.047);
  // Each fabric region stays identifiable for the pre-rendered fallback layers.
  for(const [key,mats] of Object.entries({Robes:[robe,seam,lining],Face:[skin,lip],Color:[hair,lock],Pants:[pants]})){
    for(const m of mats)m.userData.region=key;
  }
  const cutId=look.Robes%4;
  // The desert and master outfits have a full hood and a long travelling cloak.
  if(cutId===1||look.Robes===7||(!balancing&&look.Robes===0)){
    oval(coat,seam,0,.465,-.337,.787,.49,.357);
    const mantle=group(coat,0,.48,-.412);mantle.rotation.z=balancing?0:.246;
    const drape=group(mantle);
    loft(drape,look.Robes?robe:accent,[[-2.52,.03,.005],[-2.513,1.012,.156],[-2.322,.963,.176],[-1.301,.769,.193],[-.435,.632,.193],[.238,.527,.181],[.316,.26,.116]]);
    for(const s of [-1,1]){
      sweep(drape,seam,[[s*.364,-2.483,-.138,.004],[s*.304,-2.104,-.163,.059],[s*.228,-.829,-.176,.021],[s*.194,-.146,-.16,.001]]);
      const cloak=group(mantle,s*.55,.01,.071);cloak.rotation.z=s*.145;
      loft(cloak,look.Robes?robe:accent,[[-2.56,.015,.015],[-2.54,.465,.25],[-2.313,.441,.244],[-.568,.31,.203],[-.163,.339,.255],[.155,.272,.248],[.311,.097,.078]]);
      path(cloak,seam,.043,[[s*.271,-2.468,.144],[s*.099,-1.043,.211],[0,.039,.26]]);
    }
  }
  oval(root,new T.MeshBasicMaterial({color:0x101220,transparent:true,opacity:.6}),0,-2.469,0,1.21,.154,.38);
  flare(root,0x81faff,0,-2.49,.046,3.55,.396).scale.y=.56;
  // The tunic has an undershirt, raised crossed lapels, sash, pouches and a belt clip.
  loft(coat,robe,[[-1.12,0,0],[-1.11,.678,.425],[-1.073,.695,.43],[-.345,.482,.341],[.323,.579,.376],[.58,.719,.4],[.727,.625,.311],[.86,.236,.215]]);
  loft(coat,seam,[[-1.108,.693,.43],[-1.045,.687,.434]]);
  oval(coat,cloth,0,.625,.273,.332,.292,.139);
  oval(coat,skin,0,.885,.04,.238,.389,.235);
  // Raised tabards follow the torso, with a stitched outer edge over the hem.
  oval(coat,accent,0,.634,.321,.289,.257,.129);
  for(const s of [-1,1]){
    const points=[[-.407,-1.231,.38,.155],[-.364,-1.072,.396,.149],[-.315,-.674,.383,.12],
      [-.217,-.298,.391,.135],[-.057,.095,.449,.153],[.162,.397,.469,.164],[.381,.696,.346,.154],[.362,.825,.221,.103]];
    const panel=lining.clone();panel.side=T.DoubleSide;
    function edge(x,y,z,r,v){
      return [s*(x+v*r),y+.083*v*(y<-1?1:0),z+.028*s+.032*(1-v*v)-v*x*.124];
    }
    surface(coat,panel,points.map(row=>[-1,-.5,0,.5,1].map(v=>edge(...row,v*s))));
    for(const v of [-1,.83]){
      path(coat,v===-1?seam:brass,v===-1?.022:.011,points.map(row=>edge(...row,v)));
    }
    for(const offset of [0,.071]){
      const row=points[0].slice();row[1]+=.066+offset;row[2]+=.019;
      path(coat,offset?brass:accent,offset?.012:.033,[-1,-.5,0,.5,1].map(v=>edge(...row,v)));
    }
    sweep(coat,seam,[[s*.198,-1.093,.412,.002],[s*.16,-.911,.425,.026],[s*.087,-.627,.41,.006]]);
    sweep(coat,lining,[[s*.295,-.088,.337,.003],[s*.439,.067,.26,.031],[s*.544,.217,.15,.001]]);
    const leg=group(figure,s*.317,-.811,.014);legs.push(leg);leg.rotation.z=s*.078;leg.rotation.y=s*.282;
    loft(leg,pants,[[-1.2,.16,.194],[-.85,.216,.214],[-.797,.214,.225],[-.699,.224,.243],[-.629,.213,.232],[-.591,.248,.242],[-.279,.286,.308],[.051,.233,.268]]);
    loft(leg,leather,[[-1.51,.194,.189],[-1.242,.187,.197],[-.891,.238,.255],[-.853,.263,.273],[-.768,.268,.273],[-.739,.214,.214]]);
    box(leg,hide,0,-1.145,.17,.292,.467,.11);
    for(const y of [-.921,-1.281]){
      box(leg,dark,0,y,.222,.355,.068,.041);
      box(leg,brass,s*.109,y,.251,.097,.076,.028);
    }
    if(look.Pants%2===1){
      box(leg,metal,0,-.641,.227,.31,.277,.077);
      box(leg,pants,0,-.64,.282,.265,.191,.052);
    }
    const foot=group(leg,0,-1.494,.172);foot.rotation.z=balancing?-s*.078:s<0?.34:-.383;
    loft(foot,dark,[[-.211,.003,.003],[-.207,.253,.406],[-.189,.296,.449],[-.122,.304,.452],[-.088,.239,.406]]);
    loft(foot,hide,[[-.146,.302,.45],[-.118,.301,.451]]);
    for(const y of [-.768,-.836])loft(leg,y===-.768?hide:dark,[[y-.034,.266,.276],[y,.268,.278]]);
    oval(foot,leather,0,-.011,0,.3,.184,.432);
    oval(foot,hide,0,-.042,.186,.291,.131,.295);
    const shoulder=group(torso,s*.581,1.047,.013);
    const sleeve=group(shoulder);
    oval(sleeve,robe,0,-.108,0,.248,.314,.285);
    if(cutId>=2){
      oval(sleeve,cutId===2?seam:metal,0,-.077,0,.307,.288,.313);
      hoop(sleeve,cutId===2?lining:brass,0,-.193,0,.284,.031).rotation.x=Math.PI/2;
      box(sleeve,cutId===2?leather:dark,0,-.067,.306,.151,.106,.024);
      box(sleeve,brass,0,-.067,.324,.097,.025,.02);
    }
    loft(sleeve,robe,[[-.694,.257,.262],[-.401,.218,.207],[-.069,.246,.257]]);
    const elbow=group(shoulder,0,-.612,0);
    oval(elbow,robe,0,-.03,0,.242,.227,.246);
    loft(elbow,robe,[[-.538,.305,.32],[-.239,.251,.262],[.045,.216,.222]]);
    loft(elbow,seam,[[-.559,.002,.001],[-.551,.316,.327],[-.477,.306,.318]]);
    loft(elbow,accent,[[-.459,.311,.318],[-.374,.289,.302]]);
    loft(elbow,brass,[[-.375,.29,.302],[-.36,.288,.297]]);
    for(const j of [-1,1]){
      sweep(elbow,lining,[[j*.154,-.349,.255,.004],[j*.13,-.243,.228,.026],[j*.119,-.105,.211,.002]]);
      sweep(sleeve,seam,[[j*.188,-.58,.174,.003],[j*.17,-.49,.152,.019],[j*.126,-.379,.17,.001]]);
    }
    oval(elbow,cloth,0,-.577,0,.164,.172,.171);
    oval(elbow,skin,0,-.757,0,.152,.222,.129);
    oval(elbow,skin,-s*.132,-.736,.081,.073,.123,.071);
    if(balancing){
      oval(elbow,skin,0,-.931,.081,.19,.092,.25);
      for(let j=0;j<4;j++)oval(elbow,skin,j*.08-.12,-.955,.25,.051,.054,.19);
    }else for(let j=0;j<4;j++)oval(elbow,skin,0,-.876,.089-j*.062,.123,.111,.05);
    arms.push({shoulder,sleeve,elbow,s});
  }
  loft(coat,accent,[[-.542,.61,.468],[-.094,.563,.462]]);
  for(const y of [-.513,-.14])loft(coat,brass,[[y-.014,.604,.465],[y+.012,.604,.465]]);
  const clasp=group(coat,.394,.431,.451);
  clasp.rotation.z=-.586;
  hoop(clasp,brass,0,0,0,.111,.016);
  oval(clasp,accent,0,0,0,.109,.109,.026);
  for(const s of [-1,1])sweep(clasp,brass,[[0,-.071,.028,.004],[s*.045,-.014,.027,.014],[s*.068,.052,.027,.001]]);
  oval(clasp,brass,0,.018,.03,.013,.067,.011);
  loft(coat,leather,[[-.446,.622,.482],[-.221,.609,.479]]);
  for(const s of [-1,1]){
    box(coat,hide,s*.411,-.34,.343,.207,.329,.173);
    box(coat,leather,s*.411,-.272,.43,.211,.148,.051);
    oval(coat,brass,s*.41,-.297,.471,.029,.026,.016);
  }
  box(coat,brass,0,-.33,.466,.336,.221,.062,.046);
  box(coat,dark,0,-.33,.509,.23,.135,.026);
  box(coat,metal,0,-.33,.531,.16,.084,.025);
  const hilt=group(figure,-.611,-.637,.297);hilt.rotation.z=-.178;
  if(!balancing){
    hilt.position.set(-.59,.035,1.057);hilt.rotation.z=.36;
    const blade=lit(0xfaffff);
    loft(hilt,blade,[[.367,.061,.061],[2.774,.061,.061],[2.826,.001,.001]]);
    for(let i=0;i<20;i++)flare(hilt,palette[q.crystal],0,.452+i*.122,.005,.622,.46);
  }
  loft(hilt,metal,[[-.403,.001,.001],[-.39,.091,.091],[.29,.093,.093],[.33,.114,.114],[.398,.114,.114],[.399,0,0]]);
  for(let i=0;i<7;i++)hoop(hilt,i===6?brass:dark,0,-.316+i*.088,0,.093,.021).rotation.x=Math.PI/2;
  oval(hilt,lit(palette[q.crystal]),0,.121,.097,.046);
  // Wide cheekbones curve in to a soft, short chin.
  loft(face,skin,[[-.704,.006,.005,.184],[-.685,.143,.205,.175],[-.644,.269,.351,.151],
    [-.573,.399,.469,.112],[-.484,.531,.556,.077],[-.356,.645,.637,.034],
    [-.239,.698,.675,.012],[-.077,.721,.698],[.099,.735,.699],[.294,.72,.677],
    [.511,.628,.56],[.652,.46,.437],[.773,.01,.01]],56);
  const lashes=paint(0x301d25),iris=paint(0x813715,26),amber=paint(0xe58731);
  const sclera=paint(0xfff8f3,14),blush=paint(skin.color.clone().multiply(new T.Color(1.1,.64,.59)));
  const mouth=paint(0x542026),tongue=paint(0xe27b73);
  const streak=shade(hair,1.7),deep=shade(hair,.55);
  for(const mat of [streak,deep])mat.userData.region='Color';
  blush.userData.region='Face';
  for(const s of [-1,1]){
    const ear=group(face,s*.701,-.157,0);ear.rotation.z=-s*.28;
    oval(ear,skin,0,0,0,.13,.191,.122);
    oval(ear,blush,s*.035,.003,.083,.076,.122,.034);
    oval(ear,skin,s*.019,-.038,.109,.053,.054,.019);
    const socket=group(skull,s*.304,-.096,.635);
    socket.scale.z=.61;socket.rotation.y=s*.432;socket.rotation.z=s*.077;eyes.push(socket);
    oval(socket,sclera,0,.003,0,.227,.197,.088);
    const gaze=group(socket,-s*.018,.006,.028);
    oval(gaze,lashes,0,0,.022,.15,.185,.058);
    oval(gaze,iris,0,0,.032,.142,.17,.066);
    oval(gaze,amber,0,-.069,.064,.118,.099,.035);
    oval(gaze,eye,0,.022,.064,.111,.138,.051);
    oval(gaze,shine,-.049,.078,.112,.043,.041,.013);
    oval(gaze,shine,.058,-.061,.116,.015);
    sweep(socket,lashes,[[-s*.21,-.022,.015,.002],[-s*.154,.132,.029,.012],
      [0,.196,.016,.023],[s*.155,.139,.029,.026],[s*.218,.036,.009,.002]]);
    sweep(face,deep,[[s*.111,.11,.697,.013],[s*.174,.133,.682,.052],
      [s*.302,.193+(s===1?.031:0),.648,.052],[s*.438,.211,.56,.036],[s*.529,.156,.473,.001]],.43);

    for(const [a,b,z] of [[.343,-.32,.595],[.394,-.302,.57],[.438,-.337,.517]])oval(face,lip,s*a,b,z,.014,.013,.007);
  }
  sweep(face,skin,[[0,-.081,.668,.006],[0,-.219,.69,.052],[0,-.26,.695,.084],[0,-.299,.667,.018]],.71);
  sweep(face,lip,[[-.048,-.28,.724,.001],[0,-.294,.712,.009],[.047,-.28,.724,.001]]);
  const grin=group(face);grin.position.z=-.018;
  sweep(grin,mouth,[[-.204,-.391,.636,.004],[-.128,-.427,.644,.024],[0,-.449,.653,.051],
    [.117,-.419,.647,.037],[.204,-.369,.646,.003]],.44);
  sweep(grin,shine,[[-.149,-.414,.66,.002],[.005,-.426,.679,.018],[.151,-.402,.659,.001]],.37);
  sweep(grin,tongue,[[-.073,-.476,.667,.002],[0,-.481,.676,.013],[.085,-.46,.669,.001]]);
  // Hairstyle bases wrap well behind the ears. Layered, swept locks carry their own highlights.
  loft(cut,hair,[[-.574,.11,.124,-.316],[-.456,.537,.27,-.316],[-.215,.679,.37,-.314],
    [.073,.75,.476,-.269],[.292,.78,.609,-.124],[.466,.748,.674,-.045],
    [.662,.651,.59,-.041],[.805,.467,.47,-.023],[.878,.196,.217],[.893,.001,.001]],48);
  for(let j=-4;j<=4;j++){
    const x=j*.115,z=-.642+.706*x*x;
    sweep(cut,j%2?lock:hair,[[x*1.044,-.508+.137*Math.abs(j)*.25,z+.172,.004],
      [x,-.296,z+.063,.125],[x,.083,z-.041,.136],[x*.884,.464,z+.023,.121],[x*.648,.69,z+.206,.004]],.61);
  }
  function strand(points,m=hair,d=.62){
    sweep(cut,m,points,d);
    sweep(cut,streak,points.map(([x,y,z,w],i)=>[x,y+w*.18,z+w*d*.986,i&&i<points.length-1?w*.047:.001]),.36,6);
  }
  for(const s of [-1,1]){
    strand([[s*.71,-.146,.24,.001],[s*.683,.089,.284,.071],[s*.646,.35,.305,.128],[s*.48,.631,.238,.122],[s*.22,.75,.21,.004]],hair,.92);
    strand([[s*.828,.132,-.074,.001],[s*.74,.386,-.043,.081],[s*.566,.62,-.023,.139],[s*.29,.786,.01,.002]]);
  }
  if(style===2){
    for(let j=0;j<39;j++){
      const a=j*2.4,r=.714*Math.sqrt(j/39),x=r*Math.sin(a),y=.535+.397*Math.cos(r*2.17)-.149*Math.cos(a),z=r*Math.cos(a);
      oval(cut,j%3?hair:lock,x,y,z,.202,.215,.196);
      sweep(cut,lock,[[x-.099,y-.073,z+.159,.001],[x-.074,y+.077,z+.17,.039],[x+.049,y+.112,z+.17,.031],[x+.086,y+.026,z+.184,.001]]);
    }
  }else if(style===3||style===4){
    for(let i=-4;i<=4;i++){
      const x=i*.154,z=.629-.71*x*x;
      const delta=style===4?.21:.085;
      strand([[x-delta,.357+.095*Math.cos(x*5),z+.023,.004],[x-delta*.432,.591,z*.941,.125],[x*.75,.742,z*.707,.125],[x*.303,.891,.044,.01]],i%2?hair:lock,.87);
    }
    if(style===3){
      oval(cut,hair,0,.862,-.255,.385,.322,.377);
      hoop(cut,brass,0,.862,-.25,.377,.028).rotation.x=1.571;
    }else{cut.scale.y=.86;cut.position.y=.082}
  }else{
    strand([[.742,.108,.31,.002],[.657,.374,.396,.092],[.542,.592,.49,.144],[.358,.72,.399,.159],[.186,.769,.236,.002]]);
    strand([[.603,.256,.46,.002],[.535,.435,.531,.079],[.472,.576,.564,.113],[.32,.696,.544,.008]],lock);
    strand([[-.871,.232,.137,.002],[-.615,.438,.371,.133],[-.422,.686,.329,.214],[-.092,.769,.2,.117],[.259,.771,.21,.001]]);
    strand([[-.691,.061,.375,.002],[-.589,.326,.512,.124],[-.342,.587,.517,.211],[.103,.692,.469,.184],[.384,.594,.386,.001]],hair,.77);
    strand([[-.541,.204,.565,.002],[-.422,.409,.626,.104],[-.111,.575,.637,.159],[.166,.63,.574,.141],[.367,.585,.578,.005]],lock);
    strand([[-.281,.291,.705,.002],[-.17,.41,.707,.056],[.085,.527,.686,.121],[.258,.579,.61,.112],[.39,.607,.542,.001]]);
    strand([[-.671,.787,.263,.002],[-.368,.813,.308,.115],[-.115,.818,.392,.164],[.21,.764,.42,.144],[.391,.641,.491,.002]],lock);
    if(style===1){
      strand([[-.981,.691,.404,.002],[-.549,.678,.476,.141],[-.208,.829,.517,.209],[.196,.793,.429,.177],[.446,.486,.43,.003]]);
      strand([[-.81,1.015,.217,.002],[-.433,.899,.293,.137],[-.021,.941,.289,.179],[.372,.744,.357,.004]],lock);
    }
    if(style===5)for(let j=0;j<5;j++)strand([[-.32,1.261-j*.072,.266-j*.151,.001],[.019,1.048-j*.051,.326-j*.163,.154],[.142,.694,.333-j*.194,.054]],j%2?lock:hair,1);
  }
  if(style===0){
    for(let j=0;j<13;j++){
      const y=-.208-j*.062;
      oval(cut,j%2?hair:lock,.742+.022*(j%2),y,.193+.01*j,.053,.083,.057).rotation.z=j%2?-.6:.6;
    }
    for(const j of [1,9,10])oval(cut,brass,.753,-.208-j*.062,.193+.01*j,.069,.031,.067);
  }
  for(const g of [coat,face,cut,...legs,...arms.flatMap(a=>[a.sleeve,a.elbow])]){
    // Combine the rigid surfaces without baking the pose into the figure.
    const fixed=new T.Group();fixed.add(...g.children.slice());batchStatic(T,fixed);g.add(fixed);
  }
  // The left sole is the support point. Transform the contact through the leg
  // each frame so the mentor never slides off while the other leg moves.
  const foot=new T.Vector3(),mentor=balancing?group(pivot):null;
  const teach=balancing?forceFriend(T,mentor,false,true):null;
  if(mentor)mentor.scale.setScalar(.382);
  return t=>{
    if(balancing){
      const a=q.lean||0;
      pivot.rotation.z=-a;
      legs[0].rotation.z=-.132;
      legs[0].updateMatrix();
      foot.set(0,-1.671,.172).applyMatrix4(legs[0].matrix);
      figure.updateMatrix();
      mentor.position.copy(foot.applyMatrix4(figure.matrix));
      mentor.rotation.z=-.054;
      teach(t,a);
      legs[1].rotation.z=.336+a*.68+.13*Math.sin(t*2.1);
      skull.rotation.y=.106*Math.sin(t*2);skull.rotation.z=a*.59;
      for(const {shoulder,elbow,s} of arms){
        // Express the planted palm in the tilted figure's coordinates, then
        // solve the sleeve length and angle for the bent elbow.
        const dx=(s*.654*Math.cos(a)+.028*Math.sin(a))/.763-s*.581;
        const dy=(2.025+s*.654*Math.sin(a)-.028*Math.cos(a))/.763-.559;
        const reach=.981*Math.sin(s*.419);
        const length=Math.sqrt(dx*dx+dy*dy-reach*reach);
        shoulder.scale.y=length/(.612+.981*Math.cos(.419));
        shoulder.rotation.z=Math.atan2(dy,dx)-Math.atan2(-length,reach);
        elbow.rotation.z=s*.419;
        elbow.rotation.x=-.018;
      }
      return;
    }
    figure.rotation.y=-.339+q.yaw;
    legs[0].rotation.z=-.34;legs[0].scale.y=1.052;
    legs[1].rotation.z=.383;legs[1].scale.y=1.067;
    figure.rotation.x=clamp(q.tilt*.39,-.43,.43);
    torso.rotation.z=.017*Math.sin(t*1.912);
    skull.rotation.z=-.054;skull.rotation.y=.224+.093*Math.sin(t*1.4);
    for(const socket of eyes)socket.scale.y=1-.941*Math.max(0,Math.sin(t*1.532))**102;
    for(const {s,shoulder,elbow} of arms){
      const target=new T.Vector3(-.59+.078*s,.035-.195*s,1.057);
      const delta=target.sub(shoulder.position).sub(torso.position);
      shoulder.scale.y=delta.length()/1.395;
      shoulder.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),delta.normalize());
    }
  };
}

// Use the same pose and a region pass from the 3D model on devices without WebGL.
function drawFlatJedi(c,q,images,cue){
  const look=q.look||hero.look;
  function frame(file){
    if(!images.has(file)){
      const img=new Image();img.onload=cue;images.set(file,img);img.src=asset('art/'+file);
    }
    return images.get(file);
  }
  if(q.handstand){
    const pose=frame('inverted.webp');
    c.save();c.translate(0,2.424);c.rotate(q.lean);c.translate(0,-2.424);
    c.shadowBlur=0;if(pose.naturalWidth)c.drawImage(pose,-3,-3,6,6);c.restore();return;
  }
  const art=frame('padawan-'+look.Hair+'.webp'),mask=frame('cloth-'+look.Hair+'.png');
  if(!art.naturalWidth||!mask.naturalWidth)return;
  const key=JSON.stringify(look);
  let layer=images.get('figure');
  if(!layer||layer.title!==key){
    layer=document.createElement('canvas');layer.width=layer.height=art.naturalWidth;layer.title=key;
    const ctx=layer.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(mask,0,0);const n=art.naturalWidth;
    const areas=ctx.getImageData(0,0,n,n).data;ctx.clearRect(0,0,n,n);ctx.drawImage(art,0,0);
    const pixels=ctx.getImageData(0,0,n,n),p=pixels.data;
    const dye=name=>{
      const colors=wardrobe[name],base=colors[0][3],next=colors[look[name]][3];
      return [1,3,5].map(i=>parseInt(next.slice(i,i+2),16)/parseInt(base.slice(i,i+2),16));
    };
    const dyes=[null,dye('Robes'),dye('Face'),null,dye('Color'),dye('Pants')];
    for(let i=0;i<p.length;i+=4){
      const region=(areas[i]>128?1:0)+(areas[i+1]>128?2:0)+(areas[i+2]>128?4:0);
      if(dyes[region])for(let j=0;j<3;j++)p[i+j]*=dyes[region][j];
    }
    ctx.putImageData(pixels,0,0);images.set('figure',layer);
  }
  c.save();c.shadowBlur=0;if(Math.cos(q.yaw)<0)c.scale(-1,1);c.drawImage(layer,-3,-3,6,6);c.restore();
}
