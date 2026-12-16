import fs from 'node:fs'
import {join} from 'node:path'
import {cloud,home,runtime} from './connect.mjs'
import {ID,minutes} from './config.mjs'
import {nativeScene} from './native.mjs'
import {artwork} from './logos.mjs'
import {Rotation} from './rotation.mjs'
import {load,day} from './sports.mjs'
import {makeScene,render} from './display.mjs'
export function ourSlot(s){
 return /^playbook-sports-v1(?:-[2-6])?$/.test(s.id)&&s.settings?.params?.owner==='playbook-1'
}
export function other(cfg){
 if(!cfg.device||!Array.isArray(cfg.scenes))throw Error('Unexpected config. Nothing changed.')
 return cfg.scenes.filter(s=>!ourSlot(s))
}
export function combine(cfg,entries){
 const prev=other(cfg)
 if(prev.some(v=>entries.some(s=>s.id===v.id)))throw Error('Unrelated app has a conflicting ID')
 const next={...cfg,scenes:[...prev,...entries]}
 if(Buffer.byteLength(JSON.stringify(next))>64500)throw Error('Not enough PixBit config space')
 return next
}
export async function commit(client,cfg,entries,backup=false){
 const next=combine(cfg,entries)
 if(JSON.stringify(cfg)===JSON.stringify(next))return
 const confirm=await client()
 if(JSON.stringify(confirm)!==JSON.stringify(cfg))throw Error('Someone just changed the loop. Waiting to retry.')
 if(backup)fs.writeFileSync(join(home,'before-playbook-'+Date.now()+'.json'),JSON.stringify(cfg),{mode:0o600,flag:'wx'})
 const ack=await client('config','PUT',next)
 if(!ack.ok)throw Error('Save not confirmed')
 return ack.config_version
}
export function modeFromDisk(){
 const file=new URL('panel.json',import.meta.url)
 return fs.existsSync(file)?JSON.parse(fs.readFileSync(file)).mode:'basic'
}
export function slot(g,i,plan,mode,now=Date.now()){
 const id=i?ID+'-'+(i+1):ID
 const mins=plan.pinned?3:plan.mode==='Favorites'?12:6
 let entry
 if(mode==='exact'){
  entry=makeScene([g],{secs:plan.secs,id,pinned:plan.pinned,lease:mins})
  if(JSON.stringify(render({settings:entry.settings.params})).length>15000)mode='pixel'
 }
 if(mode!=='exact'){
  if(!['basic','pixel','lite'].includes(mode))throw Error('No working format selected. Run Compare.command.')
  entry=nativeScene(g,{mode,secs:plan.secs,id,pin:plan.pinned,mins})
  if(mode==='pixel'&&entry.settings.code.length>7450)entry=nativeScene(g,{mode:'lite',secs:plan.secs,id,pin:plan.pinned,mins})
  if(mode==='lite'&&entry.settings.code.length>4096)entry=nativeScene(g,{mode:'basic',secs:plan.secs,id,pin:plan.pinned,mins})
 }
 entry.name=i?'Playbook '+(i+1):'Playbook'
 entry.priority=-10-i
 entry.settings.params.runtime=runtime
 entry.dwell_s=plan.secs
 // A short eligibility window prevents a stuck pinned scene when the Mac sleeps.
 const end=now+mins*60000
 entry.schedule={always:false,days:[day(now).toLowerCase()],from:minutes(now),to:day(now)!==day(end)?'23:59':minutes(end)}
 return entry
}
export class Engine{
 constructor(client,mode,source=load,art=artwork){
  this.client=client;this.mode=mode;this.source=source;this.art=art
  this.rotation=new Rotation();this.lastPlan='';this.keys=[];this.nextChange=0;this.lastSave=0;this.backedUp=false;this.wrote=false;this.seen=false
 }
 async tick(now=Date.now()){
  const client=this.client
  const [cfg,st,data]=await Promise.all([client(),client('status'),this.source(now)])
  const elsewhere=other(cfg),mine=cfg.scenes.filter(ourSlot)
  if(mine.some(s=>(s.settings.params.runtime||'mac')!==runtime))throw Error('Another Playbook worker already owns the slot. Stop it first.')
  if(!st.online)throw Error('PixBit offline. Retrying.')
  if(mine.some(x=>x.enabled===false)||this.wrote&&this.keys.length&&!mine.length){
   await this.stop()
   return {mode:'Stopped by user in PixBit',exit:true}
  }
  const status=st.status||{}
  const remaining=Number(status.scene_since)+Number(status.scene_dwell_s)*1000-(st.server_time??now)
  const fresh=!Number.isFinite(remaining)||!status.scene_dwell_s||remaining>=-2000
  const inView=fresh&&mine.some(s=>s.id===status.current_scene)
  const active=cfg.scenes.filter(s=>s.enabled!==false)
  const index=active.findIndex(s=>s.id===status.current_scene)
  const nextUp=index>=0&&remaining>0&&remaining<=15000&&ourSlot(active[(index+1)%active.length])
  if(inView)this.seen=true
  const device={...cfg.device,otherPin:elsewhere.some(s=>s.pinned&&s.enabled!==false)}
  const plan=this.rotation.plan(data,now,device)
  if(data.errors.length===4)throw Error('All sports feeds unavailable. Waiting for fresh data.')
  // Reuse one small, known-working scene even on full weekend slates.
  if(this.mode==='basic')plan.count=Math.min(1,plan.count)
  const lap=elsewhere.filter(s=>s.enabled!==false).reduce((sum,s)=>sum+Number(s.dwell_s||device.default_dwell_s||15),0)*1000
  const ids=new Map(plan.pool.map(g=>[g.id,g]))
  const turnover=this.lastPlan!==plan.mode||this.keys.some(id=>!ids.has(id))||!this.keys.length||
   this.keys.length!==plan.count||now>=this.nextChange||(!plan.pinned&&!inView&&this.seen)
  if(turnover){
   this.keys=this.rotation.choose(plan.pool,plan.count,plan.feature).map(g=>g.id)
   this.nextChange=now+(plan.pinned?Math.max(24000,plan.count*plan.secs*1000):Math.max(55000,lap+plan.count*plan.secs*1000+18000))
   this.seen=false
  }
  const cards=await Promise.all(this.keys.map(k=>this.art(ids.get(k),this.mode)))
  const entries=cards.map((g,i)=>slot(g,i,plan,this.mode,now))
  const contents=JSON.stringify(entries.map(e=>[e.settings.code,e.settings.params,e.pinned,e.dwell_s]))
  const refresh=now-this.lastSave>(plan.pinned?65000:plan.mode==='Favorites'?420000:210000)
  const changed=this.lastPlan!==plan.mode
  // Allow an ordinary scene to finish before swapping its data.
  const hold=(inView||nextUp)&&!plan.pinned&&!changed&&!refresh&&mine.length===entries.length
  let version
  if(!hold&&(changed||contents!==this.contents||refresh||mine.length!==entries.length)){
   const backup=!cloud&&!this.backedUp&&!this.wrote&&!!entries.length
   if(backup)this.backedUp=true
   version=await commit(client,cfg,entries,backup)
   if(version){
    this.wrote=true;this.lastSave=now
   }
   this.contents=contents
  }
  this.lastPlan=plan.mode
  this.keys=this.keys.slice(0,entries.length)
  const sleep=plan.pinned?12000:nextUp?Math.max(5000,remaining+2000):inView?10000:data.live.length?18000:plan.mode==='Favorites'?30000:60000
  return {mode:plan.mode,format:this.mode,version,display:inView?'Playbook':'Other apps',live:data.live.length,available:plan.pool.length,
    showing:cards.map(g=>g.card?[g.t[0],g.card.label,g.card.main,g.card.sub].join(' '):[g.lg,g.t.join(' @ '),g.pre?g.day+' '+g.time:g.s.join('-'),g.phase||''].join(' ')),
    issues:[...data.errors,...data.warnings],sleep}
 }
 async stop(){
  const cfg=await this.client()
  if(cfg.scenes.some(ourSlot)&&cfg.scenes.filter(ourSlot).every(s=>(s.settings.params.runtime||'mac')===runtime))await commit(this.client,cfg,[])
  this.keys=[]
 }
}
