import test from 'node:test'
import assert from 'node:assert/strict'
import {Deck,oneScene,render} from './deck.mjs'
import {raster} from './pixels.mjs'
import {scoreboard} from './scoreboard.mjs'
import {native} from './native.mjs'
import {clock,forecast,compactFrame} from './city.mjs'
import {examples,situation} from './render.mjs'
import {artwork} from './logos.mjs'
import {weatherSource,parseDaily,parseNws,light} from './weather.mjs'
import {ID} from './config.mjs'
import {compact,convert} from './score.mjs'
import {polls} from './sports.mjs'
const now=Date.parse('2026-12-14T17:00:00-08:00')
const days=['20261214','20261215','20261216'].map((day,i)=>({day,icon:['sun','mix','rain'][i],high:70+i,rain:10*i,rise:410,set:1005}))
function verify(spec){
 const f=compactFrame(spec)
 assert.ok(JSON.stringify(f).length<=2000)
 for(const page of f.frames||[f])for(const o of page.ops){
  if(o.type==="sprite"){assert.equal(o.enc,"pk");assert.ok(o.data.length>8);continue}
  assert.ok(o.color.every(n=>n>=0&&n<=255))
  const w=o.w||o.text.length*(o.font==='med'?6:4)-1,h=o.h||(o.font==='med'?7:5)
  assert.ok(o.x>=0&&o.y>=0&&o.x+w<=64&&o.y+h<=32,JSON.stringify(o))
 }
}
test('Pacific winter/summer including late lights and regional solar fallback',()=>{
 for(const [hour,phase] of [[0,'late'],[6.75,'sunrise'],[12,'day'],[17,'sunset'],[20,'night']]){
  const t=now+(hour-17)*3600000
  assert.equal(light(t,days),phase);assert.equal(light(t),phase);verify(clock(t,days))
 }
 assert.equal(light(Date.parse('2026-07-18T19:55:00-07:00')),'sunset')
})
test('Forecast rows preserve zeros and can fall back and expire',async()=>{
 const d=parseDaily({daily:{time:['2026-12-14'],temperature_2m_max:[61.3],weather_code:[0],precipitation_probability_max:[0],sunrise:['2026-12-14T06:50'],sunset:['2026-12-14T16:45']}})[0]
 assert.equal(d.rain,0);assert.equal(d.rise,410)
 assert.equal(parseNws({properties:{periods:[{startTime:'2026-12-14T08:00:00',temperature:71,isDaytime:true,shortForecast:'Mostly Sunny'}]}})[0].icon,'mix')
 let n=0
 const w=weatherSource(async()=>{throw Error()},async()=>++n===1?[...days,{...days[0],day:'20261217'}]:[])
 assert.equal((await w(now)).provider,'NWS');assert.equal((await w(now+90000)).days.length,3);assert.equal(n,1)
 assert.equal((await w(now+3600000)).days.length,3);assert.equal((await w(now+22000000)).days.length,0)
 for(const icon of ['sun','cloud','mix','rain','snow','storm'])verify(forecast(days.map(d=>({...d,icon,rain:100,high:108}))))
})
test('Each sport and favorite card has a mark inside the compact drawing budget',async()=>{
 for(const e of examples){
  for(const n of [0,2,3]){
   const g=await artwork(situation(e,n),'basic')
   const s=native(g,'branded');verify(s)
   for(const y of [0,12])assert.ok(s.ops.some(o=>o.x<12&&o.y>y&&o.y<y+11))
  }
 }
 const g={...situation(examples[0],0),t:['PIT','JAX'],line:'JAX 23',clock:'11:53'}
 verify(native(g,'branded'))
 for(const [lg,t] of [['CFB','TUL'],['NBA','LAL'],['MLB','LAD'],['NFL','PHI']])verify(native({lg,t:[t],card:{main:'12-3',label:'RECORD',sub:'NFC EAST'}},'branded'))
 const logo='https://assets-sports-gcp.thescore.com/football/team/1/w72xh72_logo.png'
 const item=compact({id:12,game_type:'Regular Season',game_date:new Date(now).toISOString(),status:'scheduled',away_team:{id:1,abbreviation:'ABC',logos:{w72xh72:logo}},home_team:{id:2,abbreviation:'DEF'}})
 assert.equal(convert(item,'NFL',{types:new Map(),rows:new Map()},polls()).logoUrls[0],logo)
})
import {packet,render as renderPacket} from './packet.mjs'
test('Missing team image still sends numeric RGB and compact packet round-trips all drawings',async()=>{
 const game=await artwork({...situation(examples[3],0),t:['TOR','CHA'],teamColors:['#be2332','#184241']},'basic')
 const sport=native(game,'branded')
 verify(sport)
 const frames=[native(situation(examples[1],0),'basic'),sport]
 const s=packet(frames,10000,{always:true})
 assert.deepEqual(renderPacket({settings:s.settings.params}),{frames,frame_ms:10000})
 assert.ok(JSON.stringify(s).length<2900)
})
const old={id:'old',enabled:false,settings:{name:'City Clock'}}
function setup(n=1,weather=async()=>({today:days[0],days:[days[1],days[2],{...days[0],day:'20261217'}],provider:'test'}),source){
 const cfg={device:{},scenes:[structuredClone(old)]}
 const st={online:true,status:{config_version:206,uptime_s:740,free_heap:28000}}
 let writes=0
 const api=async(route,method,body)=>{
  if(route==='status')return st
  if(method==='PUT'){
   assert.equal(route,'config')
   Object.assign(cfg,structuredClone(body))
   return {ok:true,config_version:206+(++writes)}
  }
  return structuredClone(cfg)
 }
 const games=[0,2,3].slice(0,n).map(i=>({...situation(examples[i],0),id:String(i),start:now,live:true}))
 const deck=new Deck(api,source|| (async()=>({games,live:games,idle:[],errors:[],warnings:[]})),async g=>g,weather)
 return {cfg,st,games,deck,tick:ms=>deck.tick(now+ms),writes:()=>writes,ack:()=>st.status.config_version=206+writes}
}
test('Four separately timed cards in one save, preserving original apps',async()=>{
 const {cfg,tick,writes}=setup()
 const s=await tick(0)
 assert.equal(s.state,'published')
 assert.equal(writes(),1)
 assert.deepEqual(cfg.scenes[0],old)
 assert.deepEqual(cfg.scenes.slice(1).map(s=>s.id),[ID,ID+'-2',ID+'-3',ID+'-4'])
 assert.match(cfg.scenes[2].name,/Sawtelle/)
 assert.ok(s.bytes<8500)
 assert.deepEqual(cfg.scenes.slice(1).map(s=>s.dwell_s),[20,10,10,20])
 for(const entry of cfg.scenes.slice(1)){
  assert.equal(entry.pinned,true)
  assert.ok(entry.schedule.always)
  assert.ok(!entry.settings.spec&&!entry.settings.params.frame)
  assert.doesNotMatch(entry.settings.code,/frame_ms|frames/)
  verify(render({settings:entry.settings.params}))
 }
 for(const spec of [forecast(days),clock(now,days),...examples.map(e=>raster(scoreboard(situation(e,0))))]){
  const s=oneScene(spec)
  const draw=Function('return '+s.settings.code)()
  assert.deepEqual(draw({settings:s.settings.params}),spec)
 }
 assert.equal(forecast(days).frames.length,2)
 assert.equal(forecast(days,true).ops.length,1)
})
test('Lag leaves the whole schedule intact, no backlog and all three games get a turn',async()=>{
 const {tick,ack,cfg,writes}=setup(3)
 const scores=new Set([(await tick(0)).showing.at(-1)])
 const held=structuredClone(cfg)
 for(const seconds of [6,12,30,60,90,119])assert.equal((await tick(seconds*1000)).state,'waiting for panel')
 assert.equal(writes(),1);assert.deepEqual(cfg,held)
 for(const t of [121000,181000]){
  const res=await tick(t);scores.add(res.showing.at(-1));ack()
 }
 assert.equal(writes(),3);assert.equal(scores.size,3)
})
test('Offline staging writes once and ignores stale heap. Reconnect, reboot, low heap, recovery',async()=>{
 const {tick,st,ack,writes,cfg}=setup()
 st.online=false
 const first=await tick(0)
 assert.equal(first.state,'staged offline');assert.ok(first.lean)
 assert.equal((await tick(30000)).state,'offline');assert.equal(writes(),1)
 st.online=true
 assert.equal((await tick(60000)).lean,false)
 st.status.uptime_s=9
 const reboot=await tick(120000)
 assert.ok(reboot.reboot&&reboot.lean)
 assert.equal(cfg.scenes[2].settings.params.d.ops.length,1)
 ack()
 st.status.free_heap=14500
 assert.ok((await tick(180000)).lean)
 st.status.free_heap=30000;ack()
 assert.ok((await tick(1020000)).lean)
 ack()
 assert.equal((await tick(1080000)).lean,false)
})
test('Forecast failure skips only weather, total feed failure keeps clock',async()=>{
 const fail=async()=>{throw Error('feed unavailable')}
 const s=await setup(1,fail).tick(0)
 assert.equal(s.showing.length,2);assert.match(s.showing[1],/NFL/)
 assert.equal((await setup(1,fail,fail).tick(0)).showing.length,1)
})
test('Close game takes over, respects manual pin and muted Playbook',async()=>{
 const {games,cfg,tick,ack}=setup()
 Object.assign(games[0],{fav:true,seconds:40,period:4,s:[10,14]})
 assert.equal((await tick(0)).mode,'Close finish')
 assert.equal(cfg.scenes.length,2);assert.equal(cfg.scenes[1].dwell_s,16)
 cfg.scenes[0].enabled=true;cfg.scenes[0].pinned=true
 assert.equal((await tick(60000)).mode,'Manual pin')
 assert.equal(cfg.scenes.length,1)
 cfg.scenes[0].pinned=false;ack()
 await tick(120000)
 cfg.scenes[1].enabled=false
 assert.ok((await tick(180000)).exit)
})

test('Disables movement before resorting to simplified marks',async()=>{
 const {st,tick,cfg}=setup()
 st.status.free_heap=23000
 const state=await tick(0)
 assert.equal(state.still,true);assert.equal(state.lean,false)
 assert(cfg.scenes.slice(1).every(e=>e.settings.params.d.ops))
 assert.equal(cfg.scenes.at(-1).settings.params.d.ops.length,3)
})
