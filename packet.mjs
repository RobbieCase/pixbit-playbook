import {scene,ID} from './config.mjs'
import {runtime} from './connect.mjs'
// The scene code runs on PixBit's rendering service. Keep the config itself small.
export function render(ctx){
 var p=ctx.settings,frames=[]
 for(var i=0;i<p.pages.length;i++){
  var ops=[],page=p.pages[i]
  for(var j=0;j<page.length;j++){
   var v=page[j],c=v[4]
   var rgb=[(c>>16)&255,(c>>8)&255,c&255]
   if(typeof v[2]==='string')ops.push({type:'text',x:v[0],y:v[1],text:v[2],font:v[3]?'med':'small',color:rgb})
   else ops.push({type:'rect',x:v[0],y:v[1],w:v[2],h:v[3],color:rgb,fill:true})
  }
  frames.push({ops:ops})
 }
 return frames.length===1?frames[0]:{frames:frames,frame_ms:p.ms}
}
export function packet(frames,ms,schedule){
 const pages=frames.map(f=>f.ops.map(o=>[o.x,o.y,o.text??o.w,o.h??Number(o.font==='med'),o.color.reduce((a,v)=>a*256+v,0)]))
 const s=scene(ID,render.toString(),{runtime,deck:1,pages,ms},300,true)
 s.schedule=schedule
 return s
}
