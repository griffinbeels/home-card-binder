// Offline recovery only. A preview never writes anything. Applying an existing
// save requires an explicit flag and preserves the previous file separately.
import { copyFileSync, constants, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { validateState, writeJSON } from './collection.mjs'
import { sets, setFolder } from './sets.mjs'
import { isBase, pairCode } from './public/model.js'

const [file,action]=process.argv.slice(2)
if (!file || !existsSync(file) || (action && action!=='--apply')) {
  throw new Error('Run node radiance-binder/restore.mjs <path-to-backup> to check the backup.')
}
// Validate every selected collection before touching a single save. Legacy
// one-set backups always belong to Radiance, even if the numbers also exist elsewhere.
const backup=JSON.parse(readFileSync(file,'utf8'))
const collections=backup.schema===1 ? {[backup.setCode??'RAD']:backup} : backup.schema===2 && backup.collections
if (!collections || typeof collections!=='object' || !Object.keys(collections).length) {
  throw new Error('Choose a binder backup with at least one set.')
}
const root=resolve(process.env.BINDER_DATA || join(import.meta.dirname,'data'))
const plans=Object.entries(collections).map(([code,input])=>{
  const entry=sets.find(s=>s.info.code===code)
  if (!entry) throw new Error('Unknown set. Check for a newer version of the binder.')
  const {catalog}=entry
  const state=validateState(catalog,input)
  if (code!=='RAD') state.setCode=code
  const dir=setFolder(root,code)
  const target=join(dir,'binder.json')
  if (resolve(file)===target) throw new Error('Choose a backup file separate from the active save.')
  const cards=catalog.cards.filter(c=>state.owned[c.code])
  console.log(catalog.name+' contains '+cards.length+' entries including '+cards.filter(isBase).length+' base cards.')
  return {dir,target,state,catalog}
})
if (action!=='--apply') {
  console.log('Preview only. Stop the server before running the command again with --apply.')
} else {
  const saved='binder.json.before-restore-'+Date.now()
  for (const {dir,target,state,catalog} of plans) {
    mkdirSync(dir,{recursive:true,mode:0o700})
    if (!existsSync(target)) continue
    copyFileSync(target,join(dir,saved),constants.COPYFILE_EXCL)
    console.log('Kept the prior '+catalog.name+' save in '+saved+'.')
    let previous
    try { previous=JSON.parse(readFileSync(target,'utf8')) } catch {}
    // Starting a new host creates a blank save for each set. Restoring an
    // identical blank save is not a first edit. Keep Start with a list available.
    if (state.revision===0 && isDeepStrictEqual(previous,state)) continue
    // Otherwise invalidate every pre-restore edit, even on now-empty slots.
    if (Number.isSafeInteger(previous?.revision) && previous.revision>=0) {
      state.revision=Math.max(previous.revision,state.revision)+1
      state.versions=Object.fromEntries([...catalog.cards.map(c=>c.code),...catalog.pairs.map(p=>pairCode(p.id))]
        .map(code=>[code,state.revision]))
    }
  }
  for (const {target,state} of plans) writeJSON(target,state)
  console.log('Restored the collection. Start the server and reload each phone.')
}
