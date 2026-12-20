function lightWorkshop(T,scene,engine){
  // Long soft boxes make the turned metal read clearly as the handle rotates.
  const studio = new T.Scene();
  studio.background = new T.Color(0x222b37);
  function softbox(position, size, color, power) {
    const light = new T.Mesh(new T.PlaneGeometry(...size),
      new T.MeshBasicMaterial({ color:new T.Color(color).multiplyScalar(power) }));
    light.position.set(...position);
    light.lookAt(0,0,0);
    studio.add(light);
  }
  softbox([0,7,3],[30,3.5],0xfff5e8,6);
  softbox([0,1,9],[32,2],0xb6d9ff,2.8);
  softbox([0,-7,3],[27,1.1],0xffc183,4);
  softbox([0,-4,-6],[26,3],0x96d5ff,4);
  softbox([-7,3,0],[7,8],0xffdbb0,3);
  softbox([6,0,-2],[4,6],0xefefef,2.3);
  const pmrem = new T.PMREMGenerator(engine);
  const reflections = pmrem.fromScene(studio,.02);
  scene.environment = reflections.texture;
  pmrem.dispose();
  studio.children.forEach(m => {m.geometry.dispose();m.material.dispose()});
  function sun(x,y,z,color,power) {
    const light = new T.DirectionalLight(color,power);
    light.position.set(x,y,z);
    scene.add(light);
  }
  sun(-6,8,3,0xffe2bb,1.9);
  sun(4,3,-3,0x83c8ff,2.6);
  sun(2,-2,4,0xa9d5ff,.7);

}

function machiningLines(T){
  const pixels = new Uint8Array(256*256);
  // Fine circumferential machining lines.
  for(let y=0; y<256; y++) {
    const row = 108+Math.random()*42;
    for(let x=0; x<256; x++) pixels[y*256+x]=row+Math.random()*18;
  }
  const grain = new T.DataTexture(pixels,256,256,T.RedFormat);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.magFilter=T.LinearFilter;
  grain.minFilter=T.LinearMipmapLinearFilter;
  grain.generateMipmaps=true;
  grain.needsUpdate=true;
  return grain;
}

// Batch only fixed meshes. Keep movable joints outside these groups.
function batchStatic(T,group){
    group.updateMatrixWorld(true);
    const batches=new Map();
    group.traverse(child=>{
      if(!child.isMesh)return;
      let batch=batches.get(child.material);
      if(!batch){batch={position:[],normal:[],uv:[],indices:[]};batches.set(child.material,batch)}
      const geometry=child.geometry;
      geometry.applyMatrix4(child.matrixWorld);
      const offset=batch.position.length/3;
      for(const a of ['position','normal','uv'])batch[a].push(...geometry.attributes[a].array);
      const count=geometry.index?.count || geometry.attributes.position.count;
      for(let i=0;i<count;i++)batch.indices.push(offset+(geometry.index?geometry.index.array[i]:i));
      geometry.dispose();
    });
    group.clear();
    batches.forEach((batch,material)=>{
      const geo=new T.BufferGeometry();
      for(const a of ['position','normal','uv'])geo.setAttribute(a,new T.Float32BufferAttribute(batch[a],a==='uv'?2:3));
      geo.setIndex(batch.indices);
      group.add(new T.Mesh(geo,material));
    });
}

// Adjust the angle to use the extra vertical space on tall phone screens.
// Bound the projected endpoints throughout ignition, even when looking into the emitter.
function framing({width,height,angle,yaw,zoom,focus,blade}) {
  const tall=height/width>.75;
  const tilt=tall?Math.min(.36,(height/width-.75)*.9):0;
  const radians=angle+tilt+focus*(tall?.31:.075);
  const length=10.2+18.8*blade;
  const center=9.4*blade;
  const span=Math.min(width*(tall?.97:.66),height*1.86,1210);
  const target=span+(width*(tall?1.15:.84)-span)*focus;
  const margin=height<260?40:height<410?55:72;
  const screenScale=height/(2*Math.tan(14*Math.PI/180));
  const halfDepth=length*.5*Math.abs(Math.sin(yaw))+.56;
  const projected=length*Math.cos(yaw);
  const unit=Math.min(target/length,
    width*.96/(projected*Math.abs(Math.cos(radians))+1),
    (height-2*margin)/(projected*Math.abs(Math.sin(radians))+1.52));
  // Leave a little more space for a tip that is angled towards the camera.
  const distance=Math.max(screenScale/unit,
    halfDepth+screenScale*(projected*Math.abs(Math.cos(radians))+.6)/(width*.96),
    halfDepth+screenScale*(projected*Math.abs(Math.sin(radians))+1.34)/(height-2*margin));
  return {center,radians,distance:distance/zoom,scale:screenScale*zoom/distance};
}

// The assembly axis runs from the pommel (-X) to the emitter (+X).
function createModel(canvas,context) {
  const T = THREE;
  const engine = new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  engine.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  engine.toneMapping = T.ACESFilmicToneMapping;
  engine.toneMappingExposure = 1.14;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(28, 1, .1, 150);
  camera.position.z = 24;
  const saber = new T.Group();
  scene.add(saber);

  lightWorkshop(T,scene,engine);
  const grain=machiningLines(T);
  function metal(color,roughness=.31,metalness=.91) {
    return new T.MeshStandardMaterial({color,roughness,metalness,bumpMap:grain,bumpScale:.008});
  }
  const silver = metal(0xbbc3cc,.28);
  const trim = metal(0xdfc08b,.27);
  const dark = metal(0x303744,.31);
  const graphite = metal(0x171e28,.37,.76);
  const rubber = metal(0x11151b,.59,.26);
  const black = metal(0x05080b,.57,.38);
  const steel = metal(0x747f8a,.3);
  const copper = metal(0xc77c47,.3);
  const leather = metal(0x552715,.58,.1);
  const bone = metal(0xb9a77d,.46,.3);
  const indicator = new T.MeshBasicMaterial({color:0x48cfff,toneMapped:false});
  const white = new T.MeshBasicMaterial({color:0xf3feff,toneMapped:false});
  const ruby = metal(0x961a0a,.22,.45);
  const extra=extraHardware({T,mesh,band,profile,ribs,radial,block,stud,screw,rail,
    silver,trim,dark,graphite,rubber,black,steel,copper,leather,bone,indicator,ruby,white});
  const parts = {};
  function mesh(group,geometry,material,x=0,y=0,z=0) {
    const m = new T.Mesh(geometry,material);
    m.position.set(x,y,z);
    group.add(m);
    return m;
  }
  function block(g,x,y,z,length,height,depth,mat) {
    return mesh(g,new T.BoxGeometry(length,height,depth),mat,x,y,z);
  }
  function profile(g,points,material,slant=0) {
    const geometry = new T.LatheGeometry(points.map(([x,r]) => new T.Vector2(r,x)),64);
    geometry.rotateZ(-Math.PI/2);
    if (slant) {
      const pos=geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        const blend=T.MathUtils.smoothstep(pos.getX(i),3.77,4.65);
        pos.setX(i,pos.getX(i)+pos.getY(i)*slant*blend);
      }
      geometry.computeVertexNormals();
    }
    return mesh(g,geometry,material);
  }
  function band(g,x,w,r,mat,bevel=.016,inside=0) {
    const a=x-w/2,b=x+w/2,d=Math.min(w*.35,bevel);
    return profile(g,[[a,inside],[a,r-d],[a+d,r],[b-d,r],[b,r-d],[b,inside],[a,inside]],mat);
  }
  function radial(g,x,angle,radius) {
    const frame=new T.Group();
    frame.position.set(x,Math.sin(angle)*radius,Math.cos(angle)*radius);
    frame.rotation.x=-angle;
    g.add(frame);
    return frame;
  }
  function stud(g,x,angle,radius,size,mat,depth=.04){
    const frame=radial(g,x,angle,radius);
    const disc=mesh(frame,new T.CylinderGeometry(size,size,depth,28),mat);
    disc.rotation.x=Math.PI/2;
    return frame;
  }
  function screw(g,x,angle,radius,size=.048) {
    stud(g,x,angle,radius,size*1.23,black,.013);
    const cap=stud(g,x,angle,radius+.009,size,steel,.012);
    block(cap,0,0,.007,size*1.6,size*.31,.003,black).rotation.z=.55;
  }
  function groove(g,x,r,n=1,step=.06) {
    for(let i=0;i<n;i++) band(g,x+i*step,.025,r+.002,black,.004,r-.025);
  }
  function ribs(g,x,width,r,n,mat) {
    for(let i=0;i<n;i++) band(g,x+width*(i+.5)/n,width*.74/n,r,mat,.025,r-.12);
  }
  function rail(g,x,angle,radius,len,width,height,mat) {
    const f=radial(g,x,angle,radius);
    const outline=new T.Shape();
    const a=(len-width)/2,b=width/2;
    outline.absarc(a,0,b,-Math.PI/2,Math.PI/2,false);
    outline.absarc(-a,0,b,Math.PI/2,3*Math.PI/2,false);
    const m=mesh(f,new T.ExtrudeGeometry(outline,{depth:height,bevelSize:.009,bevelThickness:.01,bevelSegments:2,curveSegments:6}),mat);
    return m;
  }
  function pommel(g,v) {
    if(v>=6)return extra.pommel(g,v-6);
    band(g,-4.43,1.03,.526,graphite);
    band(g,-4.04,.14,.626,silver);
    band(g,-4.15,.058,.598,trim);
    if(v===0 || v===4) {
      ribs(g,-4.82,.63,.625,v===0?4:7,v===0?silver:copper);
      band(g,-4.88,.14,.58,steel);
      band(g,-4.96,.08,.48,graphite);
    } else if(v===1) {
      profile(g,[[-5,.36],[-4.92,.63],[-4.83,.67],[-4.4,.67],[-4.18,.56]],silver);
      for(let i=0;i<12;i++) rail(g,-4.65,i*Math.PI/6,.663,.35,.11,.012,black);
    } else if(v===2) {
      band(g,-4.54,.66,.64,graphite);
      for(let i=0;i<10;i++) block(radial(g,-4.58,i*Math.PI/5,.61),0,0,0,.51,.22,.16,steel);
      band(g,-4.92,.1,.61,trim);
    } else if(v===3) {
      profile(g,[[-5,.29],[-4.81,.43],[-4.65,.51],[-4.4,.59],[-4.18,.59]],trim);
      band(g,-4.76,.11,.57,silver);
      groove(g,-4.4,.59,3);
    } else {
      band(g,-4.54,.63,.59,silver);
      band(g,-4.49,.38,.595,graphite);
      band(g,-4.5,.043,.6,indicator);
      band(g,-4.92,.13,.54,dark);
    }
    band(g,-4.995,.06,.375,steel);
    band(g,-5.03,.03,.28,black);
    band(g,-5.06,.05,.18,trim);
  }
  function grip(g,v) {
    if(v>=6)return extra.grip(g,v-6);
    band(g,-2.595,2.78,.522,dark);
    if(v===0) {
      band(g,-2.615,2.66,.536,graphite);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        rail(g,-2.61,a,.522,2.47,.297,.052,rubber);
        rail(g,-2.61,a,.577,2.35,.19,.014,graphite);
      }
    } else if(v===1) {
      ribs(g,-3.92,2.62,.588,14,graphite);
      band(g,-2.61,.07,.593,trim);
    } else if(v===2) {
      band(g,-2.6,2.6,.548,silver);
      for(let i=0;i<9;i++)rail(g,-2.61,i*2*Math.PI/9,.536,2.37,.205,.019,black);
    } else if(v===3) {
      band(g,-2.595,2.66,.535,leather);
      for(let i=0;i<12;i++)band(g,-3.82+i*.222,.227,.575,leather,.025,.475).rotation.z=.09;
    } else if(v===4){
      band(g,-2.6,2.56,.565,bone);
      for(let i=0;i<6;i++)band(g,-3.78+i*.47,.043,.574,trim);
    } else {
      for(let i=0;i<12;i++) {
        const f=radial(g,-2.6,i*Math.PI/6,.514);
        block(f,0,0,.01,2.57,.239,.09,graphite);
        block(f,0,0,.059,1.99,.038,.01,i%3===0?indicator:steel);
      }
    }
    for(const x of [-3.916,-1.31]){
      band(g,x,.111,.594,silver);
      band(g,x,.03,.597,black);
    }
  }
  function chamber(g){
    for(const s of [-1,1]) {
      band(g,s*1.125,.31,.6,silver,.045);
      band(g,s*1.225,.045,.607,trim);
      groove(g,s*1.087,.602,2);
      band(g,s*.961,.074,.553,graphite);
      band(g,s*.898,.068,.523,trim);
      band(g,s*.814,.103,.363,steel);
      band(g,s*.749,.058,.285,indicator);
      band(g,s*.688,.078,.25,trim);
      band(g,s*.646,.026,.185,black);
      for(let i=0;i<8;i++)screw(g,s*1.021,i*Math.PI/4,.595,.035);
    }
    for(const a of [1.47,-1.47,2.72,-2.72]){
      const railFrame=radial(g,0,a,.46);
      block(railFrame,0,0,0,1.84,.095,.105,dark);
      block(railFrame,0,0,.052,1.68,.044,.019,trim);
      for(const s of [-1,1])block(railFrame,.786*s,0,0,.19,.15,.126,steel);
    }
  }
  function control(g,v) {
    band(g,1.836,1.253,.546,silver,.039);
    groove(g,1.38,.547,2);
    groove(g,2.268,.547,2);
    band(g,2.425,.13,.589,graphite);
    band(g,2.422,.054,.597,trim);
    for(let i=0;i<6;i++) screw(g,2.141,i*Math.PI/3,.545,.033);
    const f=radial(g,1.774,.23,.54);
    if(v>=6)extra.control(f,v-6);
    else if(v===0||v===3) {
      stud(f,0,0,0,.253,graphite,.096);
      stud(f,0,0,.074,.208,v===0?trim:steel,.106);
      stud(f,0,0,.125,.16,black);
      stud(f,0,0,.15,.122,v===0?ruby:indicator);
      stud(f,0,0,.172,.088,v===0?ruby:white,.009);
    } else if(v===1){
      rail(f,0,0,0,.68,.207,.087,black);
      rail(f,0,0,.099,.54,.109,.014,steel);
      block(f,.12,0,.14,.23,.175,.079,trim);
    } else if(v===2){
      for(const s of [-1,1]){
        stud(f,s*.175,0,0,.148,dark,.12);
        stud(f,s*.175,0,.066,.106,s===1?indicator:ruby,.075);
      }
    } else if(v===4){
      block(f,0,0,0,.58,.31,.18,graphite);
      for(let i=0;i<5;i++)block(f,-.209+i*.104,0,.106,.054,.23,.033,i>2?trim:indicator);
    } else{
      stud(f,0,0,0,.206,graphite,.09);
      stud(f,0,0,.066,.164,copper,.07);
      block(f,0,0,.117,.275,.045,.038,black).rotation.z=.78;
    }
    stud(g,1.8,1.47,.571,.129,dark,.125);
    stud(g,1.8,1.47,.639,.099,indicator,.038);
    stud(g,1.8,-1.32,.55,.148,dark,.106);
  }
  function emitter(g,v){
    band(g,3.575,2.24,.44,black);
    ribs(g,2.49,.68,.53,v===2?4:6,graphite);
    band(g,3.206,.13,.533,trim);
    band(g,3.362,.22,.594,silver,.046);
    band(g,3.51,.094,.562,black);
    band(g,3.591,.065,.565,indicator);
    if(v>=6)return extra.emitter(g,v-6);
    band(g,4.13,1.05,.555,graphite);
    band(g,4.697,.13,.462,steel);
    band(g,4.79,.075,.405,trim);
    band(g,4.84,.082,.333,black);
    band(g,4.889,.028,.25,indicator);
    if(v===0||v===3) {
      const edge=v===0?.49:-.47;
      profile(g,[[3.618,.51],[3.62,.603],[3.679,.652],[4.747,.652],[4.794,.615],[4.794,.554],[4.738,.533],[3.618,.51]],silver,edge);
      groove(g,3.757,.653,2,.057);
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5;
        if(v===0){
          rail(g,4.135,a,.638,.396,.095,.01,black);
          rail(g,4.13,a,.654,.253,.032,.005,indicator);
        } else {
          screw(g,4.05,a,.65,.071);
        }
      }
    } else if(v===1){
      band(g,4.02,.76,.569,copper);
      band(g,4.34,.29,.582,graphite);
      ribs(g,4.35,.48,.65,3,silver);
    } else if(v===2){
      band(g,3.787,.32,.651,dark);
      band(g,4.215,.61,.483,trim);
      band(g,4.594,.22,.697,silver);
      band(g,4.734,.07,.646,graphite);
    } else if(v===4){
      band(g,3.84,.42,.593,dark);
      for(let i=0;i<5;i++) {
        const frame=radial(g,4.316,i*Math.PI*.4,.55);
        block(frame,0,0,.047,1.32,.267,.154,silver);
        block(frame,0,0,.133,1.08,.1,.022,graphite);
      }
    } else{
      band(g,4.18,1.12,.603,dark);
      ribs(g,3.66,.91,.653,7,silver);
      band(g,4.63,.17,.635,trim);
      band(g,4.731,.039,.599,indicator);
    }
  }

  // Each module is static between swaps. Batch surfaces sharing a material.
  function buildPart(name,variant) {
    const group=new T.Group();
    ({pommel,grip,chamber,control,emitter})[name](group,variant);
    batchStatic(T,group);
    return group;
  }

  // Hand-cut asymmetric facets for the floating crystal inside the cage.
  const crystal=new T.Group();
  const vertices=[];
  const sections=[[-.73,.02],[-.45,.189],[.33,.236],[.72,.014]];
  function corner(row,i){
    const [x,r]=sections[row],a=i*Math.PI/3+.16*row;
    return [x+Math.sin(i*Math.PI/3)*.066,r*Math.sin(a),r*Math.cos(a)];
  }
  for(let row=0;row<3;row++)for(let i=0;i<6;i++){
    const a=corner(row,i),b=corner(row,i+1),c=corner(row+1,i+1),d=corner(row+1,i);
    vertices.push(...a,...b,...c,...a,...c,...d);
  }
  const cut=new T.BufferGeometry();
  cut.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  cut.computeVertexNormals();
  const mineral = new T.MeshStandardMaterial({
    flatShading:true,side:T.DoubleSide,transparent:true,opacity:.76,roughness:.17,metalness:.63,
    emissiveIntensity:.45,depthWrite:false
  });
  mesh(crystal,cut,mineral);
  const edges=new T.LineSegments(new T.EdgesGeometry(cut,4),new T.LineBasicMaterial({color:0xabedff,transparent:true,opacity:.8}));
  crystal.add(edges);
  const core=mesh(crystal,cut,white);
  core.scale.set(.93,.25,.34);
  saber.add(crystal);
  const ray=mesh(saber,new T.CylinderGeometry(.119,.125,1,24),white.clone());
  ray.rotation.z=-Math.PI/2;
  const cap=mesh(saber,new T.SphereGeometry(.119,16,12),ray.material);
  const auraMaterial = new T.ShaderMaterial({
    uniforms:{tints:{value:Array.from({length:7},()=>new T.Color())},bands:{value:0}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    // Allow one glow radius beyond each end, even for short side blades.
    vertexShader:`varying vec2 tex;varying float aspect;
    void main(){
      tex=uv;
      aspect=length(modelMatrix[0].xyz)/(3.6*length(modelMatrix[1].xyz));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 tex;varying float aspect;uniform vec3 tints[7];uniform float bands;
    void main(){
      float x=(tex.x-.5)*2.*aspect;
      float halfSpan=max(.0001,aspect-1.);
      float along=max(0.,abs(x)-halfSpan);
      float radius=length(vec2(along,(tex.y-.5)*2.));
      float strength=exp(-5.*radius)*1.6+exp(-16.*radius)*1.4+exp(-2.9*radius)*.17;
      float index=clamp(.5+.5*x/halfSpan,0.,1.)*bands;
      int i=int(floor(index));
      vec3 tint=mix(tints[i],tints[min(6,i+1)],fract(index));
      gl_FragColor=vec4(tint,strength*(1.-smoothstep(.5,1.,radius)));
    }`
  });
  const aura=mesh(saber,new T.PlaneGeometry(1,3.6),auraMaterial);
  const point=new T.PointLight(0x58bcff,2,3);
  point.position.set(0,.03,.28);
  const emitterLight=new T.PointLight(0x58bcff,0,4);
  emitterLight.position.set(5.44,0,0);
  saber.add(point,emitterLight);
  const flareCanvas=document.createElement('canvas');
  flareCanvas.width=flareCanvas.height=128;
  const ctx=flareCanvas.getContext('2d');
  const grad=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [stop,alpha] of [[0,1],[.18,.72],[.4,.27],[.73,.068],[1,0]])grad.addColorStop(stop,'rgba(255,255,255,'+alpha+')');
  ctx.fillStyle=grad;
  ctx.fillRect(0,0,128,128);
  const glowTexture=new T.CanvasTexture(flareCanvas);
  function halo(x,size,opacity){
    const m=new T.SpriteMaterial({map:glowTexture,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity,toneMapped:false});
    const sprite=new T.Sprite(m);
    sprite.position.x=x;sprite.scale.setScalar(size);
    saber.add(sprite);
    return sprite;
  }
  const glow=halo(0,2.6,.58),tip=halo(4.92,1.32,.42);
  const glow2=halo(0,1.08,.78);
  // Side beams reuse the crystal shader and core, including Eclipse and Prism.
  // Keep them separate from the batched hardware so a paint change never
  // reaches the light, and their lengths can animate independently.
  const guards=new T.Group();
  saber.add(guards);
  const forward=new T.Vector3(1,0,0),towardEye=new T.Vector3();
  const arms=Array.from({length:Math.max(...guardLayouts.map(row=>row.length))},()=>{
    const mount=new T.Group();
    guards.add(mount);
    const blade=mesh(mount,ray.geometry,ray.material);
    blade.rotation.z=-Math.PI/2;
    const end=mesh(mount,cap.geometry,ray.material);
    const glow=mesh(mount,aura.geometry,aura.material);
    const spark=new T.Sprite(tip.material);
    mount.add(spark);
    return {mount,blade,end,glow,spark};
  });
  function attachGuards(variant){
    const ports=portsFor(variant);
    arms.forEach(({mount},i)=>{
      const port=ports[i];
      mount.visible=!!port;
      if(!port)return;
      mount.position.set(port.x,port.y,port.z);
      mount.quaternion.setFromUnitVectors(forward,new T.Vector3(port.dx,port.dy,port.dz));
    });
  }
  function lightGuards(extension,thickness){
    const emitter=parts.emitter;
    const ports=portsFor(emitter.userData.variant);
    guards.visible=extension>0&&ports.length>0;
    if(!guards.visible)return;
    guards.position.copy(emitter.position);
    guards.quaternion.copy(emitter.quaternion);
    ports.forEach(({radius,reach},i)=>{
      const {mount,blade,end,glow,spark}=arms[i];
      const span=reach*extension;
      const width=thickness*Math.min(.89,radius*4.9);
      blade.position.x=glow.position.x=span/2;
      blade.scale.set(width,span,width);
      end.position.x=span;
      end.scale.setScalar(width);
      glow.scale.set(span+3.6*width*.73,width*.73,1);
      spark.scale.setScalar(1.16*width*extension);
      mount.worldToLocal(towardEye.copy(camera.position));
      glow.rotation.x=Math.atan2(-towardEye.y,towardEye.z);
    });
  }
  const facetColors=new T.BufferAttribute(new Float32Array(vertices.length),3);
  cut.setAttribute('color',facetColors);
  mineral.vertexColors=true;
  function setEnergy(index){
    const colors=crystals[index].slice(2).map(value=>new T.Color(value));
    const color=colors[0];
    ray.material.color.setHex(darkCore(index)?0x020615:0xf3feff);
    const {tints,bands}=auraMaterial.uniforms;
    bands.value=colors.length-1;
    colors.forEach((c,i)=>tints.value[i].copy(c).convertLinearToSRGB());
    const sample=new T.Color();
    for(let i=0;i<facetColors.count;i++){
      const t=T.MathUtils.clamp(cut.attributes.position.getX(i)/1.46+.5,0,1)*bands.value;
      const base=Math.floor(t);
      sample.copy(colors[base]).lerp(colors[Math.min(base+1,bands.value)],t-base);
      if(darkCore(index))sample.setHex(0x17152f);
      facetColors.setXYZ(i,sample.r,sample.g,sample.b);
    }
    facetColors.needsUpdate=true;
    mineral.emissive.copy(color);
    mineral.emissiveIntensity=darkCore(index) ? .018 : (bands.value ? .15 : .45);
    indicator.color.copy(color);
    point.color.copy(color);
    emitterLight.color.copy(color);
    for(const s of [glow,glow2,tip])s.material.color.copy(color);
    glow2.material.opacity=darkCore(index) ? .08 : .78;
    core.visible=!darkCore(index);
  }
  // A material can be shared by several modules. Only the painted module
  // receives a local material so that resetting it restores the current finish.
  const fixed=new Set([white,indicator,trim,black]);
  function paintPart(part,hex){
    if(part.userData.paint===hex)return;
    part.userData.paint=hex;
    for(const m of part.children){
      const base=m.userData.base||m.material;
      if(fixed.has(base))continue;
      if(!hex){m.material=base;continue}
      m.userData.base=base;
      const coat=m.userData.coat ||= base.clone();
      coat.color.set(hex);
      if(base===rubber||base===dark)coat.color.multiplyScalar(.42);
      if(base===graphite)coat.color.multiplyScalar(.74);
      coat.metalness=Math.min(.52,base.metalness);
      coat.roughness=Math.max(.28,base.roughness);
      coat.emissiveIntensity=0;
      m.material=coat;
    }
  }
  const constructors={emitter,control,grip,pommel};
  function update(build) {
    const [,body,accent,roughness,metalness]=finishes[build.finish];
    silver.color.setHex(body);
    silver.roughness=roughness;
    silver.metalness=metalness;
    trim.color.set(build.paint?.trim||accent);
    trim.metalness=build.paint?.trim ? .46 : .91;
    setEnergy(build.crystal);
    for(const name of ['chamber',...Object.keys(constructors)]){
      const old=parts[name];
      if(old && old.userData.variant===build[name])continue;
      if(old){
        saber.remove(old);
        for(const child of old.children){
          child.geometry.dispose();
          child.userData.coat?.dispose();
        }
      }
      if(name==='emitter')attachGuards(build.emitter);
      const part=buildPart(name,build[name]);
      part.userData.variant=build[name];
      parts[name]=part;
      saber.add(part);
    }
    for(const name of Object.keys(constructors))paintPart(parts[name],build.paint?.[name]);
  }
  const cameraAxis=new T.Vector3();
  function render(view) {
    const {width,height,roll,yaw,angle,zoom,blade,focus,time,swap,lift}=view;
    if(canvas.clientWidth!==width || canvas.clientHeight!==height)return;
    if(camera.aspect!==width/height || canvas.width!==Math.floor(width*engine.getPixelRatio())){
      camera.aspect=width/height;
      engine.setSize(width,height,false);
    }
    const {center,radians,distance}=framing(view);
    camera.position.z=distance;
    camera.updateProjectionMatrix();
    saber.rotation.set(roll,yaw,radians,'ZYX');
    saber.position.set(-center,0,0).applyQuaternion(saber.quaternion);
    saber.position.y+=lift;
    const offsets={emitter:1.4,control:.69,pommel:-1.32,grip:-.78,chamber:0};
    for(const [name,part] of Object.entries(parts)){
      const selected=swap===name || swap==='all';
      const driven=(name==='pommel'&&swap==='grip')||(name==='emitter'&&swap==='control');
      part.position.x=(selected||driven)?view.separation*offsets[name]:0;
      part.rotation.x=selected?.46*view.separation:0;
    }
    const change=swap==='crystal'||swap==='all'?view.separation:0;
    crystal.rotation.x=time*.58;
    crystal.position.y=change*1.21;
    glow.position.y=glow2.position.y=crystal.position.y;
    glow.material.opacity=.64+.055*Math.sin(time*3.25)+change*.18;
    point.intensity=1.55+change*2.4;
    silver.emissive.copy(indicator.color);
    silver.emissiveIntensity=swap==='finish'?view.separation*.24:0;
    point.position.y=crystal.position.y;
    tip.material.opacity=.31+blade*.62;
    tip.scale.setScalar(1.21+blade*3);
    emitterLight.intensity=blade*4.5;
    ray.visible=cap.visible=aura.visible=blade>0;
    const span=18.8*blade;
    const thickness=1+Math.max(0,1-width/760)*1.4;
    ray.scale.set(thickness,span,thickness);
    aura.scale.y=thickness;
    tip.position.x=4.92+parts.emitter.position.x;
    point.position.x=0;
    ray.position.x=aura.position.x=4.862+span/2+parts.emitter.position.x;
    cap.position.x=ray.position.x+span/2;
    cap.scale.setScalar(thickness);
    aura.scale.x=span+3.6*thickness;
    cameraAxis.copy(camera.position).sub(saber.position).applyQuaternion(saber.quaternion.clone().invert());
    aura.rotation.x=Math.atan2(-cameraAxis.y,cameraAxis.z);
    lightGuards(guardExtension(blade),thickness);
    engine.render(scene,camera);
  }
  function switchPoint() {
    const p=new T.Vector3(1.774,.14,.68);
    parts.control.localToWorld(p).project(camera);
    return {x:(1+p.x)*canvas.clientWidth/2,y:(1-p.y)*canvas.clientHeight/2};
  }
  return {update,render,switchPoint};
}

// Browsers without WebGL use one side view per variant. The companion map
// marks body metal in red, trim in green and indicator lights in blue. This
// lets every finish work without downloading a separate image for each pair.
function createSideView(canvas,refresh){
  const ctx=canvas.getContext('2d');
  const atlas=new Image(),masks=new Image();
  const rowHeight=320;
  function surface(){
    const sheet=document.createElement('canvas');
    sheet.width=1024;sheet.height=rowHeight;
    return sheet.getContext('2d',{willReadFrequently:true});
  }
  const bank=surface(),map=surface();
  let current,switchLocation={x:0,y:0};
  const rgb=hex=>[hex>>16,(hex>>8)&255,hex&255];

  function update(build){
    current=build;
    if(!atlas.naturalWidth||!masks.naturalWidth)return;
    for(const layer of [bank,map])layer.clearRect(0,0,1024,rowHeight);
    const localColors=Array(1024);
    function piece(name,x,end){
      const color=build.paint?.[name];
      if(color)localColors.fill(rgb(parseInt(color.slice(1),16)),x,end);
      const crop=[x,build[name]*rowHeight,end-x,rowHeight,x,0,end-x,rowHeight];
      bank.drawImage(atlas,...crop);
      map.drawImage(masks,...crop);
    }
    piece('pommel',0,131);
    piece('grip',131,391);
    piece('crystal',391,635);
    piece('control',635,749);
    piece('emitter',749,1024);

    const [,metal,accent,roughness]=finishes[build.finish];
    const pigment=rgb(metal),inlay=rgb(accent),light=rgb(parseInt(palette[build.crystal].slice(1),16));
    const trimColor=build.paint?.trim;
    const customTrim=trimColor&&rgb(parseInt(trimColor.slice(1),16));
    const image=bank.getImageData(0,0,1024,rowHeight);
    const data=image.data,mask=map.getImageData(0,0,1024,rowHeight).data;
    for(let p=0;p<data.length;p+=4){
      if(data[p+3]===0)continue;
      if(mask[p+2]>127){
        for(let c=0;c<3;c++)data[p+c]=light[c];
        continue;
      }
      const body=mask[p]>127,trim=mask[p+1]>127;
      const coat=trim?customTrim:localColors[(p/4)%1024];
      if(!coat&&(build.finish===0||(!body&&!trim)))continue;
      const base=(data[p]*.3+data[p+1]*.59+data[p+2]*.11)/255;
      if(coat){
        if(base<.032)continue;
        // Lift very dark rubber enough to show the paint, keeping the ridges.
        const shade=body||trim?base:.12+Math.sqrt(base)*.74;
        for(let c=0;c<3;c++)data[p+c]=coat[c]*shade+base**7*82;
        continue;
      }
      const color=body?pigment:inlay;
      const shine=base**6*(body?1-roughness:.65);
      for(let c=0;c<3;c++)data[p+c]=color[c]*base*(1.12-shine*.5)+160*shine;
    }
    bank.putImageData(image,0,0);
  }
  atlas.onload=masks.onload=()=>{update(current);refresh()};
  atlas.src=asset('art/modules.webp');
  masks.src=asset('art/materials.png');
  function render(view) {
    const {width,height,lift,blade}=view;
    const {center,radians,scale}=framing(view);
    const ratio=Math.min(2,devicePixelRatio);
    if(canvas.width!==Math.floor(width*ratio)||canvas.height!==Math.floor(height*ratio)){
      canvas.width=width*ratio;canvas.height=height*ratio;
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,width,height);
    ctx.translate(width/2,height/2-lift*scale);
    ctx.rotate(-radians);
    ctx.scale(scale,scale);
    ctx.translate(-center,0);
    const p=new DOMPoint(1.774,-.14).matrixTransform(ctx.getTransform());
    switchLocation={x:p.x/ratio,y:p.y/ratio};
    ctx.drawImage(bank.canvas,-512/96,-rowHeight/192,1024/96,rowHeight/96);
    if(!blade)return;
    const colors=crystals[current.crystal].slice(2);
    const size=width<720?.36:.24;
    function beam(x,y,dx,dy,diameter){
      const gradient=ctx.createLinearGradient(x,y,x+dx,y+dy);
      colors.forEach((color,i)=>gradient.addColorStop(i/Math.max(1,colors.length-1),color));
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);
      ctx.lineCap='round';
      ctx.strokeStyle=gradient;
      for(const radius of [1.9,.95,.53]){
        ctx.globalAlpha=radius===.53?1:.23;
        ctx.lineWidth=diameter*radius*3;
        ctx.shadowColor=colors[0];
        ctx.shadowBlur=scale*ratio*radius*diameter/size;
        ctx.stroke();
      }
      ctx.shadowBlur=0;
      ctx.lineWidth=diameter;
      ctx.strokeStyle=darkCore(current.crystal)?'#03041a':'white';
      ctx.stroke();
    }
    const extension=guardExtension(blade);
    if(extension)for(const port of portsFor(current.emitter)){
      const span=port.reach*extension;
      beam(port.x,-port.y,port.dx*span,-port.dy*span,size*Math.min(.89,port.radius*4.9));
    }
    beam(4.89,0,18.8*blade,0,size);
  }
  return {update,render,switchPoint:()=>switchLocation};
}
