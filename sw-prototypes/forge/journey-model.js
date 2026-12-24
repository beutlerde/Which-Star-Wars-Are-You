// A six-unit square shared by the scene and its keyboard-accessible hit areas.
const beaconSites=[[-1.87,-.7],[0,.62],[1.87,-.7]];
const rockSites=[[-1.32,-.96],[0,-1.22],[1.32,-.96]];
const trainingSites=[[-1.86,1.28],[1.74,1.18],[-.97,1.78],[1.92,.54],[0,1.54]];

function createJourneyStage(canvas){
  const T=THREE,tau=Math.PI*2;
  const ctx=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  const engine=ctx&&new T.WebGLRenderer({canvas,context:ctx,alpha:true,antialias:true});
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-3,3,3,-3,.1,100);
  cam.position.z=28;
  const root=new T.Group();
  scene.add(root);
  let kind='',state,frame,timer,tick,start=0,unit,width,height;
  function cue(){
    if(kind&&!frame)frame=requestAnimationFrame(draw);
  }
  function draw(now){
    frame=0;
    if(!kind||document.hidden||!canvas.clientWidth)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(w!==width||h!==height){
      width=w;height=h;unit=Math.min(w,h)/6;
      $('targets').style.width=$('targets').style.height=6*unit+'px';
      cam.right=w/(2*unit);cam.top=h/(2*unit);
      cam.left=-cam.right;cam.bottom=-cam.top;cam.updateProjectionMatrix();
      if(engine){
        engine.setPixelRatio(Math.min(devicePixelRatio,1.8,1400/Math.max(w,h)));
        engine.setSize(w,h,false);
      }else{canvas.width=w*2;canvas.height=h*2}
    }
    const t=reduced.matches?0:Math.max(0,now-start)*.001;
    const zoom=!state.close?1:kind==='jedi'?1.92:state.crew===1?1.52:state.crew===6?1.48:1.79;
    const center=!state.close?0:kind==='jedi'?1.18:state.crew===1?.354:state.crew===6?.793:1.04;
    if(cam.zoom!==zoom||cam.position.y!==center){
      cam.zoom=zoom;cam.position.y=center;cam.updateProjectionMatrix();
    }
    if(engine){tick(t);engine.render(scene,cam)}
    else flat(t);
    clearTimeout(timer);
    if(!reduced.matches)timer=setTimeout(cue,32);
  }
  function stop(){
    clearTimeout(timer);cancelAnimationFrame(frame);frame=0;kind='';
    root.traverse(m=>{if(m.isMesh||m.isLineSegments||m.isPoints)m.geometry.dispose();m.material?.dispose()});
    root.clear();root.rotation.set(0,0,0);
  }
  function show(next,data){
    stop();kind=next;state=data;start=performance.now();
    if(engine){
      const animations=[];
      const add=fn=>animations.push(fn);
      if(next==='sky'||next==='arrival')planet(add);
      else{
        dust(add);
        if(next==='courage')beacons(add);
        if(next==='compassion'||next==='scouts')rescue(add);
        if(next==='balance')balance(add);
        if(next==='depot'){
          const id=state.crew,rig=group(root),base=group(rig);
          base.position.y=id===1?-1.55:-2.24;
          base.scale.setScalar(id===1?1.18:id===6?1.398:1);
          const pose=id===1||id===6?forceFriend(T,base,id===1):helmetFriend(T,base,id);
          const light=flare(root,ice,0,base.position.y,-.69,4,.48);
          light.scale.y=.61;
          oval(root,new T.MeshBasicMaterial({color:0x031423,transparent:true,opacity:.72}),0,base.position.y,-.4,1.06,.135,.28);
          add(t=>{
            rig.rotation.set(.19*state.tilt,state.yaw-.19,0);
            pose(t);
          });
        }
        if(next==='jedi'||next==='handstand')add(makeJedi(T,root,flare,state));
        if(next==='wisdom')dial(add);
        if(next==='reveal')reveal(add);
        if(next==='training')remote(add);
        if(next==='oath'||next==='holocron')holocron(add);
      }
      tick=t=>animations.forEach(fn=>fn(t));
    }
    cue();
  }
  new ResizeObserver(cue).observe(canvas);
  document.addEventListener('visibilitychange',cue);
  reduced.addEventListener('change',cue);

  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
  }
  function mesh(g,geo,color,x=0,y=0,z=0,shine=32){
    const material=color.isMaterial?color:new T.MeshPhongMaterial({color,shininess:shine,specular:shine>40?0xbbd6ef:0x50657a});
    const obj=new T.Mesh(geo,material);
    obj.position.set(x,y,z);g.add(obj);return obj;
  }
  const basic=color=>new T.MeshBasicMaterial({color});
  function oval(g,col,x,y,z,a,b=a,c=a,shine){
    const m=mesh(g,new T.SphereGeometry(1,32,22),col,x,y,z,shine);m.scale.set(a,b,c);return m;
  }
  function band(g,col,r,wire,z=0){
    return mesh(g,new T.TorusGeometry(r,wire,10,96),col,0,0,z,66);
  }
  function block(g,col,x,y,z,w,h,d){
    return mesh(g,new T.BoxGeometry(w,h,d),col,x,y,z,66);
  }
  function edges(g,obj,color,opacity){
    const e=new T.LineSegments(new T.EdgesGeometry(obj.geometry,2),new T.LineBasicMaterial({color,transparent:true,opacity}));
    e.position.copy(obj.position);g.add(e);
  }
  const resources=new Map();
  function surface(i){
    if(!resources.has(i)){
      const map=new T.TextureLoader().load(asset('art/orbit-'+i+'.webp'),cue);
      map.wrapS=T.RepeatWrapping;
      resources.set(i,map);
      if(resources.size>6){
        const id=[...resources.keys()].find(id=>id!==20&&id!==i);
        resources.get(id).dispose();resources.delete(id);
      }
    }
    return resources.get(i);
  }
  const disc=document.createElement('canvas');disc.width=disc.height=128;
  const b=disc.getContext('2d'),grad=b.createRadialGradient(64,64,0,64,64,64);
  for(const [stop,alpha] of [[0,1],[.08,.81],[.22,.47],[.48,.17],[.8,.039],[1,0]])grad.addColorStop(stop,'rgba(255,255,255,'+alpha+')');
  b.fillStyle=grad;b.fillRect(0,0,128,128);
  const bloom=new T.CanvasTexture(disc);
  function flare(g,col,x,y,z,size,strength=.9){
    const m=new T.Sprite(new T.SpriteMaterial({map:bloom,color:col,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:strength}));
    m.position.set(x,y,z);m.scale.set(size,size,1);g.add(m);return m;
  }
  const gold=0xe8ad57,brass=0xa46931,ink=0x101c2d,steel=0x526d89,ice=0x80efff;
  scene.add(new T.HemisphereLight(0xe1f6ff,0x5b8ab3,1.17));
  function lamp(x,y,z,tint,power){
    const l=new T.DirectionalLight(tint,power);l.position.set(x,y,z);scene.add(l);
  }
  lamp(-5,7,4,0xffe2b2,2.3);lamp(3,4,-5,0x8ceaff,3.7);lamp(2,-2,3,0x8bcaff,1.08);

  function planet(add){
    const i=state.world,color=journeyWorlds[i][2],arrival=kind==='arrival';
    const system=group(root),orb=group(system),size=arrival?.61:i===9?1.56:2.26;
    const air=[.19,.7,.16,.61,.56,.28,.49,.99,.6,.21,.34,.14,.83,.96,.52,.26,.16,.61,.62,.36][i];
    const mat=new T.ShaderMaterial({
      uniforms:{ground:{value:surface(i)},clouds:{value:surface(20)},time:{value:0},air:{value:air},
        emissive:{value:i===2||i===5?1:0},tint:{value:new T.Color(color).convertLinearToSRGB()}},
      vertexShader:`varying vec2 tex; varying vec3 n;
        void main(){tex=uv;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform sampler2D ground, clouds;uniform float time, air, emissive;uniform vec3 tint;
        varying vec2 tex; varying vec3 n;
        void main(){
          vec3 norm=normalize(n);
          vec3 land=texture2D(ground,tex).rgb;
          float cloud=texture2D(clouds,tex+vec2(time*.006,0.)).r;
          float sun=dot(norm,normalize(vec3(-.72,.56,.48)));
          float light=smoothstep(-.24,.83,sun);
          float rim=pow(max(0.,1.-norm.z),3.);
          vec3 col=mix(land,vec3(.97,.98,1.),cloud*air*.78)*(.085+1.02*light);
          col+=land*emissive*(1.-light)*smoothstep(.53,.81,land.r);
          col+=vec3(.008,.026,.068)+mix(vec3(.29,.61,1.),tint,.42)*rim*(.53+light);
          col+=vec3(.65,.87,1.)*pow(rim,3.)*(.36+light);
          gl_FragColor=vec4(col,1.);
        }`
    });
    mesh(orb,new T.SphereGeometry(size,96,64),mat);
    flare(system,color,0,0,-2.4,size*2.95,.69);
    flare(system,0x9dcfff,-size*.68,size*.64,-.4,size*1.33,.93);
    if(i===9){
      const belt=group(system);belt.scale.setScalar(size/1.56);belt.rotation.set(1.25,0,0);system.rotation.z=.35;
      for(let j=0;j<18;j++){
        const r=1.87+j*.053;
        const m=new T.MeshBasicMaterial({color:j%4===0?0xffd29e:0xc48967,transparent:true,opacity:.32+.22*Math.sin(j*13),side:T.DoubleSide});
        mesh(belt,new T.RingGeometry(r,r+.046,150),m);
      }
    }
    const moon=mesh(system,new T.IcosahedronGeometry(.235,3),0x958b87);
    const design=state.custom||newStarship(state.ship);
    const custom=!arrival?assembleStarship(T,design,null,true):null;
    const craft=arrival?group(root):custom?.ship||buildShip(T,state.ship,flare);
    if(custom){
      const glow=shipColors(design)[3];
      for(const [engine,x,y,z,r] of custom.motors)flare(engine,glow,x,y,z,r*3,.88);
    }
    root.add(craft);
    const projection=group(root);
    if(arrival){
      // A miniature planetary hologram above the landing pad.
      mat.transparent=true;
      mat.fragmentShader=mat.fragmentShader.replace('vec4(col,1.)','vec4(col+vec3(.08,.19,.24),.79+.19*cos(gl_FragCoord.y*1.91))');
      mesh(projection,new T.CylinderGeometry(.66,.29,1.28,36,1,true),new T.ShaderMaterial({
        transparent:true,depthWrite:false,blending:T.AdditiveBlending,
        vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.34,.87,1.,(.23+.081*sin(v.x*340.))*(1.-v.y));}`
      }),0,-1.81,-.02);
      flare(projection,ice,0,-2.45,.2,2.45,1.26).scale.y=.35;
      moon.visible=craft.visible=false;
      if(templeFor(i).local){
        projection.add(system);projection.scale.setScalar(.74);projection.position.set(1.692,-.792,0);
      }
      for(let j=0;j<3;j++)band(system,j===1?gold:steel,size+.074+j*.029,.008,-2);
      for(let j=0;j<12;j++){
        const node=group(system);node.rotation.z=j*tau/12;
        block(node,basic(j%3?0xffd196:ice),0,size+.11,-1,.021,j%3?.053:.097,.025);
      }
    }
    add(t=>{
      const m=.39+t*.126;
      mat.uniforms.time.value=t;
      orb.rotation.set(state.tilt,t*.081+state.yaw-.58,-.136,'ZXY');
      moon.position.set(-size*1.4*Math.cos(m),size*.77*Math.sin(m+.47),size*1.4*Math.sin(m));
      // Bank in the foreground, head for the horizon, then drop through
      // the atmosphere with the pilot on landing.
      const fly=state.flight,phase=t*.42,side=Math.sin(phase-1.06);
      const id=state.custom?.hull??state.ship;
      const facing=shipPose(id).yaw;
      craft.position.set((Math.min(4.3,cam.right-1.23)*side)*(1-fly)+fly*1.27,
        (-1.653-.271*Math.cos(phase*2))*(1-fly)+.79*fly,4.8);
      craft.rotation.set(shipPose(id).pitch+.123*Math.sin(phase*1.5),facing+.37*Math.sin(phase)+fly*2.15,
        .085-.179*Math.cos(phase*2)+.316*fly,'ZXY');
      craft.scale.setScalar((.475+.038*Math.sin(phase*2))*(1-fly*fly));
      system.scale.setScalar(1+state.flight**3*6);
      system.position.y=arrival?-.99+.053*Math.sin(t*1.91):-(state.flight**3)*1.28;
    });
  }
  function dust(add){
    const pts=[];
    for(let j=0;j<175;j++)pts.push(Math.sin(253*j)*10,Math.sin(48*j)*4,Math.sin(157*j)*1.54);
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    const cloud=new T.Points(geo,new T.PointsMaterial({color:ice,size:2.1,sizeAttenuation:false,transparent:true,opacity:.68}));
    root.add(cloud);
    add(t=>{cloud.rotation.z=t*.026;cloud.position.y=.35*Math.sin(t*.44)});
  }
  // Stagger the fractures between rings of a double-terminated crystal.
  function gem(g,tint,height,x=0,y=0,z=0,crystal=-1){
    const stone=group(g,x,y,z),pts=[],rgb=[],color=new T.Color(tint);
    const levels=[[-1,0],[-.53,.287],[.018,.31],[.58,.237],[1,0]];
    const nodes=levels.map(([y,r],j)=>Array.from({length:7},(_,i)=>{
      const a=i*tau/7+j*.28;
      return [r*Math.cos(a)+.061*y,y+.41*r*Math.sin(i*5+j),r*Math.sin(a)];
    }));
    function facet(a,b,c,num){
      pts.push(...a,...b,...c);
      const f=.5+.5*Math.sin(num*192.1);
      const hue=color.clone().multiplyScalar(.14+f*1.46).lerp(new T.Color(0xf1ffff),Math.pow(f,7)*.66);
      for(const v of [.67,1,1.46])rgb.push(hue.r*v,hue.g*v,hue.b*v);
    }
    for(let j=0;j<4;j++)for(let i=0;i<7;i++){
      const n=(i+1)%7,lo=nodes[j],hi=nodes[j+1];
      if(j)facet(lo[i],hi[i],lo[n],i+j*17);
      if(j<3)facet(lo[n],hi[i],hi[n],i+j*21+7);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geometry.computeVertexNormals();
    // View-dependent internal reflections. Each cut has a different optical
    // path into the core, so the highlights move as the crystal turns.
    const stops=crystal<0?[tint]:darkCore(crystal)?['#dceaff','#514689','#19132b','#b0bdff']:crystals[crystal].slice(2);
    const ramp=Array.from({length:7},(_,i)=>new T.Color(stops[Math.min(stops.length-1,i)]).convertLinearToSRGB());
    const material=new T.ShaderMaterial({
      side:T.DoubleSide,vertexColors:true,
      uniforms:{ramp:{value:ramp},span:{value:stops.length-1}},
      vertexShader:`varying vec3 p,n,f;
        void main(){
          p=position;n=normalize(normalMatrix*normal);f=color;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec3 p,n,f;uniform vec3 ramp[7];uniform float span;
        float fold(float x){return abs(fract(x)-.5)*2.;}
        void main(){
          float k=clamp(.5+p.y*.59,0.,1.)*span;
          vec3 pigment=mix(ramp[int(k)],ramp[min(int(k)+1,6)],fract(k));
          vec3 normal=normalize(n);
          vec3 r=refract(vec3(0.,0.,-1.),normal,.62);
          vec3 q=p*vec3(1.68,.88,1.73)+r*.56+f*.077;
          float a=fold(dot(q,vec3(2.51,2.84,1.21)));
          float b=fold(dot(q,vec3(1.63,-2.81,-1.03)));
          float c=fold(dot(q,vec3(2.39,.54,-2.78)));
          float caustic=pow(a,18.)*.56+pow(b,26.)*.44+pow(c,19.)*.25;
          float rim=pow(1.-abs(normal.z),2.);
          float hot=pow(max(a*b,c*b),4.);
          float intensity=.46+dot(f,vec3(.27))*.47+.27*c+.21*a;
          vec3 glass=pigment*intensity+pow(pigment,vec3(.49))*(caustic+rim);
          glass+=vec3(1.,.96,1.)*(hot+caustic*.29+.22*rim+pow(a*b*c,1.74));
          gl_FragColor=vec4(glass,1.);
        }`
    });
    const m=mesh(stone,geometry,material);
    edges(stone,m,0xdbffff,.25);
    flare(stone,tint,0,0,-.11,2.36,.86);
    for(const [u,v,w] of [[.11,.38,.29],[-.17,-.21,.27],[.03,-.69,-.16]]){
      flare(stone,0xf2ffff,u,v,w,.56);
      flare(stone,0xffffff,u,v,w,.92,1.32).scale.y=.034;
    }
    stone.scale.setScalar(height/2);return stone;
  }
  function plinth(g,y,r){
    const base=group(g,0,y);base.rotation.x=.23;
    for(const [h,a,b,c,tint] of [[0,.91,1,.17,ink],[.11,.88,.9,.043,gold],[.22,.73,.82,.18,steel],[.36,.8,.78,.08,brass],[.42,.67,.7,.06,ink]]){
      mesh(base,new T.CylinderGeometry(r*a,r*b,r*c,32),tint,0,h*r,0,52);
    }
    for(let j=0;j<12;j++){
      const rail=group(base);rail.rotation.y=j*tau/12;
      block(rail,gold,0,.235*r,r*.796,.05*r,.18*r,.05*r);
    }
  }
  function beacons(add){
    beaconSites.forEach(([x,y],i)=>{
      const g=group(root,x,y),col=palette[state.colors[i]];
      plinth(g,-.97,.83);
      const stone=gem(g,col,1.38,0,0,0,state.colors[i]);
      const glow=flare(g,col,0,-.61,.04,1.89);
      const halo=band(g,gold,.8,.016,-.31);halo.scale.y=1.13;
      add(t=>{
        const lit=state.bits[i];
        stone.rotation.y=t*.79+i;stone.position.y=.072*Math.sin(t*2.1+i)+(lit?.21:0);
        glow.material.opacity=lit?1.84:.18;halo.material.color.set(lit?col:gold);
        stone.scale.setScalar(lit?.86:.65);
      });
    });
  }
  function rescue(add){
    const scout=createCaveScout(T,root,flare,state.scout);
    if(kind==='scouts'){
      add(t=>{
        root.rotation.set(0,state.yaw,0);
        scout(t,3,4,t,reduced.matches);
      });
      return;
    }
    add(t=>{
      const elapsed=at=>at&&!reduced.matches?t-(at-start)*.001:Infinity;
      scout(t,state.bits.filter(Boolean).length,elapsed(Math.max(...state.bits)),elapsed(state.waveAt),reduced.matches);
    });
    rockSites.forEach(([x,y],i)=>{
      const rock=group(root,x,y,1.84);
      const stone=new T.IcosahedronGeometry(.913,1),v=stone.attributes.position;
      for(let j=0;j<v.count;j++){
        const a=v.getX(j),b=v.getY(j),c=v.getZ(j);
        const f=1+.069*Math.sin(a*9+b*7+c*5+i*2);
        v.setXYZ(j,(a+.067*b)*f,b*f*.947,c*f);
      }
      stone.computeVertexNormals();
      const m=mesh(rock,stone,new T.MeshPhongMaterial({color:0x374c6a,flatShading:true}));
      edges(rock,m,0x7793a7,.139);
      const mark=gem(rock,ice,.58,0,.05,.931);
      const glow=flare(rock,ice,0,.05,1,.98,.56);
      const halo=flare(rock,ice,0,0,-.92,3.86,.5);
      const grains=Array.from({length:15},(_,n)=>oval(rock,n%2?basic(ice):m.material,0,0,0,.014+(n%4)*.011));
      add(t=>{
        const lift=state.lifting?.i===i?state.lifting.pose:null;
        const [dx,dy]=rockShake(t,i);
        rock.visible=!state.bits[i]&&(lift?.alpha??1)>0;
        rock.position.set(x+dx+(lift?.x||0),y+dy+(lift?.y||0),1.84);
        rock.rotation.z=(lift?.roll||0)+dx*.84;
        const power=lift?.glow||0;
        glow.scale.setScalar(1+power*.94);halo.material.opacity=power*.94;
        m.material.emissive.setHex(0x1f6692).multiplyScalar(power*.49);
        if(lift?.alpha<1){
          rock.traverse(part=>{
            if(part.material){part.material.transparent=true;part.material.opacity=lift.alpha}
          });
        }
        grains.forEach((g,n)=>{
          g.visible=power>0&&!reduced.matches;
          if(!g.visible)return;
          const a=t*.85+n*2.4,r=1.06+.12*Math.sin(n+t*3);
          g.position.set(Math.cos(a)*r,Math.sin(a)*r,.32*Math.sin(a*3));
          g.scale.setScalar(power*(.012+n%4*.012));
        });
        mark.rotation.y=t;
      });
    });
  }
  function rockShake(t,i){
    if(reduced.matches)return [0,0];
    const picked=state.rockIndex===i;
    const force=state.rockPulse?1-progress(t,state.rockPulse,.67):0;
    const jitter=force*(picked?.129:.027)+(state.charging?.02:.003);
    return [Math.sin(64*t+i)*jitter,Math.sin(47*t+2*i)*jitter*.74];
  }
  function balance(add){
    const rock=group(root),rings=group(root);
    const surface=mesh(rock,new T.DodecahedronGeometry(.921,1),new T.MeshPhongMaterial({color:0x46566c,flatShading:true}));
    edges(rock,surface,0x719daa,.48);
    gem(rock,ice,.675,0,0,.891);
    const halo=flare(rock,ice,0,0,1.04,1.7);
    for(const s of [-1,1]){
      const strip=band(rings,ice,1.564,.032);
      strip.position.y=s*(state.band||.78);strip.scale.y=.119;
      for(let i=0;i<5;i++)block(rings,brass,s*1.64,-.4+.2*i,0,.118,.035,.041);
    }
    add(t=>{
      const y=state.height??-1.77;
      rock.position.set(.026*Math.sin(t*29),y+.035*Math.cos(t*23),.23);
      rock.rotation.z=.124*Math.sin(t*3);
      halo.material.color.set(Math.abs(y)<=state.band?0x7cffbe:gold);
      for(const m of rings.children)if(m.geometry.type==='TorusGeometry')m.material.color.copy(halo.material.color);
    });
  }
  function progress(time,at,len){
    if(!at)return 0;
    if(reduced.matches)return 1;
    const u=clamp((time-(at-start)*.001)/len,0,1);
    return u*u*(3-2*u);
  }
  function dial(add){
    const base=group(root);
    mesh(base,new T.CylinderGeometry(2.35,2.41,.24,80),ink,0,0,-.26).rotation.x=Math.PI/2;
    band(base,gold,2.33,.059);
    for(let j=0;j<60;j++){
      const g=group(base);g.rotation.z=j*tau/60;
      block(g,j%5?steel:gold,0,2.225,0,j%5?.028:.06,j%5?.07:.123,.027);
    }
    gem(base,ice,.96,0,0,.17);
    mesh(base,new T.ConeGeometry(.166,.274,4),basic(0xffedb2),0,2.64,0).rotation.z=Math.PI;
    [.817,1.381,1.945].forEach((r,i)=>{
      const ring=group(base);
      band(ring,steel,r,.227);band(ring,brass,r-.206,.029,.1);band(ring,gold,r+.213,.029,.1);
      for(let j=1;j<12;j++){
        const face=group(ring);face.rotation.z=j*tau/12;
        block(face,ink,0,r,.22,.066,.276,.034);
        block(face,j%3?brass:gold,.064,r,.22,.022,.156,.049);
      }
      const gem=mesh(ring,new T.OctahedronGeometry(.249),basic(0xffcd58),0,r,.236);
      const light=flare(ring,gold,0,r,.51,1);
      add(t=>{
        const done=state.rings[i]%state.stops===0;
        ring.rotation.z=-(state.rings[i]-(state.bits[i]?1-progress(t,state.bits[i],.225):0))*tau/state.stops;
        gem.material.color.set(done?ice:0xffc248);
        light.material.color.set(done?ice:gold);light.material.opacity=1.6+.28*Math.sin(t*3);
      });
    });
  }
  function reveal(add){
    const id=state.crystal,tint=palette[id],shards=group(root,-1.45,-.35,-1);
    // The small cluster stays fixed at the wall as the chosen shard moves forward.
    for(let i=-3;i<=3;i++){
      const m=gem(shards,i%2?0x4985ad:0x83dbfa,.52+.25*Math.cos(3*i),i*.16,-.102*i*i*.35,0);
      m.rotation.z=-i*.27;
    }
    const stone=gem(root,tint,2,0,0,0,id);
    const pulse=flare(root,tint,-1.45,-.35,.7,3.73);
    const embers=[];
    for(let i=0;i<23;i++)embers.push(mesh(root,new T.OctahedronGeometry(.017+i%3*.021),basic(i%2?tint:0xf9ffff)));
    add(t=>{
      const u=reduced.matches?1:clamp((t-.89)/1.86,0,1),f=u*u*(3-2*u);
      const wall=-cam.right*.81;
      pulse.position.x=shards.position.x=wall;
      stone.position.set(wall*(1-f),-.15+.64*Math.sin(f*3.14)+.12*Math.sin(t*1.93),5*f);
      stone.rotation.set(.07*Math.sin(t),t*.96+f*2.79,.36+.07*Math.sin(t));
      stone.scale.setScalar(.41+1.69*f);
      pulse.material.opacity=(1-f)*(.4+Math.min(t*2.2,2.5));
      embers.forEach((e,j)=>{
        const k=j*29.41+t*.41,r=(.66+.72*Math.sin(j*12.3))*3.56*f;
        e.position.set(stone.position.x+r*Math.cos(k),stone.position.y+r*Math.sin(k),stone.position.z-.61);
        e.scale.setScalar(f*(.73+.49*Math.cos(t*4+j)));
      });
    });
  }
  function remote(add){
    const drone=group(root),lenses=[];
    oval(drone,0xcbd7db,0,0,0,.51,.51,.51,61);
    band(drone,ink,.488,.057).rotation.x=1.33;
    for(let j=0;j<6;j++){
      const g=group(drone);g.rotation.y=j*tau/6;
      oval(g,ink,0,0,.44,.215,.215,.114);band(g,gold,.144,.026,.54);
      lenses.push(oval(g,basic(0xff8851),0,0,.546,.117,.117,.043),flare(g,0xff6633,0,0,.56,.76));
    }
    const rim=band(drone,ice,.674,.014);
    const pulse=group(root);
    const flash=flare(pulse,0xff8449,0,0,0,1.25,1.4);
    const laser=mesh(pulse,new T.CapsuleGeometry(.044,.29,4,10),basic(0xffe6cb));
    for(let i=0;i<12;i++){
      const node=group(drone);node.rotation.y=tau*i/12;
      block(node,steel,0,.253,.411,.113,.092,.041);
      block(node,brass,0,-.268,.411,.096,.072,.035);
    }
    const spark=group(root);
    flare(spark,0xffc863,0,0,0,2.28,1.5);
    const bolt=mesh(spark,new T.CapsuleGeometry(.042,.45,4,8),basic(0xffeba1));
    const tail=flare(spark,0xff7939,0,0,0,1.6,1.42);
    add(t=>{
      drone.visible=!!state.remote;spark.visible=pulse.visible=false;
      if(!state.remote)return;
      const [x,y]=state.remote;
      const color=state.decoy?0x45e3ff:0xff4832;
      for(const lamp of lenses)lamp.material.color.set(color);
      rim.material.color.set(color);
      pulse.visible=state.charge>0&&!state.strike;
      const v=state.charge;
      flash.material.color.set(color);
      pulse.position.set(x*(1-v*.73),y-v*(y+1.05),.53);
      laser.rotation.z=-Math.atan2(x,y+1.05);
      pulse.scale.setScalar(.64+.73*v);
      const f=progress(t,state.strike,.332);
      spark.visible=!!state.strike&&!reduced.matches;
      spark.position.set(x,y,.91);
      const sign=x>0?1:-1;
      bolt.position.set(sign*3.3*f*f,-f*1.5,0);
      bolt.rotation.z=sign*1.11;
      tail.position.copy(bolt.position);
      drone.position.set(x,y+.077*Math.sin(t*3),0);
      drone.rotation.set(.13*Math.sin(t),.25*Math.cos(t),.22*Math.sin(t));

    });
  }
  function holocron(add){
    const cube=group(root),color=palette[state.crystal];
    block(cube,ink,0,0,0,2.19,2.19,2.19);
    for(let j=0;j<6;j++){
      const side=group(cube);
      if(j<4)side.rotation.y=j*tau/4;else side.rotation.x=j===4?tau/4:-tau/4;
      block(side,0x164861,0,0,1.105,2.08,2.08,.042);
      for(let k=0;k<4;k++){
        const g=group(side);g.rotation.z=k*tau/4;
        block(g,gold,0,1.055,1.143,2.164,.101,.094);
        block(g,basic(color),0,.919,1.128,1.83,.025,.023);
        block(g,brass,0,.768,1.143,.84,.116,.06);
        block(g,gold,.67,.67,1.152,.877,.08,.092).rotation.z=.785;
        block(g,basic(ice),.84,.84,1.161,.078,.078,.055);
        for(let i=0;i<5;i++)block(g,basic(ice),.135*(i-2),.771,1.179,.042,i%2?.041:.085,.013);
      }
      band(side,gold,.572,.041,1.147);
      band(side,basic(color),.47,.025,1.147);
      mesh(side,new T.OctahedronGeometry(.384),basic(color),0,0,1.149);
      flare(side,color,0,0,1.387,1.94);
    }
    add(t=>{cube.rotation.set(.39+state.tilt,t*.38+.71+state.yaw,.026);cube.position.y=.09*Math.sin(t*1.62)});
  }
  // Keep all the hit areas and puzzle states playable on devices without WebGL.
  const images=new Map();
  function flat(t){
    const c=canvas.getContext('2d');
    c.setTransform(2*unit,0,0,2*unit,width,height);
    c.clearRect(-cam.right,-cam.top,2*cam.right,2*cam.top);
    if(state.close){c.scale(cam.zoom,cam.zoom);c.translate(0,cam.position.y)}
    c.lineWidth=.043;c.strokeStyle='#f5ca7e';c.shadowColor='#85edff';c.shadowBlur=10;
    function circle(x,y,r,fill){
      c.beginPath();c.arc(x,y,r,0,tau);
      if(fill){c.fillStyle=fill;c.fill()}
      c.stroke();
    }
    function diamond(x,y,r,fill){
      c.beginPath();c.moveTo(x,y-r);c.lineTo(x+.43*r,y);c.lineTo(x,y+r);c.lineTo(x-.43*r,y);c.closePath();
      c.fillStyle=fill;c.fill();c.stroke();
    }
    if(kind==='sky'||kind==='arrival'||kind==='reveal'){
      const reveal=kind==='reveal',key=reveal?'gem'+state.crystal:state.world;
      if(!images.has(key)){
        const img=new Image();images.set(key,img);img.onload=cue;
        if(reveal)crystalSprite(state.crystal).then(src=>img.src=src).catch(()=>img.src=asset('art/kyber-5.webp'));
        else img.src=asset('art/world-'+state.world+'.webp');
      }
      const img=images.get(key);
      const f=reduced.matches?1:clamp((t-.85)/1.83,0,1);
      const r=reveal?.42+1.95*f:(kind==='sky'?2.4:.88)*(1+state.flight**3*6);
      c.save();
      if(reveal)c.translate((f-1)*1.45,0);
      if(kind==='arrival'){if(templeFor(state.world).local){c.translate(1.69,1.59);c.scale(.74,.74)}else c.translate(0,1.03)}
      c.rotate(reveal?.11*Math.sin(t):state.yaw);
      if(img.naturalWidth)c.drawImage(img,-r,-r,2*r,2*r);
      c.restore();
      if(kind==='sky'){
        const file=state.custom?shipPicture(state.custom):asset('art/ship-'+flightDeck[state.ship][1]+'.webp');
        if(!images.has(file)){
          const ship=new Image();ship.onload=cue;ship.src=file;images.set(file,ship);
        }
        const ship=images.get(file);
        if(ship.naturalWidth)c.drawImage(ship,-1.45+1.54*Math.sin(.42*t-1.06),.407,2.83,2.83);
      }
    }else if(kind==='courage'){
      beaconSites.forEach(([x,y],i)=>{
        circle(x,-y,.83,state.bits[i]?palette[state.colors[i]]:'#112739');
        diamond(x,-y,.62,state.bits[i]?'#ffffff':palette[state.colors[i]]);
      });
    }else if(kind==='scouts'||kind==='compassion'){
      const elapsed=at=>at&&!reduced.matches?t-(at-start)*.001:Infinity;
      const since=elapsed(Math.max(...state.bits));
      const reply=Math.min(since-.65,elapsed(state.waveAt),kind==='scouts'&&!reduced.matches?t:Infinity);
      const n=kind==='scouts'?3:state.bits.filter(Boolean).length;
      let pose=n;
      if(n===3){
        if(since<.35)pose=2;
        else if(since<.818)pose=6;
        else if(reply<1.92)pose=4+Math.floor(Math.abs(reply)*5)%2;
      }
      for(let j=0;j<7;j++){
        const name='art/scout-'+(7*state.scout+j)+'.webp';
        if(!images.has(name)){const img=new Image();img.onload=cue;images.set(name,img);img.src=asset(name)}
      }
      const pic=images.get('art/scout-'+(7*state.scout+pose)+'.webp');
      c.save();c.shadowBlur=0;
      if(Math.cos(state.yaw)<0)c.scale(-1,1);
      if(pic?.naturalWidth)c.drawImage(pic,-3,-3,6,6);
      c.restore();
      if(kind==='compassion')rockSites.forEach(([x,y],i)=>{
        if(state.bits[i])return;
        const lift=state.lifting?.i===i?state.lifting.pose:null;
        const [dx,dy]=rockShake(t,i);
        c.save();c.translate(x+dx+(lift?.x||0),-y-dy-(lift?.y||0));c.rotate(-(lift?.roll||0));
        c.globalAlpha=lift?.alpha??1;c.shadowColor='#82faff';c.shadowBlur=30*(lift?.glow||0);
        circle(0,0,.86,'#293951');diamond(0,0,.31,'#8ceeff');c.restore();
      });
    }else if(kind==='balance'){
      c.fillStyle='#6bfac32b';c.fillRect(-1.67,-state.band,3.34,2*state.band);
      c.strokeStyle='#8affcd';c.strokeRect(-1.67,-state.band,3.34,2*state.band);
      circle(0,-state.height,.845,'#293951');diamond(0,-state.height,.316,'#8ceeff');
    }else if(kind==='depot'){
      const file='art/crew-'+state.crew+'.webp';
      if(!images.has(file)){const img=new Image();img.onload=cue;images.set(file,img);img.src=asset(file)}
      const art=images.get(file);c.save();c.shadowBlur=0;
      if(Math.cos(state.yaw)<0)c.scale(-1,1);
      if(art.naturalWidth)c.drawImage(art,-3,-3,6,6);
      c.restore();
    }else if(kind==='jedi'||kind==='handstand'){
      drawFlatJedi(c,state,images,cue);
    }else if(kind==='wisdom'){
      diamond(0,-2.62,.22,'#ffe49f');
      for(let i=2;i>=0;i--){
        const r=.817+i*.564,a=state.rings[i]*tau/state.stops;
        circle(0,0,r+.247,'#132738');circle(0,0,r-.22,'#050f19');
        diamond(r*Math.sin(a),-r*Math.cos(a),.21,state.rings[i]%state.stops?'#ffd577':'#8ceeff');
      }
    }else if(kind==='training'){
      const at=state.remote;
      if(at){circle(at[0],-at[1],.56,'#45637e');circle(at[0],-at[1],.26,state.decoy?'#45e3ff':'#ff6432')}
    }else{
      c.rotate(state.yaw+.44);c.fillStyle='#102436';c.fillRect(-1.5,-1.5,3,3);
      for(const r of [1.5,1.32,.92])c.strokeRect(-r,-r,r*2,r*2);
      diamond(0,0,.83,palette[state.crystal]);
    }
  }
  return {show,cue,stop};
}
