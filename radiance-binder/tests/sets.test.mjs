import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { sets, setFolder } from '../sets.mjs'
import { openBinder } from '../collection.mjs'
import { emptyMarket, mapMarket, openMarket } from '../market.mjs'
import { findCards, imageFile, isBase, isTurned, packModel, marketValue, summary } from '../public/model.js'
import { startingList } from '../public/starting-list.js'
import { cardLabel } from '../labels.mjs'
import { setArt } from '../public/set-art.js'

const book=code=>sets.find(book=>book.info.code===code)
const scratch=t=>{
  const dir=mkdtempSync(join(tmpdir(),'card-binder-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return dir
}

test('every set has a banner and picker badge, and every booster has a wrapper',()=>{
  for (const {info} of sets) {
    const modes=['banner','badge']
    if (info.kind==='booster') modes.push('wrapper')
    for (const mode of modes) {
      const svg=setArt(info.code,mode)
      assert.match(svg,/^<svg\b/)
      assert.match(svg,/<path d="M[^"]+"/)
      assert.doesNotMatch(svg,/undefined|NaN/)
    }
  }
})

test('released checklists are newest first, with every main number and no reused product or image',()=>{
  const expected=[
    ['RAD',167,358,241],['VEN',166,347,248],['UNL',219,416,300],
    ['SFD',221,411,303],['OGN',298,496,352],['OGS',24,53,0],['PRM',47,47,0]
  ]
  const files=new Set(), products=new Set()
  assert.deepEqual(sets.map(({catalog:c})=>[c.code,c.baseSize,c.count,c.cards.filter(v=>v.booster).length]),expected)
  for (const {catalog} of sets) {
    const base=catalog.cards.filter(isBase)
    if (catalog.kind!=='promos') {
      assert.deepEqual(base.map(c=>c.code),Array.from({length:catalog.baseSize},(_,i)=>String(i+1).padStart(3,'0')))
    }
    const map=new Map(catalog.cards.map(c=>[c.code,c]))
    assert.equal(map.size,catalog.count)
    const odds=packModel(catalog)
    assert.equal(odds.available,catalog.kind==='booster')
    const prices=emptyMarket(catalog).prices
    for (const card of catalog.cards) {
      const name=catalog.code+'-'+card.code
      assert.match(card.code,/^[A-Za-z0-9-]+\*?(?:-P[0-9]*)?$/,name)
      assert.equal(findCards(catalog.cards,name)[0],card,name)
      assert.equal(odds.chance(card)>0,card.booster,name)
      const path=imageFile(card).toLowerCase()
      assert(!files.has(path),path)
      files.add(path)
      assert.doesNotMatch(cardLabel(card),/undefined|NaN|<script|<image/,name)
      if (card.id) assert.deepEqual(Object.keys(prices[card.id]),card.finishes,name)
      if (card.pairs) for (const id of card.pairs) {
        assert(catalog.pairs.some(p=>p.id===id && p.faces.includes(card.code)),name)
      }
    }
    for (const pair of catalog.pairs) {
      assert.equal(pair.faces.length,2)
      for (const code of pair.faces) assert(map.get(code).pairs.includes(pair.id))
    }
    for (const {id} of [...catalog.cards,...catalog.pairs]) {
      if (id==null) continue
      assert(!products.has(id),catalog.code+' '+id)
      products.add(id)
    }
  }
  assert.equal(files.size,2128)
  assert.equal(products.size,1815)
})

test('empty, unpriced and partially priced collections have distinct totals',()=>{
  const {catalog}=book('OGN')
  const [a,b]=catalog.cards.filter(isBase)
  const prices=emptyMarket(catalog).prices
  const owned={}
  const value=()=>marketValue(summary(catalog,{owned},prices))
  assert.equal(value(),'$0.00')
  owned[a.code]=a.finishes[0]
  assert.equal(value(),'—')
  prices[a.id][owned[a.code]]=125
  assert.equal(value(),'$1.25')
  owned[b.code]=b.finishes[0]
  assert.equal(value(),'$1.25*')
})

test('landscape orientation follows the printing, including illustrated labels',()=>{
  const get=(code,n)=>book(code).catalog.cards.find(c=>c.code===n)
  assert(isTurned(get('RAD','184')))
  assert(!isTurned(get('UNL','184')))
  assert(isTurned(get('SFD','207')))
  assert(isTurned(get('UNL','T01')))
  assert.match(cardLabel(get('SFD','207')),/<rect width="460" height="330"/)
})

test('completion, lookup and list entry use the selected set and never a hard-coded limit',()=>{
  for (const {catalog} of sets) {
    const {cards,code,baseSize}=catalog
    const text=cards.map(c=>c.code).join(' ')
    const all=startingList(cards,{mode:'have',text})
    assert.equal(all.error,undefined,code)
    assert.equal(all.cards.length,cards.length)
    const owned=Object.fromEntries(all.cards.map(c=>[c.code,c.finishes[0]]))
    const complete=summary(catalog,{owned},{})
    assert.equal(complete.baseCount,baseSize)
    assert.equal(complete.percent,100)
    assert.equal(complete.gaps.length,0)
    const last=cards.filter(isBase).at(-1)
    delete owned[last.code]
    const oneShort=summary(catalog,{owned},{})
    assert.ok(oneShort.percent<100)
    assert.deepEqual(oneShort.gaps,[last])
    const missing=startingList(cards,{mode:'missing',text:last.code})
    assert.equal(missing.cards.length,baseSize-1)
    assert.equal(missing.base,baseSize-1)
    if (catalog.kind==='promos') continue
    const printed=code+'-'+last.code+'/'+baseSize
    assert.deepEqual(startingList(cards,{mode:'have',text:printed}).cards,[last])
    assert.deepEqual(findCards(cards,printed),[last])
    assert.ok(startingList(cards,{mode:'missing',text:'1-'+(baseSize+1)}).error)
    assert.ok(startingList(cards,{mode:'have',text:(code==='RAD'?'OGN':'RAD')+'-001'}).error)
  }
})

test('a malformed set stops a full restore before any file changes. A preview is read-only',t=>{
  const data=scratch(t)
  const file=join(data,'backup.json')
  const run=(...args)=>spawnSync(process.execPath,[join(import.meta.dirname,'../restore.mjs'),file,...args],
    {env:{BINDER_DATA:data},encoding:'utf8'})
  const collections={}
  for (const {catalog} of sets) {
    const folder=setFolder(data,catalog.code)
    mkdirSync(folder,{recursive:true})
    const binder=openBinder(catalog,join(folder,'binder.json'))
    const first=catalog.cards[0]
    const change=binder.update({code:first.code,value:first.finishes[0],expected:0})
    assert.equal(change.status,200)
    collections[catalog.code]=change.state
    binder.update({code:first.code,value:null,expected:1})
  }
  const current=()=>sets.map(({info})=>JSON.parse(readFileSync(join(setFolder(data,info.code),'binder.json'),'utf8')))
  const before=current()
  const save=(records)=>writeFileSync(file,JSON.stringify({schema:2,collections:records}))
  for(const bad of [{...collections,PRM:{...collections.PRM,owned:{'999':'Foil'}}},
    {...collections,SFD:collections.UNL},{...collections,BAD:collections.RAD}]) {
    save(bad)
    assert.notEqual(run('--apply').status,0)
    assert.deepEqual(current(),before)
  }
  save(collections)
  assert.equal(run().status,0)
  assert.deepEqual(current(),before)
  assert.equal(run('--apply').status,0)
  const restored=current()
  for (const [i,{info}] of sets.entries()) {
    assert.deepEqual(restored[i].owned,collections[info.code].owned)
    assert(restored[i].revision>before[i].revision)
    assert(readdirSync(setFolder(data,info.code)).some(name=>name.startsWith('binder.json.before-restore-')))
  }
  // A single previous save for another set cannot overwrite Radiance.
  writeFileSync(file,JSON.stringify(collections.OGN))
  assert.equal(run('--apply').status,0)
  assert.deepEqual(current()[0],restored[0])
})

test('a backup keeps first lists available on untouched sets and rejects stale edits on used sets',t=>{
  const data=scratch(t)
  const file=join(data,'backup.json')
  function open(code) {
    const folder=setFolder(data,code)
    mkdirSync(folder,{recursive:true})
    return openBinder(book(code).catalog,join(folder,'binder.json'))
  }
  const start={mode:'have',text:'1-2'}
  const empty=Object.fromEntries(sets.map(({info})=>[info.code,open(info.code).state]))
  // One set was used on the old computer. Another had an edit only on the new one.
  const original=openBinder(book('RAD').catalog,join(data,'old-computer.json'))
  const saved=original.initialize(start).state
  const current=open('SFD')
  current.initialize(start)
  const finish=current.state.owned['001']
  current.update({code:'001',value:null,expected:1})
  writeFileSync(file,JSON.stringify({schema:2,collections:{...empty,RAD:saved}}))
  const restore=spawnSync(process.execPath,[join(import.meta.dirname,'../restore.mjs'),file,'--apply'],
    {env:{BINDER_DATA:data},encoding:'utf8'})
  assert.equal(restore.status,0,restore.stderr)
  const untouched=open('OGN')
  assert.equal(untouched.state.revision,0)
  assert.equal(untouched.initialize(start).status,200)
  assert.equal(open('OGN').initialize(start).status,409)
  assert.deepEqual(open('RAD').state.owned,saved.owned)
  assert.equal(open('RAD').initialize(start).status,409)
  assert.equal(open('RAD').update({code:'001',value:null,expected:0}).status,409)
  const cleared=open('SFD')
  assert.deepEqual(cleared.state.owned,{})
  assert.equal(cleared.initialize(start).status,409)
  assert.equal(cleared.update({code:'001',value:finish,expected:2}).status,409)
})

test('a first price download is server-wide, and preserves products without a market quote',async t=>{
  const dir=scratch(t)
  let requests=0
  const asOf='2026-01-02T00:00:00.000Z'
  const catalog={cards:[{id:1,finishes:['Normal','Foil']},{id:2,finishes:['Foil']}],pairs:[]}
  t.mock.method(globalThis,'fetch',async url=>{
    requests++
    if (url.endsWith('last-updated.txt')) return new Response(asOf)
    assert(url.endsWith('/89/1234/prices'))
    return Response.json({success:true,results:[{productId:1,subTypeName:'Foil',marketPrice:1.23}]})
  })
  const open=name=>openMarket(join(dir,name),catalog,[1234],()=>{})
  const a=open('a.json'), b=open('b.json')
  assert.equal(a.data.asOf,null)
  await Promise.all([a.check(),a.check(),b.check()])
  assert.equal(requests,2)
  assert.equal(a.data.asOf,asOf)
  assert.deepEqual(a.data.prices,{'1':{Normal:null,Foil:123},'2':{Foil:null}})
  assert.deepEqual(b.data,a.data)
  assert.deepEqual(open('a.json').data,a.data)
  assert.throws(()=>mapMarket(a.data,[],asOf))
})
