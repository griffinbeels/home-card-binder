import test from 'node:test'
import assert from 'node:assert/strict'
import { getEventListeners } from 'node:events'
import { createMotion } from '../public/gyro.js'

function card() {
  const poses=[]
  return {poses,setTilt:(x,y)=>poses.push([x,y]),reset:()=>poses.push(['reset'])}
}
function fixture({secure=true,device={}}={}) {
  const orientation=Object.assign(new EventTarget(),{angle:0})
  global.window=Object.assign(new EventTarget(),{isSecureContext:secure,DeviceOrientationEvent:device,screen:{orientation}})
  global.document=Object.assign(new EventTarget(),{hidden:false})
  const sample=(beta,gamma,alpha=0)=>window.dispatchEvent(Object.assign(new Event('deviceorientation'),{alpha,beta,gamma}))
  const count=()=>getEventListeners(window,'deviceorientation').length
  const statuses=[]
  const motion=createMotion()
  const off=motion.onStatus(message=>statuses.push(message))
  const view=card()
  motion.connect(view)
  return {orientation,sample,count,statuses,motion,off,view}
}

test('prompt is tied to toggle, never mount or reconnect, and only while secure',async ()=>{
  let prompts=0
  const device={requestPermission(){prompts++;return Promise.resolve('granted')}}
  let f=fixture({secure:false,device})
  assert(!f.motion.available)
  assert.equal(await f.motion.toggle(),false)
  assert.match(f.statuses.at(-1),/secure link/i)
  f=fixture({device:null})
  assert.equal(await f.motion.toggle(),false)
  assert.match(f.statuses.at(-1),/does not support/)
  f=fixture({device})
  assert.equal(prompts,0)
  const first=f.motion.toggle()
  assert.equal(prompts,1)
  assert.equal(await f.motion.toggle(),false)
  assert(await first)
  assert.equal(f.count(),1)
  f.motion.disconnect()
  assert(f.motion.enabled)
  assert.equal(f.count(),0)
  f.motion.connect(card())
  assert.equal(f.count(),1)
  assert.equal(prompts,1)
  f.off()
  assert.equal(await f.motion.toggle(),false)
  assert.equal(f.statuses.length,1)
  assert.equal(f.count(),0)
  assert.equal(getEventListeners(document,'visibilitychange').length,0)
})
test('deny and request failure leave the card touch-only',async ()=>{
  for (const action of [()=>Promise.resolve('denied'),()=>Promise.reject(new Error('blocked'))]) {
    const f=fixture({device:{requestPermission:action}})
    assert.equal(await f.motion.toggle(),false)
    assert.equal(f.motion.enabled,false)
    assert.equal(f.count(),0)
    assert.match(f.statuses.at(-1),/Drag the card/)
  }
})
test('vertical pitch, equivalent gimbal angles, wrapping and screen changes stay continuous',async ()=>{
  const {view,sample,motion,orientation}=fixture()
  await motion.toggle()
  sample(90,0,359)
  sample(90,61,298)
  assert.deepEqual(view.poses.at(-1),[0,0])
  sample(90,0,0)
  assert.deepEqual(view.poses.at(-1),[0,0])
  sample(102,0,359)
  assert(view.poses.at(-1)[1]<-.49)
  sample(90,0,359)
  assert.equal(Math.abs(view.poses.at(-1)[1]),0)
  sample(90,0,22)
  assert.equal(view.poses.at(-1)[0],-1)
  orientation.angle=90
  orientation.dispatchEvent(new Event('change'))
  sample(0,0)
  assert.deepEqual(view.poses.at(-1),[0,0])
  sample(12,0)
  assert(view.poses.at(-1)[0]<-.49)
  orientation.angle=270
  sample(0,0)
  sample(12,0)
  assert(view.poses.at(-1)[0]>.49)
  sample(0,0,null)
  assert.deepEqual(view.poses.at(-1),[0,0])
  sample(0,-18,null)
  assert(view.poses.at(-1)[1]>.73)
  motion.disconnect()
})
test('hidden tabs, page suspension, and detached previews release sensors and timers',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const {sample,motion,view,count}=fixture()
  motion.toggle()
  sample(0,0)
  sample(8,0)
  document.hidden=true
  document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(count(),0)
  t.mock.timers.tick(8000)
  assert(motion.enabled)
  document.hidden=false
  document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(count(),1)
  sample(75,20)
  assert.deepEqual(view.poses.at(-1),[0,0])
  window.dispatchEvent(new Event('pagehide'))
  assert.equal(count(),0)
  window.dispatchEvent(new Event('pageshow'))
  assert.equal(count(),1)
  const next=card()
  motion.connect(next)
  const previous=view.poses.length
  sample(11,12)
  sample(20,5)
  assert.equal(view.poses.length,previous)
  assert.notDeepEqual(next.poses.at(-1),[0,0])
  motion.disconnect()
  assert.equal(count(),0)
  t.mock.timers.tick(8000)
  assert(motion.enabled)
})
test('invalid sensor data times out, permits retry, then a valid zero pose cancels timeout',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const {motion,statuses,sample,count}=fixture()
  motion.toggle()
  sample(null,null,null)
  sample(NaN,4)
  t.mock.timers.tick(3400)
  assert.equal(count(),0)
  assert(!motion.enabled)
  assert.match(statuses.at(-1),/No motion data/)
  motion.toggle()
  sample(0,0,0)
  t.mock.timers.tick(8000)
  assert(motion.enabled)
  motion.disconnect()
})
