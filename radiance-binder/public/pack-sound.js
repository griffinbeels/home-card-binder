// One steady crystal sample carries the pitch. Foley can vary freely underneath
// it. A pack chooses its starting register once, never again between cards.
export const registers=[.945,.974,1,1.027,1.052]
export function packPitch(index,register=1) {
  const step=Math.max(0,Math.min(13,index))
  const climb=step*1.23+.073*Math.max(0,step-9)**2
  return register*.66*2**(climb/12)
}

// Return short sound effects in seconds from the gesture. The wind-up starts
// at the previous pitch and stops just below the card that will be revealed.
export function packEffects(kind,{index=0,from=0,level=0,register=1,duration=0},pick,random=Math.random) {
  const cues=[]
  const add=(key,gain,rate,delay=0)=>cues.push({key,gain,rate,delay})
  const tone=packPitch(index,register)
  const foil=(rate,delay=0,scale=1)=>{
    const flip=pick('flip')
    add(flip,(flip==='flip0'?.064:.20)*scale,rate,delay)
  }
  const vary=.97+random()*.06
  if (kind==='slice') foil(.85*vary,0,1.4)
  if (kind==='tear') {
    add(pick('tear'),.64,.92*vary)
    add('shine3',.23,tone*.78,.046)
  }
  if (kind==='build' && duration>0) {
    const previous=packPitch(from,register)
    const skip=index-from>1
    const steps=skip?Math.min(4,index-from-1):0
    if (level>=2) add('rise',.33,register*vary*.97)
    if (steps) for (let n=1;n<=steps;n++) {
      const t=n/(steps+1)
      add('shine3',.095+t*.073,previous*(tone/previous)**t,duration*t*.9)
      foil((.78+index*.025)*vary,duration*t*.85,.48)
    }
    if (!skip && index>=10) {
      // A soft lead-in as the foil, rare and flex slots slide into view.
      foil((.81+index*.02)*vary,.015,.8)
      add('shine3',.14,Math.sqrt(previous*tone),duration*.4)
    }
  }
  if (kind==='show') {
    add('shine3',.40+.125*index/13,tone)
    foil((.78+.038*index)*vary)
    if (index===0) foil(.90*vary,.074,.68)
    if (level>0) add('pop',level>=2?.28:.18,(.86+.029*index)*vary,.044)
    if (level>=2) {
      // Keep early alternate runes below the next step. Reserve the bright
      // upper accent and its long tail for the very last card.
      add('chime',index===13?.24:.13,(.95+index*.027)*vary,.17+random()*.04)
      if (index===13) {
        add('shine3',.17,tone*1.5,.145)
        if (level===3) {
          add('pop',.18,1.38*vary,.42)
          add('shine3',.115,tone*1.66,.52+random()*.06)
        }
      }
    }
  }
  if (kind==='recap') {
    foil(1.14*vary)
    foil(1.23*vary,.06)
    foil(1.34*vary,.124)
  }
  return cues
}
