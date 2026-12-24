// The pilot cards use the four ship illustrations from the main app. These
// models use a common flight axis (+X), with +Y up and engines at the stern.
const flightDeck=[['X-wing','xwing'],['Millennium Falcon','falcon'],['TIE fighter','tiefighter'],['Star Destroyer','destroyer']];
function buildShip(T,id,flare,finish){
  const ship=new T.Group(),hull=new T.Group();
  ship.add(hull);
  const pi=Math.PI,sides=[-1,1],jets=[];
  const metal=(color,s=32)=>new T.MeshPhongMaterial({color,shininess:s,specular:0x647381});
  let silver=metal(0xbfcbd1),white=metal(0xe0e1d9),gray=metal(0x697c8c),dark=metal(0x293744),
    black=metal(0x080e18,6),red=metal(0xbf3424),glass=metal(0x112837,104);
  let light=new T.MeshBasicMaterial({color:0xffdeb0}),thrust=new T.MeshBasicMaterial({color:0xb6faff});
  if(finish)({silver,white,gray,dark,black,red,glass,light,thrust}=finish);
  function add(parent,geo,mat,x,y,z){
    const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  }
  function box(g,m,x,y,z,w,h,d){
    return add(g,new T.BoxGeometry(w,h,d),m,x,y,z);
  }
  function tube(g,m,x,y,z,r,len,axis='x',r2=r,n=24){
    const obj=add(g,new T.CylinderGeometry(r2,r,len,n),m,x,y,z);
    if(axis==='x')obj.rotation.z=-pi/2;
    if(axis==='z')obj.rotation.x=pi/2;
    return obj;
  }
  function ball(g,m,x,y,z,r){
    return add(g,new T.SphereGeometry(r,24,14),m,x,y,z);
  }
  function pod(g,x,y,z){
    const node=new T.Group();node.position.set(x,y,z);g.add(node);return node;
  }
  function rail(g,m,p,q,r){
    const a=new T.Vector3(...p),b=new T.Vector3(...q),center=a.clone().lerp(b,.5);
    const link=tube(g,m,...center.toArray(),r,a.distanceTo(b),'y',r,8);
    link.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
  }
  function plate(g,m,points,y,h){
    const outline=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
    const shape=new T.ExtrudeGeometry(outline,{depth:h,bevelEnabled:false});
    const panel=add(g,shape,m,0,y,0);panel.rotation.x=-pi/2;return panel;
  }
  if(id===0){
    tube(hull,white,.05,0,0,.39,4.24,'x',.11,8);
    box(hull,dark,-1.23,0,0,1.5,.49,.71);
    tube(hull,gray,2.21,0,0,.132,.36,'x',.054,8);
    tube(hull,red,1.94,0,0,.148,.085,'x',.138,8);
    box(hull,glass,-.044,.274,0,.92,.26,.423).rotation.z=-.158;
    for(const x of [-.49,-.213,.285])box(hull,gray,x,.322-x*.161,0,.047,.154,.45).rotation.z=-.15;
    ball(hull,silver,-.773,.331,0,.154);
    tube(hull,dark,-.77,.36,0,.161,.037,'y');
    for(const s of sides){
      box(hull,red,.943,0,s*.199,2.022,.118,.046).rotation.y=s*.064;
      for(const k of sides){
        const foil=pod(hull,0,0,0);foil.rotation.x=-s*k*.319;
        plate(foil,white,[[-1.74,s*.21],[.075,s*.25],[-.644,s*2.391],[-1.361,s*2.391]],k*.134,.081);
        for(let j=0;j<5;j++){
          box(foil,j===0?red:gray,-.728-j*.068,k*.134+.042,s*(.941+j*.273),j?.821:1.14,.097,j?.027:.51);
        }
        box(foil,red,-.953,k*.134+.04,s*1.942,.64,.098,.196);
        const z=s*2.314,y=k*.134+.05;
        tube(foil,gray,-.97,y,z,.101,.96);tube(foil,dark,-.433,y,z,.077,.22);
        tube(foil,silver,.469,y,z,.034,1.663);tube(foil,dark,1.31,y,z,.052,.109);
        for(let j=0;j<5;j++)tube(foil,dark,-1.21+j*.14,y,z,.105,.031);
        const e=pod(foil,0,k*.197,s*.58);
        tube(e,silver,-1.103,0,0,.251,1.457);
        tube(e,white,-.43,0,0,.276,.274);
        tube(e,black,-.281,0,0,.214,.034);
        tube(e,gray,-.25,0,0,.081,.066);
        box(e,gray,-.244,0,0,.032,.035,.436);
        tube(e,dark,-1.946,0,0,.183,.441);
        for(let j=0;j<6;j++)tube(e,j%2?dark:gray,-1.997+j*.147,0,0,j<2?.212:.26,.046);
        tube(e,light,-2.183,0,0,.129,.079);
        jets.push([-2.2,k*.368,s*.49,0xff6c36]);
      }
    }
  }else if(id===1){
    tube(hull,dark,-.46,0,0,1.81,.24,'y',1.81,64);
    for(const s of sides){
      tube(hull,silver,-.46,s*.191,0,s>0?1.798:.495,.272,'y',s>0?.495:1.798,64);
      for(let j=0;j<26;j++){
        const a=j*pi/13;
        const r=pod(hull,-.46,0,0);r.rotation.y=a;
        rail(r,j%3?gray:dark,[.48,.337*s,0],[1.803,.056*s,0],.014);
        for(let k=0;k<3;k++){
          const x=.85+.33*k;
          box(r,(k+j)%3?gray:white,x,s*(.456-x*.217),.096,.194,.019,.141).rotation.z=-s*.213;
        }
        box(r,j%4?gray:light,1.796,0,0,.048,.096,.149);
      }
      const fork=pod(hull,0,0,0);fork.scale.z=s;
      for(const t of sides)plate(fork,t===1?white:gray,[[.28,.202],[2.188,.202],[2.188,.66],[.328,1.387]],t*.114-.036,.074);
      box(fork,dark,1.351,0,.498,1.675,.213,.498);
      box(fork,light,2.197,0,.427,.052,.136,.344);
      box(fork,gray,1.643,.159,.392,1.021,.041,.101);
      for(let j=0;j<5;j++)box(fork,j===3?red:gray,.896+j*.191,.154,.674,.119,.024,.143);
      tube(fork,dark,1.046,.165,.586,.184,.034,'y');
      tube(fork,gray,1.046,.19,.586,.101,.038,'y');
      tube(hull,gray,-.39,0,s*1.506,.328,.764,'z');
      tube(hull,black,-.39,0,s*1.903,.233,.043,'z');
    }
    for(let j=0;j<6;j++){
      const x=-1.604+.398*(j%2),z=(Math.floor(j/2)-1)*.41;
      tube(hull,dark,x,.204+(j%2)*.09,z,.161,.068,'y');
      tube(hull,black,x,.24+(j%2)*.09,z,.114,.024,'y');
    }
    tube(hull,gray,-.46,.34,0,.44,.12,'y');
    tube(hull,white,-.46,.43,0,.351,.09,'y');
    tube(hull,silver,.922,.13,1.239,.238,1.813);
    tube(hull,gray,1.975,.13,1.239,.243,.359,'x',.166);
    for(let j=0;j<3;j++)tube(hull,glass,1.769+j*.159,.13,1.239,.247-j*.031,.095);
    tube(hull,gray,-.512,.451,-.879,.063,.443,'y');
    tube(hull,white,-.484,.688,-.879,.124,.104,'y',.35).rotation.z=-.43;
    for(let j=-4;j<=4;j++)jets.push([-2.2+j*j*.021,0,j*.265,0x6fdcff]);
  }else if(id===2){
    ball(hull,gray,0,0,0,.657);
    tube(hull,dark,.536,0,0,.486,.223);
    tube(hull,glass,.647,0,0,.438,.028);
    for(let i=0;i<8;i++){
      const pane=pod(hull,.671,0,0);pane.rotation.x=i*pi/4;
      box(pane,gray,0,.283,0,.046,.335,.038);
    }
    tube(hull,gray,.679,0,0,.142,.056,'x',.142,8);
    tube(hull,black,.716,0,0,.102,.046,'x',.102,8);
    for(const s of sides){
      tube(hull,gray,0,0,s*.921,.221,1.18,'z');
      tube(hull,dark,0,0,s*1.351,.446,.37,'z');
      const wing=pod(hull,0,0,s*1.566);
      tube(wing,black,0,0,0,2.082,.094,'z',2.082,6).scale.x=.734;
      for(let j=0;j<6;j++){
        const corner=i=>[1.53*Math.sin(i*pi/3),2.082*Math.cos(i*pi/3),s*.064];
        const a=corner(j),b=corner(j+1);
        rail(wing,silver,a,b,.086);rail(wing,gray,[0,0,a[2]],a,.051);
        rail(wing,gray,[0,0,0],[a[0],a[1],-a[2]],.052);
        for(let k=1;k<10;k++){
          const f=k/10;
          rail(wing,dark,[a[0]*f,a[1]*f,a[2]],[b[0]*f,b[1]*f,b[2]],.011);
        }
      }
      tube(wing,gray,0,0,s*.07,.357,.122,'z',.357,6);
      tube(wing,dark,0,0,s*.137,.201,.141,'z',.201,6);
      jets.push([-.581,.066,s*.234,0xff3333]);
    }
  }else{
    for(const s of sides){
      const deck=pod(hull,0,0,0);deck.rotation.z=-s*.095;
      plate(deck,s>0?silver:gray,[[-2,-1.602],[2.775,0],[-2,1.602]],s*.232-.055,.111);
      for(let j=0;j<11;j++){
        const x=-1.897+.372*j,z=(2.777-x)*.33;
        box(deck,gray,x,s*.29,0,.021,.021,2*z);
        for(let k=-4;k<=4;k++)box(deck,(k+3*j)%4?gray:white,x+.164,s*.286,k*z*.19,.27,.03,z*.13);
      }
      rail(hull,gray,[-2,0,1.604*s],[2.735,0,0],.091);
      for(let j=0;j<26;j++)box(hull,j%3?light:gray,-2+.164*j,.007,s*(1.684-j*.055),.06,.031,.027);
    }
    for(let j=0;j<5;j++){
      const x=-1.935+.073*j,w=1.01-j*.142;
      plate(hull,gray,[[x,-w],[1.326-j*.568,-w*.48],[1.326-j*.568,w*.48],[x,w]],.367+j*.117,.124);
      for(let k=-6;k<=6;k++)box(hull,k%3?silver:light,x+.21,.424+j*.117,w*k/6,.341,.036,.057);
    }
    box(hull,gray,-1.36,1.123,0,.412,.488,.478);
    box(hull,silver,-1.32,1.391,0,.382,.243,1.465);
    box(hull,dark,-1.114,1.401,0,.03,.079,1.142);
    for(const s of sides)ball(hull,gray,-1.313,1.634,s*.51,.176);
    for(let j=-1;j<=1;j++){
      tube(hull,dark,-1.981,0,j*.762,.31,.209);
      tube(hull,thrust,-2.092,0,j*.762,.256,.05);
      jets.push([-2.16,0,j*.762,0x7de9ff]);
    }
  }
  if(finish)return ship;
  batchStatic(T,hull);
  for(const [x,y,z,col] of jets){
    flare(ship,col,x,y,z,.84,1.38);
    const glow=flare(ship,col,x-.324,y,z,.55,1.25);glow.scale.set(id===0?1.74:.93,.123,1);
  }
  return ship;
}
