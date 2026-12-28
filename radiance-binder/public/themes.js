import { setArtwork } from './print-art.js'

// Each printed art has two stage colors, a setting and a moving motif.
// A signed print has its own treatment and a second, hand-drawn trail of gold.
const radianceThemes = {
  '020a':['Tempered steel',  '#128ab9','#ff6855','armor','shard'],
  '021a':['Fast forward',    '#ee375d','#65f5ff','rush','bolt'],
  '023a':['Short fuse',      '#1765d8','#ffea63','blast','fuse'],
  '042a':['Checkmate',       '#7656bf','#b2f7ff','check','diamond'],
  '043a':['Split edge',      '#3368d6','#ffce65','cut','shard'],
  '045a':['Evening garden',  '#993987','#ffcd70','bloom','petal'],
  '061a':['Back in time',    '#0883ba','#99f4ff','clock','pixel'],
  '065a':['Spring chorus',   '#cb468f','#8bffcb','wave','petal'],
  '068a':['Snow globe',      '#2367bd','#cbfcff','orbit','snow'],
  '086a':['Painted sky',     '#9d3dcc','#fffa6e','arc','flame'],
  '090a':['Wildfire',        '#c23e21','#ffd16e','fire','heart'],
  '091a':['Poolside',        '#068cb4','#ffdf5d','surf','drop'],
  '109a':['In sight',        '#6331a9','#ff81ca','scope','blade'],
  '112a':['Honey burst',     '#df8b18','#acffff','hive','fuse'],
  '114a':['Arcade sprint',   '#b341ad','#71fcff','rush','pixel'],
  '133a':['Heir to the crown','#88512f','#ffe887','royal','crown'],
  '137a':['Iron grip',       '#ae2347','#ffb453','chain','shard'],
  '138a':['Golden hour',     '#db5b66','#ffe67f','wave','note'],
  '168' :['Broken seconds',  '#138b84','#d9ff84','clock','glass'],
  '168*':['Time in gold',    '#128e99','#ffde77','clock','shard'],
  '169' :['Flash powder',    '#bf369e','#ffed5b','blast','bolt'],
  '169*':['Golden fuse',     '#e04c6a','#fff086','fire','fuse'],
  '170' :['Iron rain',       '#b24e38','#ffdc85','armor','flame'],
  '170*':['Crown of iron',   '#95463c','#ffe78f','chain','crown'],
  '171' :['Celestial gears', '#3857a4','#ffc883','orbit','glass'],
  '171*':['Gilded clockwork','#387294','#ffe39e','clock','diamond'],
  '172' :['Midnight guard',  '#234499','#ffd45d','royal','shard'],
  '172*':['Golden shield',   '#4253ae','#ffed93','armor','crown'],
  '173' :['Exile’s wind',    '#0c887d','#c9ff9f','cut','leaf'],
  '173*':['Forged anew',     '#1f8673','#ffe999','arc','blade'],
  '174' :['Starlight duet',  '#4478d8','#ffb4e6','starfield','note'],
  '174*':['Glittering solo', '#d250a1','#ffe29a','stage','star'],
  '174a':['Moonlit chorus',  '#146daa','#ffeaba','bloom','note'],
  '174a*':['Golden petals',  '#4375b8','#ffe58a','stage','petal'],
  '175' :['Velvet shadows',  '#353882','#ff658e','bloom','heart'],
  '175*':['Gilded thorns',   '#9c256d','#ffd772','cut','petal'],
  '176' :['Royal standard',  '#384b95','#ffde73','royal','blade'],
  '176*':['Sunlit armor',    '#b26b30','#fff2a2','sun','crown'],
  '177' :['Rewind',          '#2364b8','#ffea62','clock','bolt'],
  '178' :['Bass smash',      '#dc8622','#934cff','bass','bolt'],
  '178*':['Golden beat',     '#a757ad','#ffde5f','stage','bolt'],
  '179' :['Moon walk',       '#16869e','#8dffff','orbit','moon'],
  '179*':['Lunar solo',      '#147ca2','#fff192','wave','moon'],
  '180' :['Green room',      '#248e62','#e0ff80','rush','star'],
  '180*':['Neon encore',     '#31a47d','#ffdf77','bass','star'],
  '181' :['Twin blades',     '#cf307a','#b5ff8d','cut','blade'],
  '181*':['Double time',     '#c73280','#ffe88b','stage','blade'],
  '182' :['Midnight riff',   '#6638bd','#ff7193','arc','moon'],
  '182*':['Midnight solo',   '#813eb6','#ffdc86','bass','moon'],
  '183' :['Knockout',        '#d75729','#ffe365','blast','star'],
  '183*':['Gold record',     '#d35e30','#fff4a0','bass','crown'],
  '184' :['Stadium lights',  '#8a3d92','#ffde8e','finale','star'],
  'R01a':['Electric guitar', '#b72b44','#ffb053','rush','note'],
  'R02a':['Woodwind',        '#268352','#c8ff81','wave','leaf'],
  'R03a':['Blue melody',     '#1868b5','#84efff','orbit','note'],
  'R04a':['Drum circle',     '#c35324','#ffe296','bass','diamond'],
  'R05a':['Broken speakers', '#7b30a7','#ff87e4','bass','pixel'],
  'R06a':['Sunrise keys',    '#d59027','#fff1a0','sun','note'],
  'SP1' :['Crystal charm',   '#ad4eaa','#91f3ff','prism','heart'],
  'SP2' :['Neon graffiti',   '#3b61d5','#ffb1d8','rush','blade'],
  'SP3' :['Velvet spotlight','#982f95','#87f4ff','stage','heart'],
  'SP4' :['Prism wings',     '#4743be','#85edff','prism','shard'],
  'SP5' :['Crystal chorus',  '#4889cf','#ffc3ef','prism','note'],
  '086b':['Final eight',     '#3052be','#ffdf38','prism','bolt'],
  '110a':['Pixie dust',      '#ac32ae','#ffdf5f','bloom','star'],
  '164a':['Festival lights', '#414399','#adbaff','finale','note'],
  '178a':['Victory lap',     '#954426','#ffcf55','armor','bolt'],
  'R01b':['Flame trail',     '#ad2533','#ffad81','rush','flame'],
  'R01c':['Scarlet flare',   '#bc2037','#ffa1a3','blast','flame'],
  'R02b':['Fern spiral',     '#117966','#82f7c5','arc','leaf'],
  'R02c':['Verdant breeze',  '#457629','#beff8a','bloom','leaf'],
  'R03b':['Night sky',       '#1554a9','#7edcff','starfield','moon'],
  'R03c':['Lunar tide',      '#254378','#9fdcff','surf','moon'],
  'R04b':['Copper guard',    '#bb491e','#ffcc7b','armor','diamond'],
  'R04c':['Amber burst',     '#c46227','#ffde93','blast','shard'],
  'R05b':['Violet vortex',   '#6e37ab','#ebb3ff','arc','star'],
  'R05c':['Twilight orbit',  '#532a98','#e2a1ff','orbit','heart'],
  'R06b':['Golden lattice',  '#b87c19','#ffe78a','hive','crown'],
  'R06c':['Sunstone',        '#9e6f17','#fff398','royal','diamond'],
  // Event stamps stay distinct even when the printed card number matches.
  '002-P' :['Victory banner',  '#a44321','#ffd08a','fire','flag'],
  '008-P' :['Night patrol',    '#76341d','#ffca8c','scope','paw'],
  '014-P' :['Blue current',    '#127cb6','#92f0ff','wave','drop'],
  '015-P1':['Crimson blades',  '#b62763','#ff9fb0','arc','shard'],
  '015-P2':['Blade champion',  '#c22559','#ffe07d','cut','crown'],
  '019-P' :['Blazing trail',   '#b04326','#ffbd68','fire','flame'],
  '021b'  :['Golden seconds',  '#ad741e','#fff892','clock','crown'],
  '027-P' :['Iridescent wings','#147385','#b9a5ff','prism','feather'],
  '029-P' :['First bloom',     '#5c782e','#ffed69','sun','petal'],
  '037-P' :['Lantern watch',   '#806132','#ffe6ac','orbit','lantern'],
  '038-P1':['Wild roses',      '#187860','#ff9ac5','arc','petal'],
  '038-P2':['Crowned charm',   '#237a57','#ffe761','royal','heart'],
  '041-P' :['Quiet night',     '#594490','#f8ccfc','bloom','moon'],
  '042a-P':['Clockwork court', '#38509c','#ffd993','check','crown'],
  '048-P' :['Rising chorus',   '#80499a','#ffd2f3','stage','note'],
  '054-P' :['Lucky trinket',   '#95642f','#ffe08e','hive','coin'],
  '055-P' :['Shield wall',     '#486c86','#ffe0a1','armor','shield'],
  '065b'  :['Night concert',   '#aa346b','#ffdc61','finale','heart'],
  '066-P' :['Molten core',     '#c43a1a','#ffe574','sun','flame'],
  '070-P' :['Royal flush',     '#1d4d93','#ffd069','check','card'],
  '076-P' :['Cloud riders',    '#5686bd','#aeedff','surf','feather'],
  '083-P' :['Mountain guard',  '#185669','#bbfcef','royal','shield'],
  '085-P' :['Blasting through','#a55221','#ffca51','scope','fuse'],
  '086-P' :['Desert strength', '#b75822','#ffe477','bass','shield'],
  '086a-P':['Day two',         '#8253ba','#ebff7f','arc','shield'],
  '087-P' :['Sunlit gateway',  '#b8781d','#fff698','orbit','star'],
  '094-P' :['Wild leap',       '#8f6345','#ffbf56','rush','fuse'],
  '096-P' :['Firecracker',     '#b64220','#a8ff87','blast','diamond'],
  '105-P' :['Overdrive',       '#276476','#ffbe68','hive','bolt'],
  '107-P' :['Fate’s hand',     '#813369','#ff9f85','fire','card'],
  '110-P' :['Whimsy',          '#8c46c5','#ffcd77','starfield','petal'],
  '119-P' :['Moonlit pursuit', '#194f90','#90dfff','rush','paw'],
  '122-P' :['Backstage pass',  '#51803b','#ffc553','stage','fuse'],
  '127-P' :['Rallying light',  '#ab791f','#fff28a','sun','flag'],
  '130-P' :['Hammer sparks',   '#95512e','#ffd591','armor','fuse'],
  '132-P' :['Eureka',          '#c77435','#b4f7ff','clock','star'],
  'T02-P' :['Gold rush',       '#b86627','#ffec77','blast','coin']
}
const radianceMotifs={
  shard:'M-5 3L-1 -12L6 -3L1 11Z',
  bolt:'M0 -11L-8 2H-2L-5 12L8 -3H2L6 -11Z',
  fuse:'M0 -10L2 -4L9 -7L5 0L11 5L3 5L0 11L-3 4L-10 7L-6 0L-11 -4L-3 -4Z',
  diamond:'M0 -11L7 0L0 11L-7 0ZM0 -6L-3 0L0 6L3 0Z',
  petal:'M0 11C-14 1 -7 -13 -1 -9L1 -6Q9 -14 8 -3Q8 5 0 11Z',
  pixel:'M-8 -8H8V8H-8ZM-4 -4V4H4V-4Z',
  snow:'M-1 -11H1V-2L9 -7L10 -5L2 0L10 5L9 7L1 2V11H-1V2L-9 7L-10 5L-2 0L-10 -5L-9 -7L-1 -2Z',
  flame:'M0 11C-11 10 -8 0 -5 -3L-4 2Q1 -4 0 -13Q6 -11 5 -1L8 -4Q12 8 0 11Z',
  heart:'M0 9C-20 -3 -5 -15 0 -6C5 -15 20 -3 0 9Z',
  drop:'M0 -11Q7 0 7 3A7 7 0 0 1 -7 3Q-7 0 0 -11Z',
  blade:'M0 -13L4 -5L2 4H6V6H1V11H-1V6H-6V4H-2L-4 -5Z',
  crown:'M-10 -5L-4 0L0 -9L4 0L10 -5L7 5H-7ZM-7 7H7V9H-7Z',
  note:'M0 -10H2Q5 -5 9 -5L8 0L2 -3V6C2 12 -9 14 -9 7C-9 3 -3 1 0 3Z',
  glass:'M-7 -10H7L6 -6L1 0L6 6L7 10H-7L-6 6L-1 0L-6 -6ZM-4 -7L0 -2L4 -7Z',
  leaf:'M-7 9Q-11 -5 8 -11Q9 6 -4 8L4 -6Z',
  star:'M0 -12Q2 -2 10 0Q2 2 0 12Q-2 2 -10 0Q-2 -2 0 -12Z',
  moon:'M5 -10A11 11 0 1 0 7 9A10 10 0 0 1 5 -10Z',
  flag:'M-7 -10Q-3 -15 1 -10T9 -10V1Q5 5 1 1T-5 1V11H-7Z',
  paw:'M-8 7Q-8 3 0 -2Q8 3 8 7Q8 11 0 9Q-8 11 -8 7ZM-8 -5a2 3 0 1 1 0 6a2 3 0 1 1 0 -6M-3 -11a2 3 0 1 1 0 6a2 3 0 1 1 0 -6M3 -11a2 3 0 1 1 0 6a2 3 0 1 1 0 -6M8 -5a2 3 0 1 1 0 6a2 3 0 1 1 0 -6',
  feather:'M-9 11L-6 5Q-6 -9 8 -12Q8 -8 6 -4L2 -3L6 -2Q4 4 -5 6L-7 11ZM-5 4L4 -7L-3 4Z',
  lantern:'M-5 -10H5V-8H-5ZM-5 -7H5L8 0L5 7H-5L-8 0ZM0 -5L-2 1L0 4L2 1ZM-4 8H4V10H1V13H-1V10H-4Z',
  coin:'M0 -10A10 10 0 1 1 0 10A10 10 0 1 1 0 -10ZM0 -6L-4 0L0 6L4 0Z',
  shield:'M-9 -7L0 -11L9 -7L8 3L0 11L-8 3ZM0 -7L-5 -5L-4 1L0 6Z',
  card:'M-7 -10H7V10H-7ZM0 -6L-4 0L0 6L4 0Z',
  wing:'M-8 9Q-11 -6 10 -11L6 -5L-2 -1L7 -3L3 2L-4 4L2 5Q-2 10 -8 9Z',
  banner:'M-6 -11H6V10L0 6L-6 10ZM0 -8L-3 -2L0 2L3 -2Z',
  ring:'M0 -10A10 10 0 1 1 0 10A10 10 0 1 1 0 -10ZM0 -6A6 6 0 1 0 0 6A6 6 0 1 0 0 -6Z',
  orb:'M0 -10A10 10 0 1 1 0 10A10 10 0 1 1 0 -10ZM-7 -1Q-6 -6 0 -7L-3 -3Z',
  hook:'M-1 -11H2V4C2 13 -11 12 -10 3L-12 2L-6 -2L-5 5L-7 4C-6 9 -1 8 -1 4Z',
  spark:'M-1 -12H1L2 -3L8 -8L4 -1L11 1L3 3L0 12L-2 3L-10 5L-4 0L-8 -8L-2 -4Z',
  axe:'M-1 -11H1V11H-1ZM2 -8L7 -10Q6 -4 11 0L4 2L2 -2ZM-2 -8L-7 -10Q-6 -4 -11 0L-4 2L-2 -2Z',
  claw:'M-10 6Q-8 -4 -2 -9L-5 1ZM-4 10Q-3 -3 5 -11L1 2ZM3 8Q5 -3 11 -6L8 2Z',
  eye:'M-11 0Q0 -14 11 0Q0 14 -11 0ZM-5 0A5 5 0 1 0 5 0A5 5 0 1 0 -5 0ZM0 -3L2 0L0 3L-2 0Z',
  gear:'M-2 -11H2L3 -7L6 -6L9 -7L11 -4L8 -1V1L11 4L9 7L6 6L3 7L2 11H-2L-3 7L-6 6L-9 7L-11 4L-8 1V-1L-11 -4L-9 -7L-6 -6L-3 -7ZM-4 0A4 4 0 1 0 4 0A4 4 0 1 0 -4 0Z',
  horn:'M-1 10Q-12 4 -10 -11Q-7 -2 -1 0ZM1 10V0Q7 -2 10 -11Q12 4 1 10Z',
  lotus:'M0 9Q-10 7 -11 -3L-5 1Q-5 -4 0 -10Q5 -4 5 1L11 -3Q10 7 0 9ZM0 6L2 0L0 -5L-2 0Z',
  spiral:'M10 -3C7 -14 -11 -11 -10 1C-9 14 11 12 10 1C9 -6 0 -7 -3 -2Q-4 3 2 3Q-2 -1 2 -2C8 -2 6 6 1 6C-10 6 -7 -12 10 -3Z',
  cloud:'M-7 6C-13 5 -11 -2 -7 -2C-6 -10 4 -10 6 -4C12 -4 12 6 6 6Z',
  rune:'M0 -12L7 -4L4 0L8 4L0 12L-7 4L-4 0L-8 -4ZM0 -7L-3 -4L3 4L0 7L-3 4L-1 1L3 -4Z',
  arrow:'M0 -12L6 -3L1 -5V4L5 2V6L0 11L-5 6V2L-1 4V-5L-6 -3Z',
  fang:'M-6 -9Q-1 -12 5 -10Q7 4 -5 12Q0 1 -6 -9Z',
  crest:'M-10 -8L0 -3L10 -8V-3L0 2L-10 -3ZM-9 0L0 5L9 0L0 11Z',
  bell:'M-8 5Q-6 2 -6 -2Q-6 -7 -2 -8V-11H2V-8Q6 -7 6 -2Q6 2 8 5V7H-8ZM-3 8Q0 15 3 8Z',
  mask:'M-10 -9Q0 -3 10 -9L8 5L0 11L-8 5ZM-7 -3L-6 1L-1 2ZM7 -3L1 2L6 1Z',
  hammer:'M-9 -8H9V-2H2V11H-2V-2H-9ZM-6 -10V0H-8V-10ZM6 -10H8V0H6Z',
  thorn:'M-6 11L-3 1L-8 -6L-2 -3L5 -12L3 -4L10 -6L2 0L0 9L-2 5Z',
  bloom:'M0 -6C3 -13 10 -7 6 -3C15 -2 10 6 5 5C7 13 -2 12 -2 6C-8 12 -12 4 -7 1C-14 -3 -6 -10 0 -6ZM0 -3A3 3 0 1 0 0 3A3 3 0 1 0 0 -3Z',
  shuriken:'M-11 -3Q-4 0 -3 -11Q0 -4 11 -3Q4 0 3 11Q0 4 -11 3L-5 0ZM0 -3L-3 0L0 3L3 0Z',
  wave:'M-11 5C-3 5 -2 -12 10 -5C3 -5 4 5 11 4Q5 10 -1 6Q-7 9 -11 5Z'
}

// Use the same palette and imprint in the foil, the inspection light and the reveal.
export function printTheme(card) {
  const original=(!card.setCode || card.setCode==='RAD') && Object.hasOwn(radianceThemes,card.code)
  const art=original ? {recipe:radianceThemes[card.code],frame:''} : setArtwork(card)
  if(!art) return null
  const [name,glow,shine,scene,motif]=art.recipe
  return {name,glow,shine,scene,stencil:radianceMotifs[motif]+art.frame}
}

const activeRadianceLights=new WeakMap()
export function applyTheme(mount,card,{duration=3200,reduced=false}={}) {
  activeRadianceLights.get(mount)?.()
  const theme=printTheme(card)
  if(!theme) return ()=>{}
  const {name,glow,shine,scene,stencil}=theme
  const layer=document.createElement('div')
  layer.className='rbStageLight'
  layer.setAttribute('aria-hidden','true')
  const canvas=document.createElement('canvas')
  layer.append(canvas)
  const ctx=canvas.getContext('2d')
  if(!ctx) return ()=>{}
  const prior=[mount.dataset.theme,mount.style.getPropertyValue('--glow'),mount.style.getPropertyValue('--shine')]
  mount.dataset.theme=name
  mount.style.setProperty('--glow',glow)
  mount.style.setProperty('--shine',shine)
  mount.prepend(layer)
  const still=reduced||matchMedia('(prefers-reduced-motion: reduce)').matches
  const start=performance.now()
  const signed=card.rarity==='Signature'
  const pi=Math.PI, tau=2*pi
  const {sin,cos,min,max}=Math
  const glyph=new Path2D(stencil)
  const glint=new Path2D(radianceMotifs.star)
  const accent={OGN:'diamond',OGS:'flag',SFD:'shard',UNL:'leaf',VEN:'blade',PRM:'spark'}[card.setCode]
  const emblem=accent ? new Path2D(radianceMotifs[accent]) : null
  let width,height,unit,frame,last,disposed=false
  function fit(){
    width=layer.clientWidth
    height=layer.clientHeight
    if(!width||!height) return
    unit=min(width,height)
    const pixel=min(1.6,devicePixelRatio||1,Math.sqrt(680000/(width*height)))
    canvas.width=Math.round(width*pixel)
    canvas.height=Math.round(height*pixel)
    ctx.setTransform(pixel,0,0,pixel,width*pixel/2,height*pixel*.48)
    ctx.lineJoin='round'
    ctx.lineCap='round'
  }
  function cleanup(){
    if(disposed)return
    disposed=true
    cancelAnimationFrame(frame)
    observer.disconnect()
    layer.remove()
    if(prior[0]==null) delete mount.dataset.theme
    else mount.dataset.theme=prior[0]
    mount.style.setProperty('--glow',prior[1])
    mount.style.setProperty('--shine',prior[2])
    activeRadianceLights.delete(mount)
  }
  const observer=new ResizeObserver(()=>{
    if(disposed||width===layer.clientWidth&&height===layer.clientHeight)return
    fit()
    paint(still?.46:min(.84,(performance.now()-start)/duration))
  })
  observer.observe(layer)
  activeRadianceLights.set(mount,cleanup)
  fit()
  if(still) paint(.46)
  else frame=requestAnimationFrame(draw)
  return cleanup

  function draw(time) {
    if(disposed)return
    const progress=min(1,max(0,(time-start)/duration))
    if(!last||time-last>29||progress===1){
      paint(progress)
      last=time
    }
    if(progress<1) frame=requestAnimationFrame(draw)
  }
  function paint(t){
    if(!width||!height)return
    const x=width/2,y=height/2,u=unit
    const p=t*t*(3-2*t), spin=p*tau
    const open=min(1,t*5), bloom=1-(1-open)**3
    const amplitude=.45+.55*bloom
    ctx.clearRect(-x-1,-y-1,width+2,height+2)
    ctx.save()
    ctx.globalCompositeOperation='lighter'
    ctx.scale(amplitude,amplitude)
    // Draw from the center of the stage so the same composition suits a narrow
    // phone and a short landscape preview.
    drawSetting(x,y,u,spin,p)
    if(emblem && scene!=='vortex') drawEdges(x,y,u,spin,p)
    if(signed) goldTrail(x,y,u,p)
    particles(x,y,u,spin,p)
    ctx.restore()
  }

  function line(x1,y1,x2,y2,color,alpha,weight=1.5) {
    ctx.beginPath()
    ctx.moveTo(x1,y1)
    ctx.lineTo(x2,y2)
    stroke(color,alpha,weight)
  }
  function stroke(color,alpha,weight) {
    ctx.strokeStyle=color
    ctx.globalAlpha=alpha
    ctx.lineWidth=weight
    ctx.stroke()
  }
  function fill(color,alpha) {
    ctx.fillStyle=color
    ctx.globalAlpha=alpha
    ctx.fill()
  }
  function arc(x,y,r,alpha,weight=1.5,start=0,end=tau,color=shine){
    ctx.beginPath()
    ctx.arc(x,y,r,start,end)
    stroke(color,alpha,weight)
  }
  function mark(path,x,y,size,angle,color,alpha){
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    ctx.scale(size,size)
    ctx.globalAlpha=alpha
    ctx.fillStyle=color
    ctx.fill(path)
    ctx.restore()
  }

  function drawSetting(x,y,u,spin,p){
    const beat=sin(spin*2)
    const r=u*(.425+beat*.012)
    ctx.save()
    switch(scene){
      case 'vortex': {
        // The Unleashed ultimate opens from the pit instead of the concert stage.
        // Three spiral bands turn against one another around the artwork.
        for(let band=0;band<3;band++){
          ctx.save()
          ctx.rotate((band===1?-1:1)*spin*(.68+.1*band))
          const radius=u*(.31+band*.13+.024*beat)
          for(let i=0;i<12;i++){
            ctx.rotate(tau/12)
            ctx.beginPath()
            ctx.moveTo(radius,0)
            ctx.quadraticCurveTo(radius*1.08,radius*.4,radius*.69,radius*.76)
            ctx.quadraticCurveTo(radius*.91,radius*.42,radius*.87,0)
            ctx.closePath()
            fill(i%2?shine:'#ad71ff',.12+.07*band)
            stroke(i%3?shine:'#ffffff',.47,1.5)
            mark(glint,radius,0,.65+beat*.14,spin,shine,.95)
          }
          ctx.restore()
        }
        break
      }
      case 'clock':
      case 'scope': {
        ctx.rotate((scene==='clock'?-spin:spin)*.45)
        for(let i=0;i<60;i++){
          const length=i%5===0?.062:.018
          line(0,-r,0,-r-u*length,shine,i%5===0?.83:.5,i%5===0?3:1)
          ctx.rotate(tau/60)
        }
        arc(0,0,r,.64,2)
        arc(0,0,r*.96,.42)
        for(let i=0;i<4;i++){
          ctx.rotate(pi/2)
          arc(0,0,r*1.2,.7,3,0,pi*.37)
          if(scene==='scope') line(0,.29*u,0,.62*u,'#ffffff',.72)
        }
        if(scene==='clock'){
          ctx.rotate(-spin*1.5)
          line(0,0,0,-r,shine,.92,4)
          line(0,0,r*.88,0,'#ffffff',.85,3)
        }
        break
      }
      case 'chain':
      case 'orbit': {
        for(let s of [-1,1]){
          ctx.save()
          ctx.rotate(s*(.48+.18*beat))
          ctx.beginPath()
          ctx.ellipse(0,0,r*1.3,r*.72,0,0,tau)
          stroke(shine,.6,2)
          const count=scene==='chain'?35:5
          for(let i=0;i<count;i++){
            const angle=i*tau/count+s*spin*.6
            const a=cos(angle)*r*1.3,b=sin(angle)*r*.72
            if(scene==='chain'){
              ctx.beginPath()
              ctx.ellipse(a,b,u*.027,u*.014,Math.atan2(.72*cos(angle),-1.3*sin(angle)),0,tau)
              stroke(shine,.78,3)
            } else {
              arc(a,b,u*.014,.8,2,0,tau,'#ffffff')
              fill(shine,.89)
            }
          }
          ctx.restore()
        }
        break
      }
      case 'armor':
      case 'royal':
      case 'prism':
      case 'sun': {
        const count={armor:12,royal:9,prism:7,sun:31}[scene]
        ctx.rotate(spin*.09)
        for(let s of [-1,1]){
          ctx.save()
          ctx.scale(s,1)
          for(let i=0;i<count;i++){
            const theta=(i/(count-1)-.5)*pi*.91
            ctx.save()
            ctx.rotate(theta)
            const len=(i%2?.5:.69)*u*(1+.11*sin(spin*1.4+i))
            const radius=scene==='sun'?u*.011:u*.048
            ctx.beginPath()
            ctx.moveTo(.2*u,0)
            ctx.lineTo(len*.82,-radius)
            ctx.lineTo(len,0)
            ctx.lineTo(len*.7,radius)
            ctx.closePath()
            fill(i%2?'#ffffff':shine,.15)
            stroke(shine,.54,1.7)
            line(.2*u,0,len,0,'#ffffff',.48,1)
            if(scene==='prism')line(len,0,len*.8,radius*2,shine,.66,2)
            if(scene==='royal')mark(glint,len,0,.94,0,'#ffffff',.9)
            ctx.restore()
          }
          ctx.restore()
        }
        break
      }
      case 'bloom':
      case 'arc': {
        ctx.rotate(spin*.28)
        for(let i=0;i<12;i++){
          ctx.rotate(tau/12)
          const length=u*(.54+.095*sin(i*2+spin))
          ctx.beginPath()
          ctx.moveTo(0,0)
          ctx.bezierCurveTo(-u*.35,-u*.28,-u*.13,-length,u*.1,-length)
          ctx.quadraticCurveTo(r*.7,-r,0,0)
          fill(shine,.07)
          stroke(i%3?shine:'#ffffff',.54,i%2?1:2.5)
          if(scene==='arc')line(.1*u,-length,u*.28,-length*.73,shine,.7,3)
        }
        break
      }
      case 'wave':
      case 'surf': {
        for(let i=0;i<7;i++){
          ctx.beginPath()
          for(let j=-52;j<=52;j++){
            const a=j*x/50
            const b=sin(j/14+spin*1.4+i*.27)*r*.62+(i-3)*u*.035
            if(j===-52)ctx.moveTo(a,b)
            else ctx.lineTo(a,b)
          }
          stroke(i===3?'#ffffff':shine,.66,i===3?3:1.3)
        }
        if(scene==='surf'){
          for(let i=0;i<14;i++){
            const a=sin(7*i)*x
            arc(a,y*.82-((i*.43+p)%1)*height,u*(.013+i%3*.009),.67)
          }
        }
        break
      }
      case 'bass':
      case 'stage':
      case 'finale': {
        const finale=scene==='finale'
        if(scene!=='bass') {
          for(let s of [-1,1]){
            for(let i=0;i<(finale?6:3);i++){
              const px=(.34+.11*i)*s*x,angle=sin(spin*1.8+i*.71)*.36
              ctx.beginPath()
              ctx.moveTo(px,y*.86)
              ctx.lineTo((angle-i*.33)*s*x,-y)
              ctx.lineTo((angle-i*.33+.32)*s*x,-y)
              ctx.closePath()
              fill(i%2?shine:'#ffffff',.095)
              line(px,y*.86,(angle-i*.33)*s*x,-y,shine,.2,1.8)
            }
          }
        }
        for(let i=-32;i<=32;i++){
          const a=i*x/32
          const b=scene==='bass'?0:y*.76
          const h=(.015+.12*(sin(i*.5+spin*2)**2)*(.72+.28*sin(i+spin)))*u
          line(a,b-h,a,b+h,i%3?shine:'#ffffff',.56,x/45)
        }
        if(scene==='bass')for(let i=0;i<4;i++)arc(0,0,r*(.88+i*.14),.5,1+i*.44)
        if(finale){
          for(let i=0;i<4;i++){
            const a=x*(i%2?-.69:.69),b=-y*(i<2?.65:.4)
            const pct=(p*1.65+.4*i)%1
            for(let j=0;j<22;j++){
              const dx=cos(j*tau/22)*u*.33,dy=sin(j*tau/22)*u*.33
              line(a+dx*pct*.65,b+dy*pct*.65,a+dx*pct,b+dy*pct,j%2?shine:'#ffffff',1-pct,2)
            }
          }
        }
        break
      }
      case 'check':
      case 'hive': {
        const step=u*.129
        const n=scene==='hive'?6:4
        ctx.rotate(.15*cos(spin))
        for(let i=-5;i<=5;i++){
          for(let j=-4;j<=4;j++){
            const a=step*i, b=step*(j+(i%2)*.5)
            const intensity=.5+.46*sin(spin*1.6+i-j)
            const radius=step*(n===6?.574:.47)
            ctx.beginPath()
            for(let k=0;k<n;k++){
              const angle=k*tau/n
              ctx.lineTo(a+radius*cos(angle),b+radius*sin(angle))
            }
            ctx.closePath()
            stroke(shine,.48*intensity,1.5)
            if((i+j)%3===0)fill(shine,.27*intensity)
          }
        }
        break
      }
      case 'blast':
      case 'starfield': {
        ctx.rotate(spin*.085)
        for(let i=0;i<46;i++){
          ctx.rotate(tau/46)
          const progress=(i*.61+p*1.38)%1
          const len=(.28+progress*.51)*u
          if(scene==='blast') {
            line(.29*u,0,len,0,shine,.48*(1-progress),i%3?2:6)
          } else if(i%2===0) {
            line(len,0,len*.66,len*.24,shine,.42,1)
          }
          mark(glint,len,0,.5+.9*sin(progress*pi),0,i%2?shine:'#ffffff',.76)
        }
        break
      }
      case 'cut':
      case 'rush':
      case 'fire': {
        ctx.rotate(scene==='fire'?-pi/2:scene==='rush'?-.43:pi*.25)
        const size=Math.hypot(x,y)
        for(let i=0;i<22;i++) {
          if(scene==='cut'&&i===11)ctx.rotate(-pi/2)
          const vertical=(i*.57%1-.5)*u*1.5
          const a=((p+i*.61)%1-.65)*size*2.7
          const len=(i%3?.63:1.17)*u
          ctx.beginPath()
          ctx.moveTo(a,vertical)
          ctx.lineTo(a+len,vertical-(i%3?3:8))
          ctx.lineTo(a+len*.72,vertical+2)
          ctx.closePath()
          fill(i%2?shine:'#ffffff',.55)
        }
        break
      }
    }
    ctx.restore()
  }

  // Keep the set marks near the margins. They stay visible behind a tall
  // card and leave room in the center for the title and price.
  function drawEdges(x,y,u,spin,p){
    const size=min(1.25,u/360)
    for(const side of [-1,1]){
      ctx.save()
      ctx.scale(side,1)
      switch(card.setCode) {
        case 'OGN': {
          // Twin gateways with a jewel rolling along each arch.
          const radius=x*(.86+.04*sin(spin))
          ctx.beginPath()
          ctx.ellipse(0,0,radius,y*.87,0,-1.14,1.14)
          stroke(shine,.53,1.6)
          const a=.9*sin(spin*.8)
          mark(emblem,cos(a)*radius,sin(a)*y*.87,size*1.35,0,'#ffffff',.88)
          break
        }
        case 'OGS': {
          // Tournament pennants lift, then settle along a single cord.
          const x0=x*.81, y0=-y*.66
          line(x0,y0,x0,y*.6,shine,.48,1.5)
          for(let i=0;i<5;i++)mark(emblem,x0+size*7,y0+i*y*.29,size,.18*sin(spin*2+i),i%2?shine:'#fff3bb',.84)
          break
        }
        case 'SFD': {
          // Hammer sparks fan out first, then arc back under gravity.
          for(let i=0;i<12;i++){
            const f=(i*.34+p*1.8)%1
            const a=x*(.53+f*(.35+i%3*.16))
            const b=y*(.57-(3.4+i%4*.53)*f*(1-f))
            const alpha=.84*sin(pi*f)
            line(a,b,a-size*4,b+size*(10-20*f),i%2?shine:'#ffb969',alpha,1.7)
            mark(emblem,a,b,size*.49,pi*f,shine,alpha)
          }
          break
        }
        case 'UNL': {
          // A vine grows up each side, leaves opening from the bottom.
          const wave=t=>x*(.82+.083*sin(t*tau+spin*.4))
          const rise=t=>y*(.83-1.66*t)
          const grown=min(1,.28+p*1.6)
          ctx.beginPath()
          for(let i=0;i<=32;i++){
            const t=grown*i/32
            ctx.lineTo(wave(t),rise(t))
          }
          stroke(shine,.6,1.9)
          for(let i=1;i<=7;i++){
            const t=i/8
            if(t>grown)break
            const s=i%2?-1:1
            mark(emblem,wave(t)+s*6*size,rise(t),size*min(1,(grown-t)*8),s*.77-.65,shine,.76)
          }
          break
        }
        case 'VEN': {
          // Paired blows meet in the middle, then glance off each other.
          const a=x*(.68+.2*cos(spin)), b=y*.47*sin(spin)
          line(x,-b,a,b,shine,.72,2)
          line(x,b,a,-b,'#ffffff',.55,1.4)
          mark(emblem,a,b,size*1.25,-.52,shine,.96)
          mark(emblem,a,-b,size*1.25,.52,'#ffffff',.82)
          break
        }
        case 'PRM': {
          for(let i=0;i<5;i++){
            const f=(p+i/5)%1
            mark(emblem,x*(.8+.08*cos(spin+i)),y*(1-2*f),size*(.75+.5*sin(pi*f)),spin+i,i%2?shine:'#fff2ad',.83*sin(pi*f))
          }
          break
        }
      }
      ctx.restore()
    }
  }

  function goldTrail(x,y,u,p){
    // Hand-shaped pen strokes along the edges, never a copy of an artist's signature.
    const q=min(1,p*1.7)
    for(let s of [-1,1]){
      ctx.save()
      ctx.scale(s,1)
      for(let pass=0;pass<2;pass++){
        ctx.beginPath()
        let a=0,b=0
        for(let i=0;i<=90;i++){
          const r=q*i/90
          a=.78*x+u*(.086*sin(7*pi*r)+.036*sin(19*pi*r))
          b=(r-.5)*y*1.43+.13*u*sin(5*pi*r)
          if(i===0)ctx.moveTo(a,b)
          else ctx.lineTo(a,b)
        }
        stroke(pass?'#fff6ba':'#ffb12e',pass?.93:.32,pass?2.1:7)
        mark(glint,a,b,1.24,0,'#fff9cb',.9)
      }
      ctx.restore()
    }
  }
  function particles(x,y,u,spin,p){
    const count=scene==='finale'||scene==='vortex'?42:28
    for(let i=0;i<count;i++){
      const side=i%2===0?-1:1
      const seed=i*2.39
      const f=(i*.38197+p*1.16)%1
      let a=side*x*(.81+.13*sin(seed+spin))
      let b=(f-.5)*y*1.95
      let rot=sin(seed+spin)*.53
      if(['blast','clock','scope','orbit','starfield','sun','bass','hive','chain','vortex'].includes(scene)){
        const angle=seed+spin*.47
        const distance=.78+.18*sin(seed*3+spin)
        a=cos(angle)*x*distance
        b=sin(angle)*min(y*.83,u*.78)*distance
        rot+=angle
      } else if(['fire','stage','finale','rush','surf','wave'].includes(scene)){
        b=-b
        a+=u*.04*sin(f*tau+seed)
      }
      const size=min(1.7,u/310)*(.38+.57*(.5+.5*sin(seed*2)))
      const alpha=.86*sin(f*pi)
      mark(glyph,a,b,size,rot,i%3?shine:'#ffffff',alpha)
      if(i%3===0)mark(glint,a+11,b-9,size*.32,0,'#ffffff',alpha*.91)
    }
  }
}
