import {terrain,height,plank,road,hubHeight} from './world.mjs'
export const at=(x,y,art,scale=1,angle=0,attr='')=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})" ${attr}>${art}</g>`
const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const path=(d,c='none',s='',w=4)=>`<path d="${d}" fill="${c}" ${s?'stroke="'+s+'" stroke-width="'+w+'"':''}/>`
const box=(x,y,w,h,c,r=12)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const ink='#293956',cream='#fff8dd',pink='#ff6983',mint='#31b9ab',yellow='#ffc341'
const bolt=circle(0,0,7,cream)+path('M-2 0h4','none',ink,2)
const wheel=circle(0,0,22,ink)+circle(0,0,14,yellow)+path('M0 -14V14M-14 0H14','none',ink,3)+bolt
const bunny=path('M-25 6Q-32 -11 -17 -23C-43 -66 -15 -72 -7 -29L1 -30C-1 -76 26 -68 12 -25Q37 -19 28 3Q16 24 -9 20Z','#fffdf1')+
 path('M-16 -37l-4 -10M8 -38l2 -12','none','#ffac9c',6)+circle(12,-10,3,ink)+circle(3,-2,5,'#ffab94')+path('M20 -4q4 5 8 0','none',ink,2)
const car=at(2,-77,bunny)+path('M-51 -64Q-31 -54 8 -57L46 -64Q63 -62 54 -33Q50 -21 32 -20H-36Q-59 -24 -58 -49Z','#ff7044')+
 path('M-47 -51Q0 -43 46 -52','none','#ffb27b',6)+circle(49,-43,7,cream)+at(-31,-21,wheel)+at(31,-21,circle(0,0,10,'#ad4328'))
const apple=path('M0 -61C-39 -82 -47 -22 -16 -5Q-7 1 0 -3Q24 6 32 -32Q38 -71 0 -61Z','#fc5362')+
 path('M0 -59Q-2 -74 -10 -77','none',ink,5)+path('M1 -66Q5 -88 26 -80Q23 -61 1 -66','#8bcf56')+path('M-19 -47l-3 7','none','#ffbcb1',6)
const carrot=path('M-7 -18Q-35 -57 -12 -52L0 -32Q-4 -68 13 -51L9 -30Q39 -51 23 -27L11 -14Z','#72cd56')+
 path('M-22 -10Q-27 -25 0 -25Q28 -24 20 -6L5 32Q0 42 -6 31Z','#ff852b')+path('M-18 -6h10M13 5H6','none','#c64c28',4)
const blades=repeat(4,i=>at(0,0,path('M0 0L-9 -36Q-8 -52 13 -44L30 -30Z',[pink,yellow,mint,'#ff8746'][i]),1,i*90))
const basket=path('M-46 -49Q-35 -114 0 -113Q42 -112 45 -48','none','#99604d',9)+at(0,-41,apple,.69)+path('M-48 -51H48L37 -6H-36Z','#ffc15c')+box(-53,-60,106,16,'#ed8342')+path('M-20 -41l4 24M0 -41v24M20 -41l-4 24')
export const tokens=[at(0,7,carrot,1,24),at(0,45,basket,.8),blades+bolt,at(0,26,car,.64)]
const balloon=path('M-29 -12L0 54L28 -9M0 54V-23')+
 [['#ffc341',-27,-15],['#38cccb',27,-15],[pink,0,-32]].map(([c,x,y])=>at(x,y,`<ellipse rx="23" ry="30" fill="${c}"/>`+path('M-11 -9l4 -8','none','#fff9',6))).join('')+at(0,51,bolt)
const spring=path('M-28 21L24 8L-26 -3L24 -17','none',ink,9)+path('M-28 21L24 8L-26 -3L24 -17','none',cream,3)+box(-41,-29,82,16,pink)+box(-37,17,74,12,mint)
const fan=box(-35,-30,66,60,mint,18)+circle(-4,0,25,'#bdfafa')+repeat(3,i=>at(-4,0,path('M0 0Q-19 -22 3 -21Q15 -17 0 0',cream),1,i*120))+at(-4,0,bolt)+path('M34 -16L51 0L34 16Z',yellow)
const board=box(-71,-18,142,36,'#ee9847',8)+path('M-59 -8H54M-40 6H20','none','#ffcc76',5)+at(-55,0,bolt)+at(55,0,bolt)
export const toys={fan,board,spring,balloon,wheel}
export const defs=`<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#87dbf4"/><stop offset="1" stop-color="#fff5ca"/></linearGradient>
<pattern id="pebbles" width="102" height="68" patternUnits="userSpaceOnUse"><path d="M8 20l10 3M77 48h7M46 5l-4 4" stroke="#b56b50" stroke-width="7" opacity=".35"/></pattern></defs>`
const cloud=path('M-83 6Q-81 -21 -49 -14C-47 -68 26 -65 33 -28Q71 -37 72 -7Q105 -9 97 9Q90 19 -70 17Q-85 16 -83 6','#fffdf2')
const tree=box(-7,-75,14,78,'#a77458')+path('M-41 -48Q-49 -68 -29 -94Q-18 -142 12 -126Q30 -117 34 -89Q65 -40 21 -32Q-26 -21 -41 -48','#61bca1')+path('M-9 -106l-10 19','none','#a9e29a',10)
export function backdrop(scene){
 const pts=terrain[scene], line='M'+pts.map(p=>p.join(' ')).join(' L')
 const land=line+' V1800 H0Z'
 return defs+`<g stroke="none">`+box(-40,-500,1040,1070,'url(#sky)',0)+circle(778,116,62,'#fff2ac')+at(95,164,cloud,.76)+at(689,140,cloud,.57)+at(940,189,cloud,.81)+
 path('M0 296Q115 174 268 305Q451 119 622 273Q789 156 960 254V700H0Z',['#a0ddd1','#92c7e1','#c0c2e3','#97d7bd','#efbc8c','#b7a3d9','#6dbbc6','#c99ade','#73bee7','#f0ba8a'][scene])+
 path('M0 352Q153 214 418 371Q577 248 726 341Q874 210 960 297V630H0Z','#85cdb4')+
 at(20,410,tree,.83)+at(929,height(pts,929),tree,.96)+at(876,height(pts,876),tree,.56)+
 box(0,465,960,335,'#5ccddd')+path('M420 491h54m34 -9h42m-76 37h50m26 -12h35','none','#c5faff',7)+
 path(land,'#e79c65')+path(land,'url(#pebbles)')+
 at(0,20,path(line,'none','#ad694c',32))+at(0,12,path(line,'none','#59ad67',29))+at(0,5,path(line,'none','#abe86b',16))+
 repeat(23,i=>{let x=(i*137+31)%955;return at(x,height(pts,x)+12,path('M-3 0l4 4 5 -6','none','#6dc15d',4))})+'</g>'
}
export const star=path('M0 -35L11 -13L36 -10L18 7L23 33L0 21L-23 33L-18 7L-36 -10L-11 -13Z',yellow)
const done=circle(0,0,22,'#71e477')+path('M-11 0l8 9 14 -18','none',ink,6)
export const plate=box(-65,-8,130,16,yellow,6)+path('M-34 -6l-9 12M0 -6l-9 12M34 -6l-9 12','none',ink,6)
export function goalArt(w,t){
 const x=826,y=height(terrain[w.scene],x)
 if(w.goal===3)return at(480,166,path('M0 0C-72 -98 -96 99 0 0S84 99 0 0','none','#ffffff',15))
 let extra=''
 if(w.pad){
  extra+=at(122,410,plate)+at(122,218,w.open||Math.abs(w.car.x-122)<65&&w.car.y>375?done:at(0,0,plate,.8))
 }
 if(w.lift){
  extra+=at(368,w.spun?410:443,box(0,0,298,16,w.spun?mint:'#8995b0',5)+repeat(8,i=>at(18+i*37,8,bolt,.8)))
 }
 if(w.relay)extra+=at(493,328,w.crossed?done:circle(0,0,35,'#fff9')+at(0,0,tokens[3],.74)+path('M-9 44H9L0 54Z',yellow))
 if(w.both)extra+=at(734,y-10,box(-48,-8,96,15,mint)+at(0,-64,w.parked?done:at(0,0,tokens[3],1,0,'opacity=".56"')))
 for(const [point,lit,rotor] of [[w.mill,w.spun,true],[w.star,w.lit],[w.second,w.lit2]]){
  if(!point)continue
  const [u,v]=point
  const badge=rotor?at(0,0,blades,1,lit?t*240:0)+bolt:star
  const owner=!rotor&&w.goal===1?at(36,40,apple,.55):''
  extra+=at(u,v,circle(0,0,51,'#ffffff99')+badge+owner+at(0,-66,lit?done:path('M-17 -8H17L0 8Z',yellow)))
 }
 if(w.pad||w.mill&&!w.lift){
  const floor=height(terrain[w.scene],732)
  extra+=at(732,floor,box(-12,-20,24,26,ink)+at(0,-14,box(-10,-135,20,135,'#ff7059',5)+repeat(4,i=>path('M-7 '+(-117+i*29)+'l14 8','none',cream,7)),1,w.open?-90:0)+circle(0,-14,12,w.open?'#83ed80':pink))
 }

 const h=w.goal===2?hubHeight(w.scene):65
 const glow=circle(0,-h,64,'#fff9')
 const target=[at(0,-69,carrot,1.1,24)+at(0,-7,box(-35,-5,70,10,'#ffb72d')),basket,box(-9,-h,18,h,cream)+at(0,-h,blades,1.16,w.won?t*260:0)+at(0,-h,bolt)][w.goal]
 return extra+at(x,y,`<g stroke="none">${glow}</g>`+target+at(0,-h-84+6*Math.sin(t*4),w.delivered||w.won?done:path('M-17 -8H17L0 8Z',yellow)))
}
export function vehicle(b){
 return at(b.x,b.y,b.key==='car'?car:at(0,-33,at(0,33,apple),1,b.rolling*57),1,b.angle*57)
}
export function position(w,key,rack){
 const p=w.parts[key],b=w.bodies.find(o=>o.key===p.on)
 if(b){
  let [x,y]=({fan:[-49,-77],balloon:[-6,-188],wheel:[31,-21]})[key]
  if(b.key==='apple'){x=key==='fan'?-31:0;y=key==='balloon'?-144:key==='fan'?-64:-18}
  return [b.x+x*Math.cos(b.angle)-y*Math.sin(b.angle),b.y+x*Math.sin(b.angle)+y*Math.cos(b.angle)]
 }
 if(p.on==='land')return [p.x,key==='fan'?p.y:w.lift&&p.x>=368&&p.x<=666?381:road(w.scene,w.parts,p.x)-29]
 return rack[key]
}
export function part(w,key,rack,t,editing){
 const p=w.parts[key]
 const attr=editing?`data-part="${key}"`:''
 const [x,y]=position(w,key,rack)
 const hit=key==='wheel'&&p.on!=='rack'?circle(0,0,38,'transparent'):box(-54,-54,108,108,'transparent')
 if(key==='board'&&p.on==='land'){
  const [[a,b],[c,d]]=plank(w.scene,p)
  return at(a,b,'<g stroke="none">'+box(0,-20,405,57,'transparent')+'</g>'+box(0,-4,Math.hypot(c-a,d-b),20,'#fcb14d',6)+repeat(9,i=>at(i*47+13,6,bolt,.75)),1,Math.atan2(d-b,c-a)*57.296,attr)
 }
 let art=toys[key]
 if(key==='board'&&p.on==='rack')art=at(0,0,board,1,[0,-18,18][p.dir])
 if(key==='fan'&&p.on==='land'){
  art=path(`M0 0V${height(terrain[w.scene],x)-y}`,'none',ink,10)+
  at(0,0,repeat(3,i=>path(`M${60+(t*72+i*40)%100} ${i*19-19}h44`,'none','#fff',6))+fan,1,p.dir*90)
 }else if(key==='fan')art=at(0,0,fan,1,p.dir*90)
 if(key==='wheel')art=at(0,0,wheel,p.on==='rack'?1.4:1,(w.bodies.find(b=>b.key===p.on)?.rolling||0)*57)
 return at(x,y,`<g stroke="none">${hit}</g>`+art,1,0,attr)
}
