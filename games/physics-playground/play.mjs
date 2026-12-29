import {initial,start,tick,step,terrain,height,road,hubHeight} from './world.mjs'
import {at,part,vehicle,goalArt,backdrop,tokens,toys,position} from './art.mjs'
const $=s=>document.querySelector(s), svg=$('#world'), dialog=$('dialog')
const paths={
 map:'M3 7L12 3L21 7L29 3V25L21 29L12 25L3 29ZM12 3V25M21 7V29',
 undo:'M13 4L4 13L13 21M5 13H18Q29 13 27 27',
 save:'M16 28Q-4 14 5 6Q11 1 16 10Q22 1 28 7Q35 15 16 28Z',
 hint:'M12 22Q0 10 11 5Q17 1 23 7Q29 13 20 22ZM13 27H19',
 run:'M9 5V27L27 16Z',back:'M5 5V14H14M6 14A11 11 0 1 1 8 24',
 more:'M5 16H27M17 5L28 16L17 27',home:'M3 15L16 4L29 15H26V28H6V15Z',
 reset:'M5 10H27M11 10V5H21V10M8 10L10 28H23L25 10M16 15V23',
 album:'M4 5H28V27H4ZM5 23L13 15L18 20L23 15L27 20M20 10H21',
 close:'M7 7L25 25M25 7L7 25',check:'M4 16L13 25L28 7'
}
const icon=k=>`<svg viewBox="0 0 32 32"><path d="${paths[k]}" stroke="#293956" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round" fill="${({save:'#ff7690',hint:'#ffcf48',run:'#fff',map:'#8edfd3',home:'#ffad58'})[k]||'none'}"/></svg>`
for(const k of Object.keys(paths))if($('#'+k))$('#'+k).innerHTML=icon(k)
$('#mapHome').innerHTML=icon('home')
// Dispatch a single tap even when the browser suppresses clicks after a drag.
for(const button of document.querySelectorAll('nav button')){
 button.addEventListener('touchend',event=>{
  event.preventDefault()
  const {clientX,clientY}=event.changedTouches[0]
  if(button.contains(document.elementFromPoint(clientX,clientY)))button.click()
 },{passive:false})
}
const key='invention-yard-v1'
let data={id:0,levels:{},stars:{},album:[]}
try{data=JSON.parse(localStorage.getItem(key))||data}catch{}
let id=data.id, parts=data.levels[id]||initial(id), w=start(id,parts), history=[], drag, rack, tall
let running=false, demo=!data.levels[id], last=0, acc=0, time=0, hint=0, victory=0, idle=0
function persist(){
 data.levels[id]=parts; data.id=id
 try{localStorage.setItem(key,JSON.stringify(data))}catch{}
}
function edit(){
 demo=false;running=false;drag=null;victory=hint=0;idle=time
 w=start(id,parts);persist();buttons();draw()
}
function buttons(){
 const on=running&&!demo
 $('#run').innerHTML=icon(on?'back':'run')
 $('#run').classList.toggle('back',on)
 $('#run').ariaLabel=on?'回到运行前':'播放'
 $('#more').hidden=!w.won
 $('#undo').disabled=on||!history.length
 $('#hint').disabled=on
}
function layout(){
 tall=matchMedia("(orientation:portrait)").matches
 svg.setAttribute('viewBox',tall?'0 -130 960 1080':'0 54 960 552')
 rack=tall?{board:[225,590],fan:[492,590],balloon:[753,598],spring:[342,816],wheel:[630,816]}:
 {board:[151,523],fan:[347,523],balloon:[515,528],spring:[686,523],wheel:[844,523]}
 $('#skyline').innerHTML=backdrop(w.scene)
 $('#shelf').innerHTML='<path d="M0 452H960V1800H0Z" fill="#d78c56" stroke="#ad694c" stroke-width="6"/><path d="M0 459H960" stroke="#ffbd77" stroke-width="6"/>'+Object.entries(rack).map(([k,[x,y]])=>at(x,y,
 `<rect x="-${k==='board'?102:69}" y="-63" width="${k==='board'?204:138}" height="126" rx="40" stroke="#b96a45" fill="#ffe6ae"/><g opacity=".16">${toys[k]}</g>`,tall?1.42:1)).join('')
 draw()
}
function draw(){
 const state=drag?.preview||w
 let art=goalArt(state,time)
 for(const k of ['board','spring','fan','balloon','wheel']){
  if(state.parts[k].on==='land')art+=part(state,k,rack,time,!running)
 }
 for(const b of state.bodies)art+=vehicle(b)
 for(const k of ['fan','balloon','wheel','board','spring']){
  const p=state.parts[k]
  if(p.on==='land')continue
  const [x,y]=rack[k]
  const a=part(state,k,rack,time,!running)
  art+=p.on==='rack'&&tall?at(x,y,at(-x,-y,a),1.42):a
 }
 $('#scene').innerHTML=art
 let fx=''
 if(drag?.preview){
  const [x,y]=position(state,drag.k,rack)
  fx=at(x,y,'<circle r="63" stroke="#fff" fill="none" stroke-dasharray="9 12" stroke-width="7"/>')+
    at(drag.x,drag.y-85,toys[drag.k],.78,0,'opacity=".64"')
 }else if(victory){
  fx=Array.from({length:24},(_,i)=>{
   const a=i*2.4,r=Math.min(1,(time-victory)*2)*(80+i*6)
   return at(794+Math.cos(a)*r,230+Math.sin(a)*r,`<path d="M0 -12L4 -4L13 0L4 4L0 13L-4 4L-13 0L-4 -4Z" fill="${['#ffe05e','#ff7797','#adffdf'][i%3]}" stroke="white" stroke-width="2"/>`,Math.max(0,1-(time-victory)/2))
  }).join('')
 }else if(hint||(!running&&time-idle>9&&!history.length)){
  const bridge=w.scene===1&&w.goal!==2
  const k=hint&&!bridge?'fan':'board', [x,y]=position(w,k,rack)
  const [tx,ty]=bridge?[515,397]:w.goal===2?[704,height(terrain[w.scene],826)-hubHeight(w.scene)]:[82,320]
  const t=hint?Math.min(1,((time-hint)%2.5)/1.8):.1*Math.sin(time*4)
  fx=at(x+(tx-x)*t,y+(ty-y)*t, `<circle r="44" stroke="white" stroke-width="6" fill="#fff4"/><path d="M0 5V-19Q9 -30 16 -19V-1Q52 -3 49 22L41 48H6L-16 20Q-21 5 0 12Z" fill="#ffdcad"/>`,tall?1.4:1)
 }
 $('#effects').innerHTML=fx
}
function point(e){
 const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
 return {x:pt.x,y:pt.y}
}
function placement(k,x,y){
 const p={...parts[k],on:'rack'}
 if(y>461)return p
 const b=w.bodies.filter(b=>Math.abs(b.x-x)<100&&Math.abs(b.y-90-y)<138).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0]
 if(b&&['fan','balloon','wheel'].includes(k))return {...p,on:b.key}
 if(k==='board'){
  const center=[418,516,366,480][w.scene]
  const u=Math.abs(x-center)<215?center:Math.max(208,Math.min(752,x))
  if([u-202,u+202].some(a=>height(terrain[w.scene],a)>500))return p
  return {...p,on:'land',x:u}
 }
 if(k==='spring'||k==='fan'){
  x=Math.max(52,Math.min(910,x))
  if(w.scene===1&&x>370&&x<630)x=430
  const floor=road(w.scene,parts,x)
  return {...p,on:'land',x,y:Math.max(118,Math.min(floor-47,y))}
 }
 return p
}
svg.onpointerdown=e=>{
 const el=e.target.closest('[data-part]')
 if(demo)edit()
 if(running||drag)return
 if(!el)return
 const k=el.dataset.part
 drag={k,origin:point(e),pointer:e.pointerId}
 svg.setPointerCapture(e.pointerId);hint=0;idle=time
}
svg.onpointermove=e=>{
 if(!drag||drag.pointer!==e.pointerId)return
 const {x,y}=point(e),{origin,k}=drag
 if(!drag.preview&&Math.hypot(x-origin.x,y-origin.y)<16)return
 drag.x=x;drag.y=y
 drag.preview=start(id,{...parts,[k]:placement(k,x,y)})
 draw()
}
svg.onpointerup=e=>{
 if(!drag||drag.pointer!==e.pointerId)return
 const {k,preview}=drag
 let next=preview?.parts
 if(!next&&['board','fan'].includes(k)){
  next=structuredClone(parts)
  next[k].dir=(next[k].dir+1)%(k==='fan'?4:3)
 }
 if(next&&JSON.stringify(next)!==JSON.stringify(parts)){history.push(parts);parts=next}
 edit()
}
svg.onpointercancel=()=>{drag=null;draw()}
function play(){
 if(running&&!demo)return edit()
 drag=null;hint=0;demo=false;running=true;acc=0
 w=start(id,parts);buttons()
}
$('#run').onclick=play
$('#undo').onclick=()=>{parts=history.pop()||parts;edit()}
$('#hint').onclick=()=>{edit();hint=time}
$('#save').onclick=()=>{
 data.album.unshift({id,parts:structuredClone(parts)})
 data.album=data.album.slice(0,18);persist()
 $('#save').innerHTML=icon('check')
 setTimeout(()=>$('#save').innerHTML=icon('save'),900)
}
function select(n,build){
 id=n;parts=build||data.levels[id]||initial(id);history=[]
 dialog.close();edit();layout()
}
$('#more').onclick=()=>select((id+1)%10)
function menu(album=false){
 if(demo)edit()
 drag=null
 const grid=$('#grid')
 grid.replaceChildren()
 const cards=album?data.album:Array.from({length:10},(_,id)=>({id}))
 for(const {id:n,parts:p} of cards){
  const btn=document.createElement('button')
  const s=Math.floor(n/3)
  btn.className=!album&&id===n?'active':''
  btn.ariaLabel=['胡萝卜','苹果','风车','试验场'][n===9?3:n%3]+(s+1)
  const shape=terrain[s].map(([x,y])=>[x/5,85+(y-410)*.32].join(' ')).join(' L')
  const mini=p?start(n,p):null
  const image=mini?at(0,0,goalArt(mini,0)+mini.bodies.map(vehicle).join('')+Object.keys(p).map(k=>part(mini,k,rack,0,false)).join(''),.2):
   at(92,51,tokens[n===9?3:n%3],.83)
  btn.innerHTML=`<svg viewBox="0 0 192 112" stroke="#293956" stroke-width="4" stroke-linejoin="round"><path d="M${shape}V120H0Z" fill="#8ad473" stroke="#54aa77"/>${image}${data.stars[n]&&!album?at(161,23,'<path d="M0 -18L6 -7L19 -4L10 5L12 18L0 12L-12 18L-10 4L-19 -4L-6 -7Z" fill="#ffcf39"/>'):''}</svg>`
  btn.onclick=()=>select(n,p)
  grid.append(btn)
 }
 $('#album').disabled=!data.album.length
 $('#album').innerHTML=icon(album?'map':'album')
 $('#album').onclick=()=>menu(!album)
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
$('#map').onclick=()=>menu()
$('#close').onclick=()=>dialog.close()
$('#reset').onclick=()=>{dialog.close();history.push(parts);parts=initial(id);edit()}
function frame(ms){
 const dt=Math.min(.16,(ms-last)/1000);last=ms
 if(!dialog.open){
  time+=dt
  if(running&&!w.won){
   acc+=dt*(demo?1.65:1.18)
   while(acc>=step){tick(w);acc-=step}
   if(w.won){data.stars[id]=true;victory=time;persist();buttons()}
   if(demo&&w.time>3.3)edit()
  }
  if(hint&&time-hint>5){hint=0;draw()}
  if(!drag&&(running||hint||(time-idle>9&&!history.length)||parts.fan.on==="land"))draw()
 }
 requestAnimationFrame(frame)
}
addEventListener('resize',()=>{drag=null;layout()})
running=demo;layout();buttons();requestAnimationFrame(frame)
