// Opt-in, local-only TLS for the Wi-Fi address. Never modifies device trust.
// Only the server's own key is persisted. The CA signs one leaf and is discarded.
import {spawnSync} from 'node:child_process'
import {createPrivateKey,randomBytes,X509Certificate} from 'node:crypto'
import {chmodSync,existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {isIPv4} from 'node:net'
import {join} from 'node:path'

function openssl(args,input) {
  // No shell, no key material in argv, error output or logs.
  const result=spawnSync('/usr/bin/openssl',args,{input,stdio:'pipe',timeout:10000,env:{PATH:'/usr/bin:/bin'}})
  if(result.status!==0 || !result.stdout?.length) throw new Error('Could not create the local binder certificate.')
  return result.stdout
}
function privateDirectory(path) {
  mkdirSync(path,{recursive:true,mode:0o700})
  if(!lstatSync(path).isDirectory()) throw new Error('The certificate folder must be a local directory.')
  chmodSync(path,0o700)
}
function save(path,bytes) {
  const temp=path+'.'+randomBytes(8).toString('hex')
  writeFileSync(temp,bytes,{flag:'wx',mode:0o600,flush:true})
  renameSync(temp,path)
}
function issue(dir,address) {
  const temp=mkdtempSync(join(dir,'.issue-'))
  const config=join(temp,'extensions.cnf'), req=join(temp,'leaf.csr'), root=join(temp,'ca.pem')
  const serial=()=> '0x01'+randomBytes(15).toString('hex')
  const makeKey=()=>openssl(['ecparam','-name','prime256v1','-genkey','-noout'])
  const rootKey=makeKey()
  try {
    // Critical IP constraints and no intermediate CAs. The issuer key lives
    // only in a Buffer passed to the two LibreSSL processes on standard input.
    save(config,`[req]
distinguished_name=subject
[subject]
[root]
basicConstraints=critical,CA:TRUE,pathlen:0
keyUsage=critical,keyCertSign,cRLSign
extendedKeyUsage=serverAuth
nameConstraints=critical,permitted;IP:${address}/255.255.255.255
subjectKeyIdentifier=hash
[server]
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature
extendedKeyUsage=serverAuth
subjectAltName=IP:${address}
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid:always
`)
    const request=['req','-new','-sha256','-config',config,'-key','/dev/stdin']
    const ca=openssl([...request,'-x509','-extensions','root','-days','181','-set_serial',serial(),
      '-subj','/CN=Radiance Wi-Fi '+address],rootKey)
    save(root,ca)
    const key=makeKey()
    save(req,openssl([...request,'-subj','/CN=Radiance Binder'],key))
    const cert=openssl(['x509','-req','-sha256','-in',req,'-CA',root,'-CAkey','/dev/stdin',
      '-set_serial',serial(),'-days','180','-extfile',config,'-extensions','server'],rootKey)
    return {key,cert,ca}
  } finally {
    rootKey.fill(0)
    rmSync(temp,{recursive:true,force:true})
  }
}

function check({key,cert,ca},address) {
  const issuer=new X509Certificate(ca)
  const leaf=new X509Certificate(cert)
  const now=Date.now()
  if(!issuer.ca || leaf.ca || !issuer.verify(issuer.publicKey) ||
     !leaf.checkIssued(issuer) || !leaf.verify(issuer.publicKey) ||
     !leaf.checkPrivateKey(createPrivateKey(key)) || leaf.checkIP(address)!==address ||
     !leaf.keyUsage?.includes('1.3.6.1.5.5.7.3.1')) {
    throw new Error('The saved binder certificate does not match this computer or Wi-Fi address.')
  }
  if([issuer,leaf].some(c=>Date.parse(c.validFrom)>now)) throw new Error('Check the date on this computer before using HTTPS.')
  if([issuer,leaf].some(c=>Date.parse(c.validTo)<=now)) return null
  return issuer
}

export function localCertificate(dataDir,address) {
  if(!isIPv4(address) || !/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(address)) {
    throw new Error('HTTPS needs a private Wi-Fi IPv4 address.')
  }
  const tls=join(dataDir,'tls'), dir=join(tls,address)
  privateDirectory(tls)
  privateDirectory(dir)
  const files={key:join(dir,'leaf.key'),cert:join(dir,'leaf.pem'),ca:join(dir,'ca.pem')}
  let pair,issuer
  if(Object.values(files).every(existsSync)){
    pair={}
    for(const [name,path] of Object.entries(files)){
      if(!lstatSync(path).isFile()) throw new Error('Invalid certificate file.')
      chmodSync(path,0o600)
      pair[name]=readFileSync(path)
    }
    issuer=check(pair,address)
  }
  if(!issuer){
    pair=issue(dir,address)
    issuer=check(pair,address)
    if(!issuer) throw new Error('Check the date on this computer before using HTTPS.')
    for(const [name,path] of Object.entries(files))save(path,pair[name])
  }
  // The manual transfer file contains the public CA certificate only.
  save(join(tls,'Radiance.cer'),issuer.raw)
  return {...pair,fingerprint:issuer.fingerprint256}
}
