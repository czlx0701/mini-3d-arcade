import * as T from 'three';
import {GLTFLoader} from './vendor/examples/jsm/loaders/GLTFLoader.js';
import {RoundedBoxGeometry} from './rounded-box.mjs';
import {makeAnimal,makeProp,material} from './models.mjs?v=20261217-3';
import {directions,levels,key,move,parse,solved} from './puzzle.mjs?v=20261217-8';
import {createPuzzle} from './generator.mjs?v=20261217-8';

const el=id=>document.getElementById(id);
const boardEl=el('board'), stage=document.querySelector('.stage');
const selectors=[...document.querySelectorAll('[data-level]')];
const difficultyButtons=[...document.querySelectorAll('[data-difficulty]')];
const slowMotion=matchMedia('(prefers-reduced-motion: reduce)');
let renderer;
try {
  renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
} catch {
  el('task').textContent='这个浏览器无法打开 3D 棋盘。';
  throw new Error('WebGL 2 unavailable');
}
renderer.setPixelRatio(Math.min(1.75,devicePixelRatio||1));
renderer.setClearColor(0x000000,0);
boardEl.append(renderer.domElement);
const scene=new T.Scene(), world=new T.Group();
scene.add(world,new T.HemisphereLight(0xfff6e3,0xa29079,1.75));
const sun=new T.DirectionalLight(0xffedce,2.0);
sun.position.set(-4,8,5);
scene.add(sun);
const camera=new T.OrthographicCamera(-5,5,4,-4,.1,65);
const cameraOffset=new T.Vector3(0,14,11.75);
const cameraSlope=cameraOffset.clone().normalize();
const tileGeometry=new RoundedBoxGeometry(.974,.24,.974,2,.050);
const rockGeometry=new T.IcosahedronGeometry(1,2);
const goalGeometry=new T.PlaneGeometry(.86,.86);
goalGeometry.rotateX(-Math.PI/2);
const shadowCanvas=document.createElement('canvas');
shadowCanvas.width=shadowCanvas.height=64;
const ctx=shadowCanvas.getContext('2d');
const shade=ctx.createRadialGradient(32,32,3,32,32,30);
shade.addColorStop(0,'#23261d84'); shade.addColorStop(.52,'#23261d57'); shade.addColorStop(1,'#23261d00');
ctx.fillStyle=shade; ctx.fillRect(0,0,64,64);
const shadeTexture=new T.CanvasTexture(shadowCanvas);
const shadeMaterial=new T.MeshBasicMaterial({map:shadeTexture,transparent:true,depthWrite:false});
const textureLoader=new T.TextureLoader(), meshLoader=new GLTFLoader();
const animalAssets={elephant:"elephant-v2",beetle:"beetle-v2",otter:"otter-v2"};
const meshCache=new Map();
async function useReconstruction(actor,name){
  if(!meshCache.has(name)) meshCache.set(name,meshLoader.loadAsync('assets/'+name+'.glb'));
  let asset;
  try { asset=await meshCache.get(name); }
  catch(error){ meshCache.delete(name); console.warn('3D asset unavailable',name,error); return; }
  if(actor.root.parent!==world) return;
  const reconstructed=asset.scene.clone(true);
  const bounds=new T.Box3().setFromObject(reconstructed,true);
  if(actor.radius){
    actor.radius=(bounds.max.y-bounds.min.y)/2;
    actor.model.position.y=actor.radius;
    reconstructed.position.y=-(bounds.min.y+bounds.max.y)/2;
  }else{
    reconstructed.position.y=-bounds.min.y;
  }
  actor.model.children.forEach(child=>child.visible=false);
  actor.model.add(reconstructed);
  if(!actor.radius) fitAnimalToTile(actor);
  actor.morphs=[];
  reconstructed.traverse(node=>{
    if(node.morphTargetInfluences) actor.morphs.push(node.morphTargetInfluences);
  });
}
function fitAnimalToTile(actor){
  const model=actor.model;
  model.updateWorldMatrix(true,true);
  const inverse=model.matrixWorld.clone().invert();
  const transform=new T.Matrix4(), point=new T.Vector3();
  let radius=0,low=Infinity,high=-Infinity;
  model.traverseVisible(mesh=>{
    const positions=mesh.geometry?.getAttribute('position');
    if(!positions) return;
    transform.multiplyMatrices(inverse,mesh.matrixWorld);
    for(let i=0;i<positions.count;i++){
      point.fromBufferAttribute(positions,i).applyMatrix4(transform);
      const reach=Math.hypot(point.x,point.z);
      // Use the silhouette's full sweep across turns in the orthographic camera.
      const vertical=point.y*cameraSlope.z, depth=reach*cameraSlope.y;
      radius=Math.max(radius,reach);
      low=Math.min(low,vertical-depth);
      high=Math.max(high,vertical+depth);
    }
  });
  if(!radius||!(high>low)) return;
  const tileSpan=.95;
  const scale=Math.min(actor.baseScale,tileSpan/(2*radius),tileSpan*cameraSlope.y/(high-low));
  model.scale.setScalar(scale);
  // Keep the visible silhouette centered in the cell even when the head is high.
  model.position.z=scale*(high+low)/(2*cameraSlope.y);
}
function deform(stride,cheer=0){
  for(const weights of player.morphs??[]){
    weights[0]=Math.max(0,stride);
    weights[1]=Math.max(0,-stride);
    if(weights.length>2) weights[2]=cheer;
  }
}
const goals=levels.map(level=>{
  const map=textureLoader.load('assets/'+level.id+'-goal.png');
  map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map,transparent:true,alphaTest:.045,depthWrite:false});
});
let audio;
function chime(name){
  if(!audio||audio.state!=='running') return;
  const notes=name==='win'?[523.25,659.25,783.99,1046.50]:[name==='place'?660:330];
  notes.forEach((note,index)=>{
    const start=audio.currentTime+index*.105, osc=audio.createOscillator(), gain=audio.createGain();
    osc.type='sine'; osc.frequency.value=note;
    osc.connect(gain).connect(audio.destination);
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(.085,start+.015);
    gain.gain.exponentialRampToValueAtTime(.001,start+.22);
    osc.start(start); osc.stop(start+.24);
  });
}
function enableSound(){
  if(!window.AudioContext) return;
  audio??=new AudioContext();
  if(audio.state==='suspended') audio.resume().catch(()=>{});
}
const initialAngle=-.53;
let index=0,difficulty=0,puzzle,hasPlayed=false;
let board,state,player,props,history,owned=[],animation,celebration,facing,pointer,pending;
try {
  const saved=Number(localStorage.getItem('animal-push-difficulty'));
  if(Number.isInteger(saved)&&saved>=0&&saved<difficultyButtons.length) difficulty=saved;
} catch {
  // The controls also work when browser storage is disabled.
}
const time=()=>performance.now();
const position=([x,z])=>new T.Vector3(x-(board.w-1)/2,0,z-(board.h-1)/2);
function floorShadow(parent,y=.012){
  const shadow=new T.Mesh(goalGeometry,shadeMaterial);
  shadow.position.y=y; shadow.renderOrder=1;
  parent.add(shadow);
  return shadow;
}
function newActor(tile){
  const actor=new T.Group();
  actor.position.copy(position(tile)); world.add(actor);
  floorShadow(actor);
  return actor;
}
function makeBoard(level){
  const rimGeometry=new RoundedBoxGeometry(board.w+.14,.31,board.h+.14,3,.11);
  owned.push(rimGeometry);
  const rim=new T.Mesh(rimGeometry,material(level.rim));
  rim.position.y=-.265; world.add(rim);
  for(let z=0;z<board.h;z++) for(let x=0;x<board.w;x++){
    const tile=new T.Mesh(tileGeometry,material(level.tiles[(x+z)%2]));
    tile.position.copy(position([x,z])); tile.position.y=-.121;
    world.add(tile);
    if(board.goals.has(key(x,z))){
      const goal=new T.Mesh(goalGeometry,goals[index]);
      goal.position.copy(tile.position); goal.position.y=.007; world.add(goal);
    }
    if(board.walls.has(key(x,z))){
      const stones=new T.Group(); stones.position.copy(position([x,z])); world.add(stones);
      for(const [i,offset] of [-.22,.10,.24].entries()){
        const rock=new T.Mesh(rockGeometry,material([0x7e8580,0x9d9a83,0xa7a892][i]));
        rock.position.set(offset,i===1?.18:.12,i===2?.20:-.04);
        rock.scale.set(i===1?.32:.22,i===1?.23:.17,.29);
        rock.rotation.y=i*.9; stones.add(rock);
      }
    }
  }
}
function resize(){
  const {width,height}=boardEl.getBoundingClientRect();
  if(!width||!height||!board) return;
  const aspect=width/height, short=innerHeight<531;
  const span=Math.max((board.w+.58)/aspect,(board.h*.766+.91)/(short?.94:.83));
  const aim=new T.Vector3(0,0,short?0:-span*.026);
  camera.position.copy(aim).add(cameraOffset); camera.lookAt(aim);
  camera.left=-span*aspect/2; camera.right=span*aspect/2;
  camera.top=span/2; camera.bottom=-span/2; camera.updateProjectionMatrix();
  renderer.setSize(width,height,false);
}
function setLevel(number,regenerate=true){
  index=number; const level=levels[index];
  if(regenerate||!puzzle) puzzle=createPuzzle(difficulty,Math.random,puzzle?.map.join('/'));
  board=parse(puzzle); state=board.initial; history=[]; animation=null; celebration=null; pending=null; pointer=null;
  facing=initialAngle;
  if(player){
    for(const actor of [player,...props]){
      actor.model.traverse(node=>{
        if(!node.isMesh||!node.geometry||node.geometry.type==='BufferGeometry') return;
        const geometry=node.geometry;
        // Shared primitives are disposed with the page. Per-actor geometry can be released here.
        if(['TubeGeometry','TorusGeometry','CylinderGeometry','IcosahedronGeometry'].includes(geometry.type)) geometry.dispose();
        if(node.geometry.type==='IcosahedronGeometry'&&node.material.vertexColors) node.material.dispose();
      });
    }
  }
  world.clear(); owned.forEach(g=>g.dispose()); owned=[];
  stage.style.setProperty('--habitat','url("assets/'+level.id+'.jpg")');
  stage.style.setProperty('--habitat-portrait','url("assets/'+level.id+'-portrait.jpg")');
  el('habitat').textContent=level.title;
  el('task').hidden=hasPlayed;
  selectors.forEach((button,i)=>button.setAttribute('aria-current',String(i===index)));
  difficultyButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===difficulty)));
  el('status').textContent=level.title+' · '+difficultyButtons[difficulty].getAttribute('aria-label');
  el('undo').disabled=true; el('win').hidden=true; el('confetti').replaceChildren();
  makeBoard(level);
  player={...makeAnimal(level.animal),root:newActor(state.player)};
  player.root.add(player.model);
  player.baseScale=player.model.scale.x;
  fitAnimalToTile(player);
  player.model.rotation.order="YXZ";
  player.model.rotation.y=facing;
  if(animalAssets[level.animal]) useReconstruction(player,animalAssets[level.animal]);
  props=state.boxes.map(tile=>{
    const prop={...makeProp(level.object),root:newActor(tile)};
    prop.model.position.y=prop.radius; prop.root.add(prop.model);
    useReconstruction(prop,level.object);
    return prop;
  });
  resize();
}
function confetti(){
  const fragment=document.createDocumentFragment();
  const colors=['#ffe879','#fff9dc','#d5ec79','#f994a9','#9fe8eb'];
  for(let i=0;i<30;i++){
    const piece=document.createElement('i'); piece.className='confetto';
    piece.style.cssText='--x:'+((i*29)%100)+'%;--color:'+colors[i%5]+';--t:'+(1.3+(i%7)*.15)+'s;--delay:'+(i%6)*.07+'s;--drift:'+((i%7-3)*12)+'px';
    fragment.append(piece);
  }
  el('confetti').replaceChildren(fragment);
}
function celebrate(){
  celebration={start:time(),angle:player.model.rotation.y};
  el('win').hidden=false;
  el('status').textContent='搬到啦！';
  pending=null; confetti(); chime('win');
}
function requestMove(dir,queue=true){
  if(celebration) return;
  if(animation){
    if(queue) pending=dir;
    return;
  }
  const result=move(board,state,dir);
  if(!result) return;
  hasPlayed=true;
  el('task').hidden=true;
  const [dx,dz]=dir;
  let turn=Math.atan2(dx,dz);
  if(levels[index].animal==='beetle'&&result.pushed>=0) turn+=Math.PI;
  const turnDelta=Math.atan2(Math.sin(turn-facing),Math.cos(turn-facing));
  const pushed=props[result.pushed];
  const fromSpin=pushed?.model.quaternion.clone();
  const toSpin=fromSpin?.clone();
  if(toSpin&&levels[index].object!=='stone'){
    const roll=new T.Quaternion().setFromAxisAngle(new T.Vector3(dz,0,-dx),1/pushed.radius);
    if(levels[index].object==='log'){
      // Keep the long axis across the direction of travel as the log rolls.
      const axis=new T.Vector3(dz,0,-dx);
      const across=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),axis);
      const oldAxis=new T.Vector3(0,0,1).applyQuaternion(fromSpin);
      if(Math.abs(oldAxis.dot(axis))<.9) toSpin.copy(across);
    }
    toSpin.premultiply(roll);
  }
  history.push({state,facing,spins:props.map(p=>p.model.quaternion.clone())});
  animation={start:time(),duration:slowMotion.matches?50:pushed?240:173,from:state,to:result.state,
             dir,pushed,index:result.pushed,fromSpin,toSpin,fromFacing:facing,turnDelta};
  facing+=turnDelta;
  state=result.state; el('undo').disabled=false;
}
function place(){
  player.root.position.copy(position(state.player));
  player.model.position.y=0;
  player.model.rotation.set(0,facing,0);
  deform(0);
  player.legs.forEach(({pivot})=>pivot.rotation.set(0,0,0));
  player.accents.forEach(part=>part.rotation.set(0,0,0));
  props.forEach((prop,i)=>{
    prop.root.position.copy(position(state.boxes[i]));
    prop.model.position.y=prop.radius;
  });
}
function undo(){
  if(!history.length) return;
  const previous=history.pop();
  state=previous.state; facing=previous.facing;
  props.forEach((prop,i)=>prop.model.quaternion.copy(previous.spins[i]));
  animation=null; celebration=null; pending=null;
  el('win').hidden=true; el('confetti').replaceChildren();
  el('undo').disabled=!history.length;
  el('status').textContent='退回了一步';
  place();
}
function tick(now){
  const animal=levels[index].animal;
  if(animation){
    const a=animation, t=Math.min(1,Math.max(0,(now-a.start)/a.duration));
    const wave=Math.sin(t*Math.PI);
    const reverse=a.pushed&&animal==='beetle';
    const stride=(reverse?-1:1)*Math.sin(t*Math.PI*(animal==='beetle'?4:2));
    const progress=t*t*(3-2*t);
    player.root.position.copy(position(a.from.player)).lerp(position(a.to.player),progress);
    player.model.rotation.y=a.fromFacing+a.turnDelta*Math.min(1,t*2.8);
    const lean=a.pushed?(reverse?-.075:.17):.042;
    player.model.rotation.x=wave*lean;
    deform(stride);
    player.model.position.y=Math.abs(stride)*(animal==='otter'?.048:.03);
    for(const {pivot,phase} of player.legs) {
      pivot.rotation.x=Math.cos(phase)*stride*(animal==='beetle'?.14:.52);
      if(animal==='beetle') pivot.rotation.y=Math.cos(phase)*stride*.23;
    }
    player.accents.forEach((part,i)=>part.rotation.z=stride*(i%2?1:-1)*.13);
    if(animal==='elephant'&&a.pushed) player.accents[2].rotation.x=-wave*.22;
    if(a.pushed){
      a.pushed.root.position.copy(position(a.from.boxes[a.index])).lerp(position(a.to.boxes[a.index]),progress);
      if(levels[index].object==='stone'){
        a.pushed.model.position.y=a.pushed.radius+wave*.042;
        a.pushed.model.rotation.x=wave*.15;
      }else if(levels[index].object==='log'){
        // Advance the full arc even when it exceeds 180 degrees.
        const [dx,dz]=a.dir, axis=new T.Vector3(dz,0,-dx);
        const across=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),axis);
        const oldAxis=new T.Vector3(0,0,1).applyQuaternion(a.fromSpin);
        a.pushed.model.quaternion.copy(a.fromSpin);
        if(Math.abs(oldAxis.dot(axis))<.9) a.pushed.model.quaternion.slerp(across,Math.min(1,t*5));
        a.pushed.model.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,progress/a.pushed.radius));
      }else{
        const [dx,dz]=a.dir;
        a.pushed.model.quaternion.copy(a.fromSpin).premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(dz,0,-dx),progress/a.pushed.radius));
      }
    }
    if(t===1){
      if(a.pushed){
        a.pushed.model.quaternion.copy(a.toSpin);
        const k=key(...state.boxes[a.index]);
        if(board.goals.has(k)) chime('place');
      }
      animation=null; place();
      if(solved(board,state)) celebrate();
      else if(pending){const dir=pending; pending=null; requestMove(dir,false);}
    }
  }else if(celebration){
    const t=(now-celebration.start)/1000, turn=Math.min(1,t*3);
    const offset=initialAngle-celebration.angle;
    const angle=Math.atan2(Math.sin(offset),Math.cos(offset));
    player.model.rotation.y=celebration.angle+angle*turn;
    if(!slowMotion.matches){
      const wave=Math.sin(t*(animal==='beetle'?15:10));
      player.model.position.y=Math.abs(wave)*(animal==='beetle'?.21:.34);
      player.model.rotation.z=wave*.19;
      deform(wave,Math.abs(wave));
      if(animal==='otter') player.model.rotation.x=-Math.abs(wave)*.33;
      player.legs.forEach(({pivot,phase})=>pivot.rotation.x=Math.cos(phase)*wave*.38);
      player.accents.forEach((part,i)=>{
        part.rotation.z=wave*(i%2?.48:-.48);
        if(animal==='elephant'&&i===2) part.rotation.x=-.62-Math.abs(wave)*.42;
      });
    }
  }else if(!slowMotion.matches){
    player.accents.forEach((part,i)=>part.rotation.z=Math.sin(now*.003+i)*.045);
  }
  renderer.render(scene,camera);
}
boardEl.addEventListener('pointerdown',event=>{
  if(pointer||celebration||(event.pointerType==='mouse'&&event.button!==0)) return;
  enableSound();
  boardEl.setPointerCapture(event.pointerId);
  pointer={id:event.pointerId,x:event.clientX,y:event.clientY,committed:false};
});
function drag(event,released=false){
  const gesture=pointer;
  if(event.pointerId!==gesture?.id) return;
  if(released) pointer=null;
  if(gesture.committed) return;
  const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
  const threshold=Math.round(T.MathUtils.clamp(boardEl.clientWidth*.076,24,43));
  if(Math.max(Math.abs(dx),Math.abs(dy))<threshold) return;
  gesture.committed=true;
  requestMove(Math.abs(dx)>=Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)]);
}
boardEl.addEventListener('pointermove',event=>drag(event));
boardEl.addEventListener('pointerup',event=>drag(event,true));
for(const event of ['pointercancel','lostpointercapture']) boardEl.addEventListener(event,e=>{
  if(e.pointerId===pointer?.id) pointer=null;
});
document.addEventListener('keydown',event=>{
  if(Object.hasOwn(directions,event.key)){
    event.preventDefault(); enableSound(); requestMove(directions[event.key]);
  }else if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='z'){
    event.preventDefault(); undo();
  }
});
selectors.forEach((button,i)=>button.addEventListener('click',()=>setLevel(i)));
el('undo').addEventListener('click',undo);
el('reset').addEventListener('click',()=>setLevel(index,false));
el('shuffle').addEventListener('click',()=>setLevel(index));
difficultyButtons.forEach((button,i)=>button.addEventListener('click',()=>{
  if(difficulty===i) return;
  difficulty=i;
  try { localStorage.setItem('animal-push-difficulty',String(i)); } catch {}
  setLevel(index);
}));
el('next').addEventListener('click',()=>setLevel((index+1)%levels.length));
new ResizeObserver(resize).observe(boardEl);
setLevel(0);
renderer.setAnimationLoop(tick);
