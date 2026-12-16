import {badge} from './badges.mjs'
import {board} from './render.mjs'
import {scene,ID} from './config.mjs'
import {pack,render} from './display.mjs'
const rgb=c=>[1,3,5].map(j=>parseInt(c.slice(j,j+2),16))
const white=[243,248,255],amber=[255,190,62],gray=[170,199,223],panel=[18,32,44],blue=[110,196,255]
export function native(g,mode='pixel'){
 const ops=[],p=board(g)
 function text(x,y,s,color=white,font='small'){if(s!=null&&s!=='')ops.push({type:'text',x,y,text:String(s),color,font})}
 function rect(x,y,w,h,color){ops.push({type:'rect',x,y,w,h,color,fill:true})}
 const full=mode==='pixel',lite=mode==='lite',nba=g.lg==='NBA'&&!g.pre&&!g.done
 const tall=11
 const branded=mode==='branded',minimal=mode==='basic'||branded
 if(g.card){
  if(branded){
   rect(0,0,64,11,rgb(p[0]));badge(g,0,0,rect,text)
   text(13,3,(g.t[0]+' '+g.card.label).slice(0,12))
   text(1,13,g.card.main.slice(0,15),amber,g.card.main.length<=10?'med':'small')
   text(1,25,g.card.sub.slice(0,15),gray)
   return {ops}
  }
  rect(0,0,64,9,rgb(p[0]))
  text(1,2,(g.t[0]+' '+g.card.label).slice(0,14))
  text(1,12,g.card.main.slice(0,15),amber,g.card.main.length<=10?'med':'small')
  text(1,24,g.card.sub.slice(0,15),gray)
  return {ops}
 }
 if(!nba&&!branded)rect(g.pre?48:44,0,g.pre?16:20,23,panel)
 for(let i=0;i<2;i++){
  const py=i*12,y=i*(tall+1),bg=p[py*64]
  const wide=nba?31:26
  rect(0,y,wide,tall,rgb(bg))
  if(branded)badge(g,i,y,rect,text)
  if(!minimal){
   const sprite=Array(2048).fill(null)
   for(let b=0;b<9;b++)for(let a=0;a<13;a++){
    const c=p[64*(py+b+1)+a]
    if(c&&c!==bg)sprite[64*(y+b+(nba?3:1))+a]=c
   }
   if(full){
    const b=pack(sprite)
    ops.push(...render({settings:{boards:[b]}}).ops)
   }else{
    const sw=lite?6:9,sh=lite?5:7
    for(let b=0;b<sh;b++){
     const colors=[]
     for(let a=0;a<sw;a++){
      const hist={}
      for(let sy=Math.floor(9*b/sh);sy<Math.floor(9*(b+1)/sh);sy++){
       for(let sx=Math.floor(13*a/sw);sx<Math.floor(13*(a+1)/sw);sx++){
        const v=p[64*(py+sy+1)+sx]
        if(v&&v!==bg)hist[v]=(hist[v]||0)+1
       }
      }
      colors.push(Object.keys(hist).sort((a,b)=>hist[b]-hist[a])[0])
     }
     for(let a=0;a<sw;){
      const c=colors[a];let e=a+1
      while(e<sw&&colors[e]===c)e++
      if(c)rect(Math.floor(a*12/sw),y+1+Math.floor(b*9/sh),Math.floor(e*12/sw)-Math.floor(a*12/sw),Math.floor((b+1)*9/sh)-Math.floor(b*9/sh),rgb(c))
      a=e
     }
    }
   }
  }
  const big=nba||minimal&&!branded
  text(minimal&&!branded?3:13,y+(big?2:3),g.t[i].slice(0,3),white,big?'med':'small')
  if(g.ball===i)for(let j=0;j<3;j++)rect(wide+1+j,y+Math.floor(tall/2)-2+j,1,5-j*2,amber)
  const val=String(g.s[i])
  if(g.pre)text(27,y+3,val.slice(0,5),gray)
  else if(nba)text(62-6*val.length,y+2,val,white,'med')
  else text(43-Math.min(3,val.length)*(val.length>2?4:6),y+(val.length>2?3:2),val,g.done&&g.win!==i?gray:white,val.length>2?'small':'med')
 }
 if(nba){
  rect(0,24,64,8,panel);text(g.phase.length>2?1:9,25,g.phase,gray,'med');text(27,25,g.clock?.slice(0,6),amber,'med')
 }else if(g.pre||g.done){
  text(g.pre?50:44,3,g.pre?g.day:'FINAL',white)
  text(g.pre?50:47,14,g.pre?g.lg:g.finish||g.lg,gray)
  text(3,25,g.pre?(g.time==='TBD'?'TIME TBD':g.time+' PT'):g.win==null?'TIE':g.t[g.win]+' WIN',amber,'med')
 }else if(g.lg==='MLB'){
  text(44,1,g.phase.replace(/^(BOT|TOP) (\d\d)$/,(_,v,n)=>v[0]+n),amber)
  if(g.bases)for(let j=0;j<3;j++){
   const x=59-j*6,y=j===1?10:16,c=g.bases[j]?amber:[68,97,119]
   rect(x-2,y-1,5,3,c)
   if(!minimal)rect(x-1,y-2,3,5,c)
  }
  text(1,26,'COUNT '+g.count,white);text(42,26,(g.outs??'-')+' OUT',gray)
 }else{
  text(g.phase.length>3?46:48,2,g.phase,gray);text(44,9,g.clock?.slice(0,5),amber);text(45,16,g.short?.slice(0,5))
  text(0,26,g.line.replace(' ',''),gray)
  if(Number.isFinite(g.spot)){
   rect(25,25,39,7,[11,63,43])
   if(!minimal){
    rect(25,25,2,7,rgb(p[25*64+25]));rect(62,25,2,7,rgb(p[25*64+63]))
    for(let x=1;x<10;x+=lite?2:1)rect(27+Math.round(x*3.4),25,1,2,[112,173,150])
   }
   if(g.need)rect(Math.max(27,Math.min(61,27+Math.round((g.spot+(g.ball?-g.need:g.need))*.34))),25,1,7,amber)
   rect(27+Math.round(g.spot*.34),25,1,7,white)
  }
 }
 return {ops}
}
export function nativeScene(g,{mode='lite',secs=10,id=ID,pin=false,mins=5}={}){
 const spec=native(g,mode)
 if(mode==='basic')for(const op of spec.ops)if(op.type==='rect'){op.width=op.w;op.height=op.h}
 if(mode==='basic'&&id===ID){
  // Keep the renderer identical across rotations. Supply the last drawing for offline display.
  const item=scene(id,'function render(ctx){return ctx.settings.frame}',{frame:spec},secs,pin,mins)
  item.settings.spec=spec
  return item
 }
 const code='function render(ctx){return '+JSON.stringify(spec)+'}'
 return scene(id,code,{},secs,pin,mins)
}
