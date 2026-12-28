import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { sets } from '../sets.mjs'
import { imageFile } from '../public/model.js'
import { openArtwork, pictureFor } from '../artwork.mjs'
import gallery from '../gallery-images.json' with {type:'json'}
import printings from '../print-images.json' with {type:'json'}
import references from '../reference-images.json' with {type:'json'}

const cards=sets.flatMap(s=>s.catalog.cards)
const find=(set,code)=>({...cards.find(c=>c.setCode===set && c.code===code)})
// A one-pixel WebP. Tests never access an external service or a user's art.
const pixel=Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA','base64')
const response=(data=pixel)=>new Response(data,{headers:{'content-type':'image/webp'}})
function fixture(t,options={}) {
  const directory=options.directory||mkdtempSync(join(tmpdir(),'card-art-'))
  const calls=[]
  const art=openArtwork({directory,fetcher:async(url,opts)=>{calls.push({url,opts});return response()},...options})
  t.after(()=>{
    art.close()
    if (!options.directory) rmSync(directory,{force:true,recursive:true})
  })
  return {art,directory,calls}
}

test('every slot has a single reviewed picture and every booster entry has a direct print match',()=>{
  let direct=0, comparisons=0, booster=0
  const slots=new Set()
  const known=new Set(cards.map(c=>c.setCode+'/'+c.code))
  for (const index of [gallery,printings,references]) {
    for (const [set,entries] of Object.entries(index)) for (const key of Object.keys(entries)) {
      const slot=set+'/'+key
      assert(known.has(slot),slot+' is not in the checklist')
      assert(!slots.has(slot),slot+' has conflicting sources')
      slots.add(slot)
    }
  }
  assert.equal(slots.size,2128)
  for (const c of cards) {
    const slot=c.setCode+'/'+c.code
    const media=pictureFor(c.setCode,c.code)
    assert(media,slot+' has no source')
    assert(['cmsassets.rgpub.io','openrift.app'].includes(new URL(media.url).hostname))
    if (c.booster) {assert(!media.reference,slot);booster++}
    if (!media.reference) {direct++;continue}
    comparisons++
    if (typeof media.reference==='string') {
      const other=find(c.setCode,media.reference)
      assert.equal(other.name,c.name,slot)
      assert.equal(other.type,c.type,slot)
      assert.equal(!!other.wide,!!c.wide,slot)
      assert.equal(!!other.turned,!!c.turned,slot)
      const target=pictureFor(c.setCode,media.reference)
      assert(!target.reference,slot+' must never follow a chain')
      assert.equal(target.url,media.url)
    } else assert(media.reference.note)
  }
  assert.deepEqual({direct,comparisons,booster},{direct:1863,comparisons:265,booster:1444})
  assert.notEqual(pictureFor('RAD','168').url,pictureFor('RAD','168*').url)
  assert.notEqual(pictureFor('OGN','001').url,pictureFor('OGS','001').url)
  assert.equal(pictureFor('RAD','../secret'),undefined)
  assert.equal(pictureFor('OTHER','001'),undefined)
})

test('concurrent screens share one fetch and offline restarts use that exact file',async t=>{
  const {art,calls,directory}=fixture(t)
  const cards=[find('RAD','001'),find('OGN','001')]
  art.register(cards,new Map())
  const route=imageFile(cards[0])
  const [a,b]=await Promise.all([art.read(route),art.read(route,true)])
  assert.equal(calls.length,1)
  assert.equal(calls[0].opts.redirect,'error')
  assert.deepEqual(Object.keys(calls[0].opts.headers).sort(),['Accept','User-Agent'])
  assert.match(calls[0].url,/^https:\/\/cmsassets\.rgpub\.io\/sanity\/images\//)
  assert.equal(a,b)
  assert.deepEqual(readFileSync(a),pixel)
  assert.deepEqual(art.available(cards),['001'])
  assert.equal(readdirSync(directory).length,1)
  art.close()
  const cold=fixture(t,{mode:'off',directory})
  cold.art.register(cards,new Map())
  assert.equal(await cold.art.read(route),a)
  assert.equal(await cold.art.read(imageFile(cards[1])),null)
  assert.equal(cold.calls.length,0)
})

test('automatic setup saves gallery art and only fetches other prints on demand',async t=>{
  const {art,calls}=fixture(t)
  const normal=find('RAD','001'), signed=find('RAD','168*')
  art.register([normal,signed],new Map())
  art.start()
  art.start()
  for (let n=0;n<30 && !art.status().galleryReady;n++) await delay(50)
  assert.equal(art.status().galleryReady,1)
  assert.equal(calls.length,1)
  assert(await art.read(imageFile(signed)))
  assert.equal(calls.length,2)
  assert.match(calls[1].url,/^https:\/\/openrift\.app\/media\/cards\/[a-f0-9-]+-full\.webp$/)
  assert.equal(art.status().saved,2)
})

test('visible, gallery and offline modes limit downloads and never accept arbitrary routes',async t=>{
  for (const mode of ['visible','gallery','off']) {
    const {art,calls}=fixture(t,{mode})
    const card=find('PRM','ARC-001')
    art.register([card],new Map())
    art.start()
    art.retry()
    assert.equal(calls.length,0)
    assert.equal(await art.read('cards/PRM/ARC-001.webp?url=https://example.com/'),null)
    assert.equal(await art.read('cards/../link.txt'),null)
    assert.equal(Boolean(await art.read(imageFile(card))),mode==='visible')
    assert.equal(calls.length,mode==='visible'?1:0)
  }
  assert.throws(()=>openArtwork({mode:'bad'}),/BINDER_ART/)
})

test('a host scan wins, including over a labeled reference and downloaded files',async t=>{
  const {art,calls,directory}=fixture(t)
  const a=find('RAD','139'), b=find('RAD','139-P'), c=find('RAD','139-P2')
  const custom=join(directory,'mine.webp')
  writeFileSync(custom,pixel)
  art.register([a,b,c],new Map([[imageFile(a),custom],[imageFile(b),custom]]))
  art.start()
  assert.equal(await art.read(imageFile(a)),null)
  assert.equal(await art.read(imageFile(b)),null)
  assert(!b.artReference)
  assert.equal(c.artReference.code,'139')
  assert.equal(await art.read(imageFile(c)),custom)
  assert.equal(calls.length,0)
  assert.equal(art.status().local,2)
})

test('slow downloads release the page and signal only the card routes that need updating',async t=>{
  let finish
  const ready=[]
  const {art}=fixture(t,{wait:5,onReady:path=>ready.push(path),fetcher:()=>new Promise(resolve=>{finish=resolve})})
  const cards=[find('RAD','139'),find('RAD','139-P')]
  art.register(cards,new Map())
  const routes=cards.map(imageFile)
  assert.deepEqual(await Promise.all(routes.map(route=>art.read(route))),[null,null])
  assert.equal(ready.length,0)
  finish(response())
  const saved=await art.read(routes[0])
  assert(saved)
  assert.deepEqual(ready.sort(),routes.sort())
  assert.equal(await art.read(routes[1]),saved)
  assert.equal(art.status().saved,1)
})

test('bad or interrupted responses never become cached images or leak temporary files',async t=>{
  const failures=[
    ()=>new Response('offline',{status:503}),
    ()=>new Response('<html>Missing</html>',{headers:{'content-type':'text/html'}}),
    ()=>response(Buffer.alloc(100)),
    ()=>response(pixel.subarray(0,36)),
    ()=>response(Buffer.alloc(4*1024*1024+1)),
    ()=>{throw new Error('Network unavailable')}
  ]
  for (const fail of failures) {
    let count=0
    const {art,directory}=fixture(t,{fetcher:async()=>{count++;return fail()}})
    const c=find('VEN','001')
    art.register([c],new Map())
    for(let i=0;i<2;i++)assert.equal(await art.read(imageFile(c)),null)
    assert.equal(count,1)
    assert.equal(art.status().errors,1)
    assert.deepEqual(readdirSync(directory),[])
  }
})

test('a deleted or truncated download is repaired on demand and offline hosts skip bad files',async t=>{
  const {art,directory,calls}=fixture(t)
  const c=find('SFD','005')
  const route=imageFile(c)
  art.register([c],new Map())
  const path=await art.read(route)
  writeFileSync(path,pixel.subarray(0,35))
  const offline=fixture(t,{directory,mode:'off'})
  offline.art.register([c],new Map())
  assert.equal(await offline.art.read(route),null)
  assert.deepEqual(offline.art.available([c]),[])
  assert.equal(offline.calls.length,0)
  assert.equal(await art.read(route),path)
  assert.deepEqual(readFileSync(path),pixel)
  rmSync(path)
  assert.equal(await art.read(route),path)
  assert.deepEqual(readFileSync(path),pixel)
  assert.equal(calls.length,3)
})

test('an unusable cache never blocks starting the binder or damages another file',async t=>{
  const {directory}=fixture(t)
  const file=join(directory,'art-cache')
  writeFileSync(file,'unrelated')
  for (const mode of ['off','auto']) {
    const host=fixture(t,{directory:file,mode})
    const card=find('RAD','001')
    host.art.register([card],new Map())
    host.art.start()
    assert.equal(await host.art.read(imageFile(card)),null)
    assert.equal(host.calls.length,0)
    assert.equal(readFileSync(file,'utf8'),'unrelated')
    assert.equal(host.art.status().storageIssue,mode==='auto')
  }
})
