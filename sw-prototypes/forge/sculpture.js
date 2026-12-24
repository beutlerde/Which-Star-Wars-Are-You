// A tapered, elliptical section swept along a space curve. Depth is measured
// perpendicular to the visible stroke so locks, seams and folded ears turn with the rig.
function sculpt(T){
  function surface(parent,mat,rows,wrap=false){
    const pos=[],uv=[],index=[],width=rows[0].length;
    rows.forEach((row,i)=>row.forEach((v,j)=>{
      pos.push(...v);uv.push(j/(width-1),i/(rows.length-1));
      if(!i||(!j&&!wrap))return;
      const b=i*width+j,a=b+(j?-1:width-1);
      index.push(a-width,b-width,a,a,b-width,b);
    }));
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(index);geo.computeVertexNormals();
    const piece=new T.Mesh(geo,mat);
    parent.add(piece);return piece;
  }
  function sweep(parent,mat,points,depth=.68,segments=12){
    const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)));
    const radii=new T.CatmullRomCurve3(points.map((p,i)=>new T.Vector3(i,p[3],p[4]??p[3]*depth)));
    const count=points.length*4,rows=[];
    let prev;
    for(let i=0;i<=count;i++){
      const t=i/count,origin=curve.getPoint(t),tangent=curve.getTangent(t),r=radii.getPoint(t);
      const across=new T.Vector3(-tangent.y,tangent.x,0);
      if(across.lengthSq()<.00001)across.copy(prev||new T.Vector3(1,0,0));
      across.normalize();
      if(prev&&prev.dot(across)<0)across.negate();
      prev=across;
      const normal=new T.Vector3().crossVectors(tangent,across).normalize();
      const row=[];
      for(let j=0;j<segments;j++){
        const angle=2*Math.PI*j/segments;
        row.push(origin.clone().addScaledVector(across,Math.max(.0004,r.y)*Math.cos(angle))
          .addScaledVector(normal,Math.max(.0004,r.z)*Math.sin(angle)).toArray());
      }
      rows.push(row);
    }
    return surface(parent,mat,rows,true);
  }
  function pack(g){
    if(!g.children.length)return;
    const fixed=new T.Group();fixed.add(...g.children.slice());batchStatic(T,fixed);g.add(fixed);
  }
  return {sweep,surface,pack};
}
