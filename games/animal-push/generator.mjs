const settings=[
  {width:5,height:5,boxes:1,walls:[0,2],pulls:[2,6],pushes:[1,3]},
  {width:6,height:5,boxes:2,walls:[1,4],pulls:[6,12],pushes:[4,7]},
  {width:6,height:6,boxes:3,walls:[3,6],pulls:[12,22],pushes:[8,16]},
];
const offsets=[[1,0],[-1,0],[0,1],[0,-1]];
const draw=(rng,list)=>list[Math.floor(rng()*list.length)];
const range=(rng,[min,max])=>min+Math.floor(rng()*(max-min+1));
const sorted=boxes=>boxes.slice().sort((a,b)=>a-b);

function layout(width,height,walls,goals){
  const size=width*height;
  const links=Array.from({length:size},(_,i)=>{
    const x=i%width,z=Math.floor(i/width);
    return offsets.map(([dx,dz])=>{
      const a=x+dx,b=z+dz,next=b*width+a;
      return a>=0&&a<width&&b>=0&&b<height&&!walls.has(next)?next:-1;
    });
  });
  const viable=new Set(goals), queue=[...goals];
  // A box in a square outside this set cannot reach any goal, even alone.
  for(let i=0;i<queue.length;i++){
    const box=queue[i];
    for(let d=0;d<4;d++){
      const prev=links[box][d];
      if(prev<0||links[prev][d]<0||viable.has(prev)) continue;
      viable.add(prev); queue.push(prev);
    }
  }
  return {width,height,size,walls,goals,links,viable};
}
function reachable(board,boxes,player){
  const cells=[player],seen=new Uint8Array(board.size);
  let anchor=player;
  seen[player]=1;
  for(let i=0;i<cells.length;i++) for(const next of board.links[cells[i]]){
    if(next<0||seen[next]||boxes.includes(next)) continue;
    seen[next]=1; cells.push(next); anchor=Math.min(anchor,next);
  }
  return {seen,cells,anchor};
}
function solve(board,startBoxes,startPlayer,maxPushes=16,maxStates=4200){
  const queue=[{boxes:startBoxes,player:startPlayer,pushes:0}],seen=new Set();
  for(let i=0;i<queue.length&&seen.size<maxStates;i++){
    const {boxes,player,pushes}=queue[i];
    const walk=reachable(board,boxes,player);
    const id=boxes.join(',')+'|'+walk.anchor;
    if(seen.has(id)) continue;
    seen.add(id);
    if(boxes.every(box=>board.goals.has(box))) return pushes;
    if(pushes===maxPushes) continue;
    for(const box of boxes) for(let d=0;d<4;d++){
      const target=board.links[box][d], stand=board.links[box][d^1];
      if(stand<0||!walk.seen[stand]||!board.viable.has(target)||boxes.includes(target)) continue;
      const after=sorted(boxes.map(p=>p===box?target:p));
      queue.push({boxes:after,player:box,pushes:pushes+1});
    }
  }
  return null;
}
function toMap(board,boxes,player){
  const rows=[];
  for(let z=0;z<board.height;z++){
    let row='';
    for(let x=0;x<board.width;x++){
      const i=z*board.width+x,goal=board.goals.has(i);
      row+=board.walls.has(i)?'#':i===player?(goal?'+':'p'):boxes.includes(i)?(goal?'*':'b'):goal?'G':'.';
    }
    rows.push(row);
  }
  return rows;
}
function candidate(rng,config){
  const {width,height}=config;
  const all=Array.from({length:width*height},(_,i)=>i);
  const interior=all.filter(i=>i%width>0&&i%width<width-1&&i>=width&&i<width*(height-1));
  const walls=new Set(),goals=new Set();
  const wallCount=range(rng,config.walls);
  while(walls.size<wallCount) walls.add(draw(rng,interior.filter(i=>!walls.has(i))));
  while(goals.size<config.boxes) goals.add(draw(rng,interior.filter(i=>!walls.has(i)&&!goals.has(i))));
  const board=layout(width,height,walls,goals);
  let boxes=sorted([...goals]),player=draw(rng,all.filter(i=>!walls.has(i)&&!goals.has(i)));
  const history=new Set([boxes.join(',')]);
  const desired=range(rng,config.pulls);
  for(let step=0;step<desired;step++){
    const {seen}=reachable(board,boxes,player);
    const choices=[];
    for(const box of boxes) for(let d=0;d<4;d++){
      const from=board.links[box][d];
      if(from<0||!seen[from]) continue;
      const stand=board.links[from][d];
      if(stand<0||boxes.includes(stand)) continue;
      const after=sorted(boxes.map(i=>i===box?from:i));
      if(!history.has(after.join(','))) choices.push({after,stand});
    }
    if(!choices.length) break;
    // Favor opening with each object off a goal while letting routes vary.
    const favored=choices.filter(choice=>!goals.has(choice.stand)&&
      choice.after.filter(i=>goals.has(i)).length<=boxes.filter(i=>goals.has(i)).length);
    const choice=draw(rng,favored.length&&rng()<.75?favored:choices);
    ({after:boxes,stand:player}=choice);
    history.add(boxes.join(','));
  }
  const [min,max]=config.pushes;
  const pushes=solve(board,boxes,player,max);
  if(pushes===null||pushes<min) return null;
  const starts=reachable(board,boxes,player).cells.filter(i=>!goals.has(i));
  if(starts.length) player=draw(rng,starts);
  return {map:toMap(board,boxes,player),pushes};
}

// Last resort if the bounded generation search produces no candidate.
const reserves=[
  [
    [".....",".p...","..G..",".b...","....."],
    ["..p..",".G#..",".....",".b.#.","....."],
    [".....","....p",".....",".b.G.","....."],
  ],
  [
    ["......",".bb##.","....G.",".G##..","p....."],
    ["......",".G##b.","p.#...","...*..","......"],
    ["......",".Gb.b.",".#.#..","..G...","..p..."],
  ],
  [
    ["......","..b...",".bp*G.",".###..",".#.#G.","......"],
    ["......",".#G#b.","..G.G.",".b.##.",".#.pb.","......"],
    ["p.....","..#b#.",".#G...",".G.##.",".Gbb..","......"],
    ["......",".#..#.",".G##G.",".b#.G.",".b.b.p","......"],
  ],
];
function mirror(map,rng){
  const rows=rng()<.5?[...map].reverse():map;
  return rng()<.5?rows.map(row=>[...row].reverse().join('')):rows;
}
export function createPuzzle(difficulty,rng=Math.random,previous=''){
  const config=settings[difficulty];
  for(let i=0;i<28;i++){
    const result=candidate(rng,config);
    if(result&&result.map.join('/')!==previous) return result;
  }
  const alternatives=reserves[difficulty].flatMap(map=>[map,mirror(map,rng),[...map].reverse(),map.map(row=>[...row].reverse().join(''))])
    .filter(map=>map.join('/')!==previous);
  const map=draw(rng,alternatives);
  if(!map) throw new Error('No verified board for this difficulty');
  return {map,pushes:solveMap(map)};
}
export function solveMap(map){
  const boxes=[],walls=new Set(),goals=new Set();
  const width=map[0].length;
  let player=-1;
  map.forEach((row,z)=>[...row].forEach((tile,x)=>{
    const i=z*width+x;
    if('G*+'.includes(tile)) goals.add(i);
    if('b*'.includes(tile)) boxes.push(i);
    if('p+'.includes(tile)) player=i;
    if(tile==='#') walls.add(i);
  }));
  if(player<0||!boxes.length||boxes.length!==goals.size) return null;
  return solve(layout(width,map.length,walls,goals),boxes,player);
}
