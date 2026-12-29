// Distances in scene units. y is positive down. Each body is tracked at its foot.
export const step=1/120
export const terrain=[
 [[0,410],[495,410],[620,298],[960,298]],
 [[0,410],[455,410],[455,720],[630,720],[630,410],[960,410]],
 [[0,410],[462,410],[568,315],[615,315],[768,410],[960,410]],
 [[0,410],[960,410]],
 [[0,410],[365,410],[365,720],[552,720],[552,410],[638,410],[738,296],[960,296]],
 [[0,410],[390,410],[476,323],[568,323],[677,410],[960,410]],
 [[0,410],[370,410],[452,318],[516,318],[516,720],[688,720],[688,318],[960,318]],
 [[0,410],[355,410],[384,424],[384,720],[584,720],[584,424],[679,310],[960,310]],
 [[0,410],[368,410],[368,720],[666,720],[666,410],[765,336],[960,336]],
 [[0,410],[352,410],[421,340],[500,340],[594,410],[674,410],[756,325],[960,325]]
]
// ID 9 remains the workshop so older saves retain their meaning.
// Display order only. Saves, stars and creations use the stable IDs.
export const stages=[
 0,25,26,1,2,27,
 3,4,5,28,6,7,
 8,29,30,10,11,31,
 32,33,34,35,12,36,
 13,14,15,16,17,18,
 19,20,21,22,23,24
]
export const boards=[418,516,366,480,485,310,521,477,509,298]
export const challenge=[
 {scene:4,goal:0},{scene:5,goal:0,star:[644,157]},
 {scene:4,goal:1,pad:true},{scene:5,goal:1,pad:true,star:[602,166]},
 {scene:6,goal:0,mill:[426,161]},{scene:6,goal:1,pad:true,mill:[426,161]},
 {scene:7,goal:0,star:[658,150]},
 {scene:7,goal:1,both:true,star:[585,184]},
 {scene:9,goal:1,both:true,star:[556,171]},
 {scene:8,goal:0,mill:[461,169],lift:true},
 {scene:8,goal:1,mill:[450,220],lift:true,pad:true},
 {scene:8,goal:1,mill:[482,156],lift:true,both:true},
 {scene:9,goal:0,star:[405,181],second:[634,182]},
 {scene:9,goal:1,pad:true,star:[415,216],second:[624,190]},
 {scene:8,goal:1,mill:[434,166],lift:true,both:true,star:[657,196],relay:true},
 {scene:3,goal:0,setup:{wheel:{on:'rack'}}},
 {scene:3,goal:1,setup:{wheel:{on:'rack'}}},
 {scene:3,goal:2},
 {scene:3,goal:0,star:[566,177]},
 {scene:5,goal:1,star:[602,166],setup:{board:{on:'land',x:310,dir:0},wheel:{on:'apple'}}},
 {scene:4,goal:0,setup:{board:{on:'land',x:485,dir:0}}},
 {scene:3,goal:1,pad:true},
 {scene:1,goal:1,pad:true},
 {scene:0,goal:1,pad:true,setup:{wheel:{on:'apple'}}},
 {scene:4,goal:1,pad:true,setup:{balloon:{on:'apple'}}},
 {scene:4,goal:1,pad:true,setup:{wheel:{on:'apple'}}},
 {scene:3,goal:0,mill:[460,166]}
]
export function height(path,x){
 for(let i=1;i<path.length;i++){
  const [u,v]=path[i-1], [a,b]=path[i]
  if(x<=a)return v+(b-v)*(x-u)/(a-u)
 }
 return path.at(-1)[1]
}
export function initial(id=0){
 const parts={fan:{on:'rack',dir:0},balloon:{on:'rack'},board:{on:'rack',dir:0},spring:{on:'rack'},wheel:{on:'car'}}
 // Two ready-made toys in the workshop. Their fittings can be swapped.
 if(id===9){
  parts.balloon.on='apple'
  parts.fan.on='car'
 }
 return Object.assign(parts,structuredClone(challenge[id-10]?.setup||{}))
}
export function plank(scene,p){
 const x=p.x, floor=t=>height(terrain[scene],t)
 const l=x-202,r=x+202
 const y1=floor(l), y2=Math.min(floor(r),...terrain[scene].filter(([u])=>u>l&&u<r).map(([,v])=>v))
 // The trestle props up the high end when placed on level ground.
 return [[l,y1-(p.dir===2?112:0)],[r,y2-(p.dir===1?112:0)]]
}
export function road(scene,parts,x){
 let y=height(terrain[scene],x)
 if(parts.board.on==='land'){
  const path=plank(scene,parts.board)
  if(x>=path[0][0]&&x<=path[1][0])y=Math.min(y,height(path,x))
 }
 return y
}
export function start(id,parts){
 const spec=challenge[id-10]||{scene:Math.floor(id/3),goal:id===9?3:id%3}
 const {scene,goal,mill}=spec
 const body=(key,x,r)=>({key,x,r,y:road(scene,parts,x),vx:0,vy:0,angle:0,rolling:0})
 const car=body('car',122,53)
 return {...spec,open:!mill,crossed:false,spun:false,lit:false,lit2:false,parked:false,delivered:false,parts,car,bodies:goal===1||goal===3?[car,body('apple',264,33)]:[car],time:0,won:false}
}
export function wind(fan,x,y){
 if(fan.on!=='land')return false
 const dx=x-fan.x,dy=y-fan.y,a=fan.dir*Math.PI/2
 const along=dx*Math.cos(a)+dy*Math.sin(a)
 return along>=0&&along<=355&&Math.abs(dy*Math.cos(a)-dx*Math.sin(a))<68
}
export function tick(w){
 if(w.won)return
 const {parts:p,scene,goal,bodies}=w, floor=x=>w.lift&&w.spun&&x>=368&&x<=666?Math.min(410,road(scene,p,x)):road(scene,p,x)
 const f=p.fan, a=f.dir*Math.PI/2
 w.time+=step
 for(const b of bodies){
  if(b.y>610)continue
  const wheel=p.wheel.on===b.key
  const g=900-(p.balloon.on===b.key?720:0)
  const push=f.on===b.key||wind(f,b.x,b.y-42)?920:0
  const surface=floor(b.x)
  const contact=b.y>=surface-.2&&b.vy>=0
  let ax=push*Math.cos(a),ay=g+push*Math.sin(a)
  if(contact){
   const slope=(floor(b.x+1)-floor(b.x-1))/2
   const m=Math.abs(slope)>2?0:slope
   ax+=(wheel?390:0)+ay*m
   if(!wheel&&b.key==='car')ax-=Math.sign(b.vx)*Math.min(110,Math.abs(b.vx)/step)
   if(p.spring.on==='land'&&Math.abs(b.x-p.spring.x)<34&&!b.bounced){
    b.vy=-595
    b.bounced=true
   }
  }
  b.vx+=(ax-b.vx*(contact?1.65:.12))*step
  const prev=b.x
  b.x=Math.max(48,Math.min(915,b.x+b.vx*step))
  if(b.x===48||b.x===915)b.vx=0
  b.vy+=ay*step
  b.y+=b.vy*step
  const next=floor(b.x)
  if(b.y>next+18&&surface-next>6){
   b.x=prev
   b.vx=0
  }else if(b.y>=next||(contact&&next-surface<6&&b.vy>=0)){
   b.y=next
   b.vy=0
  }
  b.rolling+=(b.x-prev)/22
  b.angle+=(Math.atan2(floor(b.x+12)-floor(b.x-12),24)-b.angle)*.16
 }
 const [car,apple]=bodies
 if(apple&&apple.y<460&&car.y<460&&Math.abs(car.y-apple.y)<82&&apple.x>=car.x&&apple.x-car.x<80){
  const mid=(apple.x*.42+car.x+40*.58)/1.42
  car.x=mid-40; apple.x=mid+40
  for(const b of bodies)if(Math.abs(b.y-floor(b.x))<8&&b.vy>=0)b.y=floor(b.x)
  if(car.vx>apple.vx)car.vx=apple.vx=(car.vx+apple.vx*.42)/1.42
 }
 const ty=height(terrain[scene],826)
 const near=b=>Math.abs(b.x-826)<48&&Math.abs(b.y-ty)<66
 if(goal<2){
  const cargo=goal===0?car:apple
  if(w.star){
   const [x,y]=w.star
   if(Math.hypot(cargo.x-x,cargo.y-(goal===0?72:34)-y)<64)w.lit=true
  }
  if(w.second&&w.lit){
   const [x,y]=w.second
   if(Math.hypot(cargo.x-x,cargo.y-(goal===0?72:34)-y)<64)w.lit2=true
  }
  if(w.mill){
   const [x,y]=w.mill
   if(wind(f,x,y)||bodies.some(b=>Math.hypot(b.x-x,b.y-65-y)<78))w.spun=true
  }
  // The starting plate must stay pressed. The rotor latches once spun.
  w.open=(!w.pad||(Math.abs(car.x-122)<65&&car.y>375))&&(!w.mill||w.spun)
  if(!w.open&&cargo.x>710){
   cargo.x=710
   cargo.vx=0
  }
  if(near(cargo)&&w.open)w.delivered=true
  if(w.relay&&car.x>481&&car.x<585&&Math.abs(car.y-410)<16)w.crossed=true
  if(w.both&&car.x>717&&Math.abs(car.y-ty)<72)w.parked=true
  w.won=w.delivered&&(!w.star||w.lit)&&(!w.second||w.lit2)&&(!w.both||w.parked)&&(!w.relay||w.crossed)
 }
 if(goal===2){
  const hub=ty-hubHeight(scene)
  w.won=bodies.some(b=>Math.hypot(b.x-826,b.y-72-hub)<90)||wind(f,826,hub)
 }
}
export const hubHeight=scene=>[65,152,196,201][scene]
