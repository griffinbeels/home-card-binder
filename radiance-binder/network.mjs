import { networkInterfaces } from 'node:os'
import { isIPv4 } from 'node:net'
import pkg from '../package.json' with { type:'json' }

// Identify this project to data providers without sending a private binder URL.
export const userAgent = 'HomeCardBinder/' + pkg.version + ' (+https://api.github.com/repositories/1514748456)'
export const loopback='127.0.0.1'
const privateIP=ip=>isIPv4(ip) && /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(ip)
const virtual=/^(?:awdl|llw|utun|tun|tap|tailscale|zerotier|zt|wg|br-|bridge|docker|veth|virbr|vethernet|vbox|vmnet|virtualbox|vpn|podman|ham|hyper-v)/i
const wireless=/^(wi-?fi|wireless|wl|airport|en0)/i
const numeric=ip=>ip.split('.').reduce((n,part)=>(n<<8)|Number(part),0)

function portNumber(value,name) {
  if (!/^[1-9]\d{0,4}$/.test(value) || Number(value)>65535) {
    throw new Error(name+' must be a port number from 1 to 65535.')
  }
  return Number(value)
}

export function networkConfig({env=process.env,args=process.argv.slice(2),interfaces=networkInterfaces()}={}) {
  const preview=args.includes('--preview')
  const testing=preview || args.includes('--test-local')
  const container=!testing && args.includes('--container')
  const local=testing || args.includes('--local')
  const port=portNumber(env.BINDER_PORT??(preview?4870:4867),'BINDER_PORT')
  const motionPort=portNumber(env.BINDER_MOTION_PORT??4877,'BINDER_MOTION_PORT')
  const requested=local?'':env.BINDER_ADDRESS
  if (requested && requested!==loopback && !privateIP(requested)) {
    throw new Error('BINDER_ADDRESS must be a private IPv4 address on this host.')
  }
  const addresses=Object.entries(interfaces).flatMap(([name,items])=>
    (items||[]).filter(a=>!a.internal && privateIP(a.address) && isIPv4(a.netmask) && a.netmask!=='0.0.0.0')
      .map(a=>({...a,name})))
  const available=addresses.filter(a=>!virtual.test(a.name))
  let wifi
  if (!local && requested!==loopback) {
    if (container) wifi=requested?{address:requested}:undefined
    else if (requested) {
      wifi=addresses.find(a=>a.address===requested)
      if (!wifi) throw new Error('BINDER_ADDRESS is not assigned to this host. Check the network address.')
    } else {
      // Use a single home interface. On ambiguous hosts, ask for an explicit address.
      const preferred=available.filter(a=>wireless.test(a.name))
      if (preferred.length===1) wifi=preferred[0]
      else if (available.length===1) wifi=available[0]
    }
  }
  const address=wifi?.address??loopback
  function sameNetwork(ip) {
    if (ip===loopback) return true
    // Compose maps a separate, loopback-only host port for the local entry point.
    // Docker Desktop may replace the source address with its private gateway.
    if (container) return privateIP(ip)
    if (!wifi || !privateIP(ip)) return false
    return ((numeric(address)^numeric(ip)) & numeric(wifi.netmask))===0
  }
  return {address,port,motionPort,wifi,preview,testing,container,local,sameNetwork}
}
