import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {clock,forecast,today} from './city.mjs'
import {parseDaily,weatherSource,parseNws,light} from './weather.mjs'
import {canvas,raster,bytes,width} from './pixels.mjs'
import {scoreboard} from './scoreboard.mjs'
import {oneScene} from './deck.mjs'
import {examples,situation} from './render.mjs'

const now=Date.parse('2026-12-15T12:05:00-08:00')
const day={day:'20261215',icon:'mix',rain:10,high:74,low:54,current:67,rise:410,set:1005}
const date=n=>'2026-12-'+(15+n)
// Decode the bytes independently from the encoder, including the black skips.
function verify(spec,margin=true){
 const s=oneScene(spec)
 const rendered=Function('return '+s.settings.code)()({settings:JSON.parse(JSON.stringify(s.settings.params))})
 assert.deepEqual(rendered,spec)
 assert(bytes(rendered)<=2000)
 for(const f of rendered.frames||[rendered]){
  for(const op of f.ops){
   assert.equal(op.type,'sprite')
   assert.equal(op.enc,'pk')
   const buf=Buffer.from(op.data,'base64'),shift=7-buf[0]
   let n=0
   for(const v of buf.subarray(2+buf[1]*2)){
    if(v<128){n+=v+1;continue}
    const index=(v&127)>>shift
    assert(index>0&&index<=buf[1])
    const len=(v&((1<<shift)-1))+1
    if(margin)for(let k=n;k<n+len;k++){
     const x=op.x+k%op.w,y=op.y+Math.floor(k/op.w)
     assert(x>=1&&x<=62&&y>=1&&y<=30,'lit border '+[x,y])
    }
    n+=len
   }
   assert.equal(n,op.w*op.h)
  }
 }
}
test('Photographed cards, NFL ties, late starts, dates, long standings and records',()=>{
 const pre=(lg,t,s,day,time)=>({lg,t,s,day,time,pre:true})
 for(const g of [pre('NBA',['LAL','MIN'],['19-6','20-7'],'WED','6:30P'),
  pre('NBA',['NO','LAL'],['8-18','19-6'],'MON','7:00P'),
  pre('NFL',['SEA','PHI'],['8-5','4-9'],'SAT','2:00P'),
  pre('NFL',['ATL','WAS'],['3-10','5-6-1'],'SUN','10:00A'),
  pre('NFL',['PHI','WAS'],['10-5-1','10-10-1'],'12/31','11:45A'),
  pre('MLB',['SFG','LAD'],['102-60','100-100'],'10/21','11:05A'),
  pre('CFB',['CLEM','TEX'],['10-2','11-1'],'SAT','TBD')]){
  const f=scoreboard(g),text=f.ops.filter(o=>o.type==='text')
  for(const value of [...g.t,...g.s])assert(text.some(o=>o.text===value),value)
  assert.deepEqual(text.filter(o=>o.y===25).map(o=>o.text),[g.day,g.time,g.lg])
  verify(raster(f));verify(raster(scoreboard(g,true)))
 }
 for(const [lg,t,main,sub] of [['CFB','TEX','10-2','2 SEC'],['CFB','MIA','11-1','1 ACC'],['NFL','WAS','5-6-1','4 NFC EAST'],['NBA','LAL','19-6','2 WESTERN CONFERENCE']]){
  const f=scoreboard({lg,t:[t],card:{label:'RECORD',main,sub}})
  const [band,title,body]=f.ops
  assert.equal(title.text,t+' RECORD');assert.equal(body.text,main)
  const left=title.x-band.x,right=band.w-left-width(title.text,title.font)
  assert(left>0&&right>0&&Math.abs(left-right)<=1)
  verify(raster(f))
 }
 assert.throws(()=>canvas().text(59,2,'WED',0xffffff))
 assert.throws(()=>canvas().label(0,18,4,'100-10',0xffffff))
})
test('Every team on the actual wire, with safe rim and symmetric name padding',()=>{
 for(const key of Object.keys(JSON.parse(fs.readFileSync(new URL('team-art.json',import.meta.url))))){
  const [lg,team]=key.split(':')
  const g=situation(examples.find(e=>e.lg===lg),0)
  const f=scoreboard({...g,t:[team,team],s:[100,101]})
  for(const [i,op] of f.ops.entries())if(op.x===15&&op.h===9){
   const name=f.ops[i+1],pad=name.x-op.x
   assert(pad>=1&&op.w-pad===pad+width(name.text,name.font))
  }
  verify(raster(f))
 }
})
test('All weather symbols and phases fit, preserving the last column and lean stills',()=>{
 const icons=['sun','mix','cloud','rain','storm','snow']
 for(const icon of icons){
  for(const current of [null,-10,0,67,108]){
   const d={...day,icon,current,high:105,rain:100}
   verify(today(d,false,now));verify(today(d,true,now+9*3600000))
  }
  for(const b of icons)for(const c of icons){
   const f=forecast([day,{...day,icon:b,rain:0},{...day,icon:c,high:111,rain:100}].map((d,i)=>i?d:{...d,icon}))
   assert.equal(f.frames.length,2)
   verify(f)
  }
 }
})
test('Pacific solar transitions, winter/summer and changing city details',()=>{
 for(const t of ['2026-12-15T08:00Z','2026-07-15T07:00Z']){
  for(let i=0;i<1440;i+=19){
   const f=clock(Date.parse(t)+i*60000)
   verify(f,false);assert(f.frames);assert.notDeepEqual(f.frames[0],f.frames[1])
  }
 }
 const time=m=>Date.parse('2026-12-15T08:00Z')+m*60000
 for(const m of [day.rise,day.set]){
  assert.notDeepEqual(clock(time(m-1),[day]).frames[0].ops[0].data,clock(time(m-1),[{...day,rise:day.rise-1,set:day.set-1}]).frames[0].ops[0].data)
 }
 assert.equal(light(time(day.set),[day]),'sunset')
 assert.equal(clock(now,[day],true).frames,undefined)
})
test('Daylight majority, current freshness, fallback and midnight rollover',async()=>{
 const rows=parseDaily({utc_offset_seconds:-28800,current:{time:date(0)+'T12:00',temperature_2m:64.1,weather_code:2},
  daily:{time:[0,1,2,3,4].map(date),temperature_2m_max:[74,76,77,70,69],temperature_2m_min:[55,56,52,48,43],
   weather_code:[3,3,3,3,3],precipitation_probability_max:[0,0,100,20,40]},
  hourly:{time:['04','09','11','13','14','23'].map(t=>date(0)+'T'+t+':00'),is_day:[0,1,1,1,1,0],weather_code:[3,3,0,0,0,3]}})
 assert.deepEqual([rows[0].icon,rows[0].current,rows[0].low,rows[0].nowIcon,rows[0].rain],['sun',64,55,'mix',0])
 let loads=0
 const w=weatherSource(async()=>{loads++;return rows},async()=>[])
 const first=await w(now);assert.equal(first.today.current,64)
 assert.deepEqual(first.days.map(d=>d.day),['20261216','20261217','20261218'])
 await w(now+14*60000);assert.equal(loads,1)
 await w(now+15*60000);assert.equal(loads,2)
 assert.equal((await w(now+31*60000)).today.current,null)
 const after=await w(Date.parse('2026-12-16T00:01:00-08:00'))
 assert.equal(after.today.day,'20261216');assert.equal(after.days[2].day,'20261219')
 const nws=parseNws({properties:{periods:[1,2,3].map(i=>({startTime:date(i)+'T06:00:00-08:00',isDaytime:true,temperature:69,shortForecast:'Sunny'}))}})
 const backup=await weatherSource(async()=>[],async()=>nws)(now)
 assert.equal(backup.today,undefined);assert.equal(backup.days[0].day,'20261216')
})
test('Sky fades toward the mountain ridge across all seven lighting modes',()=>{
 for(const minute of [60,410,465,720,950,1005,1170]){
  const t=Date.parse('2026-12-15T08:00Z')+minute*60000
  const f=clock(t,[day])
  assert.equal(f.frames.length,2)
  for(const page of f.frames){
   const buf=Buffer.from(page.ops[0].data,'base64'),shift=7-buf[0],pixels=[]
   for(const cmd of buf.subarray(2+buf[1]*2)){
    const count=cmd<128?cmd+1:(cmd&((1<<shift)-1))+1
    const color=cmd<128?0:buf.readUInt16BE(2*((cmd&127)>>shift))
    for(let j=0;j<count;j++)pixels.push(color)
   }
   const sky=Array.from({length:17},(_,y)=>pixels[y*64+63])
   assert(new Set(sky).size>=5)
   for(let y=1;y<sky.length;y++){
    const a=sky[y-1],b=sky[y]
    assert(Math.abs((a>>11)-(b>>11))<=5)
    assert(Math.abs((a>>5&63)-(b>>5&63))<=5)
    assert(Math.abs((a&31)-(b&31))<=3)
   }
  }
 }
})
test('Golden hours shift with local sunrise and sunset and last exactly 60 minutes',()=>{
 for(const [midnight,sky] of [['2026-12-15T08:00Z',{...day,rise:411}],['2026-07-15T07:00Z',{day:'20260715',rise:354,set:1206}]]){
  const phase=m=>light(Date.parse(midnight)+m*60000,[sky])
  for(const [start,label,next] of [[sky.rise+25,'morning gold','day'],[sky.set-85,'evening gold','sunset']]){
   assert.notEqual(phase(start-1),label)
   for(let i=0;i<60;i++)assert.equal(phase(start+i),label)
   assert.equal(phase(start+60),next)
  }
 }
})
test('Borderless clock keeps contrast while the sky blends one minute at a time',()=>{
 const lum=c=>{
  const v=n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4
  return .05+.2126*v((c>>11)/31)+.7152*v((c>>5&63)/63)+.0722*v((c&31)/31)
 }
 let previous,lightInk,flips=0
 for(let i=0;i<1440;i++){
  const t=Date.parse('2026-12-15T08:00Z')+i*60000
  const spec=clock(t,[day])
  assert.equal(spec.frames.length,2)
  const b=Buffer.from(spec.frames[0].ops[0].data,'base64'),shift=7-b[0],pixels=[]
  for(const op of b.subarray(2+2*b[1])){
   if(pixels.length>=64*17)break
   const n=op<128?op+1:(op&((1<<shift)-1))+1
   const c=op<128?0:b.readUInt16BE(((op&127)>>shift)*2)
   for(let j=0;j<n;j++)pixels.push(c)
  }
  const top=pixels[0],lower=pixels[8*64]
  const glyph=pixels.slice(2*64+2,2*64+31).find(c=>c!==top)
  assert(glyph)
  for(const sky of [top,lower]){
   const ratio=lum(glyph)/lum(sky)
   assert(Math.max(ratio,1/ratio)>=3,'minute '+i)
  }
  const bright=lum(glyph)>lum(top)
  if(i&&bright!==lightInk)flips++
  lightInk=bright
  const sky=Array.from({length:17},(_,y)=>pixels[y*64+63])
  if(previous)for(const [j,p] of sky.entries()){
   const q=previous[j]
   assert(Math.abs((p>>11)-(q>>11))<=2&&Math.abs((p>>5&63)-(q>>5&63))<=3&&Math.abs((p&31)-(q&31))<=1,'sky jumped at '+i)
  }
  previous=sky
 }
 assert.equal(flips,2)
})

function pixels(frame){
 const d=Buffer.from(frame.ops[0].data,'base64'),bits=7-d[0],led=[]
 for(const v of d.subarray(2+2*d[1])){
  const color=v<128?0:d.readUInt16BE(2*((v&127)>>bits))
  const count=v<128?v+1:(v&((1<<bits)-1))+1
  for(let i=0;i<count;i++)led.push(color)
 }
 assert.equal(led.length,2048)
 return (x,y)=>led[64*y+x]
}

test('Clear-day sun has a centered 6 by 6 core and two-LED rim in both frames',()=>{
 const sunny={...day,icon:'sun',rain:0}
 const spec=today(sunny,false,now)
 verify(spec)
 assert.equal(spec.frames.length,2)
 assert.deepEqual(today(sunny,true,now),spec.frames[0])
 for(const p of spec.frames.map(pixels)){
  for(let y=9;y<=24;y++)for(let x=2;x<30;x++){
   assert.equal(p(x,y),p(31-x,y))
   assert.equal(p(x,y),p(x,33-y))
   const dx=Math.abs(x-15.5),dy=Math.abs(y-16.5)
   if(Math.max(dx,dy)<5){
    const yellow=0xff6e,gold=0xfde7
    assert.equal(p(x,y),Math.max(dx,dy)<3?yellow:Math.min(dx,dy)<3?gold:0)
   }
  }
 }
})

test('Night crescents retain their proportions and Fahrenheit labels have two clear columns',()=>{
 const atNight=now+9*3600000
 const gap=(p,x,y,h)=>{
  const column=a=>Array.from({length:h},(_,j)=>p(a,y+j)).some(Boolean)
  assert.deepEqual([x-3,x-2,x-1,x].map(column),[true,false,false,true])
 }
 for(const current of [8,60,108,-10]){
  const spec=today({...day,icon:'sun',current},false,atNight)
  verify(spec)
  assert.equal(spec.frames.length,2)
  const [a,b]=spec.frames.map(pixels)
  for(const p of [a,b]){
   gap(p,({8:49,60:54,108:58,'-10':58})[current],10,14)
   assert(p(13,10)&&p(8,16)&&p(20,17)&&p(13,22))
   assert(!p(16,16)&&!p(21,17)&&!p(13,23))
   assert.equal(p(13,10),0xd77f)
  }
  assert.notEqual(a(21,12),b(21,12))
 }
 const partly=today({...day,icon:'mix'},false,atNight)
 verify(partly)
 assert.equal(partly.frames.length,2)
 for(const [i,p] of partly.frames.map(pixels).entries()){
  let visible=0
  for(let y=8;y<25;y++)for(let x=1;x<29;x++)if([0xd77f,0x85bd].includes(p(x,y))){
   assert(y>=9&&y<=16&&x>=9&&x<=15)
   visible++
  }
  assert.equal(visible,[24,26][i])
  assert.equal(p(14,9),0xd77f)
  assert.equal(p(15,9),0xd77f)
  assert.equal(p(13,9),0)
  assert.equal(p(16+i,15),0xf7df)
  assert.equal(p(15+i,15),0)
 }
 const outlook=forecast([8,74,102].map(high=>({...day,high})))
 for(const p of outlook.frames.map(pixels))for(const x of [12,35,58])gap(p,x,18,5)
 for(const t of ['20:08','22:08','23:58','01:12']){
  const spec=clock(Date.parse('2026-12-15T'+t+':00-08:00'),[day])
  verify(spec,false)
  assert.equal(spec.frames.length,2)
  for(const p of spec.frames.map(pixels)){
   const top=2
   const color=p(54,top)
   assert.equal(p(51,top+3),color);assert.equal(p(58,top+4),color);assert.equal(p(55,top+7),color)
   assert.equal(color,0xc6de)
   assert.notEqual(p(54,top-1),color);assert.notEqual(p(55,top+8),color)
   assert.notEqual(p(56,top+3),color)
  }
 }
})
