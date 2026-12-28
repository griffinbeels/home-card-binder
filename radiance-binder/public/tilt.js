import { printTheme } from './themes.js'

// One enlarged card is active at a time. Reuse the compiled shader when stepping through a binder.
let sharedGlare

// A fine repeating foil stamp. The brighter outline catches a different angle
// from the recessed center. Only special prints have this second texture.
function imprint(theme) {
  const tile=document.createElement('canvas')
  tile.width=tile.height=theme?128:2
  const pen=tile.getContext('2d')
  if (theme && pen && window.Path2D) {
    const mark=new Path2D(theme.stencil)
    for (const [x,y] of [[32,33],[96,97]]) {
      pen.save()
      pen.translate(x,y)
      pen.scale(1.72,1.72)
      pen.fillStyle='#ffffff48'
      pen.strokeStyle='#ffffffd8'
      pen.lineWidth=.88
      pen.lineJoin='round'
      pen.fill(mark,'evenodd')
      pen.stroke(mark)
      pen.restore()
    }
  }
  return tile
}

function foilShader() {
  const canvas=document.createElement('canvas')
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'})
  if (!gl) return null
  const program=gl.createProgram()
  function compile(kind,source) {
    const shader=gl.createShader(kind)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  compile(gl.VERTEX_SHADER,`
    attribute vec2 point;
    varying vec2 uv;
    void main(){
      gl_Position=vec4(point,0.,1.);
      uv=vec2(.5+.5*point.x,.5-.5*point.y);
    }`)
  compile(gl.FRAGMENT_SHADER,`
    precision highp float;
    varying vec2 uv;
    uniform sampler2D ink, stamp;
    uniform vec3 tint;
    uniform vec2 pose, aspect, texel;
    uniform float tier, seed, strength, rotated;
    float noiseAt(vec2 p){
      vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float brightness(vec3 c) {return dot(c,vec3(.28,.58,.14));}
    float light(vec2 q) {return brightness(texture2D(ink,q).rgb);}
    void main(){
      vec2 coord=mix(uv,vec2(uv.y,1.-uv.x),rotated);
      vec3 color=texture2D(ink,coord).rgb;
      float lum=brightness(color);
      float gold=smoothstep(.46,.83,color.r)*smoothstep(.1,.36,color.g-color.b)*
        smoothstep(.24,.56,color.g)*smoothstep(-.05,.1,color.r-color.g);
      vec2 bevel=vec2(light(coord+vec2(texel.x,0.))-light(coord-vec2(texel.x,0.)),
        light(coord+vec2(0.,texel.y))-light(coord-vec2(0.,texel.y)));
      float edge=min(1.,length(bevel)*2.7);
      vec2 relief=mix(bevel,vec2(-bevel.y,bevel.x),rotated);
      float bright=smoothstep(.25,.9,lum);
      float text=aspect.x>1.01 ? .0 : smoothstep(.64,.75,uv.y);
      float pigment=(.09+.72*lum+.42*edge+.25*bright)*mix(1.,.16,text)+gold*.88;
      vec2 p=(uv-.5)*aspect;
      vec2 lamp=pose*.54-p;
      float soft=exp(-3.2*dot(lamp,lamp));
      float grain=noiseAt(floor(p*560.));
      float wave=dot(p,vec2(.87,.48))-dot(pose,vec2(.65,.49))+.035*dot(relief,pose);
      float band=exp(-15.*wave*wave);
      float strip=exp(-390.*(wave-.085)*(wave-.085));
      float metal=step(.5,tier);
      float special=step(2.5,tier);
      float cut=dot(p,vec2(.62,-.79));
      float angle=atan(p.y+.001,p.x+.001);
      float weave=.5+.5*sin(310.*cut+7.*sin(13.*p.y+seed));
      if (tier>4.5) {
        weave=pow(abs(cos(9.*angle+seed*5.)*sin(length(p)*116.-pose.y*3.)),3.);
      } else if (tier>3.5) {
        weave=.5+.5*cos(215.*length(p-vec2(.18,-.16))+12.*sin(7.*angle));
      } else if (tier>2.5) {
        weave=pow(abs(sin(cut*115.)*cos(wave*119.)),3.);
      }
      // Diffraction follows the angle to the lamp. Fine engraved lines and metallic edges
      // catch high-intensity highlights while the lower rules box remains legible.
      float hue=.6*seed+wave*2.6+cut*.28+pose.y*.82+pose.x*.32+weave*.044;
      vec3 rainbow=pow(.51+.49*cos(6.2831853*(hue+vec3(.02,.68,.36))),vec3(1.55));
      vec3 white=vec3(.96,.99,1.);
      vec3 gilded=vec3(1.,.84,.41);
      float lacquer=.12+.095*metal;
      vec3 reflected=white*lacquer*(.31*soft+.41*strip+.15*band);
      float micro=.71+.34*grain+weave*(.16+special*.62);
      float sheen=(.37+.035*tier+.08*special)*(.21*soft+.12+.93*band);
      reflected+=metal*rainbow*pigment*micro*sheen;
      // A raised ink edge facing the light gleams before the opposite edge does.
      float facing=max(0.,dot(relief,normalize(.0001+lamp+.55*pose)));
      float rim=clamp(2.8*facing,0.,1.)*(.35*soft+.19*band)*mix(1.,.17,text);
      reflected+=metal*mix(white,gilded,gold)*(.09*edge*soft+gold*(.19+.72*strip)+bright*.21*strip+rim);
      if (special>.5) {
        // These lines are fixed in paper space. Only the reflected light moves.
        vec2 sheet=p+vec2(seed,seed*.41);
        float stampInk=texture2D(stamp,sheet*4.4).a;
        float crossBand=exp(-32.*pow(abs(cut-dot(pose,vec2(.32,-.57))),2.));
        float mark=stampInk*(.44*band+.72*crossBand)*(.28+.51*bright)*mix(1.,.1,text);
        reflected+=mix(tint,rainbow,.32)*mark;
        reflected+=tint*crossBand*weave*(.07+.08*edge)*mix(1.,.08,text);
        if (tier>3.5) reflected+=gilded*gold*(.14+.52*crossBand);
      }
      // Sparse pinpricks are anchored to the ink, so they twinkle as the viewing angle moves.
      vec2 cell=p*15.;
      float key=noiseAt(floor(cell)+seed);
      vec2 offset=fract(cell)-(.2+.6*fract(vec2(key,key*59.7)));
      float beam=exp(-38.*abs(offset.x)-7.*abs(offset.y))+exp(-38.*abs(offset.y)-7.*abs(offset.x));
      float glint=pow(max(0.,sin(key*55.+pose.x*6.+pose.y*4.)),8.);
      reflected+=metal*white*beam*glint*(.84+special)*(.3+pigment)*step(.53-.18*special,key);
      reflected+=metal*white*pow(grain,20.)*pigment*band*(.11+.21*special);
      reflected=min(vec3(.92),reflected)*strength;
      gl_FragColor=vec4(reflected,max(max(reflected.r,reflected.g),reflected.b));
    }`)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
  const point=gl.getAttribLocation(program,'point')
  gl.enableVertexAttribArray(point)
  gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0)
  const artwork=gl.createTexture(), emboss=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,artwork)
  for (const mode of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,mode,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  const uniform=name=>gl.getUniformLocation(program,name)
  const pose=uniform('pose'),strength=uniform('strength')
  gl.uniform1i(uniform('stamp'),1)
  gl.uniform1i(uniform('ink'),0)
  canvas.addEventListener('webglcontextlost',()=>{sharedGlare=null})
  return {
    canvas,
    load(image,ratio,turn,tier,seed,theme,tile) {
      const side=Math.min(1040,Math.round(Math.max(640,innerHeight*.8)*Math.min(devicePixelRatio,1.5)))
      canvas.width=Math.round(side*Math.min(1,ratio))
      canvas.height=Math.round(side*Math.min(1,1/ratio))
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D,emboss)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tile)
      const tone=parseInt(theme?.shine.slice(1)||'f8fdff',16)
      gl.uniform3f(uniform('tint'),(tone>>16)/255,(tone>>8&255)/255,(tone&255)/255)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D,artwork)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
      gl.uniform2f(uniform('texel'),1.4/image.naturalWidth,1.4/image.naturalHeight)
      gl.uniform2f(uniform('aspect'),Math.max(1,ratio),Math.max(1,1/ratio))
      gl.uniform1f(uniform('rotated'),turn?1:0)
      gl.uniform1f(uniform('tier'),tier)
      gl.uniform1f(uniform('seed'),seed)
    },
    draw(x,y,alpha) {
      gl.uniform2f(pose,x,y)
      gl.uniform1f(strength,alpha)
      gl.drawArrays(gl.TRIANGLES,0,3)
    }
  }
}

// A small, precomputed luminance map keeps the fallback cheap even on older phones.
function foilFallback(image,ratio,turn,tier,theme,tile) {
  const canvas=document.createElement('canvas'),mask=document.createElement('canvas')
  const w=mask.width=canvas.width=Math.round(420*Math.min(1,ratio))
  const h=mask.height=canvas.height=Math.round(420*Math.min(1,1/ratio))
  const ctx=canvas.getContext('2d'),paint=mask.getContext('2d',{willReadFrequently:true})
  if (!ctx || !paint) return null
  if (turn) {paint.translate(w,0);paint.rotate(Math.PI/2)}
  paint.drawImage(image,0,0,turn?h:w,turn?w:h)
  const bitmap=paint.getImageData(0,0,w,h)
  const data=bitmap.data
  for (let j=0;j<data.length;j+=4) {
    const l=.27*data[j]+.61*data[j+1]+.12*data[j+2]
    const gold=data[j]>152 && data[j+1]>98 && data[j+1]-data[j+2]>49
    const rules=ratio<1 && j>data.length*.68
    data[j+3]=gold?255:(27+l*.88)*(rules?.24:1)
  }
  paint.putImageData(bitmap,0,0)
  return {
    canvas,
    draw(x,y,alpha) {
      const u=(.5+x*.58)*w,v=(.5+y*.45)*h
      const tint=ctx.createLinearGradient(u-w*.43,v-h*.14,u+w*.43,v+h*.14)
      const colors=tier ? ['transparent','#94f6ff','#be88ff','#ffd4b7','#faffff','#98ffd8','transparent'] :
        ['transparent','white','transparent']
      colors.forEach((c,i)=>tint.addColorStop(i/(colors.length-1),c))
      ctx.clearRect(0,0,w,h)
      ctx.drawImage(mask,0,0)
      ctx.globalCompositeOperation='source-in'
      ctx.globalAlpha=alpha*(tier?.36+tier*.07:.16)
      ctx.fillStyle=tint
      ctx.fillRect(0,0,w,h)
      ctx.globalCompositeOperation='source-over'
      ctx.globalAlpha=alpha*(tier?.17:.07)
      const lamp=ctx.createRadialGradient(u,v,0,u,v,w*.57)
      lamp.addColorStop(0,'white')
      lamp.addColorStop(1,'transparent')
      ctx.fillStyle=lamp
      ctx.fillRect(0,0,w,h)
      if (theme) {
        ctx.save()
        ctx.globalCompositeOperation='source-atop'
        ctx.globalAlpha=.58
        const scale=Math.min(w,h)/4.4/tile.width
        ctx.scale(scale,scale)
        ctx.fillStyle=ctx.createPattern(tile,'repeat')
        ctx.fillRect(0,0,w/scale,h/scale)
        ctx.restore()
      }
      ctx.globalAlpha=1
    }
  }
}

export function mountTilt(button,card,finish) {
  const image=button.querySelector('img')
  const stage=button.parentElement
  const plane=document.createElement('span')
  const turn=button.classList.contains('turn')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const zoomed=()=>!!button.closest('.zoomed')
  const theme=printTheme(card)
  const tier=finish!=='Foil'?0:({Showcase:3,Signature:4,Ultimate:5}[card.rarity] || (theme?3:card.rarity==='Epic'?2:1))
  const seed=[...(card.setCode||'')+card.code].reduce((v,ch)=>(v*31+ch.charCodeAt(0))%997,0)/997
  let material,frame,previous=0,pointer,blocked=false,disposed=false,sweepFrame
  let x=0,y=0,tx=0,ty=0,sensorX=0,sensorY=0
  const clamp=v=>Math.max(-1,Math.min(1,Number(v)||0))
  const events=new AbortController()
  const on=(name,fn,capture=false)=>button.addEventListener(name,fn,{capture,signal:events.signal})
  const dragAttr=image.getAttribute('draggable')
  image.draggable=false
  button.classList.add('tiltControl')
  stage.classList.add('tiltStage')
  button.style.setProperty('--print-ratio',card.wide||turn?'1.397':'.716')
  plane.className='tiltPlane'
  button.append(plane)
  plane.append(image)

  function render(now) {
    frame=0
    if (disposed) return
    const elapsed=previous?Math.min(60,Math.max(1,now-previous)):16
    const amount=1-Math.exp(-elapsed/(pointer?30:tx||ty?38:61))
    x+=(tx-x)*amount
    y+=(ty-y)*amount
    if (Math.abs(tx-x)<.0015) x=tx
    if (Math.abs(ty-y)<.0015) y=ty
    const tilt=Math.min(1,Math.hypot(x,y))
    const strength=Math.min(1,tilt*2.8)
    const angle=reduced.matches?4:17
    plane.style.transform=tilt?`perspective(1100px) rotateX(${y*angle}deg) rotateY(${-x*angle}deg) scale(${1-tilt*.029})`:''
    plane.style.boxShadow=tilt?`${x*2}px ${y*1.7}px 1px #30254f9c, ${x*8}px ${4+y*7}px ${6+13*tilt}px rgba(19,15,55,${.29*strength})`:''
    if (material) {
      material.canvas.style.visibility=tilt?'visible':'hidden'
      if (tilt) material.draw(x,y,strength)
    }
    previous=now
    if (x!==tx || y!==ty) frame=requestAnimationFrame(render)
  }
  function target(a,b) {
    if (disposed) return
    tx=zoomed()?0:clamp(a)
    ty=zoomed()?0:clamp(b)
    if (!frame && (x!==tx || y!==ty)) frame=requestAnimationFrame(render)
  }
  function stopSweep() {
    cancelAnimationFrame(sweepFrame)
    sweepFrame=null
  }
  function sweep() {
    if (pointer || disposed || zoomed()) return
    stopSweep()
    if (reduced.matches) {
      target(tx>.4?-.58:.58,ty>.12?-.22:.22)
      return
    }
    const begin=performance.now()
    function pass(now) {
      const t=Math.min(1,(now-begin)/2350)
      const angle=2*Math.PI*t
      const ease=Math.sin(Math.PI*t)
      target(sensorX-.84*Math.sin(angle)*Math.sqrt(ease),sensorY+.46*Math.cos(angle)*ease)
      if (t<1 && !disposed) sweepFrame=requestAnimationFrame(pass)
      else {sweepFrame=null;target(sensorX,sensorY)}
    }
    sweepFrame=requestAnimationFrame(pass)
  }
  function prepare() {
    if (disposed || !image.naturalWidth) return
    // A delayed download can replace a temporary label without closing this view.
    material?.canvas.remove()
    material=null
    const ratio=turn?image.naturalHeight/image.naturalWidth:image.naturalWidth/image.naturalHeight
    button.style.setProperty('--print-ratio',ratio)
    const tile=imprint(theme)
    try {
      if (sharedGlare===undefined) sharedGlare=foilShader()
      sharedGlare?.load(image,ratio,turn,tier,seed,theme,tile)
      material=sharedGlare
    } catch {sharedGlare=null}
    if (!material) {
      try {material=foilFallback(image,ratio,turn,tier,theme,tile)} catch {return}
    }
    if (material) {
      material.canvas.style.visibility='hidden'
      material.canvas.setAttribute('aria-hidden','true')
      plane.append(material.canvas)
      if ((x||y) && !frame) frame=requestAnimationFrame(render)
    }
  }
  image.addEventListener('load',prepare,{signal:events.signal})
  if (image.complete) prepare()

  on('pointerdown',event=>{
    if (pointer || !event.isPrimary || event.button!==0 || zoomed()) return
    stopSweep()
    blocked=false
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY,tiltX:x,tiltY:y,rect:button.getBoundingClientRect()}
    button.setPointerCapture(event.pointerId)
  })
  on('pointermove',event=>{
    if (zoomed() || !event.isPrimary) return
    if (!pointer && (event.pointerType!=='mouse'||reduced.matches)) return
    if (pointer && pointer.id!==event.pointerId) return
    if (pointer && !blocked) {
      if (Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)<6) return
      blocked=true
    }
    const r=pointer?.rect||button.getBoundingClientRect()
    if (pointer && event.pointerType!=='mouse') {
      // Fingers can start anywhere without snapping to the nearest corner.
      const travel=Math.min(r.width,r.height)*.49
      target(pointer.tiltX+(event.clientX-pointer.x)/travel,pointer.tiltY+(event.clientY-pointer.y)/travel)
    } else if (!sweepFrame) target(2*(event.clientX-r.left)/r.width-1,2*(event.clientY-r.top)/r.height-1)
  })
  function release(event) {
    if (!pointer || event.pointerId!==pointer.id) return
    pointer=null
    target(sensorX,sensorY)
  }
  on('pointerup',release)
  on('pointercancel',release)
  on('lostpointercapture',release)
  on('pointerleave',()=>{if (!pointer && !sweepFrame) target(sensorX,sensorY)})
  on('keydown',event=>{
    const delta={ArrowLeft:[-.22,0],ArrowRight:[.22,0],ArrowDown:[0,.22],ArrowUp:[0,-.22]}
    if (zoomed() || !event.shiftKey || !Object.hasOwn(delta,event.key)) return
    event.preventDefault()
    event.stopPropagation()
    stopSweep()
    const [dx,dy]=delta[event.key]
    target(tx+dx,ty+dy)
  })
  on('click',event=>{
    if (blocked && event.detail>0) {
      event.preventDefault()
      event.stopImmediatePropagation()
    }
    blocked=false
  },true)
  return {
    sweep,
    setTilt(a,b) {
      sensorX=clamp(a)
      sensorY=clamp(b)
      if (!pointer && !sweepFrame) target(sensorX,sensorY)
    },
    reset() {
      stopSweep()
      sensorX=sensorY=0
      target(0,0)
    },
    destroy() {
      if (disposed) return
      disposed=true
      stopSweep()
      cancelAnimationFrame(frame)
      events.abort()
      if (pointer && button.hasPointerCapture(pointer.id)) button.releasePointerCapture(pointer.id)
      if (dragAttr===null) image.removeAttribute('draggable')
      else image.setAttribute('draggable',dragAttr)
      plane.replaceWith(image)
      button.classList.remove('tiltControl')
      button.style.removeProperty('--print-ratio')
      stage.classList.remove('tiltStage')
    }
  }
}
