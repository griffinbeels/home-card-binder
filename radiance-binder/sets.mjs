// The catalog is read-only. Collection files and market caches live in a
// separate directory for every set, even when two slots have the same code.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isBase, isTurned } from './public/model.js'

const definitions = [
  ['RAD','Radiance','2026-10-23',167, [24819,24343,24528,24901]],
  ['VEN','Vendetta','2026-07-31',166, [24698,24343,24528,24552]],
  ['UNL','Unleashed','2026-05-08',219, [24560,24528,24552,24343]],
  ['SFD','Spiritforged','2026-02-13',221, [24519,24528,24552]],
  ['OGN','Origins','2025-10-31',298, [24344,24439,24343,24528,24552,24977]],
  ['OGS','Proving Grounds','2025-10-31',24, [24439,24528], 'starter'],
  ['PRM','Promos & bundles',null,null, [24977,24343], 'promos']
]

// Preserve the original save, images, invitation and all in-flight RAD clients.
export const setFolder = (root,code) => code === 'RAD' ? root : join(root,'sets',code)
export const sets = definitions.map(([code,name,releasedAt,size,groups,kind='booster']) => {
  const source = setFolder(import.meta.dirname,code)
  const {cards,pairs} = JSON.parse(readFileSync(join(source,'catalog.json'),'utf8'))
  for (const card of cards) {
    card.setCode = code
    card.base = card.base ?? (code==='RAD' ? isBase(card) : /^\d{3}$/.test(card.code) && Number(card.code)<=size)
    card.turned = isTurned(card)
    card.booster ??= kind==='booster' && !card.edition
  }
  const baseSize = cards.filter(isBase).length
  if (!baseSize || (size && size!==baseSize)) throw new Error('Unexpected set size for ' + code)
  const info = {code,name,releasedAt,baseSize,kind,count:cards.length}
  return {info,catalog:{...info,cards,pairs},groups}
})
