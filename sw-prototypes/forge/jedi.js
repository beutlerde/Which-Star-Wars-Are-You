// A small, articulated training figure. Clothes sit on the same skeleton for every look.
function makeJedi(T,root,flare,q){
  const {group,paint,lit,piece,oval,hoop,path,box,loft,metal,hide,dark,leather,brass}=costumeTools(T);
  const look=q.look||hero.look,style=look.Hair;
  const color=k=>wardrobe[k][look[k]][3];
  const skin=paint(color('Face')),hair=paint(color('Color')),robe=paint(color('Robes')),pants=paint(color('Pants'));
  const shade=(mat,f)=>paint(mat.color.clone().multiplyScalar(f));
  const seam=shade(robe,.63),lining=shade(robe,1.32),cloth=paint(0xe7cea3),lip=shade(skin,.48),lock=shade(hair,1.27);
  const eye=paint(0x231e20,75,0x86766d),shine=lit(0xfffaff);
  const balancing=q.handstand;
  const pivot=group(root),figure=group(pivot),coat=group(figure),torso=group(figure,0,-.488);
  if(balancing){
    pivot.position.y=-2.424;figure.rotation.z=Math.PI;
    figure.scale.setScalar(.763);figure.position.y=2.025;
  }
  const skull=group(torso,0,2.051,.012),face=group(skull),cut=group(skull),eyes=[];
  const arms=[],legs=[];
  // Each fabric region stays identifiable for the pre-rendered fallback layers.
  for(const [key,mats] of Object.entries({Robes:[robe,seam,lining],Face:[skin,lip],Color:[hair,lock],Pants:[pants]})){
    for(const m of mats)m.userData.region=key;
  }
  const cutId=look.Robes%4;
  // The desert and master outfits have a full hood and a long travelling cloak.
  if(cutId===1||look.Robes===7){
    oval(coat,seam,0,.465,-.337,.787,.49,.357);
    for(const s of [-1,1]){
      const cloak=group(coat,s*.55,.49,-.341);cloak.rotation.z=s*.145;
      loft(cloak,robe,[[-2.56,.015,.015],[-2.54,.465,.25],[-2.313,.441,.244],[-.568,.31,.203],[-.163,.339,.255],[.155,.272,.248],[.311,.097,.078]]);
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
  // Panels follow the front of the fabric in 3D, including the knees of the skirt.
  function panel(points,mat){
    const positions=[],index=[];
    points.forEach(([x,y,z,r],i)=>{
      positions.push(x-r,y,z,x+r,y,z);
      if(i){const k=i*2;index.push(k-2,k-1,k,k,k-1,k+1)}
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setIndex(index);geo.computeVertexNormals();
    const m=mat.clone();m.side=T.DoubleSide;piece(figure,geo,m);
  }
  for(const s of [-1,1]){
    const points=[[-.41,-1.069,.383,.134],[-.31,-.67,.366,.125],[-.214,-.302,.383,.121],[-.067,.088,.421,.139],[.145,.392,.434,.142],[.37,.689,.346,.148],[.326,.827,.202,.102]];
    panel(points.map(([x,y,z,r])=>[x*s,y,z+s*.018,r]),lining);
    path(figure,seam,.023,points.map(([x,y,z,r])=>[s*(x-r),y,z+.024+s*.018]));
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
    const foot=group(leg,0,-1.494,.172);foot.rotation.z=-s*.078;
    oval(foot,dark,0,-.107,0,.299,.103,.446);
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
    oval(elbow,cloth,0,-.577,0,.164,.172,.171);
    oval(elbow,skin,0,-.757,0,.152,.222,.129);
    oval(elbow,skin,-s*.132,-.736,.081,.073,.123,.071);
    if(balancing){
      oval(elbow,skin,0,-.931,.081,.19,.092,.25);
      for(let j=0;j<4;j++)oval(elbow,skin,j*.08-.12,-.955,.25,.051,.054,.19);
    }else for(let j=0;j<4;j++)oval(elbow,skin,0,-.876,.089-j*.062,.123,.111,.05);
    arms.push({shoulder,sleeve,elbow,s});
  }
  loft(coat,seam,[[-.527,.603,.433],[-.14,.558,.403]]);
  loft(coat,leather,[[-.446,.622,.463],[-.221,.609,.456]]);
  for(const s of [-1,1]){
    box(coat,hide,s*.411,-.34,.343,.207,.329,.173);
    box(coat,leather,s*.411,-.272,.43,.211,.148,.051);
    oval(coat,brass,s*.41,-.297,.471,.029,.026,.016);
  }
  box(coat,brass,0,-.33,.466,.336,.221,.062,.046);
  box(coat,dark,0,-.33,.509,.23,.135,.026);
  box(coat,metal,0,-.33,.531,.16,.084,.025);
  const hilt=group(coat,-.611,-.637,.297);hilt.rotation.z=-.178;
  loft(hilt,metal,[[-.403,.001,.001],[-.39,.091,.091],[.29,.093,.093],[.33,.114,.114],[.398,.114,.114],[.399,0,0]]);
  for(let i=0;i<7;i++)hoop(hilt,i===6?brass:dark,0,-.316+i*.088,0,.093,.021).rotation.x=Math.PI/2;
  oval(hilt,lit(palette[q.crystal]),0,.121,.097,.046);
  // Sculpted cheeks with a soft chin, ears, brows and a recessed smile.
  loft(face,skin,[[-.752,.001,.001,.112],[-.719,.22,.246,.144],[-.656,.362,.411,.109],[-.487,.544,.56,.067],
    [-.281,.657,.683,.015],[-.083,.693,.689],[.294,.685,.634],[.511,.561,.546],[.649,.374,.335],[.743,.01,.01]],48);
  for(const s of [-1,1]){
    oval(face,skin,s*.673,-.158,0,.133,.201,.135);
    oval(face,lip,s*.717,-.167,.098,.053,.109,.028);
    const socket=group(skull,s*.287,-.11,.614);socket.rotation.y=s*.284;eyes.push(socket);
    oval(socket,paint(0xffede0),0,0,0,.184,.158,.089);
    oval(socket,hide,-s*.014,.004,.045,.14,.159,.077);
    oval(socket,eye,-s*.021,.005,.069,.101,.13,.073);
    oval(socket,shine,-.057,.064,.131,.039,.035,.014);
    oval(socket,shine,.036,-.048,.133,.014);
    path(socket,hair,.017,[[-.169,.053,.024],[-.081,.144,.036],[.079,.146,.036],[.173,.061,.024]]);
    path(face,hair,.031,[[s*.124,.135,.668],[s*.286,.188,.614],[s*.458,.145,.503]]);
    for(let j=0;j<3;j++)oval(face,lip,s*(.309+.063*j),-.316+.024*(j%2),.622-.044*j,.014);
  }
  oval(face,skin,0,-.259,.681,.091,.092,.074);
  path(face,lip,.017,[[-.172,-.42,.641],[0,-.459,.646],[.172,-.416,.641]]);
  oval(face,lip,0,-.498,.606,.073,.01,.012);
  // Different silhouettes for queue, fringe, coils, bun, crop and crest.
  oval(cut,hair,0,.265,-.176,.739,.572,.646);
  oval(cut,hair,0,.042,-.317,.697,.645,.425);
  for(const s of [-1,1])oval(cut,hair,s*.62,.229,.101,.128,.366,.291);
  if(style===2){
    for(let j=0;j<26;j++){
      const a=j*2.4,r=.663*Math.sqrt(j/26);
      oval(cut,j%3?hair:lock,r*Math.sin(a),.467+.32*Math.cos(r*2.3)-.131*Math.cos(a),r*Math.cos(a),.221,.229,.221);
    }
  }else{
    for(let j=-3;j<=3;j++){
      const a=j*.35;
      const fringe=oval(cut,j%2?hair:lock,.584*Math.sin(a),.534-.074*Math.abs(a),.379*Math.cos(a),
        style===1?.239:.186,style===4?.218:.271,style===1?.374:.292);
      fringe.rotation.z=style===1?-.903:.061*j;
      fringe.rotation.x=style===3?-.52:-.174;
    }
  }
  if(style===0){
    for(let j=0;j<14;j++)oval(cut,j%3?hair:lock,.664+.018*(j%2),-.098-j*.064,.194+.009*j,.061,.074,.064);
    for(const j of [3,4,11])oval(cut,brass,.671,-.098-j*.064,.194+.009*j,.073,.036,.074);
  }
  if(style===1)oval(cut,hair,.101,.404,.566,.439,.184,.171).rotation.z=.42;
  if(style===3){oval(cut,hair,0,.854,-.255,.345,.316,.329);hoop(cut,brass,0,.789,-.25,.336,.027).rotation.x=1.571}
  if(style===4){cut.scale.y=.92;cut.position.y=.037}
  if(style===5)for(let j=0;j<5;j++)oval(cut,j%2?lock:hair,0,.844-j*.029,.417-j*.181,.134,.226,.189).rotation.x=-.397;
  for(const g of [coat,face,cut,...legs,...arms.flatMap(a=>[a.sleeve,a.elbow])]){
    // Combine the rigid surfaces without baking the pose into the figure.
    const fixed=new T.Group();fixed.add(...g.children.slice());batchStatic(T,fixed);g.add(fixed);
  }
  return t=>{
    if(balancing){
      const a=q.lean||0;
      pivot.rotation.z=-a;
      legs[0].rotation.z=-.132;
      legs[1].rotation.z=.336+a*.68+.13*Math.sin(t*2.1);
      skull.rotation.y=.106*Math.sin(t*2);
      for(const {shoulder,elbow,s} of arms){
        shoulder.rotation.z=s*(Math.PI-.247)-a*.322;
        shoulder.scale.y=1.316-s*a*.461;
        elbow.rotation.z=s*.419;
        elbow.rotation.x=-.018;
      }
      return;
    }
    figure.rotation.y=-.168+q.yaw;
    figure.rotation.x=clamp(q.tilt*.39,-.43,.43);
    torso.rotation.z=.017*Math.sin(t*1.912);
    skull.rotation.y=.115+.093*Math.sin(t*1.4);
    for(const socket of eyes)socket.scale.y=1-.941*Math.max(0,Math.sin(t*1.532))**102;
    for(const {s,shoulder,elbow} of arms){
      shoulder.rotation.z=s*(.321+.041*Math.sin(t*2.41));elbow.rotation.x=s===1?-.657:-.281;
      elbow.rotation.z=-s*.274;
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
