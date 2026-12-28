import { randomUUID } from 'node:crypto'
import { closeSync, lstatSync, mkdirSync, openSync, readSync, renameSync, statfsSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import gallery from './gallery-images.json' with {type:'json'}
import printings from './print-images.json' with {type:'json'}
import references from './reference-images.json' with {type:'json'}
import { imageFile } from './public/model.js'

// The release contains public asset IDs, never files, URLs from a client, or
// search results. Resolve the full set and print code before contacting a CDN.
export function pictureFor(set, code) {
  const reference = references[set]?.[code]
  const key = typeof reference==='string' ? reference : code
  const asset = gallery[set]?.[key]
  if (typeof asset==='string' && /^[a-f0-9]{40}-\d{3,4}x\d{3,4}$/.test(asset)) {
    return {id:asset, provider:'gallery', reference,
      url:`https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/${asset}.png?accountingTag=RB&fm=webp&q=86`}
  }
  const image = reference?.image || printings[set]?.[key]
  if (typeof image==='string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(image)) {
    return {id:image, provider:'printing', reference,
      url:`https://openrift.app/media/cards/${image}-full.webp`}
  }
}

const limit = 4 * 1024 * 1024
// The user agent links to this public project, never the private host.
const headers = {'User-Agent':'HomeCardBinder/2.1 (+https://api.github.com/repositories/1514748456)',Accept:'image/webp'}

function validHeader(data,size) {
  return size>=32 && size<=limit && data.toString('ascii',0,4)==='RIFF' && data.readUInt32LE(4)+8===size &&
    data.toString('ascii',8,12)==='WEBP' && ['VP8 ','VP8L','VP8X'].includes(data.toString('ascii',12,16)) &&
    data.readUInt32LE(16)<=size-20
}

function cached(file) {
  try {
    const stat=lstatSync(file,{throwIfNoEntry:false})
    if (!stat?.isFile() || stat.size<32 || stat.size>limit) return false
    const fd=openSync(file,'r')
    try {
      const header=Buffer.alloc(32)
      return readSync(fd,header)===header.length && validHeader(header,stat.size)
    } finally {closeSync(fd)}
  } catch {return false}
}

function hasSpace(directory) {
  try {
    const {bavail,bsize}=statfsSync(directory)
    // Leave room for the collection, backups and any in-flight artwork writes.
    return bavail*bsize>64*1024*1024
  } catch {return false}
}

async function download(response) {
  if (response.status!==200 || response.headers.get('content-type')?.split(';')[0]!=='image/webp' ||
      Number(response.headers.get('content-length'))>limit) {
    await response.body?.cancel()
    throw new Error('Artwork unavailable')
  }
  const chunks=[]
  let size=0
  for await (const chunk of response.body) {
    size+=chunk.length
    if (size>limit) throw new Error('Image exceeds cache limit')
    chunks.push(chunk)
  }
  const data=Buffer.concat(chunks,size)
  if (!validHeader(data,size)) throw new Error('Invalid or incomplete WebP')
  return data
}

function save(file,bytes) {
  const tmp=file+'.'+randomUUID()+'.part'
  try {
    writeFileSync(tmp,bytes,{flag:'wx',mode:0o600})
    renameSync(tmp,file)
  } finally {
    try {unlinkSync(tmp)} catch {}
  }
}

// Limit both concurrent requests and start rate. Visible cards get priority
// over the one-at-a-time gallery warm-up. A slow provider cannot block the other.
function channel(parallel,spacing) {
  return {parallel,spacing,active:0,last:0,failures:0,resumeAt:0,queue:new Set(),timer:null}
}

export function openArtwork({directory,mode='auto',fetcher=fetch,onReady=()=>{},wait=1400}) {
  if (!['auto','visible','gallery','off'].includes(mode)) {
    throw new Error('Choose auto, visible, gallery or off for BINDER_ART.')
  }
  const channels={gallery:channel(4,85),printing:channel(2,280)}
  const assets=new Map(), routes=new Map(), warm=[]
  const stop=new AbortController()
  let timer, warming=false, local=0, storageIssue=false, readable=false
  // The cache is optional. A full disk or a bad mount must not block a save.
  try {
    if (mode!=='off') mkdirSync(directory,{recursive:true,mode:0o700})
    readable=!!lstatSync(directory,{throwIfNoEntry:false})?.isDirectory()
    storageIssue=mode!=='off' && (!readable || !hasSpace(directory))
  } catch {storageIssue=true}

  function register(cards,files) {
    for (const card of cards) {
      const route=imageFile(card)
      if (files.has(route)) {local++;continue}
      const source=pictureFor(card.setCode,card.code)
      if (!source) continue
      const {id,provider,reference}=source
      // A manual image for this exact printing already won above. A local
      // comparison print is also preferable to a second copy from the web.
      const compare=typeof reference==='string' ? files.get(imageFile({setCode:card.setCode,code:reference})) : null
      if (compare) {
        card.artReference={code:reference}
        routes.set(route,{file:compare,saved:true})
        continue
      }
      const allowed=mode!=='off' && (provider==='gallery' || mode!=='gallery')
      let entry=assets.get(id)
      if (!entry) {
        const file=join(directory,id+'.webp')
        const saved=readable && cached(file)
        entry={...source,file,allowed,saved,pending:null,retryAt:0,waiting:new Set()}
        assets.set(id,entry)
        // Community print previews are never bulk downloaded.
        if (!saved && provider==='gallery' && ['auto','gallery'].includes(mode)) warm.push(entry)
      }
      if (!entry.saved && !allowed) continue
      if (typeof reference==='string') card.artReference={code:reference}
      else if (reference) {
        card.artReference={note:reference.note}
        if (reference.wide) card.wide=true
      }
      routes.set(route,entry)
    }
  }

  function schedule(source) {
    if (source.timer || source.active>=source.parallel || !source.queue.size || stop.signal.aborted) return
    const after=Math.max(source.last+source.spacing,source.resumeAt)-Date.now()
    if (after>0) {
      source.timer=setTimeout(()=>{source.timer=null;schedule(source)},after)
      source.timer.unref()
      return
    }
    const item=source.focus || source.queue.values().next().value
    source.focus=null
    source.queue.delete(item)
    source.last=Date.now()
    source.active++
    void load(item,source).finally(()=>{
      source.active--
      item.resolve(item.saved ? item.file : null)
      item.pending=item.resolve=null
      schedule(source)
    })
    schedule(source)
  }

  async function load(item,source) {
    if (storageIssue || !hasSpace(directory)) {
      storageIssue=true
      return
    }
    try {
      const response=await fetcher(item.url,{headers,redirect:'error',
        signal:AbortSignal.any([stop.signal, AbortSignal.timeout(9000)])})
      if (response.status===429 || response.status===503) {
        const retry=response.headers.get('retry-after')
        const seconds=Number(retry) || (Date.parse(retry)-Date.now())/1000
        source.resumeAt=Date.now()+Math.min(86400,Math.max(60,seconds||0))*1000
      }
      const data=await download(response)
      if (stop.signal.aborted) return
      try {save(item.file,data)} catch {storageIssue=true;return}
      item.saved=true
      item.retryAt=0
      source.failures=0
      for (const route of item.waiting) onReady(route)
      item.waiting.clear()
    } catch {
      if (stop.signal.aborted) return
      item.retryAt=Date.now()+60000
      // Pause a disconnected provider instead of trying the entire gallery.
      if (++source.failures>=3) source.resumeAt=Math.max(source.resumeAt,item.retryAt)
    }
  }

  function request(item) {
    if (!item.pending) {
      item.pending=new Promise(resolve=>{item.resolve=resolve})
      const source=channels[item.provider]
      source.queue.add(item)
      schedule(source)
    }
    return item.pending
  }

  async function read(route,focus=false) {
    const item=routes.get(route)
    if (!item) return null
    if (item.saved) {
      if (!item.provider || cached(item.file)) return item.file
      item.saved=false
    }
    if (storageIssue || stop.signal.aborted || !item.allowed) return null
    const source=channels[item.provider]
    if (item.retryAt>Date.now() || source.resumeAt>Date.now()) {
      item.waiting.add(route)
      return null
    }
    // A slow internet connection must not use every browser connection.
    // Show a label briefly and refresh just this picture when the host saves it.
    if (focus && (!item.pending || source.queue.has(item))) source.focus=item
    let timeout
    const fallback=new Promise(resolve=>{timeout=setTimeout(resolve,wait,null)})
    const file=await Promise.race([request(item),fallback])
    clearTimeout(timeout)
    if (!file) item.waiting.add(route)
    return file
  }

  function start() {
    if (timer || !warm.length || stop.signal.aborted || storageIssue) return
    const source=channels.gallery
    timer=setInterval(async()=>{
      if (storageIssue) {clearInterval(timer);timer=null;return}
      if (warming || source.active || source.queue.size || source.resumeAt>Date.now()) return
      while (warm.length && (warm[0].saved || warm[0].retryAt)) warm.shift()
      if (!warm.length) {clearInterval(timer);timer=null;return}
      warming=true
      try {await request(warm.shift())} finally {warming=false}
    },280)
    timer.unref()
  }

  function retry() {
    if (storageIssue || stop.signal.aborted) return
    for (const item of assets.values()) {
      if (item.saved || item.pending || !item.allowed || item.retryAt>Date.now()) continue
      const source=channels[item.provider]
      if (source.resumeAt>Date.now()) continue
      if (item.waiting.size) request(item)
      else if (item.retryAt && item.provider==='gallery' && mode!=='visible') {
        item.retryAt=0
        warm.push(item)
      }
    }
    start()
  }

  function status() {
    let galleryCount=0, galleryReady=0, saved=0, errors=0
    for (const item of assets.values()) {
      if (item.saved) saved++
      if (item.retryAt) errors++
      if (item.provider==='gallery') {
        galleryCount++
        if (item.saved) galleryReady++
      }
    }
    return {mode,saved,local,galleryCount,galleryReady,errors,storageIssue}
  }

  function available(cards) {
    return cards.filter(card=>routes.get(imageFile(card))?.saved).map(card=>card.code)
  }

  function close() {
    stop.abort()
    clearInterval(timer)
    for (const source of Object.values(channels)) {
      clearTimeout(source.timer)
      for (const item of source.queue) item.resolve(null)
      source.queue.clear()
    }
  }
  return {register,read,start,retry,status,available,close}
}
