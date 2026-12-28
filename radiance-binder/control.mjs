import { spawn } from 'node:child_process'
import { mkdirSync, openSync, closeSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as pause } from 'node:timers/promises'
import { networkConfig } from './network.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const data = resolve(process.env.BINDER_DATA || join(here,'data'))
const {port,address}=networkConfig()
const local = 'http://127.0.0.1:' + port + '/'
const command = process.argv[2]
if (!['start','stop','status'].includes(command)) throw new Error('Choose start, stop, or status.')

async function status() {
  let response
  try { response = await fetch(local+'health',{signal:AbortSignal.timeout(900)}) }
  catch (error) { if (error.cause?.code==='ECONNREFUSED') return null; throw error }
  const info = await response.json()
  if (!response.ok || info.app!=='radiance' || info.port!==port || !Number.isSafeInteger(info.pid) || info.pid<=1) {
    throw new Error('Port '+port+' is in use. The other app was left alone.')
  }
  return info
}

let current = await status()
const newAddress = current && command==='start' && current.address!==address
if (current && (command==='stop' || newAddress)) {
  // Verify this running copy through its own local endpoint rather than killing a saved PID.
  const res=await fetch(local+'stop',{method:'POST',headers:{'X-Radiance-Control':'stop'}})
  if (!res.ok) throw new Error('Could not stop the binder.')
  for(let i=0;i<25 && current;i++) {
    await pause(100)
    current=await status()
  }
  if(current) throw new Error('The binder is still closing. Try again in a few seconds.')
}
if (command==='start' && !current) {
  mkdirSync(data,{recursive:true,mode:0o700})
  const log=openSync(join(data,'server.log'),'a',0o600)
  const child=spawn(process.execPath,[join(here,'server.mjs')],{
    cwd:here,detached:true,stdio:['ignore',log,log],
    env:{PATH:process.env.PATH,HOME:process.env.HOME,BINDER_PORT:String(port),BINDER_DATA:data,
      BINDER_ADDRESS:address,BINDER_MOTION_PORT:process.env.BINDER_MOTION_PORT,
      BINDER_MOTION:process.env.BINDER_MOTION,BINDER_OFFLINE:process.env.BINDER_OFFLINE,
      BINDER_ART:process.env.BINDER_ART}
  })
  closeSync(log)
  child.unref()
  for (let i=0;i<45 && !current;i++) {
    await pause(100)
    if (child.exitCode!==null) break
    current=await status()
  }
  if (!current) throw new Error('The binder did not start. See '+join(data,'server.log')+'.')
}
if (current) {
  console.log('Card Binder is running. Open '+local)
  if (current.address==='127.0.0.1') console.log('Connect the Mac to home Wi-Fi and reopen the binder to share it.')
  else console.log('For phones, open Share in the binder and scan the code while on the same Wi-Fi.')
} else console.log('Card Binder is stopped. Saved cards stay on the Mac.')
