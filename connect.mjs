import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createInterface} from 'node:readline/promises'
import {fileURLToPath} from 'node:url'
import {homedir} from 'node:os'
import {join,resolve} from 'node:path'
export const cloud=process.env.PLAYBOOK_CLOUD==='1'
export const runtime=cloud?(process.env.PLAYBOOK_RUNTIME==='oracle'?'oracle':'cloud'):'mac'
export const device=process.env.PIXBIT_DEVICE_ID||''
export const home=cloud?join(homedir(),".playbook"):join(homedir(), 'Library','Application Support','PixBit Playbook')
export const secretFile=join(home,'token')
export async function promptToken(forCloud=false){
 const prompt=createInterface({input:process.stdin,output:process.stdout,terminal:false})
 console.log(forCloud?'Use a fresh PixBit Read + change token. Input is hidden. This saves the token as PIXBIT_TOKEN on Railway.':'PLAYBOOK   /   PixBit connection check\nThis only reads your display configuration. Your token is hidden as you type.')
 if(!process.stdin.isTTY) throw Error('Open this command in Terminal.')
 const stty=(...args)=>execFileSync('/bin/stty',args,{stdio:['inherit','pipe','pipe']}).toString().trim()
 const prev=stty('-g')
 const restore=()=>{stty(prev)}
 let key
 try{
  process.once('exit',restore)
  process.once('SIGINT',()=>process.exit(130))
  stty('-echo')
  key=(await prompt.question('Read + change token, then Return: ')).trim()
 } finally{restore();process.removeListener('exit',restore);prompt.close();console.log()}
 return key
}
export function api(key,target=device){
 if(!/^pixbit-[a-z0-9_-]+$/i.test(target))throw Error('Set PIXBIT_DEVICE_ID to the display ID in PixBit settings.')
 if(!/^pbk_[A-Za-z0-9_.~-]+$/.test(key))throw Error('Use a PixBit API token starting with pbk_.')
 return async (route='config',method='GET',body)=>{
 const res=await fetch('https://api.pixelbitdisplay.com/api/devices/'+target+'/'+route,{method,redirect:'error',signal:AbortSignal.timeout(12000),headers:{authorization:'Bearer '+key,'content-type':'application/json'},body:body?JSON.stringify(body):undefined})
 if(res.status===409){
  const data=await res.json().catch(()=>({}))
  const reason=String(data?.error||'conflict').replace(/pbk_\S+|https?:\/\/\S+|[a-z0-9_-]{32,}/gi,'[private]').replace(/[^a-z0-9 ._()-]/gi,' ').slice(0,120)
  throw Object.assign(Error('PixBit '+method+' '+route+' HTTP 409 – '+reason),{status:409})
 }
 if(!res.ok)throw Error('PixBit '+route+' HTTP '+res.status+({401:' – check the token',403:' – check control permission',404:' – check the display ID',413:' – the display config is full',429:' – wait for the rate limit to reset'}[res.status]||''))
 return res.json()
 }
}
export function schema(cfg){
 const kinds=new Set(), ops=new Set()
 function walk(v){
  if(!v||typeof v!=='object')return
  if(/^[a-zA-Z_]{1,26}$/.test(v.type||'')){
   let keys=Object.keys(v).filter(k=>/^[a-zA-Z_]{1,26}$/.test(k))
   ops.add(v.type+'('+keys.join(',')+')')
  }
  Object.values(v).forEach(walk)
 }
 for(const sc of cfg.scenes){
  const s=sc.settings||{}
  walk(s.spec)
  for(const m of String(s.code||'').matchAll(/\b(?:ui|draw|ctx)\.[a-zA-Z_]{1,28}\b/g))kinds.add(m[0])
 }
 return {scenes:cfg.scenes.length,bytes:Buffer.byteLength(JSON.stringify(cfg)),drawing:[...ops].sort(),helpers:[...kinds].sort()}
}
if(process.argv[1] && fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 try{
 const key=await promptToken()
 const cfg=await api(key)()
 if(!cfg.device||!Array.isArray(cfg.scenes)) throw Error('Unexpected PixBit reply')
 const report=schema(cfg)
 console.log('Connected. No changes were made to the display.',report)
 fs.mkdirSync(home,{recursive:true,mode:0o700})
 fs.writeFileSync(new URL('drawing-schema.json',import.meta.url),JSON.stringify(report,null,2),{mode:0o600})
 fs.writeFileSync(secretFile,key,{mode:0o600})
 fs.chmodSync(secretFile,0o600)
 console.log('Token saved in your private Mac user folder. You can close this window.')
 }catch(e){console.error(e.message,'\nNo new token was saved.');process.exitCode=1}
}
