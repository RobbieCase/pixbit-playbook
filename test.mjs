import {test} from 'node:test'
import assert from 'node:assert/strict'
import {board,examples,situation} from './render.mjs'
import {pack,render} from './display.mjs'
import {native} from './native.mjs'
import {normalize,polls,standing} from './sports.mjs'
import {Rotation,closeGame} from './rotation.mjs'
import {combine,other,slot} from './engine.mjs'
const now=Date.parse('2026-12-13T21:00Z')
const ex=(i,extras={})=>({...situation(examples[i],0),id:String(i),start:now-3600000,live:true,seconds:350,period:i===2?8:4,fav:false,...extras})
test('All 16 approved screens fit the matrix and round-trip through compact rectangles',()=>{
 for(const game of examples)for(let i=0;i<4;i++){
  const g=situation(game,i),led=board(g)
  const output=Array(2048).fill(null)
  const data=render({settings:{boards:[pack(g)]}})
  for(const op of data.ops){
   const col='#'+op.color.map(v=>v.toString(16).padStart(2,'0')).join('')
   for(let y=op.y;y<op.y+op.h;y++)output.fill(col==='#000000'?null:col,y*64+op.x,y*64+op.x+op.w)
  }
  assert.deepEqual(output,led)
  for(const mode of ['basic','lite','pixel'])for(const o of native(g,mode).ops){
   assert.ok(o.x>=0&&o.y>=0&&o.x+(o.w||1)<=64&&o.y+(o.h||1)<=32)
  }
 }
})
test('Close game thresholds, simultaneous favorites and grace period',()=>{
 const r=new Rotation(),g=ex(0,{fav:true,seconds:5}),b=ex(3,{fav:true,seconds:12})
 assert.equal(closeGame(g),true);assert.equal(closeGame(ex(2)),true);assert.equal(closeGame(ex(3,{seconds:181})),false)
 const p=(t,live)=>r.plan({games:live,live,idle:[]},t)
 assert.equal(p(now,[g,b]).count,2)
 const away={...g,s:[55,3]}
 assert.equal(p(now+30000,[away]).mode,'Close finish')
 assert.equal(p(now+61000,[away]).mode,'NFL Sunday')
 assert.equal(p(now+62000,[]).pinned,false)
})
test('Correct Pacific weekend, weekdays, future start, disabled during sleep',()=>{
 const p=(t,g,dev)=>new Rotation().plan({games:[g],live:g.live?[g]:[],idle:[]},t,dev)
 const c=ex(1,{start:now-86400000})
 assert.equal(p(now-86400000,c).mode,'College Saturday')
 for(const d of [1,4])assert.equal(p(now+d*86400000,ex(0,{start:now+d*86400000})).pinned,false)
 assert.equal(p(now,ex(0),{sleep:{enabled:true,from:'12:00',to:'14:00'}}).mode,'Sleep')
 assert.equal(p(now,ex(0,{pre:true,live:false,start:now+31*60000})).pinned,false)
 assert.equal(p(now,ex(0,{pre:true,live:false,start:now+29*60000})).pinned,true)
 assert.equal(p(now,ex(0),{otherPin:true}).pinned,false)
})
test('Fair coverage of 19 simultaneous games, favorites repeat',()=>{
 const r=new Rotation(),pool=Array.from({length:19},(_,i)=>ex(i%4,{id:'game'+i,fav:i===0}))
 const list=Array.from({length:30},()=>r.choose(pool,3)).flat().map(g=>g.id)
 assert.equal(new Set(list.slice(0,21)).size,19)
 assert.ok(list.filter(k=>k==='game0').length>list.filter(k=>k==='game4').length)
})
test('Schedule merge leaves unrelated scenes and device settings intact',()=>{
 const cfg={device:{modes:[{id:'work'}]},scenes:[{id:'sports',settings:{abc:123},enabled:false},{id:'sunset',pinned:true}],version:3}
 const copy=structuredClone(cfg)
 const entry=slot(ex(0),0,{secs:6,pinned:true},'lite',now)
 const next=combine(cfg,[entry])
 assert.deepEqual(other(next),cfg.scenes)
 assert.deepEqual(combine(next,[]),copy)
 assert.deepEqual(cfg,copy)
 assert.throws(()=>combine(cfg,[{id:'sports'}]))
})
test('Parsing season phases, AP votes, playoff and bowl rules',()=>{
 const c={date:new Date(now).toISOString(),status:{type:{state:'in'},displayClock:'4:10',period:4,clock:250},competitors:['away','home'].map((homeAway,i)=>({homeAway,team:{abbreviation:i?'TULN':'LSU',id:i?'2655':'99'},score:String(14+i)})),situation:{possession:'2655',possessionText:'LSU 25',down:3,distance:7}}
 const e={id:'1',competitions:[c],season:{type:1}}
 assert.equal(normalize(e,'NFL'),undefined)
 e.season.type=2
 assert.equal(normalize(e,'CFB'),undefined)
 const poll=polls({rankings:[{name:'AP Top 25',others:[{team:{abbreviation:'TULN',id:'2655'}}]}]})
 const g=normalize(e,'CFB',poll)
 assert.equal(g.spot,25);assert.equal(g.short,'3&7');assert.equal(g.ball,1);assert.ok(g.fav)
 e.season.type=3;c.notes=[{headline:'Example Bowl'}]
 assert.equal(normalize(e,'CFB',poll),undefined)
 c.notes=[{headline:'College Football Playoff First Round'}];assert.ok(normalize(e,'CFB'))
})
test('Baseball shows zero outs, bases and correct batting side',()=>{
 const g=normalize({season:{type:2},competitions:[{date:new Date(now).toISOString(),status:{period:9,type:{state:'in',shortDetail:'Bot 9th'}},competitors:['home','away'].map((homeAway,i)=>({team:{abbreviation:i?'SF':'LAD'},homeAway,score:'2'})),situation:{balls:2,strikes:1,outs:0,onFirst:true,onSecond:false,onThird:true}}]},'MLB')
 assert.equal(g.outs,0);assert.deepEqual(g.bases,[true,false,true]);assert.equal(g.ball,1);assert.deepEqual(g.t,['SFG','LAD']);assert.equal(g.count,'2-1')
 assert.equal(standing({standingSummary:'1st in Pacific Division'},'NBA').standing,'1 PACIFIC')
})
