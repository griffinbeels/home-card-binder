import { packEffects } from './pack-sound.js'

// Short, original foley and crystal effects. A swipe, a selection and a reveal
// each use a different mix. The mute switch belongs to this device.
const Context=window.AudioContext || window.webkitAudioContext
const banks={
  flip:['flip0','flip1','flip2','flip3','flip4'],
  shine:['shine1','shine2','shine3','shine4'],
  tear:['tear0','tear1','tear2','tear3']
}
const files=[...Object.values(banks).flat(),'pop','chime','rise']
const playing=new Set(), bags=new Map(), clips=new Map()
let enabled=true, context, master, loading, lastTap=0, serial=0
try {enabled=localStorage.getItem('rad.sound')!=='false'} catch {}

// Shuffle without replacement. Also prevent a refill from repeating the last draw.
export function variant(name,choices) {
  let bag=bags.get(name)
  if (!bag) {bag={remaining:[],last:null};bags.set(name,bag)}
  if (!bag.remaining.length) {
    const list=[...choices]
    for (let i=list.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1))
      ;[list[i],list[j]]=[list[j],list[i]]
    }
    if (list.length>1 && list.at(-1)===bag.last) list.unshift(list.pop())
    bag.remaining=list
  }
  bag.last=bag.remaining.pop()
  return bag.last
}
function updateSound() {
  for (const b of document.querySelectorAll('#sound,[data-audio]')) {
    b.hidden=!Context
    b.setAttribute('aria-pressed',String(enabled))
    b.querySelector('use')?.setAttribute('href',enabled?'#audible':'#muted')
    b.title=enabled?'Mute card sounds':'Turn on card sounds'
  }
}
export function silence() {
  serial++
  for (const sound of playing) {
    try {sound.stop()} catch {}
  }
  playing.clear()
}
async function unlock() {
  if (!Context || !enabled) return
  try {
    if (!context) {
      context=new Context()
      master=context.createGain()
      master.gain.value=.82
      master.connect(context.destination)
    }
    if (context.state!=='running') await context.resume()
    loading??=Promise.allSettled(files.map(async name=>{
      const res=await fetch(`audio/${name}.mp3`)
      if (!res.ok) return
      const decoded=await context.decodeAudioData(await res.arrayBuffer())
      clips.set(name,decoded)
    }))
    await loading
    if (!clips.size) throw new Error('No audio available')
  } catch {
    enabled=false
    loading=null
    updateSound()
    document.getElementById('announcer').textContent='Card sounds are unavailable in this browser.'
  }
}
function play(key,gain,rate,delay=0) {
  const buffer=clips.get(key)
  if (!buffer || !enabled || document.hidden || context?.state!=='running') return
  const voice=context.createBufferSource()
  const amp=context.createGain()
  voice.buffer=buffer
  amp.gain.value=gain
  voice.playbackRate.value=rate
  voice.connect(amp).connect(master)
  playing.add(voice)
  voice.onended=()=>playing.delete(voice)
  voice.start(context.currentTime+delay)
}
const variations=[.927,.952,.974,.989,1.017,1.031,1.054,1.078]
const sample=bank=>variant(bank,banks[bank])
export async function sound(kind,level=0) {
  if (!enabled || !context || document.hidden) return
  const current=serial
  if (loading && clips.size<files.length) await loading
  if (current!==serial || !enabled || document.hidden) return
  if (kind==='pack') {
    for (const cue of packEffects(level.kind,level,sample)) play(cue.key,cue.gain,cue.rate,cue.delay)
    return
  }
  const rate=variant('pitch:'+kind,variations)
  const delay=.03+Math.random()*.045
  const volume=.90+Math.random()*.09
  switch (kind) {
    case 'tap':
    case 'back':
      if (performance.now()-lastTap<44) return
      lastTap=performance.now()
      play(sample('shine'),.127*volume,rate*(kind==='back'?.85:1.08))
      return
    case 'flip':
      play(sample('flip'),.33*volume,rate)
      if (level>0) play(sample('shine'),.17,rate*1.05,delay)
      return
    case 'reveal':
      play('pop',.48*volume,rate)
      play(sample('shine'),level?.28:.22,rate,delay)
      if (level===1) play('chime',.3,rate*1.12,.135+delay)
      if (level>=2) {
        const style=variant('finale',[0,1,2,3,4,5])
        play('rise',.67,rate*(level===3?.9:1.03),.035)
        play('chime',.26+level*.035,rate*(style%2?.99:1.14),.34+style*.073)
        play(sample('shine'),.25,rate*1.16,.94+delay+style*.08)
        if (level===3) play('pop',.28,rate*1.37,1.4+delay)
      }
  }
}
if (Context) {
  document.addEventListener('pointerdown',e=>{
    if (enabled && e.isTrusted && !e.target.closest('#sound,[data-audio]') && context?.state!=='running') void unlock()
  },{capture:true,passive:true})
  document.addEventListener('click',async e=>{
    if (!e.isTrusted) return
    const b=e.target.closest('button,summary')
    if (b?.matches('#sound,[data-audio]')) {
      enabled=!enabled
      try {localStorage.setItem('rad.sound',String(enabled))} catch {}
      updateSound()
      if (enabled) {await unlock();void sound('reveal')}
      else silence()
      document.getElementById('announcer').textContent=enabled?'Card sounds on.':'Card sounds off.'
      return
    }
    if (!enabled) return
    if (context?.state!=='running' || !loading) await unlock()
    if (!b || b.disabled || b.matches('#saveList,[data-add],[data-deal],[data-rip],[data-next],[data-jump],[data-recap],[data-show-pull]')) return
    if (b.matches('[data-preview],[data-step],[data-zoom],[data-inspect],[data-look],[data-other-face]')) void sound('flip')
    else void sound(b.matches('.dismiss,[data-hide],[data-undo],[data-back-card]')?'back':'tap')
  },true)
  document.addEventListener('visibilitychange',()=>{if (document.hidden) silence()})
}
updateSound()
