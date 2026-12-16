import {small,big} from './render.mjs'
import {encode} from './scoreboard.mjs'

const fonts={small:{...small,'%':'51245','?':'71202',':':'02020',"'":'22000'},
 med:{...big,':':[0,4,4,0,4,4,0],'/':[1,1,2,4,8,16,16],'.':[0,0,0,0,0,6,6]}}
export const width=(s,font='small')=>String(s).length*(font==='med'?6:4)-1
export const rgb=h=>Array.isArray(h)?h:[h>>16&255,h>>8&255,h&255]
function bounds(x,y,w,h,inset=0){
 if(![x,y,w,h].every(Number.isInteger)||x<inset||y<inset||w<=0||h<=0||x+w>64-inset||y+h>32-inset)
  throw Error('Outside LED area '+[x,y,w,h])
}
export function canvas(){
 const raw=Buffer.alloc(4096)
 function rect(x,y,w,h,c){
  bounds(x,y,w,h)
  const [r,g,b]=rgb(c),pixel=(r>>3)<<11|(g>>2)<<5|b>>3
  for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)raw.writeUInt16BE(pixel,2*(j*64+i))
 }
 const dot=(x,y,c)=>rect(x,y,1,1,c)
 function text(x,y,s,c,font='small'){
  const w=font==='med'?5:3
  bounds(x,y,width(s,font),w+2,1)
  for(const ch of String(s).toUpperCase()){
   const rows=fonts[font][ch]
   if(!rows)throw Error('Unsupported glyph '+ch)
   for(let j=0;j<rows.length;j++)for(let i=0;i<w;i++)if(rows[j]&(1<<(w-1-i)))dot(x+i,y+j,c)
   x+=w+1
  }
 }
 function label(left,span,y,s,c,font='small'){
  if(width(s,font)>span)throw Error('Label wider than column '+s)
  text(left+Math.floor((span-width(s,font))/2),y,s,c,font)
 }
 const sprite=(limit=31)=>({type:'sprite',x:0,y:0,w:64,h:32,enc:'pk',data:encode(raw,limit)})
 return {rect,dot,text,label,sprite}
}
// A complete bitmap clears the preceding frame. Team marks keep their own palettes.
export function raster({ops}){
 const p=canvas(),marks=[]
 for(const o of ops){
  if(o.type==='text')p.text(o.x,o.y,o.text,o.color,o.font)
  else if(o.type==='rect')p.rect(o.x,o.y,o.w,o.h,o.color)
  else if(o.type==='sprite'){bounds(o.x,o.y,o.w,o.h,1);marks.push(o)}
  else throw Error('Unknown drawing command')
 }
 return {ops:[p.sprite(),...marks]}
}
export const bytes=f=>Buffer.byteLength(JSON.stringify(f))
export function compactFrame(spec){
 if(bytes(spec)>2000)throw Error('Frame exceeds compact panel budget')
 return spec
}
export function motion(draw,lean=false,ms=1500,count=2){
 const frames=[]
 for(let i=0;i<(lean?1:count);i++){
  const p=canvas()
  draw(p,i)
  const frame={ops:[p.sprite()]}
  if(i&&bytes({frames:[...frames,frame],frame_ms:ms})>2000)break
  frames.push(frame)
 }
 return compactFrame(frames.length>1?{frames,frame_ms:ms}:frames[0])
}
