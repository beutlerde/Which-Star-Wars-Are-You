// The skyline is built from batched city blocks. Windows are shaded in world
// space so the lights stay fixed to each facade when the pilot banks.
function cityScene(T,scene,parts){
  const {group,mesh,box,lit,black,ice,orange,shine,gleam,disc}=parts;
  const root=group(0,0,0),blocks=[];
  const steel=new T.MeshStandardMaterial({color:0x475775,metalness:.4}),pearl=new T.MeshLambertMaterial({color:0xc1aa93});
  const pink=lit(0xff467f),aqua=lit(0x34edff),gold=lit(0xffbf5e);
  const sky=mesh(root,new T.SphereGeometry(940,34,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 d;void main(){
      vec3 v=normalize(d);
      float t=smoothstep(-.12,.54,v.y);
      vec3 c=mix(vec3(.99,.48,.39),vec3(.092,.106,.32),pow(t,.59));
      float a=distance(v,normalize(vec3(-.24,.172,-1.)));
      c+=vec3(.96,.43,.21)*exp(-a*5.)+vec3(.6,.6,.48)*(1.-smoothstep(.058,.06,a));
      gl_FragColor=vec4(c,1.);
    }`}),0,0,0);
  sky.renderOrder=-10;
  const towers=new T.ShaderMaterial({
    vertexShader:`varying vec3 p;varying vec3 nv;varying float id;
    void main(){p=position;nv=normal;id=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`
      varying vec3 p;varying vec3 nv;varying float id;
      float hash(vec2 a){return fract(sin(dot(a,vec2(23.33,72.17)))*3761.932);}
      void main(){
        float side=abs(nv.z)>.66?p.x:p.z;
        float face=.6+.4*max(0.,dot(nv,normalize(vec3(-.4,.45,-.8))));
        vec2 w=vec2(side*.62,p.y*.56);
        vec2 f=fract(w);float stripe=fract(w.y*.114+id);
        float chance=hash(floor(w)+id);
        vec3 tint=mix(vec3(.21,.7,1.),vec3(1.,.63,.3),step(.54,hash(vec2(id,2.))));
        vec3 c=vec3(.12,.154,.242)*face+vec3(.13,.055,.045)*max(0.,nv.x);
        c+=.044*step(.86,f.y)+.057*step(.86,fract(side*.18));
        if(abs(nv.y)<.46){
          if(f.x>.2&&f.x<.86&&f.y>.38&&f.y<.72&&chance>.54)c+=tint*(.32+chance*.61);
          if(stripe>.952)c=mix(c,tint,.69);
          if(fract((side+id)*.059)<.016)c+=tint*.55;
        }
        c=mix(c,vec3(.745,.386,.542),1.-exp(-.000006*pow(distance(cameraPosition,p),2.)));
        gl_FragColor=vec4(c,1.);
      }`});
  let seed=6612;
  function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  const square=new T.BoxGeometry(),round=new T.CylinderGeometry(.46,.5,1,12);
  for(let z=-600;z<7200;z+=200){
    const pos=[],normal=[],uv=[],indices=[];
    function tower(x,y,d,w,h,depth,geo,id){
      const a=geo.attributes,base=pos.length/3;
      for(let j=0;j<a.position.count;j++){
        pos.push(x+w*a.position.getX(j),y+h*a.position.getY(j),-d+depth*a.position.getZ(j));
        normal.push(a.normal.getX(j),a.normal.getY(j),a.normal.getZ(j));
        uv.push(id,0);
      }
      for(const i of geo.index.array)indices.push(i+base);
    }
    for(const side of [-1,1]){
      for(let j=0;j<42;j++){
        const d=z+rand()*200,near=j<8,w=near?15+rand()*17:18+rand()*52;
        const x=canyonBend(d)+side*(canyonWidth(d)+w*.62+(near?rand()*21:60+rand()*434));
        const h=(near?40:80)+rand()*(near?75:150);
        const tip=(d<380?Math.min(h*.54,h):h)-20;
        const shape=rand()<.42?round:square,id=rand()*28;
        tower(x,(tip-160)/2,d,w,tip+160,w,shape,id);
        tower(x,tip+3,d,w*.76,6,w*.76,shape,id);
        if(rand()>.48){
          tower(x,tip+12,d,w*.4,13,w*.4,shape,id);
          tower(x,tip+28,d,1.3,25,1.3,square,id);
        }
      }
    }
    for(let j=0;j<26;j++)tower(canyonBend(z)+rand()*130-65,-124,z+rand()*200,25,70+rand()*53,25,square,rand()*9);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);
    blocks.push([z,mesh(root,g,towers,0,0,0)]);
  }
  const props=[];
  function landmark(x,y,z){
    const g=group(x,y,z,root);props.push(g);return g;
  }
  function temple(x,z){
    const p=landmark(x,-28,z);
    for(let j=0;j<8;j++){
      box(p,j%2?steel:pearl,0,j*5,0,99-j*5,5,91-j*5);
      box(p,gold,0,j*5+2.35,0,100-j*5,.26,92-j*5);
    }
    box(p,steel,0,38,0,34,6,34);
    for(let k=-3;k<=3;k++)box(p,pearl,k*4,22,-38,2.2,19,3);
    for(const [a,b] of [[-23,-19],[-23,19],[23,-19],[23,19],[0,0]]){
      const h=a?35:56;
      box(p,pearl,a,38+h/2,b,7,h,7,disc);
      for(let i=0;i<6;i++)box(p,i===5?gold:steel,a,38+h-i*3.6,b,8,.94,8,disc);
      for(const side of [-1,1])box(p,gold,a+side*1.55,41+h/2,b-3.37,.44,h*.76,.28);
      mesh(p,new T.CylinderGeometry(.24,4,16,8),steel,a,47+h,b);
    }
  }
  temple(-93,157);temple(canyonBend(3580)+91,3580);
  for(const z of [368,4820]){
    const p=landmark(canyonBend(z)+117,-7,z);
    box(p,steel,0,-38,0,76,78,76,disc);
    mesh(p,new T.SphereGeometry(1,40,16),pearl,0,11,0).scale.set(62,31,62);
    for(let k=0;k<6;k++)box(p,k===3?aqua:steel,0,k*2,0,125+k,1.6,125+k,disc);
    box(p,steel,0,42,0,24,2,24,disc);
  }
  for(let z=360;z<6150;z+=373){
    const p=landmark(canyonBend(z),57,z);
    for(let k=0;k<3;k++)box(p,k===1?ice:black,0,k*2,0,178,2,13);
    for(const side of [-1,1])box(p,pink,side*44,-18,0,1,37,1);
  }
  const drones=snapshotTraffic();
  function snapshotTraffic(){
    return Array.from({length:42},(_,j)=>{
      const p=group(0,0,0,root);
      box(p,steel,0,0,0,10,1.65,3.6);
      box(p,black,0,1,0,5,1.1,3);
      box(p,j%2?pink:aqua,0,.2,-1.91,9,.49,.18);
      return p;
    });
  }
  const traffic=new T.InstancedMesh(square,ice,440),matrix=new T.Matrix4();traffic.frustumCulled=false;root.add(traffic);
  const q=group(0,0,0,root);
  const hull=mesh(q,new T.CylinderGeometry(1,2.45,12,10),steel,0,0,2);
  hull.rotation.x=-Math.PI/2;
  mesh(q,new T.SphereGeometry(1,12,10),black,0,1.8,2).scale.set(1.56,1.44,3.7);
  box(q,black,0,0,0,5,2.1,8);
  box(q,pink,0,0,-4.12,4,.72,.27);
  for(const side of [-1,1]){
    box(q,steel,side*4,.45,0,6,1.1,4).rotation.z=side*.23;
    box(q,black,side*6,1.6,0,1,4,6).rotation.z=-side*.26;
    for(let j=0;j<4;j++)box(q,j%2?black:steel,side*(3.4+j*.62),.84,-.4,.48,.84,5);
    const jet=mesh(q,new T.CylinderGeometry(1.15,1.3,8,14),steel,side*4,.55,0);
    jet.rotation.x=Math.PI/2;
    mesh(q,new T.TorusGeometry(.95,.26,8,20),pink,side*4,.55,-4.15);
    const halo=new T.Sprite(gleam);halo.position.set(side*4,.55,4.3);halo.scale.setScalar(6);q.add(halo);
    box(q,pink,side*6,1.6,-3.15,.62,3,.42);
  }
  const lock=mesh(q,new T.TorusGeometry(9,.23,6,48),pink,0,0,-5);
  const beam=mesh(root,new T.SphereGeometry(.83,12,8),pink,0,0,0);
  const fire=new T.Sprite(gleam);fire.scale.setScalar(9);beam.add(fire);
  function draw(s,t,camera,menu){
    sky.position.copy(camera.position);
    for(const [z,m] of blocks)m.visible=Math.abs(z-s.z)<890;
    for(const m of props)m.visible=Math.abs(m.position.z+s.z)<620;
    for(let i=0;i<440;i++){
      const lane=i%5,x=((t*(19+lane*6)+i*141.2)%900-450)*(lane%2?1:-1);
      matrix.makeScale(5+(i%6),.54,.6);matrix.setPosition(x,[-26,65,85,-46,109][lane],-s.z-(i*673%710));
      traffic.setMatrixAt(i,matrix);
    }
    traffic.instanceMatrix.needsUpdate=true;
    for(let j=0;j<drones.length;j++){
      const o=s.traffic[j],m=drones[j];m.visible=Math.abs(o.z-s.z)<380&&!menu;
      m.position.set(o.x,o.y,-o.z);
    }
    q.visible=s.mode!=='free'&&s.z<6070&&!menu;
    q.position.set(s.quarry.x,s.quarry.y,-s.quarry.z);q.rotation.z=Math.sin(t*2)*.32;
    lock.material=s.scan||s.locks===5?aqua:pink;
    beam.visible=!!s.bolt||s.reflection>0;
    if(beam.visible){
      const b=s.bolt||s.quarry,p=s.bolt?b.time/b.delay:1-s.reflection/.45;
      beam.position.set(s.x+(b.x-s.x)*p,s.y+(b.y-s.y)*p,-s.z-(b.z-s.z)*p);
      beam.material=s.bolt?pink:aqua;
    }
  }
  return {root,draw};
}
