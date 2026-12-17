import * as T from 'three';
const sphere=new T.SphereGeometry(1,32,24);
const materials=new Map();
export function material(color){
  if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:.82}));
  return materials.get(color);
}
function oval(root,color,pos,size){
  const mesh=new T.Mesh(sphere,material(color));
  mesh.position.set(...pos); mesh.scale.set(...size); root.add(mesh);
  return mesh;
}
function tube(root,color,points,radius){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  root.add(new T.Mesh(new T.TubeGeometry(path,13,radius,8),material(color)));
}
export function makeAnimal(name){
  const model=new T.Group(),legs=[],accents=[];
  if(name==='elephant') elephant(model,legs,accents);
  else if(name==='beetle') beetle(model,legs,accents);
  else otter(model,legs,accents);
  return {model,legs,accents};
}
function joint(parent,x,y,z){
  const group=new T.Group();
  group.position.set(x,y,z);
  parent.add(group);
  return group;
}
function curved(root,color,points,startRadius,endRadius){
  const path=new T.CatmullRomCurve3(points.map(point=>new T.Vector3(...point)));
  const segments=28, sides=14;
  const shape=new T.TubeGeometry(path,segments,startRadius,sides);
  const position=shape.getAttribute('position');
  for(let ring=0;ring<=segments;ring++){
    const fraction=ring/segments, center=path.getPointAt(fraction);
    const taper=T.MathUtils.lerp(1,endRadius/startRadius,fraction);
    for(let side=0;side<=sides;side++){
      const i=ring*(sides+1)+side;
      position.setXYZ(i,
        center.x+(position.getX(i)-center.x)*taper,
        center.y+(position.getY(i)-center.y)*taper,
        center.z+(position.getZ(i)-center.z)*taper);
    }
  }
  const mesh=new T.Mesh(shape,material(color));
  root.add(mesh);
  oval(root,color,points.at(-1),[endRadius,endRadius,endRadius]);
  return mesh;
}
function eyes(face,center,extent,{spread,up,radius,brow}){
  for(const side of [-1,1]){
    const point=new T.Vector3(side*spread,up,1).normalize();
    const anchor=joint(face,...point.toArray().map((value,i)=>center[i]+value*extent[i]));
    const normal=new T.Vector3(...point.toArray().map((value,i)=>value/extent[i])).normalize();
    anchor.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal);
    oval(anchor,0x292331,[0,0,.005],[radius,radius*1.15,radius*.45]);
    oval(anchor,0xfff9eb,[-radius*.28,radius*.36,radius*.39],[radius*.33,radius*.33,radius*.16]);
    oval(anchor,0xc8b6a0,[radius*.34,-radius*.30,radius*.35],[radius*.11,radius*.11,radius*.11]);
    if(brow) curved(anchor,brow,[
      [-radius*.63,radius*1.52,-radius*.24],
      [-radius*.12,radius*1.69,-radius*.22],
      [radius*.56,radius*1.49,-radius*.24],
    ],radius*.115,radius*.07);
  }
}
function smile(parent,y,z,width,height){
  const mouth=oval(parent,0x633638,[0,y,z],[width,height,.017]);
  mouth.rotation.x=-.19;
  oval(parent,0xe68c89,[0,y-height*.47,z+.014],[width*.53,height*.30,.01]).rotation.x=-.19;
}
function mammalLeg(parent,legs,x,z,phase,{skin,height,wide,foot,nails}){
  const pivot=joint(parent,x,height*.95,z);
  oval(pivot,skin,[0,-height*.35,0],[wide*.93,height*.72,wide]);
  oval(pivot,foot,[0,-height*.76,.024],[wide,height*.22,wide*1.18]);
  if(nails) for(const d of [-1,0,1]){
    oval(pivot,nails,[d*wide*.49,-height*.82,wide*1.15+.026-Math.abs(d)*.012],[wide*.215,height*.109,.020]);
  }
  legs.push({pivot,phase});
}
function elephant(model,legs,accents){
  const skin=0xa095d6;
  model.scale.setScalar(.94);
  oval(model,skin,[0,.435,-.156],[.298,.300,.349]);
  for(const side of [-1,1]) for(const end of [-1,1]){
    mammalLeg(model,legs,side*.171,end===1?.204:-.303,side===end?0:Math.PI,{
      skin,height:.277,wide:end===1?.111:.117,foot:0x988ac8,nails:0xf7e1c1,
    });
  }
  const tail=joint(model,0,.48,-.441);
  curved(tail,skin,[[0,0,0],[.034,-.025,-.065],[.074,.008,-.079],[.06,.044,-.075]],.026,.017);
  const head=joint(model,0,.566,.188);
  oval(head,skin,[0,.034,.021],[.267,.254,.235]);
  for(const side of [-1,1]){
    const ear=joint(head,side*.221,.04,-.066);
    const spread=joint(ear,0,0,0);
    spread.rotation.y=side*.21;
    spread.rotation.z=-side*.27;
    oval(spread,0x9a8cc9,[side*.067,.028,0],[.167,.239,.077]);
    oval(spread,0xec9ca8,[side*.074,.024,.056],[.128,.192,.041]);
    accents.push(ear);
  }
  smile(head,-.112,.204,.080,.047);
  eyes(head,[0,.034,.021],[.267,.254,.235],{spread:.47,up:.36,radius:.047,brow:0x675577});
  const trunk=joint(head,0,-.008,.205);
  curved(trunk,skin,[[0,0,0],[0,-.055,.062],[0,-.093,.129],[0,-.055,.186],[0,.014,.204]],.093,.054);
  for(const side of [-1,1]) oval(trunk,0x7f6eaa,[side*.018,.035,.245],[.009,.013,.006]).rotation.x=-.37;
  accents.push(trunk,tail);
}
const wingSurfaces=[-Math.PI/2,Math.PI/2].map(start=>{
  const geometry=new T.SphereGeometry(1,24,20,start,Math.PI,0,Math.PI*.69);
  const colors=[], points=geometry.getAttribute('position');
  for(let i=0;i<points.count;i++){
    const y=points.getY(i),x=points.getX(i);
    const color=new T.Color(0x17736e)
      .lerp(new T.Color(0x87b24f),T.MathUtils.smoothstep(y+.20*(1-Math.abs(x)),.42,1.2)*.77);
    colors.push(color.r,color.g,color.b);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return geometry;
});
const shellMaterial=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.40,clearcoat:.29,clearcoatRoughness:.63});
function beetle(model,legs,accents){
  const skin=0x2f586e, tip=0x3d667b;
  oval(model,0x204651,[0,.242,-.067],[.306,.184,.341]);
  for(const side of [-1,1]){
    const wing=new T.Mesh(wingSurfaces[(side+1)/2],shellMaterial);
    wing.position.set(side*.008,.294,-.099);
    wing.scale.set(.299,.241,.326);
    model.add(wing);
    for(let k=0;k<3;k++){
      const pivot=joint(model,side*.201,.221,.157-k*.204);
      const foot=[side*(k===1?.174:.148),-.169,k===0?.115:k===1?.017:-.081];
      curved(pivot,skin,[[0,0,0],[side*.084,-.025,foot[2]*.41],[foot[0]*.89,-.097,foot[2]*.83],foot],.049,.034);
      oval(pivot,tip,[foot[0],foot[1]-.014,foot[2]+.016],[.048,.037,.063]);
      legs.push({pivot,phase:(k+(side+1)/2)*Math.PI});
    }
  }
  const head=joint(model,0,.256,.236);
  oval(head,skin,[0,0,0],[.193,.159,.165]);
  smile(head,-.054,.146,.048,.029);
  eyes(head,[0,0,0],[.193,.159,.165],{spread:.48,up:.47,radius:.045});
  for(const side of [-1,1]){
    const antenna=joint(head,side*.082,.109,.058);
    curved(antenna,skin,[[0,0,0],[side*.026,.072,.016],[side*.047,.133,.06]],.026,.021);
    oval(antenna,tip,[side*.047,.143,.062],[.043,.038,.041]);
    accents.push(antenna);
  }
}
function otter(model,legs,accents){
  const skin=0xa87155,cream=0xf6d7a8;
  model.scale.setScalar(.97);
  oval(model,skin,[0,.277,-.117],[.235,.224,.350]);
  oval(model,0xc78c69,[0,.244,.017],[.220,.192,.242]);
  for(const side of [-1,1]) for(const end of [-1,1]){
    mammalLeg(model,legs,side*.151,end===1?.198:-.264,side===end?0:Math.PI,{
      skin,height:end===1?.205:.179,wide:end===1?.081:.092,foot:0x936149,
    });
  }
  const tail=joint(model,0,.136,-.346);
  const paddle=oval(tail,skin,[.037,.021,-.162],[.115,.075,.221]);
  paddle.rotation.y=-.22;
  accents.push(tail);
  oval(model,cream,[0,.283,.156],[.165,.173,.114]).rotation.x=-.30;
  const head=joint(model,0,.435,.175);
  oval(head,skin,[0,0,0],[.217,.184,.199]);
  for(const side of [-1,1]){
    oval(head,0x995f46,[side*.172,.100,.007],[.061,.059,.040]);
    oval(head,0xbd8467,[side*.177,.102,.036],[.034,.036,.017]);
    oval(head,cream,[side*.084,-.075,.145],[.111,.081,.086]).rotation.z=side*.34;
    for(let i=-1;i<=1;i++){
      curved(head,0xf7e4bc,[
        [side*.133,-.071+i*.016,.195],
        [side*.179,-.078+i*.025,.207],
        [side*.219,-.085+i*.033,.194],
      ],.008,.0045);
    }
  }
  smile(head,-.111,.187,.070,.039);
  oval(head,cream,[0,-.047,.178],[.104,.055,.063]);
  oval(head,0x3a2a2a,[0,-.025,.226],[.055,.033,.029]).rotation.x=-.28;
  oval(head,0x765348,[-.017,-.012,.248],[.014,.009,.005]);
  eyes(head,[0,0,0],[.217,.184,.199],{spread:.46,up:.47,radius:.042,brow:0x76503e});
}
export function makeProp(name){
  const model=new T.Group();
  if(name==='log'){
    const cylinder=(rt,rb,depth,color,z)=>{
      const mesh=new T.Mesh(new T.CylinderGeometry(rt,rb,depth,32),material(color));
      mesh.rotation.x=Math.PI/2; mesh.position.z=z; model.add(mesh);
    };
    cylinder(.277,.288,.71,0x815035,0);
    for(const s of [-1,1]){
      cylinder(.245,.245,.015,0xe8ae63,s*.361);
      for(const r of [.065,.126,.185]){
        const ring=new T.Mesh(new T.TorusGeometry(r,.007,6,28),material(0xb87438));
        ring.position.z=s*.371; model.add(ring);
      }
    }
    for(let i=0;i<13;i++){
      const a=i*Math.PI*2/13;
      const ridge=oval(model,i%2?0x955c39:0x6c422f,[Math.cos(a)*.272,Math.sin(a)*.272,0],[.034,.021,.342]);
      ridge.rotation.z=a+Math.PI/2;
    }
    return {model,radius:.285};
  }
  if(name==='ball'){
    oval(model,0x74472e,[0,0,0],[.307,.307,.307]);
    for(let i=0;i<18;i++){
      const y=1-2*(i+.5)/18, r=Math.sqrt(1-y*y), a=i*2.39996;
      const normal=new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);
      const straw=oval(model,i%2?0xb6884b:0x996442,normal.clone().multiplyScalar(.304).toArray(),[.052,.013,.019]);
      straw.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),normal);
    }
    return {model,radius:.307};
  }
  const geo=new T.IcosahedronGeometry(1,5), pos=geo.attributes.position, colors=[];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const variation=1+.058*Math.sin(x*9+z*7)*Math.cos(y*11);
    pos.setXYZ(i,x*.326*variation,y*.235*variation,z*.303*variation);
    const color=new T.Color(Math.abs(y+x*.25-z*.14)<.20?0xf1db9b:0x607e9a);
    color.multiplyScalar(.92+.08*Math.cos(x*18+y*22+z*17));
    colors.push(color.r,color.g,color.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  model.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.89})));
  return {model,radius:.235};
}
