import assert from 'node:assert/strict'
import {start,tick,step,initial} from '../games/physics-playground/world.mjs'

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
console.log(tests.flat().length,'winning builds, 9 unsolved defaults and sandbox passed')
