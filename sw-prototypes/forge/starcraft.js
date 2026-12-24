// The first four IDs match the planet picker. All builders fly nose-first along +X.
const hullCatalog=[
  ['X-wing','Incom T-65',0],['Millennium Falcon','YT-1300',1],['TIE fighter','TIE/ln',2],
  ['Star Destroyer','Imperial I',1],['A-wing','RZ-1',3],['Y-wing','BTL-A4',4],
  ['Jedi Starfighter','Delta-7',0],['Naboo Fighter','N-1',5],['ARC-170','Aggressive recon',0],
  ['Razor Crest','ST-70',6],['Imperial Shuttle','Lambda class',1],['Republic Gunship','LAAT/i',7],
  ['Slave I','Firespray-31',8]
];
const shipPaints=[
  ['Red Five','#e6e2d7','#c22f22','#f6a543'],['Starlight','#c6d1dc','#566779','#c64b27'],
  ['Imperial','#737f90','#242f41','#e05538'],['Vanguard','#dfd8bd','#922831','#eea55b'],
  ['Gold squadron','#dfded2','#efa923','#4e6478'],['Royal','#efb621','#aecee0','#244867'],
  ['Beskar','#9ba5af','#695541','#e7a73f'],['Republic','#e3e4dc','#a22924','#738846'],
  ['Bounty hunter','#637c63','#a84934','#e3ca8c'],['Blue squadron','#e7eaf2','#205da7','#3cb8ff'],
  ['Shadow','#202934','#b42735','#f48a66'],['Kyber','#374865','#57dfda','#b095ff']
];
const shipParts={
  hull:hullCatalog.map(h=>h[0]),
  wings:['Classic','Interceptor','Long range','Fins','Swept','Armor'],
  engine:['Ion drive','Afterburner','Cyclone','Twin core','Overdrive','Hyperdrive'],
  cockpit:['Smoke','Amber','Glacier','Emerald','Ruby','Violet'],
  guns:['Laser','Twin laser','Ion cannon','Quad burst','Proton pod','Shield'],
  paint:shipPaints.map(p=>p[0]),
  crew:['Solo','Co-pilot','Navigator','Hologram','Escort','Wingmate']
};
const jetColors=['#7ceaff','#ff7629','#7eff93','#c484ff','#ff4078','#fff09b'];
const screenColors=['#16577b','#ffac30','#55dcff','#14cf99','#ff4452','#a370ff'];
function newStarship(hull=0){
  return {hull,wings:0,engine:0,cockpit:0,guns:0,paint:hullCatalog[hull][2],crew:1,colors:null,wear:1,seat:0,ornament:0};
}
function readStarship(s){
  if(!s||!Object.keys(shipParts).every(k=>Number.isInteger(s[k])&&s[k]>=0&&s[k]<shipParts[k].length))return null;
  const safe=newStarship(s.hull);
  for(const k of Object.keys(shipParts))safe[k]=s[k];
  for(const k of ['wear','seat','ornament'])if([0,1,2].includes(s[k]))safe[k]=s[k];
  if(Array.isArray(s.colors)&&s.colors.length===4&&s.colors.every(v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)))safe.colors=s.colors.slice();
  return safe;
}
function shipColors(c){return c.colors||[...shipPaints[c.paint].slice(1),jetColors[c.engine]]}
function shipPart(c,k,i){
  const next={...c,[k]:i};
  if(k==='paint')next.colors=null;
  if(k==='engine'&&c.colors)next.colors=[...c.colors.slice(0,3),jetColors[i]];
  if(k==='hull'&&!c.colors&&c.paint===hullCatalog[c.hull][2])next.paint=hullCatalog[i][2];
  return next;
}

// Independent moving assemblies. Meshes within each assembly share draw calls.
function assembleStarship(T,c,bot=null,mini=false){
  const ship=new T.Group(),id=c.hull,style=c.wings,v=c.engine,gun=c.guns,colors=shipColors(c);
  const pi=Math.PI,pair=[-1,1],lights=[],motors=[],sockets=[],joints=[],sections=[];
  function part(type,x=0,y=0,z=0,side=1){
    const g=new T.Group();ship.add(g);sections.push({g,type,x,y,z,side});return g;
  }
  function mount(g,x,y,z){
    const p=new T.Group();p.position.set(x,y,z);g.add(p);return p;
  }
  const base=part('hull'),cab=part('cockpit');
  const material=(color,roughness=.34,metalness=.44)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
  const lamp=color=>new T.MeshBasicMaterial({color,toneMapped:false});
  const coat=material(colors[0],.29+c.wear*.09,c.paint===6||c.paint===5?.69:.39);
  const stripe=material(colors[1]),trim=material(colors[2]),alloy=material(0xb4c0ce,.24,.78);
  const dark=material(0x303c4a,.42,.72),steel=material(0x657688,.32,.76),gap=material(0x09111b,.58,.23);
  const panel=material(coat.color.clone().multiplyScalar(.68)),highlight=material(coat.color.clone().multiplyScalar(1.15));
  const glass=material(screenColors[c.cockpit],.13,.64);
  glass.emissive.set(screenColors[c.cockpit]).multiplyScalar(c.cockpit?.12:.036);
  const ice=lamp(0xadeeff),amber=lamp(0xffac38),hot=lamp(colors[3]),white=lamp(0xfffcdd);
  function mesh(g,m,geo,x,y,z){
    const o=new T.Mesh(geo,m);g.add(o);o.position.set(x,y,z);return o;
  }
  const box=(g,m,x,y,z,w,h,d)=>mesh(g,m,new T.BoxGeometry(w,h,d),x,y,z);
  function can(g,m,x,y,z,r,l,r2=r,axis='x',n=20){
    const o=mesh(g,m,new T.CylinderGeometry(r2,r,l,n),x,y,z);
    if(axis==='x')o.rotation.z=-pi/2;
    if(axis==='z')o.rotation.x=pi/2;
    return o;
  }
  function orb(g,m,x,y,z,w,h,d){
    const o=mesh(g,m,new T.SphereGeometry(1,24,16),x,y,z);o.scale.set(w,h,d);return o;
  }
  function beam(g,m,a,b,r){
    const u=new T.Vector3(...a),v=new T.Vector3(...b);
    const o=can(g,m,...u.clone().lerp(v,.5).toArray(),r,u.distanceTo(v),r,'y',8);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());return o;
  }
  function plate(g,m,points,y,h=.06){
    const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
    const bevel=Math.min(.018,h*.18);
    const q=mesh(g,m,new T.ExtrudeGeometry(shape,{depth:h-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1}),0,y-h/2+bevel,0);
    q.rotation.x=-pi/2;return q;
  }
  // Loft a faceted armored shell along stations [x, center height, half-width, half-height].
  function loft(g,m,rows,n=8){
    const a=[],indices=[];
    rows.forEach(([x,y,w,h],j)=>{
      for(let i=0;i<n;i++){
        const t=(i+.5)*2*pi/n;
        a.push(x,y+h*Math.cos(t),w*Math.sin(t));
        if(j){const k=j*n+i,l=j*n+(i+1)%n;indices.push(k-n,l-n,k,k,l-n,l)}
      }
    });
    const end=(rows.length-1)*n;
    for(let i=1;i<n-1;i++)indices.push(0,i+1,i,end,end+i,end+i+1);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(a,3));geo.setIndex(indices);
    geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(a.length/3*2),2));
    const flat=geo.toNonIndexed();geo.dispose();flat.computeVertexNormals();mesh(g,m,flat,0,0,0);
  }
  function grill(g,x,y,z,n=6,l=.36){
    box(g,gap,x,y,z,l,.033,n*.038+.06);
    for(let i=0;i<n;i++)box(g,steel,x,y+.014,z+(i-(n-1)/2)*.038,l*.91,.025,.019);
  }
  function canopy(x,y,z,size=1){
    const p=mount(cab,x,y,z);p.scale.setScalar(size);
    const profile=[[-.59,.013,.232,.035],[-.445,.115,.272,.232],[-.091,.128,.263,.227],[.496,.023,.203,.093],[.58,0,.169,.031]];
    loft(p,glass,profile,10);
    for(const [a,b,w,h] of profile.slice(1,4))can(p,alloy,a,b,0,1,.036,1,'x',10).scale.set(h+.01,1,w+.011);
    for(const s of pair){
      beam(p,dark,[-.564,.035,s*.23],[.56,.033,s*.178],.026);
      beam(p,alloy,[-.451,.303,s*.13],[-.086,.319,s*.123],.014);
      beam(p,alloy,[-.086,.319,s*.123],[.529,.086,s*.109],.014);
      for(let i=0;i<4;i++)box(p,i===1?ice:amber,-.36+i*.059,.046,s*.258,.034,.017,.019);
    }
    box(p,stripe,-.522,.107,0,.093,.125,.368).rotation.z=-.4;
  }
  // Engine nozzles have different contours, vanes, exposed plumbing and afterburner cores.
  function drive(x,y,z,r=.29,l=1.36,feed=true){
    const g=part('engine',x,y,z,Math.sign(z)||1);
    can(g,coat,0,0,0,r,l,r*.94);
    for(const [pos,width,m] of [[-.42,.094,dark],[-.32,.056,steel],[-.06,.025,panel],[.22,.027,stripe],[.265,.05,stripe],[.437,.054,alloy]]){
      can(g,m,pos*l,0,0,r*1.012,l*width);
    }
    if(feed){
      can(g,alloy,l*.49,0,0,r*.989,r*.34,r*.92);
      can(g,gap,l*.49+r*.17,0,0,r*.8,.016);
      can(g,steel,l*.49+r*.19,0,0,r*.247,.043,r*.19);
      for(let i=0;i<9;i++){
        const p=mount(g,l*.49+r*.2,0,0);p.rotation.x=i*2*pi/9;
        box(p,i%3?dark:steel,0,r*.5,0,.027,r*.54,r*.084).rotation.y=.46;
      }
    }
    const depth=r*[1.42,1.85,1.5,1.61,1.97,1.22][v],end=-l*.5-depth;
    can(g,dark,-l*.5-depth*.47,0,0,r*.71,depth*1.13,r*.89);
    for(let i=0;i<5;i++)can(g,i===1?hot:i%2?gap:steel,-l*.5-depth*(.1+i*.153),0,0,r*(.94-.04*i),depth*.092);
    for(let i=0;i<8;i++){
      const p=mount(g,-l*.5,0,0);p.rotation.x=i*pi/4;
      box(p,i%4?alloy:trim,-depth*.47,r*.821,0,depth*.684,r*.102,r*.123).rotation.z=.12;
    }
    for(const s of (v===3?pair:[0])){
      const k=s?.54:1,rr=k*r,zz=s*r*.45;
      can(g,v===4?stripe:alloy,end+.09*r,0,zz,rr*(v===1?1.01:.84),.58*r,rr*.69,'x',v===2?6:24);
      can(g,gap,end-.22*r,0,zz,rr*.71,.09*r);
      can(g,hot,end-.27*r,0,zz,rr*.59,.03*r);
      can(g,white,end-.29*r,0,zz,rr*.32,.02*r);
      motors.push([g,end-.31*r,0,zz,rr]);
    }
    return g;
  }
  const firearms=new Set();
  function weapon(x,y,z,scale=1){
    const s=Math.sign(z)||1,g=part('guns',x,y,z,s),node=mount(g,0,0,0);
    firearms.add(g);node.scale.setScalar(scale);
    can(node,dark,-.12,0,0,.105,.83,.093);
    for(let j=0;j<5;j++)can(node,j===1?stripe:alloy,-.445+j*.105,0,0,.114,.053);
    if(gun===5){
      can(node,coat,.28,0,0,.19,.367,.1);
      can(node,ice,.409,0,0,.144,.036);
      orb(node,glass,.477,0,0,.111,.11,.11);return g;
    }
    if(gun===4){
      can(node,coat,.371,0,0,.179,.686,.198,'x',8);
      for(let i=0;i<6;i++){
        const a=i*pi/3;can(node,gap,.73,.118*Math.sin(a),.118*Math.cos(a),.046,.058);
        can(node,amber,.764,.118*Math.sin(a),.118*Math.cos(a),.021,.021);
      }return g;
    }
    const barrels=[1,2,1,4][gun],len=[1.58,1.21,1.47,1.11][gun];
    for(let i=0;i<barrels;i++){
      const a=i*2*pi/barrels,r=barrels===1?0:.074;
      const b=mount(node,.26,Math.cos(a)*r,Math.sin(a)*r);
      can(b,alloy,len/2,0,0,gun===2?.071:.043,len,.028);
      for(let j=0;j<4;j++)can(b,steel,.113+j*.087,0,0,gun===2?.082:.057,.041);
      can(b,dark,len-.04,0,0,.058,.209);
      can(b,stripe,len+.044,0,0,.061,.042);
      can(b,gun===2?ice:amber,len+.069,0,0,.031,.016);
    }
    return g;
  }
  function wing(sign,bank,x,y,inner,tip,sweep,chord,rootChord=1.55,prop=false,fire=true){
    const g=part('wings',x,y,sign*inner,sign);
    const span=(tip-inner)*[1,.9,1.19,1,1.06,1.025][style];
    const shift=sweep+[0,.37,-.14,0,-.58,0][style],z=sign*span;
    const path=[[-rootChord*.5,0],[rootChord*.5,0],[shift+chord/2,z],[shift-chord/2,z]];
    plate(g,coat,path,0,.092);
    function panelBand(a,b,m,depth=.94,bias=0){
      const u=(t,d)=>[shift*t+(bias+d)*((1-t)*rootChord+t*chord),z*t];
      plate(g,m,[u(a,-depth/2),u(a,depth/2),u(b,depth/2),u(b,-depth/2)],0,.101);
    }
    panelBand(.38,.58,stripe);panelBand(.595,.618,trim);panelBand(.842,.91,stripe);
    for(let j=0;j<5;j++)panelBand(.635+j*.037,.648+j*.037,j===0?stripe:panel,.62);
    panelBand(.092,.37,steel,.22,-.34);
    beam(g,alloy,[rootChord*.48,0,0],[shift+chord*.45,0,z],.023);
    if(style===3||style===1||style===5){
      const fin=mount(g,shift,0,z*.94);fin.rotation.x=sign*(bank<0?1:-1)*(style===5?.28:1.21);
      plate(fin,style===5?dark:stripe,[[-chord*.62,0],[chord*.41,0],[-.235,sign*.474],[-.532,sign*.474]],0,.066);
    }
    const angle=bank+(bank>=0?1:-1)*[0,.17,0,0,.1,.04][style];
    const level=t=>y+Math.sin(angle)*span*t,dist=t=>sign*(inner+Math.cos(angle)*span*t);
    const set=[[g,0,0]];
    if(fire)set.push([weapon(x+shift-.05,level(1),dist(1),id===0?1.21:.75),span,0]);
    if(prop)set.push([drive(x-.178,level(.148)+(angle<0?-.068:.068),dist(.148),.256,1.39),span*.148,(angle<0?-.068:.068)]);
    joints.push({set,angle,sign,y,inner});
    // Keep the engine and its nose, tail and struts on the same rotating hardpoint.
    return (engine,station,above=0)=>{
      set.push([engine,station*span,above]);
      return engine;
    };
  }
  function fin(x,y,z,w,h,m=stripe){
    const f=mount(base,x,y,z);f.rotation.x=pi/2;
    plate(f,coat,[[-w*.5,0],[w*.5,0],[-w*.106,-h],[-w*.62,-h]],0,.089);
    plate(f,m,[[-w*.58,-h*.77],[w*.006,-h*.77],[-w*.108,-h*.974],[-w*.61,-h*.974]],0,.101);
  }
  let socket=[-.72,.356,0];
  if(id===0){
    loft(base,coat,[[-2,0,.416,.354],[-.69,.014,.464,.407],[.397,0,.33,.289],[2.316,0,.154,.151]],8);
    can(base,alloy,2.462,0,0,.152,.312,.101,'x',8);
    can(base,stripe,2.291,0,0,.164,.131,.154,'x',8);
    can(base,dark,2.578,0,0,.121,.027,.121,'x',8);
    canopy(-.034,.268,0,1.04);
    for(const s of pair){
      for(const k of pair)wing(s,k*.308,-.83,k*.124,.24,2.57,-.27,.717,1.731,true);
      const flank=mount(base,1.024,0,s*.232);flank.rotation.y=s*.094;
      box(flank,stripe,0,0,0,2.365,.108,.031);
      for(let j=0;j<5;j++)box(flank,j%2?alloy:gap,.768-j*.071,0,s*.021,.031,.101,.01);
      beam(base,steel,[.377,.259,s*.139],[2.261,.14,s*.061],.016);
      box(base,dark,-1.641,.347,s*.139,.486,.073,.19);
      for(let j=0;j<5;j++)box(base,alloy,-1.814+.083*j,.39,s*.139,.036,.034,.161);
    }
    for(let j=0;j<6;j++)box(base,j%2?panel:steel,.707+j*.23,.245-.015*j,0,.025,.011,.176-.012*j).rotation.z=-.067;
    grill(base,-1.129,.38,0);
    socket=[-.718,.386,0];
  }else if(id<=3){
    const core=buildShip(T,id,null,{silver:coat,white:highlight,gray:steel,dark,black:gap,red:stripe,glass,light:amber,thrust:hot});
    base.add(core);
    if(id===1){
      for(const s of pair){
        weapon(-.41,.03,s*1.949,.56);
        drive(-1.799,.028,s*.758,.179,.472,false);
        wing(s,0,.188,0,1.49,1.963,-.54,.682,.299,false,false);
        for(let j=0;j<5;j++)box(base,j%2?panel:stripe,.76+.298*j,.165,s*.298,.117,.021,.115);
      }
      for(let j=-6;j<=6;j++){
        const a=j*.18;
        box(base,hot,-.46-1.826*Math.cos(a),0,1.826*Math.sin(a),.046,.142,.326).rotation.y=a;
      }
      socket=[-.273,.476,0];
    }else if(id===2){
      for(const s of pair){
        drive(-.655,.01,s*.261,.14,.32,false);
        weapon(.361,-.389,s*.216,.52);
        const p=part('wings',0,0,s*1.715,s);
        for(let j=0;j<6;j++){
          const q=mount(p,0,0,0);q.rotation.z=j*pi/3;
          box(q,stripe,0,.455,0,.114,.57,.076);
        }
        can(p,coat,0,0,0,.401,.079,.401,'z',6);
        can(p,trim,0,0,s*.048,.276,.061,.276,'z',6);
        can(p,dark,0,0,s*.088,.134,.042,.134,'z',6);
        if(style)for(const k of pair){
          const fin=mount(p,.246,k*1.302,0);fin.rotation.x=k*s*(.44+style*.119);
          box(fin,style%2?stripe:coat,0,0,0,1.69+style*.1,.331,.076);
        }
      }
      socket=[-.041,.656,0];
    }else{
      for(const s of pair){
        drive(-1.94,.015,s*.763,.241,.414,false);
        weapon(-.749,.348,s*.764,.629);
        wing(s,.066,-1.33,.008,1.071,1.746,-.341,.695,1.233,false,false);
      }
      box(cab,glass,-1.1,1.407,0,.072,.146,1.194);socket=[-.284,.639,0];
    }
  }else if(id===4||id===6){
    const jedi=id===6;
    plate(base,coat,[[-1.562,-1.427],[2.356,-(jedi?.062:.596)],[2.356,jedi?.062:.596],[-1.562,1.427]],0,.299);
    loft(base,stripe,[[-1.664,.104,.798,.224],[-.472,.138,.614,.378],[.468,.048,.43,.259],[2.36,0,jedi?.047:.23,.181]]);
    canopy(jedi?-.511:.062,.348,0,1.32);
    for(const s of pair){
      wing(s,.047,-.729,0,1.06,1.554,-.213,.875,1.51);
      drive(-1.032,.099,s*.871,jedi?.244:.361,1.591);
      if(!jedi){fin(-1.156,.318,s*.894,.83,.775);fin(-1.156,-.119,s*.894,.73,-.567)}
      else fin(-1.279,.176,s*.413,.73,.467);
      beam(base,trim,[-1.474,.17,s*1.31],[2.247,.17,s*(jedi?.063:.533)],.032);
      grill(base,.611,.156,s*.473,4);
    }
    socket=jedi?[-.336,.181,-.744]:[-.86,.411,0];
  }else if(id===5){
    loft(base,coat,[[-1.491,0,.273,.189],[.641,0,.249,.233],[1.269,0,.669,.411],[2.334,0,.495,.318],[2.497,0,.302,.166]]);
    canopy(1.543,.279,0,1.151);
    for(const s of pair){
      const onWing=wing(s,.033,-.397,0,.149,1.426,-.153,1.179,1.414,false,false);
      const nacelle=onWing(drive(.056,0,s*1.311,.351,1.61),.91,-.038);
      const frame=mount(nacelle,-.056,0,-s*1.311);
      orb(frame,coat,.867,0,s*1.311,.328,.338,.338);
      can(frame,stripe,.671,0,s*1.311,.339,.121);
      for(let j=0;j<4;j++){
        const a=pi*j/2+.785;
        beam(frame,alloy,[-.374,.314*Math.sin(a),s*1.311+.314*Math.cos(a)],[-2.553,.314*Math.sin(a),s*1.311+.314*Math.cos(a)],.038);
      }
      can(frame,steel,-2.487,0,s*1.311,.353,.116);
      can(frame,hot,-2.55,0,s*1.311,.254,.022);
      beam(base,trim,[.99,.331,s*.293],[2.304,.278,s*.187],.044);
      weapon(2.05,-.101,s*.233,.46);
      for(let i=0;i<8;i++)can(base,i%2?dark:panel,-1.414+.15*i,0,s*.208,.112,.134);
    }
    socket=[.654,.236,0];
  }else if(id===7){
    can(base,alloy,-1.341,0,0,.025,2.965,.286);
    loft(base,coat,[[-.733,0,.247,.249],[.65,0,.435,.355],[1.61,0,.374,.316],[2.475,0,.068,.068]],14);
    canopy(.447,.233,0,1.093);
    for(const s of pair){
      const onWing=wing(s,.072,.642,0,.204,2.171,.169,.66,1.378,false,false);
      const nacelle=onWing(drive(.766,.14,s*2.013,.287,1.32),.922,.01);
      const frame=mount(nacelle,-.766,-.14,-s*2.013);
      orb(frame,alloy,1.419,.14,s*2.013,.451,.251,.251);
      can(frame,alloy,2.009,.14,s*2.013,.084,.517,.006);
      can(frame,alloy,-.995,.14,s*2.013,.018,2.31,.18);
      weapon(1.341,-.153,s*.261,.577);
    }
    socket=[-.39,.321,0];
  }else if(id===8){
    loft(base,coat,[[-1.797,0,.273,.299],[.421,0,.49,.492],[1.464,0,.411,.419],[2.254,0,.16,.194]]);
    canopy(.897,.417,0,1.109);canopy(-.412,.433,0,.984);
    for(const s of pair){
      wing(s,0,-.173,0,.39,3.017,-.357,.867,1.511);
      for(const k of pair)wing(s,k*.439,-.512,k*.137,.761,2.495,-.381,.463,.937,false,false);
      drive(-.399,0,s*.819,.494,1.886);
      box(base,stripe,1.414,.078,s*.315,1.373,.11,.061).rotation.y=s*.212;
    }
    socket=[-1.118,.336,0];
  }else if(id===9||id===11){
    const troop=id===11;
    loft(base,coat,[[-2.031,.121,.43,.392],[-1.26,0,.791,.703],[.785,-.073,.768,.64],[1.983,-.243,.466,.314],[2.19,-.18,.359,.218]]);
    canopy(1.257,.332,0,1.387);
    if(troop)canopy(.318,.591,0,.984);
    for(const s of pair){
      const onWing=wing(s,troop?-.137:.216,-.284,.431,.47,troop?2.923:1.611,-.592,.703,1.763,false,false);
      if(troop)drive(-.657,.893,s*.432,.29,2.631);
      else onWing(drive(-.657,.561,s*1.537,.576,2.16),.959,-.105);
      weapon(1.323,-.187,s*.58,.617);
      box(base,troop?gap:panel,-.326,-.083,s*.724,1.449,.839,.075);
      box(base,stripe,-.326,.261,s*.776,1.634,.144,.046);
      for(let j=0;j<7;j++)box(base,steel,-.947+.21*j,-.173,s*.779,.027,.564,.019);
      if(troop)orb(cab,glass,-.586,.183,s*1.983,.35,.35,.35);
      else fin(-1.441,.451,s*.538,.987,.472);
    }
    socket=troop?[-.866,.637,0]:[.139,.574,0];
  }else if(id===10){
    loft(base,coat,[[-1.712,0,.62,.45],[.692,0,.684,.459],[1.457,-.213,.648,.396],[2.102,-.368,.423,.324]]);
    fin(-.487,.256,0,1.794,2.143,panel);
    box(cab,glass,1.752,-.081,0,.584,.078,1.062).rotation.z=-.242;
    for(const s of pair){
      wing(s,-.594,-.471,0,.591,3.362,-1.128,.61,1.868);
      drive(-1.558,.002,s*.358,.273,.657,false);
      box(base,panel,-.405,.181,s*.604,1.223,.235,.187);
    }
    socket=[.714,.434,0];
  }else{
    orb(base,stripe,-.634,.024,0,1.484,.58,1.456);
    orb(base,dark,-.818,-.057,0,1.474,.462,1.32);
    loft(base,coat,[[-1.476,.398,.581,.351],[-.44,.478,.756,.631],[.656,.301,.491,.469],[2.163,.336,.376,.362]]);
    canopy(.013,.783,0,1.47);
    for(const s of pair){
      wing(s,.08,-.394,.351,1.041,2.238,-.106,.784,1.115,false,false);
      can(base,alloy,-.472,.373,s*1.057,.401,.511,.399,'z');
      weapon(1.754,.344,s*.311,.664);
      drive(-1.526,.254,s*.498,.293,.978,false);
    }
    socket=[-.962,.801,0];
  }
  // Batch in local coordinates before moving the assembly onto its hardpoint.
  for(const {g,x,y,z} of sections){
    if(g.children.length)batchStatic(T,g);
    g.position.set(x,y,z);
  }
  // Fine speckling breaks up the large painted surfaces without a texture download.
  if(!mini&&c.wear){
    for(const m of [coat,panel,highlight,stripe]){
      m.onBeforeCompile=program=>{
        program.vertexShader='varying vec3 localHull;\n'+program.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalHull=position;');
        program.fragmentShader='varying vec3 localHull;\n'+program.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          vec3 cell=floor(localHull*vec3(89.,240.,192.));
          float grit=fract(sin(dot(cell,vec3(12.993,6.125,37.829)))*4237.53);
          diffuseColor.rgb*=1.-${c.wear===1?'0.17':'0.51'}*(.35*grit+step(.976,grit));`);
      };
      m.customProgramCacheKey=()=>String(c.wear);
    }
  }
  if(id===2||id===1){
    // The existing window glass is part of the main assembly.
    glass.emissiveIntensity=c.cockpit?1.82:.6;
  }
  let passenger;
  if(c.crew&&bot&&!mini){
    const zone=new T.Group();ship.add(zone);
    passenger=createDroidModel(null,null,bot);
    const s=c.crew>=4?.239:.115;
    if(c.crew===3)passenger.traverse(o=>{
      if(o.isMesh){o.material.transparent=true;o.material.opacity=.66;o.material.color.set(0x76eaff);o.material.emissive?.set(0x114466)}
    });
    passenger.scale.setScalar(s);passenger.rotation.y=pi/2-.39;
    const feet=new T.Box3().setFromObject(passenger,true).min.y;
    passenger.position.y+=(c.crew>=4?-.415:.066)-feet;
    zone.add(passenger);
    const [x,y,z]=socket;
    if(c.crew<=3){
      zone.position.set(x,y+(c.crew===2?.173:.01),z);
      can(zone,dark,0,-.012,0,.19,.119,.19,'y');
      can(zone,c.crew===3?ice:alloy,0,.05,0,.206,.03,.207,'y');
      if(c.crew===2){
        can(zone,alloy,0,-.148,0,.11,.217,.139,'y');
        can(zone,stripe,0,-.247,0,.19,.05,.211,'y');
        const console=mount(zone,.182,.078,.023);console.rotation.y=-.39;
        box(console,dark,0,0,0,.049,.198,.326);
        box(console,ice,.027,.028,0,.012,.114,.259);
        for(let i=0;i<5;i++)box(console,i%2?amber:hot,.027,-.061,-.114+i*.053,.012,.029,.033);
      }
      if(c.crew===3){
        for(let i=0;i<3;i++){
          const halo=new T.MeshBasicMaterial({color:0x69eeff,opacity:.76-.21*i,transparent:true});
          mesh(zone,halo,new T.TorusGeometry(.231+i*.032,.006,6,36),0,.063+.058*i,0).rotation.x=pi/2;
        }
      }
    }else{
      zone.position.set(-.971,.49,c.crew===4?-2.626:2.626);
      can(zone,alloy,0,-.485,0,.418,.139,.475,'y');
      can(zone,hot,0,-.566,0,.344,.038,.371,'y');
      for(const side of pair){
        const fin=mount(zone,-.061,-.427,side*.289);fin.rotation.x=-side*.23;
        plate(fin,stripe,[[.371,0],[-.302,0],[-.47,side*.469],[.104,side*.383]],0,.069);
        can(fin,alloy,-.225,0,side*.388,.079,.453);
        can(fin,hot,-.453,0,side*.388,.072,.039);
      }
    }
    sockets.push([zone,zone.position.y]);
  }
  if(!mini&&motors.length){
    const pixels=document.createElement('canvas');pixels.width=pixels.height=64;
    const brush=pixels.getContext('2d'),fade=brush.createRadialGradient(32,32,0,32,32,32);
    for(const [x,o] of [[0,1],[.14,.95],[.29,.48],[.52,.17],[1,0]])fade.addColorStop(x,'rgba(255,255,255,'+o+')');
    brush.fillStyle=fade;brush.fillRect(0,0,64,64);
    const map=new T.CanvasTexture(pixels);
    const shine=new T.SpriteMaterial({map,color:colors[3],blending:T.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false});
    for(const [g,x,y,z,r] of motors){
      const torch=new T.Sprite(shine);g.add(torch);torch.position.set(x,y,z);
      const plume=mesh(g,hot,new T.CylinderGeometry(.41*r,0,1,16),x,y,z);plume.rotation.z=-pi/2;
      lights.push([torch,plume,x,r]);
    }
  }
  function animate(t,key='',gap=0,burn=.04,fold=0){
    for(const {g,x,y,z,type,side} of sections){
      const move=key===type?gap:0;
      g.position.set(x-(type==='engine'?move*1.45:0),y+(type==='cockpit'?move*.91:0),z+(type==='guns'?move*.6*side:0));
    }
    for(const {set,angle,sign,y,inner} of joints){
      const stowed=id===0||id===8?angle*.07:id===10?1.39:id===5||id===7||id===9?.82:1.08;
      const a=angle+(stowed-angle)*fold;
      for(const [g,span,offset] of set){
        g.rotation.x=-a*sign;
        g.position.y=y+span*Math.sin(a)+offset;
        g.position.z=sign*(inner+span*Math.cos(a)+(key==='wings'?gap*.81:0)+(key==='guns'&&firearms.has(g)?gap*.61:0));
      }
    }
    for(const [s,y] of sockets)s.position.y=y+(key==='crew'?gap*1.124:0)+(c.crew>=4?.045*Math.sin(t*3):0);
    for(const [light,plume,x,r] of lights){
      const heat=burn*(1+.097*Math.sin(t*47));
      light.scale.setScalar(r*(2.28+5*heat));light.position.x=x-r*(.1+.64*heat);
      const l=heat*r*4.53;plume.scale.y=l;plume.position.x=x-l/2;
    }
  }
  animate(0);
  const bounds=new T.Box3().setFromObject(ship,true);
  return {ship,animate,bounds,motors,passenger};
}
