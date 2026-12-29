import { setArt, paintSet } from './set-art.js'
import { isBase, isTurned, isSpecial, printCode, pairCode, imageFile, quote, summary, findCards, usd, marketValue, packModel } from './model.js'
import { celebrate, stopCelebration, previewCelebration } from './celebrate.js'
import { printTheme } from './themes.js'
import { createSimulator } from './simulator.js'
import { mountTilt } from './tilt.js'
import { createMotion } from './gyro.js'
import { startingList } from './starting-list.js'

const $ = id => document.getElementById(id)
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`
const esc = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const codeHTML = code => `<span class="code ${code.length>3?'variant':''}"><span class="hash">#</span>${code.replace('*','★')}</span>`
const starName = code => code.replace('*','★')
const rarity = card => `<span class="rarity r-${card.rarity}">${card.rarity}</span>`
const stored = key => { try { return localStorage.getItem('rad.' + key) } catch { return null } }
function store(key, value) { try { localStorage.setItem('rad.' + key, value) } catch {} }
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const gallery = $('gallery')
// Native lazy loading can start dozens of requests several screens away.
// Keep those connections free for taps, live edits and the card being inspected.
const previews=typeof IntersectionObserver==='function' ? new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) {
    if (!isIntersecting || !target.isConnected) continue
    previews.unobserve(target)
    target.src=target.dataset.photo
  }
},{rootMargin:'120px 0px'}) : null
const search = $('searchField')
const sheet = $('sheet')
const tabs = [...document.querySelectorAll('[data-filter]')]
let sets=[],gapScope='base',mapScope=stored('mapScope')==='base'?'base':'all',mapObserver
let availableArt=new Set()
let state, catalog, market, stats, connection, shareLink, wifi, cardMap, dialog, online = false
const compactPhone = matchMedia('(max-width: 480px) and (max-height: 759px)')
let active = 'all', layout = stored('layout') || (compactPhone.matches?'list':'grid')
let large = stored('large') === 'true'
let mapSize = stored('map') || '', odds
let secureLink, fingerprint, onHost, serverMode, marketUpdates, clearInspection, currentTilt
const motion=createMotion()
const simulator=createSimulator($('simulator'),{
  read:()=>({catalog,baseCount:stats.baseCount,owned:state.owned,odds,prices:market.prices}),feedback:mountFeedback,
  inspect:pull=>openDialog('preview',pull.card.code,[pull.card.code],pull)
})
let shown = [], searchOrigin = 0, orderBeforeSearch = '', previousQuery = '', lastPoll = 0
const slots = new Map(), pending = new Map(), leaving = new Map()
const scrolls = new Map()
const controls = $('controls')
const say = message => { $('announcer').textContent = message }
const dateLabel = stamp => new Date(stamp).toLocaleDateString(undefined,{month:'short', day:'numeric', year:'numeric'})
const priceDate = () => market.asOf ? dateLabel(market.asOf) : marketUpdates?'Waiting for prices':'Offline · No prices saved'
const stale = () => Date.now() - Date.parse(market.asOf) > 2 * 86400000
const priceOf = c => quote(c,state.owned,market.prices)
const statusOf = c => state.owned[c.code] ? 'In binder' : isBase(c) ? 'Missing' : 'Not in binder'
const printed=c=>starName(printCode(c))
const editTag=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('')

function inspect(button,c,finish) {
  const tilt=mountTilt(button,c,finish)
  currentTilt=tilt
  motion.connect(tilt)
  return ()=>{motion.disconnect();tilt.destroy();currentTilt=null}
}
motion.onStatus(message=>{
  if ($('tiltHelp')) $('tiltHelp').textContent=message
  if ($('useMotion')) {
    $('useMotion').textContent=motion.enabled?'Motion on':'Phone tilt'
    $('useMotion').setAttribute('aria-pressed',String(motion.enabled))
  }
})

function syncStatus(isLive) {
  online = isLive
  $('connectionLabel').textContent = !isLive ? 'Offline' : serverMode==='preview' ? 'Preview' : 'Synced'
  $('connection').classList.toggle('live',isLive)
  $('alert').hidden = isLive
  $('alertText').textContent = state ? 'Reconnecting. You can browse, but changes are paused.' : 'Keep the binder running and connect to the same Wi-Fi.'
  if (sheet.open) {
    $('sheetAlert').hidden = isLive
    $('sheetAlert').textContent = isLive ? '' : 'Waiting for a connection. Reconnect to save changes.'
    if (dialog?.kind==='setup') updateListPreview()
  }
  for (const button of document.querySelectorAll('[data-add],[data-remove],[data-finish],[data-pair]')) {
    button.disabled = !online || button.dataset.needsFaces==='true' ||
      pending.has(button.dataset.add || button.dataset.remove || button.dataset.pair || dialog?.code)
  }
}

const inGapScope = c=>gapScope==='all' || (gapScope==='base' ? c.base : !c.base)

function updateHeader() {
  stats = summary(catalog,state,market.prices)
  $('baseCount').textContent = stats.baseCount
  $('meter').setAttribute('aria-valuenow',stats.baseCount)
  $('percent').textContent = stats.percent + '%'
  $('fill').style.width = stats.baseCount * 100 / stats.baseSize + '%'
  $('fill').hidden = !stats.baseCount
  $('total').textContent=marketValue(stats)
  $('value').setAttribute('aria-label',catalog.name+' value, '+(stats.unpriced && !stats.priced?'no prices available':marketValue(stats))+
    (stats.unpriced?', '+stats.unpriced+' prices unavailable':''))
  const all=catalog.count-stats.collected.length
  const totals={base:stats.gaps.length,extras:all-stats.gaps.length,all}
  $('missingCount').textContent=totals[gapScope]
  $('gapOptions').hidden=catalog.count===catalog.baseSize || active!=='missing' || !!search.value.trim()
  for (const b of $('gapOptions').children) {
    b.setAttribute('aria-pressed',String(b.dataset.gaps===gapScope))
    b.querySelector('b').textContent=totals[b.dataset.gaps]
  }
  $('ownedCount').textContent = stats.collected.length
  const chance=roundedPercent(odds.any(stats.gaps))
  $('anyChance').textContent = chance
  $('packOdds').setAttribute('aria-label',`Next pack. ${chance} chance of a missing base card. See pack odds.`)
  drawMap()
  $('asOf').textContent = `TCGplayer · USD · ${stale()?'Last prices from ':''}${priceDate()}`
}

function actionHTML(card, collected) {
  if (collected) return icon('check') + 'In binder'
  return `${icon('plus')}<span class="fullLabel">Add to binder</span><span class="compactLabel">Add</span>`
}

function buildSlot(c) {
  const node = document.createElement('article')
  node.className = 'slot'
  node.dataset.code = c.code
  node.setAttribute('aria-label', '#'+starName(c.code)+' '+c.name)
  node.innerHTML = `<div class="slotTop">
      ${codeHTML(printCode(c))}
      <span class="price"></span>
    </div>
    <button type="button" class="preview ${c.wide?'wide':''} ${isTurned(c)?'turn':''}" data-preview="${c.code}" aria-label="Enlarge #${starName(c.code)} ${esc(c.name)}" aria-haspopup="dialog">
      <img decoding="async" fetchpriority="low" data-photo="${imageFile(c)}" alt="${esc(c.name)}">
      <span class="zoomHint">${icon('zoom')}</span>
    </button>
    <div class="cardInfo">
      <h3 class="cardName">${esc(c.name)}</h3>
      ${c.edition?`<span class="printNote">${esc(c.series||c.edition)}</span>`:''}
      ${c.artReference?'<span class="artNote">Reference image</span>':''}
      <div class="metadata">${rarity(c)}${oddsTag(c)}<span class="missingLabel">${isBase(c)?'Missing':'Extra'}</span></div>
      <span class="lookupStatus"></span>
    </div>
    <button class="action" type="button"></button>`
  const image=node.querySelector('img')
  if (previews) previews.observe(image)
  else {
    image.loading='lazy'
    image.src=image.dataset.photo
  }
  return node
}

function updateSlot(node,c) {
  const finish = state.owned[c.code]
  const q = priceOf(c)
  const waiting = pending.has(c.code)
  const key = [finish,q.text,waiting,online,leaving.has(c.code)].join('/')
  if (node.dataset.status === key) return
  node.dataset.status = key
  const price = node.querySelector('.price')
  price.innerHTML = (c.pairs?'<small>Per pair </small>':'') + q.text
  price.setAttribute('aria-label', (c.pairs?'Token pair value ':'Market price ') + q.text)
  const button = node.querySelector('.action')
  node.querySelector('.lookupStatus').textContent = finish ? '' : statusOf(c)
  button.className = 'action ' + (finish ? 'inBinder' : 'primary')
  button.innerHTML = waiting && !finish ? 'Saving…' : actionHTML(c,finish)
  button.disabled = !finish && (waiting || !online)
  node.classList.toggle('saved',Boolean(leaving.has(c.code) && finish))
  node.classList.toggle('absent',!finish)
  node.classList.toggle('baseGap',!finish && isBase(c))
  if (finish) {
    delete button.dataset.add
    button.dataset.preview = c.code
    button.setAttribute('aria-label',`In binder. View #${starName(c.code)} ${c.name}`)
  } else {
    delete button.dataset.preview
    button.dataset.add = c.code
    button.setAttribute('aria-label',`Add to binder · #${starName(c.code)} ${c.name}`)
  }
}

const specialFilters = {
  all: ['All special prints', isSpecial],
  alt: ['Alternate art',c=>/^\d{3}[a-z]$/.test(c.code) && c.booster],
  sp: ['Special art',c=>c.code.startsWith('SP')],
  over: ['Overnumbered',c=>c.booster && c.rarity==='Showcase' && /^\d+$/.test(c.code)],
  signed: ['Signed cards',c=>c.rarity==='Signature'],
  ultimate: ['Ultimate',c=>c.rarity==='Ultimate'],
  runes: ['Alternate runes',c=>c.type==='Rune'],
  promo: ['Promo prints',c=>c.edition==='Promo'],
  metal: ['Metal cards',c=>c.edition==='Metal'],
  large: ['Oversized',c=>c.edition==='Oversized'],
  kr: ['Korea exclusives',c=>c.edition==='Korea exclusive'],
  fr: ['French exclusives',c=>c.edition==='French exclusive'],
  cn: ['China exclusives',c=>c.edition==='China exclusive']
}

function configureFilters() {
  const prints=catalog.cards.filter(isSpecial)
  const filter=$('specialGroup')
  filter.replaceChildren()
  for (const [id,[label,test]] of Object.entries(specialFilters)) {
    const count=prints.filter(test).length
    if (!count || (id!=='all' && count===prints.length)) continue
    const title=id==='sp'?({RAD:'K/DA specials',VEN:'Crystal Rose'}[catalog.code] || label):label
    filter.add(new Option(title,id))
  }
  filter.hidden=filter.length<2
  $('specials').hidden=!prints.length || prints.length===catalog.count
}
function getVisible() {
  const q = search.value.trim()
  if (q) return findCards(catalog.cards, q)
  if (active === 'all') return catalog.cards
  if (active === 'special') {
    const [,test]=specialFilters[$('specialGroup').value]
    return catalog.cards.filter(c=>isSpecial(c) && test(c))
  }
  if (active === 'binder') return stats.collected
  if (gapScope==='base' && !leaving.size) return stats.gaps
  return catalog.cards.filter(c=>inGapScope(c) && (!state.owned[c.code] || leaving.has(c.code)))
}

function positions() {
  const map = new Map()
  if (reduced()) return map
  for (const node of gallery.children) {
    const bounds = node.getBoundingClientRect()
    if (bounds.top <= innerHeight * 1.4 && bounds.bottom > -200) map.set(node,bounds)
  }
  return map
}

function moveSlots(previous) {
  if (!previous?.size || reduced()) return
  for (const [node,box] of previous) {
    if (!node.isConnected) continue
    const next = node.getBoundingClientRect()
    const x = box.left - next.left, y = box.top - next.top
    if ((Math.abs(x) + Math.abs(y)) < 1) continue
    const distant = Math.abs(x) > box.width * 1.5
    node.animate([
      {transform: `translate(${distant?20:x}px, ${distant?0:y}px)`,opacity:distant?.1:1},
      {transform:'none',opacity:1}
    ], {duration:260,easing:'cubic-bezier(.42,0,.22,1)'})
  }
}

function render(previous) {
  if (!catalog) return
  updateHeader()
  const query = search.value.trim()
  shown = getVisible()
  $('specialBar').hidden=active!=='special' || !!query
  $('specialCount').textContent=shown.length
  const exact = !!query && shown.length === 1
  $('setupTrigger').hidden = !!state.revision || !!stats.collected.length
  const versions=exact?catalog.cards.filter(c=>c.name===shown[0].name):[]
  $('otherPrints').hidden=versions.length<2
  if (versions.length>1) $('otherPrints').textContent=`See all ${versions.length} prints of this card`
  gallery.classList.toggle('single',exact)
  gallery.classList.toggle('mixed', !exact && (active==='all' || !!query))
  document.querySelector('main').classList.toggle('looking',!!query)
  for (const button of tabs) button.setAttribute('aria-pressed',String(!query && button.dataset.filter===active))
  $('clear').hidden = !search.value
  const info = $('resultInfo')
  info.classList.toggle('sr',exact)
  info.hidden = !query
  if (query) {
    info.textContent = shown.length === 1 ? `${statusOf(shown[0])} · #${starName(shown[0].code)} ${shown[0].name}` :
      `${shown.length} matches in ${catalog.name}`
  }
  const wanted = new Set(shown.map(c=>c.code))
  for (const node of [...gallery.children]) if (!wanted.has(node.dataset.code)) node.remove()
  let cursor = gallery.firstElementChild
  for (const c of shown) {
    if (!slots.has(c.code)) slots.set(c.code,buildSlot(c))
    const node = slots.get(c.code)
    updateSlot(node,c)
    if (node !== cursor) gallery.insertBefore(node,cursor)
    else cursor = cursor.nextElementSibling
  }
  const empty = $('empty')
  empty.hidden = !!shown.length
  if (!shown.length) {
    const [headline,detail,button] = query ?
      ['No matching card','Check the name or number in '+catalog.name+'.','Clear search'] :
      active === 'missing' ? [gapScope==='extras'?'All extras found!':'Set complete!',
        gapScope==='base'?'You collected every card in the main checklist.':'You have every print on this list.','See your binder'] :
      ['Your binder is empty','Choose a card to start your collection.','See all cards']
    empty.innerHTML = `${icon(query?'search':'cards')}<h2>${headline}</h2><p>${detail}</p><button class="primary" id="emptyAction">${button}</button>`
  }
  moveSlots(previous)
  // Do not interrupt a drag or recalibrate a phone when a different card is saved.
  if (sheet.open && !['share','setup','sets'].includes(dialog.kind) && (dialog.kind!=='preview' ||
      (!dialog.full && (dialog.revision!==state.versions[dialog.code] ||
      dialog.pricedAt!==market.asOf || cardMap.get(dialog.code).pairs)))) refreshDialog()
}

function leaveAfterTap(code) {
  if (active !== 'missing' || !cardMap.has(code) || !inGapScope(cardMap.get(code)) || search.value.trim()) return
  clearTimeout(leaving.get(code))
  leaving.set(code,setTimeout(()=>{
    leaving.delete(code)
    const node = slots.get(code)
    const idx = shown.findIndex(c=>c.code === code)
    const restoreFocus = document.activeElement?.matches(':focus-visible') && node?.contains(document.activeElement)
    const before = positions()
    render(before)
    if (restoreFocus) (gallery.children[Math.min(idx,shown.length-1)]?.querySelector('.action') || $('emptyAction'))?.focus({preventScroll:true})
  },reduced()?350:680))
}
function cancelLeaves() {
  for (const timer of leaving.values()) clearTimeout(timer)
  leaving.clear()
}
// The toolbar itself sticks to the viewport. Its preceding edge stays in the
// document, even when a lookup starts hundreds of cards down the gallery.
function pageTop() { return $('mapSection').getBoundingClientRect().bottom + window.scrollY }
function setFilter(next) {
  cancelLeaves()
  if (!search.value.trim()) scrolls.set(active,window.scrollY)
  search.value = previousQuery = ''
  const last = next === active ? 0 : scrolls.get(next)
  active = next
  render()
  window.scrollTo(0,Math.max(last ?? Math.min(window.scrollY,pageTop()),0))
  if (next==='special') window.scrollTo(0,pageTop())
}
function runSearch() {
  const q = search.value.trim()
  if (q !== previousQuery) closeToast()
  if (!previousQuery && q) {
    searchOrigin = window.scrollY
    orderBeforeSearch = active
    scrolls.set(active,searchOrigin)
  }
  cancelLeaves()
  const wasSearching = !!previousQuery
  previousQuery = q
  render()
  if (wasSearching && !q) window.scrollTo(0,orderBeforeSearch===active ? searchOrigin : 0)
  else if (q) {
    window.scrollTo(0,pageTop())
    // WebKit can adjust the scroll for the input caret after an input event.
    requestAnimationFrame(()=>{
      if (search.value.trim()===q && !sheet.open && document.activeElement===search) window.scrollTo(0,pageTop())
    })
  }
}
function clearSearch() { search.value='';runSearch();search.focus({preventScroll:true}) }

function setLayout(next, initial = false) {
  const before = !initial && positions()
  const topSlot = before && [...before].find(([,box]) => box.bottom > controls.getBoundingClientRect().bottom)
  layout = next
  document.documentElement.classList.toggle('large',large)
  $('size').setAttribute('aria-pressed',String(large))
  $('gridView').setAttribute('aria-pressed',String(layout==='grid'))
  $('listView').setAttribute('aria-pressed',String(layout==='list'))
  gallery.classList.toggle('rows', layout==='list')
  if (catalog) drawMap()
  if (!initial) {
    store('large',large)
    store('layout',layout)
    if (topSlot && scrollY > pageTop()) topSlot[0].scrollIntoView({block:'start'})
    moveSlots(before)
  }
}

function openDialog(kind, code, sequence, practice) {
  if (!catalog) return
  dialog = {kind,code,sequence:sequence || shown.map(c=>c.code), zoom:false,practice,full:!!practice}
  if (!dialog.sequence.includes(code) && code) dialog.sequence = [code]
  refreshDialog()
  if (!sheet.open) {
    sheet.showModal()
    document.body.classList.add('hasSheet')
    mountFeedback()
  }
  $('sheetBody').scrollTop = 0
  sheet.querySelector('.dismiss').focus({preventScroll:true})
  if (practice && !motion.enabled && !reduced()) currentTilt.sweep()
}

function cardArt(c) {
  return `<div class="previewArea">
      <button class="bigCard ${c.wide?'wide':''} ${isTurned(c)?'turn':''}" data-zoom aria-label="${dialog.zoom?'Fit':'Zoom in on'} card" aria-pressed="${dialog.zoom}" aria-describedby="tiltHelp" aria-keyshortcuts="Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown">
        <img fetchpriority="high" src="${imageFile(c)}?focus" alt="${esc(c.name)}">
      </button>
    </div>`
}

function imageNote(c) {
  if (!c.artReference) return ''
  const other=cardMap.get(c.artReference.code)
  const note=c.artReference.note || (other && printed(c)!==printed(other)
    ? `The picture shows #${printed(other)}. We don’t have a scan of #${printed(c)}.`
    : 'The artwork, stamp, language or finish may differ.')
  return `<p class="artNote">Reference image. ${esc(note)}</p>`
}

function tiltControls() {
  return `<div class="tiltHint">
      <span id="tiltHelp" role="status">${motion.enabled?'Tilt your phone or drag the card.':'Drag to tilt. Tap to zoom.'}</span>
      ${matchMedia('(pointer: coarse), (any-pointer: coarse)').matches?`<button type="button" id="useMotion" aria-pressed="${motion.enabled}">${motion.enabled?'Motion on':'Phone tilt'}</button>`:''}
    </div>
    <div id="motionInstructions" hidden>${secureSetup()}</div>`
}

function inspectionSheet(c,finish) {
  const theme=printTheme(c)
  const pull=dialog.practice
  const select=!pull && c.finishes.length===2
  const practiceValue=pull?usd(pull.pair?market.prices[pull.pair.id]?.Normal:market.prices[c.id]?.[finish]):''
  const switchFinish=select?`<button type="button" data-sample aria-pressed="${finish==='Foil'}">${icon('gem')}Foil</button>`:''
  return `<div class="lightTable" style="--ink-glow:${theme?.glow||'#47478d'};--ink-light:${theme?.shine||'#99eee7'}">
      ${cardArt(c)}
      <div class="lightTools">
        <h3>${esc(c.name)}</h3>
        ${imageNote(c)}
        <p>${esc(theme?.name || c.rarity)} · ${finish==='Foil'?'Foil':'Standard'}${select?' preview only':''}${pull?' · '+practiceValue+(pull.pair?' per pair':''):''}</p>
        <div class="lightOptions">
          ${switchFinish}
          ${pull?.back?`<button type="button" data-other-face>${icon('undo')}Turn over</button>`:''}
          <button type="button" data-sweep>${icon('spark')}${reduced()?'Move light':'Sweep light'}</button>
          ${theme?`<button type="button" data-show-pull>${icon('gem')}Preview pull</button>`:''}
        </div>
        ${tiltControls()}
      </div>
    </div>`
}

function cardSheet(c) {
  const {finish,text} = priceOf(c)
  const { sequence } = dialog
  const idx = sequence.indexOf(c.code)
  const owned = !!state.owned[c.code]
  const enabled = online && !pending.has(c.code)
  const options = c.finishes.length === 2 ? `<div class="finish" role="group" aria-label="Card finish">
    ${c.finishes.map(f=>`<button type="button" aria-pressed="${f===(dialog.finish || finish)}" data-finish="${f}" ${enabled?'':'disabled'}>
      ${f==='Normal'?'Standard':'Foil'} · ${usd(market.prices[c.id]?.[f])}
    </button>`).join('')}</div>` : ''
  const pairs = c.pairs ? `<div class="tokenBox"><p>Each price covers both sides of a token.</p>${pairRows(c.pairs)}</div>` : ''
  const nav = sequence.length > 1 ? `<div class="previewNav">
    <button type="button" data-step="-1" aria-label="Previous card" ${idx<=0?'disabled':''}>${icon('left')}</button>
    <span>${idx+1} of ${sequence.length}</span>
    <button type="button" data-step="1" aria-label="Next card" ${idx===sequence.length-1?'disabled':''}>${icon('right')}</button>
  </div>` : ''
  return `${cardArt(c)}
    <div class="previewDetails">
      <h3>${esc(c.name)}</h3>
      ${c.edition?`<p class="printNote">${esc([c.edition,c.series].filter(Boolean).join(' · '))}${c.catalogPreview?' · Promo preview':''}</p>`:''}
      ${imageNote(c)}
      <p class="metadata">${rarity(c)}${oddsTag(c)}</p>
      <p class="cardDomain">${[c.type,c.domain].filter(Boolean).map(esc).join(' · ')}</p>
      ${!c.booster?`<p class="cardDomain">${printSource(c)}</p>`:`<button class="pullInfo" type="button" data-show-odds>${pullRate(c)} ${icon('info')}</button>`}
      <div class="priceRow"><span>${c.pairs?'Per token pair':c.finishes.length===1?finish==='Foil'?'Foil market price':'Market price':'Market price'}</span>
        <strong>${dialog.finish?usd(market.prices[c.id]?.[dialog.finish]):text}</strong>
      </div>
      ${options?`<p class="finishLabel">${owned?'Finish in your binder':'Choose a finish to add'}</p>${options}`:''}
      ${tiltControls()}
      ${owned ? `<div class="collectedLine">${icon('check')} In binder</div>
        <button class="remove" type="button" data-remove="${c.code}" ${enabled?'':'disabled'}>${isBase(c)?'Mark as missing':'Remove from binder'}</button>` :
        `<button class="primary" type="button" data-add="${c.code}" ${enabled?'':'disabled'}>${icon('plus')} Add to binder</button>`}
      ${nav}${pairs}
      ${c.id ? `<a class="marketLink" href="https://www.tcgplayer.com/product/${c.id}" target="_blank" rel="noopener noreferrer">View on TCGplayer</a>` : c.source?`<a class="marketLink" href="${esc(c.source)}" target="_blank" rel="noopener noreferrer">View this print</a>`:''}
    </div>`
}

function pairRows(ids) {
  return catalog.pairs.filter(pair => ids?.includes(pair.id) ?? true).map(pair=>{
    const code = pairCode(pair.id)
    const needsFaces = pair.faces.some(key=>!state.owned[key])
    const disabled = !online || pending.has(code) || needsFaces
    const name = pair.faces.map(key=>cardMap.get(key).name).join(' / ')
    return `<div class="pairRow">
      <span>${name}</span><b>${usd(market.prices[pair.id].Normal)}</b>
      <button type="button" aria-label="Count ${name} in binder value" data-pair="${code}" data-needs-faces="${needsFaces}" aria-pressed="${!!state.owned[code]}" ${disabled?'disabled':''}>${state.owned[code] ? icon('check')+'Counted':needsFaces?'Need both sides':'Count'}</button>
    </div>`
  }).join('')
}

function priceItem(c,cents,added) {
  return `<button type="button" class="priceItem" data-preview="${c.code}">
    <img src="${imageFile(c)}" alt="" loading="lazy">
    <span>${esc(c.name)}<small>#${starName(c.code)} · ${added?new Date(added).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):c.rarity}</small></span>
    <strong>${usd(cents)}</strong>${icon('right')}
  </button>`
}

function valueSheet() {
  const baseValue = stats.ranked.reduce((n,r)=>n + (isBase(r.card)?r.cents:0),0)
  const extrasValue = stats.total - baseValue - stats.tokenCents
  const partValue=(cents,base)=>{
    const numbers=stats.collected.filter(c=>!c.pairs && c.base===base)
    const priced=stats.ranked.filter(r=>r.card.base===base).length
    return marketValue({total:cents,priced,unpriced:numbers.length-priced})
  }
  const pairs = catalog.pairs.filter(p=>state.owned[pairCode(p.id)]).length
  const recent = []
  for (const h of state.history) {
    if (!h.value || h.before || !state.owned[h.code] || !cardMap.has(h.code) || recent.some(r=>r.code===h.code)) continue
    recent.push(h)
    if (recent.length===5) break
  }
  const list = stats.ranked.slice(0,5)
  return `<div class="portfolio">
    <div class="worth">
      <div>Estimated value · ${esc(catalog.name)}</div>
      <strong>${stats.unpriced && !stats.priced?'No price yet':marketValue(stats)}</strong>
      <div>${stats.collected.length} entries in your binder</div>
    </div>
    <p class="fine">TCGplayer · USD · ${priceDate()}${stale()?' · Saved prices':''}</p>
    <div class="dataRow combined"><span>All sets</span><strong id="allValue">${allValue()}</strong></div>
    <p class="fine">${catalog.kind==='promos'?'Each distinct print counts once.':`Collect the ${stats.baseSize} base cards to finish this set. Extras count toward its value.`}
      <span id="totalNote" ${sets.some(s=>s.unpriced)?'':'hidden'}>* Partial totals leave out missing prices. A dash means no prices are available.</span></p>
    ${stats.unpriced?`<p class="warning">${stats.unpriced} ${stats.unpriced===1?'entry has':'entries have'} no market price yet.</p>`:''}
    <div class="dataRow"><span>${catalog.kind==='promos'?'Prints':'Base set'} (${stats.baseCount}/${stats.baseSize})</span><strong>${partValue(baseValue,true)}</strong></div>
    ${catalog.count>stats.baseSize?`<div class="dataRow"><span>Extra cards</span><strong>${partValue(extrasValue,false)}</strong></div>`:''}
    ${catalog.pairs.length?`<div class="dataRow"><span>Token pairs (${pairs})</span><strong>${marketValue({total:stats.tokenCents,priced:pairs-stats.unpricedPairs,unpriced:stats.unpricedPairs})}</strong></div>`:''}
    ${recent.length ? `<h3>Recently added</h3>${recent.map(h=>{
      const c=cardMap.get(h.code)
      return priceItem(c,priceOf(c).cents,h.at)
    }).join('')}` : ''}
    ${list.length?`<h3>Most valuable cards</h3>${list.map(r=>priceItem(r.card,r.cents)).join('')}`:''}
    ${catalog.pairs.length?`<details id="breakdown"><summary>Token pairs</summary>
      <p>We count each two-sided token once. Both faces must be in your binder to count a pair.</p>${pairRows()}
    </details>`:''}
    <details id="sources"><summary>How prices work</summary>
      <p>This estimate counts one copy per printing. It uses the standard finish where available. Tap a card to choose foil. Signed cards have their own number with a star.</p>
      <p>${marketUpdates?'This computer checks for US market prices daily while the binder is open.':'Live price updates are off. We show the last saved prices.'} Prices come from recent sales. Your sale price can vary.</p>
      ${market.asOf?`<p>Last price update<br><b>${new Date(market.asOf).toLocaleString()}</b></p>`:''}
      <p><a href="https://help.tcgplayer.com/hc/en-us/articles/213588017-TCGplayer-Market-Price" target="_blank" rel="noreferrer">TCGplayer Market Price</a> via <a href="https://tcgcsv.com/" target="_blank" rel="noreferrer">TCGCSV</a></p>
      <p>This product uses TCGplayer data but is not endorsed or certified by TCGplayer.</p>
      <p>Card art © Riot Games. See <a href="https://playriftbound.com/en-us/card-gallery/" target="_blank" rel="noreferrer">Riot’s gallery</a> and <a href="https://openrift.app/" target="_blank" rel="noreferrer">OpenRift</a>. A binder label fills in when an image is unavailable.</p>
      <p>Printed numbers and market listings identify each version. Some promo cards share a number. See <a href="https://openrift.app/promos/EN" target="_blank" rel="noreferrer">OpenRift’s promo index</a>. Reflections and foil textures are simulated.</p>
    </details>
    <details id="artDetails"><summary>Card images on this computer</summary>
      <div id="artStatus"><p>Checking saved images…</p></div>
      <p>Everyone on this binder shares the same images. A reference image shows another print of the card.</p>
    </details>
    ${onHost?'<a class="backup" href="backup-all.json" download="binder-all.json">Back up all sets</a>':''}
  </div>`
}

async function showArtStatus(panel) {
  clearTimeout(panel.artTimer)
  if (!panel.open || !sheet.open || !panel.isConnected || panel.dataset.checking) return
  panel.dataset.checking='1'
  const status=panel.querySelector('#artStatus')
  try {
    const response=await callAPI('art')
    if (!response.ok) throw new Error()
    const {galleryReady,galleryCount,mode,errors,saved,local,storageIssue}=await response.json()
    const warming=!storageIssue && (mode==='auto' || mode==='gallery') && galleryReady<galleryCount
    const auto=mode==='gallery'?'This computer saves pictures from Riot’s gallery only.':
      mode==='visible'?'This computer saves pictures as you browse.':
      mode==='off'?'Image downloads are off. Saved pictures still work.':
      'This computer saves the gallery automatically. Extra prints load as you view them.'
    status.innerHTML=`<p><b>${(saved+local).toLocaleString()} pictures saved across all sets</b></p>
      ${warming?`<p>Saving gallery images · ${galleryReady} of ${galleryCount}</p>
      <progress aria-label="Gallery images saved" value="${galleryReady}" max="${galleryCount}"></progress>`:''}
      <p>${storageIssue?'Saving pictures is paused. Check the host’s free space and art-cache folder, then restart the binder.':auto}</p>
      ${errors?'<p>Some images could not load. We’ll try again while the binder is open.</p>':''}`
    if (warming || errors && !storageIssue) panel.artTimer=setTimeout(()=>showArtStatus(panel),3000)
  } catch {
    status.textContent='Reconnect to the binder to check saved pictures.'
  } finally {delete panel.dataset.checking}
}

function listSheet(body) {
  dialog.mode='have'
  body.innerHTML=`<div id="listSetup">
    <div class="segment" role="group" aria-label="Numbers in this list">
      <button type="button" data-list="have">Cards I have</button>
      <button type="button" data-list="missing">Cards I need</button>
    </div>
    <label for="startingNumbers" id="listQuestion"></label>
    <p id="listHelp"></p>
    <textarea id="startingNumbers" rows="3" maxlength="5000" autocomplete="off" spellcheck="false" aria-describedby="listHelp listPreview"></textarea>
    <div id="listPreview" role="status" aria-live="polite"></div>
    <p class="fine" id="listNote">Everyone will see this list. Once you start, you can change cards one at a time.</p>
    <button type="button" class="primary" id="saveList" disabled>Save list</button>
    <button type="button" id="cancelList">Cancel</button>
  </div>`
  for (const button of body.querySelectorAll('[data-list]')) {
    button.onclick=()=>{dialog.mode=button.dataset.list;updateListPreview()}
  }
  $('startingNumbers').oninput=updateListPreview
  $('saveList').onclick=saveList
  $('cancelList').onclick=closeSheet
  updateListPreview()
}

function updateListPreview() {
  const field=$('startingNumbers')
  const save=$('saveList')
  const out=$('listPreview')
  const missing=dialog.mode==='missing'
  const blocked=!!dialog.saving || !!state.revision
  for (const button of sheet.querySelectorAll('[data-list]')) {
    button.setAttribute('aria-pressed',String(dialog.mode===button.dataset.list))
    button.disabled=blocked
  }
  field.readOnly=blocked
  const promos=catalog.kind==='promos'
  field.placeholder=promos?catalog.cards.slice(0,2).map(c=>c.code).join(', '):missing?'8, 12–14, 16':'1–7, 12, 19'
  $('listQuestion').textContent=missing?'Which '+(promos?'prints':'base cards')+' are missing?':'Which cards do you have?'
  $('listHelp').textContent=promos?'Use each full code, separated by commas.'+(missing?' We’ll add all other promos.':''):
    missing?'Use numbers 1 to '+catalog.baseSize+'. We’ll add the other base cards and leave all extras out.':
    'Separate numbers with commas, spaces or new lines. Ranges and special prints work too.'
  const result=startingList(catalog.cards,{text:field.value,mode:dialog.mode})
  save.disabled=blocked || !online || !!result.error
  save.textContent=dialog.saving?'Saving…':'Save list'
  out.classList.toggle('invalid',!!state.revision || (!!field.value.trim() && !!result.error))
  field.setAttribute('aria-invalid',String(!!field.value.trim() && !!result.error))
  if (state.revision) {
    out.textContent='Someone started this binder. Your list was not saved. Copy the numbers before closing if you need them.'
    $('listNote').hidden=true
    $('cancelList').textContent='Close'
  } else if (result.error) {
    out.textContent=field.value.trim()?result.error:'Check how many cards you’ll add here before you save.'
  } else {
    const n=result.cards.length
    save.textContent=dialog.saving?'Saving…':`Add ${n} ${n===1?'card':'cards'} to binder`
    const ids=result.cards.slice(0,6).map(c=>'#'+starName(c.code)).join(', ')
    const counts=`${result.base} of ${catalog.baseSize} ${promos?'prints':'base cards'}`+(n>result.base?` · ${n-result.base} extra`+(n-result.base===1?'':'s'):'')
    out.innerHTML=`<strong>${counts}</strong><span>${ids}${n>6?' …':''}</span>`
  }
}

let savingList=false
async function saveList() {
  if (dialog.saving || state.revision || !online) return
  const current=dialog
  const text=$('startingNumbers').value
  current.operation=editTag()
  savingList=true
  current.saving=true
  updateListPreview()
  try {
    const res=await callAPI('start-list',{method:'PUT',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({mode:current.mode,text,operation:current.operation})})
    const data=await res.json()
    receive(data,!!data.started)
    if (!res.ok && res.status!==409) notify(data.error || 'Check your list and try again.')
  } catch {
    if (state.revision) return
    syncStatus(false)
    notify('Checking whether your list was saved…')
    void reconnect()
  } finally {
    savingList=false
    if (current===dialog) {
      current.saving=false
      updateListPreview()
    }
  }
}

function secureSetup() {
  if (!secureLink) return '<p>Phone tilt needs a secure Wi-Fi link. You can always drag a card to tilt it.</p>'
  if (location.protocol==='https:') return '<p>Tap Phone tilt on a card and allow motion access. The readings stay on this device.</p>'
  return `<p>You can drag any card without setup. Phone sensors need a secure link and permission. Motion stays on your device.</p>
    <p>For sensor control, transfer <b>Radiance.cer</b> from the computer running this binder. Only trust the file from your own computer.</p>
    ${onHost?'<p><a href="Radiance.cer" download>Save the phone certificate</a></p>':''}
    <p>Install it on your phone only if you’re comfortable adding a trusted certificate. On iPhone, install the profile, then enable it in Settings → General → About → Certificate Trust Settings. On Android, look for “Install a certificate” in Settings and choose CA certificate.</p>
    <details id="certDetails"><summary>Check the certificate</summary><p>Compare this SHA-256 fingerprint with the one on your computer before trusting the file.</p><code>${esc(fingerprint)}</code></details>
    <p>After setup, use the <a href="${esc(secureLink)}">secure binder</a>. Open a card and tap Phone tilt. If the browser shows a certificate warning, keep using the normal link and drag instead.</p>
    ${onHost?'<img src="motion.gif" alt="Secure link for phones after certificate setup" width="260" height="260">':''}`
}
function shareSheet() {
  if (serverMode==='preview') {
    return '<p class="explain"><strong>This preview stays on this computer.</strong></p><p class="explain">Your preview cards disappear when you stop the server. Run <b>npm start</b> to keep a binder and share it on Wi-Fi.</p>'
  }
  if (!wifi) {
    const steps = serverMode==='container' ? 'Start Docker with the Wi-Fi settings in the self-hosting guide.' :
      serverMode==='local' ? 'Stop the local server. Run npm start while connected to your home Wi-Fi.' :
      'Connect to your home Wi-Fi and restart the binder. If you have several networks, set BINDER_ADDRESS in the self-hosting guide.'
    return `<p class="explain"><strong>Only this computer can connect.</strong></p><p class="explain">${steps}</p>`
  }
  return `<div class="sharing">
    <img src="phone.gif" alt="QR code to open this binder" width="310" height="310">
    <h3>Scan with the phone camera</h3>
    <p>Join the same home Wi-Fi. Keep the computer awake so everyone sees each new card.</p>
    <p class="fine">Anyone on this network with the link can edit your binder. Share it only with people you trust.</p>
    <input id="linkText" aria-label="Shared binder link" readonly value="${esc(shareLink)}">
    <button type="button" data-copy class="primary">${icon('copy')} Copy link</button>
    <details id="motionSetup"><summary>Optional phone tilt setup</summary>${secureSetup()}</details>
  </div>`
}
function refreshDialog() {
  if (!dialog) return
  const { kind, code } = dialog
  const body = $('sheetBody')
  const previousScroll = body.scrollTop
  const opened = [...body.querySelectorAll('details[open]')].map(n=>n.id)
  const focus = document.activeElement
  const findFocus = focus && body.contains(focus) ? ['step','pair','finish','zoom','add','remove','sample','sweep'].find(key=>Object.hasOwn(focus.dataset,key)) : null
  const full=kind==='preview' && dialog.full
  $('fullView').hidden=kind!=='preview'
  $('fullView').innerHTML=full?icon('left')+'Back':icon('enlarge')+'<span>Full view</span>'
  $('fullView').setAttribute('aria-label',dialog.practice?'Back to pack':full?'Back to card details':'Full view')
  sheet.className = kind + 'Sheet' + (dialog.zoom?' zoomed':'') + (full?' fullCard':'')
  clearInspection?.()
  clearInspection=null
  const titles={sets:'Choose a set',share:'Share on Wi-Fi',odds:'Next pack odds',setup:'Start with a list',value:catalog.name+' value'}
  $('sheetTitle').textContent = kind==='preview' ? (dialog.practice?'Practice #':'Card #')+printed(cardMap.get(code)) : titles[kind]
  if (kind==='preview') {
    const c=cardMap.get(code)
    dialog.revision=state.versions[code]
    dialog.pricedAt=market.asOf
    const finish=dialog.practice?.finish || (full && dialog.sample) || dialog.finish || priceOf(c).finish
    body.innerHTML=full?inspectionSheet(c,finish):cardSheet(c)
    clearInspection=inspect(body.querySelector('.bigCard'),c,finish)
  } else if (kind==='sets') {
    body.innerHTML=setMenu()
    updateSetRows()
  } else if (kind==='setup') listSheet(body)
  else body.innerHTML=kind==='share'?shareSheet():kind==='odds'?oddsSheet(code):valueSheet()
  $('artDetails')?.addEventListener('toggle',event=>showArtStatus(event.currentTarget))
  for (const key of opened) if ($(key)) $(key).open=true
  body.scrollTop = previousScroll
  if (findFocus) body.querySelector(`[data-${findFocus}="${focus.dataset[findFocus]}"]`)?.focus({preventScroll:true})
  $('sheetAlert').hidden = online
  $('sheetAlert').textContent = online?'':'Reconnect to Wi-Fi to save changes.'
}
function toggleFullView() {
  if (dialog?.kind!=='preview') return
  if (dialog.practice) return closeSheet()
  const body=$('sheetBody')
  if (!dialog.full) dialog.previousTop=body.scrollTop
  dialog.full=!dialog.full
  dialog.sample=null
  dialog.zoom=false
  refreshDialog()
  body.scrollTop=dialog.full?0:dialog.previousTop
  if (dialog.full && !motion.enabled && !reduced()) currentTilt.sweep()
}
function stepCard(delta) {
  if (dialog?.kind !== 'preview') return
  const position = dialog.sequence.indexOf(dialog.code)
  const next = dialog.sequence[position+delta]
  if (!next) return
  dialog.code = next
  dialog.finish = null
  dialog.sample = null
  dialog.zoom = false
  refreshDialog()
  $('sheetBody').scrollTop = 0
}
function closeSheet() {
  if (!sheet.open) return
  clearInspection?.()
  clearInspection=null
  dialog=null
  document.body.classList.toggle('hasSheet',$('simulator').open)
  sheet.close()
  mountFeedback()
}

const toast=$('toast')
// A modal makes the rest of the page inert. Keep feedback in the active layer,
// outside the sheet's scrolling content, so a remote pull never closes a preview.
function mountFeedback() {
  const layer=sheet.open ? sheet : $('simulator').open ? $('simulator') : document.body
  layer.append($('celebration'),toast,$('announcer'))
}
let toastTimeout, undoChange
function closeToast() {
  clearTimeout(toastTimeout)
  toast.hidden=true
  undoChange=null
}
function notify(message, change=null, card=null, price='') {
  clearTimeout(toastTimeout)
  undoChange=change
  toast.innerHTML=`${card?`<img src="${imageFile(card)}" alt="">`:''}<div><strong>${esc(message)}</strong>${price?`<span>${esc(price)}</span>`:''}</div>
    ${change?`<button data-undo type="button">${icon('undo')}Undo</button>`:''}
    <button type="button" data-hide aria-label="Dismiss message">${icon('close')}</button>`
  say(message+' '+price)
  toast.hidden=false
  toastTimeout=setTimeout(closeToast,change?7000:4400)
}

function showOtherSet({name,code,change,card,price,started}) {
  if (started) return notify(name+' · Starting list added')
  if (!card) return
  const title=name+' · #'+printed(card)+' '+card.name
  if (!change.value) {
    stopCelebration(card.code,code)
    notify('Removed · '+title,null,card)
  } else if (change.before) notify(title,null,card,change.value+' · '+price.text)
  else {
    const progress=sets.find(s=>s.code===code)
    const complete=card.base && progress.baseCount===progress.baseSize
    celebrate(card,price,complete,()=>notify('Just added · '+title,null,card,price.text+(card.pairs?' per pair':'')),
      {title:complete?name+' complete!':name})
  }
}

function showChange(change, local, undo=false) {
  const c = cardMap.get(change.code)
  if (!c) return
  const canUndo = local && !undo ? change : null
  const added = !change.before && change.value
  if (added) {
    const q = priceOf(c)
    const done = isBase(c) && stats.gaps.length===0 &&
      state.history.find(h=>isBase(cardMap.get(h.code)) && !h.before && h.value)?.revision===change.revision
    const worth = q.cents!=null ? '+'+q.text : c.pairs ? q.text+' per pair' : 'No price'
    const milestone=!undo && state.revision===change.revision && !done &&
      (stats.collected.length===1?'First card!' : isBase(c) &&
        ({[Math.ceil(stats.baseSize/4)]:'A quarter full!',[Math.ceil(stats.baseSize/2)]:'Halfway there!',
          [Math.ceil(stats.baseSize*.75)]:'Three quarters!', [stats.baseSize-10]:'10 left!',
          [stats.baseSize-5]:'5 left!', [stats.baseSize-1]:'One to go!'})[stats.baseCount])
    if (!document.hidden) celebrate(c,q,done,()=>{
      const valid=state.versions[c.code]===change.revision
      notify(`${undo?'Restored':local?'Added':'Just added'} #${starName(c.code)} · ${c.name}`, valid?canUndo:null, c, `${worth} · Set ${marketValue(stats)}`)
    },milestone?{title:milestone}:undefined)
  } else if (undo) {
    stopCelebration(c.code,catalog.code)
    notify('Undone · #'+starName(c.code),null,c,'Set value '+marketValue(stats))
  } else if (!change.value) {
    stopCelebration(c.code,catalog.code)
    notify('Removed #'+starName(c.code)+' · '+c.name,canUndo,c,'Set value '+marketValue(stats))
  } else {
    const message=c.name+' is now '+(change.value==='Normal'?'standard':'foil')+'.'
    if (local) say(message+' '+priceOf(c).text)
    else notify(message,null,c,priceOf(c).text+' · Set value '+marketValue(stats))
  }
}

function receive(data, live=false) {
  if (data.setCode && data.setCode!==catalog.code) return
  if (data.sets) {
    const before=sets
    sets=data.sets.map(s=>{
      const old=before.find(row=>row.code===s.code)
      return old && (old.revision>s.revision || old.revision===s.revision && old.asOf && (!s.asOf || Date.parse(old.asOf)>Date.parse(s.asOf))) ? old : s
    })
    if (dialog?.kind==='sets') updateSetRows()
    if ($('allValue')) {
      $('allValue').textContent=allValue()
      $('totalNote').hidden=!sets.some(s=>s.unpriced)
    }
  }
  if (data.other && live && !document.hidden) showOtherSet(data.other)
  const changed = data.state && data.state.revision > state.revision
  const repriced = data.market?.asOf && (!market.asOf || Date.parse(data.market.asOf) > Date.parse(market.asOf))
  if (!changed && !repriced) return
  // Server revisions order live events even when phones have different clocks
  // or a second response overtakes the first. Initial loads and wakes are silent.
  const changes = changed && live && !document.hidden ?
    data.state.history.filter(h=>h.revision>state.revision && data.state.versions[h.code]===h.revision).reverse() : []
  if (repriced) market=data.market
  if (changed) {
    state=data.state
    if (dialog?.kind==='setup') {
      if (data.started && dialog.operation && dialog.operation===data.operation) closeSheet()
      else updateListPreview()
    }
    for (const event of changes) {
      if (!event.before && event.value) leaveAfterTap(event.code)
      if (!event.value) {
        clearTimeout(leaving.get(event.code))
        leaving.delete(event.code)
      }
    }
    if (dialog?.kind==='preview' && (!changes.length || changes.some(h=>h.code===dialog.code))) dialog.finish=null
    if (undoChange && state.versions[undoChange.code]!==undoChange.revision) closeToast()
  }
  render()
  if (changed && data.started && live && !document.hidden) {
    const [first]=stats.collected
    const n=stats.collected.length
    if (first) celebrate(first,priceOf(first),stats.baseCount===stats.baseSize,()=>{
      notify('Your binder is ready!',null,first,`${n} ${n===1?'card':'cards'} · ${marketValue(stats)}`)
    },{title:stats.gaps.length?'Binder ready!':'Set complete!',value:`${n} ${n===1?'card':'cards'} · ${marketValue(stats)}`})
  }
  for (const event of changes) {
    const request=pending.get(event.code)
    const local=Boolean(request && event.operation===request.operation)
    if (request) request.observed=event
    if (local) {
      if (dialog?.kind==='preview' && dialog.code===event.code && (!event.value || !event.before)) closeSheet()
      if (request.removedPairs.length) event.removedPairs=request.removedPairs
    }
    showChange(event,local,local && request.undo)
  }
}

async function send(code,value,expected=state.versions[code]??0,undo=false) {
  if (!online) { notify('Reconnect to Wi-Fi before making changes.');return }
  if (pending.has(code)) return
  const c=cardMap.get(code)
  const removedPairs=!value && c?.pairs ? c.pairs.map(pairCode).filter(k=>state.owned[k]) : []
  const operation=editTag()
  const request={operation,undo,removedPairs}
  pending.set(code,request)
  if (c && slots.has(code)) updateSlot(slots.get(code),c)
  if (sheet.open) syncStatus(true)
  try {
    const res=await callAPI('card',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,value,expected,operation})})
    const data=await res.json()
    receive(data,true)
    if (request.observed) return data.change
    if (!res.ok) {
      notify(data.error || 'Could not save. Try again.')
      return
    }
    const change = data.change
    if (!change) {
      if (c) notify(`#${starName(code)} is already ${value?'in your binder':'removed'}.`)
      return
    }
    if (state.versions[code]!==change.revision) return
    return change
  } catch {
    if (request.observed) return request.observed
    syncStatus(false)
    notify('Checking whether your change was saved…')
    void reconnect()
  } finally {
    pending.delete(code)
    if (c && slots.has(code)) updateSlot(slots.get(code),c)
    if (sheet.open && !['share','setup','sets'].includes(dialog.kind) && !dialog.full && (dialog.kind!=='preview' || dialog.code===code || cardMap.get(dialog.code).pairs)) refreshDialog()
  }
}

const apiURL=(name,code)=>'api/'+name+'?set='+encodeURIComponent(code)
async function callAPI(name,init={},code=catalog.code) {
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),5500)
  try { return await fetch(apiURL(name,code),{...init,cache:'no-store',signal:controller.signal}) }
  finally { clearTimeout(timer) }
}
function disconnect() {
  // Some phones keep an old SSE socket alive after the offline event.
  // Ignore anything it has already queued, including stale error callbacks.
  connection?.close()
  connection=null
}
function updatePictures(routes) {
  if (!routes.size) return
  // A filter can detach a slot while its picture is downloading.
  const images=new Set(document.images)
  for (const node of slots.values()) if (!node.isConnected) images.add(node.querySelector('img'))
  for (const image of images) {
    const path=image.getAttribute('src')?.split('?')[0]
    if (routes.has(path)) image.src=path+'?ready'
  }
}
function listen() {
  disconnect()
  const stream=new EventSource(apiURL('live',catalog.code))
  connection=stream
  stream.addEventListener('art',event=>{
    if (connection!==stream) return
    availableArt.add(event.data)
    updatePictures(new Set([event.data]))
  })
  stream.onmessage = e=>{
    if (connection!==stream || document.hidden) return
    const data=JSON.parse(e.data)
    if (data.available) {
      // A sleeping phone may have missed the one-time notification.
      const ready=new Set(data.available.map(code=>imageFile(cardMap.get(code))))
      updatePictures(new Set([...ready].filter(route=>!availableArt.has(route))))
      availableArt=ready
    }
    if (!online) syncStatus(true)
    receive(data,Boolean(data.change || data.started || data.other))
  }
  stream.onerror=()=>{if (connection===stream) syncStatus(false)}
}

function allValue() {
  const sum=key=>sets.reduce((n,s)=>n+s[key],0)
  return marketValue({total:sum('total'),priced:sum('priced'),unpriced:sum('unpriced')})
}

function setMenu() {
  return `<div class="setList">
    ${sets.map(s=>`<button type="button" class="setRow" data-pick="${s.code}" aria-current="${s.code===catalog.code}">
      <span class="setEmblem">${setArt(s.code,'badge')}</span>
      <span class="setProgress">
        <span class="setLine"><strong>${esc(s.name)}</strong><span class="setFraction"></span></span>
        <span class="setTrack"><span></span></span>
        <span class="setLine setSmall"><span>${s.releasedAt?dateLabel(s.releasedAt+'T12:00:00'):'Special collections'}</span><span class="setPct"></span></span>
      </span>
      <span class="currentMark">${icon(s.code===catalog.code?'check':'right')}</span>
    </button>`).join('')}
  </div>
  <p class="setHelp">Changing sets only changes your screen. Everyone shares the same collection.</p>`
}
function updateSetRows() {
  for (const s of sets) {
    const row=$('sheetBody').querySelector('[data-pick="'+s.code+'"]')
    if (!row) continue
    const progress=s.baseCount*100/s.baseSize
    const pct=s.baseCount===s.baseSize?100:Math.min(99,Math.round(progress))
    row.querySelector('.setTrack span').style.width=progress+'%'
    row.querySelector('.setFraction').textContent=s.baseCount+' / '+s.baseSize
    row.querySelector('.setPct').textContent=pct+'%'
    row.setAttribute('aria-label',s.name+', '+s.baseCount+' of '+s.baseSize+(s.kind==='promos'?' prints':' base cards')+', '+pct+'%')
  }
}

function selectSet(data) {
  disconnect()
  cancelLeaves()
  stopCelebration()
  closeToast()
  closeSheet()
  previews?.disconnect()
  slots.clear()
  scrolls.clear()
  gallery.replaceChildren()
  mapObserver?.disconnect()
  $('mapGrid').replaceChildren()
  delete $('mapGrid').dataset.collapsed
  active='all'
  gapScope='base'
  search.value=previousQuery=''
  searchOrigin=0
  sets=data.sets
  catalog=data.catalog
  paintSet(catalog)
  document.documentElement.classList.toggle('withBanner',!!data.art?.banner)
  $('brandArt').src=data.art?.logo?'riftbound.webp':'icon.svg'
  $('brandArt').alt=data.art?.logo?'Riftbound':''
  $('quickSet').querySelector('span').textContent=catalog.code
  $('quickSet').setAttribute('aria-label',catalog.name+'. Change set')
  $('pickSet').disabled=false
  $('pickSet').setAttribute('aria-label',catalog.name+'. Change set')
  $('setName').textContent=catalog.name
  $('baseLabel').textContent='/ '+catalog.baseSize
  const scope=catalog.kind==='promos'?'prints':'base set'
  document.querySelector('.baseTitle').textContent=scope
  $('meter').setAttribute('aria-valuemax',catalog.baseSize)
  $('meter').setAttribute('aria-label',catalog.name+' '+scope+' collected')
  odds=packModel(catalog)
  $('tryPack').hidden=$('packOdds').hidden=!odds.available
  cardMap=new Map(catalog.cards.map(c=>[c.code,c]))
  availableArt=new Set((data.art?.available||[]).map(code=>imageFile(cardMap.get(code))))
  state=data.state
  market=data.market
  shareLink=data.link
  wifi=data.wifi
  secureLink=data.secureLink
  fingerprint=data.fingerprint
  onHost=data.local
  serverMode=data.mode
  marketUpdates=data.updates
  $('loading').hidden=true
  configureFilters()
  syncStatus(true)
  render()
  listen()
  store('set',catalog.code)
  // The URL is tab-specific. Only a fresh visit without a set uses this device’s last choice.
  history.replaceState(null,'','?set='+catalog.code)
  window.scrollTo(0,0)
}

let starting=false
async function start(requested) {
  if (starting) return
  const picker=dialog?.kind==='sets'?dialog:null
  if (picker && requested===catalog.code) return closeSheet()
  if (pending.size || savingList) return notify('Finishing your last save. Please try again in a moment.')
  starting=true
  if (picker) sheet.setAttribute('aria-busy','true')
  try {
    let code=requested || new URLSearchParams(location.search).get('set') || stored('set') || 'RAD'
    let res=await callAPI('start',{},code)
    if (!picker && res.status===400 && code!=='RAD') {
      code='RAD'
      res=await callAPI('start',{},code)
    }
    if (!res.ok) throw new Error('Set unavailable')
    const data=await res.json()
    if (picker && dialog!==picker) return
    if (data.catalog.code!==code) throw new Error('Unexpected set')
    selectSet(data)
    if (picker) {
      $('pickSet').focus({preventScroll:true})
      say(catalog.name+'. '+stats.baseCount+' of '+stats.baseSize+' collected.')
      if (!reduced()) {
        document.querySelector('.stage').animate([{opacity:.35},{opacity:1}],{duration:420,easing:'ease-out'})
        gallery.animate([{opacity:.4,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:250,easing:'ease-out'})
      }
    }
  } catch (error) {
    if (picker) {
      if (dialog===picker) notify('Could not open this set. Check Wi-Fi and try again.')
    } else {
      syncStatus(false)
      $('loading').textContent='We’ll retry in a moment.'
    }
  } finally {
    starting=false
    sheet.removeAttribute('aria-busy')
  }
}
let refreshing=false
async function reconnect() {
  if (!state) return start()
  if (refreshing) return
  refreshing=true
  const previous=connection
  const wasLive=online && previous?.readyState===EventSource.OPEN
  try {
    const res=await callAPI('state')
    if (!res.ok) throw new Error()
    const data=await res.json()
    if (previous!==connection || document.hidden) return
    if (!online || connection?.readyState!==EventSource.OPEN) listen()
    syncStatus(true)
    receive(data,wasLive && previous===connection)
    lastPoll=Date.now()
  } catch { if (previous===connection) syncStatus(false) }
  finally { refreshing=false }
}

function resetOnFocus() {
  if (!document.hidden && state) {
    listen()
    void reconnect()
  }
}
document.addEventListener('visibilitychange',()=>{
  if (document.hidden) { stopCelebration(); closeToast(); disconnect() }
  else resetOnFocus()
})
addEventListener('online',resetOnFocus)
addEventListener('offline',()=>{disconnect();syncStatus(false)})
addEventListener('pageshow',e=>{ if (e.persisted) resetOnFocus() })
addEventListener('pagehide',disconnect)
setInterval(()=>{
  // Also reconcile after an asleep phone resumes with an apparently open but silent socket.
  if (!document.hidden && (!online || Date.now()-lastPoll>14000)) void reconnect()
},4000)
$('retry').onclick = reconnect
$('size').onclick=()=>{large=!large;setLayout(layout);say(large?'Larger text and cards':'Standard text and cards')}
$('gridView').onclick=()=>setLayout('grid')
$('listView').onclick=()=>setLayout('list')
$('pickSet').onclick=$('quickSet').onclick=()=>openDialog('sets')
$('gapOptions').onclick=e=>{
  const scope=e.target.closest('button')?.dataset.gaps
  if (!scope || scope===gapScope) return
  cancelLeaves()
  gapScope=scope
  render()
}
$('share').onclick=()=>openDialog('share')
$('setupTrigger').onclick=()=>openDialog('setup')
$('otherPrints').onclick=()=>{
  search.value=shown[0].name
  runSearch()
}
$('value').onclick=()=>openDialog('value')
$('tryPack').onclick=()=>{if (state) simulator.open()}
$('specialGroup').onchange=()=>{render();window.scrollTo(0,pageTop())}
$('packOdds').onclick=()=>openDialog('odds')
$('mapToggle').onclick=()=>changeMap($('mapGrid').hidden?'full':'hidden')
$('mapScope').onclick=event=>{
  const next=event.target.closest('button')?.dataset.scope
  if (!next || next===mapScope) return
  mapScope=next
  store('mapScope',next)
  drawMap()
}
$('mapMore').onclick=()=>changeMap($('mapGrid').dataset.collapsed==='true'?'full':'compact')
matchMedia('(min-width:980px)').addEventListener('change',()=>{if (catalog) drawMap()})
$('details').onclick=()=>{openDialog('value'); if ($('sources')) { $('sources').open=true;$('sources').scrollIntoView() }}
$('clear').onclick=clearSearch
$('empty').onclick=e=>{ if (e.target.closest('#emptyAction')) search.value ? clearSearch() : setFilter(active==='missing'?'binder':'all') }
for (const button of tabs) button.onclick = () => setFilter(button.dataset.filter)
search.addEventListener('input',runSearch)
search.addEventListener('keydown',e=>{ if (e.key==='Enter') search.blur() })
sheet.addEventListener('cancel',e=>{
  e.preventDefault()
  if ($('celebration').dataset.code) $('celebration').click()
  else if (dialog?.full) toggleFullView()
  else closeSheet()
})
$('fullView').onclick=toggleFullView
sheet.querySelector('.dismiss').onclick=closeSheet
sheet.addEventListener('click',e=>{
  if (e.target!==sheet) return
  const r=sheet.getBoundingClientRect()
  if (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) closeSheet()
})
document.addEventListener('keydown',e=>{
  if (!sheet.open && !$('simulator').open) {
    if (e.key==='Escape') {
      if (!toast.hidden || $('celebration').dataset.code) {closeToast();stopCelebration();e.preventDefault()}
      else if (search.value) {clearSearch();e.preventDefault()}
    }
    if ((e.key==='/' && e.target!==search && !e.metaKey && !e.ctrlKey) ||
        ((e.metaKey || e.ctrlKey) && e.key.toLowerCase()==='k')) {
      e.preventDefault()
      search.focus()
      search.select()
    }
  }
  if (dialog?.kind!=='preview') return
  if (e.key==='ArrowRight') stepCard(1)
  if (e.key==='ArrowLeft') stepCard(-1)
})

document.addEventListener('click',async e=>{
  const button=e.target.closest('button')
  if (!button || button.disabled || !state) return
  const a=button.dataset
  if (a.pick) return start(a.pick)
  if (button.id==='useMotion') {
    if (!motion.available && !window.isSecureContext) {
      $('motionInstructions').hidden=!$('motionInstructions').hidden
      if (!$('motionInstructions').hidden) $('motionInstructions').scrollIntoView({block:'nearest'})
    } else await motion.toggle()
  } else if ('sweep' in a && dialog?.full) {
    if (dialog.zoom) sheet.querySelector('[data-zoom]').click()
    currentTilt?.sweep()
  } else if ('otherFace' in a && dialog?.practice?.back) {
    const {card,back}=dialog.practice
    dialog.code=dialog.code===card.code?back.code:card.code
    dialog.zoom=false
    refreshDialog()
    sheet.querySelector('[data-other-face]').focus({preventScroll:true})
  } else if ('sample' in a && dialog?.full) {
    const c=cardMap.get(dialog.code)
    const current=dialog.sample || dialog.finish || priceOf(c).finish
    dialog.sample=current==='Foil'?'Normal':'Foil'
    dialog.zoom=false
    refreshDialog()
    if (!motion.enabled && !reduced()) currentTilt.sweep()
    say((dialog.sample==='Foil'?'Foil':'Standard')+' preview. Your binder has not changed.')
  } else if ('showPull' in a && dialog?.full) {
    const c=cardMap.get(dialog.code)
    previewCelebration(c,priceOf(c))
    say('Celebration preview for '+c.name+'. Your binder has not changed.')
  } else if (a.preview) {
    const previous=dialog?.kind
    openDialog('preview',a.preview,a.mapCard?mappedCards().map(c=>c.code):previous==='value'?[a.preview]:undefined)
  } else if (Object.hasOwn(a,'showOdds') || Object.hasOwn(a,'backCard')) {
    const goingBack=dialog.kind==='odds'
    if (!goingBack) dialog.previewPosition=$('sheetBody').scrollTop
    dialog.kind=goingBack?'preview':'odds'
    dialog.zoom=false
    refreshDialog()
    $('sheetBody').scrollTop=goingBack?dialog.previewPosition:0
    sheet.querySelector('.dismiss').focus({preventScroll:true})
  } else if (a.add) {
    const c=cardMap.get(a.add)
    if (state.owned[a.add]) return
    await send(c.code,dialog?.finish||c.finishes[0])
  } else if (a.remove) await send(a.remove,null)
  else if (a.pair) await send(a.pair,state.owned[a.pair]?null:'Normal')
  else if (a.finish && dialog) {
    if (state.owned[dialog.code]) {
      if (state.owned[dialog.code]!==a.finish) await send(dialog.code,a.finish)
    } else {
      dialog.finish=a.finish
      refreshDialog()
    }
  } else if (a.step) stepCard(Number(a.step))
  else if (Object.hasOwn(a,'zoom')) {
    dialog.zoom=!dialog.zoom
    sheet.classList.toggle('zoomed',dialog.zoom)
    $('tiltHelp').textContent=dialog.zoom?'Drag to pan. Tap to fit.':motion.enabled?'Tilt your phone or drag the card.':'Drag to tilt. Tap to zoom.'
    button.setAttribute('aria-pressed',String(dialog.zoom))
    button.setAttribute('aria-label',dialog.zoom?'Fit card':'Zoom in on card')
    const area=button.closest('.previewArea')
    area.scrollLeft=dialog.zoom?(area.scrollWidth-area.clientWidth)/2:0
  } else if (Object.hasOwn(a,'undo') && undoChange) {
    const h=undoChange
    stopCelebration(h.code,catalog.code)
    closeToast()
    const restored=await send(h.code,h.before,h.revision,true)
    if (restored && h.removedPairs) {
      for (const code of h.removedPairs) {
        if (state.versions[code]===h.revision) await send(code,'Normal',h.revision,true)
      }
    }
  } else if (Object.hasOwn(a,'hide')) {closeToast(); stopCelebration()}
  else if (Object.hasOwn(a,'copy')) {
    const input=$('linkText')
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(shareLink)
      else {
        input.select();input.setSelectionRange(0,input.value.length)
        if (!document.execCommand('copy')) throw new Error()
      }
      button.textContent='Copied!'
    } catch { input.focus();input.select();button.textContent='Select the link and copy it' }
  }
})
new ResizeObserver(()=>{
  document.documentElement.style.setProperty('--bar',controls.offsetHeight+'px')
}).observe(controls)
new ResizeObserver(()=>{
  const room=search.clientWidth/parseFloat(getComputedStyle(search).fontSize)
  search.placeholder = room < 8.3 ? 'Name or #' : room < 13.5 ? 'Name or number' : 'Search by name or number'
}).observe(search)
new IntersectionObserver(([entry])=>controls.classList.toggle('pinned',!entry.isIntersecting && entry.boundingClientRect.top<0)).observe($('mapSection'))
setLayout(layout,true)
void start()

// Keep cells in the same order as All Cards. Filtering the gallery never filters the map.
function renderMap(mount,cards,owned,collapsed=false) {
  let grid=mount.querySelector('.mapCells')
  if (!grid) {
    mount.classList.add('mapContents')
    const legend=document.createElement('div')
    legend.className='mapLegend'
    legend.innerHTML='<div class="mapStates"><span class="ownedKey">In binder <b></b></span><span class="missingKey">Missing <b></b></span></div><div class="mapRarities"></div>'
    for (const rarity of ['Common','Uncommon','Rare','Epic','Showcase','Signature','Ultimate','Token']) {
      if (!cards.some(card=>card.rarity===rarity)) continue
      const key=document.createElement('span')
      key.dataset.gem=rarity
      key.textContent=rarity
      legend.lastElementChild.append(key)
    }
    grid=document.createElement('div')
    grid.className='mapCells'
    grid.setAttribute('role','group')
    grid.setAttribute('aria-label','Card numbers in binder order. Use the arrow keys to move between cards.')
    for (const c of cards) {
      const cell=document.createElement('button')
      cell.type='button'
      cell.className='mapCell'
      cell.dataset.mapCard=cell.dataset.preview=c.code
      cell.dataset.gem=c.rarity
      if (printCode(c).length>5) cell.classList.add('longPromo')
      cell.setAttribute('aria-haspopup','dialog')
      cell.tabIndex=grid.childElementCount ? -1 : 0
      const number=document.createElement('span')
      number.textContent=printed(c)
      if (printCode(c).length>3) number.className='longCode'
      cell.append(number)
      grid.append(cell)
    }
    mount.append(grid,legend)
    // One tab stop for the whole map. Touch, keyboard and remote updates preserve focus.
    grid.addEventListener('focusin',event=>{
      grid.querySelector('[tabindex="0"]').tabIndex=-1
      event.target.tabIndex=0
    })
    grid.addEventListener('keydown',event=>{
      const columns=mapColumns(grid)
      const jumps={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}
      if (!Object.hasOwn(jumps,event.key)) return
      event.preventDefault()
      const index=Array.prototype.indexOf.call(grid.children,event.target)
      grid.children[index+jumps[event.key]]?.focus()
    })
    mapObserver=new ResizeObserver(()=>requestAnimationFrame(()=>{ if (grid.isConnected) fitMap(grid) }))
    mapObserver.observe(grid)
  }
  const ownedCount=cards.reduce((count,c)=>count+(owned[c.code]?1:0),0)
  mount.querySelector('.ownedKey b').textContent=ownedCount
  const bonus=cards.length-catalog.baseSize
  const extraGaps=cards.length-ownedCount-stats.gaps.length
  mount.querySelector('.missingKey b').textContent=bonus?stats.gaps.length+' base + '+extraGaps+' extras':cards.length-ownedCount
  cards.forEach((c,index)=>{
    const cell=grid.children[index]
    const found=!!owned[c.code]
    const before=cell.dataset.collected
    if (before===String(found)) return
    cell.dataset.collected=String(found)
    const label='#'+printCode(c).replace('*',' signed')+' · '+c.name+' · '+c.rarity+(c.series?' · '+c.series:'')+' · '+(found?'In binder':'Not in binder')
    cell.title=label
    cell.setAttribute('aria-label',label)
    if (found && before==='false' && !cell.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cell.animate([{transform:'scale(1)'},{transform:'scale(1.16)',filter:'brightness(1.4)',offset:.4},
        {transform:'scale(1)'}],{duration:540,easing:'ease-in-out'})
    }
  })
  if (mount.dataset.collapsed!==String(collapsed) || !grid.dataset.ready) {
    grid.dataset.ready='1'
    mount.dataset.collapsed=String(collapsed)
    fitMap(grid)
  }
}

function mapColumns(grid) {
  return getComputedStyle(grid).gridTemplateColumns.split(' ').length
}
function fitMap(grid) {
  const limit=grid.parentElement.dataset.collapsed==='true' ? 3*mapColumns(grid) : grid.childElementCount
  for (const [index,cell] of Array.from(grid.children).entries()) {
    if (cell.hidden===(index>=limit)) continue
    cell.hidden=index>=limit
    if (cell.hidden && cell.tabIndex===0) {
      cell.tabIndex=-1
      grid.firstElementChild.tabIndex=0
    }
  }
}

function roundedPercent(chance) {
  if (!chance) return '0%'
  if (chance===1) return '100%'
  if (chance>.995) return '>99%'
  return '≈' + Number((chance*100).toPrecision(2))+'%'
}
function frequency(chance) {
  const n=1/chance
  return (n<10 ? Number(n.toFixed(1)) : Math.round(n)).toLocaleString('en-US')
}
function printSource(c) {
  if (catalog.kind==='starter' && c.base) return 'This card comes in the '+esc(catalog.name)+' box.'
  if (catalog.kind==='promos') return 'This print comes from a promotion or special collection.'
  return 'This print is not in English boosters.'
}
function pullRate(card) {
  const limit=odds.limit?.(card)
  if (limit) return 'Rarer than 1 in '+frequency(limit)+' packs'
  const chance=odds.chance(card)
  return chance>0?'About 1 in '+frequency(chance)+' packs':'Odds unknown'
}
function packPercent(c) {
  const limit=odds.limit?.(c)
  return limit ? '<'+Number((limit*100).toPrecision(2))+'%' : roundedPercent(odds.chance(c))
}
function oddsTag(c) {
  if (!c.booster) {
    const label=catalog.kind==='starter' && c.base?'Box set':catalog.kind==='promos'?'Promo':'No booster'
    return `<span class="oddsTag" title="${printSource(c)}">${label}</span>`
  }
  const label=pullRate(c)
  return `<span class="oddsTag" title="${label}"><span aria-hidden="true">${esc(packPercent(c))}<span class="perPack"> per pack</span></span><span class="sr">${label}</span></span>`
}
function oddsSheet(code) {
  const gaps=stats.gaps
  const card=code && cardMap.get(code)
  const p=odds.any(gaps)
  const groups=['Common','Uncommon','Rare','Epic','Token'].map(rarity=>{
    const group=gaps.filter(c=>c.rarity===rarity)
    if (!group.length) return ''
    return `<div class="dataRow"><span>${rarity} · ${group.length} missing</span><strong>${roundedPercent(odds.any(group))}</strong></div>`
  }).join('')
  const highlight=card?`<button class="backCard" type="button" data-back-card>${icon('left')} Back to #${starName(code)}</button>
    <div class="worth">#${starName(code)} · ${esc(card.name)}
      <strong>${esc(packPercent(card))}</strong>${pullRate(card)}
    </div>
    <p>${odds.limit?.(card)?'Riot only gives an upper limit for this print.':card.rarity==='Ultimate'?'Riot estimates that about 1 in 4,000 packs contains this Ultimate.':
        card.pairs?'This estimate includes every two-sided token in the binder with this face.':
        'This estimate is for this card number and art. Standard and foil both count. Other prints have their own odds.'}</p>`:''
  return `<div class="portfolio">${highlight}
    ${card?'<h3>What about any missing card?</h3>':''}
    ${gaps.length?`<div class="${card?'dataRow':'worth'}"><span>At least one missing base card</span><strong>${roundedPercent(p)}</strong>${card?'':`${gaps.length} left in the base set`}</div>
      <p>These are estimates for one fresh ${esc(catalog.name)} booster. They update when either of you adds a base card.</p>
      <h3>Chance by rarity</h3>${groups}
      <p class="fine">A pack can fill several gaps, so the chances above can overlap. Only the ${catalog.baseSize} base cards count toward this set’s progress.</p>`:
        '<p>You have all the base cards! You can still check each extra print’s odds.</p>'}
    <details id="packSources"><summary>How we estimate the odds</summary>
      <p>The ≈ sign means “about.” These estimates are averages across packs. Past pulls don’t make the next pack a sure thing.</p>
      ${odds.details? odds.details.map(note=>`<p>${esc(note)}</p>`).join('') +
        odds.sources.map(source=>`<p><a href="${esc(source.url)}" target="_blank" rel="noreferrer">${esc(source.name)}</a></p>`).join('') : `
      <p><a href="https://playriftbound.com/en-us/news/announcements/the-radiance-overview/" target="_blank" rel="noreferrer">Riot’s Radiance guide</a> gives the pack slots and a 0.025% average for #184. Most individual odds are estimates.</p>
      <p>We assume each card in a group has the same chance. We count 7 different Commons and 3 different Uncommons. We treat other slots as independent. For more than one target, we work out the chance all slots miss, then subtract that from 100%.</p>
      <p><a href="https://tcgtalk.com/guides/radiance-riftbound-pull-rates-box-opening" target="_blank" rel="noreferrer">TCGtalk’s Radiance count</a> includes some promotional boxes. We set the two Rare or better slots so about 27% of packs have a base Epic. The second slot can also give alternate or special art (16 in 168 packs, split across 23 prints), an overnumbered card (4 in 330, across 16 numbers), or #184.</p>
      <p>We estimate 1 in 10 eligible overnumbered cards has a signature, using <a href="https://playriftbound.com/en-us/news/announcements/collectability-in-riftbound-origins/" target="_blank" rel="noreferrer">Riot’s earlier Origins rate</a>. #177 has no signed version here.</p>
      <p>Radiance data is limited. For the foil slot, we use <a href="https://www.reddit.com/r/riftboundtcg/comments/1vyjcbx/i_opened_many_boxes_of_riftbound_so_you_didnt/" target="_blank" rel="noreferrer">one collector’s Vendetta counts</a> of 54.1% Common, 28.6% Uncommon and 17.3% Rare. Riot allows a foil-slot Epic, but that sample saw none. Legends count as Rare.</p>
      <p>TCGtalk saw 6 alternate runes in 168 packs. We split the rest of that slot using the same Vendetta sample (58.6 runes to 37.6 tokens). We assume equal odds for the six listed token pairs. Both sides count as one pull.</p>`}
    </details>
  </div>`
}

function mappedCards() {
  return mapScope==='base' ? catalog.cards.filter(isBase) : catalog.cards
}
function drawMap() {
  const compact=mapSize!=='full'
  const hide=mapSize==='hidden' || (!mapSize && (large || innerWidth<980))
  const mount=$('mapGrid')
  $('mapSection').hidden=false
  mount.hidden=hide
  $('mapToggle').setAttribute('aria-expanded',String(!hide))
  const cards=mappedCards()
  $('mapScope').hidden=hide || compact || catalog.count===catalog.baseSize
  for (const b of $('mapScope').children) b.setAttribute('aria-pressed',String(b.dataset.scope===mapScope))
  if (mount.dataset.scope!==mapScope) {
    mapObserver?.disconnect()
    mount.replaceChildren()
    mount.dataset.scope=mapScope
  }
  $('mapMore').hidden=hide
  $('mapMore').textContent=compact?'Full map':'Show less'
  $('mapMore').setAttribute('aria-expanded',String(!compact))
  if (!hide) renderMap(mount,cards,state.owned,compact)
}
function changeMap(mode) {
  mapSize=mode
  store('map',mode)
  const section=$('mapSection')
  const before=section.offsetHeight
  drawMap()
  if (mode!=='full' && section.getBoundingClientRect().top<0) {
    window.scrollTo(0,window.scrollY+section.getBoundingClientRect().top)
  }
  if (!reduced() && before!==section.offsetHeight) {
    const transition=section.animate([{height:before+'px'},{height:section.offsetHeight+'px'}],{duration:290,easing:'cubic-bezier(.32,0,.18,1)'})
    section.style.overflow='clip'
    transition.onfinish=transition.oncancel=()=>{section.style.overflow=''}
  }
}
