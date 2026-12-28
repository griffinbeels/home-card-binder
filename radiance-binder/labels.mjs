// Original binder labels keep every slot distinct on a fresh installation.
// The optional local art directory is never served as a directory.
import { join } from 'node:path'
import { lstatSync } from 'node:fs'
import { imageFile, printCode, isTurned } from './public/model.js'
import { printTheme } from './public/themes.js'

const palettes={
  Fury:['#a72c45','#ff9d58'],Calm:['#116351','#84fed0'],Mind:['#1551a2','#75eafa'],
  Body:['#ac4934','#ffcb69'],Chaos:['#5d35ab','#e195ff'],Order:['#936318','#ffdf74']
}
const stamps={
  Unit:'M0 -35 22 -13 13 21 0 34 -13 21 -22 -13Z M0 -21 -10 -9 0 18 10 -9Z',
  Gear:'M0 -35 30 -18 30 18 0 35 -30 18 -30 -18Z M0 -20 -17 -10 -17 10 0 20 17 10 17 -10Z M0 -11 7 0 0 11 -7 0Z',
  Spell:'M4 -37 -29 5 -6 5 -15 36 29 -9 6 -9 19 -37Z',
  'Champion Unit':'M0 -37 17 -8 35 -24 23 20 0 34 -23 20 -35 -24 -17 -8Z M0 -18 -9 4 0 19 9 4Z',
  Legend:'M0 -36 13 -13 36 -19 23 25 -23 25 -36 -19 -13 -13Z M0 -17 -9 3 0 16 9 3Z',
  Battlefield:'M-40 24 -15 -14 -5 -4 11 -31 40 24Z M-21 14 0 14 -14 -2Z M1 0 25 14 11 -13Z',
  Rune:'M0 -39 31 -4 0 39 -31 -4Z M0 -23 -17 -4 0 21 17 -4Z M0 -12 7 -4 0 8 -7 -4Z',
  Token:'M0 -34 A34 34 0 1 1 0 34 A34 34 0 1 1 0 -34Z M0 -21 -15 0 0 21 15 0Z'
}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const repeat=(count,make)=>Array.from({length:count},(_,i)=>make(i)).join('')
const regularFile=file=>lstatSync(file,{throwIfNoEntry:false})?.isFile()

export function cardLabel(card) {
  const horizontal=card.wide || isTurned(card)
  const w=horizontal?460:330,h=horizontal?330:460
  const theme=printTheme(card)
  const seed=[...(card.setCode||'') + card.code].reduce((n,c)=>(n*97+c.charCodeAt(0))%971,43)
  const [a,b]=palettes[card.domain.split(' · ')[0]]||['#514091','#97e0ff']
  const accent=theme?.shine||b
  const label=printCode(card).replace('*','★')
  const scene=theme?theme.stencil:stamps[card.type]||stamps.Spell
  const secondary=theme?.name||card.domain||card.type
  const spikes=12+seed%8
  const y=horizontal?135:193
  const desc=[card.rarity,card.edition||card.type].join('  ·  ').toUpperCase()
  const body=`<defs>
    <linearGradient id="bg" x2=".66" y2="1"><stop stop-color="${theme?.glow||a}"/><stop offset=".83" stop-color="#10132f"/><stop offset="1" stop-color="#090e21"/></linearGradient>
    <radialGradient id="light"><stop stop-color="${accent}" stop-opacity=".5"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
    <linearGradient id="metal" x1="0" y1="1" x2=".85" y2="0"><stop stop-color="${accent}"/><stop offset=".4" stop-color="#fff9d7"/><stop offset=".68" stop-color="${accent}"/><stop offset="1" stop-color="white"/></linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <g transform="translate(${w/2} ${y}) scale(${horizontal?.74:1})">
    <circle r="183" fill="url(#light)"/>
    <g fill="none" stroke="${accent}">
    ${repeat(12,i=>`<ellipse rx="${152+i*5}" ry="${57+i*5}" transform="rotate(${(seed%100)-50+i*1.9})" stroke-width=".8" opacity=".26"/>`)}
    </g>
    ${repeat(18,i=>`<path d="M0 -4 1 -1 4 0 1 1 0 4 -1 1 -4 0 -1 -1Z" fill="#fff8d5" transform="rotate(${i*137.5+seed}) translate(0 ${104+(seed*3+i*19)%58}) scale(${.28+(i%5)*.16})"/>`)}
    <g transform="rotate(${seed%spikes})" fill="url(#metal)">
      ${repeat(spikes,i=>`<path d="M-7 -82 0 -${i%3?102:123} 7 -82 0 -75Z" transform="rotate(${i*360/spikes})" opacity="${i%3?.49:.97}"/>`)}
    </g>
    <circle r="78" stroke="url(#metal)" stroke-width="2" fill="#111635" opacity=".85"/>
    <circle r="68" stroke="${accent}" stroke-width="1" fill="none" stroke-dasharray="2 4"/>
    <path d="${scene}" transform="scale(${theme?3.85:1.25})" fill="url(#metal)" fill-rule="evenodd"/>
  </g>
  <rect x="9" y="9" width="${w-18}" height="${h-18}" rx="13" stroke="url(#metal)" fill="none" stroke-width="1.6"/>
  <rect x="14" y="14" width="${w-28}" height="${h-28}" rx="10" stroke="#ffffff47" fill="none"/>
  <g fill="white" font-family="Arial, sans-serif" font-weight="bold">
    <text x="26" y="47" font-size="24">#${esc(label)}</text>
    <text x="${w-26}" y="43" text-anchor="end" letter-spacing="2" font-size="11" fill="#fff7e3">BINDER LABEL</text>
    <g text-anchor="middle" transform="translate(${w/2} ${h-95})">
      <text fill="${accent}" font-size="${Math.min(13,(w-48)/(desc.length*.75))}" letter-spacing=".65">${esc(desc)}</text>
      <text y="32" font-size="${Math.min(24,(w-55)/(card.name.length*.62))}">${esc(card.name)}</text>
      <text y="59" fill="${accent}" font-size="${Math.min(15,(w-55)/(secondary.length*.62))}">${esc(secondary)}</text>
    </g>
  </g>`
  // Some landscape cards are stored sideways. Labels have the same orientation.
  const rotate=isTurned(card)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${(rotate?h:w)*2}" height="${(rotate?w:h)*2}" viewBox="0 0 ${rotate?h:w} ${rotate?w:h}">${rotate?`<g transform="translate(0 ${w}) rotate(-90)">${body}</g>`:body}</svg>`
}

export function displayArt(catalog,publicDir,dataDir) {
  const files=new Map(),labels=new Map()
  for (const c of catalog.cards) {
    const route=imageFile(c)
    const local=join(dataDir,'art',route.split('/').at(-1))
    const bundled=join(publicDir,route)
    if (regularFile(local)) files.set(route,local)
    else if (regularFile(bundled)) files.set(route,bundled)
    else labels.set(route,cardLabel(c))
  }
  return {files,labels,info:{
    banner:(!catalog.code || catalog.code==='RAD') && regularFile(join(publicDir,'seraphine.webp')),
    logo:(!catalog.code || catalog.code==='RAD') && regularFile(join(publicDir,'riftbound.webp')),
    count:files.size
  }}
}
