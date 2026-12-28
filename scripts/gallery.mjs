// Maintainer utility. A release pins public asset identifiers so each new host
// can request an image immediately, without fetching a multi-megabyte catalog.
import { readFileSync, writeFileSync } from 'node:fs'
import { sets } from '../radiance-binder/sets.mjs'

const file = new URL('../radiance-binder/gallery-images.json', import.meta.url)
const gallery = 'https://content.publishing.riotgames.com/publishing-content/v2.0/public/channel/riftbound_website/list/riftbound_gallery_cards?locale=en_US&from=0&limit=2500'
const response = await fetch(gallery, { redirect:'error', signal:AbortSignal.timeout(30000) })
if (!response.ok) throw new Error('Gallery unavailable (' + response.status + ')')
const {data,metadata} = await response.json()
if (metadata?.channelMachineName !== 'riftbound_website' || metadata.totalPages !== 1 || !data.length) {
  throw new Error('Unexpected gallery response. Check the API or pagination before updating.')
}
const previous = JSON.parse(readFileSync(file,'utf8'))
const normalize = text => text.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'')
const result = {}
let count = 0
for (const {catalog} of sets) {
  const codes = new Map(catalog.cards.filter(c=>!c.edition).map(c=>[c.code,c]))
  const images = {}
  for (const row of data) {
    if (row.set.value.id !== catalog.code) continue
    const [prefix,number] = row.publicCode.split('/')[0].split('-')
    if (prefix!==catalog.code || !codes.has(number)) continue
    const card = codes.get(number)
    const match = row.cardImage?.url?.match(/^https:\/\/cmsassets\.rgpub\.io\/sanity\/images\/dsfx7636\/game_data_live\/([a-f0-9]{40}-(\d+)x(\d+))\.png(?:\?.*)?$/)
    if (!match || images[number] || !normalize(row.name) || !normalize(card.name).includes(normalize(row.name)) ||
        Boolean(card.wide)!==(Number(match[2])>Number(match[3]))) {
      throw new Error('Check the print and orientation for ' + row.publicCode)
    }
    images[number] = match[1]
  }
  for (const key of Object.keys(previous[catalog.code]||{})) {
    if (!images[key]) throw new Error('Missing existing image for '+catalog.code+'-'+key)
  }
  const keys = [...codes.keys()].filter(k=>images[k])
  if (keys.length) result[catalog.code] = Object.fromEntries(keys.map(k=>[k,images[k]]))
  count += keys.length
}
writeFileSync(file,JSON.stringify(result,null,2)+'\n')
console.log('Updated '+count+' gallery references. Review the diff, including supplemental prints.')
