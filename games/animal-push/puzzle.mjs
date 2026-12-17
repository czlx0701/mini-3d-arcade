export const directions = {ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]};
export const levels = [
  {id:'jungle',animal:'elephant',object:'log',title:'雨林',tiles:[0xbcc47e,0xa6b368],rim:0x627844},
  {id:'savanna',animal:'beetle',object:'ball',title:'草原',tiles:[0xf1cd88,0xe8b96d],rim:0xac7548},
  {id:'coast',animal:'otter',object:'stone',title:'海湾',tiles:[0xd2e2c1,0xb8d8bd],rim:0x4c9382},
];
export function parse(level) {
  const walls=new Set(), goals=new Set(), boxes=[];
  let player;
  level.map.forEach((row,z)=>[...row].forEach((tile,x)=>{
    if(tile==='#') walls.add(key(x,z));
    if('G*+'.includes(tile)) goals.add(key(x,z));
    if('b*'.includes(tile)) boxes.push([x,z]);
    if('p+'.includes(tile)) player=[x,z];
  }));
  return {w:level.map[0].length,h:level.map.length,walls,goals,initial:{player,boxes}};
}
export const key=(x,z)=>x+','+z;
export const solved=(board,state)=>state.boxes.every(box=>board.goals.has(key(...box)));
export function move(board,state,[dx,dz]){
  const [x,z]=state.player;
  const player=[x+dx,z+dz];
  const blocked=([a,b])=>a<0||a>=board.w||b<0||b>=board.h||board.walls.has(key(a,b));
  const boxAt=([a,b])=>state.boxes.findIndex(([i,j])=>i===a&&j===b);
  if(blocked(player)) return null;
  const pushed=boxAt(player);
  if(pushed<0) return {state:{player,boxes:state.boxes},pushed};
  const target=[x+2*dx,z+2*dz];
  if(blocked(target)||boxAt(target)>=0) return null;
  return {pushed,state:{player,boxes:state.boxes.map((box,i)=>i===pushed?target:box)}};
}
