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
  wings:['Classic','Forward blade','Split tips','V-fins','Scythe','Heavy armor'],
  engine:['Ion drive','Afterburner','Cyclone','Twin core','Overdrive','Hyperdrive'],
  cockpit:['Classic','Bubble','Armored','Tandem','Stealth','Sensor dome'],
  guns:['Laser','Twin laser','Ion cannon','Quad burst','Proton pod','Shield'],
  paint:shipPaints.map(p=>p[0]),
  crew:['Solo','Co-pilot','Navigator','Hologram','Escort','Wingmate']
};
const jetColors=['#7ceaff','#ff7629','#7eff93','#c484ff','#ff4078','#fff09b'];
const screenColors=['#16577b','#ffac30','#55dcff','#14cf99','#ff4452','#a370ff'];
// A mission win is a permanent blueprint. Credit purchases live in the Jedi
// wallet so the charge and the receipt are written in one localStorage update.
const rareParts=[
  null,
  {name:'Comet boosters',hull:0,mission:0,bonus:'speed',detail:'Two auxiliary drives tucked under the S-foils.'},
  {name:'Gold squadron',hull:0,price:30,bonus:'salvage',detail:'Gold vanes and illuminated engine cuffs.'},
  {name:'Recon mast',hull:0,price:60,bonus:'shield',detail:'A long-range sensor behind the astromech.'},
  {name:'Rescue capsule',hull:1,mission:3,bonus:'shield',detail:'A detachable pod between the mandibles.'},
  {name:'Kessel array',hull:1,price:45,bonus:'speed',detail:'Twin long-range dishes on the upper hull.'},
  {name:'Spice containers',hull:1,price:75,bonus:'salvage',detail:'Paired gold cargo canisters on the docking arms.'},
  {name:'Solar daggers',hull:2,mission:2,bonus:'speed',detail:'Four stabilizers on the solar panels.'},
  {name:'Scarlet guards',hull:2,price:30,bonus:'shield',detail:'Crimson armored rings on the command pod.'},
  {name:'Ion collectors',hull:2,price:60,bonus:'salvage',detail:'Glowing collectors on both wing hubs.'},
  {name:'Patrol flight',hull:3,mission:4,bonus:'shield',detail:'A pair of miniature TIE escorts.'},
  {name:'Relay spires',hull:3,price:45,bonus:'speed',detail:'Illuminated signal towers flanking the bridge.'},
  {name:'Fleet reactors',hull:3,price:90,bonus:'salvage',detail:'Three additional glowing power units on the stern.'},
  {name:'Trail satellites',hull:-1,mission:1,bonus:'salvage',detail:'Two small navigation probes flying alongside.'},
  {name:'Shield drone',hull:-1,mission:5,bonus:'shield',detail:'An armored escort with a blue force field.'}
];
const rareBenefits={speed:'+10 XP per win',salvage:'+5 CR per win',shield:'+1 shield'};
function compatiblePart(id,hull){
  const item=rareParts[id];
  return !!item&&(item.hull===-1||item.hull===hull);
}
function earnedPart(profile,records,id){
  const item=rareParts[id];
  return !!item&&(item.price?profile.shipParts.includes(id):records[item.mission]>0);
}
function buyPart(account,id){
  const item=rareParts[id],p=account.profile;
  if(!item?.price||p.credits<item.price||p.shipParts.includes(id))return false;
  p.credits-=item.price;p.shipParts.push(id);
  if(!account.save()){p.credits+=item.price;p.shipParts.pop();return false}
  return true;
}
const hullKits={
  0:{label:'S-foils',wings:['Red Five','Forward blade','Split tips','V-fins','Scythe','Heavy armor']},
  1:{label:'Forks',wings:['YT-1300','Tow spars','Bulk hauler','Tractor beam','Long nose','Reinforced'],
    engine:['Light band','Tri-sector','Pulse grille','Dual strip','Open arc','Split cells'],
    cockpit:['Round dish','Rectenna','Armored','Octagon','Blast visor','Twin dish']},
  2:{label:'Panels',wings:['Solar hex','Interceptor','Inverted','Tall wing','Raptor','Octagon'],
    cockpit:['Radial','Hex glass','Cage','Pentagon','Crossbar','Storm eye']},
  3:{label:'Decks',wings:['Imperial I','High deck','Deflector','Command','Spine','Armory'],
    engine:['Tri-drive','Flared','Extended','Deep core','Capacitor','Dreadnought'],
    cockpit:['Command','Broad array','Twin domes','Flag deck','Overwatch','Relay']},
  4:{label:'Fins',wings:['RZ-1','Forward','Twin fins','High tail','Scythe','Reinforced']},
  5:{label:'Pylons',wings:['BTL-A4','Forward','Wide frame','Finned','Swept','Heavy']},
  6:{label:'Wings',wings:['Delta-7','Arrowhead','Forked','Winglets','Swept','Guard']},
  7:{label:'Wings',wings:['Royal','Forward','Long span','Rudder','Swept','Stout']},
  8:{label:'S-foils',wings:['ARC-170','Forward blade','Split tips','V-fins','Scythe','Heavy armor']},
  9:{label:'Pylons',wings:['ST-70','Forward','Wide frame','Finned','Swept','Heavy']},
  10:{label:'Wings',wings:['Lambda','Spear','Long span','Drop fins','Swept','Reinforced'],
    cockpit:['Shuttle','High visor','Armored','Divided','Low visor','Relay']},
  11:{label:'Wings',wings:['LAAT/i','Forward','Long span','Winglets','Swept','Guard']},
  12:{label:'Fins',wings:['Firespray','Forward','Wide fins','Stabilizer','Swept','Armored'],
    cockpit:['Firespray','Panoramic','Armored','Double arch','Narrow','Relay']}
};
function partList(c,k){return hullKits[c.hull]?.[k]||shipParts[k]}
function shipPose(id){
  const [yaw,pitch,roll]=({0:[-.936,.392,-.099],4:[-.839,.53,-.062],5:[-2.185,.564,.057],6:[-.799,.668,-.091],7:[-2.211,.589,.07],8:[-.696,.452,-.087],
    9:[-2.286,.303,.041],10:[-1.921,.019,.033],11:[-.693,.266,-.093],12:[-2.219,.205,.073],
    1:[-2.092,.553,-.043],2:[-1.072,.365,-.06],3:[-2.229,.389,.097]})[id]||[-.704,.497,-.103];
  return {yaw,pitch,roll,zoom:1};
}
function newStarship(hull=0){
  return {hull,wings:0,engine:0,cockpit:0,guns:0,paint:hullCatalog[hull][2],crew:1,colors:null,wear:1,seat:0,ornament:0,special:0};
}
function readStarship(s){
  if(!s||!Object.keys(shipParts).every(k=>Number.isInteger(s[k])&&s[k]>=0&&s[k]<shipParts[k].length))return null;
  const safe=newStarship(s.hull);
  for(const k of Object.keys(shipParts))safe[k]=s[k];
  for(const k of ['wear','seat','ornament'])if([0,1,2].includes(s[k]))safe[k]=s[k];
  if(Array.isArray(s.colors)&&s.colors.length===4&&s.colors.every(v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)))safe.colors=s.colors.slice();
  if(Number.isInteger(s.special)&&compatiblePart(s.special,s.hull))safe.special=s.special;
  return safe;
}
function shipColors(c){return c.colors||[...shipPaints[c.paint].slice(1),jetColors[c.engine]]}
function shipPart(c,k,i){
  const next={...c,[k]:i};
  if(k==='hull'&&!compatiblePart(next.special,i))next.special=0;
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
  if((id===1||id===3)&&c.paint===1&&!c.colors){
    coat.color.set(id===1?0xaaa8a4:0x83929f);
    coat.metalness=.52;coat.roughness=.67;
  }
  if(!c.colors&&c.paint===hullCatalog[id][2]&&![1,2,3,7].includes(id)){
    coat.color.set(([0xa5a5a0,0,0,0,0xcac5ba,0xb4b09f,0xbcb9ae,0,0xaba7a3,0x83868a,0xc7cbd2,0xbcbdb7,0x526357])[id]);
    coat.roughness=.47+c.wear*.095;
  }
  const stripe=material(colors[1]),trim=material(colors[2]),alloy=material(0xb4c0ce,.24,.78);
  const dark=material(0x303c4a,.42,.72),steel=material(0x657688,.32,.76),gap=material(0x09111b,.58,.23);
  const panel=material(coat.color.clone().multiplyScalar(.68)),highlight=material(coat.color.clone().multiplyScalar(1.15));
  const glass=material(screenColors[c.cockpit],.13,.64);
  glass.color.multiplyScalar(.37);
  glass.roughness=.184;glass.metalness=.81;
  glass.emissive.set(screenColors[c.cockpit]).multiplyScalar(.035);
  glass.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=1.-abs(dot(normal,normalize(vViewPosition)));
      float sky=pow(max(normal.y,0.),3.);
      outgoingLight=outgoingLight*(.48+.46*sky)+vec3(.36,.59,.77)*(.52*pow(rim,3.)+.24*sky);
      #include <opaque_fragment>`);
  };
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
  // Profiles describe the visible glass. Raised spars follow the actual window contours.
  const windows=[
    [[-.61,0,.24,.04],[-.42,.135,.268,.246],[-.16,.146,.254,.238],[.48,.045,.203,.109],[.58,0,.155,.031]],
    [[-.49,0,.235,.06],[-.388,.154,.323,.227],[-.19,.179,.38,.325],[.079,.173,.391,.352],[.337,.14,.305,.246],[.486,0,.212,.065]],
    [[-.661,0,.237,.064],[-.56,.205,.36,.266],[.264,.17,.353,.25],[.507,.063,.312,.145],[.526,0,.305,.04]],
    [[-.67,.01,.215,.075],[-.55,.19,.233,.233],[-.331,.201,.232,.222],[.001,.071,.21,.118],[.143,.2,.264,.222],[.322,.184,.258,.214],[.638,.04,.164,.064]],
    [[-.475,.02,.36,.061],[-.41,.116,.411,.166],[-.306,.14,.41,.152],[.262,.106,.379,.149],[.674,.025,.212,.062]],
    [[-.543,.038,.287,.075],[-.258,.212,.348,.316],[.128,.221,.386,.342],[.395,.147,.287,.265],[.516,.015,.169,.054]]
  ];
  const house=c.cockpit;
  const seats=[];
  function canopy(x,y,z,size=1){
    seats.push([x,y+.17*size,z,size]);
    const p=mount(cab,x,y,z);p.scale.setScalar(size);
    const profile=windows[house],facets=[10,24,6,14,8,8][house];
    const first=profile[0][0],last=profile.at(-1)[0];
    const breadth=profile.reduce((n,a)=>Math.max(n,a[2]),0);
    loft(p,dark,profile.map(([x,y,w])=>[x,0,w+.034,.095]),8);
    loft(p,glass,profile,facets);
    const posts=[ [1,2,3],[1,4],[1,2,3],[1,3,4,5],[1,3],[1,2,3] ][house];
    for(const i of posts){
      const [a,b,w,h]=profile[i],m=house===2||house===4?coat:alloy;
      const band=can(p,m,a,b,0,1,house===2?.082:.032,1,'x',facets);
      band.scale.set(h+.014,1,w+.012);
      if(house!==1)can(p,dark,a-.023,b,0,1,.019,1,'x',facets).scale.set(h+.015,1,w+.014);
    }
    for(const s of pair){
      const rail=profile.map(([x,y,w,h])=>[x,y+.79*h,s*w*.57]);
      if(house!==1&&house!==3)for(let i=1;i<rail.length;i++)beam(p,house===5?trim:coat,rail[i-1],rail[i],house===2?.036:.018);
      for(let i=1;i<profile.length;i++){
        const a=profile[i-1],b=profile[i];
        beam(p,alloy,[a[0],.04,s*a[2]],[b[0],.04,s*b[2]],.021);
      }
      box(p,stripe,-.108,.019,s*breadth,.684,.074,.047);
      for(let i=0;i<8;i++)can(p,i<2?ice:steel,-.4+i*.078,.025,s*(breadth+.026),.014,.014,.014,'z',8);
      if(house===2||house===4){
        box(p,coat,-.084,.171,s*breadth,.813,.156,.089).rotation.z=-.085;
        for(let j=0;j<7;j++)box(p,gap,-.369+j*.08,.176,s*(breadth+.045),.041,.103,.016).rotation.z=-.32;
      }
      if(house===5){
        const rail=mount(p,-.26,.175,s*.363);
        can(rail,steel,0,0,0,.077,.57);
        can(rail,ice,.291,0,0,.056,.035);
        beam(rail,alloy,[-.21,0,0],[-.431,.379,0],.017);
        orb(rail,amber,-.431,.379,0,.027,.027,.027);
      }
    }
    if(house===2)box(p,coat,-.134,.422,0,.871,.074,.431).rotation.z=-.067;
    if(house===4)plate(p,coat,[[first,-.41],[.078,-.376],[.173,0],[.078,.376],[first,.41]],.281,.069);
    box(p,panel,first+.051,.072,0,.108,.164,.414).rotation.z=-.39;
    grill(p,first+.078,.164,0,5,.115);
    box(p,ice,last-.044,.06,0,.034,.017,.116);
  }
  // Engine nozzles have different contours, vanes, exposed plumbing and afterburner cores.
  function drive(x,y,z,r=.29,l=1.36){
    const g=part('engine',x,y,z,Math.sign(z)||1);
    g.userData.driveLength=l;
    can(g,coat,0,0,0,r,l,r*.94);
    for(const [pos,width,m] of [[-.42,.094,dark],[-.32,.056,steel],[-.06,.025,panel],[.22,.027,stripe],[.265,.05,stripe],[.437,.054,alloy]]){
      can(g,m,pos*l,0,0,r*1.012,l*width);
    }
    // Each unit has a complete aft assembly, from the outer shell to the exhaust throat.
    const aft=mount(g,-l*.5,0,0);
    aft.scale.setScalar(r);
    const ring=(m,x,radius,width,rear=radius,n=24)=>can(aft,m,x,0,0,rear,width,radius,'x',n);
    function ribs(n,x,rad,length,width,material,tilt=0){
      for(let j=0;j<n;j++){
        const rail=mount(aft,x,0,0);rail.rotation.x=2*pi*j/n;
        box(rail,material,0,rad,0,length,.116,width).rotation.z=tilt;
        box(rail,j%3?alloy:hot,-length*.28,rad+.072,0,.161,.064,width*.66);
      }
    }
    function nozzle(x,y,z,q,n=24){
      can(aft,alloy,x+.089*q,y,z,q,.246*q,.958*q,'x',n);
      can(aft,gap,x-.021*q,y,z,q*.86,.071*q,.881*q,'x',n);
      can(aft,hot,x-.06*q,y,z,q*.745,.033*q,q*.746,'x',n);
      can(aft,white,x-.086*q,y,z,q*.397,.034*q,q*.395,'x',n);
      motors.push([g,-l*.5+(x-.108*q)*r,y*r,z*r,q*r]);
    }
    ring(dark,0,1.06,.19);ring(alloy,.105,1.036,.052);
    if(v===0&&id===0){
      ring(dark,-.347,.784,.681,.724);
      ring(steel,-1.585,.642,2.023,.553);
      for(let j=0;j<7;j++)ring(j>4?stripe:alloy,-.683-j*.266,.706-j*.018,.086);
      ribs(10,-1.467,.614,1.734,.069,nickel);
      nozzle(-2.709,0,0,.613);
      return g;
    }
    switch(v){
      case 0: // exposed concentric ion rings
        ring(steel,-.69,.941,1.38,.756);
        for(let j=0;j<6;j++)ring([alloy,dark,hot][j%3],-.15-.195*j,1-j*.036,.106);
        ribs(8,-.731,.944,1.41,.11,alloy,.099);nozzle(-1.44,0,0,.813);
        break;
      case 1: // hot, flared bell around a long combustion chamber
        ring(dark,-.62,.82,1.19,.633);ring(hot,-.58,.807,.536);
        ribs(8,-.61,.808,1.15,.169,steel,.135);
        ring(stripe,-1.046,.819,.197);ring(steel,-1.681,.612,1.16,1.19);
        ribs(14,-1.703,.936,1.252,.272,alloy,-.435);
        nozzle(-2.36,0,0,1.219);break;
      case 2: // scalloped, hexagonal turbine
        ring(steel,-.471,1.103,.752,1.27,6);ring(coat,-.805,1.343,.525,1.376,6);
        ring(stripe,-.964,1.39,.103,1.39,6);ring(gap,-1.079,1.066,.072);
        for(let j=0;j<12;j++){
          const blade=mount(aft,-1.157,0,0);blade.rotation.x=j*pi/6;
          box(blade,j%2?alloy:hot,0,.711,0,.096,.633,.162).rotation.x=.34;
        }
        nozzle(-1.33,0,0,.49,6);break;
      case 3: // side by side paired reactors
        box(aft,steel,-.42,0,0,.854,1.17,2.93);
        for(const side of pair){
          const zz=side*.795;
          can(aft,coat,-.752,0,zz,.66,1.57,.709);
          for(let j=0;j<4;j++)can(aft,[dark,hot,steel,stripe][j],-.76-j*.19,0,zz,.706,.095);
          nozzle(-1.679,0,zz,.651);
        }
        break;
      case 4: // armored vectoring vanes with a rectangular exhaust
        box(aft,panel,-.86,0,0,1.997,1.21,2.23);
        for(const s of pair){
          box(aft,coat,-.943,s*.68,0,2.21,.225,2.521).rotation.z=s*.129;
          for(let j=-2;j<=2;j++)box(aft,steel,-1.654,s*.693,j*.47,1.155,.088,.348).rotation.z=-s*.258;
          box(aft,stripe,-.841,0,s*1.146,1.669,1.482,.195);
        }
        box(aft,gap,-1.89,0,0,.183,.962,2.281);
        for(let i=-1;i<=1;i++){
          box(aft,hot,-2,i*.258,0,.161,.195,2.162);
          box(aft,white,-2.087,i*.258,0,.04,.076,1.849);
          motors.push([g,-l*.5-2.116*r,0,i*.724*r,.638*r]);
        }
        break;
      case 5:
        ring(alloy,-.484,.88,.873,.522);ring(hot,-1.012,.504,.771);
        for(const x of [-.55,-1.54]){
          ring(dark,x,1.22,.252);ring(hot,x,1.246,.117);
          ring(alloy,x-.15,1.154,.077);
        }
        ribs(6,-1.024,1.023,1.55,.318,coat);ring(steel,-1.819,.826,.466,.636);
        nozzle(-2.136,0,0,.625);break;
    }
    return g;
  }
  const firearms=new Set(),muzzles=[];
  function weapon(x,y,z,scale=1){
    const s=Math.sign(z)||1,g=part('guns',x,y,z,s),node=mount(g,0,0,0);
    firearms.add(g);node.scale.setScalar(scale);
    function muzzle(x,y=0,z=0){muzzles.push([g,x*scale,y*scale,z*scale])}
    for(let j=0;j<4;j++){
      const p=mount(node,-.161,0,0);p.rotation.x=j*pi/2;
      box(p,coat,0,.104,0,.541,.044,.102);
      box(p,hot,.051,.129,0,.183,.012,.043);
      can(p,steel,-.191,.119,0,.032,.034,.032,'y',8);
    }
    can(node,dark,-.12,0,0,.105,.83,.093);
    for(let j=0;j<5;j++)can(node,j===1?stripe:alloy,-.445+j*.105,0,0,.114,.053);
    if(gun===1||gun===4){
      if(gun===1)box(node,panel,.335,0,0,.511,.357,.178);
      for(const s of pair){
        const pod=mount(node,.316,0,s*(gun===1?.087:.182));
        box(pod,steel,0,0,0,.421,.157,.035);
        box(pod,gap,0,0,s*.022,.381,.126,.014);
        for(let i=0;i<5;i++)box(pod,i===4?amber:alloy,-.137+i*.068,0,s*.035,.03,.106,.021).rotation.z=-.219;
      }
    }
    if(gun===5){
      can(node,coat,.28,0,0,.19,.367,.1);
      can(node,ice,.409,0,0,.144,.036);
      muzzle(.59);
      for(let j=0;j<3;j++)can(node,alloy,.212+j*.074,0,0,.207-j*.019,.027);
      orb(node,glass,.477,0,0,.111,.11,.11);return g;
    }
    if(gun===4){
      can(node,coat,.371,0,0,.179,.686,.198,'x',8);
      for(let i=0;i<3;i++)can(node,i===1?stripe:steel,.537+i*.073,0,0,.207,.038,.218,'x',8);
      for(let i=0;i<6;i++){
        const a=i*pi/3;muzzle(.789,.118*Math.sin(a),.118*Math.cos(a));
        can(node,alloy,.723,.118*Math.sin(a),.118*Math.cos(a),.056,.064);can(node,gap,.73,.118*Math.sin(a),.118*Math.cos(a),.046,.058);
        can(node,amber,.764,.118*Math.sin(a),.118*Math.cos(a),.021,.021);
      }return g;
    }
    const barrels=[1,2,1,4][gun],len=[1.58,1.21,1.47,1.11][gun];
    for(let i=0;i<barrels;i++){
      const a=i*2*pi/barrels,r=barrels===1?0:.111;
      muzzle(.34+len,Math.cos(a)*r,Math.sin(a)*r);
      const b=mount(node,.26,Math.cos(a)*r,Math.sin(a)*r);
      can(b,alloy,len/2,0,0,gun===2?.071:.043,len,.028);
      for(let j=0;j<4;j++)can(b,steel,.113+j*.087,0,0,gun===2?.082:.057,.041);
      if(gun===2){
        for(let j=0;j<7;j++)can(b,j%2?hot:alloy,.492+j*.102,0,0,.13+.037*Math.cos(j),.068);
        for(const k of pair)box(b,steel,1.26,k*.103,0,.53,.058,.097);
      }
      if(gun===3&&i===0)for(const x of [.428,.801])can(node,steel,x,0,0,.193,.067,.19,'x',8);
      can(b,alloy,len-.172,0,0,.067,.071);
      can(b,dark,len-.04,0,0,.058,.209);
      can(b,stripe,len+.044,0,0,.061,.042);
      can(b,gun===2?ice:amber,len+.069,0,0,.031,.016);
    }
    return g;
  }
  function wing(sign,bank,x,y,inner,tip,sweep,chord,rootChord=1.55,prop=false,fire=true){
    const g=part('wings',x,y,sign*inner,sign);
    // Shape the entire wing, including the tip hardpoint. Short stabilizers
    // on larger hulls gain an outboard extension when a kit is fitted.
    const reach=tip-inner;
    const span=style?Math.max(reach,1.03)*[1,.95,1.18,.96,1.15,1.04][style]:reach;
    const shift=[sweep,1.21,-.29,-.22,-1.74,-.67][style],z=sign*span;
    const rootW=style?Math.max(rootChord,1.17):rootChord;
    const tipW=[chord,.327,.885,.592,.34,1.391][style];
    function xy(t,b){
      const curve=[0,-.29,.15,.07,.249,-.113][style]*Math.sin(t*pi);
      return [shift*t+curve+b*(rootW*(1-t)+tipW*t),z*t];
    }
    function skin(m,lo,hi,a,b,h){
      const t=(lo+hi)/2;
      plate(g,m,[xy(lo,a),xy(t,a),xy(hi,a),xy(hi,b),xy(t,b),xy(lo,b)],0,h);
    }
    skin(coat,0,1,-.5,.5,.109);
    for(const t of [.16,.34,.688,.812,.961])skin(dark,t,t+.009,-.47,.47,.113);
    if(id===0){
      skin(stripe,.29,.51,-.476,.48,.122);
      for(let j=0;j<5;j++)skin(stripe,.619+j*.036,.639+j*.036,-.116,.41,.12);
    }else{skin(stripe,.366,.581,-.476,.48,.122);skin(trim,.604,.635,-.437,.471,.122)}
    skin(stripe,.829,.949,-.482,.487,.124);
    skin(steel,.096,.77,-.49,-.361,.131);
    for(let i=0;i<7;i++)skin(i===1?hot:gap,.166+.071*i,.205+.071*i,-.478,-.387,.137);
    const point=(t,b,h=0)=>{const [x,z]=xy(t,b);return [x,h,z]};
    for(let i=0;i<4;i++)beam(g,alloy,point(i/4,.49),point((i+1)/4,.49),.032);
    for(let i=0;i<8;i++)for(const b of [-.316,.382]){
      const [x,z]=xy(.092+i*.113,b);
      can(g,steel,x,0,z,.017,.132,.017,'y',6);
    }
    const up=bank<0?-1:1;
    if(style===1){
      plate(g,stripe,[xy(.52,.26),xy(.84,.38),[shift+.699,z*1.079],xy(.99,-.429)],0,.143);
      beam(g,alloy,point(.57,.36),[shift+.691,0,z*1.075],.039);
    }
    if(style===2){
      // Forked outboard radiators.
      for(const k of pair){
        const offset=shift+k*.391;
        plate(g,coat,[[offset-.119,z*.948],[offset+.131,z*.948],[offset-.146,z+sign*.641],[offset-.288,z+sign*.609]],0,.121);
        can(g,dark,offset-.18,0,z+sign*.561,.114,.505);
        can(g,hot,offset+.078,0,z+sign*.561,.088,.038);
      }
    }
    if(style===3){
      for(const k of pair){
        const upright=mount(g,shift,0,z*.913);upright.rotation.x=-k*sign*1.104;
        plate(upright,coat,[[-.357,0],[.351,0],[-.214,sign*.944],[-.526,sign*.926]],0,.107);
        plate(upright,stripe,[[-.479,sign*.733],[-.132,sign*.733],[-.214,sign*.941],[-.516,sign*.915]],0,.121);
        beam(upright,alloy,[.329,0,0],[-.214,0,sign*.964],.024);
      }
    }
    if(style===4){
      plate(g,panel,[xy(.064,-.325),xy(.611,-.209),[shift-.816,z*1.109],xy(.906,.325),xy(.39,.44)],0,.129);
      beam(g,stripe,point(.469,.241),[shift-.818,0,z*1.109],.053);
    }
    if(style===5)for(let j=0;j<3;j++){
      const t=.117+.284*j;
      skin(dark,t,t+.276,-.386,.387,.225);
      skin(j===1?stripe:panel,t+.014,t+.252,-.369,.37,.254);
      for(let i=0;i<5;i++)skin(steel,t+.037+i*.04,t+.061+i*.04,-.268,.127,.274);
    }
    const tipLight=point(.922,.28,up*.082);
    orb(g,sign>0?amber:ice,...tipLight,.053,.031,.044);
    const angle=bank+(bank>=0?1:-1)*[0,.157,.034,.03,.118,.06][style];
    const level=t=>y+Math.sin(angle)*span*t,dist=t=>sign*(inner+Math.cos(angle)*span*t);
    const set=[[g,0,0]];
    if(fire)set.push([weapon(x+shift-.05,level(1),dist(1),id===0?1.21:.75),span,0]);
    if(prop){
      const offset=angle<0?-.143:.143;
      const d=drive(x+.041,level(.153)+offset,dist(.153),.276,1.53);
      turbine(d,.769,.276,15,2);
      can(d,coat,.577,0,0,.29,.373,.282);
      can(d,stripe,.393,0,0,.292,.055);
      set.push([d,span*.153,offset]);
    }
    joints.push({set,angle,sign,y,inner});
    // Keep the engine and its nose, tail and struts on the same rotating hardpoint.
    return (engine,station,above=0)=>{
      set.push([engine,station*span,above]);
      return engine;
    };
  }
  // Wedge plates are defined by their actual outer skin, including the slopes.
  function skin(g,m,points){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(points.length*2),2));
    geo.setIndex(points.length===3?[0,1,2]:[0,1,2,0,2,3]);geo.computeVertexNormals();
    mesh(g,m,geo,0,0,0);
  }
  // Pilots on enclosed ships appear on the cabin projector.
  const internalCrew=[1,2,3,4,9,10,11,12].includes(id);
  const nickel=material(0x84878a,.55,.38),recess=material(0x171c23,.77,.16);
  const chalk=material(coat.color.clone().multiplyScalar(.79),.52,.29);
  const redOxide=material(0x923727,.6,.41),brass=material(0xc59d5d,.43,.56);
  const windowsLit=lamp(0xffdfa9);
  function rim(g,m,x,y,z,r,t,vertical=true){
    const o=mesh(g,m,new T.TorusGeometry(r,t,6,32),x,y,z);
    if(vertical)o.rotation.x=pi/2;else o.rotation.y=pi/2;
  }
  function sensor(g,x,y,z,size,variant){
    const arm=mount(g,x,y,z);arm.scale.setScalar(size);
    can(arm,steel,0,.054,0,.137,.116,.084,'y');
    for(const s of pair)beam(arm,alloy,[.066,.011,s*.074],[-.034,.198,s*.033],.03);
    const dish=mount(arm,-.067,.211,0);dish.rotation.z=variant===2?.21:.49;
    dish.rotation.y=-.117;
    if(variant===1){
      box(dish,panel,0,0,0,.059,.274,.566);
      for(let j=-3;j<=3;j++)box(dish,coat,.038,0,j*.074,.024,.247,.062);
    }else{
      can(dish,chalk,0,0,0,.074,.09,.269,'x',32);
      can(dish,coat,.05,0,0,.269,.021,.275,'x',32);
      rim(dish,nickel,.066,0,0,.264,.014,false);
      for(let j=0;j<8;j++){
        const a=j*pi/4;
        beam(dish,panel,[.074,.243*Math.sin(a),.243*Math.cos(a)],[.171,0,0],.008);
      }
      can(dish,steel,.124,0,0,.026,.193);
      can(dish,ice,.226,0,0,.019,.028);
    }
  }
  function freighter(){
    const cx=-.551,R=1.846,hub=mount(base,cx,0,0);
    const radius=(r,a,y)=>[r*Math.cos(a),y,r*Math.sin(a)];
    const height=r=>.487-.181*r;
    can(hub,recess,0,0,0,R,.235,R,'y',80);
    for(const side of pair){
      can(hub,nickel,0,side*.246,0,side>0?R:.505,.266,side>0?.505:R,'y',80);
      // Irregular concentric armor panels separated by radial service channels.
      const shell=mount(hub,0,0,0);shell.scale.y=side;
      for(let j=0;j<48;j++){
        const a=j*pi/24;
        const seam=j%4===0?.014:.003;
        const ranges=side>0?[.47,.881+(j%4)*.044,1.438+.072*Math.sin(j),R]:[.47,1.26,R];
        for(let i=1;i<ranges.length;i++){
          const inner=ranges[i-1]+.007,outer=ranges[i]-.006,h=.004*Math.sin(i*54+j*24);
          const tile=(m,l,r,b,d,lift)=>skin(shell,m,[[l,b],[l,d],[r,d],[r,b]].map(([rad,t])=>radius(rad,t,height(rad)+h+lift)));
          const color=[3,14,26,32,39,41].includes(j)&&i===2?redOxide:
            (i*47+j*11)%13===1?stripe:(i+j)%6===0?panel:j%3?chalk:coat;
          tile(color,inner,outer,a+seam,a+pi/24-.004,0);
          if(side>0&&!mini){
            tile(j%4?panel:steel,inner+.036,inner+.094,a+.021,a+.087,.005);
            if(j%3===0)tile(nickel,inner+.12,outer-.058,a+.067,a+.076,.006);
          }
        }
        const edge=mount(shell,0,0,0);edge.rotation.y=-a;
        box(edge,chalk,1.825,.128,.117,.093,.068,.232);
        if(j%4===0){
          box(edge,recess,1.221,.271,0,1.204,.032,.048).rotation.z=-.18;
          box(edge,steel,1.274,.267,0,.624,.036,.018).rotation.z=-.18;
        }
        if(side===1){
          for(let i=0;i<4;i++)box(edge,i===2&&j%3===0?windowsLit:i%2?steel:panel,1.851,.048*Math.cos(j+i),.05*i,.058,.055,.034);
        }
      }
      can(hub,steel,0,side*.402,0,.509,.076,.509,'y',48);
      can(hub,chalk,0,side*.462,0,.417,.065,.417,'y',40);
      rim(hub,dark,0,side*.497,0,.302,.018);
      can(hub,coat,0,side*.5,0,.242,.079,.242,'y',24);
      // Raised docking tunnels to the port and starboard hatches.
      const tunnel=mount(hub,0,0,0);tunnel.rotation.y=-side*pi*.5;
      box(tunnel,dark,1.24,0,0,1.477,.357,.512);
      for(const k of pair){
        box(tunnel,chalk,1.148,k*.28,0,1.449,.086,.494).rotation.z=-k*.108;
        box(tunnel,steel,1.28,k*.243,.207,1.249,.057,.056).rotation.z=-k*.108;
      }
      for(let j=0;j<5;j++)box(tunnel,j%2?panel:coat,.645+j*.25,.39-j*.029,0,.223,.037,.331).rotation.z=-.108;
      can(tunnel,nickel,1.884,0,0,.273,.195,.276);
      can(tunnel,gap,1.991,0,0,.222,.04);
      rim(tunnel,coat,2.009,0,0,.245,.022,false);
      can(tunnel,steel,2.011,0,0,.147,.034);
    }
    // Six cooling fans on the aft equipment deck.
    for(let j=0;j<6;j++){
      const a=pi+(j-2.5)*.294;
      const vent=mount(hub,0,0,0);vent.rotation.y=-a;
      const p=mount(vent,1.377,.247,0);p.rotation.z=-.181;
      can(p,steel,0,0,0,.187,.065,.187,'y');
      can(p,recess,0,.034,0,.156,.021,.156,'y');
      rim(p,panel,0,.046,0,.175,.016);
      for(let k=-3;k<=3;k++)box(p,dark,k*.036,.051,0,.011,.013,.29-.014*k*k);
      for(let k=0;k<4;k++)box(vent,k%2?nickel:panel,.794,.352,k*.066-.102,.438,.036,.04).rotation.z=-.181;
    }
    for(const side of pair){
      for(let j=0;j<6;j++){
        const rack=mount(hub,0,0,0);rack.rotation.y=side*(.701+j*.368);
        for(let k=0;k<5;k++){
          const x=.729+.156*k;
          box(rack,k%3?nickel:steel,x,height(x)+.006,-.063,.142,.033,.072).rotation.z=-.178;
          box(rack,k%2?dark:chalk,x,height(x)+.023,-.073,.081,.014,.039).rotation.z=-.178;
        }
        beam(rack,alloy,[.694,.392,-.13],[1.33,.268,-.13],.014);
      }
    }
    // The bow has two hollow machinery bays and an open tow channel.
    const reach=[2.474,2.729,2.247,2.504,2.653,2.42][style],width=[.698,.539,.914,.751,.615,.883][style];
    for(const s of pair){
      const jaw=part('wings',0,0,0,s);
      const sideZ=(x)=>1.306-(x-.402)*(1.306-width)/(reach-.402);
      const deck=[[.38,s*.229],[reach,s*.229],[reach,s*width],[.38,s*1.31]];
      plate(jaw,recess,deck,0,.218);
      for(const k of pair)plate(jaw,chalk,deck,k*.135,.072);
      for(let j=0;j<8;j++){
        const x=1.021+(reach-1.051)*j/8;
        const z=sideZ(x);
        box(jaw,j===6?trim:steel,x,.004,s*.227,.127,.082,.054);
        box(jaw,j%4?nickel:dark,x,.003,s*z,.173,.113,.053).rotation.y=s*.265;
        if(j%3===0)box(jaw,amber,x,.01,s*(z+.029),.046,.04,.032);
        box(jaw,j%2?coat:panel,x,.183,s*.299,.152,.035,.108);
      }
      for(const [x,r] of [[1.318,.165],[reach-.389,.122]]){
        const z=s*(sideZ(x)+.229)*.5;
        can(jaw,recess,x,.18,z,r,.024,r,'y');
        rim(jaw,nickel,x,.197,z,r,.018);
        for(let j=-2;j<=2;j++)box(jaw,steel,x+j*.041,.206,z,.017,.011,r*1.39);
      }
      for(let j=0;j<5;j++){
        const x=1.387+j*.176,Z=sideZ(x)-.087;
        box(jaw,j===1?redOxide:panel,x,.183,s*Z,.146,.022,.089).rotation.y=s*.28;
        box(jaw,steel,x,.196,s*(Z-.067),.133,.011,.018).rotation.y=s*.28;
      }
      box(jaw,steel,reach+.015,0,s*(width+.229)/2,.048,.206,width-.218);
      box(jaw,windowsLit,reach+.044,0,s*(width+.229)/2,.019,.093,(width-.228)*.71);
      beam(jaw,nickel,[.65,.188,s*sideZ(.65)],[reach,.186,s*width],.023);
      if(style===1)can(jaw,brass,reach-.113,.169,s*.326,.071,.917);
      if(style===2||style===5)for(let j=0;j<3;j++)box(jaw,style===5?stripe:panel,1.49+.323*j,.217,s*.79,.263,.118,.289);
      if(style===3||style===4)can(jaw,style===3?stripe:alloy,1.96,.204,s*.429,.101,1.251);
    }
    box(base,steel,.957,0,0,1.576,.266,.482);
    box(base,chalk,.911,.193,0,1.714,.165,.413).rotation.z=-.142;
    for(let j=0;j<6;j++)box(base,j===4?stripe:panel,.52+j*.184,.346-j*.026,0,.157,.042,.379).rotation.z=-.142;
    box(base,dark,1.726,0,0,.097,.182,.324);
    for(let j=0;j<7;j++)box(base,nickel,1.786,0,(j-3)*.041,.022,.156,.019);
    // The asymmetric corridor bends into a ribbed cylindrical cockpit.
    beam(base,chalk,[-.28,.174,.485],[.885,.134,1.477],.243);
    beam(base,nickel,[-.37,.366,.421],[.828,.346,1.439],.049);
    const pod=mount(cab,1.282,.128,1.456);
    seats.push([1.439,.128,1.456,.874]);
    can(pod,chalk,-.163,0,0,.263,.798,.265);
    for(let j=0;j<5;j++)can(pod,j===3?stripe:nickel,-.493+.149*j,0,0,.271,.029);
    const panes=[9,6,12,8,5,10][house];
    can(pod,glass,.428,0,0,.255,.418,.162,'x',panes);
    for(let j=0;j<panes;j++){
      const p=mount(pod,0,0,0);p.rotation.x=j*2*pi/panes;
      beam(p,alloy,[.216,.258,0],[.653,.164,0],house===2?.025:.015);
      beam(p,steel,[.664,.167,0],[.673,.086,0],.011);
    }
    can(pod,nickel,.638,0,0,.178,.035);
    can(pod,glass,.659,0,0,.148,.025);
    rim(pod,alloy,.669,0,0,.163,.015,false);
    rim(pod,steel,.681,0,0,.081,.009,false);
    if(house===2||house===4)box(pod,steel,.226,.245,0,.418,.039,.27);
    sensor(cab,-.014,.288,-1.079,.98,house);
    if(house===5)sensor(cab,-.717,.293,-1.284,.671,0);
    const aft=part('engine');
    for(let j=-17;j<=17;j++){
      const a=j*.061,p=mount(aft,cx,0,0);p.rotation.y=-a;
      box(p,dark,-1.906,0,0,.111,.281,.124);
      box(p,hot,-1.966,0,0,.027,.182,.118);
      box(p,white,-1.983,0,0,.014,.047,.117);
      for(const s of pair)box(p,panel,-1.893,.131*s,0,.224,.048,.127);
      if(j%[5,3,2,4,7,6][v]===0)box(p,steel,-1.989,0,0,.031,.239,.022+v*.005);
      if(v===3||v===5)box(p,steel,-1.996,0,0,.032,.026,.13);
      if(j%3===0)motors.push([aft,cx-2*Math.cos(a),0,2*Math.sin(a),.126]);
    }
    // Dorsal and ventral gun wells. Four tubes share a recoil cradle.
    for(const s of pair){
      const g=weapon(cx+.178,s*.561,0,.34);
      can(g,steel,-.143,0,0,.168,.088,.163,'y');
      box(g,panel,-.035,0,0,.286,.117,.237);
      if(!gun)muzzles.pop();
      if(!gun)for(const k of [-1,1])for(const sign of pair){
        muzzles.push([g,.567,k*.045,sign*.073]);
        can(g,steel,.259,k*.045,sign*.073,.026,.54);
        can(g,alloy,.531,k*.045,sign*.073,.032,.071);
      }
    }
    socket=[-.241,.377,.73];
  }
  function destroyer(){
    // A single keel, four inclined faces, a recessed rim and a vertical stern.
    const stern=-2.236,tip=3.023,L=tip-stern,W=1.686;
    const breadth=x=>(tip-x)*W/L;
    const depth=(x,z)=>.061+(tip-x)*.091-Math.abs(z)*.235;
    const led=lamp(0xb6dcff);
    const decks=part('wings');
    for(const s of pair){
      const point=(t,u,k,lift=0)=>{
        const x=tip-t*L,z=s*u*t*W;
        return [x,k*(depth(x,z)+lift),z];
      };
      for(const k of pair){
        const p=(a,b,o)=>point(a,b,k,o);
        skin(base,chalk,[p(0,0),p(1,0),p(1,1)]);
        skin(base,nickel,[p(1,0),p(1,1),[stern,0,s*W],[stern,0,0]]);
        for(let i=0;i<18;i++){
          const a=i/18+.0009,b=(i+1)/18-.0009;
          const count=2+Math.floor(a*10);
          for(let j=0;j<count;j++){
            const l=(j+.016)/count,r=(j+.984)/count;
            const h=((j*17+9*i)%7)*.0011+.004;
            skin(base,(i+j)%7===1?panel:(i*5+j)%6===0?coat:chalk,[p(a,l,h),p(b,l,h),p(b,r,h),p(a,r,h)]);
          }
          if(!mini&&i>3){
            const l=.66+.14*Math.sin(i*14);
            skin(base,i%4?nickel:stripe,[p(a,l,.015),p(a,l+.043,.015),p(b,l+.043,.015),p(b,l,.015)]);
          }
        }
        beam(base,panel,p(.012,1),p(1,1),.028);
        beam(base,steel,p(.012,1,-.038),p(1,1,-.038),.019);
      }
      skin(base,recess,[point(0,1,1),point(1,1,1),point(1,1,-1),point(0,1,-1)]);
      for(let j=1;j<82;j++){
        const x=tip-L*j/82,z=s*(breadth(x)+.009);
        box(base,j%6?steel:nickel,x,0,z,.051,.045+.051*(j%3),.032).rotation.y=s*.31;
        if(j%3||j%7===0)box(base,j%4?windowsLit:led,x,.016*Math.sin(j),z+s*.018,.027,.015,.018);
      }
      for(let j=0;j<22;j++){
        const x=-2+j*.179;
        const z=s*breadth(x)*(.71+.073*Math.sin(j*2.162));
        const panel=mount(base,x,depth(x,z)+.017,z);
        panel.rotation.z=-.091;panel.rotation.x=s*.23;
        box(panel,j%4?nickel:steel,0,0,0,.086,.018,.073);
        for(let k=0;k<3;k++)box(panel,k===1?dark:coat,k*.024-.022,.014,0,.015,.013,.056);
      }
      // Individually stepped hangars, aft service bays and main batteries.
      for(let j=0;j<6;j++){
        const x=-1.883+j*.298,z=(.883-.071*j)*s;
        const y=depth(x,z);
        const bay=mount(decks,x,y,z);bay.rotation.y=.232*s;
        box(bay,nickel,0,.037,0,.278,.103,.152);
        box(bay,panel,.025,.091,0,.225,.041,.162);
        for(let i=0;i<4;i++)box(bay,i%3?gap:led,-.09+i*.051,.046,s*.082,.038,.022,.014);
        if(j<4){
          can(bay,dark,0,.116,0,.091,.039,.08,'y',12);
          box(bay,steel,0,.152,0,.113,.052,.108);
          for(const k of pair)can(bay,alloy,.087,.157,k*.031,.012,.157);
        }
      }
      weapon(-.446,.333,.687*s,.285);
      for(let j=0;j<4;j++){
        const x=-1.94+j*.517,z=s*(1.297-.169*j);
        const cell=mount(decks,x,depth(x,z),z);cell.rotation.y=s*.318;
        box(cell,panel,0,.028,0,.321,.046,.151);
        for(let k=0;k<5;k++)box(cell,dark,-.107+k*.052,.052,0,.026,.017,.12);
      }
    }
    // The superstructure occupies only the aft half of the dorsal surface.
    function terrace(x,end,y,w,rise,front){
      const path=[[x,-w],[end-.18,-front],[end,-front*.48],[end,front*.48],[end-.18,front],[x,w]];
      plate(decks,steel,path,y-rise*.5,rise);
      plate(decks,chalk,path,y,.038);
      for(const s of pair){
        for(let j=0;j<7;j++){
          const t=j/7,X=x+.04+(end-x-.261)*t,Z=s*(w+(front-w)*t);
          box(decks,j%2?panel:nickel,X,y+.028,Z*.947,(end-x)/11,.03,.063);
          box(decks,nickel,X,y-.051,Z+s*.019,.044,.076,.026);
        }
        for(let j=0;j<19;j++){
          const t=j/19,X=x+(end-x-.18)*t,Z=s*(w+(front-w)*t);
          box(decks,j%4?nickel:dark,X,y-.057,Z,.064,.063,.058);
          if(j%3)box(decks,j%5?led:amber,X,y-.052,Z+s*.032,.036,.013,.011);
        }
        box(decks,nickel,x+.27,y+.041,w*s*.808,.26,.077,.108);
      }
    }
    terrace(-2.056,.841,.492,.857,.211,.147);
    terrace(-2.021,.315,.603,.746,.123,.134);
    terrace(-1.932,-.226,.711,.608,.116,.15);
    terrace(-1.853,-.817,.815,.463,.121,.193);
    if(style===1||style===3)terrace(-1.751,-1.18,.897,.37,.117,.179);
    if(style===2||style===5)for(const s of pair)for(let i=0;i<3;i++){
      const pod=mount(decks,-1.761+i*.47,.368,(1.02-.12*i)*s);
      if(style===2)orb(pod,coat,0,.026,0,.162,.128,.162);
      else box(pod,stripe,0,0,0,.378,.216,.182);
      can(pod,nickel,0,-.069,0,.162,.201,.146,'y');
    }
    if(style===4||style===3){
      plate(decks,panel,[[.04,-.228],[2.189,-.047],[2.189,.047],[.04,.228]],.354,.083).rotation.x=pi/2;
      for(const s of pair)box(decks,stripe,-.14,.489,.213*s,1.344,.033,.061);
    }
    // Raised command neck, narrow T bridge, viewport slit and geodesic shields.
    const bridge=mount(cab,-1.537,.802,0);
    seats.push([-1.492,1.163,0,.966]);
    const span=[.604,.724,.479,.68,.814,.611][house];
    box(bridge,steel,0,.167,0,.348,.399,.389);
    for(const s of pair){
      box(bridge,panel,-.041,.146,s*.213,.238,.308,.077).rotation.x=s*.147;
      box(bridge,nickel,.177,.181,s*.132,.053,.354,.062);
    }
    box(bridge,panel,0,.363,0,.263,.171,span*2);
    box(bridge,coat,0,.451,0,.308,.041,span*2+.039);
    box(bridge,gap,.141,.388,0,.022,.065,span*1.93);
    for(let i=-11;i<=11;i++)box(bridge,i%4?led:windowsLit,.156,.384,span*i/12,.015,.018,span*.055);
    for(const s of pair){
      const node=mount(bridge,0,.468,s*span*.78);
      can(node,steel,0,.036,0,.11,.078,.072,'y');
      mesh(node,coat,new T.IcosahedronGeometry(house===2?.137:.102,1),0,.134,0);
      rim(node,nickel,0,.121,0,.099,.009);
      if(house===1||house===5)beam(node,steel,[0,.183,0],[0,.381,0],.013);
    }
    for(let j=-2;j<=2;j++)can(bridge,steel,0,.548,j*.064,.011,.171,.009,'y',6);
    box(bridge,nickel,0,.611,0,.038,.033,.35);
    if(house===3||house===4)box(bridge,stripe,0,.669,0,.112,.064,span*1.45);
    const aft=part('engine');
    for(const z of [-.909,0,.909]){
      const q=1-Math.abs(z)*.165;
      const node=mount(aft,stern,0,z);node.scale.setScalar(q);
      const depth=.265+.027*v;
      can(node,nickel,-.081,0,0,.323,.247,.362);
      can(node,dark,-depth,0,0,.306,.217,.284);
      can(node,hot,-depth-.12,0,0,.249,.038);
      can(node,white,-depth-.142,0,0,.173,.012);
      for(let i=0;i<3+v;i++)rim(node,i===2?stripe:alloy,-.207-.032*i,0,0,.302,.016,false);
      motors.push([aft,stern-(depth+.16)*q,0,z,.263*q]);
    }
    for(const s of pair)for(const k of pair){
      can(aft,dark,stern-.121,.198*s,.447*k,.104,.261);
      can(aft,hot,stern-.25,.198*s,.447*k,.081,.033);
    }
    socket=[-.243,.677,0];
  }
  function twinIon(){
    orb(base,steel,0,0,0,.721,.731,.735);
    for(const s of pair){
      const panelRoot=part('wings',0,0,s*1.592,s);
      can(base,panel,0,0,s*.984,.165,1.132,.241,'z');
      for(let j=0;j<6;j++)can(base,j%2?coat:steel,0,0,s*(.744+j*.144),.221+.029*j,.054,.227+.029*j,'z',8);
      for(const k of pair)beam(base,steel,[0,.374*k,s*.516],[0,.143*k,s*1.382],.063);
      const outline=[
        [[0,2.05],[1.47,1.026],[1.47,-1.026],[0,-2.05],[-1.47,-1.026],[-1.47,1.026]],
        [[-.94,1.49],[2.573,1.16],[.609,.168],[.609,-.168],[2.573,-1.16],[-.94,-1.49],[-1.57,0]],
        [[-1.284,1.591],[1.344,1.591],[1.02,0],[1.344,-1.591],[-1.284,-1.591],[-1.663,0]],
        [[0,2.39],[1.011,1.616],[1.043,-1.416],[0,-2.394],[-1.039,-1.568],[-1.182,1.686]],
        [[-2.181,1.277],[.931,1.291],[1.756,.256],[1.756,-.256],[.931,-1.291],[-2.181,-1.277],[-1.062,0]],
        [[-.755,1.911],[.755,1.911],[1.612,1.059],[1.612,-1.059],[.755,-1.911],[-.755,-1.911],[-1.612,-1.059],[-1.612,1.059]]
      ][style].map(([x,y])=>[x,y,s*[0,-.427,.356,-.162,.27,-.131][style]*Math.abs(y)]);
      for(let i=0;i<outline.length;i++){
        const a=outline[i],b=outline[(i+1)%outline.length];
        skin(panelRoot,recess,[[0,0,0],a,b]);
        beam(panelRoot,panel,a,b,.076);
        beam(panelRoot,nickel,[0,0,0],a,.051);
        for(let j=1;j<=11;j++){
          const p=j/12;
          beam(panelRoot,dark,a.map(v=>v*p),b.map(v=>v*p),.011);
        }
        if(style===5)beam(panelRoot,stripe,a.map(v=>v*.91),b.map(v=>v*.91),.062);
      }
      can(panelRoot,steel,0,0,0,.503,.174,.503,'z',6);
      can(panelRoot,panel,0,0,s*.12,.327,.107,.327,'z',6);
      can(panelRoot,recess,0,0,s*.192,.171,.065,.171,'z',6);
      drive(-.656,.009,s*.238,.147,.299);
      weapon(.524,-.441,s*.224,.546);
    }
    const n=[8,6,12,5,4,10][house];
    seats.push([.644,0,0,1]);
    can(cab,steel,.572,0,0,.582,.217,.511);
    can(cab,glass,.694,0,0,.478,.053,.451,'x',n);
    rim(cab,panel,.699,0,0,.486,.053,false);
    for(let j=0;j<n;j++){
      const post=mount(cab,.739,0,0);post.rotation.x=2*pi*j/n;
      box(post,nickel,0,.32,0,.056,.349,house===4?.081:.043);
    }
    can(cab,steel,.745,0,0,.182,.063,.174,'x',n);
    can(cab,gap,.779,0,0,.132,.026,.132,'x',n);
    if(house===2||house===5)rim(cab,stripe,.768,0,0,.351,.026,false);
    can(base,nickel,0,.696,0,.291,.081,.213,'y',8);
    socket=[0,.721,0];
  }
  // Cross sections run aft to fore, measured at the roof, keel and widest chine.
  // Return the corners too, so the glass mullions can follow the curved deck.
  function shell(g,m,rows){
    const rings=rows.map(([x,roof,keel,w,flat=.63,shoulder=.27])=>{
      const h=roof-keel;
      return [[x,roof,-w*flat],[x,roof,w*flat],[x,roof-h*shoulder,w],
        [x,keel+h*.24,w],[x,keel,w*.71],[x,keel,-w*.71],
        [x,keel+h*.24,-w],[x,roof-h*shoulder,-w]];
    });
    for(let j=1;j<rings.length;j++){
      const a=rings[j-1],b=rings[j];
      for(let i=0;i<8;i++){
        const k=(i+1)%8;
        skin(g,m,[a[i],a[k],b[k],b[i]]);
      }
    }
    for(const ring of [rings[0],rings.at(-1)])for(let j=1;j<7;j++)skin(g,m,[ring[0],ring[j],ring[j+1]]);
    return rings;
  }
  function windshield(g,rows,posts,edge=alloy,t=.022){
    const rings=shell(g,glass,rows);
    for(const j of posts)for(const i of [6,7,0,1,2])beam(g,edge,rings[j][i],rings[j][(i+1)%8],t);
    for(const i of [0,1,3,6])for(let j=1;j<rows.length;j++)beam(g,i===0||i===1?edge:dark,rings[j-1][i],rings[j][i],t*.88);
  }
  function hatch(g,x,y,z,w,h,s,m=panel){
    const p=mount(g,x,y,z);
    box(p,recess,0,0,0,w,h,.018);
    box(p,m,0,0,s*.012,w*.93,h*.91,.018);
    for(const dx of pair)for(const dy of pair)can(p,steel,dx*w*.408,dy*h*.356,s*.024,.013,.012,.013,'z',6);
    box(p,dark,w*.15,h*.22,s*.026,w*.36,h*.086,.016);
    return p;
  }
  function turbine(g,x,r,bladeCount,spokes){
    const hub=mount(g,x,0,0);hub.scale.setScalar(r);
    can(hub,recess,.048,0,0,.94,.099);
    rim(hub,alloy,.123,0,0,.968,.067,false);
    rim(hub,dark,.11,0,0,.81,.069,false);
    for(let i=0;i<bladeCount;i++){
      const p=mount(hub,.109,0,0);p.rotation.x=i*2*pi/bladeCount;
      box(p,i%3?dark:steel,0,.51,0,.049,.561,.068).rotation.y=.36;
    }
    for(let i=0;i<spokes;i++){
      const p=mount(hub,.194,0,0);p.rotation.x=i*2*pi/spokes;
      box(p,alloy,0,.512,0,.104,.884,.077);
    }
    can(hub,steel,.17,0,0,.259,.253,.164);
    can(hub,gap,.304,0,0,.13,.036);
    can(hub,alloy,.327,0,0,.056,.034);
  }
  function vertical(g,m,x,y,z,points,thick=.061){
    const f=mount(g,x,y,z);f.rotation.x=pi/2;
    plate(f,m,points.map(([x,y])=>[x,-y]),0,thick);
    return f;
  }
  function rail(g,m,points,r){
    for(let i=1;i<points.length;i++)beam(g,m,points[i-1],points[i],r);
  }
  // Compact lifting surfaces and variable incidence stabilizers attach at
  // their pivot, including any weapons and pods bolted onto them.
  function pivot(s,x,y,inner,angle,stowed){
    const g=part('wings',x,y,s*inner,s),set=[[g,0,0]];
    joints.push({set,angle,sign:s,y,inner,stowed});
    return {g,attach(node,span,offset=0){set.push([node,span,offset]);return node}};
  }
  function roundHatch(g,x,y,z,r){
    can(g,dark,x,y,z,r,.024,r,'y',16);
    can(g,nickel,x,y+.013,z,r*.85,.028,r*.85,'y',16);
    can(g,panel,x,y+.03,z,r*.61,.018,r*.61,'y',12);
    box(g,steel,x,y+.043,z,r*.99,.012,r*.13);
  }
  function xWing(){
    shell(base,coat,[[-2.07,.33,-.37,.43],[-1.29,.397,-.389,.455],[-.57,.398,-.369,.405],
      [.34,.276,-.299,.322],[2.37,.128,-.164,.162],[2.68,.05,-.11,.127]]);
    shell(base,steel,[[2.36,.138,-.165,.166],[2.48,.116,-.149,.156],[2.71,.049,-.109,.131]]);
    shell(base,panel,[[2.5,.117,-.152,.157],[2.732,.042,-.105,.13]]);
    if(house)canopy(-.026,.297,0,1);
    else{
      seats.push([0,.49,0,1]);
      windshield(cab,[[-.614,.47,.289,.274],[-.466,.66,.314,.289],[-.153,.643,.298,.27],
        [.542,.309,.228,.206]],[0,1,2,3],nickel);
    }
    for(const s of pair){
      for(const k of pair)wing(s,k*.309,-.83,k*.143,.24,2.58,-.22,.73,1.79,true);
      const rail=mount(base,1.19,-.017,s*.259);rail.rotation.y=s*.081;
      box(rail,stripe,0,0,0,2.277,.149,.028);
      box(rail,coat,-.37,-.051,0,.946,.041,.044);
      for(let j=0;j<5;j++)box(rail,j%2?coat:dark,.955-j*.061,.007,s*.017,.028,.117,.012);
      beam(base,nickel,[.39,.274,s*.194],[2.348,.126,s*.089],.014);
      hatch(base,-1.58,.014,s*.45,.67,.31,s);
      box(base,dark,-1.634,.369,s*.139,.53,.061,.199);
      for(let j=0;j<6;j++)box(base,alloy,-1.839+.083*j,.402,s*.139,.036,.034,.164);
      for(let j=0;j<3;j++)can(base,j===0?ice:steel,-2.085,0,s*(.104+j*.107),.042,.056);
    }
    for(const side of pair){
      const trench=mount(base,.992,.005,side*.279);trench.rotation.y=side*.081;
      box(trench,dark,-.248,-.091,0,1.43,.042,.034);
      for(let j=0;j<8;j++)box(trench,nickel,-.877+.089*j,-.091,side*.023,.042,.025,.022);
      can(trench,alloy,-.183,-.092,side*.016,.014,.788);
    }
    grill(base,-1.185,.394,0);
    socket=[-.81,.398,0];
  }
  function interceptor(){
    // RZ-1: an arrowhead with a split, blunt bow and vertical rudders.
    shell(base,stripe,[[-1.65,.17,-.24,.426],[-.97,.396,-.281,.616],[.13,.378,-.234,.468],[.83,.154,-.2,.369],[2.07,.008,-.122,.223]]);
    for(const s of pair){
      const half=mount(base,0,0,0);half.scale.z=s;
      const rows=[[-1.31,1.03,.226,-.253],[-.442,1.207,.214,-.29],[.403,.99,.143,-.232],[1.93,.528,.046,-.143],[2.15,.384,.033,-.112]];
      const ribs=rows.map(([x,z,t,b])=>[[x,t,.035],[x,t-.026,z*.76],[x,t-.105,z],[x,b+.031,z],[x,b,.035]]);
      for(let i=1;i<ribs.length;i++)for(let j=0;j<5;j++){
        const a=ribs[i-1],b=ribs[i],k=(j+1)%5;
        skin(half,j===2?nickel:coat,[a[j],a[k],b[k],b[j]]);
      }
      skin(half,steel,ribs[4].slice(0,4));skin(half,panel,[ribs[4][0],ribs[4][3],ribs[4][4]]);
      skin(half,stripe,[[.487,.166,.031],[.487,.158,.358],[2.145,.042,.172],[2.145,.044,.031]]);
      rail(half,alloy,rows.map(([x,z,t])=>[x,t-.099,z]),.021);
      for(let i=0;i<3;i++)beam(half,steel,[1.412+i*.1,.105-i*.01,.32],[1.412+i*.1,.079-i*.008,.52-i*.019],.013);
      grill(half,.27,.144,.659,4,.237);
      beam(half,nickel,[.208,.169,.451],[1.979,.039,.231],.015);
      beam(half,alloy,[.443,.088,.867],[1.865,.004,.449],.019);
      hatch(half,-1.392,-.015,.449,.366,.232,1);
      const p=pivot(s,-1.014,.049,.916,.02,1.016);
      const span=[.418,.836,.751,.514,.982,.843][style],tip=[.943,1.57,.594,.895,-.671,.979][style];
      plate(p.g,coat,[[-.477,0],[1.374,0],[tip+.436,s*span],[tip-.449,s*span]],0,.126);
      plate(p.g,stripe,[[.125,0],[.521,0],[tip+.101,s*span],[tip-.14,s*span]],0,.144);
      for(const k of pair){
        const fin=mount(p.g,0,0,0);fin.scale.y=k;
        const h=(k>0?1.015:.736)*[1,.82,1.03,1.31,.781,.927][style];
        const x=[-.731,-.15,-.91,-.82,-1.131,-.61][style];
        vertical(fin,coat,0,0,0,[[-.731,.132],[.388,.126],[x+.517,h],[x,h]],.082);
        vertical(fin,stripe,0,0,0,[[x+.01,h*.8],[x+.612,h*.8],[x+.539,h*.952],[x,h*.952]],.094);
        beam(fin,steel,[-.731,.132,0],[x,h,0],.021);
        if(style===2||style===5)vertical(fin,panel,0,0,s*span*.8,[[.063,0],[.604,0],[.13,h*.58],[-.157,h*.55]]);
      }
      const d=drive(-.936,.146,s*.914,.349,1.73);
      turbine(d,.86,.337,14,3);
      for(let j=0;j<4;j++)can(d,j===1?brass:nickel,-.702+j*.093,0,0,.359,.052);
      p.attach(weapon(-1.01+tip,.05,s*(span+.916),.872),span);
    }
    if(house)canopy(-.206,.35,0,1.283);
    else{
      seats.push([-.172,.58,0,1.16]);
      const dome=mount(cab,-.228,.305,0);
      orb(dome,glass,0,.04,0,.765,.435,.395);
      for(const x of [-.488,-.412,.426]){
        const ring=can(dome,alloy,x,.04,0,1,.033,1,'x',36);
        ring.scale.set(.45*Math.sqrt(1-(x/.765)**2),1,.408*Math.sqrt(1-(x/.765)**2));
      }
      for(const s of pair)beam(dome,alloy,[-.573,.032,s*.351],[.574,.032,s*.351],.033);
    }
    socket=[-1.241,.331,0];
  }
  function goldBomber(){
    // Open truss outriggers with actual slip rings around the aft nozzles.
    shell(base,steel,[[-1.35,.136,-.207,.26],[.73,.244,-.236,.296],[1.413,.173,-.16,.315]]);
    shell(base,coat,[[.746,.226,-.26,.267],[1.166,.343,-.327,.56],[2.214,.276,-.256,.51],[2.594,.054,-.146,.341]]);
    if(house)canopy(1.758,.282,0,1.08);
    else{
      seats.push([1.76,.41,0,1.06]);
      windshield(cab,[[1.126,.36,.266,.331],[1.432,.593,.277,.383],[1.901,.563,.25,.349],[2.37,.203,.148,.337]],[0,1,2,3],chalk,.032);
      box(cab,coat,1.65,.584,0,.474,.049,.398).rotation.z=-.064;
      for(const s of pair)beam(cab,alloy,[1.634,.629,s*.055],[2.273,.629,s*.055],.021);
      can(cab,steel,1.609,.621,0,.094,.074,.079,'y');
    }
    for(const s of pair){
      for(let j=0;j<3;j++){
        const z=s*(.064+.062*j);
        rail(base,j===1?brass:alloy,[[-1.317,.146,z],[-1.207,.263,z],[-.49,.278,z],[-.302,.274,z+s*.094],[.477,.29,z+s*.102],[.635,.239,z]],.019);
      }
      const p=pivot(s,-.24,0,.213,.011,.82);
      const span=[1.182,1.308,1.546,1.208,1.61,1.416][style],x=[-.095,.484,-.265,-.12,-.749,-.19][style];
      plate(p.g,steel,[[-1,0],[.67,0],[x+.49,s*span],[x-.57,s*span]],0,.168);
      for(const k of pair){
        beam(p.g,alloy,[k*.595,0,0],[x+k*.416,0,s*span],.103);
        for(let j=0;j<7;j++){
          const t=j*.121+.09;
          box(p.g,j===1||j===5?stripe:panel,k*.321+x*t,.092,s*span*t,.592,.045,.121);
        }
        beam(p.g,brass,[k*.206,.123,0],[x+k*.213,.123,s*span],.021);
      }
      if(style===3)vertical(p.g,coat,0,0,s*.52,[[-.69,0],[.381,0],[-.287,.543],[-.574,.54]]);
      const d=p.attach(drive(x,0,s*(span+.213),.344,1.622),span);
      orb(d,coat,.831,0,0,.327,.342,.342);
      can(d,stripe,.717,0,0,.348,.141);can(d,alloy,.821,0,0,.346,.027);
      const reach=[2.545,2.718,2.492,2.656,2.71,2.754][v];
      for(let j=0;j<4;j++){
        const cage=mount(d,0,0,0);cage.rotation.x=pi*.25+j*pi*.5;
        const radius=v===0?.321:.416;
        beam(cage,alloy,[-.672,radius,0],[-reach,radius,0],.032);
        box(cage,dark,-reach+.182,radius,0,.24,.063,.084);
        box(cage,panel,-.768,radius,0,.557,.087,.116);
        beam(cage,brass,[-.488,radius+.041,0],[-1.016,radius+.048,0],.013);
      }
      for(const [offset,m,r] of [[0,steel,.034],[.102,alloy,.023],[.211,nickel,.031]])rim(d,m,-reach+offset,0,0,v?.416:.321,r,false);
      for(let j=0;j<8;j++){
        const pipe=mount(base,-.163,.039,s*.238);pipe.rotation.x=j*pi/4;
        can(pipe,j%3?brass:alloy,-.139,.099,0,.021,2.04);
        can(pipe,dark,.674,.099,0,.035,.138);
      }
      for(let i=0;i<9;i++){
        const x=-1.201+i*.211;
        box(base,i%3?nickel:panel,x,.159,s*.112,.173,.128,.146);
        can(base,i%3?steel:brass,x,.213,s*.112,.057,.072,.05,'y',8);
      }
      beam(base,stripe,[1.234,.352,s*.392],[2.213,.261,s*.37],.069);
      beam(base,stripe,[2.213,.261,s*.37],[2.575,.032,s*.218],.068);
      weapon(2.217,-.179,s*.209,.59);
    }
    socket=[.729,.231,0];
  }
  function deltaSeven(){
    // The delta is formed by the two hinged armor shells right up to the tip.
    shell(base,coat,[[-1.734,.21,-.268,.442],[-.751,.381,-.294,.511],[.26,.264,-.204,.346],[2.62,.041,-.089,.044]]);
    for(const s of pair){
      const p=pivot(s,0,0,.024,.014,.672);
      const aft=[-1.896,-1.029,-2.041,-1.935,-2.264,-1.941][style];
      const r=[1.572,1.742,1.803,1.624,1.932,1.739][style];
      const at=(t,z)=>[2.58-(2.58-aft)*t,.065+.166*t-.116*z,s*r*z];
      const pts=[[0,0],[1,1],[.968,.671],[.907,0]];
      const top=pts.map(([t,z])=>at(t,z)),bottom=top.map(([x,y,z])=>[x,-.044-y*.67,z]);
      skin(p.g,coat,top);skin(p.g,panel,bottom);
      for(let j=0;j<4;j++)skin(p.g,steel,[top[j],top[(j+1)%4],bottom[(j+1)%4],bottom[j]]);
      function tile(m,a,b,u,v){
        skin(p.g,m,[[a,u],[a,v],[b,v],[b,u]].map(([t,q])=>{const [x,y,z]=at(t,t*q);return [x,y+.008,z]}));
      }
      tile(stripe,.078,.921,.024,.365);tile(stripe,.176,.995,.904,.996);
      tile(stripe,.654,.917,.432,.627);tile(trim,.423,.889,.82,.838);
      for(const j of [.348,.492,.642,.777,.904])tile(dark,j,j+.005,.375,.979);
      for(let j=0;j<7;j++)tile(j===0?trim:nickel,.74+j*.018,.748+j*.018,.662,.793);
      beam(p.g,alloy,top[0],top[1],.024);
      if(style===2||style===4)plate(p.g,stripe,[[aft+.21,s*(r-.12)],[aft+.74,s*(r-.33)],[aft-.449,s*(r+.083)]],.114,.072);
      if(style===3||style===5)vertical(p.g,stripe,aft,.09,s*(r-.131),[[0,0],[.63,0],[.17,.488],[-.081,.521]]);
      const d=drive(-1.403,-.135,s*.536,.213,.942);
      can(d,panel,.312,0,0,.238,.433,.087);
      p.attach(weapon(.381,.203,s*.653,.512),.539,.216);
      const vent=mount(p.g,-1.161,.156,s*.913);
      vent.rotation.z=-.043;
      grill(vent,0,0,0,6,.413);
      roundHatch(p.g,-1.141,.138,s*1.151,.102);
      for(let j=0;j<10;j++)box(p.g,j%5?steel:ice,-1.426+j*.164,-.023,s*(1.416-j*.057),.047,.064,.043).rotation.y=-s*.329;
      beam(base,stripe,[-.377,.351,s*.273],[2.519,.054,s*.028],.022);
    }
    if(house)canopy(-.663,.348,0,1.18);
    else{
      seats.push([-.647,.481,0,1.25]);
      windshield(cab,[[-1.349,.381,.188,.252],[-1.13,.589,.271,.307,.41],[-.89,.666,.279,.336,.39],[-.652,.664,.263,.34,.402],[-.417,.592,.253,.322,.376],[.21,.274,.197,.205,.481]],[0,2,5],stripe,.026);
    }
    vertical(base,stripe,-1.489,.165,0,[[-.23,0],[.531,0],[.045,.745],[-.328,.769]],.082);
    vertical(base,coat,-1.489,.165,0,[[-.318,.684],[.072,.668],[.036,.733],[-.325,.751]],.098);
    socket=[-.553,.154,-.701];
    can(base,stripe,...socket,.242,.083,.231,'y');
  }
  function naboo(){
    const chrome=material(0xc3d2e3,.159,.9);
    // Smooth spun shells meet a polished ventral keel and three needle tails.
    function spindle(g,m,x,y,z,points){
      const geo=new T.LatheGeometry(points.map(([x,r])=>new T.Vector2(r,x)),40);
      mesh(g,m,geo,x,y,z).rotation.z=-pi/2;
    }
    spindle(base,chrome,0,0,0,[[-3.054,.002],[-2.314,.046],[-1.15,.118],[-.518,.19],[.092,.32],[.49,.363],[1.143,.342],[1.646,.269],[2.17,.124],[2.401,.008]]);
    spindle(base,coat,0,.041,0,[[-.581,.117],[-.184,.254],[.391,.356],[.842,.374],[1.383,.328],[1.758,.247],[2.163,.106],[2.421,.001]]);
    if(house)canopy(.33,.325,0,.947);
    else{
      seats.push([.283,.389,0,1.04]);
      orb(cab,glass,.292,.314,0,.552,.285,.252);
      can(cab,chrome,.065,.315,0,.269,.036,.269).scale.z=.895;
      for(const s of pair)beam(cab,chrome,[-.176,.323,s*.178],[.762,.361,s*.16],.023);
    }
    for(const s of pair){
      const offset=[0,.678,.177,.294,-.674,-.199][style];
      const span=[1.719,1.922,2.076,1.786,2.067,1.803][style];
      const p=pivot(s,.831,.067,.19,.039,.881);
      const outline=[[-.872,0],[-.598,.193],[-.473,.465],[offset-.398,.823],[offset-.462,1],[offset+.394,1],[offset+.376,.739],[.466,.369],[.816,0]];
      plate(p.g,coat,outline.map(([x,t])=>[x,s*t*span]),0,.087);
      rail(p.g,chrome,outline.slice(4).map(([x,t])=>[x,0,s*t*span]),.049);
      for(const t of [.163,.541,.722])beam(p.g,brass,[-.39+t*offset,.047,s*t*span],[.317+t*offset,.047,s*t*span],.008);
      if(style===2||style===3)vertical(p.g,chrome,offset-.286,0,s*span*.712,[[-.343,0],[.286,0],[-.749,style===3?.633:.191]]);
      for(const x of [.806,1.57])beam(base,chrome,[x,.308,s*.171],[x+.11,.264,s*.197],.011);
      const d=p.attach(drive(.861+offset,.132,s*(span+.19),.26,1.037),span);
      spindle(d,chrome,0,0,0,[[.392,.251],[.511,.262],[.717,.231],[.876,.14],[.922,.038],[1.423,.002]]);
      for(let j=0;j<8;j++){
        const trim=mount(d,0,0,0);trim.rotation.x=j*pi/4;
        box(trim,nickel,.376,.268,0,.154,.012,.018);
      }
      can(d,coat,.32,0,0,.27,.409,.263);
      rim(d,chrome,.521,0,0,.259,.019,false);
      spindle(d,chrome,0,0,0,[[-3.09,.003],[-1.594,.073],[-.924,.171],[-.653,.195]]);
      for(let j=0;j<5;j++)can(d,j%2?hot:alloy,-.919-j*.073,0,0,.181-j*.014,.043);
      weapon(1.561,-.121,s*.206,.426);
      beam(base,chrome,[1.183,.083,s*.345],[2.397,.046,s*.013],.021);
    }
    socket=[-.4,.231,0];
    can(base,chrome,...socket,.199,.081,.185,'y');
  }
  function recon(){
    shell(base,coat,[[-2.03,.246,-.237,.243],[-.121,.423,-.411,.493],[1.367,.319,-.354,.381],[2.255,.048,-.134,.223]]);
    for(const s of pair){
      wing(s,0,-.173,0,.39,3.85,-.424,.783,1.446);
      for(const k of pair)wing(s,k*.543,-.532,k*.118,.807,2.861,-.425,.451,1.203,false,false);
      const d=drive(-.409,0,s*1.012,.511,1.794);
      turbine(d,.902,.516,19,3);
      for(let j=0;j<3;j++)can(d,j===1?stripe:chalk,.554+j*.103,0,0,.524,.092);
      for(let j=0;j<7;j++)box(d,j===3?stripe:nickel,-.439+j*.128,.503,0,.105,.038,.203);
      beam(base,stripe,[.427,.058,s*.449],[2.199,-.017,s*.223],.071);
      beam(base,stripe,[1.273,.34,s*.113],[2.191,.064,s*.079],.079);
      hatch(base,.892,-.108,s*.42,.491,.169,s);
      can(base,dark,-2.054,.118,s*.111,.043,.706);
      can(base,alloy,-2.379,.118,s*.111,.033,.164);
    }
    canopy(.913,.342,0,1.022);
    canopy(-.147,.395,0,.894);
    shell(base,stripe,[[-1.66,.485,.199,.211],[-1.167,.621,.222,.319],[-.523,.437,.218,.328]]);
    seats.push([-1.746,.397,0,.68]);
    windshield(cab,[[-2.04,.311,.152,.202],[-1.748,.535,.217,.276],[-1.446,.529,.276,.239]],[0,1,2],nickel);
    socket=[-.93,.556,0];
  }
  function crest(){
    // ST-70 cargo hold. The cockpit is built into the upper forward hull.
    shell(base,coat,[[-2.166,.213,-.136,.326],[-1.648,.536,-.518,.651],[-.958,.653,-.839,.78],
      [.784,.614,-.865,.806],[1.513,.543,-.871,.706],[2.169,.172,-.777,.488],[2.233,.062,-.672,.377]]);
    shell(base,nickel,[[-1.465,-.508,-.62,.547],[-.941,-.631,-.905,.642],[1.661,-.651,-.921,.565],[2.089,-.612,-.819,.439]]);
    shell(base,panel,[[-1.709,.567,.375,.399],[-.265,.727,.509,.525],[1.015,.687,.411,.579],[1.328,.558,.269,.581]]);
    seats.push([1.544,.576,0,1.368]);
    const height=[.694,.842,.623,.701,.533,.792][house];
    const l=[1.154,1.07,.922,.587,1.042,.937][house];
    const nose=[2.194,2.257,2.172,2.153,2.231,2.19][house];
    const rows=[[l-.261,height-.033,.247,.513],[l,height,.226,.557],
      [1.617,height-.01,.221,.544],[nose,.234,.113,.469]];
    if(house===1||house===5)rows.splice(3,0,[1.976,height*.788,.154,.529,.514]);
    if(house===3)rows.splice(1,0,[.967,height+.067,.244,.55]);
    windshield(cab,rows,rows.map((_,i)=>i),house===2?coat:alloy,house===2?.053:.028);
    shell(cab,coat,[[l-.271,height-.03,height-.116,.395],[1.633,height+.019,height-.051,.385],[1.753,height-.068,height-.108,.378]]);
    if(house===5)sensor(cab,1.277,height,0,.617,0);
    if(house!==1)beam(cab,nickel,[1.629,height,0],[nose,.235,0],.022);
    for(const s of pair){
      // Nested armor around the ramp and recessed civilian side door.
      const flank=mount(base,0,0,s*.796);flank.rotation.y=-s*.012;
      hatch(flank,.008,-.169,0,.792,.977,s);
      hatch(flank,.626,-.136,0,.35,.88,s,chalk);
      hatch(flank,-.631,-.148,0,.369,.922,s,nickel);
      for(const k of pair)box(flank,alloy,k*.354,-.144,s*.029,.035,.891,.03);
      for(let i=0;i<8;i++){
        box(flank,i%3?panel:steel,-.636+i*.18,.367,s*.001,.143,.123,.032);
        box(flank,brass,-.686+i*.18,.232,s*.029,.176,.075,.017);
        box(flank,dark,-.683+i*.18,-.559,s*.031,.132,.043,.033);
      }
      const cheek=mount(base,1.796,-.297,s*.617);cheek.rotation.y=s*.289;
      hatch(cheek,.036,-.021,0,.49,.537,s);
      box(cheek,brass,.169,.022,s*.029,.056,.461,.034);
      for(let j=0;j<4;j++)box(cheek,alloy,-.182+j*.068,.047,s*.031,.029,.288,.024);
      box(base,steel,2.181,-.322,s*.357,.091,.706,.063);
      box(base,white,2.227,-.052,s*.334,.024,.071,.104);
      box(base,brass,2.214,-.433,s*.201,.041,.309,.066);
      const p=pivot(s,-.79,.361,.462,.375,.93);
      const span=[1.216,1.437,1.583,1.396,1.647,1.315][style];
      const dx=[0,.592,.155,-.221,-.759,0][style];
      plate(p.g,panel,[[-1.093,0],[1.384,0],[.713+dx,s*span],[-.899+dx,s*span]],0,.246);
      plate(p.g,coat,[[-1.038,0],[1.344,0],[.693+dx,s*span],[-.872+dx,s*span]],.136,.066);
      for(const x of [-.761,-.261,.057,.611])beam(p.g,nickel,[x,.17,0],[x+dx,.17,s*span],.027);
      if(style===3||style===5)vertical(p.g,coat,dx-.657,0,s*.53,[[-.461,0],[.56,0],[-.25,.716],[-.669,.723]]);
      const d=p.attach(drive(-.731+dx,.671,s*(span+.462),.582,2.416),span);
      for(const [x,m,r,w] of [[1.13,nickel,.612,.266],[.958,dark,.586,.049],[.848,alloy,.595,.119],[.568,brass,.579,.104],[-.479,brass,.597,.117],[-.623,steel,.601,.077]]){
        can(d,m,x,0,0,r,w,r,'x',32);
      }
      for(let i=0;i<12;i++){
        const cover=mount(d,.192,0,0);cover.rotation.x=i*pi/6;
        box(cover,i%3?panel:steel,0,.567,0,.61,.038,.136);
        for(let j=0;j<4;j++)box(cover,dark,-.134+.078*j,.592,0,.034,.019,.116);
      }
      turbine(d,1.225,.579,26,0);
      rim(d,steel,1.366,0,0,.222,.041,false);
      orb(d,dark,1.326,0,0,.153,.194,.194);
      can(base,steel,1.556,-.077,s*.686,.148,.796);
      can(base,brass,1.793,-.077,s*.686,.155,.129);
      weapon(1.97,-.079,s*.684,.711);
    }
    for(let j=0;j<3;j++)grill(base,-.568+j*.409,.712,0,7,.332);
    socket=[-.394,.728,0];
  }
  function shuttle(){
    // The Lambda fuselage is a short cargo box under one towering dorsal fin.
    shell(base,coat,[[-1.393,.416,-.427,.937],[-.499,.496,-.452,.944],[.509,.481,-.426,.931],[.831,.27,-.339,.721],[1.134,.088,-.364,.431]]);
    shell(base,panel,[[.693,.201,-.216,.42],[1.398,.016,-.539,.392]]);
    shell(base,coat,[[1.027,.153,-.351,.46],[1.329,.118,-.663,.61],[2.114,-.172,-.688,.62],[2.499,-.353,-.591,.442]]);
    seats.push([1.789,.017,0,1.03]);
    const h=[.1,.287,.162,.204,.04,.169][house];
    const w=[.576,.526,.638,.562,.623,.579][house];
    shell(cab,glass,[[1.187,h+.063,-.133,w*.811],[1.546,h,-.178,w],[2.232,-.206,-.386,w],[2.443,-.326,-.427,w*.813]]);
    shell(cab,coat,[[1.142,h+.107,h-.026,w*.733],[1.559,h+.05,h-.053,w*.868],[2.042,-.117,-.198,w*.864]]);
    for(let j=-house;j<=house;j++)beam(cab,steel,[2.036,-.137,j*.091],[2.43,-.34,j*.087],.013);
    if(house===5)sensor(cab,1.48,h,0,.681,1);
    const spine=part('wings');
    const height=[2.843,2.353,2.652,2.978,2.442,2.556][style];
    const tip=[-1.728,-.628,-1.909,-1.348,-2.148,-1.519][style];
    const f=mount(spine,0,.441,0);
    vertical(f,coat,0,0,0,[[-1.394,0],[.621,0],[tip+.691,height],[tip,height]],.194);
    for(const s of pair){
      const a=(t,q)=>[-1.394+(tip+1.394)*t+q*(2.015-1.324*t),t*height,s*.103];
      for(let j=0;j<6;j++){
        const t=j*.148+.034;
        skin(f,j===4?panel:chalk,[a(t,.051),a(t+.135,.051),a(t+.135,.306),a(t,.306)]);
        beam(f,nickel,a(t,.009),a(t,.98),.009);
        for(let k=0;k<5;k++)beam(f,steel,a(t+.014*k,.099),a(t+.014*k,.208),.007);
      }
      skin(f,panel,[a(.893,0),a(.941,0),a(.941,.99),a(.893,.99)]);
      beam(f,alloy,a(.023,.962),a(.971,.962),.023);
      const p=pivot(s,-.429,.057,.897,[-.951,-.68,-.81,-1.18,-.629,-.88][style],1.369);
      const length=[3.426,3.011,3.744,3.206,3.186,3.572][style];
      const sweep=[-.846,.403,-.763,-.582,-1.67,-.736][style];
      const pt=(t,q)=>[-.876+sweep*t+q*(1.817-t*1.102),s*length*t];
      plate(p.g,coat,[pt(0,0),pt(1,0),pt(1,1),pt(0,1)],0,.148);
      for(let j=0;j<7;j++){
        const t=.028+j*.135;
        plate(p.g,j%4===0?panel:highlight,[pt(t,.057),pt(t,.324),pt(t+.125,.324),pt(t+.125,.057)],0,.163);
        const [x,z]=pt(t,.056),[u,v]=pt(t,.973);
        for(const k of pair)beam(p.g,nickel,[x,k*.079,z],[u,k*.079,v],.012);
      }
      const [front,z]=pt(1,.938);
      for(const k of pair)beam(p.g,alloy,[.849,k*.026,0],[front,k*.026,z],.061);
      can(p.g,steel,0,0,0,.228,1.841);
      for(let j=0;j<6;j++)can(p.g,j%2?panel:coat,-.773+j*.297,0,0,.248,.218);
      if(style===2||style===3)plate(p.g,panel,[pt(.816,.066),pt(.94,.934),[front+.184,s*(length+.487)],[front-.29,s*(length+.476)]],0,.173);
      if(style===5)box(p.g,steel,-.083,.081,s*.872,.646,.122,1.339);
      hatch(base,-.377,-.092,s*.947,1.518,.423,s,chalk);
      for(let j=0;j<5;j++)box(base,nickel,-1.153+j*.255,.458,s*.477,.219,.066,.201);
      beam(cab,alloy,[1.514,h,s*w],[2.431,-.328,s*w*.829],.03);
      box(base,gap,2.478,-.489,s*.157,.056,.064,.197);
      weapon(.861,.045,s*.866,.592);
      // Wide paired rectangular banks, tucked into the back wall.
      for(let i=0;i<4;i++)box(base,steel,-1.184+i*.317,.511,s*.513,.175,.066,.162);
      box(base,steel,-.232,-.147,s*.966,1.937,.139,.129);
      can(base,nickel,.873,-.144,s*.964,.102,.374);
      can(base,alloy,1.439,-.144,s*.964,.027,.877);
      const d=drive(-1.265,-.039,s*.411,.228,.429);
      if(v===0){
        box(d,dark,-.421,0,0,.421,.44,.73);
        for(let j=-2;j<=2;j++)box(d,j%2?hot:ice,-.637,.069*j,0,.022,.043,.661);
      }
    }
    socket=[.694,.401,0];
  }
  function gunship(){
    // LAAT/i troop bay is open between the aft bulkhead and sloping chin.
    shell(base,coat,[[-2.285,.146,-.093,.391],[-1.473,.37,-.153,.77],[.697,.447,-.086,.734],[1.591,.131,-.328,.622],[2.124,-.152,-.433,.396]]);
    shell(base,coat,[[-2.212,.101,-.127,.423],[-1.596,.246,-.693,.617],[-1.011,.137,-.824,.769],[-.834,.128,-.814,.726]]);
    shell(base,coat,[[.509,.218,-.842,.787],[1.173,.367,-.814,.746],[2.04,-.023,-.821,.497],[2.346,-.298,-.669,.366]]);
    shell(base,panel,[[-1.201,-.737,-.88,.739],[.509,-.731,-.903,.773],[1.644,-.712,-.861,.562]]);
    box(base,recess,-.119,-.411,0,1.581,.746,.211);
    for(const s of pair){
      box(base,steel,-.167,-.642,s*.286,1.36,.196,.308);
      box(base,redOxide,-.162,-.761,s*.759,1.589,.113,.039);
      for(let j=0;j<6;j++){
        box(base,dark,-.796+j*.246,-.42,s*.149,.161,.283,.111);
        box(base,windowsLit,-.792+j*.246,-.157,s*.379,.154,.022,.044);
      }
      hatch(base,-1.257,-.239,s*.722,.676,.766,s);
      box(base,stripe,-.951,-.303,s*.751,.21,.976,.048);
      box(base,stripe,.604,-.311,s*.765,.16,.951,.081);
      const side=mount(base,1.451,-.356,s*.641);side.rotation.y=s*.26;
      box(side,stripe,.043,0,0,1.183,.142,.066).rotation.z=-.246;
      can(side,redOxide,-.329,.053,s*.047,.161,.046,.161,'z');
      can(side,coat,-.329,.053,s*.078,.11,.026,.11,'z');
      for(let k=0;k<5;k++)box(side,steel,-.197+k*.117,-.287,s*.034,.059,.124,.034).rotation.z=.24;
      const p=pivot(s,-.531,.359,.528,-.271,.927);
      const span=[2.267,2.418,2.496,2.261,2.533,2.341][style];
      const dx=[-.612,.576,-.459,-.519,-1.126,-.746][style];
      const pos=(t,f)=>[dx*t+f*(1.928-.961*t),s*t*span];
      function band(m,t,b,a,q,h){plate(p.g,m,[pos(t,a),pos(t,q),pos(b,q),pos(b,a)],0,h)}
      band(coat,0,1,-.5,.5,.153);band(stripe,.061,.214,-.496,.494,.168);
      band(stripe,.84,.95,-.493,.493,.168);band(panel,.31,.809,-.49,-.363,.164);
      for(let j=0;j<8;j++)band(j===7?trim:nickel,.244+j*.075,.253+j*.075,-.466,.451,.176);
      if(style===3||style===5)vertical(p.g,stripe,dx,0,s*span,[[-.461,0],[.441,0],[-.146,.617],[-.471,.597]]);
      const turret=mount(p.g,dx*.65,0,s*span*.671);
      orb(turret,glass,0,0,0,.337,.34,.335);
      for(const k of pair)rim(turret,chalk,0,k*.102,0,.313,.022);
      rim(turret,alloy,.032,0,0,.337,.017,false);
      can(turret,nickel,.387,0,0,.069,.19);
      can(turret,alloy,.664,0,0,.031,.488);
      const d=drive(-.56,.781,s*.465,.281,2.724);
      can(d,coat,1.292,0,0,.301,.424,.33);
      can(d,redOxide,1.469,0,0,.342,.103);
      can(d,gap,1.532,0,0,.265,.029);
      for(let j=0;j<6;j++){
        const y=.164*Math.cos(j*pi/3),z=.164*Math.sin(j*pi/3);
        can(d,steel,1.561,y,z,.076,.043);
        can(d,gap,1.586,y,z,.056,.017);
      }
      for(let j=0;j<4;j++)can(d,j===3?stripe:panel,-.914+j*.428,0,0,.295,.076);
      orb(base,nickel,2.033,-.584,s*.458,.211,.204,.204);
      weapon(2.167,-.601,s*.479,.519);
    }
    shell(base,panel,[[.249,.713,.163,.249],[.796,.814,.176,.352],[1.427,.421,.06,.406],[2.168,-.05,-.349,.303]]);
    for(const [x,y,r] of [[1.661,.253,.973],[.946,.671,.886]]){
      if(house)canopy(x,y,0,r);
      else{
        seats.push([x,y+.129,0,r]);
        const p=mount(cab,x,y,0);p.rotation.z=-.433;
        orb(p,glass,0,0,0,.549,.333,.332);
        for(const k of pair)rim(p,coat,k*.219,0,0,.313,.03,false);
        beam(p,nickel,[-.433,.213,0],[.433,.213,0],.018);
      }
    }
    orb(base,steel,-2.253,.038,0,.159,.158,.159);
    can(base,alloy,-2.52,.038,0,.033,.411);
    socket=[-.641,.461,0];
  }
  function firespray(){
    // The Firespray flies with the long axis vertical. The armored skirt,
    // canopy, stabilizer pivots and chin guns all face forward along +X.
    const skirt=mount(base,-.351,.813,0);
    const rust=c.colors||c.paint!==8?stripe:material(0x973a2d,.48,.35);
    const ochre=c.colors||c.paint!==8?trim:material(0xda9d43,.43,.46);
    const hull=mount(base,0,0,0);hull.rotation.z=-pi/2;
    for(const [x,r,len,r2,m] of [[-.355,1.314,.275,1.411,dark],[-.24,1.436,.176,1.49,nickel],[-.011,1.553,.346,1.417,rust],[.179,1.441,.185,1.27,rust],[.298,1.253,.174,1.047,dark]]){
      can(skirt,m,x,0,0,r,len,r2,'x',48).scale.x=1.071;
    }
    for(let j=0;j<38;j++){
      const p=mount(skirt,0,0,0);p.rotation.x=j*2*pi/38;
      const edge=1.522+.102*Math.cos(p.rotation.x)**2;
      beam(p,j%3?recess:nickel,[-.178,edge,0],[.211,edge-.171,0],.015);
      box(p,j%5?panel:steel,-.313,edge-.119,0,.062,.066,.173);
      if(j%4===0)box(p,amber,-.326,edge-.099,0,.037,.041,.078);
    }
    shell(hull,coat,[[-2.158,.158,-.364,.261,.41],[-2.028,.407,-.398,.563,.41],[-1.74,.681,-.458,.779,.427],[-1.39,.86,-.437,.902,.54],[-1.04,.936,-.431,.875,.57],
      [-.317,.961,-.416,.676],[.351,.716,-.37,.566],[1.966,.363,-.281,.342],[2.286,.217,-.211,.261]]);
    shell(hull,panel,[[.181,.076,-.674,.512],[1.841,.003,-.496,.368],[2.297,-.059,-.289,.221]]);
    for(const s of pair){
      const brow=mount(hull,-1.162,.664,s*.599);
      brow.rotation.x=-s*.791;
      box(brow,steel,0,0,0,.891,.072,.312);
      for(let k=0;k<8;k++)box(brow,k===0?ochre:coat,-.368+k*.106,.042,0,.086,.04,.273);
      rail(hull,alloy,[[-1.771,.524,s*.561],[-1.36,.771,s*.542],[-.601,.851,s*.53],[.012,.747,s*.436]],.024);
      rail(hull,ochre,[[-1.803,.459,s*.617],[-1.329,.609,s*.724],[-1.021,.71,s*.692]],.036);
      for(let i=0;i<4;i++)box(hull,steel,-.297+i*.141,.621-i*.054,s*.583,.063,.101,.048);
      for(let j=0;j<6;j++)box(hull,j%2?rust:panel,.711+j*.169,.592-.043*j,s*.156,.127,.031,.171).rotation.z=-.215;
    }
    rim(skirt,nickel,-.49,0,0,1.228,.052,false);
    rim(skirt,steel,-.517,0,0,1.074,.042,false);
    for(let j=0;j<21;j++){
      const node=mount(skirt,-.507,0,0);node.rotation.x=j*2*pi/21;
      box(node,steel,0,1.149,0,.048,.138,.184);
      box(node,j%4?nickel:brass,-.032,1.156,0,.049,.073,.078);
    }
    const cap=mount(cab,0,0,0);cap.rotation.z=-pi/2;
    seats.push([.926,.723,0,1.442]);
    const length=[1.151,1.134,.996,1.279,.968,1.07][house];
    const radius=[.496,.631,.569,.532,.436,.574][house];
    const glassMount=mount(cap,-.746,.719,0);
    glassMount.rotation.z=.056;
    orb(glassMount,glass,0,0,0,length,.588,radius);
    for(const t of (house===3?[-.73,-.13,0,.629]:house===1?[-.769,.677]:[-.742,.471,.647])){
      const q=Math.sqrt(1-t*t);
      can(glassMount,house===2?coat:nickel,t*length,0,0,1,house===2?.128:.033).scale.set(.599*q,1,(radius+.018)*q);
    }
    if(house===5)sensor(cap,-1.724,.844,0,.517,1);
    const d=drive(-.75,.863,0,.269,.477);
    for(const s of pair){
      const side=mount(hull,0,0,0);side.scale.z=s;
      rail(side,ochre,[[.237,.431,.551],[1.519,.321,.415],[2.135,.174,.302]],.046);
      vertical(side,coat,0,0,.471,[[-.62,.534],[.13,.649],[1.426,.11],[1.434,-.153],[.22,-.213]],.092);
      hatch(side,.551,.144,.521,.607,.313,1,chalk);
      box(side,rust,1.394,.012,.398,.149,.449,.081);
      for(let j=0;j<6;j++)box(side,steel,1.51+j*.081,.078,.36,.038,.261,.021);
      can(base,steel,.115,.038,s*.851,.417,.696,.413,'z',24);
      can(base,ochre,.115,.038,s*1.143,.37,.172,.348,'z');
      for(let j=0;j<4;j++)can(base,j%2?dark:nickel,.115,.038,s*(.754+j*.103),.424,.048,.422,'z');
      for(let j=0;j<5;j++)box(base,steel,.53,-.11+j*.076,s*.907,.079,.042,.26);
      const p=pivot(s,.121,.043,1.088,.02,.952);
      const span=[1.117,1.217,1.426,1.168,1.497,1.248][style];
      const dx=[-.164,.591,-.049,-.226,-.891,-.14][style];
      plate(p.g,ochre,[[-.441,0],[.481,0],[dx+.523,s*span],[dx-.411,s*span]],0,.178);
      plate(p.g,chalk,[[-.414,s*.376],[.421,s*.376],[dx+.441,s*span],[dx-.384,s*span]],0,.204);
      for(let j=0;j<5;j++)box(p.g,nickel,dx*.698-.185+j*.103,.108,s*.719,.032,.023,.438);
      for(const k of pair)beam(p.g,dark,[k*.409,.028,0],[dx+k*.404,.028,s*span],.043);
      vertical(p.g,ochre,dx,0,s*span,[[-.437,-.247],[.524,-.122],[.568,.186],[-.369,style===3?.637:.21]],.103);
      if(style===2||style===5)can(p.g,dark,dx,0,s*span*.689,.151,1.383);
      const w=weapon(.133,-2.13,s*.294,.831);
      can(w,dark,-.038,0,0,.149,.263,.15,'z');
      beam(base,alloy,[.069,-1.694,s*.332],[.769,-2.029,s*.303],.032);
      can(d,nickel,-.179,.403,s*.67,.318,.178);
      can(d,gap,-.28,.403,s*.67,.243,.048);
      can(d,hot,-.309,.403,s*.67,.189,.043);
      rim(d,alloy,-.34,.403,s*.67,.249,.024,false);
      motors.push([d,-.353,.403,s*.67,.158]);
    }
    box(d,dark,-.29,-.563,0,.171,.249,1.547);
    for(let j=-5;j<=5;j++)box(d,hot,-.384,-.56,j*.131,.046,.139,.108);
    grill(hull,1.79,.419,0,6,.299);
    socket=[.334,1.954,0];
  }
  let socket=[-.72,.356,0];
  const hullBuilders=[xWing,freighter,twinIon,destroyer,interceptor,goldBomber,deltaSeven,naboo,recon,crest,shuttle,gunship,firespray];
  hullBuilders[id]();
  // A separate assembly lets the owner inspect the upgrade as a unit.
  if(compatiblePart(c.special,id)){
    const addon=part('special');
    const aureate=material(0xe6a13d,.233,.71),ruby=material(0xbe241e);
    const cyan=lamp(0x59efff);
    if(c.special===3)sensor(addon,-1.448,.389,0,1.32,1);
    if(c.special===4){
      const pod=mount(addon,2.154,0,0);
      can(pod,panel,.12,0,0,.23,1.116,.212,'x',8);
      for(let j=0;j<4;j++)can(pod,j===1?brass:steel,j*.184-.068,0,0,.254,.061,.249,'x',8);
      can(pod,ice,.679,0,0,.16,.041);
      can(pod,steel,.717,0,0,.111,.056);
    }
    if(c.special===12)for(const z of [-.71,0,.71]){
      const p=mount(addon,-1.974,.748-.199*Math.abs(z),z);
      can(p,steel,0,0,0,.176,.762);
      for(let j=0;j<5;j++)can(p,j%2?hot:aureate,-.31+j*.139,0,0,.199,.074);
      can(p,cyan,-.394,0,0,.133,.034);
    }
    for(const s of pair){
      if(c.special===1){
        const aux=mount(addon,-1.486,-.116,s*.961);
        beam(aux,steel,[0,0,0],[.35,.141,-s*.51],.075);
        can(aux,panel,0,0,0,.226,1.307,.141);
        for(let j=0;j<4;j++)can(aux,j%2?cyan:steel,-.564+j*.122,0,0,.236,.079);
        can(aux,ice,-.696,0,0,.19,.081);
      }
      if(c.special===2)for(const k of pair){
        const g=sections.find(e=>e.type==='engine'&&Math.sign(e.z)===s&&Math.sign(e.y)===k).g;
        can(g,aureate,.051,0,0,.289,.541);
        for(let j=0;j<4;j++)can(g,j===1?amber:dark,-.116+j*.092,0,0,.296,.036);
        const vane=mount(g,-.139,k*.221,0);vane.rotation.x=-k*s*1.19;
        plate(vane,aureate,[[-.46,0],[.263,0],[-.211,s*.413],[-.635,s*.437]],0,.053);
      }
      if(c.special===5)sensor(addon,-.846,.314,s*1.022,1.43,1);
      if(c.special===6)for(const d of [-1,1]){
        const p=mount(addon,-.672,.312,s*(1.624+.162*d));
        can(p,aureate,0,0,0,.148,.779);
        for(let j=0;j<4;j++)can(p,dark,-.316+j*.21,0,0,.164,.042);
      }
      if(c.special===7)for(const k of pair){
        const fin=mount(addon,0,k*.754,s*1.605);fin.rotation.x=-k*s*.69;
        plate(fin,steel,[[-.414,0],[.279,0],[1.909,s*1.39],[.889,s*1.244]],0,.14);
        beam(fin,ruby,[.283,0,0],[1.911,0,s*1.389],.093);
      }
      if(c.special===8){
        if(s===1)rim(addon,ruby,.573,0,0,.561,.073,false);
        can(addon,ruby,0,0,s*.884,.266,.34,.293,'z');
      }
      if(c.special===9){
        const p=mount(addon,0,0,s*1.809);p.rotation.x=pi/2;
        can(p,steel,0,0,0,.722,.187,.722,'y',8);
        for(let j=0;j<3;j++)rim(p,j%2?brass:hot,0,s*.104,0,.584-j*.152,.044);
      }
      if(c.special===10){
        const p=mount(addon,.432,.203,s*1.476);
        orb(p,steel,0,0,0,.103,.103,.103);
        can(p,steel,0,0,0,.039,.438,.039,'z');
        can(p,recess,.082,0,0,.067,.025,.064,'x',8);
        rim(p,alloy,.097,0,0,.058,.009,false);
        can(p,ice,.098,0,0,.026,.007,.026,'x',8);
        for(const k of pair)orb(p,ruby,.08,-.052,k*.042,.012,.012,.012);
        for(const k of pair){
          can(p,recess,0,0,k*.217,.298,.047,.293,'z',6);
          can(p,panel,0,0,k*.241,.084,.021,.084,'z',6);
          for(let j=0;j<6;j++){
            const edge=a=>[.288*Math.sin(a*pi/3),.288*Math.cos(a*pi/3),k*.241];
            beam(p,alloy,edge(j),edge(j+1),.011);
            beam(p,steel,[0,0,k*.241],edge(j),.008);
          }
        }
      }
      if(c.special===11){
        const p=mount(addon,-1.658,.673,s*.759);
        can(p,steel,0,.131,0,.141,.577,.067,'y',8);
        can(p,brass,0,.521,0,.054,.416,.023,'y');
        orb(p,amber,0,.756,0,.044,.044,.044);
        for(let j=0;j<4;j++)box(p,j===1?cyan:panel,0,.231+j*.093,0,.356,.043,.124);
      }
      if(c.special===13||c.special===14&&s>0){
        const p=mount(addon,1.29,.963,s*1.846);
        orb(p,steel,0,0,0,.189,.199,.189);
        rim(p,cyan,0,0,0,.214,.028);
        can(p,gap,.167,0,0,.103,.074);can(p,ice,.206,0,0,.058,.021);
        if(c.special===14)orb(p,new T.MeshBasicMaterial({color:0x42d4ff,transparent:true,opacity:.22}),0,0,0,.397,.397,.397);
        else for(const k of pair)box(p,aureate,0,0,k*.278,.263,.043,.25);
      }
    }
  }
  // Cowl fasteners, recessed access hatches, conduits and paired locator lamps.
  for(const {g,type} of sections)if(type==='engine'&&g.userData.driveLength){
    const body=g.children[0].geometry.parameters;
    const x=body.height*.221,r=body.radiusTop;
    for(let j=0;j<4;j++){
      const plate=mount(g,0,0,0);plate.rotation.x=pi*j/2+.47;
      box(plate,dark,x*.274,r*.995,0,x*1.148,.027,r*.5);
      for(let i=0;i<6;i++)box(plate,steel,x*(-.173+i*.168),r*.995+.014,0,x*.086,.02,r*.403);
      can(plate,alloy,-x*.96,r,0,.021,x*.907);
      can(plate,trim,-x*.96,r,.069,.014,x*.914);
    }
  }
  if(!internalCrew)for(const s of pair){
    const hinge=mount(base,socket[0],socket[1]-.014,socket[2]+s*.191);
    can(hinge,steel,0,0,0,.044,.312);
    for(let i=0;i<5;i++)can(hinge,i===2?trim:dark,i*.054-.108,0,0,.049,.026);
    box(hinge,amber,.139,.041,0,.037,.023,.036);
  }
  // Batch in local coordinates before moving the assembly onto its hardpoint.
  for(const {g,x,y,z} of sections){
    if(g.children.length)batchStatic(T,g);
    g.position.set(x,y,z);
  }
  // Panel seams in local space stay fixed to each moving assembly.
  if(!mini){
    for(const m of [coat,panel,highlight,stripe,steel,chalk,nickel]){
      m.onBeforeCompile=program=>{
        program.vertexShader='varying vec3 localHull;\n'+program.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalHull=position;');
        program.fragmentShader='varying vec3 localHull;\n'+program.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          vec3 plane=abs(cross(dFdx(localHull),dFdy(localHull)));
          vec2 uv=(plane.y>max(plane.x,plane.z)?localHull.xz:(plane.x>plane.z?localHull.zy:localHull.xy))*vec2(1.94,3.85);
          uv.x+=floor(uv.y)*.38;
          vec2 tile=fract(uv);
          float seam=min(min(tile.x,1.-tile.x),min(tile.y,1.-tile.y)*.547);
          float aa=clamp(length(fwidth(uv))*.36,.002,.07);
          float edge=1.-smoothstep(0.,.009+aa,seam);
          float panelVariation=fract(sin(dot(floor(uv),vec2(41.13,17.47)))*3177.71);
          float rivet=1.-smoothstep(.006,.014+aa,length(min(tile,1.-tile)*vec2(1.,.55)-.038));
          diffuseColor.rgb*=.907+.119*panelVariation-(.468*edge+.43*rivet)/(1.+aa*32.);
          diffuseColor.rgb+=vec3(.058)*(1.-smoothstep(.002,.008+aa,abs(seam-.014)))/(1.+aa*32.);
          if(${id!==7?'true':'false'}){
            vec2 plates=uv*vec2(4.2,2.6);
            vec2 lc=fract(plates);
            float edgeDist=min(min(lc.x,1.-lc.x),min(lc.y,1.-lc.y));
            float level=fract(sin(dot(floor(plates),vec2(47.87,53.687)))*4196.71);
            float gapLine=(1.-smoothstep(0.,.034+aa,edgeDist))/(1.+aa*7.);
            diffuseColor.rgb*=.732+.376*level-.427*gapLine;
          }
          vec3 cell=floor(localHull*vec3(89.,240.,192.));
          float grit=fract(sin(dot(cell,vec3(12.993,6.125,37.829)))*4237.53);
          diffuseColor.rgb*=1.-${['0.0','0.17','0.51'][c.wear]}*(.35*grit+step(.976,grit));`);
      };
      m.customProgramCacheKey=()=>c.wear+'-'+(id===7);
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
    if(internalCrew&&c.crew<=2)zone.visible=false;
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
    if(!zone.visible)zone.scale.setScalar(.01);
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
      plume.userData.exhaust=true;lights.push([torch,plume,x,r]);
    }
  }
  function animate(t,key='',gap=0,burn=.04,fold=0){
    for(const {g,x,y,z,type,side} of sections){
      const move=key===type?gap:0;
      g.position.set(x-(type==='engine'?move*1.45:0),y+(['cockpit','special'].includes(type)?move*.91:0),z+(type==='guns'?move*.6*side:type==='wings'&&id>0&&id<4?move*.47*side:0));
    }
    for(const {set,angle,sign,y,inner,stowed:hinge} of joints){
      const stowed=hinge??(id===0||id===8?angle*.07:id===10?1.39:id===5||id===7||id===9?.82:1.08);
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
  return {ship,animate,bounds,motors,passenger,sections,muzzles,seats};
}
