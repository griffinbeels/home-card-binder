import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, readFileSync, rmSync, writeFileSync, readdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import catalog from '../catalog.json' with {type:'json'}
import { emptyMarket } from '../market.mjs'
import { openBinder } from '../collection.mjs'
import { pairCode, summary } from '../public/model.js'
import { startingList } from '../public/starting-list.js'
import { networkConfig } from '../network.mjs'

const snapshot=emptyMarket(catalog)
for (const p of catalog.pairs) snapshot.prices[p.id].Normal=12

function fixture(t) {
  const dir=mkdtempSync(join(tmpdir(),'radiance-list-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const file=join(dir,'fixture.json')
  return {file,binder:openBinder(catalog,file)}
}

test('the first list previews and saves the same codes once, even with duplicate and signed prints',t=>{
  const {file,binder}=fixture(t)
  const input={mode:'have',text:'- 1 – 3\n- 3/4, RAD-005/167 42a 168★ 168s r2 T07 015-P2 SP1'}
  const preview=startingList(catalog.cards,input)
  assert.equal(preview.base,5)
  assert.equal(preview.cards.length,11)
  assert.equal(binder.state.revision,0)
  const operation='0123456789abcdef01234567'
  const result=binder.initialize({...input,operation})
  assert.equal(result.status,200)
  assert(result.started)
  assert.equal(result.operation,operation)
  assert(!Object.hasOwn(result.state,'operation'))
  assert.deepEqual(result.state.history,[])
  assert.deepEqual(Object.keys(result.state.owned).sort(),['001','002','003','004','005','015-P2','042a','168*','R02','SP1','T07'])
  assert.equal(binder.initialize({mode:'have',text:'6'}).status,409)
  assert.equal(binder.update({code:'001',value:null,expected:0}).status,409)
  assert.deepEqual(openBinder(catalog,file).state,result.state)
  assert.equal(binder.update({code:'001',value:null,expected:1}).status,200)
})

test('missing lists select the other base cards only and refuse unknown numbers',t=>{
  const {file,binder}=fixture(t)
  const original=readFileSync(file)
  for (const text of ['', 'none','1–0','7-5','167-169','1–167','999','12, #1x','7, R03','42a','7, 002-P','7,'.repeat(2600)]) {
    assert.equal(binder.initialize({mode:'missing',text}).status,400,text.slice(0,15))
  }
  for (const input of [null,{mode:'oops',text:'1'},{mode:'have',text:5}]) assert.equal(binder.initialize(input).status,400)
  assert.deepEqual(readFileSync(file),original)
  const {state}=binder.initialize({mode:'missing',text:'• none\n- 1/2/3\n- 5, 9–11'})
  const s=summary(catalog,state,snapshot.prices)
  assert.equal(s.baseCount,160)
  assert.equal(s.collected.length,s.baseCount)
  assert.deepEqual(s.gaps.map(c=>c.code),['001','002','003','005','009','010','011'])
})

test('an individual tap wins against a stale starting list even after undo',t=>{
  const {binder}=fixture(t)
  binder.update({code:'001',value:'Normal',expected:0})
  const input={mode:'have',text:'2'}
  assert.equal(binder.initialize(input).status,409)
  assert.equal(binder.update({code:'001',value:null,expected:1}).status,200)
  assert.equal(binder.initialize(input).status,409)
  assert.deepEqual(binder.state.owned,{})
})

test('selecting all token faces does not add priced pairs until each is confirmed',t=>{
  const {binder}=fixture(t)
  const tokenFaces=catalog.cards.filter(c=>c.pairs).map(c=>c.code)
  assert.equal(tokenFaces.length,7)
  binder.initialize({mode:'have',text:tokenFaces.join(', ')})
  const stats=()=>summary(catalog,binder.state,snapshot.prices)
  assert.equal(stats().tokenCents,0)
  for (const p of catalog.pairs) {
    assert.equal(binder.update({code:pairCode(p.id),value:'Normal',expected:0}).status,200)
  }
  assert.equal(stats().tokenCents,72)
  assert.equal(stats().collected.length,7)
  assert(!binder.state.owned['T02-P'],'The stamped promo has its own slot.')
  const face=catalog.pairs[0].faces[0]
  binder.update({code:face,value:null,expected:1})
  for (const p of catalog.pairs) assert.equal(!!binder.state.owned[pairCode(p.id)],!p.faces.includes(face))
})

const net=(address)=>[{address,netmask:'255.255.255.0',internal:false}]
const config=(interfaces,env={},args=[])=>networkConfig({interfaces,env,args})
test('one private Wi-Fi listener works on common OS interface names and keeps ambiguous hosts local',()=>{
  for (const name of ['en0','Wi-Fi','wlan0','wlp2s0','Wireless LAN']) {
    const network=config({[name]:net('192.168.5.19'),utun0:net('10.1.0.20'),eth1:net('10.2.0.12')})
    assert.equal(network.address,'192.168.5.19')
    assert.equal(network.sameNetwork('192.168.5.21'),true)
    assert.equal(network.sameNetwork('192.168.6.21'),false)
    assert.equal(network.sameNetwork('127.0.0.1'),true)
  }
  const interfaces={eth0:net('10.1.0.20'),eth1:net('10.2.0.12')}
  assert.equal(config(interfaces).address,'127.0.0.1')
  assert.equal(config({docker0:net('172.17.0.1'),en0:net('203.0.113.1')}).address,'127.0.0.1')
  assert.equal(config(interfaces,{BINDER_ADDRESS:'10.2.0.12'}).address,'10.2.0.12')
  assert.equal(config(interfaces,{BINDER_ADDRESS:'10.1.0.20'},['--local']).address,'127.0.0.1')
  assert.throws(()=>config(interfaces,{BINDER_ADDRESS:'10.2.0.23'}))
  assert.throws(()=>config(interfaces,{BINDER_ADDRESS:'0.0.0.0'}))
  assert.throws(()=>config(interfaces,{BINDER_PORT:'65536'}))
})

test('a contributor preview stays offline and on loopback even with Wi-Fi settings',()=>{
  const host=config({en0:net('192.168.2.8')},{BINDER_ADDRESS:'192.168.2.8'},['--preview'])
  assert.equal(host.testing,true)
  assert.equal(host.address,'127.0.0.1')
  assert.equal(host.port,4870)
  assert.equal(host.wifi,undefined)
})

test('container LAN sharing is explicit and separate from its host port',()=>{
  const opts=['--container']
  assert.equal(config({eth0:net('172.17.0.20')},{},opts).wifi,undefined)
  const lan=config({},{BINDER_ADDRESS:'192.168.2.8',BINDER_PORT:'8080'},opts)
  assert.equal(lan.address,'192.168.2.8')
  assert.equal(lan.port,8080)
  assert(lan.sameNetwork('172.17.0.1'))
  assert(!lan.sameNetwork('203.0.113.12'))
  assert.throws(()=>config({},{BINDER_ADDRESS:'203.0.113.8'},opts))
})

test('restore previews without edits, rejects malformed backups and preserves the prior collection',t=>{
  const dir=mkdtempSync(join(tmpdir(),'radiance-restore-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const target=join(dir,'binder.json')
  const backup=join(dir,'import.json')
  openBinder(catalog,target).initialize({mode:'have',text:'3'})
  const prior=readFileSync(target)
  const restore=fileURLToPath(new URL('../restore.mjs',import.meta.url))
  const run=(...args)=>spawnSync(process.execPath,[restore,backup,...args],{env:{BINDER_DATA:dir}})
  writeFileSync(backup,'{"schema":1,"revision":0,"owned":[],"history":[],"versions":{}}')
  assert.notEqual(run('--apply').status,0)
  assert.deepEqual(prior,readFileSync(target))
  writeFileSync(backup,JSON.stringify(fixture(t).binder.initialize({mode:'have',text:'1, 2'}).state))
  assert.equal(run().status,0)
  assert.deepEqual(prior,readFileSync(target))
  assert.equal(run('--apply').status,0)
  assert.deepEqual(openBinder(catalog,target).state.owned,{'001':'Normal','002':'Normal'})
  const copy=readdirSync(dir).find(f=>f.startsWith('binder.json.before-restore-'))
  assert.deepEqual(readFileSync(join(dir,copy)),prior)
})
