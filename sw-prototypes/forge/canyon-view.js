// Batch the stationary sections of a custom build once. A detailed hangar model
// can contain thousands of meshes, but only the exhaust needs to change in flight.
function flightHull(T,craft,pilot){
  const model=assembleStarship(T,craft,pilot),root=new T.Group(),scale=new T.Group();
  const size=model.bounds.getSize(new T.Vector3()),center=model.bounds.getCenter(new T.Vector3());
  const groups=new Map();
  model.ship.updateMatrixWorld(true);
  model.ship.traverseVisible(o=>{
    if(!o.isMesh||o.userData.exhaust)return;
    const mat=o.material;
    if(!groups.has(mat))groups.set(mat,{positions:[],normals:[],uv:[],indices:[]});
    const g=groups.get(mat),v=new T.Vector3(),n=new T.Matrix3().getNormalMatrix(o.matrixWorld);
    const {position,normal,uv}=o.geometry.attributes,start=g.positions.length/3;
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld);
      g.positions.push(v.x,v.y,v.z);
      v.fromBufferAttribute(normal,i).applyNormalMatrix(n);
      g.normals.push(v.x,v.y,v.z);
      g.uv.push(uv?.getX(i)||0,uv?.getY(i)||0);
    }
    const index=o.geometry.index;
    for(let i=0;i<(index?.count||position.count);i++)g.indices.push(start+(index?index.getX(i):i));
  });
  for(const [mat,g] of groups){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(g.positions,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(g.normals,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(g.uv,2));
    geo.setIndex(g.indices);
    root.add(new T.Mesh(geo,mat));
  }
  const tint=shipColors(craft)[3],exhaust=[];
  const local=([g,x,y,z])=>new T.Vector3(x,y,z).applyMatrix4(g.matrixWorld);
  const barrels=model.muzzles.map(local);
  const flame=new T.MeshBasicMaterial({color:tint,depthWrite:false,transparent:true,opacity:.62,blending:T.AdditiveBlending});
  for(const m of model.motors){
    const r=m[4],pivot=new T.Group();pivot.position.copy(local(m));root.add(pivot);
    const plume=new T.Mesh(new T.CylinderGeometry(r*.68,.012,1,10),flame);
    plume.rotation.z=-Math.PI/2;plume.position.x=-.5;pivot.add(plume);
    const glow=m[0].children.find(k=>k.isSprite);
    const halo=glow?.clone();
    if(halo){root.add(halo);halo.position.copy(pivot.position)}
    exhaust.push({pivot,halo,r});
  }
  root.position.copy(center).negate();scale.add(root);
  scale.rotation.y=Math.PI/2;scale.scale.setScalar(8.5/Math.max(size.x*.82,size.z,size.y*1.32));
  return {mesh:scale,barrels:barrels.map(v=>v.sub(center).applyEuler(scale.rotation).multiplyScalar(scale.scale.x)),
    thrust(t,b){
      for(const {pivot,halo,r} of exhaust){
        pivot.scale.x=r*(1.5+b*6+.13*Math.sin(t*29));
        if(halo)halo.scale.setScalar(r*(4+b*3));
      }
    }};
}

function canyonView(canvas,craft,pilot){
  const T=THREE,gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
  if(!gl)return null;
  // The canvas survives a return to the hangar. Reset texture upload flags
  // before Three builds its empty 3D textures again (strict in WebKit).
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  const engine=new T.WebGLRenderer({canvas,context:gl,antialias:true});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.28,1150);
  const fog=0xffcd96;
  scene.fog=new T.FogExp2(fog,.00345);
  lightWorkshop(T,scene,engine);
  scene.add(new T.HemisphereLight(0xfff3eb,0xeeb289,1.35));
  const rig=new T.Group(),hull=flightHull(T,craft,pilot);
  rig.add(hull.mesh);scene.add(rig);
  let seed=997;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  // Tileable fractal noise in sand, rock and sky shaders.
  const bytes=new Uint8Array(256*256);
  for(let i=0;i<bytes.length;i++)bytes[i]=rand()*255;
  const noise=new T.DataTexture(bytes,256,256,T.RedFormat);
  noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.generateMipmaps=true;
  noise.minFilter=T.LinearMipmapLinearFilter;noise.magFilter=T.LinearFilter;noise.needsUpdate=true;
  const grain=`
    uniform sampler2D grain;
    float n(vec2 p){return texture2D(grain,p/256.).r;}
    float fb(vec2 p){return .51*n(p)+.27*n(2.19*p)+.15*n(4.31*p)+.07*n(9.1*p);}
  `;
  const sky=new T.Mesh(new T.SphereGeometry(870,32,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{grain:{value:noise}},
    vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:grain+`
      varying vec3 dir;
      void main(){
        vec3 d=normalize(dir);
        float h=max(0.,d.y);
        vec3 col=mix(vec3(1.,.8,.59),vec3(.12,.36,.62),smoothstep(.0,.56,h));
        col+=vec3(.12,.03,-.03)*exp(-12.*h);
        vec2 p=d.xz/(h+.07)*vec2(6.,10.);
        col=mix(col,vec3(1.,.884,.788),smoothstep(.49,.85,fb(p))*.58*smoothstep(.0,.26,h));
        float a=distance(d,normalize(vec3(.27,.19,-1.)));
        float b=distance(d,normalize(vec3(.14,.131,-1.)));
        col+=vec3(1.,.5,.22)*(.48*exp(-6.*a)+.5*exp(-9.*b));
        col=mix(col,vec3(1.,1.,.92),1.-smoothstep(.046,.049,a));
        col=mix(col,vec3(1.,.96,.67),1.-smoothstep(.028,.03,b));
        gl_FragColor=vec4(col,1.);
      }`}));
  sky.renderOrder=-10;scene.add(sky);
  const terrain=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{grain:{value:noise}},
    vertexShader:`
      varying vec3 pos;varying float shade;
      void main(){
        pos=position;shade=normal.x;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:grain+`
      varying vec3 pos;varying float shade;
      void main(){
        vec3 norm=normalize(cross(dFdx(pos),dFdy(pos)));
        float d=distance(cameraPosition,pos);
        vec2 p=vec2((pos.x+pos.z)*.4,pos.y*2.2);
        float f=fb(p*.39),dust=fb(pos.xz*.13);
        float layer=pos.y*.52+sin(pos.z*.033+pos.x*.054)+f*.32;
        float a=n(vec2(layer*.43,3.));
        float band=.68+.36*a+.12*sin(layer*3.)+.13*f+.08*n(p*3.);
        vec3 rock=mix(vec3(.53,.228,.14),vec3(.90,.56,.33),smoothstep(.12,.82,a))*band;
        rock*=.84+.16*smoothstep(0.,.26,fract(layer))+.12*(n(p*7.)-.5);
        float light=dot(norm,normalize(vec3(.65,.58,-.46)));
        rock*=mix(vec3(.53,.61,.76),vec3(1.22,1.13,1.),smoothstep(-.1,.52,light));
        vec3 sand=vec3(.99,.735,.467)*(.81+dust*.35+.08*n(pos.xz*2.));
        sand+=.022*sin(pos.z*4.+pos.x*.7+9.*dust);
        vec3 color=mix(rock,sand,smoothstep(.78,.99,norm.y)*.62);
        if(shade<0.)color=sand*mix(vec3(.64,.66,.81),vec3(1.),-shade);
        color=mix(color,vec3(1.,.807,.615),1.-exp(-d*d*.000011-.00062*d));
        gl_FragColor=vec4(color,1.);
      }`});
  const stone=new T.MeshLambertMaterial({color:0x9e5131,flatShading:true});
  const iron=new T.MeshStandardMaterial({color:0x523122,metalness:.34});
  const tan=new T.MeshLambertMaterial({color:0xd6a76e}),ivory=new T.MeshLambertMaterial({color:0xffdeae});
  const black=new T.MeshLambertMaterial({color:0x251d1c});
  const lit=c=>new T.MeshBasicMaterial({color:c,toneMapped:false});
  const ice=lit(0x78ffff),orange=lit(0xff7623),gold=lit(0xffbb16),hot=lit(0xfff2aa);
  function mesh(parent,geo,mat,x,y,z){
    const m=new T.Mesh(geo,mat);m.position.set(x,y,-z);parent.add(m);return m;
  }
  const cube=new T.BoxGeometry(),disc=new T.CylinderGeometry(.5,.5,1,14);
  const box=(p,m,x,y,z,w,h,d,g=cube)=>{
    const o=mesh(p,g,m,x,y,z);o.scale.set(w,h,d);return o;
  };
  function group(x,y,z,parent=scene){
    const g=new T.Group();parent.add(g);g.position.set(x,y,-z);return g;
  }
  function town(x,z){
    const p=group(x,0,z);
    box(p,tan,0,1.6,0,15,3.3,15,disc);
    mesh(p,new T.SphereGeometry(7,20,10,0,Math.PI*2,0,Math.PI/2),ivory,0,2.5,0);
    box(p,ivory,0,2,-7,5,4.4,4);box(p,black,0,1.8,-9.1,3,3.6,.22);
    for(let j=0;j<3;j++){
      const q=group(-9+j*10,0,12+j*4,p);
      box(q,iron,0,7,0,.45,16,.45,disc);
      box(q,ivory,0,4,0,1.4,8,1.4,disc);
      for(let k=0;k<5;k++)box(q,k===3?iron:tan,0,9+k*.96,0,2.4-k*.26,.55,2.4-k*.26,disc);
      box(q,orange,0,15,0,.46,.53,.46);
    }
    return p;
  }
  const glow=document.createElement('canvas');glow.width=glow.height=96;
  const brush=glow.getContext('2d'),grad=brush.createRadialGradient(48,48,0,48,48,48);
  grad.addColorStop(0,'white');grad.addColorStop(.4,'#ffffff69');grad.addColorStop(1,'#fff0');
  brush.fillStyle=grad;brush.fillRect(0,0,96,96);
  const halo=new T.CanvasTexture(glow);
  const decor=[town(-42,64),town(42,136),town(-57,174)];
  for(const p of decor){
    const m=mesh(p,new T.PlaneGeometry(33,29),shadeForTown(),-2,.09,0);m.rotation.x=-Math.PI/2;
  }
  function shadeForTown(){
    return new T.MeshBasicMaterial({map:halo,color:0x482316,opacity:.89,transparent:true,depthWrite:false});
  }
  function crawler(o){
    const p=group(o.x,0,o.z);
    for(const x of [-12,12])for(const z of [-4,4]){
      box(p,black,x,2.6,z,13,5,6);
      for(let j=-5;j<=5;j+=2)box(p,iron,x+j,2.8,z,1.4,5.2,6.3);
    }
    const m=mesh(p,new T.PlaneGeometry(73,38),shadeForTown(),-5,.082,0);m.rotation.x=-Math.PI/2;
    box(p,iron,0,8,0,36,8,14);box(p,iron,1,14,0,39,5,16);
    for(let i=0;i<9;i++)box(p,i%3?stone:iron,-15+4*i,10,-7.19,3.35,6,.5);
    box(p,black,14,15,-8,9,1.3,.6);box(p,orange,14,15,-8.36,7,.38,.3);
    for(let i=0;i<6;i++)box(p,black,-14+i*1.48,14,-8,1.05,2.2,.24);
    box(p,black,3,17,0,.22,7,.22);box(p,iron,-11,17,0,10,1.5,8);
    for(let i=0;i<13;i++)box(p,iron,-17+2.75*i,7,-7.3,.32,6,.31);
    return p;
  }
  const master=canyonCourse(),landmarks=[];
  for(const o of master){
    if(o.type==='crawler')decor.push(crawler(o));
    if(['spire','arch'].includes(o.type))landmarks.push(o);
  }
  // Geometry is chunked for frustum culling. Paired wall and floor vertices
  // share the same rim line used by the collision system.
  const patches=[];
  for(let start=-600;start<7100;start+=200){
    const pos=[],idx=[],shades=[];
    function vertex(x,y,z,shade=1){pos.push(x,y,-z);shades.push(shade,0,0)}
    function quad(i,j,k,l){idx.push(i,j,k,j,l,k)}
    for(let j=0;j<=20;j++){
      const z=start+j*10,x=canyonBend(z),w=canyonWidth(z);
      for(let k=0;k<=16;k++){
        const off=(k-8)/8;
        vertex(x+off*w,0,z,-clamp(1.4-off*.89-.21*Math.sin(z*.073),.08,1));
        const i=pos.length/3-1;
        if(j&&k)quad(i-18,i-17,i-1,i);
      }
    }
    for(const side of [-1,1]){
      for(let j=0;j<=20;j++){
        const z=start+j*10,c=canyonBend(z),w=canyonWidth(z);
        const tall=(.69+.19*Math.cos(z*.031+side*4)+.12*Math.sin(z*.112))*(z<200?.48:1);
        for(const [k,offset] of [0,2,4,4.5,7,6,8,9,13,13,15,16,24,240,850].entries()){
          const height=[0,4,6,14,15,17,22,26,27,33,38,43,45,20,1][k]*tall;
          const wobble=1.3*Math.cos(z*.138+k*2+side);
          vertex(c+side*(w+offset+(k?wobble:0)),height,z);
          const i=pos.length/3-1;
          if(j&&k)quad(i-16,i-15,i-1,i);
        }
      }
    }
    function butte(x,y,z,w,h,d,bridge=false){
      const count=w<7?6:12,shape=Array.from({length:count},()=>.88+.17*rand());
      const layers=w<7?[1,.72,.36,0]:bridge?[.87,1,.98,1,.92,.78,0]:[1,.89,.8,.79,.73,.76,.7,.69,.64,.65,.61,.5,0];
      layers.forEach((r,j)=>{
        for(let k=0;k<count;k++){
          const a=k*Math.PI*2/count,scale=r*shape[k]*(.95+.1*rand());
          const p=Math.min(1,j/(layers.length-2));
          vertex(x+w*Math.cos(a)*scale,y+h*p+Math.min(1,p*3)*rand()*.85,z+d*Math.sin(a)*scale);
          const i=pos.length/3-1,prev=k?i-1:i+count-1;
          if(j)quad(prev-count,i-count,prev,i);
        }
      });
      if(bridge){
        const i=pos.length/3-layers.length*count;
        for(let k=2;k<count;k++)idx.push(i,i+k-1,i+k);
      }
    }
    for(const o of landmarks.filter(o=>o.z>=start&&o.z<start+200)){
      if(o.type==='spire')butte(o.x,0,o.z,o.w+2,o.h,o.d);
      else{
        for(const side of [-1,1])butte(o.x+side*46,0,o.z,19,44,17);
        butte(o.x,o.h,o.z,61,12,12,true);
      }
    }
    for(let j=0;j<28;j++){
      const z=start+rand()*200,side=j%2?-1:1,w=6+rand()*25;
      const low=z<270;
      butte(canyonBend(z)+side*(canyonWidth(z)+w+rand()*148),0,z,w,low?rand()*27:27+rand()*53,w*1.2);
    }
    for(let j=0;j<36;j++){
      const z=start+rand()*200,r=.6+rand()*3;
      butte(canyonBend(z)+(j%2?-1:1)*(canyonWidth(z)+1-r),0,z,r*1.6,r*1.7,r);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(shades,3));
    geo.setIndex(idx);
    patches.push([start+100,mesh(scene,geo,terrain,0,0,0)]);
  }

  const glowMat=c=>new T.SpriteMaterial({map:halo,color:c,blending:T.AdditiveBlending,depthWrite:false,transparent:true});
  const gleam=glowMat(0xff9911),shine=glowMat(0x42ffff);
  const shade=new T.MeshBasicMaterial({map:halo,color:0x360e04,transparent:true,opacity:.74,depthWrite:false});
  const shadow=mesh(scene,new T.PlaneGeometry(16,12),shade,0,.17,0);shadow.rotation.x=-Math.PI/2;
  const desertCount=decor.length;
  const stoneGroup=group(canyonBend(792),10,792);
  const fracture=new T.ShaderMaterial({
    uniforms:{grain:{value:noise},lift:{value:0}},
    vertexShader:`varying vec3 p;
    void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:grain+`
      uniform float lift; varying vec3 p;
      void main(){
        vec3 N=normalize(cross(dFdx(p),dFdy(p)));
        vec2 uv=vec2(p.x+p.z*.58,p.y+p.z*.44);
        float f=fb(uv*.63);
        float v=fb(uv*vec2(.56,2.2)+f*.9);
        float crack=1.-smoothstep(.008,.042,abs(f-.45));
        float light=clamp(dot(N,normalize(vec3(.5,1.,.24)))*.56+.52,.24,1.);
        vec3 c=mix(vec3(.39,.116,.061),vec3(1.,.71,.48),v)*(.59+.61*light);
        c*=.92+.17*n(uv*12.);
        c=mix(c,vec3(.124,.047,.019)+lift*vec3(.24,.97,1.12),crack*.87);
        gl_FragColor=vec4(c,1.);
      }`});
  const chunks=[];
  for(let i=0;i<7;i++){
    const a=i*2.4,r=i?11:0;
    const b=mesh(stoneGroup,new T.DodecahedronGeometry(i?10:14,1),fracture,r*Math.cos(a),r*.82*Math.sin(a),1+Math.sin(i)*2);
    b.scale.x=1.24;b.rotation.set(a*.7,a,.25);
    chunks.push([b,b.position.clone()]);
  }
  const corona=new T.Sprite(shine);corona.scale.setScalar(49);stoneGroup.add(corona);corona.position.z=12;
  let city,wingmate,build;
  const shield=mesh(scene,new T.SphereGeometry(5.6,24,16),new T.MeshBasicMaterial({
    color:0x69ebff,wireframe:true,transparent:true,opacity:.21,depthWrite:false}),0,0,0);
  // Beacons at each checkpoint and a luminous jump corridor at the finish.
  for(let z=1050;z<=canyonLength;z+=1050){
    const p=group(canyonBend(z),0,z);decor.push(p);
    const finish=z===canyonLength,w=finish?68:canyonWidth(z)-5;
    for(const side of [-1,1]){
      const post=group(w*side,0,0,p);
      box(post,black,0,8,0,2.7,18,3);
      box(post,iron,0,3,0,4,7,4);
      for(let k=0;k<3;k++)box(post,ice,0,11+k*2,0,2.9,.86,3.3);
      box(post,ice,0,30,0,.47,28,.47);
      const lamp=new T.Sprite(shine);post.add(lamp);lamp.position.y=17;lamp.scale.setScalar(11);
    }
    if(finish){
      for(let j=0;j<5;j++){
        const r=72-j*7;
        mesh(p,new T.TorusGeometry(r,1.65,6,72),black,0,41,j*33);
        mesh(p,new T.TorusGeometry(r,.92,6,72),ice,0,41,j*33-1.36);
      }
    }
  }
  const pickup=master.map(o=>{
    if(!['credit','repair','cache'].includes(o.type))return null;
    const p=group(o.x,o.y,o.z);
    if(o.type==='cache'){
      box(p,iron,0,0,0,7,7,7);
      for(const i of [-1,1]){
        box(p,black,i*2.8,0,0,.87,7.5,7.5);
        box(p,stone,0,2.8*i,0,7.8,.94,7.8);
        box(p,orange,0,0,-3.7,5.3,.56,.31).rotation.z=i*Math.PI/4;
      }
      for(let j=0;j<3;j++)box(p,ice,0,-4-j*.45,0,4-j,.21,3-j*.4);
    }else{
      const repair=o.type==='repair',r=repair?2.5:1.72;
      const lamp=new T.Sprite(repair?shine:gleam);lamp.scale.setScalar(r*5.5);p.add(lamp);
      const medal=group(0,0,0,p);
      if(!repair)mesh(medal,new T.TorusGeometry(r+.15,.16,6,28),iron,0,0,0);
      mesh(medal,new T.TorusGeometry(r,.18,6,28),repair?ice:hot,0,0,0);
      if(repair){
        box(medal,ice,0,0,0,.84,3.3,.6);box(medal,ice,0,0,0,3.3,.84,.61);
      }else{
        box(medal,gold,0,0,0,2.99,.48,2.99,disc).rotation.x=Math.PI/2;
        for(const j of [-1,1]){
          box(medal,hot,.12*j,0,0,1.29,.28,.6).rotation.z=.35;
          box(medal,hot,.43*j,0,0,.23,1.87,.58);
        }
      }
    }
    return p;
  });
  const beams=[],beamColor=lit([0xff3824,0x49ff93,0x36ceff,0xffba29,0xff5023,0x79fffc][craft.guns]);
  const muzzle=hull.barrels;
  const particles=[],spark=lit(0xffad32);
  function burst(o){
    for(let j=0;j<24;j++){
      const m=box(scene,j%2?spark:iron,o.x,o.y,o.z,.3+rand(),.25+rand(),.24+rand());
      particles.push({m,dx:rand()*38-19,dy:rand()*29-7,dz:rand()*25-12,t:0});
    }
  }
  const stars=new T.BufferGeometry(),rays=[];
  for(let i=0;i<340;i++){
    const a=rand()*Math.PI*2,r=4+rand()*45;
    const x=Math.cos(a)*r,y=Math.sin(a)*r,z=rand()*-110;
    rays.push(x,y,z,x,y,z-18);
  }
  stars.setAttribute('position',new T.Float32BufferAttribute(rays,3));
  const trails=new T.LineSegments(stars,new T.LineBasicMaterial({color:0xacf4ff,transparent:true,fog:false}));
  scene.add(trails);
  let lastW=0,lastH=0,heat=0,slowFrames=0,quality=1;
  function draw(s,w,h,t,dt,seat,warp,menu){
    if(!w||!h)return;
    if(dt>.036&&!menu)slowFrames++;else slowFrames=Math.max(0,slowFrames-1);
    if(slowFrames>18&&quality>.58){quality*=.76;slowFrames=0;lastW=0}
    if(lastW!==w||lastH!==h){
      engine.setPixelRatio(Math.min(1.65,window.devicePixelRatio||1,1360/Math.max(w,h))*quality);
      engine.setSize(w,h,false);lastW=w;lastH=h;
    }
    const aspect=w/h,portrait=aspect<.91,roll=reduced.matches?0:s.roll;
    heat+=((s.boosting?1:0)-heat)*(1-Math.exp(-6*dt));
    const yaw=-s.yaw;
    rig.position.set(s.x,s.y+.116*Math.sin(3*t)+warp*46,-s.z-warp*warp*120);
    rig.rotation.set(s.vy*.011+warp*.64,yaw-(s.mode==='free'?0:s.vx*.005),s.bank+roll,'YXZ');
    rig.visible=!seat;
    hull.thrust(t,.35+.65*Math.min(1,heat+warp));
    if(s.city&&!city)city=cityScene(T,scene,{group,mesh,box,lit,black,ice,orange,shine,gleam,disc});
    if(city)city.root.visible=s.city;
    sky.visible=!s.city;
    scene.fog.color.set(s.city?0x7a567e:fog);
    stoneGroup.visible=!s.city&&s.mode==='mission'&&s.z>450&&s.z<875;
    if(stoneGroup.visible){
      const p=s.lift,k=clamp((p-.19)/.81,0,1);
      const rumble=reduced.matches?0:p*(1-k)*2;
      stoneGroup.position.y=10+54*k*k*(3-2*k)+rumble*Math.sin(t*28);
      stoneGroup.rotation.z=.18*k+.045*rumble*Math.sin(t*33);
      chunks.forEach(([b,base],i)=>{b.position.copy(base).multiplyScalar(1+.32*k);b.position.x+=rumble*Math.sin(t*24+i)});
      fracture.uniforms.lift.value=Math.min(1,p*2);corona.visible=p>0;
    }
    if(s.wing!==build){
      if(wingmate){
        scene.remove(wingmate.mesh);
        wingmate.mesh.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose()});
      }
      build=s.wing;wingmate=build?flightHull(T,build,null):null;
      if(wingmate)scene.add(wingmate.mesh);
    }
    if(wingmate){
      wingmate.mesh.position.set(s.x+9-s.vx*.05,s.y+3+Math.sin(t*1.6),-s.z-18+Math.sin(t*.72)*4);
      wingmate.mesh.rotation.z=s.bank*.75;wingmate.thrust(t,.55);
    }
    shield.visible=s.protection>0&&!seat;
    shield.position.copy(rig.position);
    shadow.position.set(s.x-s.y*.26,.15,-s.z+s.y*.2);shadow.visible=!warp&&!s.city;
    const dist=seat?0:menu?(portrait?20:14):portrait?24:16;
    const swing=menu?(portrait?-.16:-.55):0;
    camera.position.set(s.x+Math.sin(yaw+swing)*dist,s.y+(seat?.4:menu?5.1:portrait?8:5.7)+warp*27,-s.z+Math.cos(yaw+swing)*dist);
    const aim=seat?-.028:menu?(portrait?-.51:-.21):portrait?-.21:-.172;
    if(!seat&&!menu)camera.position.x-=s.mode==='free'?0:s.vx*.089;
    camera.rotation.set(aim+s.vy*.0026+warp*.62,yaw+swing+(menu&&!portrait?.43:0),s.bank*(seat?.45:.075),'YXZ');
    camera.fov=(portrait?73:61)+heat*8+warp*13;camera.aspect=aspect;camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
    if(s.city)city.draw(s,t,camera,menu);
    for(const [z,p] of patches)p.visible=!s.city&&Math.abs(z-s.z)<840;
    for(const [i,p] of decor.entries())p.visible=(!s.city||i>=desertCount)&&Math.abs(p.position.z+s.z)<500;
    for(const [j,p] of pickup.entries()){
      if(!p)continue;
      const o=s.course[j];
      p.visible=!o.done&&Math.abs(o.z-s.z)<360;
      if(!p.visible)continue;
      p.position.y=o.y+.28*Math.sin(t*2+j);
      if(o.type!=='cache')p.children[1].rotation.y=.64*Math.sin(2*t+j*.4);
    }
    let count=0;
    for(const b of s.bolts){
      const fade=clamp(b.left/180,0,1),d=b.speed;
      for(let j=0;j<2;j++){
        const m=beams[count]||=box(scene,beamColor,0,0,0,.23,.23,d*.043);
        const v=muzzle[j?muzzle.length-1:0];
        m.visible=true;m.position.set(b.x+(v?.x||0)*fade,b.y+(v?.y||0)*fade,-b.z);
        m.rotation.set(Math.atan(b.dy),-Math.atan2(b.dx,b.dz),0,'YXZ');count++;
      }
    }
    for(let i=count;i<beams.length;i++)beams[i].visible=false;
    for(let j=particles.length-1;j>=0;j--){
      const f=particles[j];f.t+=dt;
      f.m.position.addScaledVector(new T.Vector3(f.dx,f.dy-25*f.t,f.dz),dt);
      f.m.rotation.y+=dt*9;
      if(f.t>1.4){scene.remove(f.m);particles.splice(j,1)}
    }
    trails.visible=!reduced.matches&&(heat>.1||warp>.05);
    if(trails.visible){
      trails.position.copy(camera.position);
      trails.rotation.copy(camera.rotation);trails.translateZ((t*82)%24);
      trails.material.opacity=Math.min(1,.19*heat+warp);
    }
    engine.render(scene,camera);
  }
  function dispose(){
    engine.resetState();
    scene.traverse(m=>{
      m.geometry?.dispose();m.material?.map?.dispose();m.material?.bumpMap?.dispose();m.material?.dispose();
    });
    noise.dispose();scene.environment?.dispose();engine.dispose();
  }
  return {draw,burst,dispose};
}
