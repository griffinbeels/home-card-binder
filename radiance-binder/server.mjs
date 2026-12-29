import { createServer } from 'node:http'
import { createServer as createSecureServer } from 'node:https'
import { localCertificate } from './wifi-tls.mjs'
import { randomBytes } from 'node:crypto'
import { networkConfig, loopback } from './network.mjs'
import { webFiles } from './web-files.mjs'
import { displayArt } from './labels.mjs'
import { openArtwork } from './artwork.mjs'
import { existsSync, mkdirSync, mkdtempSync, rmSync, readFileSync, writeFileSync, createReadStream, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, extname, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import QRCode from 'qrcode-generator'
import { openBinder } from './collection.mjs'
import { openMarket } from './market.mjs'
import { quote, summary } from './public/model.js'
import { sets, setFolder } from './sets.mjs'

const root = dirname(fileURLToPath(import.meta.url))
const {address,port,motionPort,wifi,preview,testing,container,local,sameNetwork}=networkConfig()
const mode=preview?'preview':local?'local':container?'container':'auto'
const updates=!testing && process.env.BINDER_OFFLINE!=='1'
function dataFolder() {
  if (preview) {
    // Only a directory created here may be removed. Ignore any inherited save path.
    const folder=mkdtempSync(join(tmpdir(),'card-binder-preview-'))
    process.once('exit',()=>rmSync(folder,{recursive:true,force:true}))
    return folder
  }
  if (testing && !process.env.BINDER_DATA) throw new Error('Set BINDER_DATA to a separate test folder.')
  return process.env.BINDER_DATA || join(root, 'data')
}
const dataDir=dataFolder()
const publicDir = join(root, 'public')
// A test binder must never inherit private legacy artwork from this checkout.
const legacyArtDir = testing ? join(dataDir,'public') : publicDir
const legacyHeaders = new Set(['riftbound.webp','seraphine.webp'])
const siteFiles = new Set([...webFiles, ...legacyHeaders])
const contentTypes = {
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8','.mp3':'audio/mpeg'
}
mkdirSync(dataDir, { recursive:true, mode:0o700 })
const linkFile = join(dataDir, 'link.txt')
if (!existsSync(linkFile)) writeFileSync(linkFile, randomBytes(12).toString('base64url'), { mode:0o600, flag:'wx' })
const key = readFileSync(linkFile, 'utf8').trim()
if (!/^[\w-]{16}$/.test(key)) throw new Error('Invalid saved binder link')
const prefix = '/' + key + '/'
const link = 'http://' + address + ':' + port + prefix
function qrCode(text) {
  const qr=QRCode(0,'M')
  qr.addData(text)
  qr.make()
  return Buffer.from(qr.createDataURL(10,40).split(',')[1],'base64')
}
const qrGIF=qrCode(link)
let secureLink, secureQR, fingerprint
const subscribers = new Map()
const packet = obj => 'data: ' + JSON.stringify(obj) + '\n\n'
const artFiles = new Map(), labels = new Map()
const artwork = openArtwork({
  directory:join(dataDir,'art-cache'),
  mode:updates ? process.env.BINDER_ART : 'off',
  onReady(route) {
    // A slow image may be visible in another set's celebration. Refresh only
    // that route, never a collection, a transaction or a whole screen.
    for (const res of subscribers.keys()) res.write('event: art\ndata: '+route+'\n\n')
  }
})
const books = new Map()
for (const {info,catalog,groups} of sets) {
  const dir = setFolder(dataDir,info.code)
  mkdirSync(dir,{recursive:true,mode:0o700})
  const binder = openBinder(catalog,join(dir,'binder.json'))
  const art = displayArt(catalog,legacyArtDir,dir)
  artwork.register(catalog.cards,art.files)
  for (const [path,file] of art.files) artFiles.set(path,file)
  for (const [path,label] of art.labels) labels.set(path,label)
  const market = openMarket(join(dir,'market.json'),catalog,groups,data=>broadcast(info.code,{market:data}))
  books.set(info.code,{info,catalog,binder,market,art:art.info})
}
function progress() {
  return [...books.values()].map(({info,catalog,binder,market})=>{
    const {baseCount,collected,total,priced,unpriced}=summary(catalog,binder.state,market.data.prices)
    return {...info,baseCount,ownedCount:collected.length,revision:binder.state.revision,
      asOf:market.data.asOf,total,priced,unpriced}
  })
}
function broadcast(code,event) {
  const sets=progress()
  const own=packet({setCode:code,sets,...event})
  // Send an event to other sets without replacing their local view, revision,
  // prices or undo history. A reconnect only receives a quiet snapshot.
  const {catalog,binder,market,info}=books.get(code)
  const change=event.change
  const card=change && catalog.cards.find(c=>c.code===change.code)
  const other=packet({sets,other:change||event.started ? {
    name:info.name,code,change,started:event.started,card,
    price:card && quote(card,binder.state.owned,market.data.prices)
  }:undefined})
  for (const [res,view] of subscribers) res.write(view===code?own:other)
}
const localHosts = new Set([loopback, 'localhost'].map(ip => ip + ':' + port))
function reply(res,status,body) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8'})
  res.end(JSON.stringify(body))
}

async function handle(req, res) {
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
  res.setHeader('Cache-Control','no-store')
  const host = req.headers.host
  const ip = req.socket.remoteAddress
  const secure=!!req.socket.encrypted
  const here=container ? req.socket.localPort===4867 : ip===loopback && req.socket.localAddress===loopback
  const valid=here ? localHosts.has(host) : wifi && host===address+':'+(secure?motionPort:port)
  if (!sameNetwork(ip) || !valid) return reply(res,403,{error:'Use the home Wi-Fi link.'})
  const path = req.url.split('?')[0]
  if (here) {
    if (path === '/health') return reply(res,200,{app:'radiance', address, port, pid:process.pid})
    if (!container && path === '/stop' && req.method === 'POST' && !req.headers.origin && req.headers['x-radiance-control']==='stop') {
      reply(res,200,{stopped:true})
      stop()
      return
    }
  }
  if ((path === '/' && here) || path === prefix.slice(0,-1)) {
    const requestSet = new URLSearchParams(req.url.slice(path.length)).get('set')
    res.writeHead(302,{Location:prefix+(books.has(requestSet)?'?set='+requestSet:'')})
    return res.end()
  }
  if (!path.startsWith(prefix)) return reply(res,404,{error:'Scan the QR code on the host to open this binder.'})
  const route = path.slice(prefix.length) || 'index.html'
  const requested = new URLSearchParams(req.url.slice(path.length)).getAll('set')
  const code = requested.length ? requested[0] : 'RAD'
  if (requested.length>1 || !books.has(code)) return reply(res,400,{error:'Unknown card set.'})
  const {catalog,binder,market,art}=books.get(code)
  const setup=route==='api/start-list'
  if (req.method === 'PUT' && (route === 'api/card' || setup)) {
    if (req.headers.origin !== (secure?'https://':'http://') + host || req.headers['content-type'] !== 'application/json') {
      return reply(res,403,{error:'Open the local binder before making changes.'})
    }
    let raw = ''
    req.setEncoding('utf8')
    for await (const piece of req) {
      raw += piece
      if (raw.length > (setup?12000:512)) return reply(res,413,{error:'That entry is too long.'})
    }
    let input
    try { input = JSON.parse(raw) } catch { return reply(res,400,{error:'Could not read the card.'}) }
    const result = setup?binder.initialize(input):binder.update(input)
    reply(res,result.status,{...result,setCode:code,sets:progress()})
    if (result.change) broadcast(code,{state:result.state,change:result.change})
    if (result.started) broadcast(code,{state:result.state,started:true,operation:result.operation})
    return
  }
  if (!['GET','HEAD'].includes(req.method)) return reply(res,405,{error:'Unsupported request.'})
  if (route === 'api/start') {
    artwork.start()
    if (updates) {
      void market.check()
      // Keep the all-sets total fresh when a collector stays on one set.
      for (const book of books.values()) {
        if (book.market!==market && Object.keys(book.binder.state.owned).length) void book.market.check()
      }
    }
    const available=artwork.available(catalog.cards)
    return reply(res,200,{catalog, sets:progress(), state:binder.state, market:market.data, link, wifi:!!wifi, secureLink, fingerprint,
      local:here, art:{...art,available,count:art.count+available.length}, updates, mode})
  }
  if (route === 'api/art') return reply(res,200,artwork.status())
  if (route === 'api/state') return reply(res,200,{setCode:code,sets:progress(),state:binder.state,market:market.data})
  if (route === 'backup-all.json' && here) {
    res.setHeader('Content-Disposition','attachment; filename="binder-all.json"')
    const collections=Object.fromEntries([...books].map(([id,b])=>[id,b.binder.state]))
    return reply(res,200,{schema:2,collections})
  }
  if (route === 'backup.json' && here) {
    res.setHeader('Content-Disposition','attachment; filename="binder.json"')
    return reply(res,200,code==='RAD'?binder.state:{schema:2,collections:{[code]:binder.state}})
  }
  if (route === 'api/live') {
    res.writeHead(200, {'Content-Type':'text/event-stream','Cache-Control':'no-store, no-transform','Connection':'keep-alive'})
    res.write('retry: 1200\n' + packet({setCode:code,sets:progress(),state:binder.state,market:market.data,available:artwork.available(catalog.cards)}))
    subscribers.set(res,code)
    res.on('close', () => subscribers.delete(res))
    return
  }
  if (route === 'phone.gif' || (route==='motion.gif' && secureQR)) {
    res.writeHead(200,{'Content-Type':'image/gif'})
    return res.end(route==='motion.gif'?secureQR:qrGIF)
  }
  if (route==='Radiance.cer' && here && secureLink) {
    res.writeHead(200,{'Content-Type':'application/pkix-cert','Content-Disposition':'attachment; filename="Radiance.cer"'})
    return res.end(readFileSync(join(dataDir,'tls','Radiance.cer')))
  }
  if (!siteFiles.has(route) && !labels.has(route) && !artFiles.has(route)) return reply(res,404,{error:'File not found.'})
  const label=labels.get(route)
  const downloaded=label && await artwork.read(route,new URLSearchParams(req.url.slice(path.length)).has('focus'))
  const file=label ? downloaded : artFiles.get(route) || join(legacyHeaders.has(route)?legacyArtDir:publicDir,route)
  const stat=file && statSync(file,{throwIfNoEntry:false})
  if (label && (!downloaded || !stat?.isFile())) {
    res.writeHead(200,{'Content-Type':'image/svg+xml','Cache-Control':'private, no-store'})
    return res.end(label)
  }
  const type = extname(file)
  if (!stat?.isFile()) return reply(res,404,{error:'File not found.'})
  const card=artFiles.has(route) || !!downloaded
  const cache = card ? 'private, no-cache' : ['.webp','.ttf','.png','.mp3'].includes(type) ? 'private, max-age=604800' : 'no-cache'
  if (card) {
    const etag=`"${stat.size}-${stat.mtimeMs}-${stat.ino}"`
    res.setHeader('ETag',etag)
    if (req.headers['if-none-match']===etag) {
      res.writeHead(304,{'Cache-Control':cache})
      return res.end()
    }
  }
  res.writeHead(200,{'Content-Type':contentTypes[type],'Content-Length':stat.size,'Cache-Control':cache})
  if (req.method === 'HEAD') return res.end()
  createReadStream(file).on('error',()=>res.destroy()).pipe(res)
}
const servers = []
function serve(req,res) {
  handle(req,res).catch(err => {
    console.error(new Date().toISOString(),err.message)
    if (!res.headersSent) reply(res,500,{error:'Could not save to the host. Please try again.'})
    else res.destroy()
  })
}
// Separate the private entry point from the invitation-only LAN listener,
// even when Docker rewrites both client addresses to the same gateway.
const bindings=container ? [['0.0.0.0',4867],...(wifi?[['0.0.0.0',4868]]:[])] :
  Array.from(new Set([loopback,address]),ip=>[ip,port])
for (const [ip,bindPort] of bindings) {
  const server = createServer(serve)
  try {
    await new Promise((resolve,reject) => server.once('error',reject).listen(bindPort,ip,resolve))
  } catch (error) {
    stop()
    if (error.code!=='EADDRINUSE') throw error
    console.error('Port '+bindPort+' is in use. Check the running binder or choose another BINDER_PORT with its own BINDER_DATA folder.')
    process.exit(1)
  }
  servers.push(server)
}
// A trusted secure origin is required to use phone motion sensors. TLS is
// optional. The ordinary Wi-Fi binder can always use touch to tilt instead.
if (wifi && !container && process.env.BINDER_MOTION!=='0') {
  try {
    const pair=localCertificate(dataDir,address)
    const secure=createSecureServer({key:pair.key,cert:pair.cert,minVersion:'TLSv1.2'},serve)
    await new Promise((resolve,reject)=>secure.once('error',reject).listen(motionPort,address,resolve))
    servers.push(secure)
    secureLink='https://'+address+':'+motionPort+prefix
    fingerprint=pair.fingerprint
    secureQR=qrCode(secureLink)
    writeFileSync(join(dataDir,'motion.gif'),secureQR,{mode:0o600})
  } catch (error) {
    console.warn('Phone tilt over HTTPS is unavailable. Drag still works.',error.code||'Check local TLS support.')
  }
}
writeFileSync(join(dataDir,'phone.gif'),qrGIF,{mode:0o600})
console.log('Card Binder is ready at http://127.0.0.1:' + port + '/')
if (preview) console.log('Temporary preview on this computer. Ctrl+C discards these edits. Use npm start to keep a collection.')
else if (wifi) console.log('For phones on this Wi-Fi, open Share on the host and scan its QR code.')
else if (!testing) console.log('Only this computer can connect. See README.md for Wi-Fi setup.')

setInterval(() => {
  for (const res of subscribers.keys()) res.write(': heartbeat\n\n')
  if (subscribers.size) artwork.retry()
  if (updates) for (const code of new Set(subscribers.values())) void books.get(code).market.check()
}, 15000).unref()
function stop() {
  artwork.close()
  for (const res of subscribers.keys()) res.end()
  for (const server of servers) server.close()
}
process.on('SIGINT',stop)
process.on('SIGTERM',stop)
