import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sets } from '../sets.mjs'
import { isSpecial } from '../public/model.js'
import { printTheme } from '../public/themes.js'

test('every special print has a unique reveal and foil stamp across all sets', () => {
  const names = new Map()
  const art = new Map()
  for (const { catalog } of sets) {
    for (const card of catalog.cards) {
      const slot = card.setCode + '-' + card.code
      const theme = printTheme(card)
      if (!isSpecial(card)) {
        assert.equal(theme,null,slot)
        continue
      }
      assert.ok(theme?.name,slot)
      assert.match(theme.stencil,/^M[MLVHTQZACa .0-9-]+$/,slot)
      assert.match(theme.glow,/^#[0-9a-f]{6}$/i,slot)
      assert.match(theme.shine,/^#[0-9a-f]{6}$/i,slot)
      assert.notEqual(theme.glow,theme.shine,slot)
      const key = theme.scene + ' ' + theme.stencil
      assert.ok(!names.has(theme.name),slot + ' shares its name with ' + names.get(theme.name))
      assert.ok(!art.has(key),slot + ' shares a scene and stamp with ' + art.get(key))
      names.set(theme.name,slot)
      art.set(key,slot)
    }
  }
})

test('the set selects the reveal even when a collector number is reused', () => {
  const card = {code:'184'}
  assert.deepEqual(printTheme(card),printTheme({...card,setCode:'RAD'}))
  assert.equal(printTheme(card).name,'Stadium lights')
  assert.equal(printTheme({...card,setCode:'VEN'}).name,'Unbroken dawn')
  for (const setCode of ['OGN','SFD','UNL','NEW']) {
    assert.equal(printTheme({...card,setCode}),null,setCode)
  }
})

test('a new promotional edition gets a local fallback without borrowing Radiance art', () => {
  const card = {setCode:'SFD',code:'184',edition:'Promo'}
  const theme = printTheme(card)
  assert.ok(theme?.stencil)
  assert.notEqual(theme.name,printTheme({code:'184'}).name)
  assert.notEqual(theme.stencil,printTheme({...card,setCode:'VEN'}).stencil)
  assert.equal(printTheme({setCode:'unknown',code:'toString'}),null)
})
