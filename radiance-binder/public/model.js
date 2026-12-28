import { setPacks } from './packs.js'

// Bare codes are kept for installations that still have the original Radiance files.
// A card object always carries the set. Never infer the set from a number.
export function isBase(card) {
  if (typeof card?.base === 'boolean') return card.base
  const code = card?.code ?? card
  return /^[0-9]{3}$/.test(code) && Number(code) >= 1 && Number(code) <= 167
}
export const isTurned = c => c.turned ?? ((!c.setCode || c.setCode === 'RAD') && c.code === '184')
export function imageFile(card) {
  const folder = card.setCode && card.setCode !== 'RAD' ? card.setCode + '/' : ''
  return 'cards/' + folder + (card.code ?? card).replace('*', 's') + '.webp'
}
export const pairCode = id => 'pair-' + id
export const isSpecial = c => Boolean(c.edition || ['Signature','Showcase','Ultimate'].includes(c.rarity))
export const printCode = c => c.printedCode || c.code
const dollars = new Intl.NumberFormat('en-US',{style:'currency', currency:'USD'})
export const usd = cents => cents == null ? 'No price' : dollars.format(cents / 100)

export function quote(card, owned, prices) {
  if (!card.pairs) {
    const finish = owned[card.code] || card.finishes[0]
    const cents = prices[card.id]?.[finish] ?? null
    return { cents, text: usd(cents), finish }
  }
  // Prices are for physical double-sided tokens. A face alone has no standalone price.
  const pairPrices = card.pairs.map(id => prices[id]?.Normal).filter(Number.isInteger)
  const low = Math.min(...pairPrices), high = Math.max(...pairPrices)
  const text = pairPrices.length ? (low === high ? usd(low) : usd(low) + '–' + usd(high)) : 'No price'
  return { cents: null, text, finish: 'Pair' }
}

export function summary(catalog, state, prices) {
  const { owned } = state
  const base = catalog.cards.filter(isBase)
  const collected = catalog.cards.filter(c => owned[c.code])
  const gaps = base.filter(c => !owned[c.code])
  const ranked = []
  let unpriced = 0
  for (const c of collected) {
    if (c.pairs) continue
    const { cents } = quote(c, owned, prices)
    if (cents == null) unpriced++
    else ranked.push({ card: c, cents })
  }
  ranked.sort((a, b) => b.cents - a.cents)
  const pairValues = catalog.pairs.filter(p => owned[pairCode(p.id)]).map(p => prices[p.id]?.Normal)
  const pricedPairs = pairValues.filter(Number.isInteger)
  const tokenCents = pricedPairs.reduce((sum, v) => sum + v, 0)
  unpriced += pairValues.filter(v => v == null).length
  const total = ranked.reduce((sum, r) => sum + r.cents, 0) + tokenCents
  const baseCount = base.length - gaps.length
  const percent = gaps.length === 0 ? 100 : Math.min(99, Math.round(baseCount * 100 / base.length))
  return { baseCount, percent, baseSize: base.length, collected, gaps, total, ranked, unpriced, tokenCents,
    priced:ranked.length+pricedPairs.length, unpricedPairs:pairValues.length-pricedPairs.length }
}

// An empty binder is worth zero. A binder full of unquoted prints has no known value.
export function marketValue({total, priced, unpriced}) {
  if (unpriced && !priced) return '—'
  return usd(total)+(unpriced?'*':'')
}

function normalize(value) {
  return value.normalize('NFKD').toLowerCase().replace(/[^a-z0-9*]/g, '')
}

// Resolve an exact binder ID first, then accept short printed codes such as 4a or T2.
// An exact base number must never select its promos or alternate prints.
export function cardCode(input, setCode = 'RAD') {
  const raw = input.trim().replace(/[★☆]/g,'*')
    .replace(new RegExp('^#?' + setCode + '[\\s#-]+', 'i'), '').replace(/^#/, '').toUpperCase()
  const parts = raw.match(/^([RT]|SP)?(\d{1,3})([A-Z]?(?:\*|S)?(?:-P\d*)?)$/)
  if (!parts) return raw
  const [,prefix = '', digits, suffix] = parts
  const width = prefix === 'SP' ? 1 : prefix ? 2 : 3
  return prefix + String(Number(digits)).padStart(width,'0') + suffix.replace(/S$/, '*')
}

// A printed number is a precise lookup. Names are forgiving about punctuation and spacing.
export function findCards(cards, input) {
  const setCode = cards[0]?.setCode || 'RAD'
  const cleaned = input.trim().split('/')[0]
  const exact = cardCode(cleaned, setCode)
  const match = cards.find(c => c.code.toUpperCase() === exact)
  if (match) return [match]
  if (/^(?:[RT]|SP)?\d+[A-Z]?\*?$/.test(exact)) return []
  const q = normalize(cleaned.replace(/[★☆]/g, '*'))
  if (!q) return []
  if (['special','specials','showcase','showcases'].includes(q)) return cards.filter(isSpecial)
  if (['alternate','altart','alternateart','alt'].includes(q)) return cards.filter(c=>c.code.endsWith('a') || c.code.startsWith('SP'))
  if (['signed','signature','signatures'].includes(q)) return cards.filter(c=>c.rarity==='Signature')
  return cards.filter(c => normalize(c.name).includes(q) || normalize(c.code).startsWith(q) ||
    normalize(c.edition||'').includes(q) || normalize(c.series||'').includes(q) ||
    normalize(c.type) === q || normalize(c.rarity) === q)
}

// One random English Radiance booster. Estimate the chance of at least one
// matching print, counting standard and foil together for the same number.
export function packModel(catalog) {
  if (catalog.code && catalog.code !== 'RAD') return setPacks(catalog)
  const group = c => {
    if (c.type === 'Rune') return c.code.endsWith('a') ? 'AltRune' : 'Rune'
    if (c.rarity === 'Showcase') return /^\d+$/.test(c.code) ? 'Over' : 'Alt'
    return c.rarity
  }
  const size = {}, signed = new Set(), pool={}
  for (const c of catalog.cards) {
    if (c.edition) continue
    const key = group(c)
    ;(pool[key]??=[]).push(c)
    size[key] = (size[key] || 0) + 1
    if (key === 'Signature') signed.add(c.code.slice(0,-1))
  }

  // TCGtalk's Radiance opening sample. Give the two rare slots equal
  // independent Epic chances calibrated to ~27% of packs with any Epic.
  const epic = 1 - Math.sqrt(1 - .27)
  const alt = 16/168, over = 4/330, altRune = 6/168
  const ultimate = .00025 // Riot's published print-run average
  const ordinaryRune = (1 - altRune) * 58.6/(58.6 + 37.6)
  const token = 1 - altRune - ordinaryRune

  // No repeat in the seven ordinary commons or the three ordinary uncommons.
  function miss(pool, targets, draws) {
    if (pool - targets < draws) return 0
    let p = 1
    for (let i=0;i<draws;i++) p *= 1 - targets/(pool-i)
    return p
  }

  function any(cards) {
    const counts = {}, seen = new Set(), pairs = new Set()
    let overWeight = 0
    for (const c of cards) {
      if (c.edition) continue
      if (seen.has(c.code)) continue
      seen.add(c.code)
      const key = group(c)
      counts[key] = (counts[key] || 0) + 1
      // Origins' signature ratio is a proxy only for eligible overnumbers.
      if (key === 'Signature') overWeight += .1
      if (key === 'Over') overWeight += signed.has(c.code) ? .9 : 1
      if (key === 'Token') for (const id of c.pairs) pairs.add(id)
    }
    const share = key => (counts[key] || 0)/size[key]
    const commonMiss = miss(size.Common,counts.Common || 0,7)
    const uncommonMiss = miss(size.Uncommon,counts.Uncommon || 0,3)
    // The foil distribution and ordinary rune/token ratio use an earlier
    // Vendetta opening sample. Rare includes Legends. No foil-slot Epic seen.
    const foilHit = .541*share('Common') + .286*share('Uncommon') + .173*share('Rare')
    const rareHit = (1-epic)*share('Rare') + epic*share('Epic')
    const flexHit = (1-epic-alt-over-ultimate)*share('Rare') + epic*share('Epic') +
      alt*share('Alt') + over*overWeight/size.Over + ultimate*share('Ultimate')
    const lastHit = ordinaryRune*share('Rune') + altRune*share('AltRune') +
      token*pairs.size/catalog.pairs.length
    const noHit = commonMiss * uncommonMiss * (1-foilHit) * (1-rareHit) * (1-flexHit) * (1-lastHit)
    return Math.max(0, Math.min(1, 1-noHit))
  }
  // The unboosted simulator draws from the same slots the displayed estimates model.
  // The simulator gets a read-only snapshot. It has no collection write callback.
  function open(owned,boosted=true,recent=[],rng=Math.random) {
    const pick=list=>list[Math.floor(rng()*list.length)]
    const pull=(card,finish=card.finishes[0])=>({card,finish})
    const several=(list,n)=> {
      const copy=list.slice()
      return Array.from({length:n},()=>pull(copy.splice(Math.floor(rng()*copy.length),1)[0]))
    }
    const commons=several(pool.Common,7)
    const uncommons=several(pool.Uncommon,3)
    const f=rng()
    let foil=pull(pick(f<.541?pool.Common:f<.827?pool.Uncommon:pool.Rare),'Foil')
    let normal=pull(pick(rng()<epic?pool.Epic:pool.Rare))
    const sub=rng()
    let last
    if (sub < (boosted?.18:altRune)) last=pull(pick(pool.AltRune))
    else if (sub < altRune+ordinaryRune) last=pull(pick(pool.Rune))
    else {
      const pair=pick(catalog.pairs)
      const faces=pair.faces.map(key=>pool.Token.find(c=>c.code===key))
      last={...pull(faces[0]),back:faces[1],pair}
    }
    let finale
    if (boosted) {
      const unowned=list=>list.filter(c=>!owned[c.code])
      const varied=list=>{
        const newOnes=unowned(list)
        const fresh=newOnes.length?newOnes:list
        const unseen=fresh.filter(c=>!recent.includes(c.code))
        return pick(unseen.length?unseen:fresh)
      }
      // One of the missing base cards is guaranteed while there are gaps.
      const gaps=unowned([...pool.Common,...pool.Uncommon,...pool.Rare,...pool.Epic])
      if (gaps.length) {
        const missing=varied(gaps)
        if (['Rare','Epic'].includes(missing.rarity)) normal=pull(missing)
        else foil=pull(missing,'Foil')
      }
      const options=[...pool.Alt,...pool.Over,...pool.Signature,...pool.Ultimate]
      const fresh=unowned(options)
      const candidates=fresh.length?fresh:options
      const tier=pick(['Alt','Alt','Alt','Over','Over','Over','Signature','Signature','Signature','Ultimate'])
      const choices=candidates.filter(c=>group(c)===tier && !recent.includes(c.code))
      finale=pull(varied(choices.length?choices:candidates))
    } else {
      const r=rng()
      if (r<ultimate) finale=pull(pick(pool.Ultimate))
      else if (r<ultimate+over) {
        const c=pick(pool.Over)
        finale=pull(signed.has(c.code) && rng()<.1 ? pool.Signature.find(s=>s.code===c.code+'*') : c)
      } else finale=pull(pick(r<ultimate+over+alt ? pool.Alt :
        r<ultimate+over+alt+epic ? pool.Epic : pool.Rare))
    }
    return [...commons,...uncommons,last,foil,normal,finale]
  }
  return { available:true, chance:card => any([card]), any, open }
}
