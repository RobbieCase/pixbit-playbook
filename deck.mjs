import fs from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
import {Engine,ourSlot,other,commit,combine} from './engine.mjs'
import {runtime} from './connect.mjs'
import {ID,scene} from './config.mjs'
import {clock,forecast,today,compactFrame} from './city.mjs'
import {weatherSource,light,location} from './weather.mjs'
import {scoreboard} from './scoreboard.mjs'
import {raster,canvas} from './pixels.mjs'
import {asleep} from './rotation.mjs'
import {time,dateKey} from './sports.mjs'

// Dwell is always controlled by the native scheduler. Only small decorative
// details move within a page. The panel never measures or typesets a glyph.
export function render(ctx){
 return ctx.settings.d
}
export function oneScene(frame,index=0,name='Clock',seconds=20){
 const d=compactFrame(frame)
 const entry=scene(index?ID+'-'+(index+1):ID,render.toString(),{runtime,deck:3,d},seconds,true)
 if(process.env.PLAYBOOK_BUILD)entry.settings.params.liveRelease=process.env.PLAYBOOK_BUILD
 entry.name='Playbook · '+name
 entry.schedule={always:true}
 entry.priority=-10-index
 return entry
}
const unavailable=()=>({games:[],live:[],idle:[],errors:['Sports unavailable'],warnings:[]})
const noWeather=()=>({days:[],provider:'unavailable'})
async function bounded(p,ms,fallback){
 let timer
 try{return await Promise.race([p,new Promise(resolve=>{timer=setTimeout(()=>resolve(fallback()),ms)})])}
 catch{return fallback()}finally{clearTimeout(timer)}
}
function cachedRead(fetcher,empty,ttl){
 let task,latest,at
 return async(now,ms)=>{
  if(!task)task=Promise.resolve().then(()=>fetcher(now)).then(v=>{
   latest=v;at=now;return v
  }).finally(()=>{task=null})
  return bounded(task,ms,()=>latest&&now-at<ttl?latest:empty())
 }
}
export class Deck extends Engine{
 constructor(client,source,art,weather=weatherSource()){
  super(client,'LA',source,art)
  this.games=cachedRead(this.source,unavailable,90000)
  this.weather=cachedRead(weather,noWeather,120000)
  this.pending=null;this.leanUntil=0;this.uptime=null
 }
 async tick(now=Date.now()){
  const started=Date.now()
  const [cfg,st]=await Promise.all([this.client(),this.client('status')])
  const rest=other(cfg),mine=cfg.scenes.filter(ourSlot),s=st.status||{}
  if(mine.some(s=>(s.settings.params.runtime||'mac')!==runtime))throw Error('Another Playbook worker already owns the slot.')
  const activation=new URL('activate-once.json',import.meta.url)
  const initial=runtime==='oracle'&&process.env.PLAYBOOK_BUILD&&fs.existsSync(activation)
  if(initial){
   if(!isDeepStrictEqual(JSON.parse(fs.readFileSync(activation)),mine)||!st.online)throw Error('Playbook state changed during activation')
   if(rest.some(s=>s.enabled!==false&&s.pinned)||asleep(cfg.device,now))throw Error('Focus or sleep changed during activation')
  }
  if(!initial&&(mine.some(s=>s.enabled===false)||this.wrote&&!mine.length||mine.some(s=>s.settings.params.deck&&!s.pinned))){
   return {mode:'Stopped in PixBit',exit:true,showing:[]}
  }
  const manual=rest.some(s=>s.pinned&&s.enabled!==false)
  if(manual||asleep(cfg.device,now)){
   if(mine.length){await commit(this.client,cfg,[]);this.wrote=false}
   this.pending=null
   return {mode:manual?'Manual pin':'Sleep',sleep:30000,showing:[]}
  }
  const panelVersion=s.config_version,heap=s.free_heap,uptime=s.uptime_s
  const reboot=st.online&&Number.isFinite(uptime)&&this.uptime!=null&&uptime<this.uptime
  if(st.online&&Number.isFinite(uptime))this.uptime=uptime
  // Conservative thresholds for this installation, not firmware limits.
  if(reboot||st.online&&Number.isFinite(heap)&&heap<18000)this.leanUntil=now+15*60000
  const lean=!st.online||now<this.leanUntil
  const still=lean||!Number.isFinite(heap)||heap<24000
  const telemetry={still,panelVersion,heap,uptime,online:st.online,reboot}
  if(!st.online&&this.wrote){
   this.wasOffline=true
   return {...this.lastResult,...telemetry,state:'offline',sleep:30000}
  }
  const disconnected=this.wasOffline
  this.wasOffline=!st.online
  if(this.pending&&!disconnected&&!reboot){
   const lag=now-this.pending.sent
   if((!Number.isFinite(panelVersion)||panelVersion<this.pending.version)&&lag<120000){
    return {...this.lastResult,...telemetry,state:'waiting for panel',sleep:15000}
   }
  }
  const [data,result]=await Promise.all([this.games(now,9000),this.weather(now,9000)])
  const w=result.today&&result.today.day!==dateKey(now)?noWeather():result
  const plan=this.rotation.plan(data,now,cfg.device)
  const issues=[...data.errors,...data.warnings],showing=[],entries=[],sizes=[]
  const add=(name,frame,label,seconds=20)=>{
   const spec=compactFrame(frame)
   sizes.push(JSON.stringify(spec).length)
   entries.push(oneScene(spec,entries.length,name,seconds))
   showing.push(label)
  }
  const stamp=()=>now+Date.now()-started
  function addClock(){
   const t=stamp()
   const sun=w.today?[w.today]:[]
   add('Clock',clock(t,sun,still),'LA '+time(t)+' '+light(t,sun))
  }
  if(!plan.pinned){
   addClock()
   try{
    if(w.today)add(location.name+' today',today(w.today,still,now),location.name+' now '+(w.today.current??'--')+'F',w.days.length===3?10:20)
    if(w.days.length===3)add(location.name+' outlook',forecast(w.days,still),location.name+' forecast '+w.days.map(d=>d.high+'F').join(' '),w.today?10:20)
    else issues.push('Weather temporarily unavailable')
   }catch(e){issues.push('Weather skipped '+e.message)}
  }
  const picks=this.rotation.choose(plan.pool,Math.min(plan.pinned?3:entries.length>1?1:2,plan.count),plan.feature)
  for(const g of picks){
   const label=[g.lg,g.t.join(' @ '),g.card?g.card.label+' '+g.card.main:g.pre?g.day+' '+g.time:g.s.join('-')+' '+(g.phase||'FINAL')].join(' ')
   try{
    add(g.lg,raster(scoreboard(g,lean)),label,plan.pinned?16:20)
   }catch(e){
    issues.push(g.lg+' using basic scoreboard '+e.message)
    try{
     const p=canvas()
     const row=(y,v)=>{const s=String(v).toUpperCase();p.label(1,62,y,/^[A-Z0-9 .:/&-]{1,15}$/.test(s)?s:'--',0xf5faff)}
     row(3,g.card?g.t[0]+' '+g.card.label:g.t[0]+' '+g.s[0])
     row(13,g.card?g.card.main:g.t[1]+' '+g.s[1])
     row(24,g.card?g.card.sub:g.pre?g.day+' '+g.time:g.done?'FINAL':g.phase)
     add(g.lg,{ops:[p.sprite()]},label,plan.pinned?16:20)
    }catch{issues.push('Sports drawing skipped')}
   }
  }
  if(!entries.length)addClock()
  const bytes=Buffer.byteLength(JSON.stringify(combine(cfg,entries)))
  const version=await commit(this.client,cfg,entries)
  if(initial)fs.unlinkSync(activation)
  this.wrote=true
  this.pending=version?{sent:stamp(),version}:null
  this.lastResult={mode:plan.mode,page:'schedule',format:'LA',version,showing,weather:w.provider,live:data.live.length,
   state:st.online?'published':'staged offline',lean,bytes,sizes,issues,...telemetry,
   sleep:!st.online?30000:plan.pinned?Math.max(32000,entries.length*16000):60000}
  return this.lastResult
 }
}
