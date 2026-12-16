import {inflateSync} from 'node:zlib'
import {settings,leagues} from './sports.mjs'
const cached=new Map()
const drawn={NFL:['WAS','PHI','HOU'],MLB:['SFG','LAD','CHW'],NBA:['BOS','LAL'],CFB:['MIA','TEX','TUL']}
const hex=vals=>'#'+vals.map(v=>Math.min(255,Math.round(v)).toString(16).padStart(2,'0')).join('')
function blend(rgb,min,max){const top=Math.max(...rgb,1);return hex(rgb.map(v=>v/top*max+min))}
export function png(data){
 if(data.length>2000000||data.toString('ascii',1,4)!=='PNG')throw Error('PNG expected')
 let pos=8,w,h,colors,trans,channels,kind,parts=[]
 while(pos<data.length-8){
  const len=data.readUInt32BE(pos),tag=data.toString('ascii',pos+4,pos+8),chunk=data.subarray(pos+8,pos+8+len)
  pos+=12+len
  if(tag==='IHDR'){
   w=chunk.readUInt32BE(0);h=chunk.readUInt32BE(4);kind=chunk[9];channels=({2:3,3:1,6:4})[kind]
   if(chunk[8]!==8||chunk[12]||!channels||w*h>2000000||!w||!h)throw Error('Unsupported dimensions')
  }
  if(tag==='PLTE')colors=chunk
  if(tag==='tRNS')trans=chunk
  if(tag==='IDAT')parts.push(chunk)
 }
 const raw=inflateSync(Buffer.concat(parts),{maxOutputLength:9000000})
 const rows=Buffer.alloc(w*h*channels)
 let offset=0,minX=w,minY=h,maxX=0,maxY=0
 const pixels=[]
 for(let y=0;y<h;y++){
  const f=raw[offset++]
  for(let x=0;x<w;x++){
   const i=(x+y*w)*channels
   for(let l=i;l<i+channels;l++){
    const a=x?rows[l-channels]:0,b=y?rows[l-w*channels]:0,c=x&&y?rows[l-w*channels-channels]:0
    let q=a+b-c,da=Math.abs(q-a),db=Math.abs(q-b),dc=Math.abs(q-c)
    const v=f===1?a:f===2?b:f===3?(a+b)>>1:f===4?(da<=db&&da<=dc?a:db<=dc?b:c):0
    rows[l]=raw[offset++]+v
   }
   const index=rows[i],base=kind===3?index*3:i,source=kind===3?colors:rows
   const alpha=kind===6?rows[i+3]:kind===3?(trans?.[index]??255):255
   if(alpha<100)continue
   pixels.push([x,y,source[base],source[base+1],source[base+2]])
   minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)
  }
 }
 const scale=Math.min(13/(1+maxX-minX),9/(1+maxY-minY))
 const buckets=Array.from({length:117},()=>[0,0,0,0])
 for(const [x,y,r,g,b] of pixels){
  const target=buckets[Math.floor(6.5+(x-(minX+maxX)/2)*scale)+13*Math.floor(4.5+(y-(minY+maxY)/2)*scale)]
  if(target){target[0]+=r;target[1]+=g;target[2]+=b;target[3]++}
 }
 const result=buckets.map(([r,g,b,n])=>n&&n*scale*scale>.3?hex([r,g,b].map(v=>Math.round(v/n/64)*59+12)):null)
 if(result.filter(Boolean).length<8)throw Error('Empty logo')
 return result
}
async function image(g,i){
 const key=g.lg+':'+g.teamIds?.[i]
 if(cached.has(key))return cached.get(key)
 const task=(async()=>{
  try{
   const path=g.logoUrls?.[i]||('https://a.espncdn.com/i/teamlogos/'+(g.lg==='CFB'?'ncaa':g.lg.toLowerCase())+'/500/'+(g.lg==='CFB'?g.teamIds[i]:g.t[i].toLowerCase())+'.png')
   const url=new URL(path)
   if(!['a.espncdn.com','assets-sports-gcp.thescore.com'].includes(url.hostname)||url.protocol!=='https:')return null
   const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(3500)})
   if(!res.ok)return null
   const buf=Buffer.from(await res.arrayBuffer())
   if(buf.length<24||buf.readUInt32BE(16)*buf.readUInt32BE(20)>262144)return null
   return png(buf)
  }catch{return null}
 })()
 cached.set(key,task)
 task.then(v=>{if(!v)setTimeout(()=>cached.delete(key),1800000).unref()})
 return task
}
export async function artwork(g,mode){
 const generic=g.t.map(t=>!drawn[g.lg].includes(t))
 const logos=await Promise.all(generic.map((v,i)=>v&&mode!=='basic'&&settings.logoDownloads?image(g,i):null))
 const colors=generic.map((v,i)=>{
  if(!v)return null
  const base=g.teamColors?.[i]||'#387ebb'
  const rgb=[1,3,5].map(j=>parseInt(base.slice(j,j+2),16))
  return [blend(rgb,85,165),blend(rgb,8,52),blend(rgb,38,148)]
 })
 return {...g,generic,logos,colors}
}
