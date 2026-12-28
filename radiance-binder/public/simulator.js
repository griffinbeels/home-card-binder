import {imageFile, isTurned, isSpecial, isBase, usd} from './model.js'
import {applyTheme} from './themes.js'
import {mountTear} from './tear.js'
import {sound,silence,variant} from './sound.js'
import {registers} from './pack-sound.js'

const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const number=c=>'#'+c.code.replace('*','★')
const icon=name=>`<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const animation=(node,keys,time,easing='cubic-bezier(.21,.77,.25,1)')=>
  node.animate(keys,{duration:reduced()?1:time,easing})

// Practice has a separate view and no write API. Each deal uses the latest
// real collection. It never shares simulated pulls with the shared binder.
export function createSimulator(modal,{read,feedback,inspect}) {
  const root=modal.querySelector('#simScreen')
  const live=modal.querySelector('#simAnnounce')
  let boosted=true, pack=[], index=0, screen='closed', wrapper, clearTheme
  const recentBySet=new Map()
  let dragging, busy=false, holdClick=false, tick=0, register=1
  const cue=(kind,options={})=>void sound('pack',{kind,index,register,...options})
  const $=q=>root.querySelector(q)
  const announce=s=>{live.textContent=s}
  const sold=p=>p.pair ? read().prices[p.pair.id]?.Normal : read().prices[p.card.id]?.[p.finish]
  const text=p=>p.back?p.card.name+' / '+p.back.name:p.card.name
  function reset() {
    tick++
    busy=holdClick=false
    dragging=null
    wrapper?.destroy()
    wrapper=null
    clearTheme?.()
    clearTheme=null
    root.replaceChildren()
    root.removeAttribute('data-theme')
  }
  function setScreen(name,html) {
    reset()
    screen=name
    root.dataset.screen=name
    root.innerHTML=html
  }
  function open() {
    if (modal.open || !read().odds.available) return
    modal.querySelector('#simTitle').textContent=read().catalog.name+' · Practice'
    modal.showModal()
    document.body.classList.add('hasSheet')
    feedback()
    wrapperView()
  }
  function close() {
    if (!modal.open) return
    reset()
    screen='closed'
    if (!document.querySelector('#celebration .award')) silence()
    modal.close()
    document.body.classList.remove('hasSheet')
    feedback()
  }
  function wrapperView() {
    index=0
    register=variant('pack register',registers)
    setScreen('wrapper',`<div class="modeBar" role="group" aria-label="Practice pack odds">
        <button data-mode="boost" type="button">${icon('spark')} Boosted</button>
        <button data-mode="estimate" type="button">Set odds</button>
      </div>
      <p class="modeHelp"></p>
      <div class="simStage"></div>
      <div class="simBottom">
        <p class="simPrompt">Swipe across the top to tear it open</p>
        <button class="simAction" data-rip type="button">${icon('packIcon')} Open pack</button>
      </div>`)
    showMode()
    wrapper=mountTear($('.simStage'),{catalog:read().catalog,open:()=>deal(),sound:kind=>{
      if (kind==='tear') {
        for(const b of root.querySelectorAll('button')) b.disabled=true
        $('.simPrompt').textContent='Opening your pack…'
      }
      cue(kind)
    }})
    announce('Simulated '+read().catalog.name+' booster. Swipe across the top or tap Open pack.')
  }
  function showMode() {
    for (const b of root.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',String((b.dataset.mode==='boost')===boosted))
    $('.modeHelp').textContent=boosted?'A special pull and a missing base card if you need one.':'Uses estimated English booster odds.'
  }
  function deal() {
    const {odds,owned,catalog}=read()
    const recent=recentBySet.get(catalog.code) || []
    pack=odds.open(owned,boosted,recent)
    recentBySet.set(catalog.code,[...recent,...pack.slice(11).map(p=>p.card.code)].slice(-18))
    index=0
    setScreen('deal',`<div class="dealTop">
        <div><strong id="simCount"></strong><span class="boostTag">${boosted?'Boosted':'Set odds'}</span></div>
        <button type="button" data-inspect aria-label="Inspect this card">${icon('zoom')}<span>Inspect</span></button>
        <button type="button" data-recap>See all 14 ${icon('right')}</button>
      </div>
      <div class="simTrack" aria-hidden="true">${pack.map(()=>'<i></i>').join('')}</div>
      <div class="simStage">
        <div class="simDeck">
          <div class="deckUnder"></div>
          <div class="deckUnder"></div>
          <div class="deckUnder"></div>
        </div>
      </div>
      <div class="dealInfo">
        <span class="simTag"></span><h3 id="dealName"></h3>
        <div class="dealPrice"></div>
      </div>
      <div class="simBottom simChoices">
        <button class="simSecondary" data-jump type="button">Highlights</button>
        <button class="simAction" data-next type="button"></button>
      </div>`)
    pack.forEach(({card})=>{const image=new Image();image.src=imageFile(card)})
    showCard(true)
  }
  function nextHit() {
    const {owned}=read()
    // When starting out, every common is new. Jump to the interesting slots.
    const hunting=read().baseCount>=read().catalog.baseSize/2
    return pack.findIndex(({card},i)=>i>index && (isSpecial(card) || card.rarity==='Epic' ||
      (isBase(card) && !owned[card.code] && (hunting || card.rarity==='Rare'))))
  }
  const tierOf=c=>isSpecial(c) ? (['Ultimate','Signature'].includes(c.rarity)?3:2) :
    c.rarity==='Epic' || (c.rarity==='Rare' && !read().owned[c.code]) ? 1 : 0
  function showCard(first=false) {
    const p=pack[index],c=p.card
    const special=isSpecial(c), gap=!read().owned[c.code]
    const tier=tierOf(c)
    const stage=$('.simStage'),deck=$('.simDeck')
    clearTheme?.()
    clearTheme=applyTheme(stage,c,{duration:3600,reduced:reduced()})
    stage.classList.toggle('isHit',tier>0)
    stage.dataset.tier=String(tier)
    for(const [i,el] of [...deck.querySelectorAll('.deckUnder')].entries()) el.hidden=pack.length-index-1<=i
    const card=document.createElement('button')
    card.className='dealCard'+(p.finish==='Foil'?' foil':'')+(c.wide?' wide':'')+(isTurned(c)?' turn':'')
    card.type='button'
    card.dataset.deal=String(index)
    card.setAttribute('aria-label',`${text(p)}. ${index===pack.length-1?'See your pack':'Show next card'}`)
    card.innerHTML=`<img src="${imageFile(c)}" draggable="false" alt="${esc(text(p))}">`
    deck.append(card)
    $('.simTag').textContent=special?`✦ ${stage.dataset.theme || c.rarity} ✦`:
      first?'Tap or swipe for the next card':gap && isBase(c)?'Missing in your binder':p.back?'Two-sided token':p.finish==='Foil'?'Foil':c.type
    $('#simCount').textContent=`${index+1} / ${pack.length}`
    $('#dealName').textContent=number(c)+' '+text(p)
    $('.dealPrice').innerHTML=`<span>${c.rarity}</span><strong>${usd(sold(p))}${p.pair?' per pair':''}</strong>`
    $('.simTrack').classList.toggle('finale',index>=10)
    for (const [i,mark] of [...$('.simTrack').children].entries()) {
      mark.classList.toggle('current',i===index)
      mark.classList.toggle('seen',i<index)
    }
    const last=index===pack.length-1
    $('[data-next]').innerHTML=(last?'See pulls':'Next card')+icon('right')
    $('[data-jump]').hidden=nextHit()<0
    announce(`Card ${index+1} of 14. ${number(c)} ${text(p)}. ${c.rarity}. ${usd(sold(p))}.`)
    cue('show',{level:tier})
    if (special) {
      animation(card,[
        {transform:'translateY(7%) perspective(900px) rotateY(-86deg) scale(.77)',opacity:0},
        {transform:'perspective(900px) rotateY(13deg) scale(1.028)',opacity:1,offset:.68},
        {transform:'none',opacity:1}
      ],760)
    } else {
      const side=variant('fan',[-1,1,-.6,.6])
      animation(card,[
        {transform:`translateY(${first?14:3}%) rotate(${side*(first?5:2)}deg) scale(${first?.76:.94})`,opacity:first?.12:.82},
        {transform:'none',opacity:1}
      ],first?425:245)
    }
    animation($('.dealInfo'),[{opacity:.1,transform:'translateY(7px)'},{opacity:1,transform:'none'}],290)
    watchDrag(card)
  }
  function watchDrag(card) {
    card.onpointerdown=e=>{
      if (busy || e.isPrimary===false || e.button!==0) return
      holdClick=false
      dragging={id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now(),w:card.offsetWidth}
      card.setPointerCapture(e.pointerId)
    }
    card.onpointermove=e=>{
      if (!dragging || e.pointerId!==dragging.id || busy) return
      const dx=e.clientX-dragging.x,dy=e.clientY-dragging.y
      if (Math.hypot(dx,dy)<6) return
      holdClick=true
      card.style.transform=`translate3d(${dx}px,${dy*.8}px,0) rotate(${Math.max(-22,Math.min(22,dx/dragging.w*25))}deg)`
    }
    card.onpointerup=e=>{
      if (!dragging || e.pointerId!==dragging.id) return
      const {x,y,w,time}=dragging
      dragging=null
      const dx=e.clientX-x,dy=e.clientY-y
      const dist=Math.hypot(dx,dy)
      if (dist>Math.max(30,w*.18) || dist>16 && dist/(performance.now()-time)>.42) {
        holdClick=true
        void advance(index+1,dx,dy)
      } else settle(card)
    }
    card.onpointercancel=card.onlostpointercapture=()=>{
      if(dragging) {dragging=null;settle(card)}
    }
  }
  function settle(card) {
    if (!card.style.transform) return
    animation(card,[{transform:card.style.transform},{transform:'none'}],195)
    card.style.transform=''
  }
  async function advance(to,dx=0,dy=0) {
    if (busy || screen!=='deal' || to<=index) return
    if (to>=pack.length) {recap();return}
    const card=$('.dealCard')
    const run=tick
    busy=true
    dragging=null
    const wasFocused=document.activeElement===card
    const towards=Math.abs(dx)>12?Math.sign(dx):1
    const endX=Math.abs(dy)>Math.abs(dx)*1.8?dx:towards*Math.max(innerWidth*.7,card.offsetWidth*1.4)
    const endY=Math.abs(dy)>Math.abs(dx)*1.8?Math.sign(dy)*innerHeight:dy*1.35-62
    const start=card.style.transform||'none'
    const level=tierOf(pack[to].card)
    const duration=level>=2 ? 360 : to-index>1 ? 272 : 200
    if (!reduced()) cue('build',{from:index,index:to,level,duration:duration/1000})
    const anim=animation(card,[
      {transform:start,opacity:1},
      {transform:`translate3d(${endX}px,${endY}px,0) rotate(${towards*31}deg)`,opacity:.12}
    ],duration,'cubic-bezier(.45,0,.65,1)')
    await anim.finished.catch(()=>{})
    if (tick!==run) return
    card.remove()
    index=to
    showCard()
    busy=false
    holdClick=false
    if (wasFocused) $('.dealCard').focus({preventScroll:true})
  }
  function recap() {
    const {owned}=read()
    const missing=new Set(pack.filter(p=>!owned[p.card.code] && isBase(p.card)).map(p=>p.card.code)).size
    const count=pack.filter(p=>isSpecial(p.card)).length
    const priced=pack.map(sold).filter(Number.isInteger)
    const sum=priced.reduce((a,b)=>a+b,0)
    setScreen('recap',`<div class="simSummary">
        <h3>Your practice pack</h3>
        <p>${count} special ${count===1?'print':'prints'} · ${missing} missing base ${missing===1?'card':'cards'}</p>
        <div class="recapRow">${priced.length<pack.length?'Value of priced cards':'Estimated pack value'} <strong>${priced.length?usd(sum):'No price yet'}</strong></div>
        <div class="recapGrid">${pack.map((p,i)=>`<button type="button" data-look="${i}" class="${isSpecial(p.card)?'starPull':''}"
          aria-label="View simulated ${number(p.card)} ${esc(text(p))}">
          <span class="thumb${isTurned(p.card)?' sideways':''}"><img alt="" src="${imageFile(p.card)}"></span>
          <b>${number(p.card)}</b><span>${usd(sold(p))}</span></button>`).join('')}</div>
        <p>Tap a card to take a closer look.</p>
      </div><div class="simBottom"><button type="button" class="simAction" data-replay>${icon('packIcon')} Open another pack</button></div>`)
    cue('recap')
    if (!reduced()) for (const [i,b] of [...root.querySelectorAll('[data-look]')].entries()) b.animate(
      [{transform:'translateY(16px) scale(.96)',opacity:0},{transform:'none',opacity:1}],
      {duration:225,delay:i*31,easing:'ease-out',fill:'both'})
    announce('Practice pack complete. No cards were saved.')
  }
  modal.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if (!b || b.disabled || !modal.open) return
    const d=b.dataset
    if ('simClose' in d) close()
    else if ('rip' in d) wrapper?.rip()
    else if ('mode' in d) {boosted=d.mode==='boost';showMode()}
    else if (('deal' in d && !holdClick) || 'next' in d) void advance(index+1)
    else if ('jump' in d) void advance(nextHit())
    else if ('recap' in d) recap()
    else if ('look' in d) inspect(pack[Number(d.look)])
    else if ('inspect' in d && !busy) inspect(pack[index])
    else if ('replay' in d) wrapperView()
  })
  modal.addEventListener('cancel',e=>{e.preventDefault();close()})
  modal.addEventListener('keydown',e=>{
    if (screen==='deal' && e.key==='ArrowRight') {e.preventDefault();void advance(index+1)}
  })
  return {open,close}
}
