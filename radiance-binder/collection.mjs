import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { pairCode } from './public/model.js'
import { startingList } from './public/starting-list.js'

const operationTag=input=>typeof input?.operation==='string' && /^[a-f0-9]{24}$/.test(input.operation) ? input.operation : undefined

export function newCollection() {
  return { schema: 1, revision: 0, owned: {}, versions: {}, history: [] }
}

export function writeJSON(file, value) {
  const tmp = file + '.new'
  writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n', { mode: 0o600, flush: true })
  renameSync(tmp, file)
}

function cardChoices(catalog) {
  const choices = new Map(catalog.cards.map(c => [c.code, c.finishes]))
  for (const p of catalog.pairs) choices.set(pairCode(p.id), ['Normal'])
  return choices
}

function accepts(choices, code, finish) {
  return choices.has(code) && (finish === null || choices.get(code).includes(finish))
}

export function validateState(catalog, state) {
  const choices = cardChoices(catalog)
  const valid = (code, finish) => accepts(choices, code, finish)

  const record=value=>value && typeof value==='object' && !Array.isArray(value)
  const revision=n=>Number.isSafeInteger(n) && n>=0 && n<=state.revision
  if (!record(state) || (state.setCode!==undefined && state.setCode!==(catalog.code||'RAD')) ||
      state.schema !== 1 || !revision(state.revision) ||
      !record(state.owned) || Object.entries(state.owned).some(([key, value]) => !value || !valid(key, value)) ||
      !record(state.versions) || Object.entries(state.versions).some(([key,n])=>!choices.has(key) || !revision(n)) ||
      !Array.isArray(state.history) || state.history.some(h=>!record(h) || !revision(h.revision) ||
        !valid(h.code,h.before) || !valid(h.code,h.value) || !Number.isFinite(h.at)) ||
      catalog.pairs.some(p=>state.owned[pairCode(p.id)] && !p.faces.every(code=>state.owned[code]))) {
    throw new Error('Binder data needs attention. The original file was left untouched.')
  }
  return state
}

export function openBinder(catalog, file) {
  const choices = cardChoices(catalog)
  const valid = (code, finish) => accepts(choices, code, finish)
  const tag = catalog.code && catalog.code!=='RAD' ? {setCode:catalog.code} : {}
  if (!existsSync(file)) writeJSON(file, { ...newCollection(), ...tag })
  let state = validateState(catalog, JSON.parse(readFileSync(file, 'utf8')))
  function commit(next) {
    // No await between checking the slot and committing. Only broadcast a completed disk write.
    Object.assign(next,tag)
    writeJSON(file + '.previous', state)
    writeJSON(file, next)
    state = next
  }
  function initialize(input) {
    // The first-list shortcut never replaces anyone's edits, even if another
    // device saves its first card while the list is being reviewed.
    if (state.revision!==0 || Object.keys(state.owned).length) {
      return {status:409,state,error:'This binder has already started. Your cards are safe.'}
    }
    const result=startingList(catalog.cards,input)
    if (result.error) return {status:400,error:result.error}
    const owned=Object.fromEntries(result.cards.map(c=>[c.code,c.finishes[0]]))
    const versions=Object.fromEntries(result.cards.map(c=>[c.code,1]))
    commit({schema:1,revision:1,owned,versions,history:[]})
    return {status:200,state,started:true,operation:operationTag(input)}
  }
  function update(input) {
    const { code, value, expected } = input ?? {}
    if (!valid(code, value) || !Number.isSafeInteger(expected) || expected < 0) {
      return { status: 400, error: 'Check the card number and finish.' }
    }
    const before = state.owned[code] ?? null
    // Different cards can change together. Two phones adding the same card count it only once.
    if (before === value) return { status: 200, state, change: null }
    if ((state.versions[code] ?? 0) !== expected) {
      return { status: 409, state, error: 'This card changed on another screen. Check it before trying again.' }
    }
    const pair = catalog.pairs.find(p => pairCode(p.id) === code)
    if (value && pair && pair.faces.some(key => !state.owned[key])) {
      return { status: 409, state, error: 'Add both token faces to the binder first.' }
    }
    const revision = state.revision + 1
    const owned = { ...state.owned }, versions = { ...state.versions, [code]: revision }
    if (value) owned[code] = value
    else {
      delete owned[code]
      for (const p of catalog.pairs) {
        if (!p.faces.includes(code)) continue
        delete owned[pairCode(p.id)]
        versions[pairCode(p.id)] = revision
      }
    }
    const change = { code, before, value, revision, at: Date.now() }
    // A random tag ties this one edit to its author's pending tap. Both SSE
    // and the HTTP reply can arrive first. It has no authorization function.
    if (operationTag(input)) change.operation=input.operation
    const history = [change, ...state.history].slice(0, 60)
    const next = { schema: 1, revision, owned, versions, history }
    commit(next)
    return { status: 200, state, change }
  }
  return { get state() { return state }, update, initialize }
}
