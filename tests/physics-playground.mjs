import assert from 'node:assert/strict'
import {start,tick,step,initial,stages} from '../games/physics-playground/world.mjs'

function replay(id,build){
 const parts=initial(id)
 for(const [key,place] of Object.entries(build)){
  const on=typeof place==='string'?place:'land'
  Object.assign(parts[key],{on},on==='land'?{x:place[0],y:place[1]}:{})
 }
 const world=start(id,parts)
 for(let i=0;i<15/step&&!world.won;i++)tick(world)
 return world.won
}
const fan={fan:'car'}, light={balloon:'car'}, spring={spring:[430]}, bridge={board:[516]}
const tests=[
 [{board:[418]},fan,light,spring],
 [fan,{fan:[366,358]},{wheel:'apple',balloon:'apple'}],
 [{fan:[704,234]},{board:[418]},light],
 [bridge,spring,{...fan,...light}],
 [bridge,spring,{...fan,balloon:'apple'}],
 [bridge,spring,{fan:[704,258]}],
 [{board:[366]},fan,light],
 [fan,{fan:[366,358]},{spring:[411]}],
 [{fan:[704,214]},{...spring,...fan},{...spring,...light}]
]
for(const [id,variants] of tests.entries()){
 assert.equal(replay(id,{}),false,'auto-win '+id)
 for(const build of variants)assert.equal(replay(id,build),true,id+' '+JSON.stringify(build))
}
assert.equal(replay(9,fan),false)

const powered={wheel:'apple'},gust={fan:[365,161]},jet={fan:'apple'},float={balloon:'apple'}
const plank=x=>({board:[x]}),jump=x=>({spring:[x]})
const advanced=[
 [{...plank(485),...jump(635)},{...fan,...light},{...plank(485),...fan}],
 [{...plank(310),...jump(532)},{...gust,...jump(328)},{...plank(310),...gust,...jump(356)}],
 [{...powered,...plank(485),...jump(635)},{...powered,...jet,...jump(300)},{...powered,...float,...plank(485)}],
 [{...powered,...plank(310),...jump(550)},{...powered,...gust,...jump(380)},{...powered,...plank(310),...gust,...jump(356)}],
 [{...plank(521),...jump(356)},{...gust,...jump(380)},{...plank(521),...gust,...light}],
 [{...powered,...plank(521),...jump(380)},{...powered,...jet,...jump(300)},{...powered,...gust,...jump(356)}],
 [{...plank(477),...gust,...jump(440)},{...plank(477),...jump(600)},{...gust,...jump(356)}],
 [{...fan,...jump(320)},{...gust,...jump(380)},{...plank(477),...jet,...jump(300)}],
 [{...fan,...jump(320)},{...jet,...jump(300)},{...gust,...jump(380)}],
 [{...gust,...jump(330)},{...gust,...light},{...plank(509),...gust,...jump(300)}],
 [{...powered,...gust,...jump(340)},{...powered,...jet,...jump(300)},{...powered,...gust,...float}],
 [{...gust,...jump(355)},{...plank(509),...gust},{...fan,...jump(300)}],
 [{...gust,...jump(370)},{...plank(298),...gust,...jump(356)}],
 [{...powered,...jet,...jump(280)},{...powered,...gust,...jump(390)},{...powered,...plank(298),...jet,...jump(290)}],
 [{...gust,...jump(532)},{...plank(509),...jet,...jump(255)}]
]
for(const [i,variants] of advanced.entries()){
 const id=i+10
 assert.equal(replay(id,{}),false,'auto-win '+id)
 for(const build of variants)assert.equal(replay(id,build),true,id+' '+JSON.stringify(build))
}

// A delivery on its own does not satisfy a switch, star or relay.
assert.equal(replay(12,{...plank(485),...fan}),false)
assert.equal(replay(13,{...plank(310),...powered,...jet}),false)
assert.equal(replay(24,{...gust,...jump(350)}),false)
const practice=[
 [{wheel:'car'},fan],
 [powered,jet,fan],
 [{fan:[704,209]},jump(580)],
 [jump(460),jump(540)],
 [jump(540),jump(580)],
 [fan,jump(610)],
 [powered,{wheel:'rack',...jet}],
 [{...powered,...bridge},{...powered,...spring}],
 [float,jet],
 [{...powered,...plank(485)},{...powered,...jet}],
 [{...float,...plank(485)},{...jet,...plank(485)}],
 [gust,jump(380)]
]
assert.equal(new Set(stages).size,36)
assert.equal(stages[22],12)
for(const [i,variants] of practice.entries()){
 const id=25+i
 assert.equal(replay(id,{}),false,'auto-win '+id)
 for(const build of variants)assert.equal(replay(id,build),true,id+' '+JSON.stringify(build))
}
console.log([...tests,...advanced,...practice].flat().length,'winning builds across 36 challenges, defaults and workshop passed')
