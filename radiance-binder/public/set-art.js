// Original cut-metal emblems. The header, set menu and practice wrapper
// use the same artwork. No network request or downloaded logo is needed.
const themes = {
  RAD: ['#211853','#6643c9','#80f7ff','#ffb2ed',
    'M0-105Q8-14 83 0Q8 12 0 105Q-12 12-83 0Q-12-14 0-105Z',
    'M0-85L16-17 0 0ZM65 0L14 16 0 0ZM0 85L-14 16 0 0ZM-65 0L-16-17 0 0Z'],
  VEN: ['#310f32','#b71b4c','#ffbba2','#ff548b',
    'M-5-91Q-35-68-32-36L-9-9-53 35-71 22Q-100-35-52-75ZM5-91Q35-68 32-36L9-9 53 35 71 22Q100-35 52-75ZM0-68L18-41 0-15-18-41ZM0-2L54 51 0 101-54 51Z M0 22L-21 51 0 79 21 51Z',
    'M-51-75L-37-29-65 1-71 22Q-96-36-51-75ZM51-75L37-29 65 1 71 22Q96-36 51-75ZM0-68V-15L-18-41ZM0-2V22L-21 51H-54ZM54 51L0 101V79L21 51Z'],
  UNL: ['#083239','#106c68','#74ffe1','#f1e697',
    'M-93-29Q-40-26-18 26L-50 1-32 31Q-75 17-93-29ZM93-29Q40-26 18 26L50 1 32 31Q75 17 93-29ZM0-97C-53-46-13-9 0 18C13-9 53-46 0-97ZM-83-73Q-15-55-29-5ZM83-73Q15-55 29-5ZM0 25L26 50 0 97-26 50ZM-75 21L-42 38-18 86-61 56ZM75 21L42 38 18 86 61 56Z',
    'M0-97Q-5-40 0 18Q45-47 0-97ZM-83-73L-48-45-29-5ZM83-73L48-45 29-5ZM0 25V97L-26 50ZM-75 21L-18 86-61 56ZM75 21L18 86 61 56Z'],
  SFD: ['#381c37','#aa3e31','#ffda8a','#ff9b67',
    'M-60-65L-21-51-5-96Q44-70 45-34L71-53Q92-18 64 15L50 1 9 11-31 0-66 11Q-88-16-60-65ZM-87 12L-21 23 10 15 87 12Q74 34 32 42L19 69 49 88H-49L-19 69-32 42Q-74 34-87 12Z M1-55L-18-20 6-6 22-24Z',
    'M-5-96L2-55 22-24 45-34Q29-76-5-96ZM-60-65L-31 0-66 11ZM-87 12L-32 42 32 42 87 12 10 15-21 23ZM19 69L49 88H-49L-19 69Z'],
  OGN: ['#122549','#18529f','#8ff5ff','#ffda83',
    'M0-104L48-26 23 60 0 99-23 60-48-26ZM0-63L-19-23 0 49 19-23ZM-91-25L-51-3-30 74-68 37ZM91-25L51-3 30 74 68 37Z',
    'M0-104L-48-26-19-23 0-63ZM48-26L19-23 0 49 0 99 23 60ZM-91-25L-30 74-68 37ZM91-25L51-3 30 74Z'],
  OGS: ['#14263e','#4e448c','#bbdcff','#ffca70',
    'M-84-83L-40-59 46 26 72 10 80 19 61 45 85 69 68 86 43 60 15 81 6 71 25 45-62-38ZM84-83L40-59 4-23 26-1 62-38ZM-25 5L-46 26-72 10-80 19-61 45-85 69-68 86-43 60-15 81-6 71-25 45-3 26Z',
    'M-84-83L-40-59 46 26 36 36ZM84-83L40-59 4-23 15-12ZM-15 16L-3 26-25 45-36 36ZM61 45L85 69 77 78 50 51ZM-61 45L-85 69-77 78-50 51Z'],
  PRM: ['#362049','#9a3688','#ffa9e3','#fff4a2',
    'M-52-74H52L42-60H91Q91 1 38 9L13 38V59L51 78V88H-51V78L-13 59V38L-38 9Q-91 1-91-60H-42ZM44-43L40-9Q70-16 73-43ZM-44-43L-40-9Q-70-16-73-43ZM0-48L-18-16 0 12 18-16Z',
    'M-52-74L-38 9-13 38 0 12-18-16 0-48V-74ZM0 59L51 78H-51ZM52-74L42-60H-42L-52-74Z']
}

export function setArt(code, mode='banner') {
  const [night,base,light,gold,shape,cut] = themes[code]
  const id='crest-'+mode+'-'+code
  const small=mode==='badge'
  const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
  const star='M0-11Q1-1 8 0Q1 1 0 11Q-1 1-8 0Q-1-1 0-11Z'
  const stage=mode==='banner'
  return `<svg class="${stage?'nova':'setBadge'}" viewBox="${stage?'-320 -160 640 320':'-126 -126 252 252'}" aria-hidden="true" fill="none">
    <defs>
      <linearGradient id="${id}-ring" x1=".13" y1="1" x2=".84" y2="0">
        <stop stop-color="${gold}"/><stop offset=".44" stop-color="#fffae7"/><stop offset="1" stop-color="${light}"/>
      </linearGradient>
      <linearGradient id="${id}" x1=".1" x2=".76" y2="1">
        <stop stop-color="white"/><stop offset=".21" stop-color="${gold}"/><stop offset=".52" stop-color="${base}"/><stop offset=".74" stop-color="${light}"/><stop offset="1" stop-color="white"/>
      </linearGradient>
      <radialGradient id="${id}-glow"><stop stop-color="${light}"/><stop offset=".44" stop-color="${base}"/><stop offset="1" stop-color="${base}" stop-opacity="0"/></radialGradient>
    </defs>
    <circle r="214" fill="url(#${id}-glow)"/>
    <g stroke="url(#${id}-ring)">
      ${stage?repeat(6,i=>`<ellipse rx="${249+i*9}" ry="${56+i*4}" transform="rotate(${-14+i*1.8})" opacity="${i===2?.65:.25}"/>`)+
        repeat(28,i=>`<path transform="rotate(${i*360/28})" opacity=".46" d="M-6 -128L0 -${i%7===0?159:i%2?133:141} 6 -128Z"/>`):''}
      <circle r="121" stroke-width="${small?5:2}"/>
      <circle r="113" stroke-dasharray="46 12 6 7" opacity=".8" stroke-width="3"/>
      <circle r="106" fill="${night}" fill-opacity=".76"/>
      <path d="${shape}" fill-rule="evenodd" fill="url(#${id})" stroke-width="${small?5:2.5}"/>
      <path d="${cut}" fill="url(#${id}-ring)" stroke="none"/>
    </g>
    ${stage?repeat(34,i=>`<path d="${star}" transform="rotate(${i*137.5}) translate(0 ${127+(i*13)%130}) scale(${.15+(i%6)*.13})" fill="${i%3?light:gold}"/>`):''}
  </svg>`
}

export function paintSet(catalog) {
  const html=document.documentElement
  const [night,base,light,gold]=themes[catalog.code]
  html.dataset.set=catalog.code
  for (const [key,value] of Object.entries({night,base,light,gold})) html.style.setProperty('--set-'+key,value)
  document.querySelector('meta[name=theme-color]').content=night
  document.querySelector('.stage').innerHTML=setArt(catalog.code)
  document.title=catalog.name+' · Card Binder'
}
