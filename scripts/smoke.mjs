// Launch a disposable binder on loopback and make real HTTP requests to it.
// No saved collection, real card images, or outside price service is required.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sets } from '../radiance-binder/sets.mjs'
import { webFiles } from '../radiance-binder/web-files.mjs'
import gallery from '../radiance-binder/gallery-images.json' with { type:'json' }

const data=mkdtempSync(join(tmpdir(),'radiance-smoke-'))
const server=fileURLToPath(new URL('../radiance-binder/server.mjs',import.meta.url))
const loopback='127.0.0.1'
async function openPort() {
  const probe=createServer()
  probe.listen(0,loopback)
  await once(probe,'listening')
  const {port}=probe.address()
  await new Promise(resolve=>probe.close(resolve))
  return port
}

async function run(test,mode='--test-local') {
  const port=await openPort()
  const host='http://'+loopback+':'+port
  const child=spawn(process.execPath,[server,mode],{
    env:{BINDER_DATA:data,BINDER_PORT:String(port)},stdio:['ignore','pipe','inherit'],windowsHide:true
  })
  const exited=once(child,'exit')
  const timeout=AbortSignal.timeout(10000)
  try {
    const ready=once(child.stdout,'data',{signal:timeout})
    const [message]=await Promise.race([ready,exited])
    assert.match(String(message),/Card Binder is ready/)
    const get=(path,init)=>fetch(new URL(path,host),{signal:timeout,...init})
    const health=await (await get('/health')).json()
    assert.equal(health.pid,child.pid)
    assert.equal(health.address,loopback)
    const res=await get('/',{redirect:'manual'})
    assert.equal(res.status,302)
    const prefix=res.headers.get('location')
    assert.match(prefix,/^\/[\w-]{16}\/$/)
    const read=(path,init)=>get(prefix+path,init)
    const put=(path,body)=>get(prefix+path,{method:'PUT',headers:{origin:host,'Content-Type':'application/json'},body:JSON.stringify(body)})
    const start=await (await read('api/start')).json()
    assert(!start.updates && !start.wifi && start.local)
    await test({start,read,put})
  } finally {
    if (child.exitCode===null && !child.signalCode) child.kill('SIGTERM')
    await exited
  }
}

try {
  await run(async({start,read,put})=>{
    assert.equal(start.state.revision,0)
    assert.deepEqual(start.sets.map(s=>s.code),sets.map(s=>s.info.code))
    assert.equal(start.catalog.code,'RAD')
    const images=await (await read('api/art')).json()
    assert.equal(images.mode,'off')
    assert.equal(images.local,0)
    assert.equal(images.saved,0)
    assert.equal(images.galleryCount,new Set(Object.values(gallery).flatMap(Object.values)).size)
    assert.equal((await read('gallery-images.json')).status,404)
    assert.equal((await read('print-images.json')).status,404)
    assert.equal((await read('art-cache/sample.webp')).status,404)
    assert.equal((await read('seraphine.webp')).status,404)
    assert.equal((await read('riftbound.webp')).status,404)
    for (const s of start.sets) {
      assert.equal(s.baseCount,0)
      assert.equal(s.ownedCount,0)
      const scope='?set='+s.code
      const opened=await (await read('api/start'+scope)).json()
      assert.equal(opened.catalog.code,s.code)
      assert.equal(opened.catalog.cards.length,s.count)
      assert.equal(opened.market.asOf,null)
      assert.equal(opened.art.count,0)
      const code=opened.catalog.cards[0].code.replace('*','s')
      const art=await read('cards/'+(s.code==='RAD'?'':s.code+'/')+code+'.webp')
      assert.match(art.headers.get('content-type'),/svg/)
      assert.match(await art.text(),/BINDER LABEL/)
      assert.equal((await read('data/sets/'+s.code+'/binder.json')).status,404)
    }
    for (const file of webFiles) {
      const response=await read(file,{method:'HEAD'})
      assert.equal(response.status,200,file)
      assert.ok(Number(response.headers.get('content-length'))>0,file)
      assert.ok(response.headers.get('content-type'),file)
    }
    assert.equal((await read('web-files.mjs')).status,404)
    assert.equal((await read('api/start?set=XXX')).status,400)
    assert.equal((await put('api/card?set=OGN&set=RAD',{code:'001',value:'Normal',expected:0})).status,400)
    assert.equal((await put('api/card?set=unknown',{code:'001',value:'Normal',expected:0})).status,400)
    assert.equal((await read('data/binder.json')).status,404)
    assert.equal((await read('data/link.txt')).status,404)
    assert.equal((await read('Radiance.cer')).status,404)
    assert.equal((await read('cards/001.webp')).status,200)
    assert.equal((await read('audio/shine3.mp3')).status,200)
    const live=await read('api/live')
    const client=live.body.pipeThrough(new TextDecoderStream()).getReader()
    let buffer=''
    async function packet() {
      while(!buffer.includes('\n\n')) {
        const {done,value}=await client.read()
        assert(!done)
        buffer+=value
      }
      const n=buffer.indexOf('\n\n')
      const message=JSON.parse(buffer.slice(0,n).split('data: ')[1])
      buffer=buffer.slice(n+2)
      return message
    }
    try {
      assert.equal((await packet()).state.revision,0)
      const first=await put('api/start-list',{mode:'have',text:'1–3'})
      assert.equal(first.status,200)
      assert.equal((await packet()).started,true)
      assert.equal((await put('api/start-list',{mode:'have',text:'5'})).status,409)
      const card={code:'004',value:'Normal',expected:0}
      const both=await Promise.all([put('api/card',card),put('api/card',card)])
      const saves=await Promise.all(both.map(r=>r.json()))
      assert.equal(saves.filter(r=>r.change).length,1)
      const message=await packet()
      assert.equal(message.change.code,'004')
      assert.equal(message.state.revision,2)
      assert.deepEqual((await (await read('backup.json')).json()),message.state)
      // Identical printed code, independent records and versions.
      const other=await put('api/card?set=OGN',card)
      assert.equal(other.status,200)
      const remote=await packet()
      assert.equal(remote.other.code,'OGN')
      assert.equal(remote.other.change.code,card.code)
      assert.equal(remote.other.card.setCode,'OGN')
      assert.equal(remote.state,undefined)
      assert.equal(remote.sets.find(s=>s.code==='OGN').baseCount,1)
      assert.equal(remote.sets.find(s=>s.code==='RAD').baseCount,4)
      const backup=await (await read('backup-all.json')).json()
      assert.deepEqual(backup.collections.RAD,message.state)
      assert.deepEqual(backup.collections.OGN.owned,{'004':'Normal'})
      assert.equal(backup.collections.OGN.setCode,'OGN')
      assert.deepEqual(Object.keys(backup.collections).sort(),sets.map(s=>s.info.code).sort())
      assert.equal(backup.schema,2)
      assert.equal((await put('api/card?set=OGN',{...card,value:null,expected:0})).status,409)
      assert.equal((await put('api/start-list?set=OGN',{mode:'have',text:'5'})).status,409)
      assert.equal((await put('api/start-list?set=SFD',{mode:'have',text:'210–221'})).status,200)
      const started=await packet()
      assert.equal(started.other.code,'SFD')
      assert.equal(started.other.started,true)
      assert.equal(started.sets.find(s=>s.code==='SFD').baseCount,12)
      assert.equal((await (await read('api/state')).json()).state.revision,2)
    } finally {await client.cancel()}
  })
  // Even with BINDER_DATA pointing at the test collection, preview must
  // start empty. Its changes must not appear on the next normal startup.
  await run(async({start,put})=>{
    assert.equal(start.state.revision,0)
    assert.equal(start.mode,'preview')
    assert.equal((await put('api/start-list',{mode:'have',text:'10-12'})).status,200)
  },'--preview')
  await run(async({start,read})=>{
    assert.equal((await (await read('api/state?set=OGN')).json()).state.revision,1)
    assert.equal(start.sets.find(s=>s.code==='SFD').baseCount,12)
    assert.equal(start.state.revision,2)
    assert.deepEqual(Object.keys(start.state.owned),['001','002','003','004'])
  })
  console.log('Passed all sets, browser files, shared edits, preview isolation, backup and restart.')
} finally {
  rmSync(data,{recursive:true,force:true})
}
