import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Engine,ourSlot,other} from './engine.mjs'
import {examples,situation} from './render.mjs'
import {ID} from './config.mjs'
import {load} from './sports.mjs'
const fixture={device:{timezone:'America/Los_Angeles',sleep:{enabled:true,from:'23:00',to:'07:00'}},version:3,
scenes:[{id:'sports',enabled:true,priority:3},{id:'cityclock',priority:8,dwell_s:60,settings:{format:'12h'}}]}
const now=Date.parse('2026-12-13T20:00Z')
test('Install, takeover, release, sleep and uninstall preserve the shared loop',async()=>{
 let cfg=structuredClone(fixture)
 let commands=0
 const client=async(path,method,body)=>{
  if(path==='status')return {online:true,status:{current_scene:'cityclock'}}
  if(path==='commands'){commands++;return {ok:true}}
  if(method==='PUT'){cfg=structuredClone(body);cfg.version++;return {ok:true,config_version:cfg.version}}
  return structuredClone(cfg)
 }
 const g={...situation(examples[0],0),id:'e',live:true,start:now,period:4,seconds:121,fav:true}
 const upcoming={...situation(examples[3],3),id:'n',start:now+86400000,fav:true}
 let feed={live:[g],games:[g],idle:[],errors:[],warnings:[]}
 const engine=new Engine(client,'basic',async()=>feed,async g=>g)
 engine.wrote=true // no disk side effects
 const first=await engine.tick(now)
 assert.equal(first.mode,'Close finish')
 assert.equal(cfg.scenes.at(-1).id,ID)
 assert.ok(cfg.scenes.at(-1).pinned)
 assert.equal(commands,0)
 assert.deepEqual(other(cfg),fixture.scenes)
 cfg.scenes[0].priority=33
 feed={...feed,games:[upcoming],live:[],idle:[upcoming]}
 assert.equal((await engine.tick(now+60000)).mode,'Favorites')
 assert.equal(cfg.scenes.at(-1).pinned,false)
 assert.equal((await engine.tick(now+12*3600000)).mode,'Sleep')
 assert.equal(cfg.scenes.filter(ourSlot).length,0)
 await engine.stop()
 assert.equal(cfg.scenes[0].priority,33)
 assert.equal(cfg.scenes.length,2)
})
test('Fetch chain and idle team schedules with an ESPN-shaped fixture',async()=>{
 const stub=global.fetch
 global.fetch=async u=>{
  const isPHI=u.includes('/teams/21/')
  let data={events:[]}
  if(u.includes('/rankings'))data={rankings:[]}
  if(isPHI&&u.endsWith('seasontype=2'))data={team:{standingSummary:'1st in NFC East',recordSummary:'8-3'},events:[{id:'21001',season:{year:2026},date:new Date(now+86400000).toISOString(),competitions:[{status:{type:{state:'pre'}},competitors:[{team:{abbreviation:'PHI',id:'21'},homeAway:'home'},{team:{abbreviation:'DAL',id:'6'},homeAway:'away'}]}]}]}
  return {ok:true,json:async()=>data}
 }
 try{
  const s=await load(now)
  assert.ok(s.idle.some(g=>g.t.join('-')==='DAL-PHI'))
  assert.ok(s.idle.some(g=>g.card?.sub==='1 NFC EAST'))
  assert.equal(s.errors.length,0)
 }finally{global.fetch=stub}
})

test('One stable, pre-rendered slot per lap, no forced switch, no save while visible',async()=>{
 let cfg=structuredClone(fixture),active='cityclock',saves=0,clock={}
 const client=async(path,method,body)=>{
  assert.notEqual(path,'commands')
  if(path==='status')return {online:true,status:{current_scene:active,...clock}}
  if(method==='PUT'){
   cfg=structuredClone(body)
   assert.equal(cfg.scenes.filter(ourSlot).length,1)
   return {ok:true,config_version:++saves}
  }
  return structuredClone(cfg)
 }
 const cards=[{id:'one',lg:'NFL',t:['PHI'],card:{label:'RECORD',main:'7-3',sub:'NFC EAST'}},{id:'two',lg:'NBA',t:['LAL'],card:{label:'RECORD',main:'16-5',sub:'PACIFIC'}}]
 const e=new Engine(client,'basic',async()=>({games:[],live:[],idle:cards,errors:[],warnings:[]}),async g=>g)
 e.backedUp=true
 await e.tick(now)
 const first=cfg.scenes.at(-1)
 assert.deepEqual(first.settings.spec,first.settings.params.frame)
 assert.ok(first.settings.spec.ops.length)
 await e.tick(now+30000)
 cards[0].card.main='8-3'
 clock={scene_since:now,scene_dwell_s:60}
 await e.tick(now+50000)
 assert.equal(saves,1)
 clock={}
 active=ID
 await e.tick(now+60000)
 assert.equal(saves,1)
 active='cityclock'
 await e.tick(now+70000)
 const second=cfg.scenes.at(-1)
 assert.equal(first.id,second.id)
 assert.equal(first.settings.code,second.settings.code)
 assert.notDeepEqual(first.settings.spec,second.settings.spec)
 assert.equal(saves,2)
 assert.deepEqual(other(cfg),fixture.scenes)
})
test('409 retains the operation and reason, excludes credentials',async()=>{
 const {api}=await import('./connect.mjs')
 const original=global.fetch
 const key='pbk_'+'x'.repeat(30)
 global.fetch=async()=>({status:409,json:async()=>({error:'scene limit '+key})})
 try{
  await assert.rejects(api(key,'pixbit-test')('config','PUT',{}),e=>e.message.includes('PUT config HTTP 409')&&e.message.includes('scene limit')&&!e.message.includes(key))
 }finally{global.fetch=original}
})

import {compact,catalog,convert,fromScore} from './score.mjs'
import {polls} from './sports.mjs'
const vmDate=Date.parse('2026-12-14T21:15:00Z')
function fixtureEvent(id=43){
 return {id,game_type:'Regular Season',status:'in_progress',game_date:new Date(vmDate-900000).toUTCString(),
  away_team:{id:19,api_uri:'/nfl/teams/19',abbreviation:'PHI'},home_team:{id:20,abbreviation:'WSH',api_uri:'/nfl/teams/20'},
  box_score:{progress:{segment:4,clock:'2:20'},score:{away:{score:0},home:{score:6}},down:2,formatted_distance:'7',team_in_possession:'/nfl/teams/19',yards_from_goal:32}}
}
test('Oracle football uses provider IDs, possession and score zero. Playoffs omit unrelated bowls',()=>{
 const e=fixtureEvent(),ctx={types:new Map(),cfp:new Set(),rows:new Map()}
 const g=convert(compact(e),'NFL',ctx,polls())
 assert.deepEqual(g.t,['PHI','WAS']);assert.equal(g.spot,68);assert.equal(g.ball,0);assert.equal(g.short,'2&7');assert.deepEqual(g.s,[0,6])
 assert.equal(g.seconds,140)
 e.game_type='Preseason';assert.equal(convert(compact(e),'NFL',ctx,polls()),undefined)
 e.game_type='Bowl Game';e.home_team={abbreviation:'MIA',id:405};e.away_team={abbreviation:'TTU',id:21}
 e.home_ranking=7
 assert.equal(convert(compact(e),'CFB',ctx,polls()),undefined)
 ctx.cfp.add(String(e.id))
 assert.deepEqual(convert(compact(e),'CFB',ctx,polls()).favorites,['MIA'])
})
test('Oracle batters, base occupancy and count. No offseason or spring schedule',()=>{
 const e=fixtureEvent();e.home_team={abbreviation:'LAD',id:26};e.away_team={abbreviation:'SD',id:21}
 Object.assign(e.box_score,{progress:{segment:8,segment_division:'bottom'},first_base:{},second_base:null,third_base:null,outs:0,balls:2,strikes:0})
 const g=convert(compact(e),'MLB',{types:new Map(),rows:new Map()},polls())
 assert.deepEqual(g.bases,[true,false,false]);assert.equal(g.count,'2-0');assert.equal(g.ball,1);assert.equal(g.outs,0);assert.deepEqual(g.t,['SD','LAD'])
 assert.equal(catalog({current_season:[{season_type:'spring',event_ids:[43],start_date:e.game_date,end_date:e.game_date}]},'MLB',vmDate).due.size,0)
})
test('Oracle reconstructs games from schedule IDs and rotates NFL records even with no live games',async()=>{
 const prev=global.fetch
 global.fetch=async url=>{
  const e=fixtureEvent()
  e.status='pre_game';e.game_date=new Date(vmDate+86400000).toUTCString()
  let out=[]
  if(url.endsWith('/schedule'))out={current_season:[{start_date:e.game_date,end_date:e.game_date,season_type:'regular',event_ids:url.includes('/nfl/')?[43]:[]}]}
  if(url.includes('events?id.in='))out=[e]
  if(url.includes('/standings'))out=[{team:e.away_team,short_record:'4-9-0',season_type:'regular',division:'NFC East',division_rank:4,playoff_seed:14}]
  return {ok:true,json:async()=>out}
 }
 try{
  const d=await fromScore(vmDate)
  assert.deepEqual(d.errors,[]);assert.equal(d.live.length,0)
  assert.ok(d.idle.some(g=>g.card?.main==='4-9'&&g.card?.sub==='4 NFC EAST'))
  assert.ok(d.idle.some(g=>g.card?.main==='SEED 14'))
  assert.ok(d.idle.some(g=>g.pre&&g.t[1]==='WAS'))
 }finally{global.fetch=prev}
})
