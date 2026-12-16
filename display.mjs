import {board} from './render.mjs'
import {scene,ID} from './config.mjs'

// Ordered fill runs, including repeated backgrounds, packed for PixBit's 64 KiB config.
const alphabet='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
export function pack(g,mode="exact"){
 const pixels=Array.isArray(g)?g:board(g),palette=[],base=Array(2048).fill(null)
 let stream=''
 function emit(x,y,w,h,color){
  if(!palette.includes(color))palette.push(color)
  if(palette.length>64) throw Error('Too many colors')
  stream+=[x,y,w-1,h-1,palette.indexOf(color)].map(v=>alphabet[v]).join('')
  for(let r=y;r<y+h;r++)base.fill(color,r*64+x,r*64+x+w)
 }
 const areas=[[0,0,27,11],[0,12,27,11],[0,0,32,11],[0,12,32,11],[44,0,20,23],[48,0,16,23],[25,25,39,7],[0,24,64,8],[0,25,64,7],[0,0,64,11]]
 for(const [x,y,w,h] of areas){
  const hist=new Map()
  for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
   let v=pixels[j*64+i]
   if(v)hist.set(v,(hist.get(v)||0)+1)
  }
  const [color,count]=[...hist].sort((a,b)=>b[1]-a[1])[0]||[]
  if(count>w*h*.29&&base[y*64+x]!==color&&pixels.slice(y*64+x,y*64+x+w).every(v=>v!=null))emit(x,y,w,h,color)
 }
 for(let i=0;i<2048;i++){
  const x=i%64,y=i>>6,target=pixels[i]
  if(target===base[i])continue
  let w=1,h=1
  while(x+w<64&&pixels[i+w]===target&&base[i+w]!==target)w++
  outer:while(y+h<32){
   for(let j=0;j<w;j++)if(pixels[i+h*64+j]!==target||base[i+h*64+j]===target)break outer
   h++
  }
  emit(x,y,w,h,target)
 }
 return {p:palette.map(v=>[1,3,5].map(k=>v?parseInt(v.slice(k,k+2),16):0)),r:stream}
}
// Shipped as plain JS. No credential or outbound request in a scene.
export function render(ctx){
 var a='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
 var s=ctx.settings,frames=[]
 for(var j=0;j<s.boards.length;j++){
  var b=s.boards[j],ops=[]
  for(var i=0;i<b.r.length;i+=5){
   var x=a.indexOf(b.r[i]),y=a.indexOf(b.r[i+1]),w=1+a.indexOf(b.r[i+2]),h=1+a.indexOf(b.r[i+3])
   ops.push({type:'rect',x:x,y:y,w:w,h:h,color:b.p[a.indexOf(b.r[i+4])],fill:true})
  }
  for(var k=0;k<(b.t||[]).length;k++){var t=b.t[k];ops.push({type:"text",x:t[0],y:t[1],text:t[2],font:t[3],color:t[4]})}
  frames.push({ops:ops})
 }
 return frames.length===1?frames[0]:{frames:frames,frame_ms:s.ms}
}
export function makeScene(games,{id=ID,pinned=false,secs=6,lease=5,mode="exact"}={}){
 const boards=games.map(g=>mode==="exact"?pack(g):compact(g,mode))
 return scene(id,render.toString(),{boards,ms:secs*1000},Math.max(10,Math.min(300,secs*boards.length)),pinned,lease)
}
export function compact(g,mode){
 const pix=board(g)
 const white=[242,247,255], gold=[255,190,68], gray=[164,193,217]
 const t=[]
 function label(x,y,v,c=white,font='small'){t.push([x,y,String(v),font,c])}
 function set(x,y,w,h,c){for(let r=y;r<y+h;r++)pix.fill(c,64*r+x,64*r+x+w)}
 const pick=(x,y)=>pix[y*64+x]
 const tiny=mode==='tiny'
 const nba=g.lg==='NBA'&&!g.done&&!g.pre
 if(g.card){
  set(0,0,64,32,null)
  label(1,1,g.t[0]+' '+g.card.label,gold)
  label(1,12,g.card.main,white,g.card.main.length<=9?'med':'small')
  label(1,24,g.card.sub,gray)
 }else{
  const edge=nba?32:27
  for(let i=0;i<2;i++){
   const y=i*12,bg=pick(0,y)
   set(13,y,edge-13,11,bg)
   if(tiny){
    const region=pix.slice()
    set(0,y,13,11,bg)
    for(let r=0;r<4;r++)for(let j=0;j<6;j++){
     const a=region[(y+1+2*r)*64+j*2+1]
     if(a!==bg)set(2*j,y+1+2*r,2,2,a)
    }
   }
   label(14,y+(nba?2:3),g.t[i],white,nba?'med':'small')
   if(tiny||g.pre){
    set(edge+3,y,(g.pre?48:nba?64:44)-edge-3,11,null)
    label(g.pre?27:nba?40:31,y+(g.pre?3:2),g.s[i],g.pre?gray:white,g.pre?'small':'med')
   }
  }
  if(g.pre||g.done){
   set(0,24,64,8,null);set(g.pre?48:44,0,g.pre?16:20,23,'#14212e')
   label(g.pre?50:44,3,g.pre?g.day:'FINAL')
   label(g.pre?50:47,14,g.pre?g.lg:g.finish||g.lg,gray)
   label(11,25,g.pre?g.time+' PT':g.win==null?'TIE':g.t[g.win]+' WIN',gold)
  }else if(nba){
   set(0,24,64,8,'#14212e')
   label(8,25,g.phase,gray,'med');label(26,25,g.clock,gold,'med')
  }else if(g.lg==='MLB'){
   set(44,0,20,7,'#14212e');label(45,1,g.phase,gold)
   set(0,25,64,7,'#0c1723');label(1,26,'COUNT '+g.count);label(43,26,(g.outs??'-')+' OUT')
   if(tiny||!g.bases){
    set(44,7,20,16,'#14212e')
    if(g.bases)for(let j=0;j<3;j++)set(58-j*6,j===1?9:15,4,4,g.bases[j]?'#ffbe47':'#60788d')
   }
  }else{
   set(44,0,20,23,'#14212e')
   label(49,2,g.phase,gray);label(44,9,g.clock,gold);label(46,16,g.short)
   set(0,25,25,7,null);label(0,26,g.line)
   if(!tiny&&Number.isFinite(g.spot))for(let j=1;j<10;j+=2){const a=27+Math.round(j*3.4);if(pick(a,25)==="#7db29a")set(a,25,1,7,"#0c432c")}
   if(tiny||!Number.isFinite(g.spot)){
    set(25,25,39,7,'#0c432c')
    if(Number.isFinite(g.spot)){set(27+Math.round(g.spot*.34),25,1,7,'#ffffff');if(g.need)set(Math.max(27,Math.min(61,27+Math.round((g.spot+(g.ball?-g.need:g.need))*.34))),25,1,7,'#ffbe47')}
   }
  }
 }
 return {...pack(pix),t}
}
