import { imageFile, isTurned, isSpecial, printCode } from './model.js'
import { silence, sound, variant } from './sound.js'
import { applyTheme } from './themes.js'

const arena = document.getElementById('celebration')
arena.addEventListener('click', nextReveal)
let timeout, frameID, removeTheme
const queue = []

export function stopCelebration(code,setCode) {
  for (let i=queue.length-1;i>=0;i--) {
    if (!code || (queue[i].card.code===code && queue[i].card.setCode===setCode)) queue.splice(i,1)
  }
  if (!code || (arena.dataset.code===code && arena.dataset.set===setCode)) nextReveal()
}

function nextReveal() {
  clearTimeout(timeout)
  cancelAnimationFrame(frameID)
  removeTheme?.()
  removeTheme=null
  silence()
  delete arena.dataset.code
  delete arena.dataset.set
  delete arena.dataset.preview
  arena.replaceChildren()
  arena.className='celebration'
  const next=queue.shift()
  if (next) reveal(next)
}

// A single canvas keeps the larger bursts off the layout path on phones.
function burst(level, origin, duration, effect) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const w=innerWidth, h=innerHeight, dpr=Math.min(devicePixelRatio || 1,1.75)
  canvas.width=Math.round(w*dpr)
  canvas.height=Math.round(h*dpr)
  ctx.scale(dpr,dpr)
  arena.append(canvas)
  const particles=[]
  const colors = [effect.getPropertyValue('--shine')||'#78fff0',effect.getPropertyValue('--glow')||'#fc91dc','#fff8b6','#ffd166','#a58bff','#ffffff','#69d3ff']
  const pattern=variant('shower',[0,1,2,3,4,5])
  const breeze=(Math.random()-.5)*130
  const fxScale=Math.min(1.12,Math.max(.64,w/800))
  const scatter=(x,y,count,delay,power,arc)=>{
    for (let i=0;i<count;i++) {
      const angle=arc+(Math.random()-.5)*(arc?-2.3:Math.PI*2)
      const speed=power*(.35+Math.random()*.95)*fxScale
      const life=(.75+Math.random()*.82)*(level>1?1.5:1)
      particles.push({
        x,y,delay:delay+Math.random()*.14,life,
        vx:Math.cos(angle)*speed+breeze,vy:Math.sin(angle)*speed,
        phase:Math.random()*6.28,spin:Math.random()*13-6,
        size:(3+Math.random()*6)*fxScale,
        star:i%(2+pattern%3)===0, color:colors[(i+pattern)%colors.length]
      })
    }
  }
  if (pattern%3===1) {
    const x=pattern===1?.19:.81
    scatter(w*x,h*.68,48+level*14,0,620,-1.55)
    scatter(w*(1-x),h*.52,46+level*18,.16,680,-1.55)
    scatter(w*.5,h*.38,30+level*20,.34,510,0)
  } else if (pattern%3===2) {
    for(let n=0;n<5;n++) scatter(w*(n+.5)/5,h*.71,23+level*13,.07*n,785,-1.55)
  } else if (level<2) {
    scatter(origin.x,origin.y,level?88:66,.08,500,0)
    scatter(w*.1,h*.68,level?44:28,.22,655,-1.14)
    scatter(w*.9,h*.68,level?44:28,.22,655,-2)
  } else {
    scatter(w*.5,h*.42,94,.08,535,0)
    scatter(0,h*.74,74,.14,815,-1)
    scatter(w,h*.74,74,.2,815,-2.14)
  }
  if (level===3) {
    scatter(w*.2,h*.29,64,.76,420,0)
    scatter(w*.83,h*.28,64,.84,420,0)
  }
  const start=performance.now()
  const star=new Path2D('M0 -1.45 Q.14 -.13 1 0 Q.14 .13 0 1.45 Q-.14 .13 -1 0 Q-.14 -.13 0 -1.45Z')
  function draw(now) {
    const age=(now-start)/1000
    ctx.clearRect(0,0,w,h)
    for (const p of particles) {
      const t=age-p.delay
      if (t<0 || t>p.life) continue
      const f=t/p.life
      const drift=(1-Math.exp(-1.2*t))/1.2
      const px=p.x+p.vx*drift+13*Math.sin(t*5+p.phase)*f
      const py=p.y+p.vy*drift+222*fxScale*t*t
      const size=p.size*(1-f*.4)
      ctx.save()
      ctx.globalAlpha=Math.min(1,t*18,(1-f)*3,(duration/1000-age)*4)
      ctx.translate(px,py)
      ctx.rotate(p.phase+p.spin*t)
      ctx.fillStyle=p.color
      if (p.star) {
        ctx.scale(size*1.34,size*1.34)
        ctx.fill(star)
      } else {
        const width=size*(.27+Math.abs(Math.cos(8*t+p.phase)))
        ctx.fillRect(-width/2,-size,width,size*1.76)
      }
      ctx.restore()
    }
    if (age*1000<duration) frameID=requestAnimationFrame(draw)
  }
  frameID=requestAnimationFrame(draw)
}

// Both the person tapping Add and the other phones see the same full-card reveal.
// Show rapid pulls in order. A tap skips just the current one.
export function celebrate(card,q,complete,announce,milestone) {
  // A real pull from the shared binder always takes priority over a local preview.
  if (arena.dataset.preview) nextReveal()
  const item={card,q,complete,announce,milestone}
  if (arena.dataset.code) queue.push(item)
  else reveal(item)
}

export function previewCelebration(card,q) {
  if (arena.dataset.code) return
  arena.dataset.preview='true'
  reveal({card,q,preview:true})
}

function reveal({card,q,complete,announce,preview,milestone}) {
  announce?.()
  const fancy = isSpecial(card)
  const level = complete || (q.cents ?? 0) >= 2500 || ['Signature','Ultimate'].includes(card.rarity) ? 3 :
    fancy || milestone || (q.cents ?? 0) >= 500 ? 2 : card.rarity==='Epic' || (q.cents ?? 0) >= 100 ? 1 : 0
  const duration=[2260,2580,3600,4400][level]
  const label=preview ? 'Preview' : complete ? 'Set complete!' : card.rarity==='Signature' ? 'Signature!' :
    card.rarity==='Ultimate' ? 'Ultimate!' : card.edition==='Promo' ? 'Promo pull!' : fancy ? 'Showcase!' :
      card.rarity==='Epic' ? 'Epic pull!' : level>1 ? 'Big pull!' : 'New card!'
  arena.dataset.code=card.code
  arena.dataset.set=card.setCode
  arena.classList.add('spotlight','dismissible', ['firstLight','epic','special','encore'][level])
  arena.style.setProperty('--duration',duration+'ms')
  const award=document.createElement('div')
  award.className='award'
  award.innerHTML=`<div class="lightRays"></div>${level>1?'<div class="halo"></div><div class="halo second"></div>':''}
    <div class="awardBody">
      <div class="awardTitle">✦ ${label} ✦</div>
      <div class="awardCard${isTurned(card)?' rotated':''}"><img fetchpriority="high" src="${imageFile(card)}?focus" alt=""></div>
      <div class="awardName"></div><div class="awardValue">${preview?q.text:q.cents==null?'Added!':'+'+q.text}</div>
    </div>`
  award.querySelector('.awardName').textContent='#'+printCode(card).replace('*','★')+' '+card.name+(card.artReference?' · Reference image':'')
  if (milestone) {
    award.querySelector('.awardTitle').textContent='✦ '+milestone.title+' ✦'
    if (milestone.value) award.querySelector('.awardValue').textContent=milestone.value
  }
  arena.append(award)
  timeout=setTimeout(nextReveal,duration)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  if (fancy) {
    removeTheme=applyTheme(award,card,{duration,reduced})
    if (award.dataset.theme) {
      const theme=document.createElement('div')
      theme.className='awardTheme'
      theme.textContent=award.dataset.theme
      award.querySelector('.awardBody').prepend(theme)
    }
  }
  void sound('reveal',level)
  if (!reduced) {
    burst(level,{x:innerWidth*.5,y:innerHeight*.4},duration,award.style)
  }
}
