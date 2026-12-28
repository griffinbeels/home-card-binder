// The foil column counts Common, Uncommon, Rare (including Legends), Epic.
// The last column counts regular Rune, Token, alternate Rune. The source links
// below go in the same odds panel as the estimates they support.
const origins = {
  name: 'Riot Games · Origins rarities and pack contents',
  url: 'https://playriftbound.com/en-us/news/announcements/collectability-in-riftbound-origins/'
}
const openings = {
  name: 'One collector’s pack counts by set',
  url: 'https://www.reddit.com/r/riftboundtcg/comments/1vyjcbx/i_opened_many_boxes_of_riftbound_so_you_didnt/'
}
const originsEpic = 1 - Math.sqrt(1 - .25) // At least one Epic in about 1 in 4 packs.
const sets = {
  OGN: {
    source: origins,
    foil: [54, 24, 22, 0], last: [111, 79, 10],
    firstEpic: originsEpic, secondEpic: originsEpic, alt: 2/24, over: 1/72,
    note: 'Riot says about 1 in 4 Origins packs has an Epic. We use about 2 alternate arts per box of 24 packs and 1 overnumbered card per 3 boxes.'
  },
  SFD: {
    source: {
      name: 'UVS Games · Spiritforged booster contents',
      url: 'https://uvsgames.com/wp-content/uploads/2025/09/Riftbound_Spiritforged_Sell_Sheets__Aug_8_.pdf#page=1'
    },
    foil: [51.8, 28.3, 19.5, .4], last: [165, 76, 10],
    firstEpic: .012, secondEpic: .251, alt: 19/251, over: 4/251,
    note: 'The sample included 67 Epics, 19 alternate arts and 4 overnumbered cards. One of those Epics came from the foil slot.'
  },
  UNL: {
    source: {
      name: 'Riot Games · Unleashed booster contents',
      url: 'https://playriftbound.com/en-us/news/announcements/the-unleashed-overview/'
    },
    foil: [54.3, 29.3, 16.4, 0], last: [154, 320, 14],
    firstEpic: 0, secondEpic: .25, alt: 41/488, over: 11/488,
    // Riot publishes only an upper bound. The model uses the midpoint.
    ultimate: .0005,
    note: 'Riot says fewer than 1 in 1,000 packs has Ultimate Baron Nashor. We use 1 in 2,000 for practice and estimates. The real rate is unknown.'
  },
  VEN: {
    source: {
      name: 'Riot Games · Vendetta booster contents',
      url: 'https://playriftbound.com/en-us/news/announcements/the-vendetta-overview/'
    },
    foil: [54.1, 28.6, 17.3, 0], last: [352, 226, 23],
    firstEpic: 0, secondEpic: 160/601, alt: 52/601, over: 7/601,
    note: 'Riot says Crystal Rose cards have the same odds as other alternate arts. Cards numbered SP1 to SP6 share that group.'
  }
}

function group(card) {
  if (card.type === 'Rune') return card.code.endsWith('a') ? 'AltRune' : 'Rune'
  if (card.type === 'Token') return 'Token'
  if (card.rarity === 'Showcase') return /^\d+$/.test(card.code) ? 'Over' : 'Alt'
  return card.rarity
}

const pull = (card, finish = card.finishes[0]) => ({ card, finish })
const pick = (list, rng) => list[Math.floor(rng() * list.length)]
const matches = (item, codes) => codes.has(item.card.code) || (item.back && codes.has(item.back.code))

// Both the preview odds and the random draw use this same list of physical
// cards. Two matching faces on one token still count as a single hit.
function slot(...groups) {
  const choices = []
  let total = 0
  for (const [weight, items] of groups) {
    if (!weight || !items.length) continue
    total += weight
    for (const item of items) choices.push({ weight: weight/items.length, item })
  }
  return {
    draw(rng) {
      let value = rng() * total
      for (const { weight, item } of choices) {
        value -= weight
        if (value < 0) return { ...item }
      }
      return { ...choices.at(-1).item } // Rounding near the upper end.
    },
    miss(codes) {
      let hit = 0
      for (const { weight, item } of choices) if (matches(item, codes)) hit += weight
      return Math.max(0, 1 - hit/total)
    }
  }
}

// Ordinary Commons and Uncommons are drawn without repeating a number.
// The separate foil slot can still repeat a number in another finish.
function distinct(cards, count) {
  return {
    draw(rng) {
      const left = [...cards]
      return Array.from({ length: count }, () => pull(left.splice(Math.floor(rng() * left.length), 1)[0]))
    },
    miss(codes) {
      const hits = cards.filter(c => codes.has(c.code)).length
      if (cards.length - hits < count) return 0
      let p = 1
      for (let i = 0; i < count; i++) p *= 1 - hits/(cards.length - i)
      return p
    }
  }
}

function unavailable() {
  return {
    available: false, chance: () => 0, any: () => 0, open: () => [], limit: () => null,
    details: ['This set has no practice booster or pack odds.'], sources: []
  }
}

export function setPacks(catalog) {
  if (!Object.hasOwn(sets, catalog.code)) return unavailable()
  const rates = sets[catalog.code]
  const cards = catalog.cards.filter(c => !c.edition && c.booster !== false)
  const pool = {}
  for (const card of cards) (pool[group(card)] ??= []).push(card)
  if (!(pool.Common?.length >= 7 && pool.Uncommon?.length >= 3 && pool.Rare?.length &&
        pool.Epic?.length && pool.Rune?.length && pool.Over?.length)) return unavailable()

  const tokens = pool.Token || []
  const tokenItems = tokens.filter(c => !c.pairs?.length).map(c => pull(c))
  for (const pair of catalog.pairs || []) {
    const [front, back] = pair.faces.map(code => tokens.find(c => c.code === code))
    if (front && back) tokenItems.push({ ...pull(front), back, pair })
  }
  const foils = key => (pool[key] || []).filter(c => c.finishes.includes('Foil')).map(c => pull(c, 'Foil'))
  const rare = foils('Rare'), epic = foils('Epic')
  const commons = distinct(pool.Common, 7), uncommons = distinct(pool.Uncommon, 3)
  const last = slot([rates.last[0], pool.Rune.map(c => pull(c))], [rates.last[1], tokenItems],
                    [rates.last[2], foils('AltRune')])
  const foil = slot([rates.foil[0], foils('Common')], [rates.foil[1], foils('Uncommon')],
                    [rates.foil[2], rare], [rates.foil[3], epic])
  const first = slot([1 - rates.firstEpic, rare], [rates.firstEpic, epic])

  // Start from equally likely numbers, then split only the ones that
  // actually have a signed printing. A signed card never adds a new number.
  const signed = new Map(foils('Signature').map(p => [p.card.code.slice(0, -1), p]))
  const over = []
  for (const item of foils('Over')) {
    const signature = signed.get(item.card.code)
    const odds = rates.over / pool.Over.length
    if (signature) over.push([odds * .1, [signature]])
    over.push([odds * (signature ? .9 : 1), [item]])
  }
  const ultimate = rates.ultimate || 0
  const second = slot([1 - rates.secondEpic - rates.alt - rates.over - ultimate, rare],
    [rates.secondEpic, epic], [rates.alt, foils('Alt')], ...over, [ultimate, foils('Ultimate')])
  const slots = [commons, uncommons, last, foil, first, second]
  const specials = cards.filter(c => ['Alt', 'Over', 'Signature', 'Ultimate'].includes(group(c)))
  const base = cards.filter(c => c.base)

  function any(targets) {
    const codes = new Set(targets.filter(c => !c.edition && c.booster !== false).map(c => c.code))
    const miss = slots.reduce((probability, s) => probability * s.miss(codes), 1)
    return Math.max(0, Math.min(1, 1 - miss))
  }

  function open(owned = {}, boosted = true, recent = [], rng = Math.random) {
    const pack = slots.flatMap(s => s.draw(rng))
    if (boosted) {
      const varied = list => {
        const unseen = list.filter(c => !recent.includes(c.code))
        return pick(unseen.length ? unseen : list, rng)
      }
      const missing = c => !owned[c.code]
      const gaps = base.filter(missing)
      const target = gaps.length ? varied(gaps) : null
      const chase = specials.filter(missing)
      const runes = (pool.AltRune || []).filter(missing)
      // Origins counts six Runes and four Tokens in its numbered set.
      if (target?.type === 'Token') {
        const codes = new Set([target.code])
        pack[10] = { ...pick(tokenItems.filter(p => matches(p, codes)), rng) }
      } else if (target?.type === 'Rune') {
        pack[10] = pull(target)
      } else {
        if (!chase.length && runes.length) pack[10] = pull(varied(runes))
        if (target) {
          const slot = ['Common', 'Uncommon'].includes(target.rarity) ? 11 : 12
          pack[slot] = pull(target, 'Foil')
        }
      }
      pack[13] = pull(varied(chase.length ? chase : specials), 'Foil')
    } else if (pack[12].card.rarity === 'Epic' && pack[13].card.rarity === 'Rare') {
      // Save the better of the two pulls for the reveal.
      ;[pack[12], pack[13]] = [pack[13], pack[12]]
    }
    return pack
  }

  const count = rates.last.reduce((sum, n) => sum + n, 0)
  const details = [
    'An English pack has 7 Commons, 3 Uncommons, 1 foil, 2 Rares or better, and 1 Rune or Token. We draw different Commons and Uncommons. A foil can repeat a number.',
    `One collector opened ${count} packs of this set. We use their counts for each slot where Riot gives no odds. A small sample can miss very rare pulls.`,
    rates.note,
    'We assume each slot is independent. We give cards in each group equal odds and count both finishes together. A listed Token pair is one pull. Either face can fill a gap.',
    'Some cards above the main set number can be signed. For those cards, we use the Origins estimate of 1 signed copy in 10. Boosted packs ignore these odds.'
  ]
  return {
    available: true, chance: card => any([card]), any, open, details,
    limit: card => ultimate && pool.Ultimate?.some(c => c.code === card.code) ? .001 : null,
    sources: [...new Set([rates.source, origins, openings])]
  }
}
