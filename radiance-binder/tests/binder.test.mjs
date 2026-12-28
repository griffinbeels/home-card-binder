import assert from 'node:assert/strict'
import { test, after } from 'node:test'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import catalog from '../catalog.json' with { type:'json' }
import { emptyMarket, mapMarket } from '../market.mjs'
import { findCards, imageFile, isBase, isSpecial, quote, summary } from '../public/model.js'
import { cardLabel } from '../labels.mjs'
import { printTheme } from '../public/themes.js'
import { openBinder, newCollection } from '../collection.mjs'

const card = code => catalog.cards.find(c => c.code === code)
// Invented examples in cents keep tests independent of market movement.
const snapshot=emptyMarket(catalog)
snapshot.asOf='2026-01-01T00:00:00Z'
for (const values of Object.values(snapshot.prices)) for (const key of Object.keys(values)) values[key]=100
for (const [code,amount] of Object.entries({'018':11,'137':1859,'180':3943,'180*':42399,'R04':null,'T02-P':75})) {
  snapshot.prices[catalog.cards.find(c=>c.code===code).id].Foil=amount
}
const count = state => summary(catalog, state, snapshot.prices)
const testDir=mkdtempSync(join(tmpdir(),'radiance-tests-'))
after(()=>rmSync(testDir,{recursive:true,force:true}))
let sequence=0
const testPath=()=>join(testDir,`fixture-${++sequence}.json`)

test('a fresh install is empty and no personal checklist ships with it',()=>{
  const state = newCollection()
  const s = count(state)
  assert.deepEqual(s.gaps.map(c=>c.code),Array.from({length:167},(_,i)=>String(i+1).padStart(3,'0')))
  assert.equal(s.baseSize,167)
  assert.equal(s.baseCount,0)
  assert.equal(s.collected.length,0)
  assert.equal(s.tokenCents,0)
  assert.equal(s.total,0)
  assert.equal(s.unpriced,0)
})

test('each special print has a named reveal, two foil colors and a distinct scene and stamp',()=>{
  const prints=catalog.cards.filter(isSpecial)
  assert.equal(prints.length,178)
  const names=new Set(), effects=new Set()
  for (const c of prints) {
    const theme=printTheme(c)
    assert(theme,c.code)
    assert.match(theme.stencil,/^M/)
    assert.match(theme.glow,/^#[0-9a-f]{6}$/i)
    assert.match(theme.shine,/^#[0-9a-f]{6}$/i)
    names.add(theme.name)
    effects.add(theme.scene+' '+theme.stencil)
  }
  assert.equal(names.size,prints.length)
  assert.equal(effects.size,prints.length)
  assert.equal(printTheme(card('001')),null)
})

test('every printed slot has a unique label and resolves to its own price or two-sided token pairs',()=>{
  const files = new Set()
  const labels = new Set()
  const products = new Set()
  for (const c of catalog.cards) {
    const file = imageFile(c.code)
    assert(!files.has(file))
    files.add(file)
    const svg=cardLabel(c)
    assert.match(svg,/^<svg /)
    assert(!svg.includes('undefined'))
    assert(!labels.has(svg),c.code)
    labels.add(svg)
    assert.deepEqual(findCards(catalog.cards,c.code),[c])
    const q=quote(c,{},snapshot.prices)
    if (!c.id && !c.pairs) {
      assert(c.edition)
      assert.equal(q.cents,null)
      assert.equal(q.text,'No price')
      continue
    }
    assert(!q.text.includes('No price'))
    if (!c.pairs) {
      assert(!products.has(c.id))
      products.add(c.id)
      assert(q.cents>0)
    } else assert(c.pairs.every(id=>catalog.pairs.some(p=>p.id===id&&p.faces.includes(c.code))))
  }
  assert.equal(files.size,358)
  assert.equal(products.size,276)
  assert.equal(quote(card('T02-P'),{},snapshot.prices).cents,75)
  assert.equal(catalog.cards.filter(c=>!c.edition).reduce((n,c)=>n+c.finishes.length,0),341)
  assert.equal(catalog.pairs.length,6)
})

test('names, short codes, starred numbers and print suffixes stay distinct',()=>{
  const search = input => findCards(catalog.cards,input).map(c=>c.code)
  for (const term of ['18','018','RAD-018/167','#018']) assert.deepEqual(search(term),['018'])
  assert.deepEqual(search('42a'),['042a'])
  assert.deepEqual(search('042'),['042'])
  assert.deepEqual(search('r02A'),['R02a'])
  assert.deepEqual(search('T7'),['T07'])
  assert.deepEqual(search('180★'),['180*'])
  assert.deepEqual(search('180'),['180'])
  assert.deepEqual(search('body rune'),['R04','R04a','R04b','R04c'])
  assert.deepEqual(search('Ekko, Revolutionary'),['021','021a','177','021b','021b-P1','021b-P2'])
  assert.deepEqual(search('174a★'),['174a*'])
  assert.deepEqual(search('015'),['015'])
  assert.deepEqual(search('015-P2'),['015-P2'])
  assert.equal(search('Specials').length,178)
  assert.equal(search('Ziggs').includes('141'),true)
  assert.equal(card('176*').id,724641)
  assert.match(card('176*').name,/Jarvan/)
  assert.match(card('179*').name,/Aphelios/)
  assert.equal(card('180').id,721352)
  assert.equal(quote(card('180'),{},snapshot.prices).cents,3943)
  assert.equal(quote(card('180*'),{},snapshot.prices).cents,42399)
})

test('simultaneous phones add different numbers, count duplicates once and reject stale edits after reopening',()=>{
  const path=testPath()
  const b=openBinder(catalog,path)
  const put = (code,value,expected=0)=>b.update({code,value,expected})
  assert.equal(put('018','Foil').status,200)
  assert.equal(put('018','Foil').change,null)
  assert.equal(put('137','Foil').status,200)
  assert.equal(b.state.revision,2)
  assert.equal(put('018',null).status,409)
  const saved=openBinder(catalog,path)
  assert.equal(count(saved.state).total,1870)
  assert.equal(count(saved.state).gaps.length,165)
  assert.equal(saved.update({code:'018',value:null,expected:1}).status,200)
  assert.equal(saved.update({code:'018',value:'Foil',expected:0}).status,409)
  assert.equal(saved.state.owned['137'],'Foil')
  assert.equal(count(saved.state).total,1859)
})

test('all 167 pulls complete the base set and extra prints do not change completion',()=>{
  const b=openBinder(catalog,testPath())
  assert.equal(b.update({code:'021a',value:'Foil',expected:0}).status,200)
  assert.equal(count(b.state).baseCount,0)
  for(const {code,finishes} of catalog.cards.filter(c=>isBase(c.code))) {
    assert(count(b.state).percent<100)
    const value=finishes[0]
    assert.equal(b.update({code,value,expected:0}).status,200)
  }
  assert.equal(count(b.state).percent,100)
  assert.deepEqual(count(b.state).gaps,[])
  assert.equal(count(b.state).collected.length,168)
  assert.equal(b.update({code:'137',value:null,expected:b.state.versions['137']}).status,200)
  assert.equal(count(b.state).baseCount,166)
})

test('invalid changes cannot modify the file and unreadable save data is preserved',()=>{
  const path=testPath()
  const b=openBinder(catalog,path)
  const start = readFileSync(path)
  for(const [code,value,expected] of [['1','Normal',0],['109x','Foil',0],['018','Normal',0],
    ['018',true,0],['018','Foil',-1],['018','Foil',0.5],['999',null,0]]) {
    assert.equal(b.update({code,value,expected}).status,400)
  }
  assert.deepEqual(readFileSync(path),start)
  writeFileSync(path,'{"schema":2}')
  assert.throws(()=>openBinder(catalog,path))
  assert.equal(readFileSync(path,'utf8'),'{"schema":2}')
})

test('unpriced finishes stay unknown and incomplete market responses are refused',()=>{
  const b=openBinder(catalog,testPath())
  b.update({code:'R04',value:'Foil',expected:0})
  const s=count(b.state)
  assert.equal(s.unpriced,1)
  assert.equal(s.total,0)
  assert.equal(quote(card('R04'),b.state.owned,snapshot.prices).text,'No price')
  assert.throws(()=>mapMarket(snapshot,[],snapshot.asOf))
  const rows=Object.entries(snapshot.prices).flatMap(([id,finishes])=>Object.entries(finishes).map(([subTypeName,cents])=>
    ({productId:Number(id),subTypeName,marketPrice:cents===null?null:cents/100})))
  rows.find(r=>r.productId===721352).marketPrice=31.02
  const latest=mapMarket(snapshot,rows,'2026-12-28T20:05:31Z')
  assert.equal(latest.prices[721352].Foil,3102)
  assert.equal(latest.prices[724658].Foil,42399)
})
