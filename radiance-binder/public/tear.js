// Original stage artwork. All the foil layers are local and scale with the available space.
import { setArt } from './set-art.js'

function prismWrapper(catalog) {
  const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
  const sparks=[[40,191,10],[68,155,6],[78,204,14],[106,125,7],[210,134,5],[264,145,11],[253,221,7],[284,258,12],[63,319,12],[87,355,6],[229,348,15],[271,390,5],[45,383,4],[186,363,4],[57,472,5],[263,472,5]]
  const ribs=repeat(19,i=>`<path d="M${i*18-2} 486L160 270" stroke="#c5b6fe" opacity=".27"/>`)
  const rays=repeat(32,i=>`<path d="M158 245L${144+i%4} ${-16+i%5*14}L172 245Z" fill="${i%2?'#79fffa':'#ffb5fc'}" opacity="${.045+i%4*.025}" transform="rotate(${i*11.25} 160 245)"/>`)
  const creases=repeat(12,i=>`<path d="M${4+i*28} 503l${i%2?18:-14} -${18+(i*29)%45} ${i%2?-12:17} ${18+(i*29)%45}Z" fill="${i%2?'#e1fdff':'#10113f'}" opacity=".14"/>`)
  return `<svg class="tp-art" viewBox="0 0 320 548" aria-hidden="true">
    <defs>
      <linearGradient id="tp-night" x1=".17" y1="0" x2=".9" y2=".9">
        <stop stop-color="var(--set-light)"/><stop offset=".16" stop-color="var(--set-base)"/><stop offset=".33" stop-color="var(--set-night)"/><stop offset=".58" stop-color="var(--set-base)"/><stop offset=".77" stop-color="var(--set-night)"/><stop offset="1" stop-color="var(--set-gold)"/>
      </linearGradient>
      <radialGradient id="tp-stage" cx=".55" cy=".44" r=".56">
        <stop stop-color="#fffceb"/><stop offset=".18" stop-color="var(--set-light)"/><stop offset=".38" stop-color="var(--set-base)"/><stop offset=".72" stop-color="#262181" stop-opacity=".45"/><stop offset="1" stop-color="#101545" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="tp-metal" x1="0" y1=".2" x2=".95" y2=".62">
        <stop stop-color="#5f98e9"/><stop offset=".15" stop-color="#5bfffa"/><stop offset=".28" stop-color="#edfff9"/><stop offset=".45" stop-color="#7a91ff"/><stop offset=".63" stop-color="#fbd5f8"/><stop offset=".78" stop-color="#ff77d3"/><stop offset="1" stop-color="#763ccc"/>
      </linearGradient>
      <linearGradient id="tp-gold" x1="0" y1=".7" x2="1" y2=".4">
        <stop stop-color="#aa4c27"/><stop offset=".15" stop-color="#ffaf46"/><stop offset=".3" stop-color="#fff6a0"/><stop offset=".42" stop-color="#fffdde"/><stop offset=".65" stop-color="#e48c4a"/><stop offset=".88" stop-color="#fff5b1"/><stop offset="1" stop-color="#d56043"/>
      </linearGradient>
      <linearGradient id="tp-title" x1="0" y1="0" x2=".25" y2="1">
        <stop stop-color="#fff"/><stop offset=".44" stop-color="#fff8e8"/><stop offset=".51" stop-color="#a4ffff"/><stop offset=".72" stop-color="#d7e6ff"/><stop offset="1" stop-color="#ffbfef"/>
      </linearGradient>
      <pattern id="tp-wire" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0L8 8M8 0L0 8" stroke="#ffeccc" stroke-width="1.15"/><circle cx="4" cy="4" r="1.15" fill="#fff"/></pattern>
      <path id="tp-star" d="M0 -1.34C.09 -.37.24 -.12 1 0C.24 .12.09 .37 0 1.34C-.09 .37-.24 .12-1 0C-.24 -.12-.09 -.37 0 -1.34Z"/>
    </defs>
    <rect width="320" height="548" fill="url(#tp-night)"/>
    <rect width="320" height="548" fill="url(#tp-stage)"/>
    ${rays}
    <path d="M0 75L180 373L61 119Z" fill="#86fbff" opacity=".37"/>
    <path d="M320 69L171 332L262 110Z" fill="#ffabd9" opacity=".47"/>
    <path d="M0 143L136 322L0 230Z" fill="#5bfffc" opacity=".29"/>
    <path d="M320 156L186 342L320 276Z" fill="#ff65b7" opacity=".53"/>
    <path d="M0 240L167 394L320 276V507H0Z" fill="#1d165a" opacity=".59"/>
    <path d="M0 276L40 307L0 355M320 222L268 324L320 291" fill="url(#tp-metal)" opacity=".8"/>
    ${ribs}
    <g fill="none" stroke="url(#tp-metal)">
      <circle cx="160" cy="244" r="107" stroke-width="1.3"/><circle cx="160" cy="244" r="101" stroke-dasharray="1 4" stroke-width="3"/>
      <path d="M160 112L294 244L160 378L26 244Z" stroke-width="2.8"/>
      <path d="M160 100L306 244L160 390L14 244Z" stroke-width="1"/>
      <ellipse cx="160" cy="248" rx="156" ry="39" transform="rotate(-20 160 248)" stroke-width="2"/>
    </g>
    <path d="M160 114L290 243L160 368L28 243Z" fill="#5d54f2" opacity=".25"/>
    ${catalog.code==='RAD'?`<g transform="rotate(26 157 250)" stroke-linejoin="round">
      <path d="M119 203L145 356L158 379L174 357L194 201Z" fill="#2d1456" stroke="url(#tp-gold)" stroke-width="4"/>
      <path d="M128 225L146 352L157 367L167 231Z" fill="#3c89e5"/>
      <path d="M127 228L145 350L150 243Z" fill="#8dffff"/>
      <path d="M182 222L158 368L170 352Z" fill="#e24eae"/>
      <path d="M148 237L158 373L174 230Z" fill="url(#tp-metal)"/>
      <path d="M137 277L173 279L171 292L139 290Z M145 346L170 347L169 352L146 351Z" fill="url(#tp-gold)"/>
      <path d="M135 230L143 271L157 287L175 270L180 226Z" fill="#32144e" stroke="url(#tp-gold)" stroke-width="3"/>
      <path d="M157 126L195 141L213 174L207 216L186 241L157 253L123 240L104 210L102 173L121 142Z" fill="#181449" stroke="url(#tp-gold)" stroke-width="5"/>
      <path d="M157 130L193 144L207 177L203 210L183 237L158 244L128 235L110 208L107 173L123 145Z" fill="url(#tp-metal)"/>
      <path d="M157 130L123 145L139 171Z" fill="#f0fff1"/>
      <path d="M157 130L139 171L171 171Z" fill="#80ebf0"/>
      <path d="M157 130L193 144L171 171Z" fill="#d291fb"/>
      <path d="M193 144L171 171L207 177Z" fill="#ffdefd"/>
      <path d="M108 174L139 171L126 220L110 208Z" fill="#354ac2"/>
      <path d="M139 171L171 171L187 222L126 220Z" fill="#4a229c"/>
      <path d="M171 171L207 177L203 210L187 222Z" fill="#cd298a"/>
      <path d="M110 169L134 144L180 141L205 172L200 206L181 224L136 222L112 203Z" fill="url(#tp-wire)" opacity=".85"/>
      <path d="M102 175Q157 192 213 177L212 185Q157 200 103 183Z" fill="url(#tp-gold)" stroke="#d79578"/>
      <path d="M109 214Q158 233 205 215L187 239L157 251L123 240Z" fill="url(#tp-gold)"/>
      <path d="M137 227L157 250L177 227L157 218Z" fill="#3ba9e3"/>
      <path d="M137 227L157 250L157 218Z" fill="#effff5"/>
      <use href="#tp-star" transform="translate(157 260) scale(10)" fill="#ffe99a"/>
    </g>` : `<g transform="translate(42 126)">${setArt(catalog.code,'wrapper').replace('<svg ', '<svg width="236" height="236" ')}</g>`}
    <path d="M6 288Q36 329 197 279Q289 249 309 212Q295 252 201 287Q35 347 6 288" fill="url(#tp-metal)"/>
    <path d="M7 303Q128 352 295 233Q194 323 7 303" fill="url(#tp-gold)"/>
    <path d="M0 347L160 382L320 347V488L160 502L0 488Z" fill="#151141" opacity=".71"/>
    <path d="M0 352L84 374L14 366Z M320 352L236 374L306 366Z" fill="url(#tp-metal)"/>
    <path d="M17 468H62L78 472L62 476H17M303 468H258L242 472L258 476H303" fill="url(#tp-gold)"/>
    <text x="161" y="108" text-anchor="middle" fill="#fff0b4" font-size="18" letter-spacing="5" font-weight="800">PRACTICE</text>
    <text x="156" y="443" text-anchor="middle" font-family="Barlow, sans-serif" font-style="italic" font-size="62" letter-spacing="-1.2" font-weight="800" textLength="276" lengthAdjust="spacingAndGlyphs" stroke="#26194c" stroke-width="6" paint-order="stroke fill" fill="url(#tp-title)">${catalog.name.toUpperCase()}</text>
    <text x="161" y="477" text-anchor="middle" font-weight="700" fill="#ffefba" font-size="13" letter-spacing="2.5">BOOSTER PACK</text>
    ${sparks.map(([x,y,z],i)=>`<use href="#tp-star" transform="translate(${x} ${y}) scale(${z})" fill="${['#fff9b5','#afffff','#fff'][i%3]}"/>`).join('')}
    ${creases}
  </svg>`
}

export function mountTear(mount,{catalog,open,sound}) {
  const rig=document.createElement('div')
  rig.className='tp-rig'
  rig.setAttribute('aria-hidden','true')
  rig.innerHTML=`<div class="tp-pack">
    <div class="tp-light"></div>
    <div class="tp-body">${prismWrapper(catalog)}<div class="tp-ridge"></div><div class="tp-shine"></div></div>
    <div class="tp-lid tp-rest"><div class="tp-ridge"></div></div>
    <div class="tp-lid tp-peel"><div class="tp-ridge"></div></div>
    <div class="tp-cue"><i></i><i></i></div><div class="tp-trail"></div><div class="tp-point"></div>
    <div class="tp-hit"></div>
  </div>`
  mount.append(rig)
  const part=id=>rig.querySelector('.tp-'+id)
  const pack=part('pack'),hit=part('hit'),lid=part('peel'),rest=part('rest'),body=part('body')
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
  let active=null,progress=0,dir=1,started=false,finished=false,frame,timer
  const jag=Array.from({length:53},(_,i)=>`${100*i/52}% ${12.4+(i%2?-.39:.05)+.13*Math.sin(i*7)}%`)
  body.style.clipPath=`polygon(${jag.join(',')},100% 100%,0 100%)`
  const lidSeam=jag.map(p=>p.replace(/[\d.]+%$/,v=>(parseFloat(v)*100/12.5)+'%'))
  const trim=document.createElement('div')
  // A shared cut edge keeps the raised strip touching the still-sealed portion.
  for (const top of [lid,rest]) {
    const foil=trim.cloneNode()
    foil.className='tp-foil'
    foil.style.clipPath=`polygon(0 0,100% 0,${lidSeam.slice().reverse().join(',')})`
    foil.append(top.firstElementChild)
    top.append(foil)
  }
  function splinters(count,force) {
    if (reducedMotion.matches) return
    const w=pack.offsetWidth
    for (let i=0;i<count;i++) {
      const p=document.createElement('i')
      p.className='tp-chip'
      p.style.left=(force?Math.random()*100:(dir>0?progress:1-progress)*100)+'%'
      p.style.background=['#ffd78b','#fff','#89fff6','#ffabe9'][i%4]
      const x=w*(Math.random()-.5)*(force?1.4:.42), y=w*(Math.random()+.08)*(force?.62:.19)
      pack.append(p)
      const a=p.animate([{transform:'scale(1)',opacity:1},
        {transform:`translate(${x*.65}px,${-y}px) rotate(150deg)`,opacity:1,offset:.45},
        {transform:`translate(${x}px,${.3*y}px) rotate(330deg) scale(.15)`,opacity:0}],
        {duration:(force?550:310)+Math.random()*180,easing:'ease-out'})
      a.onfinish=()=>p.remove()
    }
  }
  function cut(p) {
    progress=Math.min(1,Math.max(0,p))
    const x=100*(dir>0?progress:1-progress)
    pack.style.setProperty('--cut',x+'%')
    rest.style.clipPath=dir>0?`inset(0 0 0 ${x}%)`:`inset(0 ${100-x}% 0 0)`
    lid.style.clipPath=dir>0?`inset(0 ${100-x}% 0 0)`:`inset(0 0 0 ${x}%)`
    part('trail').style.clipPath=lid.style.clipPath
    lid.style.transformOrigin=x+'% 100%'
    lid.style.transform=`rotate(${dir*progress*11}deg) rotateX(${progress*-22}deg)`
  }
  cut(0)
  function release() {
    if (active && hit.hasPointerCapture(active.id)) hit.releasePointerCapture(active.id)
    active=null
  }
  function destroy() {
    finished=true
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    release()
    rig.remove()
  }
  function handoff() {
    if (finished) return
    destroy()
    open()
  }
  function sweep(to,duration,done) {
    cancelAnimationFrame(frame)
    const initial=progress, start=performance.now()
    function draw(now) {
      const f=Math.max(0,Math.min(1,(now-start)/duration))
      cut(initial+(to-initial)*(f*f*(3-2*f)))
      if (f<1) frame=requestAnimationFrame(draw)
      else done()
    }
    frame=requestAnimationFrame(draw)
  }
  function rip() {
    if (started || finished) return
    started=true
    release()
    const speed=progress>0?110:240
    if (!progress) sound?.('slice')
    rig.classList.add('tp-cutting')
    if (reducedMotion.matches) {
      sound?.('tear')
      rig.classList.add('tp-open')
      timer=setTimeout(handoff,160)
      return
    }
    sweep(1,speed,()=>{
      sound?.('tear')
      rig.classList.add('tp-open')
      splinters(42,true)
      lid.animate([{transform:lid.style.transform,opacity:1},
        {transform:`translate(${dir*18}%,-130%) rotate(${dir*29}deg) rotateX(50deg)`,opacity:1,offset:.45},
        {transform:`translate(${dir*83}%,-225%) rotate(${dir*68}deg) rotateX(158deg)`,opacity:0}],
        {duration:510,easing:'ease-out',fill:'forwards'})
      body.animate([{transform:'none',opacity:1},{transform:'translateY(3%) scaleX(.96)',offset:.24},
        {transform:`translateY(88%) rotate(${-dir*11}deg) scaleX(.91)`,opacity:0}],
        {duration:530,easing:'cubic-bezier(.55,0,.37,1)',fill:'forwards'})
      timer=setTimeout(handoff,570)
    })
  }
  hit.onpointerdown=e=>{
    if (started || finished || active || !e.isPrimary || e.button!==0) return
    e.preventDefault()
    cancelAnimationFrame(frame)
    cut(0)
    active={id:e.pointerId,x:e.clientX,bounds:pack.getBoundingClientRect(),moved:false,last:0}
    hit.setPointerCapture(e.pointerId)
  }
  function drag(e) {
    if (!active || active.id!==e.pointerId) return
    const dx=e.clientX-active.x, {left,right,width}=active.bounds
    if (!active.moved) {
      if (Math.abs(dx)<4) return
      active.moved=true
      dir=Math.sign(dx)
      rig.classList.add('tp-cutting')
      sound?.('slice')
    }
    const fraction=(dir>0?e.clientX-left:right-e.clientX)/width
    cut(Math.min(fraction,Math.max(0,dx*dir/width)*2.7))
    if (Math.abs(progress-active.last)>.034) {
      active.last=progress
      splinters(2,false)
    }
    if (progress>=.88) rip()
  }
  function reset() {
    release()
    if (started || finished) return
    const settled=()=>{cut(0);rig.classList.remove('tp-cutting')}
    if (!progress || reducedMotion.matches) settled()
    else sweep(0,165,settled)
  }
  hit.onpointermove=drag
  hit.onpointerup=e=>{
    drag(e)
    if (!active || active.id!==e.pointerId) return
    if (progress>=.54 || (e.clientX-active.x)*dir>=active.bounds.width*.33) rip()
    else reset()
  }
  hit.onlostpointercapture=hit.onpointercancel=e=>{if (active?.id===e.pointerId) reset()}
  return {rip,destroy}
}
