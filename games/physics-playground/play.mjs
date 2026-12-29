import {initial,start,tick,step,terrain,height,road,hubHeight,stages,boards} from './world.mjs'
import {at,part,vehicle,goalArt,backdrop,tokens,toys,position,star,plate} from './art.mjs'
const $=s=>document.querySelector(s), svg=$('#world'), dialog=$('dialog')
const paths={
 map:'M3 7L12 3L21 7L29 3V25L21 29L12 25L3 29ZM12 3V25M21 7V29',
 undo:'M13 4L4 13L13 21M5 13H18Q29 13 27 27',
 save:'M16 28Q-4 14 5 6Q11 1 16 10Q22 1 28 7Q35 15 16 28Z',
 hint:'M12 22Q0 10 11 5Q17 1 23 7Q29 13 20 22ZM13 27H19',
 run:'M9 5V27L27 16Z',back:'M5 5V14H14M6 14A11 11 0 1 1 8 24',
 more:'M5 16H27M17 5L28 16L17 27',home:'M3 15L16 4L29 15H26V28H6V15Z',
 reset:'M5 4V13H14M6 13A11 11 0 1 1 8 24M13 17L16 20L22 14',
 album:'M4 5H28V27H4ZM5 23L13 15L18 20L23 15L27 20M20 10H21',
 close:'M7 7L25 25M25 7L7 25',check:'M4 16L13 25L28 7'
}
const icon=k=>`<svg viewBox="0 0 32 32"><path d="${paths[k]}" stroke="#293956" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round" fill="${({save:'#ff7690',hint:'#ffcf48',run:'#fff',map:'#8edfd3',home:'#ffad58'})[k]||'none'}"/></svg>`
for(const k of Object.keys(paths))if($('#'+k))$('#'+k).innerHTML=icon(k)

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
 const number=stages.indexOf(id)+1
 $('#skyline').innerHTML=backdrop(w.scene)+at(68,117,`<circle r="37" fill="#fff7d9"/><text y="15" font-size="42" text-anchor="middle" fill="#293956" stroke="none" font-weight="900">${number||'∞'}</text>`)
 $('#shelf').innerHTML='<path d="M0 452H960V1800H0Z" fill="#d78c56" stroke="#ad694c" stroke-width="6"/><path d="M0 459H960" stroke="#ffbd77" stroke-width="6"/>'+Object.entries(rack).map(([k,[x,y]])=>at(x,y,
 `<rect x="-${k==='board'?102:69}" y="-63" width="${k==='board'?204:138}" height="126" rx="40" stroke="#b96a45" fill="#ffe6ae"/><g opacity=".16">${toys[k]}</g>`,tall?1.42:1)).join('')
 draw()
}
function tip(w){
 if(id===25)return ['wheel',155,388]
 if(id===26)return ['wheel',264,385]
 if(id===28)return ['spring',460,380]
 if(id===29)return ['spring',545,365]
 if(id===30)return ['fan',122,330]
 if(id===36)return ['fan',365,166]
 if(w.pad&&parts.wheel.on!=='apple')return ['wheel',264,385]
 if(w.goal===2)return ['fan',704,height(terrain[w.scene],826)-hubHeight(w.scene)]
 if(w.lift&&parts.fan.on!=='land')return ['fan',365,w.mill[1]]
 if(([1,4,5,6].includes(w.scene)||id===16)&&parts.board.on!=='land')return ['board',boards[w.scene],379]
 if([12,33,34,35].includes(id))return ['balloon',264,301]
 if(id===31||id===32)return ['wheel',264,385]
 if(id>=10){
  const x=[635,532,635,550,356,380,600,320,320,330,340,355,370,280,532][id-10]
  if(id===22&&parts.fan.on!=='land')return ['fan',365,161]
  if(id===23&&parts.fan.on!=='apple')return ['fan',264,340]
  if((id===17||id===18)&&parts.fan.on!=='car')return ['fan',122,335]
  return ['spring',x,375]
 }
 return ['fan',82,320]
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
  const advice=tip(w)
  const k=advice[0], [x,y]=position(w,k,rack)
  const [,tx,ty]=advice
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
  const center=boards[w.scene]
  const u=Math.abs(x-center)<215?center:Math.max(208,Math.min(752,x))
  if([u-202,u+202].some(a=>height(terrain[w.scene],a)>500))return p
  return {...p,on:'land',x:u}
 }
 if(k==='spring'||k==='fan'){
  x=Math.max(52,Math.min(910,x))
  if(w.scene===1&&x>370&&x<630)x=430
  if(k==='spring'){
   if(w.scene===5&&Math.abs(x-535)<42)x=540
   if(w.scene===9&&Math.abs(x-362)<26)x=370
   if(w.lift&&x>=368&&x<=666)x=532
   else if(road(w.scene,parts,x)>500)x=terrain[w.scene].find(([,v])=>v>500)[0]-12
  }
  if(w.mill&&k==='fan'&&Math.abs(x-w.mill[0])<95&&Math.abs(y-w.mill[1])<90){
   x=365;y=w.mill[1]
  }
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
$('#more').onclick=()=>{
 const next=stages[stages.indexOf(id)+1]
 if(next===undefined)menu()
 else select(next)
}
const chapter=n=>Math.floor(stages.indexOf(n)/6)
function menu(album=false,page=Math.max(0,chapter(id))){
 if(demo)edit()
 drag=null
 const grid=$('#grid'),tabs=$('#tabs')
 grid.replaceChildren()
 tabs.replaceChildren()
 for(let i=0;i<stages.length/6;i++){
  const tab=document.createElement('button')
  tab.textContent=(6*i+1)+'–'+(6*i+6)
  tab.setAttribute('aria-pressed',!album&&page===i)
  tab.classList.toggle('here',chapter(id)===i)
  tab.onclick=()=>menu(false,i)
  tabs.append(tab)
 }
 const cards=album?data.album:stages.slice(page*6,page*6+6).map(id=>({id}))
 for(const {id:n,parts:p} of cards){
  const btn=document.createElement('button')
  const mini=start(n,p||initial(n)),s=mini.scene
  const active=!album&&id===n
  btn.classList.toggle('active',active)
  if(active)btn.setAttribute('aria-current','step')
  const num=stages.indexOf(n)+1
  btn.ariaLabel=(num?'第'+num+'关 ':'')+['胡萝卜','苹果','风车','试验场'][mini.goal]+(active?' 当前关':'')
  btn.style.background=['#a2e7d5','#8cd5ff','#dfcaff','#ffdea2','#ffc59c','#cec1fd','#93dbe2','#f5bede','#87d6fc','#ffdb94'][s]
  const shape=terrain[s].map(([x,y])=>[x/5,92+(y-410)*.3].join(' ')).join(' L')
  const supplied=mini.setup?.balloon?at(0,0,toys.balloon,.74):mini.setup?.wheel?.on==='apple'?at(0,0,toys.wheel,1.4):null
  const items=[supplied,mini.pad&&plate,mini.mill&&tokens[2],mini.star&&star,mini.second&&star,mini.both&&tokens[3],tokens[mini.goal]].filter(Boolean)
  const image=p?at(0,8,goalArt(mini,0)+mini.bodies.map(vehicle).join('')+Object.keys(p).filter(k=>p[k].on!=='rack').map(k=>part(mini,k,rack,0,false)).join(''),.2):
   items.map((item,i)=>at(106+(i-(items.length-1)/2)*Math.min(60,135/items.length),51,item,Math.min(.8,1.35/items.length))).join('')
  const badge=album?'':`<circle cx="26" cy="25" r="21" fill="${active?'#ff5074':'#fff6d6'}" stroke-width="3"/><text x="26" y="34" text-anchor="middle" stroke="none" fill="${active?'white':'#293956'}" font-family="system-ui" font-weight="900" font-size="25">${num}</text>`
  btn.innerHTML=`<svg viewBox="0 0 192 112" stroke="#293956" stroke-width="4" stroke-linejoin="round"><path d="M${shape}V120H0Z" fill="#91d977" stroke="#499660"/>${image}${badge}${data.stars[n]&&!album?at(169,23,star,.54):''}</svg>`
  btn.onclick=()=>select(n,p)
  grid.append(btn)
 }
 $('#workshop').classList.toggle('active',id===9)
 $('#album').disabled=!data.album.length
 $('#album').innerHTML=icon(album?'map':'album')
 $('#album').onclick=()=>menu(!album)
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=grid.scrollTop=0
}
$('#workshop').onclick=()=>select(9)
function objective(){
 if(id===9)return '∞ 自由试验场可以随便拼搭，没有通关目标。'
 const tasks=[]
 if(w.pad)tasks.push('让兔子留在黄色压板上，保持闸门开启')
 if(w.mill)tasks.push(w.lift?'转动风车升起桥面':'转动风车打开闸门')
 if(w.relay)tasks.push('让小车的轮子经过桥中央的兔子标记')
 if(w.star)tasks.push('让'+(w.goal===1?'苹果':'兔子')+'碰到'+(w.second?'两颗星星':'星星'))
 if(w.both)tasks.push('让小车到达篮子旁的绿色车位')
 tasks.push(['让兔子拿到胡萝卜','把苹果送到篮子里','让风车转起来'][w.goal])
 return '第 '+(stages.indexOf(id)+1)+' 关 · '+tasks.join('，')+'。'
}
$('#settings').onclick=()=>{
 $('#objective').textContent=objective()
 $('#preferences').showModal()
}
$('#cancel').onclick=()=>$('#preferences').close()
$('#erase').onclick=()=>{
 if(!confirm('确定恢复全部默认设置？本设备上小小发明场的通关星星、所有拼搭和收藏都会清空，无法撤销。'))return
 data={id:0,levels:{},stars:{},album:[]}
 try{localStorage.removeItem(key)}catch{}
 $('#preferences').close()
 select(0)
 demo=running=true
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
  if(!drag&&(running||hint||(time-idle>9&&!history.length)))draw()
 }
 requestAnimationFrame(frame)
}
addEventListener('resize',()=>{drag=null;layout()})
running=demo;layout();buttons();requestAnimationFrame(frame)
