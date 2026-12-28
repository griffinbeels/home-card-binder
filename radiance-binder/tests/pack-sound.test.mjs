import assert from 'node:assert/strict'
import { test } from 'node:test'
import { packEffects,registers } from '../public/pack-sound.js'

const effects=(kind,opts,rng)=>packEffects(kind,opts,bank=>bank+(rng>.5?'0':'2'),()=>rng)
const crystals=cues=>cues.filter(c=>c.key==='shine3').sort((a,b)=>a.delay-b.delay)
const rising=cues=>cues.every((c,i)=>c.rate>0 && (!i || c.rate>cues[i-1].rate))

test('pitch rises through all 14 reveals even when flip, accent and rarity change',()=>{
  const starts=new Set()
  for (const register of registers) {
    const notes=crystals(effects('tear',{register},0))
    const main=[]
    for(let index=0;index<14;index++) {
      const opts={index,register,level:(index+2)%4,from:index-1,duration:.21}
      if(index) notes.push(...crystals(effects('build',opts,index%2)))
      const show=crystals(effects('show',opts,index%2))
      assert.equal(show[0].delay,0)
      if(index<13) assert.equal(show.length,1)
      main.push(show[0])
      notes.push(...show)
    }
    assert(rising(notes))
    assert.equal(main.length,14)
    assert(main.at(-1).rate/main[0].rate>2)
    assert(main.at(-1).gain>main[0].gain)
    assert(main[13].rate/main[12].rate>main[1].rate/main[0].rate)
    starts.add(main[0].rate)
  }
  assert.equal(starts.size,5)
})

test('Highlights bridge every distance without overshooting the next pull',()=>{
  for (let index=1;index<=13;index++) for (let from=0;from<index;from++) {
    const jump={from,index,duration:.25,level:3}
    const windup=crystals(effects('build',jump,1))
    assert(windup.length<=4 && windup.every(c=>c.delay>0 && c.delay<jump.duration))
    if(index-from>1) assert(windup.length>0)
    assert(rising([...crystals(effects('show',{index:from},0)),...windup,...crystals(effects('show',jump,1))]))
    assert.deepEqual(effects('build',{...jump,duration:0},1),[])
  }
  assert.equal(crystals(effects('recap',{},1)).length,0)
})
