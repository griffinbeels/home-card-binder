import { readFileSync, existsSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { writeJSON } from './collection.mjs'
import { userAgent } from './network.mjs'

const DAY = 86_400_000
const ROOT = 'https://tcgcsv.com/'
// A day of switches across every device shares a single timestamp request
// and one download per group. Pace the requests even on simultaneous opens.
const responses = new Map()
let queue = Promise.resolve()
function daily(path,read) {
  const cached = responses.get(path)
  if (cached?.until > Date.now()) return cached.value
  const value = queue.then(() => request(path)).then(read)
  const entry={ until:Date.now()+DAY, value }
  responses.set(path,entry)
  // A host that starts without internet can retry just the failed requests.
  queue = value.catch(() => {entry.until=Date.now()+15*60000}).then(() => delay(300))
  return value
}

async function request(path) {
  const response = await fetch(ROOT + path, {
    headers: { 'User-Agent': userAgent }, signal: AbortSignal.timeout(12000)
  })
  if (!response.ok) throw new Error('Price source unavailable (' + response.status + ')')
  return response
}

// Public source contains checklist IDs. Prices are fetched once by the host
// and stored only in its private data folder. No collection is sent with a request.
export function emptyMarket(catalog) {
  const prices={}
  for (const c of catalog.cards) {
    if (c.id) prices[c.id]=Object.fromEntries(c.finishes.map(f=>[f,null]))
  }
  for (const pair of catalog.pairs) prices[pair.id]={Normal:null}
  return {asOf:null,prices}
}

function readMarket(catalog,file) {
  const initial=emptyMarket(catalog)
  if (!existsSync(file)) return initial
  try {
    const stored=JSON.parse(readFileSync(file,'utf8'))
    if (!Number.isFinite(Date.parse(stored.asOf)) || !stored.prices) throw new Error()
    for (const [id,finishes] of Object.entries(initial.prices)) {
      for (const key of Object.keys(finishes)) {
        const price=stored.prices[id]?.[key]
        if (Number.isSafeInteger(price) && price>=0) finishes[key]=price
      }
    }
    initial.asOf=stored.asOf
  } catch { console.warn('Could not read saved prices. Waiting for an update.') }
  return initial
}

// The catalog maps the exact printing to a TCGplayer product ID. Foil and normal never substitute.
export function mapMarket(original, rows, asOf) {
  const prices = {}
  for (const [id, finishes] of Object.entries(original.prices)) {
    prices[id] = Object.fromEntries(Object.keys(finishes).map(k => [k, null]))
  }
  for (const { productId, subTypeName, marketPrice } of rows) {
    if (!Object.hasOwn(prices, productId) || !Object.hasOwn(prices[productId], subTypeName)) continue
    if (marketPrice !== null && (!Number.isFinite(marketPrice) || marketPrice < 0)) continue
    prices[productId][subTypeName] = marketPrice == null ? null : Math.round(marketPrice * 100)
  }
  // Some promos have no quote at all. Count only lost coverage and keep
  // individual unknown prices null, including for newly listed products.
  const priced = table => Object.values(table).filter(row => Object.values(row).some(Number.isInteger)).length
  if (!priced(prices) || priced(prices) < priced(original.prices) * .95) throw new Error('Incomplete price data')
  return { asOf, prices }
}

export function openMarket(file, catalog, groups, publish) {
  let data = readMarket(catalog,file)
  let nextCheck = data.asOf ? Date.parse(data.asOf)+DAY : 0
  async function check() {
    if (Date.now() < nextCheck) return
    nextCheck = Date.now() + DAY
    try {
      // TCGCSV updates once daily. Never ask it for the binder contents or send any user data.
      const timestamp = (await daily('last-updated.txt',r=>r.text())).trim()
      const stamp = Date.parse(timestamp)
      if (!Number.isFinite(stamp) || stamp > Date.now() + 300000) throw new Error('Unexpected source date')
      if (data.asOf && stamp <= Date.parse(data.asOf)) return
      const rows=[]
      for (const group of groups) {
        const result=await daily(`tcgplayer/89/${group}/prices`,r=>r.json())
        if (!result.success || !Array.isArray(result.results) || !result.results.length) throw new Error('Price file unavailable')
        rows.push(...result.results)
      }
      const latest = mapMarket(data,rows,new Date(stamp).toISOString())
      writeJSON(file, latest)
      data = latest
      publish(data)
    } catch (error) {
      nextCheck = Date.now()+30*60000
      console.warn('Price updates unavailable. Keeping any saved prices.',error.message)
    }
  }
  return { get data() { return data }, check }
}
