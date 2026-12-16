import {lighting,solar} from './weather.mjs'
import {time,day} from './sports.mjs'
import {motion} from './pixels.mjs'
import {big} from './render.mjs'
export {compactFrame} from './pixels.mjs'
const white=0xf3f9ff,ice=0xc3d9f2,gold=0xffbe38,blue=0x56c7ff
// Upper sky, horizon, mountains, distant buildings, shade, facade, edge, windows.
const palette={
 'morning gold':[0x75b9e5,0xffe7a6,0x988db2,0x546e99,0x0c1d3a,0x587ba2,0xdc9f69,0xfff3cb],
 'evening gold':[0x6d9bcd,0xffb36a,0xaf6474,0x694c73,0x091933,0x564d7b,0xff9954,0xffe9a8],
 day:[0x449bd2,0x90daef,0x4b83b5,0x345c91,0x102952,0x3473a5,0x99c8dc,0xffedb4],
 sunrise:[0x705396,0xffb578,0xbc627c,0x734572,0x0a1028,0x644978,0xe99379,0xffdf93],
 sunset:[0x593e93,0xff8851,0xb64364,0x642c61,0x090d24,0x463267,0xff8064,0xffda7a],
 night:[0x050b25,0x182856,0x111a3a,0x10142f,0x060d1c,0x152649,0x537bab,0xffdc8a],
 late:[0x03051b,0x111536,0x0a1028,0x080b1c,0x030512,0x111933,0x364a74,0xbaaf8c]
}
const eveningSky=[palette['evening gold'][0],0x94a3bc,0xbba8a9,0xddaa93,0xf2ac7d,palette['evening gold'][1]]
// Six sky tones share a 15-color RGB565 palette with the skyline.
function blend(top,bottom,t){
 const mix=shift=>Math.round((top>>shift&255)*(1-t)+(bottom>>shift&255)*t)
 return (mix(16)<<16)|(mix(8)<<8)|mix(0)
}
// Measure the actual RGB565 tones under the digit rows. Fading through
// middle gray makes the time disappear, so pick the better contrasting tint.
function brightness(c){
 const linear=n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4
 return .05+.2126*linear((c>>19)/31)+.7152*linear((c>>10&63)/63)+.0722*linear((c>>3&31)/31)
}
// Native LED silhouettes. Blank cells preserve the sky behind the inner arc.
const cityMoon=[
 '...++...',
 '..++....',
 '.++.....',
 '+++.....',
 '+++....+',
 '.+++..++',
 '..+++++.',
 '...+++..'
]
const weatherMoon=[
 '.....++......',
 '...o++.......',
 '..o++........',
 '.o++.........',
 '.o++.........',
 'o+++.........',
 'o++++........',
 'o++++.......+',
 '.o++++.....++',
 '.o+++++..+++.',
 '..o++++++++..',
 '...oo+++++...',
 '.....ooo.....'
]
function crescent(dot,x,y,rows,fill,rim=fill){
 for(const [j,row] of rows.entries())for(let k=0;k<row.length;k++){
  if(row[k]!=='.')dot(x+k,y+j,row[k]==='o'?rim:fill)
 }
}
export function clock(now,days=[],lean=false){
 const {phase,rise,set,local,from,to,mix}=lighting(now,days)
 const night=phase==='night'||phase==='late',lit=local<rise||local>=set
 const [sky,,hill,far,ink,face,edge,windows]=palette[from].map((color,i)=>blend(color,palette[to][i],mix))
 // Pass through peach above the evening horizon to avoid a gray band.
 const tone=(name,i)=>name==='evening gold'?eveningSky[i]:blend(palette[name][0],palette[name][1],i/5)
 const tones=Array.from({length:6},(_,i)=>blend(tone(from,i),tone(to,i),mix))
 const tint=name=>name==='late'?0xbac9ec:name==='sunset'?0xffecd5:name==='sunrise'?0xfff6e4:white
 const lightText=blend(tint(from),tint(to),mix)
 const digits=brightness(lightText)/brightness(tones[1])>=brightness(sky)/brightness(ink)?lightText:ink
 return motion(({rect:r,dot:p,text},i)=>{
  // Blend toward the ridge over ten rows. Solid scanlines keep runs compact.
  for(let y=0;y<18;y++){
   const step=Math.round(Math.max(0,Math.min(1,(y-6)/10))*5)
   r(0,y,64,1,tones[step])
  }
  if(night){
   for(const [x,y] of [[33,3],[43,1],[48,5],[8,12],[29,11]])p(x,y,edge)
   crescent(p,51,2,cityMoon,ice)
   p(41,4,i?lightText:edge)
  }else{
   // Cross below the clock before climbing above the downtown towers.
   const progress=Math.max(0,Math.min(1,(local-rise)/62))
   const x=6+Math.round(48*progress)
   const altitude=Math.min(local-rise,set-local)
   const y=altitude<0?14-Math.round(altitude*.4):
    Math.round(14-4*Math.min(1,altitude/30)-8*Math.max(0,Math.min(1,(altitude-35)/38)))
   r(x,y+1,7,5,0xffdc66);r(x+1,y,5,7,windows)
   const cloud=(x,y)=>{r(x,y,10,1,lightText);r(x+2,y-1,6,1,lightText);r(x+3,y-2,3,1,lightText)}
   cloud(36+i,6);cloud(49-i,10)
  }
  // The San Gabriel ridge behind Bunker Hill.
  for(const [x,w,y] of [[0,5,16],[5,6,15],[11,6,14],[17,9,15],[26,8,16],[34,6,15],[40,4,16],[44,5,17],[49,8,16],[57,4,17],[61,3,18]])
   r(x,y,w,12,hill)
  for(const [x,w,y] of [[0,5,23],[5,4,19],[9,6,21],[21,7,16],[27,5,18],[37,5,14],[47,5,20],[55,5,22],[59,5,19]])r(x,y,w,29-y,far)
  function tower(x,w,y,bright=false){
   r(x,y,w,29-y,ink)
   r(x+1,y,w-2,29-y,bright&&!night?edge:face)
   r(x,y,1,29-y,lit||w<7?face:edge)
   for(let j=y+1;j<28;j+=2){
    if(!lit){r(x+1,j,w-2,1,bright?windows:far);continue}
    for(let k=x+1;k<x+w-1;k+=2)if((j*13+k*5+x)%11<(phase==='late'?2:night?6:4))p(k,j,night&&(k+j)%3===0?ice:windows)
   }
  }
  // Wilshire Grand sloped crown and needle, US Bank Tower's stepped drum,
  // and the striped twin shafts of California Plaza.
  tower(7,6,19);tower(14,7,15)
  r(15,14,6,1,face);r(17,13,4,1,edge);r(20,10,1,5,edge)
  tower(22,6,18);tower(29,9,15,true);tower(31,7,11,true)
  r(32,8,5,3,lit?edge:windows);r(32,8,5,1,lit?lightText:edge)
  for(const x of [33,35])r(x,9,1,2,lit?windows:face)
  tower(40,7,13);r(41,12,5,1,face);r(44,14,1,13,ink)
  tower(48,5,18);r(49,17,3,1,edge);p(50,16,windows)
  tower(56,6,22,true)
  if(!lean){
   tower(2,8,25);tower(11,6,23);tower(19,6,21);tower(26,5,24)
   tower(35,7,21);tower(45,9,24)
   if(i)p(20,10,0xfd6651)
  }
  r(0,28,64,4,ink);r(0,30,64,1,face)
  for(const x of [1,9,23,43,56])r(x+i,30,2,1,windows)
  for(const x of [6,18,38,52])r(x-i,29,2,1,0xfd6651)
  const stamp=time(now).slice(0,-1)
  text(2,2,stamp,digits,'med')
 },lean,1700)

}
const weekday=d=>day(Date.UTC(+d.day.slice(0,4),+d.day.slice(4,6)-1,+d.day.slice(6),12))
const chance=d=>d.rain==null?'--%':d.rain+'%'
function nightWeather({rect:r,dot:p},cloudy,i){
 crescent(p,cloudy?9:8,cloudy?9:10,weatherMoon,0xd7ecff,0x85b6eb)
 const star=(x,y,on)=>{
  p(x,y,on?white:ice)
  if(on)for(const d of [-1,1]){p(x+d,y,0x739eda);p(x,y+d,0x739eda)}
 }
 star(22,12,!i)
 star(cloudy?3:4,cloudy?11:18,i)
 if(!cloudy){p(26,20,i?white:0x739eda);return}
 // Give the moving cloud a one-LED outline against the moon.
 const x=9+i,cloud=[[15,7,4],[16,5,8],[17,3,11],[18,1,14],[19,0,16],[20,0,17],[21,0,17],[22,1,15],[23,2,13]]
 for(const [y,left,w] of cloud)r(x+left-1,y-1,w+2,3,0)
 for(const [y,left,w] of cloud)r(x+left,y,w,1,y<19?white:y<22?ice:0x88a8ce)
}
function weatherIcon({rect:r,dot:p},kind,x,y,frame){
 const shift=frame%2
 if(kind==='sun'||kind==='mix'){
  const a=kind==='sun'?x:x-2,b=kind==='mix'?y-1:y
  r(a-2,b-1,5,3,gold);r(a-1,b-2,3,5,gold)
  r(a-1,b-1,3,3,0xffed75)
  for(const s of [-1,1]){
   p(a+s*(4+shift),b,gold);p(a,b+s*(kind==='mix'?3:4),gold)
   for(const t of [-1,1])p(a+s*(3-shift),b+t*3,gold)
  }
 }
 if(kind==='sun')return
 const wet=!['mix','cloud'].includes(kind)
 x+=shift+(kind==='mix'?0:-1);y+=wet?-1:kind==='mix'?2:1
 r(x-5,y,11,2,0x88a8ce);r(x-4,y+2,9,1,0x88a8ce)
 const c=wet?ice:white
 r(x-4,y-1,9,3,c);r(x-2,y-3,5,3,c);r(x-1,y-4,3,1,c)
 r(x+2,y-2,2,2,c);r(x-5,y,1,1,c)
 if(kind==='storm'){
  r(x,y+1,2,2,gold);r(x-1,y+3,2,1,gold);p(x-1,y+4,gold)
 }else if(wet)for(const dx of [-4,0,4]){
  const dy=((dx===0?1:0)+shift)%2
  p(x+dx-dy,y+3+dy,kind==='snow'?white:blue)
 }
}
// Draw the clear-day sun directly on the LED grid to avoid rounding the rim.
function clearSun({rect:r},frame){
 r(11,14,10,6,gold)
 r(13,12,6,10,gold)
 r(13,14,6,6,0xffed75)
 for(const sign of [-1,1]){
  r(15,16+sign*7,2,2,gold)
  r(15+sign*(8+2*frame),16,2,2,gold)
  for(const side of [-1,1])r(15+side*(6-frame),16+sign*6,2,2,gold)
 }
}
export function today(d,lean=false,now=Date.now()){
 const {local,rise,set}=solar(now,[d])
 const dark=d.current!=null&&(local<rise||local>=set)
 return motion((p,i)=>{
  const {label,rect:r}=p
  label(1,15,1,weekday(d),white)
  label(23,40,1,'SAWTELLE',blue)
  r(1,7,62,1,0x183347)
  const yPos=y=>8+Math.floor(1.7*y)
  const block=(x,y,w,h,c)=>r(1+2*x,yPos(y),2*w,yPos(y+h)-yPos(y),c)
  const large={rect:block,dot:(x,y,c)=>block(x,y,1,1,c)}
  // Draw the larger symbol on a 2x grid within the central strip.
  const icon=d.nowIcon||d.icon
  if(dark&&(icon==='sun'||icon==='mix'))nightWeather(p,icon==='mix',i)
  else if(icon==='sun')clearSun(p,i)
  else weatherIcon(large,icon,7,5,i)
  const value=d.current==null?'--':String(d.current)
  const start=30+Math.ceil((33-(value.length*9+6))/2)
  for(const [k,ch] of [...value].entries()){
   for(let y=0;y<7;y++)for(let x=0;x<5;x++)if(big[ch][y]&(16>>x))
    r(start+k*9+x+Math.ceil(x/2),10+y*2,x%2?1:2,2,white)
  }
  label(start+value.length*9+1,5,10,'F',gold,'med')
  label(1,21,26,'H '+(d.high??'--'),0xffac52)
  label(22,20,26,'L '+(d.low??'--'),ice)
  label(43,20,26,chance(d),blue)
 },lean,1550)
}
export function forecast(days,lean=false){
 if(days.length!==3)throw Error('Forecast needs 3 days')
 return motion((p,i)=>{
  for(const [k,d] of days.entries()){
   const x=1+k*21
   p.label(x,20,1,weekday(d),ice)
   weatherIcon(p,d.icon,x+9,12,i+k)
   // Two empty LEDs before the unit, including on three-digit highs.
   const value=String(d.high??'--'),left=x+(20-4*(value.length+1))/2
   p.text(left,18,value,white)
   p.text(left+value.length*4+1,18,'F',white)
   p.label(x,20,26,chance(d),blue)
  }
 },lean,1550)
}
