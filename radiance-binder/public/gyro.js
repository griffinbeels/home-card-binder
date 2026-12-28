// W3C Device Orientation uses intrinsic Z-X'-Y'' rotations. Compare screen normals
// in the first sample's frame so alpha wrapping and beta near 90° do not cause jumps.
// https://www.w3.org/TR/orientation-event/#deviceorientation
const rad=Math.PI/180
const screenAngle=()=>window.screen?.orientation?.angle ?? window.orientation ?? 0
function reading({alpha,beta,gamma}) {
  if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return null
  const b=beta*rad,g=gamma*rad
  return {
    heading:Number.isFinite(alpha)?alpha*rad:null,
    sb:Math.sin(b),cb:Math.cos(b),sg:Math.sin(g),cg:Math.cos(g),screen:screenAngle()
  }
}

function tiltFrom(origin,now) {
  const a=(now.heading??0)-(origin.heading??0)
  const x=Math.cos(a)*now.sg+Math.sin(a)*now.sb*now.cg
  const y=Math.sin(a)*now.sg-Math.cos(a)*now.sb*now.cg
  const z=now.cb*now.cg
  const nx=origin.cg*x+origin.sg*(origin.sb*y-origin.cb*z)
  const ny=origin.cb*y+origin.sb*z
  const angle=now.screen*rad
  const c=Math.cos(angle),s=Math.sin(angle)
  // A one-degree dead zone filters hand tremor. Full effect at about 22 degrees.
  const axis=v=>Math.sign(v)*Math.min(1,Math.max(0,Math.abs(v)-.0175)/.357)
  return [axis(-nx*c+ny*s),axis(nx*s+ny*c)]
}

export function createMotion() {
  const available=!!(window.isSecureContext && window.DeviceOrientationEvent)
  const listeners=new Set()
  const report=message=>listeners.forEach(fn=>fn(message))
  let handle=null,enabled=false,requesting=false,hidden=false
  let baseline=null,lastX=0,lastY=0,timeout,session,sensors

  function recenter() {
    clearTimeout(timeout)
    baseline=null
    lastX=lastY=0
    handle?.reset()
    if (sensors) timeout=setTimeout(()=>disable('No motion data arrived. Drag the card to tilt it.'),3200)
  }

  function sample(event) {
    if (!sensors || !handle) return
    const next=reading(event)
    if (!next) return
    if (!baseline || baseline.screen!==next.screen || (baseline.heading===null)!==(next.heading===null)) {
      clearTimeout(timeout)
      baseline=next
      lastX=lastY=0
      handle.setTilt(0,0)
      return
    }
    const [x,y]=tiltFrom(baseline,next)
    const returningToCenter=!x && !y && (lastX || lastY)
    if (!returningToCenter && Math.abs(x-lastX)+Math.abs(y-lastY)<.006) return
    lastX=x
    lastY=y
    // The tilt renderer interpolates these values on its next frame.
    handle.setTilt(x,y)
  }

  function visibility() {
    if (!session || hidden || document.hidden) {
      if (sensors) {
        sensors.abort()
        sensors=null
        recenter()
      }
      return
    }
    if (sensors) return
    sensors=new AbortController()
    const options={signal:sensors.signal,passive:true}
    window.addEventListener('deviceorientation',sample,options)
    window.screen?.orientation?.addEventListener?.('change',recenter,options)
    window.addEventListener('orientationchange',recenter,options)
    recenter()
  }

  function start() {
    if (!enabled || !handle || session) return
    session=new AbortController()
    const options={signal:session.signal}
    hidden=false
    document.addEventListener('visibilitychange',visibility,options)
    window.addEventListener('pagehide',()=>{hidden=true;visibility()},options)
    window.addEventListener('pageshow',()=>{hidden=false;visibility()},options)
    visibility()
  }
  function stop() {
    session?.abort()
    session=null
    visibility()
  }
  function disable(reason) {
    enabled=false
    stop()
    report(reason)
    return false
  }

  return {
    get enabled() {return enabled},
    get available() {return available},
    onStatus(fn) {
      listeners.add(fn)
      return ()=>listeners.delete(fn)
    },
    connect(next) {
      if (next===handle) return
      stop()
      handle=next
      start()
    },
    disconnect() {
      stop()
      handle=null
    },
    async toggle() {
      if (enabled) return disable('Motion is off. Drag the card to tilt it.')
      if (requesting) return false
      if (!available) return disable(window.isSecureContext?
        'This browser does not support motion. Drag the card to tilt it.' :
        'Open the secure link to use motion. You can still drag the card.')
      requesting=true
      try {
        // Call immediately in the tap handler. Only the explicit button may prompt.
        const device=window.DeviceOrientationEvent
        if (typeof device.requestPermission==='function' && await device.requestPermission()!=='granted') {
          return disable('Motion access was denied. Drag the card to tilt it.')
        }
        enabled=true
        start()
        report('Motion is on. Tilt your phone to move the card.')
        return true
      } catch {
        return disable('Motion could not start. Drag the card to tilt it.')
      } finally {requesting=false}
    }
  }
}
