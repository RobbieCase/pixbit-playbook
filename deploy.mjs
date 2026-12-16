import fs from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
import {call,wait} from './config.mjs'
import {ourSlot,commit,other} from './engine.mjs'
import {asleep} from './rotation.mjs'
import {fromScore} from './score.mjs'
import {weatherSource} from './weather.mjs'
import {Deck} from './deck.mjs'
import {home,device} from './connect.mjs'
const api=call(),action=process.argv[2],release=process.cwd().split('/').at(-1)
const file='prior-scenes.json'
const save=(f,v)=>fs.writeFileSync(f,JSON.stringify(v),{flag:'wx',mode:0o600})
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const belongs=s=>ourSlot(s)&&s.settings.params.liveRelease===release
function inspect(cfg,snap){
 const s=snap.status
 if(!device||device!==process.env.PLAYBOOK_EXPECTED_DEVICE_ID||!snap.online||!s||s.device_id&&s.device_id!==device)throw Error('Expected PixBit is not online')
 if(!(s.free_heap>=18000))throw Error('Low or unknown free heap')
 if(asleep(cfg.device,Date.now()))throw Error('PixBit is asleep')
 if(other(cfg).some(x=>x.enabled!==false&&x.pinned||x.id.startsWith('pb-feed-test-')))throw Error('Another scene has Focus or the feed trial is present')
 if(cfg.scenes.some(x=>ourSlot(x)&&x.settings.params.runtime!=='oracle'))throw Error('Another Playbook worker owns a slot')
}
async function main(){
 if(action==='probe'){
  const [cfg,snap,data,weather]=await Promise.all([api(),api('status'),fromScore(),weatherSource()(Date.now())])
  inspect(cfg,snap)
  if(data.errors.length>=4||!data.live.length&&!data.idle.length&&data.errors.length)throw Error('Sports feeds unavailable on this VM')
  if(weather.days.length!==3)throw Error('Forecast unavailable')
  const shadow={...cfg,scenes:other(cfg)}
  const test=new Deck(async (route,method,body)=>{
   if(method==='PUT'){
    if(!isDeepStrictEqual(other(body),other(cfg)))throw Error('Unexpected non-Playbook edit')
    return {ok:true,config_version:1}
   }
   return route==='status'?snap:shadow
  },async()=>data,undefined,async()=>weather)
  const first=await test.tick()
  if(!first.sizes?.length||first.issues?.some(x=>/drawing skipped|basic scoreboard/.test(x)))throw Error('No valid first schedule')
  console.log('Preflight OK. Preserving',other(cfg).length,'other scenes. Heap',snap.status.free_heap,'bytes. Cards',first.sizes.join(', '),'bytes.',first.showing.join(' / '))
  return
 }
 if(action==='prepare'){
  const [cfg,snap]=await Promise.all([api(),api('status')])
  inspect(cfg,snap)
  const slots=cfg.scenes.filter(ourSlot)
  save(file,{slots,uptime:snap.status.uptime_s})
  save('activate-once.json',slots)
  return
 }
 if(action==='restore'){
  const old=read(file),cfg=await api(),mine=cfg.scenes.filter(ourSlot)
  if(isDeepStrictEqual(mine,old.slots))return
  if(mine.some(x=>!belongs(x)))throw Error('Playbook ownership changed. Restore halted.')
  await commit(api,cfg,old.slots)
  console.log('Restored prior Playbook entries. Other apps preserved.')
  return
 }
 if(action!=='verify')throw Error('Unexpected deployment step')
 const prior=read(file)
 let target,seen=false,uptime=prior.uptime
 for(let i=0;i<30;i++){
  await wait(5000)
  let worker
  try{worker=read(home+'/status.json')}catch{continue}
  if(worker.build!==release)continue
  if(worker.error){
   const reason=String(worker.error).split('\n')[0].replace(/pbk_\S+|https?:\S+|[a-z0-9_-]{32,}/gi,'[private]').slice(0,150)
   if(i>=6)throw Error('Worker could not publish: '+reason)
   if(!i)console.log('Waiting for worker retry.',reason)
   continue
  }
  if(worker.exit||!worker.sizes?.length)throw Error('Playbook worker stopped')
  if(!target){
   const cfg=await api()
   if(!cfg.scenes.some(belongs))throw Error('New scenes not found')
   target=worker.version
   console.log('Playbook saved v'+target,worker.showing.join(' / '))
  }
  const snap=await api('status').catch(()=>null)
  if(!snap)continue
  const s=snap.status||{}
  if(!snap.online||s.uptime_s<uptime||s.free_heap<15000)throw Error('Panel went offline, restarted, or reported low memory')
  uptime=s.uptime_s
  if(s.config_version>=target&&/^playbook-sports-v1/.test(s.current_scene||'')){
    seen=true
    console.log('Panel v'+s.config_version,'selected',s.current_scene,'heap',s.free_heap,'uptime',s.uptime_s)
  }
  if(seen&&i>=12&&(!worker.version||s.config_version>=worker.version)){
   console.log('Panel acknowledged Playbook.');return
  }
 }
 if(!target)throw Error('Oracle worker did not report this release. No publish confirmed.')
 throw Error('Panel did not confirm Playbook in time')
}
main().catch(e=>{console.error('Deployment check:',String(e.message).split('\n')[0].replace(/pbk_\S+|https?:\S+/g,'[private]').slice(0,150));process.exitCode=1})
