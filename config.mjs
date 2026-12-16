import fs from 'node:fs'
import {join} from 'node:path'
import {cloud,home,secretFile,api} from './connect.mjs'
export const ID='playbook-sports-v1', PROBE='playbook-check-v1'
export const call=()=>api(process.env.PIXBIT_TOKEN?.trim()||(cloud?'':fs.readFileSync(secretFile,'utf8').trim()))
export const wait=ms=>new Promise(r=>setTimeout(r,ms))
export const minutes=d=>{const f=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'America/Los_Angeles',hourCycle:'h23'});return f.format(d)}
export function lease(now,mins){
 return {always:false,days:['mon','tue','wed','thu','fri','sat','sun'],from:minutes(now-60000),to:minutes(now+mins*60000)}
}
export function scene(id,code,params={},duration=15,pin=false,mins=5){
 return {id,name:id===ID?'Playbook':'Playbook check',widget:'custom',enabled:true,priority:-10,pinned:pin,modes:[],dwell_s:duration,schedule:lease(Date.now(),mins),settings:{code,params:{...params,owner:'playbook-1'},sources:{}}}
}
export function merge(cfg,id,item){
 if(!Array.isArray(cfg.scenes)||!cfg.device)throw Error('Unexpected config, leaving it alone.')
 const idx=cfg.scenes.findIndex(s=>s.id===id)
 if(idx>=0&&cfg.scenes[idx].settings?.params?.owner!=='playbook-1')throw Error('Scene ID is in use by another app.')
 const next=structuredClone(cfg)
 if(item){
  if(idx<0)next.scenes.push(item);else next.scenes[idx]=item
 }else if(idx>=0)next.scenes.splice(idx,1)
 const bytes=Buffer.byteLength(JSON.stringify(next))
 if(bytes>65000)throw Error('Config too big. No changes made.')
 return next
}
export async function save(client,id,item,{backup=false}={}){
 for(let i=0;i<3;i++){
  const current=await client()
  const old=current.scenes.find(s=>s.id===id)
  if(!item&&!old)return
  if(old&&old.enabled===false&&item&&id===ID)throw Error('Playbook was muted. Unmute in PixBit to resume.')
  if(item&&item.pinned&&current.scenes.some(s=>s.id!==id&&s.pinned&&s.enabled!==false))item.pinned=false
  const next=merge(current,id,item)
  if(backup)fs.writeFileSync(join(home,'before-'+Date.now()+'.json'),JSON.stringify(current),{mode:0o600,flag:'wx'})
  const confirm=await client()
  if(JSON.stringify(confirm)!==JSON.stringify(current))continue
  const ack=await client('config','PUT',next)
  if(!ack.ok)throw Error('PixBit did not confirm save.')
  return ack
 }
 throw Error('Schedule changed during update. Retry after editing.')
}
export async function diagnostics(client){
 const [status,events]=await Promise.all([client('status'),client('events?limit=12')])
 return {online:status.online,display:status.status?.current_scene,version:status.status?.config_version,events:events.events?.slice(0,8).map(e=>[e.event_type,String(e.message).replace(/pbk_\S+/g,'[redacted]').slice(0,200)])}
}
