// A ZIP of known public source files. Never copy an entire checkout or a data
// directory. Git is used for ZIP support in a new, disposable repository.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root=realpathSync(fileURLToPath(new URL('../',import.meta.url)))
const files=[
  '.gitignore','.gitattributes','.dockerignore','AGENTS.md','README.md','LICENSE',
  'Open Binder.command','Stop Binder.command','Dockerfile','compose.yaml','compose.wifi.yaml',
  'package.json','package-lock.json','scripts/share.mjs','scripts/smoke.mjs','scripts/gallery.mjs',
  'docs/self-hosting.md','docs/checklists.md','docs/prompts.md','docs/sets.png','docs/binder.png','docs/pack.png','docs/pull.png',
  ...[
    '.gitignore','AGENTS.md','README.md','catalog.json','sets.mjs',
    'artwork.mjs','gallery-images.json','print-images.json','reference-images.json',
    ...['OGN','OGS','SFD','UNL','VEN','PRM'].map(code=>'sets/'+code+'/catalog.json'),
    'collection.mjs','control.mjs','server.mjs','restore.mjs','labels.mjs','network.mjs','market.mjs','wifi-tls.mjs',
    ...['artwork','binder','gyro','odds','start','pack-sound','packs','sets','print-art'].map(name=>'tests/'+name+'.test.mjs'),
    ...[
      'index.html','icon.svg','icon.png','barlow-LICENSE.txt','barlow-extrabold-italic.ttf',
      'binder.css','sets.css','simulator.css','tear.css','themes.css','tilt.css',
      'app.js','model.js','packs.js','print-art.js','set-art.js','starting-list.js','gyro.js','tilt.js','themes.js','sound.js',
      'pack-sound.js','simulator.js','tear.js','celebrate.js',
      ...['chime','pop','rise','flip0','flip1','flip2','flip3','flip4','shine1','shine2','shine3','shine4',
        'tear0','tear1','tear2','tear3'].map(name=>'audio/'+name+'.mp3')
    ].map(file=>'public/'+file)
  ].map(file=>'radiance-binder/'+file)
]
function git(cwd,...args) {
  const env={...process.env}
  // Never let an inherited work tree or index point Git at the user's files.
  for (const key of Object.keys(env)) if (key.startsWith('GIT_')) delete env[key]
  return execFileSync('git',args,{cwd,env,encoding:'utf8'})
}

function check() {
  for(const name of files) {
    const file=resolve(root,name)
    if (!lstatSync(file).isFile() || realpathSync(file)!==file) throw new Error('Expected a regular source file: '+name)
    if (name.endsWith('.png')) {
      const png=readFileSync(file)
      if (png.toString('ascii',1,4)!=='PNG') throw new Error('Unexpected image format: '+name)
      for (let offset=8;offset+12<=png.length;) {
        const type=png.toString('ascii',offset+4,offset+8)
        if (['tEXt','iTXt','zTXt','eXIf','tIME'].includes(type)) throw new Error('Review PNG metadata: '+name)
        offset+=png.readUInt32BE(offset)+12
      }
      continue
    }
    if (/\.(?:ttf|mp3)$/.test(name)) continue
    const body=readFileSync(file,'utf8')
    if (/(?:github_pat_|gh[pousr]_|sk-(?:proj-)?|AKIA)[A-Za-z0-9_-]{16,}|(?:\/private)?\/var\/folders\/|[A-Z]:\\Users\\[^\\\s]+\\|Bearer\s+[\w.-]{18,}/i.test(body)) {
      throw new Error('Possible credential or local file path in '+name)
    }
    if (name==='docs/prompts.md' && /questionItemId|<environment_context>|role="system"|\.jsonl|codex-clipboard|\.tasks\//i.test(body)) {
      throw new Error('Remove conversation or attachment metadata from '+name)
    }
    if (/https?:\/\/(?:10\.|127\.|172\.|192\.168\.|localhost:)[^/\s]+\/[\w-]{16}\/|-----BEGIN [A-Z ]*PRIVATE KEY-----|\/Users\/[^/\s]+\//.test(body)) {
      throw new Error('Check for a private URL, key or home path in '+name)
    }
  }
  if (existsSync(join(root,'.git'))) {
    const visible=git(root,'ls-files','--cached','--others','--exclude-standard','-z').split('\0').filter(Boolean)
    const outside=visible.filter(file=>!files.includes(file))
    if (outside.length) throw new Error('Review files outside the public list before sharing:\n'+outside.join('\n'))
    const ignored=files.filter(file=>!visible.includes(file))
    if (ignored.length) throw new Error('Required files missing from Git view:\n'+ignored.join('\n'))
    const changes=git(root,'diff','--cached','--name-only','-z','--diff-filter=ACMRT').split('\0').filter(Boolean)
    for (const path of changes) {
      if (!files.includes(path)) throw new Error('Unexpected staged file: '+path)
      if (git(root,'diff','--name-only','--',path).trim()) throw new Error('Review unstaged changes to '+path)
    }
    console.log('Git sees only the expected public paths.')
  }
  console.log('Verified '+files.length+' source files. Always review the staged diff and screenshots before publishing.')
}

function bundle() {
  const dir=mkdtempSync(join(tmpdir(),'radiance-share-'))
  try {
    for (const file of files) {
      const target=join(dir,file)
      mkdirSync(dirname(target),{recursive:true})
      copyFileSync(join(root,file),target)
    }
    git(dir,'init','--quiet')
    git(dir,'add','--force','--',...files)
    git(dir,'update-index','--chmod=+x','--','Open Binder.command','Stop Binder.command')
    const tree=git(dir,'write-tree').trim()
    const out=join(root,'dist')
    mkdirSync(out,{recursive:true})
    if (realpathSync(out)!==out) throw new Error('Use a local dist folder.')
    const name='home-card-binder.zip'
    const file=join(out,name)
    if (lstatSync(file,{throwIfNoEntry:false})?.isSymbolicLink()) throw new Error('Use a regular ZIP file.')
    git(dir,'archive','--format=zip','--prefix=home-card-binder/','-o',file,tree)
    console.log('Wrote dist/'+name)
  } finally {
    rmSync(dir,{recursive:true,force:true})
  }
}

check()
if (!process.argv.includes('--check')) bundle()
