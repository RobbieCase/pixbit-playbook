import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {examples,situation} from './render.mjs'
import {scoreboard,encode} from './scoreboard.mjs'
import {oneScene} from './deck.mjs'
const teams=JSON.parse(fs.readFileSync(new URL('team-art.json',import.meta.url)))
function decode(data){
 const a=Buffer.from(data,'base64'),bits=7-a[0],out=Buffer.alloc(286)
 let i=0
 for(let p=2+2*a[1];p<a.length;p++){
  const cmd=a[p],index=(cmd&127)>>bits
  if(cmd<128){i+=cmd+1;continue}
  assert(index>=1&&index<=a[1])
  for(let n=(cmd&((1<<bits)-1))+1;n;n--)out.writeUInt16BE(a.readUInt16BE(index*2),2*i++)
 }
 assert.equal(i,143)
 return out
}
function verify(g){
 const f=scoreboard(g),s=oneScene(f)
 assert(Buffer.byteLength(JSON.stringify(f))<=2000)
 const fn=Function('return '+s.settings.code)()
 assert.deepEqual(fn({settings:s.settings.params}),f)
 const logos=f.ops.filter(o=>o.type==='sprite')
 assert.equal(logos.length,g.t.length)
 for(const [i,op] of logos.entries()){
  assert.deepEqual([op.x,op.y,op.w,op.h],[1,1+i*12,13,11])
  assert(decode(op.data).some(Boolean))
 }
 return f
}
test('Packed artwork fits the display for every team and resolves Oracle league IDs',()=>{
 assert.equal(Object.keys(teams).length,358)
 for(const [key,[id,,color,base64]] of Object.entries(teams)){
  const [lg,code]=key.split(':'),raw=Buffer.from(base64,'base64')
  assert.deepEqual(decode(encode(raw)),raw)
  const g=situation(examples.find(m=>m.lg===lg),0)
  const f=verify({...g,t:[code,code],teamIds:['score-'+id,'score-'+id]})
  assert.deepEqual(f.ops.find(o=>o.x===15).color,color)
 }
})
test('NFL, college, NBA, MLB, records, pregame, final, long clocks and bases',()=>{
 for(const m of examples){
  for(let phase=0;phase<4;phase++)verify(situation(m,phase))
  verify({lg:m.lg,t:[m.t[0]],card:{label:'RECORD',main:'12-4',sub:'2 DIVISION'}})
  for(const n of [4,10,103])for(const ball of [0,1]){
   const g={...situation(m,0),s:[n,n+1],clock:'12:00',short:'1&10',ball}
   const f=verify(g)
   if(m.lg==='MLB')assert.equal(f.ops.filter(o=>o.w===4&&o.h===4).length,3)
   if(['NFL','CFB'].includes(m.lg))assert.ok(f.ops.some(o=>o.text==='1&10'&&o.font==='small'))
   assert.equal(scoreboard(g,true).ops.some(o=>o.type==='sprite'),false)
  }
 }
})
