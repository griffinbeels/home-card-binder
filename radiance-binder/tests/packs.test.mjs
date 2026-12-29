import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setPacks } from '../public/packs.js'
import { sets } from '../sets.mjs'

const catalog = code => sets.find(({info}) => info.code === code).catalog
const near = (value, expected, tolerance = 1e-12) =>
  assert.ok(Math.abs(value - expected) < tolerance, `${value} vs ${expected}`)
const seeded = seed => () => {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
const isSpecial = c => c.type !== 'Rune' && ['Showcase', 'Signature', 'Ultimate'].includes(c.rarity)
const eligible = c => !c.edition && c.booster !== false

test('fixed products and unknown or future sets have no pack', () => {
  for (const data of [catalog('OGS'), { ...catalog('OGN'), code: 'FUT' }]) {
    const packs = setPacks(data)
    assert.equal(packs.available, false)
    assert.deepEqual(packs.open(), [])
    assert.equal(packs.any(data.cards), 0)
    assert.equal(packs.chance(data.cards[0]), 0)
  }
})

test('Origins follows the box averages and puts numbered Runes and Tokens in their own slot', () => {
  const data = catalog('OGN')
  const { chance, any } = setPacks(data)
  const cards = data.cards.filter(eligible)
  const odds = code => chance(cards.find(c => c.code === code))
  near(odds('001'), 1 - (1 - 7/78) * (1 - .54/78))
  near(odds('007'), 111/200/6)
  near(odds('007a'), 10/200/6)
  near(odds('271'), 79/200/4)
  near(odds('027a'), 2/24/24)
  near(odds('299') + odds('299*'), 1/72/12)
  near(odds('299*'), 1/72/12/10)
  near(any(cards.filter(c => c.rarity === 'Epic')), .25)
})

test('paired faces count once, unsigned numbers retain full odds, and special groups differ by set', () => {
  const odds = (code, ...numbers) => {
    const data = catalog(code)
    return setPacks(data).any(numbers.map(n => data.cards.find(c => c.code === n)))
  }
  near(odds('SFD', 'T01', 'T03'), 76/251 * 3/4)
  near(odds('SFD', 'T01', 'BUFF'), 76/251)
  near(odds('SFD', '222'), 4/251/30)
  near(odds('SFD', '223', '223*'), odds('SFD', '222'))
  near(odds('UNL', 'T01', 'T05'), odds('UNL', 'T05'))
  near(odds('VEN', 'SP1'), odds('VEN', '019a'))
  near(odds('VEN', 'SP6'), 52/601/24)
  const data = catalog('UNL')
  const packs = setPacks(data)
  const baron = data.cards.find(c => c.code === '238')
  near(packs.limit({ ...baron }), .001)
  assert.ok(packs.chance(baron) > 0 && packs.chance(baron) < packs.limit(baron))
  assert.equal(packs.limit(data.cards[0]), null)
})

// Radiance has its own pack model and tests in odds.test.mjs.
for (const {catalog:data} of sets) {
  if (data.kind !== 'booster' || data.code === 'RAD') continue
  const {code} = data
  const packs = setPacks(data)
  const cards = data.cards.filter(eligible)
  const base = cards.filter(c => c.base)
  const complete = Object.freeze(Object.fromEntries(cards.map(c => [c.code, c.finishes[0]])))

  test(`${code} has odds for all pack prints and excludes bonus cards`, () => {
    assert.ok(packs.available)
    assert.ok(packs.sources.length >= 2)
    assert.ok(packs.details.every(d => typeof d === 'string' && d.length))
    assert.equal(packs.any(base), 1)
    assert.equal(packs.any([]), 0)
    for (const c of data.cards) {
      const odds = packs.chance(c)
      if (eligible(c)) assert.ok(odds > 0 && odds < 1, c.code)
      else assert.equal(odds, 0, c.code)
      near(packs.any([c, c]), odds)
    }
  })

  test(`${code} practice pursues each last gap and an unowned special without editing the binder`, () => {
    const rng = seeded(751)
    const special = cards.find(isSpecial)
    for (const target of base) {
      const owned = { ...complete }
      delete owned[target.code]
      delete owned[special.code]
      const pack = packs.open(Object.freeze(owned), true, [target.code, special.code], rng)
      assert.equal(pack.length, 14)
      assert.ok(pack.some(p => p.card === target || p.back === target), target.code)
      assert.equal(pack.at(-1).card, special)
    }
    const full = packs.open(complete, true, [special.code], rng)
    assert.equal(full.length, 14)
    assert.ok(isSpecial(full[13].card))
    assert.notEqual(full[13].card, special)
    const rune = cards.find(c => c.type === 'Rune' && c.code.endsWith('a'))
    const lastRune = { ...complete }
    delete lastRune[rune.code]
    assert.equal(packs.open(lastRune, true, [], rng)[10].card, rune)
  })

  test(`${code} seeded ordinary packs use real slots and agree with the displayed odds`, () => {
    const rng = seeded(932)
    const pool = new Set(cards)
    const checks = [
      cards.filter(c => c.rarity === 'Epic'), cards.filter(isSpecial),
      cards.filter(c => c.type === 'Token'), base.slice(0, 3)
    ].map(group => ({ expected: packs.any(group), group: new Set(group), hits: 0 }))
    const trials = 6000
    for (let i = 0; i < trials; i++) {
      const pack = packs.open(complete, false, [], rng)
      assert.equal(pack.length, 14)
      assert.equal(new Set(pack.slice(0, 10).map(p => p.card.code)).size, 10)
      assert.ok(pack.slice(0, 7).every(p => p.card.rarity === 'Common' && p.finish === 'Normal'))
      assert.ok(pack.slice(7, 10).every(p => p.card.rarity === 'Uncommon' && p.finish === 'Normal'))
      assert.ok(['Rune', 'Token'].includes(pack[10].card.type))
      assert.ok(pack.slice(11).every(p => p.finish === 'Foil'))
      assert.ok(pack.filter(p => p.card.rarity === 'Ultimate').length <= 1)
      for (const p of pack) {
        assert.ok(pool.has(p.card) && p.card.finishes.includes(p.finish))
        if (p.pair) assert.deepEqual(p.pair.faces, [p.card.code, p.back.code])
      }
      for (const check of checks) {
        if (pack.some(p => check.group.has(p.card) || check.group.has(p.back))) check.hits++
      }
    }
    for (const { expected, hits } of checks) near(hits/trials, expected, .025)
  })
}
