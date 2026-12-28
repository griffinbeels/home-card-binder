import assert from 'node:assert/strict'
import { test } from 'node:test'
import catalog from '../catalog.json' with { type: 'json' }
import { packModel } from '../public/model.js'

const { chance, any, open } = packModel(catalog)
const eligible = catalog.cards.filter(c => !c.edition)
const bonus = catalog.cards.filter(c => c.edition)
const base = eligible.filter(c => Number(c.code) <= 167)
const byCode = new Map(catalog.cards.map(c => [c.code,c]))
const initial = Object.freeze(Object.fromEntries(base.filter((_,i)=>i%8!==0).map(c=>[c.code,c.finishes[0]])))
const complete = Object.freeze(Object.fromEntries(catalog.cards.map(c => [c.code,c.finishes[0]])))
const missing = base.filter(c => !initial[c.code])
const special = eligible.filter(c => c.type !== 'Rune' && ['Showcase','Signature','Ultimate'].includes(c.rarity))
const near = (actual,expected) => assert.ok(Math.abs(actual - expected) < 1e-12, actual + ' vs ' + expected)
const pick = code => chance(byCode.get(code))

function seeded(seed) {
  return () => {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0
    return seed / 4294967358
  }
}

test('only 241 of the 358 binder slots can appear in an English pack', () => {
  assert.equal(byCode.size,358)
  assert.equal(eligible.length,241)
  assert.equal(base.length,167)
  assert.equal(bonus.length,117)
  for (const c of bonus) assert.equal(chance(c),0,c.code)
  for (const c of eligible) {
    assert.ok(chance(c) > 0 && chance(c) < 1,c.code)
    near(any([c,c,...bonus]),chance(c))
  }
  assert.equal(any([]),0)
  assert.equal(any(bonus),0)
  assert.equal(any(base),1)
  assert.equal(any(catalog.cards),1)
  const withoutPromos = packModel({cards:eligible,pairs:catalog.pairs})
  for (const c of eligible) near(withoutPromos.chance(c),chance(c))
})

test('one-pack estimates count alternate art and signatures separately and either base finish once', () => {
  near(pick('001'),1 - (41/48) * (1 - .541/48))
  near(pick('157'),1 - (43/46) * (1 - .286/46))
  near(any(['157','158','159'].map(code => byCode.get(code))),
    1 - (43*42*41)/(46*45*44) * (1 - .286*3/46))
  near(any(base.filter(c => c.rarity === 'Epic')),.27)
  near(pick('184'),1/4000)
  near(pick('SP5'),pick('042a'))
  near(pick('042a'),16/168/23)
  near(any(eligible.filter(c => /^1(?:6[89]|7\d|8[0-3])\*?$/.test(c.code))),4/330)
  near(pick('177'),4/330/16)
  near(pick('180'),9*pick('180*'))
  near(pick('180') + pick('180*'),pick('177'))
  near(pick('R02a'),1/168)
  assert.equal(missing.length,21)
  assert(any(missing) > any(missing.slice(1)))
})

test('a two-sided token occupies one slot and can match either face', () => {
  near(any(eligible.filter(c => ['Token','Rune'].includes(c.type))),1)
  near(pick('T07'),3*pick('T01'))
  near(any([byCode.get('T01'),byCode.get('T02')]),pick('T02'))
  const observed = new Set()
  const rng = seeded(213)
  for (let i=0;i<500;i++) {
    const slot = open(initial,false,[],rng)[10]
    if (slot.card.type === 'Rune') {
      assert.equal(slot.back,undefined)
      continue
    }
    assert.equal(slot.card.type,'Token')
    const pair = catalog.pairs.find(p => p.id === slot.pair.id)
    assert.deepEqual([slot.card.code,slot.back.code],pair.faces)
    observed.add(pair.id)
  }
  assert.equal(observed.size,6)
})

test('both modes deal fourteen legal game cards without changing the binder or recent pulls', () => {
  const before = structuredClone(catalog)
  const recent = Object.freeze(['001','171','042a'])
  const original = structuredClone(initial)
  const rng = seeded(4242)
  for (const boosted of [false,true]) {
    for (const owned of [Object.freeze({}),initial,complete]) {
      for (let i=0;i<100;i++) {
        const pack = open(owned,boosted,recent,rng)
        assert.equal(pack.length,14)
        for (const {card,finish,back} of pack) {
          assert.ok(!card.edition && card.finishes.includes(finish),card.code)
          assert.ok(!back?.edition)
        }
        assert.equal(new Set(pack.slice(0,10).map(p => p.card.code)).size,10)
        assert.ok(pack.slice(0,7).every(p => p.card.rarity === 'Common' && p.finish === 'Normal'))
        assert.ok(pack.slice(7,10).every(p => p.card.rarity === 'Uncommon' && p.finish === 'Normal'))
        assert.ok(['Token','Rune'].includes(pack[10].card.type))
        assert.ok(pack.slice(11).every(p => p.finish === 'Foil'))
        assert.ok(['Rare','Epic'].includes(pack[12].card.rarity))
        if (boosted) assert.ok(special.some(c => c.code === pack[13].card.code))
      }
    }
  }
  assert.deepEqual(catalog,before)
  assert.deepEqual(initial,original)
  assert.deepEqual(recent,['001','171','042a'])
})

test('boost always finds the last missing base number and prioritizes unowned finale prints', () => {
  const rng = seeded(167)
  for (const gap of base) {
    const owned = {...complete}
    delete owned[gap.code]
    const pack = open(owned,true,[gap.code],rng)
    assert.ok(pack.some(p => p.card.code === gap.code),gap.code)
  }
  for (const prize of special) {
    const owned = {...complete}
    delete owned[prize.code]
    assert.equal(open(owned,true,[prize.code],rng).at(-1).card.code,prize.code)
  }
  const recent = special.map(c => c.code).filter(code => code !== '184')
  assert.equal(open(complete,true,recent,rng).at(-1).card.code,'184')
  assert.equal(open(complete,true,[...recent,'184'],rng).length,14)
})

test('seeded ordinary packs follow the displayed per-pack rates without a guaranteed gap or special', () => {
  const rng = seeded(20261228)
  const gaps = new Set(missing.map(c => c.code))
  const samples = 50000
  const seen = new Map()
  let newBase = 0, epics = 0
  for (let i=0;i<samples;i++) {
    const pack = open(initial,false,[],rng)
    const codes = new Set(pack.map(p => p.card.code))
    if (pack[10].back) codes.add(pack[10].back.code)
    for (const code of codes) seen.set(code,(seen.get(code) || 0)+1)
    if (pack.some(p => gaps.has(p.card.code))) newBase++
    if (pack.some(p => p.card.rarity === 'Epic')) epics++
  }
  // Five binomial standard deviations and one observation of rounding room.
  function check(hits,p,name) {
    const tolerance = 5 * Math.sqrt(samples*p*(1-p)) + 1
    assert.ok(Math.abs(hits - samples*p) <= tolerance,name + ' had ' + hits + ' hits')
  }
  check(newBase,any(missing),'any missing base number')
  check(epics,.27,'any Epic')
  for (const card of eligible) check(seen.get(card.code) || 0,chance(card),card.code)
  for (const code of seen.keys()) assert.ok(byCode.has(code) && !byCode.get(code).edition,code)
  assert.ok(seen.has('184') && [...seen.keys()].some(code => code.endsWith('*')))
})
