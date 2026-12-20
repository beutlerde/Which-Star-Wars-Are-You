// Extended hardware shares the original machining helpers and material instances.
// Each family occupies five consecutive catalog positions after the starter set.
function extraHardware({T,mesh,band,profile,ribs,radial,block,stud,screw,rail,
  silver,trim,dark,graphite,rubber,black,steel,copper,leather,bone,indicator,ruby,white}){
  const tau=2*Math.PI;
  function around(count,fn,offset=0){
    for(let i=0;i<count;i++)fn(offset+tau*i/count,i);
  }
  function sleeve(g,x1,x2,levels,mat){
    const points=levels.map((r,i)=>[x1+(x2-x1)*i/(levels.length-1),r]);
    profile(g,[[x1,0],...points,[x2,0]],mat);
  }
  // Wind a raised cable around the assembly axis.
  function winding(g,start,end,r,turns,thickness,mat,phase=0){
    const points=[];
    const segments=Math.ceil(24*Math.abs(turns))+5;
    for(let i=0;i<=segments;i++){
      const t=i/segments,a=phase+tau*turns*t;
      points.push(new T.Vector3(start+(end-start)*t,r*Math.sin(a),r*Math.cos(a)));
    }
    mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points),segments,thickness,8,false),mat);
  }
  function facet(g,x,width,r,sides,mat){
    const m=mesh(g,new T.CylinderGeometry(r,r,width,sides),mat,x);
    m.rotation.z=-Math.PI/2;
    return m;
  }
  function prong(g,x,a,r,len,width,height,mat,tilt=0){
    const holder=radial(g,x,a,r);
    holder.rotation.y=tilt;
    block(holder,0,0,0,len,width,height,mat);
    return holder;
  }
  function emitter(g,n){
    const i=n%5;
    band(g,4.1,.99,.456,graphite);
    band(g,4.715,.12,.46,steel);
    band(g,4.795,.07,.408,trim);
    band(g,4.849,.063,.335,black);
    band(g,4.892,.03,.258,indicator);
    if(n<5){
      // Raised guards, each mounted through the body of the emitter.
      band(g,4.04,.8,.59,silver,.05);
      band(g,4.53,.19,.54,trim);
      band(g,4.409,.035,.59,graphite);
      if(i===3)band(g,3.97,.102,1.04,trim,.035,.53);
      const count=[2,2,3,6,2][i];
      around(count,a=>{
        const holder=radial(g,3.99,a,.54);
        holder.rotation.y=[0,-.4,.32,0,.77][i];
        const length=[.91,.79,.66,.49,1.07][i];
        const radius=[.205,.27,.154,.105,.163][i];
        const shaft=new T.Group();
        shaft.rotation.y=-Math.PI/2;
        holder.add(shaft);
        band(shaft,length*.44,length*1.06,radius,graphite);
        band(shaft,.17,.33,radius+.035,trim);
        band(shaft,length*.73,length*.49,radius+.02,silver);
        band(shaft,length-.12,.04,radius+.029,indicator);
        band(shaft,length-.018,.08,radius+.04,dark);
        band(shaft,length+.037,.035,radius*.72,indicator);
        if(i===1)ribs(shaft,.28,.3,.32,4,copper);
      },Math.PI/2);
      stud(g,4,0,.584,.16,dark,.066);
      stud(g,4,0,.627,.097,indicator);
    } else if(n<10){
      const profiles=[
        [.58,.52,.48,.5,.57,.72,.82], [.64,.55,.47,.56,.71,.69,.62],
        [.52,.74,.74,.62,.58,.52,.48], [.56,.57,.58,.59,.63,.68,.79],
        [.8,.71,.63,.57,.52,.48,.47]
      ];
      const curve=profiles[i];
      sleeve(g,3.61,4.694,curve,silver);
      band(g,4.685,.085,curve.at(-1)+.022,trim);
      const r=curve[3];
      band(g,4.15,.115,r+.052,dark);
      band(g,4.15,.039,r+.057,i===3?indicator:trim);
      if(i===1||i===2)ribs(g,i===1?3.63:3.83,.17,i===1?.65:.75,3,copper);
      if(i===3)around(12,a=>stud(g,4.48,a,.66,.048,trim));
    } else if(n<15){
      band(g,3.79,.34,.62,silver);
      band(g,4.3,.67,.51,i===2?steel:dark);
      band(g,4.41,.133,.526,indicator);
      const count=[3,8,6,2,5][i];
      around(count,(a,j)=>{
        const len=[1.25,j%2?.79:1.09,.98,1.23,1.26][i];
        const arm=prong(g,3.78+len/2,a,[.62,.67,.59,.64,.69][i],len,
          [.232,.185,.47,.27,.23][i],[.135,.18,.17,.22,.14][i],
          i===1&&j%2?trim:silver,[-.24,-.13,0,-.39,.14][i]);
        block(arm,-.094,0,.111,len*.56,.069,.026,i===2?indicator:graphite);
        if(i===4)block(arm,.49,0,-.08,.19,.19,.16,trim);
      },Math.PI/2);
    } else if(n<20){
      const end=[.59,.68,.615,.76,.565][i];
      band(g,3.728,.21,.631,silver);
      band(g,4.19,.69,.466,i===2?indicator:graphite);
      if(i===0)ribs(g,3.837,.62,.665,5,copper);
      if(i===1)winding(g,3.84,4.54,.552,4,.072,trim);
      if(i===2)around(8,a=>prong(g,4.15,a,.553,.7,.15,.115,silver));
      if(i===3)around(4,a=>prong(g,4.156,a,.62,.86,.116,.28,copper,-.31),Math.PI/2);
      if(i===4)around(6,a=>{
        rail(g,4.17,a,.48,.67,.19,.103,steel);
        rail(g,4.19,a,.59,.38,.073,.02,indicator);
      });
      band(g,4.564,.173,end,silver,.035);
      band(g,4.686,.084,end-.04,trim);
    } else {
      const edge=[.53,-.51,0,0,0][i];
      if(i<2) {
        profile(g,[[3.62,.48],[3.66,.67],[4.69,.67],[4.73,.61],[4.73,.538],[3.62,.48]],silver,edge);
        around(i?7:12,(a,j)=>{
          if(i)rail(g,3.986,a,.659,.54,.173,.027,j%2?trim:graphite);
          else screw(g,3.92,a,.67,.06);
        });
        band(g,3.76,.071,.682,i?indicator:trim);
        band(g,4.084,.06,.675,black);
      }else{
        band(g,4.12,.99,.55,silver);
        if(i===2)around(3,a=>winding(g,3.72,4.58,.584,1.15,.078,graphite,a));
        if(i===3)around(9,(a,j)=>{
          const x=j%2?4.11:4.29;
          rail(g,x,a,.534,.77,.238,.101,trim);
          rail(g,x,a,.641,.52,.093,.013,indicator);
        });
        if(i===4)around(14,a=>prong(g,4.18,a,.67,1.026,.094,.228,trim,-.205));
        band(g,4.657,.093,.617,graphite);
        band(g,4.73,.055,.55,indicator);
      }
    }
  }

  function grip(g,n){
    const i=n%5;
    band(g,-2.61,2.68,.528,graphite);
    if(n<5||n>=20){
      const j=n<5?i:5+i;
      const base=[leather,graphite,silver,bone,dark,leather,rubber,dark,steel,graphite][j];
      const rope=[copper,trim,graphite,leather,indicator,trim,leather,silver,black,indicator][j];
      const strands=[1,2,4,2,1,2,1,6,5,2][j];
      const turns=[6,2.3,1.35,6.8,-2.6,-1.52,8.8,.56,1.54,1.03][j];
      const width=[.065,.043,.088,.038,.047,.036,.108,.067,.03,.055][j];
      band(g,-2.61,2.588,.545,base);
      around(strands,a=>{
        winding(g,-3.808,-1.415,.547,turns,width,rope,a);
        if([1,5,8].includes(j))winding(g,-3.808,-1.415,.558,-turns,width*.88,j===5?bone:rope,a);
        if(j===4||j===9)winding(g,-3.808,-1.415,.548,turns,.046,steel,a+.52);
      });
      if(j===9)band(g,-2.61,.155,.63,silver);
    }else if(n<10){
      const count=[4,22,5,9,7][i];
      const step=2.51/count;
      for(let k=0;k<count;k++){
        const x=-3.865+(k+.5)*step;
        const r=[.611,.575,.626,.574+Math.abs(k-4)*.023,.574+.071*Math.cos(k*Math.PI/3)][i];
        if(i===2)facet(g,x,step*.9,r,8,k%2?steel:silver).rotation.x=k*.27;
        else band(g,x,step*[.7,.57,.83,.77,.82][i],r,[rubber,copper,dark,leather,bone][i],.064);
        if(i===0||i===3)band(g,x,.044,r+.002,i===0?trim:graphite);
      }
    }else if(n<15){
      const count=[6,9,5,8,4][i];
      band(g,-2.61,2.55,.534,[copper,dark,bone,rubber,indicator][i]);
      around(count,(a,j)=>{
        const x=-2.61+(i===1?(j%2?.34:-.34):0);
        const len=i===1?1.74:2.45;
        const w=[.133,.119,.31,.209,.514][i];
        const mat=[silver,steel,trim,copper,graphite][i];
        rail(g,x,a,.53,len,w,.063,mat);
        if(i===1||i===4)rail(g,x,a,.606,len*.72,w*.35,.015,i===1?indicator:steel);
        if(i===3)for(const sign of [-1,1])screw(g,x+sign*.97,a,.609);
      });
      if(i===0||i===2)for(const sign of [-1,1])band(g,-2.61+sign*.73,.084,.62,silver);
    }else{
      const count=[6,9,8,4,7][i],rows=[8,9,10,8,11][i];
      band(g,-2.61,2.57,.531,i===3?leather:rubber);
      for(let k=0;k<count;k++){
        const x=-3.88+2.54*(k+.5)/count;
        around(rows,(a,j)=>{
          if(i===3){stud(g,x,a,.55,.092,trim,.082);return}
          const mat=[steel,graphite,(k+j)%2?bone:dark,trim,k%2?copper:leather][i];
          const f=radial(g,x,a,.551);
          block(f,0,0,0,2.23/count,2.94/rows,.079,mat).rotation.z=i===1?(k%2?.42:-.42):0;
          if(i===0)block(f,0,0,.044,.205,.072,.017,dark);
        },i===4?k*.28:0);
      }
    }
    for(const x of [-3.914,-1.31]){
      band(g,x,.111,.607,silver);
      band(g,x,.03,.611,black);
    }
  }

  function pommel(g,n){
    const i=n%5;
    band(g,-4.04,.14,.626,silver);
    band(g,-4.145,.067,.59,trim);
    band(g,-4.555,.82,.375,graphite);
    if(n<5){
      const curves=[
        [.32,.52,.619,.65,.619,.548,.43], [.29,.46,.56,.626,.661,.677,.551],
        [.45,.65,.687,.53,.529,.529,.52], [.18,.32,.42,.49,.514,.571,.643],
        [.48,.565,.656,.687,.665,.544,.486]
      ];
      sleeve(g,-5.043,-4.17,curves[i],i===4?bone:silver);
      if(i===0)band(g,-4.597,.054,.659,indicator);
      if(i===1)around(10,a=>screw(g,-4.339,a,.679));
      if(i===2)ribs(g,-4.66,.44,.589,4,trim);
      if(i===3)band(g,-4.379,.138,.603,copper);
      if(i===4)around(6,a=>stud(g,-4.59,a,.666,.095,trim,.083));
    }else if(n<10){
      facet(g,-4.582,.704,.61,[12,6,10,8,6][i],i===4?silver:steel);
      if(i!==4)around([12,6,14,8][i],(a,j)=>{
        const r=i===2?.646:.63;
        const foot=radial(g,-4.6,a,r);
        block(foot,0,0,0,[.23,.654,.57,.457][i],[.134,.328,.074,.19][i],
          [.248,.141,.214,.133][i],[trim,graphite,silver,copper][i]).rotation.z=i===2?.311:0;
        if(i===1||i===3)stud(g,-4.6,a,r+.08,.069,j%2?steel:indicator);
      });
      else around(6,a=>screw(g,-4.6,a,.525,.077),Math.PI/6);
      band(g,-4.943,.094,.564,trim);
    }else if(n<15){
      const levels=[
        [.54,.719,.71,.485,.481,.46], [.55,.573,.611,.639,.663,.684],
        [.61,.51,.52,.521,.51,.61], [.624,.643,.647,.651,.646,.623],
        [.778,.64,.535,.465,.45,.415]
      ][i];
      sleeve(g,-4.989,-4.169,levels,i===2?indicator:i===3?leather:silver);
      if(i===0)band(g,-4.73,.135,.725,graphite);
      if(i===1||i===3)levels.forEach((r,j)=>band(g,-4.98+j*.158,.054,r+.03,i===1?dark:trim));
      if(i===2)around(8,a=>prong(g,-4.586,a,.556,.707,.191,.134,graphite));
      if(i===4)band(g,-4.964,.087,.789,trim);
    }else if(n<20){
      band(g,-4.585,.79,.465,[indicator,copper,graphite,bone,steel][i]);
      band(g,-4.91,.135,.57,silver);
      around([4,10,5,3,6][i],a=>{
        const p=prong(g,-4.59,a,[.55,.574,.632,.61,.62][i],[.69,.78,.91,.788,.748][i],
          [.108,.096,.185,.385,.251][i],[.119,.143,.144,.092,.139][i],
          [trim,silver,silver,graphite,trim][i],[0,0,-.26,.13,0][i]);
        if(i>1)block(p,0,0,.07,.411,.062,.035,i===3?indicator:dark);
      });
      if(i===4)band(g,-4.579,.115,.709,graphite);
    }else{
      band(g,-4.557,.783,.547,i===3?ruby:graphite);
      if(i<3){
        around([1,3,6][i],a=>{
          winding(g,-4.894,-4.237,.562,[3,1.11,.29][i],[.084,.046,.095][i],[silver,copper,trim][i],a);
          if(i===1)winding(g,-4.891,-4.234,.563,-1.11,.043,trim,a);
        });
      }else if(i===3){
        for(const x of [-4.86,-4.28])band(g,x,.127,.629,trim);
        around(8,a=>stud(g,-4.58,a,.546,.101,bone,.091));
      }else{
        around(8,a=>prong(g,-4.584,a,.621,.608,.137,.285,silver,.165));
        band(g,-4.302,.095,.688,indicator);
      }
    }
    band(g,-4.999,.087,.379,steel);
    band(g,-5.055,.051,.254,black);
    band(g,-5.088,.028,.164,i%2?trim:indicator);
  }

  // All controls share the same radial mount so tapping the visible switch
  // always hits the same ignition point.
  function control(f,n){
    const i=n%5;
    const key=(x,y,r,mat,z=.127)=>stud(f,x,0,z,r,mat,.048).position.y=y;
    function plate(w,h,mat=graphite){block(f,0,0,.049,w,h,.127,mat)}
    function badge(sides,inner,r,z,mat){
      const shape=new T.Shape();
      around(sides,(a,k)=>{
        const radius=k%2?r*inner:r;
        const x=Math.sin(a)*radius,y=Math.cos(a)*radius;
        if(k)shape.lineTo(x,y);else shape.moveTo(x,y);
      });
      shape.closePath();
      mesh(f,new T.ExtrudeGeometry(shape,{depth:.035,bevelSize:.009,bevelThickness:.008,bevelSegments:1}),mat,0,0,z);
    }
    if(n<5){
      stud(f,0,0,.05,.277,graphite,.13);
      key(0,0,.224,[ruby,copper,steel,black,trim][i]);
      key(0,0,.161,i===0?white:dark,.176);
      key(0,0,.091,i===4?ruby:indicator,.212);
      if(i===1||i===3)around(i===1?12:5,a=>key(Math.cos(a)*.229,Math.sin(a)*.229,.032,i===1?trim:indicator,.17));
      if(i===2)block(f,0,0,.246,.439,.049,.027,trim).rotation.z=.92;
      if(i===4)block(f,.039,0,.247,.101,.275,.032,steel);
    }else if(n<10){
      plate(.674,.354);
      if(i===0){
        key(-.106,0,.123,steel);
        block(f,.016,0,.219,.334,.059,.072,trim).rotation.y=-.45;
        key(.161,0,.097,ruby,.294);
      }
      if(i===1){
        rail(f,0,0,.124,.554,.19,.026,steel);
        for(const x of [-.211,-.161,-.111])block(f,x,0,.184,.031,.26,.067,copper);
        key(.18,0,.055,indicator,.174);
      }
      if(i===2)for(const s of [-1,1])block(f,s*.143,0,.132,.255,.263,.071,s<0?ruby:bone).rotation.y=.24;
      if(i===3)for(const k of [-1,0,1])key(.196*k,0,.084,[ruby,trim,indicator][k+1]);
      if(i===4)for(const k of [-1,0,1])block(f,k*.069,k*.092,.135,.395,.043,.045,k===0?indicator:trim);
    }else if(n<15){
      const sides=[4,6,3,10,8][i],inset=[1,1,1,.55,.82][i];
      badge(sides,inset,.287,0,graphite);
      badge(sides,inset,.241,.055,trim);
      badge(sides,inset,.184,.11,[indicator,ruby,black,indicator,steel][i]);
      if(i===2)key(0,0,.072,indicator,.172);
      if(i===4)block(f,0,0,.17,.23,.044,.041,black).rotation.z=.63;
    }else if(n<20){
      plate(.704,.4);
      if(i===0){
        rail(f,0,0,.119,.61,.262,.033,copper);
        rail(f,0,0,.168,.49,.163,.021,indicator);
      }
      if(i===1)for(let k=0;k<8;k++)block(f,(k%4-1.5)*.147,k<4?-.083:.083,.14,.102,.114,.045,k===5?indicator:k%2?trim:steel);
      if(i===2){
        for(const s of [-1,1])key(.156*s,0,.132,s<0?indicator:ruby,.154);
        block(f,0,0,.143,.044,.38,.065,trim);
      }
      if(i===3)for(let k=0;k<7;k++)block(f,(k-3)*.085,0,.135,.041,.308-Math.abs(k-3)*.066,.045,k%2?indicator:bone);
      if(i===4){
        block(f,0,0,.14,.612,.092,.029,indicator);
        block(f,.084,0,.17,.105,.326,.06,silver);
      }
    }else{
      stud(f,0,0,.056,.211,dark,.14);
      key(0,0,.158,i===1?indicator:trim,.164);
      key(0,0,.1,i===0?ruby:i===1?white:graphite,.205);
      if(i===0)for(const k of [-1,0,1])block(f,k*.124,.18,.128,.057,k?.15:.219,.051,trim);
      if(i===1)around(4,a=>key(Math.cos(a)*.248,Math.sin(a)*.248,.056,copper,.1));
      if(i===2)for(const s of [-1,1])for(let k=0;k<3;k++)block(f,(.259-k*.041)*s,.132-k*.108,.085,.216,.063,.105,k?steel:indicator);
      if(i===3)for(const sign of [-1,1])block(f,.225*sign,0,.136,.099,.425,.134,ruby);
      if(i===4)for(const sign of [-1,1])key(sign*.267,0,.072,indicator,.166);
    }
  }
  return {emitter,grip,pommel,control};
}
