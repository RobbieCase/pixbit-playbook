import fs from 'node:fs'
import {centered,bandColor} from './layout.mjs'

const teams=JSON.parse(fs.readFileSync(new URL('team-art.json',import.meta.url)))
const byID=new Map()
for(const [key,[id,eid]] of Object.entries(teams)){
 const lg=key.split(':')[0]
 byID.set(lg+':score-'+id,key)
 byID.set(lg+':'+eid,key)
}
const aliases={'NBA:NO':'NOP','NBA:NY':'NYK','NBA:UTAH':'UTA','NBA:GSW':'GS','MLB:SF':'SFG','MLB:CWS':'CHW','MLB:OAK':'ATH','NFL:WSH':'WAS','CFB:TULN':'TUL'}
function lookup(g,i){
 const k=g.lg+':'+g.t[i]
 return teams[byID.get(g.lg+':'+g.teamIds?.[i])||aliases[k]||k]
}
// PixBit pk sprites. Low bits count a run, high bits select a big-endian RGB565
// palette entry. Byte values 0..127 leave that many + 1 LEDs unlit.
export function encode(raw,maxColors=126){
 const pixels=Array.from({length:raw.length/2},(_,i)=>raw.readUInt16BE(i*2))
 const counts=new Map()
 for(const p of pixels)if(p)counts.set(p,(counts.get(p)||0)+1)
 const colors=[...counts.keys()].sort((a,b)=>counts.get(b)-counts.get(a))
 const distance=(a,b)=>4*((a>>11)-(b>>11))**2+((a>>5&63)-(b>>5&63))**2+4*((a&31)-(b&31))**2
 const palette=colors.slice(0,1)
 if(colors.length<=maxColors)palette.push(...colors.slice(1))
 else while(palette.length<maxColors){
  let best=0,winner
  for(const c of colors){
   const cost=counts.get(c)*Math.min(...palette.map(p=>distance(c,p)))
   if(cost>best){best=cost;winner=c}
  }
  palette.push(winner)
 }
 const cb=Math.max(1,Math.ceil(Math.log2(palette.length+1))),shift=7-cb
 const out=[cb,palette.length,...palette.flatMap(p=>[p>>8,p&255])]
 const ix=new Map([[0,0]])
 for(const c of colors){
  const closest=palette.reduce((a,b)=>distance(a,c)<=distance(b,c)?a:b)
  ix.set(c,1+palette.indexOf(closest))
 }
 for(let i=0;i<pixels.length;){
  const value=ix.get(pixels[i]),limit=value?1<<shift:128
  let n=1
  while(n<limit&&i+n<pixels.length&&value===ix.get(pixels[i+n]))n++
  out.push((value?128+(value<<shift):0)+n-1)
  i+=n
 }
 return Buffer.from(out).toString('base64')
}
const cache=new Map()
function sprite(t,i,limit){
 const key=t[3]+':'+limit
 if(!cache.has(key))cache.set(key,encode(Buffer.from(t[3],'base64'),limit))
 return {type:'sprite',x:1,y:1+i*12,w:13,h:11,enc:'pk',data:cache.get(key)}
}
function card(g){
 const band={type:'rect',fill:true,color:bandColor(g,0)}
 const clean=s=>String(s??'').toUpperCase().replace(/[^A-Z0-9 +&@#.:/-]/g,'').trim().replace(/ +/g,' ')
 const row=(y,choices,color,wide=false,header=false)=>{
  const v=choices.map(clean).find(s=>s&&s.length<=(header?11:15))||'--'
  const med=wide&&v.length<=10&&/^[A-Z0-9 :./-]+$/.test(v)
  const w=v.length*(med?6:4)-1
  return {type:'text',x:Math.floor(((header?78:64)-w)/2),y:y-(med?1:0),text:v,font:med?'med':'small',color}
 }
 const {main,sub,label}=g.card
 const brief=s=>clean(s).replace('CONFERENCE','CONF').replace('DIVISION','DIV').replace('PLAYOFF','PO').replace('AMERICAN','AMER').replace('NATIONAL','NATL')
 return {ops:[{...band,x:15,y:2,w:48,h:9},
  row(4,[g.t[0]+' '+label,g.t[0]+' '+g.lg,g.t[0]],[245,249,255],false,true),
  row(15,[main,brief(main)],[255,190,62],true),
  row(25,[sub,brief(sub),g.lg],[170,199,223])]}
}
export function scoreboard(g,lean=false){
 const ids=g.t.map((_,i)=>lookup(g,i))
 const game={...g,bandColors:ids.map(t=>t?.[2])}
 const base=g.card?card(game):centered(game)
 const fallback=(i)=>({type:'text',x:5,y:3+i*12,font:'med',text:String(g.t[i]).toUpperCase().match(/[A-Z0-9]/)?.[0]||'-',color:[198,218,236]})
 for(const limit of (lean?[0]:[126,63,31,15,7,0])){
  const marks=ids.map((t,i)=>limit&&t?sprite(t,i,limit):fallback(i))
  const frame={ops:[...base.ops,...marks]}
  if(Buffer.byteLength(JSON.stringify(frame))<=2000)return frame
 }
 throw Error('Scoreboard exceeds frame budget')
}
