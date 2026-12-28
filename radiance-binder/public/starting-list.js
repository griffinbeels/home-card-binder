import { isBase, cardCode } from './model.js'

// The browser and server compute exactly the same preview. Never guess an
// unknown number, especially when the list means “everything except these”.
export function startingList(cards,input) {
  const {text,mode}=input??{}
  if (!['have','missing'].includes(mode) || typeof text!=='string' || text.length>5000) {
    return {error:'Check your list. Use up to 5,000 characters.'}
  }
  const setCode=cards[0]?.setCode || 'RAD'
  const base=cards.filter(isBase)
  const numbered=base.every(c=>/^\d{3}$/.test(c.code))
  const fullCode=new RegExp('(^|\\s)(?:'+setCode+'[- ]?)?#?(\\d{3}[a-z]?[*★]?)/'+base.length+'\\b','gi')
  const tokens=text.replace(/^\s*[-•]\s+/gm,'').replace(/\bnone\b/gi,'')
    .replace(fullCode,' $2 ')
    .replace(/[★☆]/g,'*').replace(/(\d)\s*[–—-]\s*(?=\d)/g,'$1-')
    .split(/[\s,;/]+/).filter(Boolean)
  if (!tokens.length) return {error:'Enter at least one card number.'}
  const known=new Map(cards.map(c=>[c.code.toUpperCase(),c]))
  const selected=new Set()
  for (const token of tokens) {
    const raw=cardCode(token,setCode)
    const range=raw.match(/^(\d{1,3})-(\d{1,3})$/)
    if (range) {
      const [,start,end]=range.map(Number)
      if (!numbered || !start || end<start || end>base.length) return {error:numbered?
        'Use ranges from 1 to '+base.length+', like 4–12.':'Use the full code shown on each promo.'}
      for (let n=start;n<=end;n++) {
        const code=String(n).padStart(3,'0')
        if (!isBase(known.get(code))) return {error:'Check this range: '+token.slice(0,24)}
        selected.add(code)
      }
      continue
    }
    const card=known.get(raw)
    if (!card) return {error:'Check this number: '+token.slice(0,24)}
    if (mode==='missing' && !isBase(card)) return {error:'For missing cards, use base numbers 1 to '+base.length+' only.'}
    selected.add(card.code)
  }
  const chosen=cards.filter(c=>mode==='missing' ? isBase(c)&&!selected.has(c.code) : selected.has(c.code))
  if (!chosen.length) return {error:'This leaves the binder empty. You can close this window and add cards later.'}
  return {cards:chosen,base:chosen.filter(isBase).length}
}
