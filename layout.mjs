import assert from 'node:assert/strict'

const width=o=>o.type==='text'?(o.font==='med'?6:4)*o.text.length-1:o.w
const height=o=>o.type==='text'?(o.font==='med'?7:5):o.h
const logoX=1,logoW=13,logoH=11
export const logoY=i=>1+i*(logoH+1)
export const teamX=logoX+logoW+1

// Check one unlit pixel on every side of each independent element.
// Text inside a highlight and lines inside the football field are one unit.
function guard(areas){
 for(const [i,a] of areas.entries()){
  const end=a.x+width(a),bottom=a.y+height(a)
  assert(a.x>=1&&a.y>=1&&end<=63&&bottom<=31,JSON.stringify(a))
  for(const b of areas.slice(0,i)){
   assert(end<b.x||bottom<b.y||b.x+width(b)<a.x||b.y+height(b)<a.y,JSON.stringify([a,b]))
  }
 }
}
const white=[244,248,255],gold=[255,190,62],ice=[170,199,223]
const clean=v=>String(v??'').toUpperCase().replace(/[^A-Z0-9 +&@#.:/-]/g,'').trim()
export const bandColor=(g,i)=>g.bandColors?.[i]||[20,48,72]
export function centered(g){
 const live=!g.pre&&!g.done,nba=live&&g.lg==='NBA',mlb=live&&g.lg==='MLB'
 const ops=[],areas=[]
 function put(o){areas.push(o);ops.push(o)}
 function box(x,y,w,h,color){return {type:'rect',x,y,w,h,color,fill:true}}
 function label(x,span,mid,s,color=white,large=false){
  s=clean(s)||'--'
  if(4*s.length-1>span)s='--'
  const med=large&&6*s.length-1<=(mid===27?Math.min(33,span):span)&&/^[A-Z0-9 :./-]+$/.test(s)
  const o={type:'text',text:s,font:med?'med':'small',color,y:mid-(med?3:2)}
  o.x=x+Math.floor((span-width(o))/2)
  put(o)
 }
 if(g.pre){
  const date=clean(g.day)||'TBD',time=clean(g.time)||'TBD'
  // A numeric date and two-digit hour need 16 characters with ordinary spaces.
  // Allocate the two gaps from the pixels left over after all three labels.
  const fields=[date.length<=5?date:'TBD',time.length<=6?time:'TBD',g.lg]
  const used=fields.reduce((n,v)=>n+4*v.length-1,0),gap=Math.min(6,Math.floor((62-used)/2))
  let x=Math.floor((64-used-2*gap)/2)
  for(const v of fields){
   const w=4*v.length-1
   label(x,w,27,v,v===fields[1]?gold:ice)
   x+=w+gap
  }
 }else if(g.done){
  label(44,19,6,'FINAL')
  label(44,19,18,g.finish||g.lg,ice)
  label(1,62,27,g.win==null?'TIE':g.t[g.win]+' WIN',gold,true)
 }else if(mlb){
  const inning=clean(g.phase).replace(/^(BOT|TOP|MID|END) (\d\d)$/,(_,v,n)=>v[0]+n)
  label(44,19,4,inning,gold)
  if(g.bases)for(let j=0;j<3;j++)put(box(51+(1-j)*5,j===1?10:16,4,4,g.bases[j]?gold:[68,97,119]))
  label(1,38,27,'COUNT '+(g.count||'--'))
  label(42,21,27,(g.outs??'-')+' OUT',ice)
 }else if(nba){
  const a=clean(g.phase)||'--',b=clean(g.clock),len=a.length+b.length
  if(!b||len>14)label(1,62,27,a,ice,true)
  else{
   const med=6*len+4<=34,step=med?6:4,gap=med?6:4
   const left=Math.floor((64-(step*len-2+gap))/2)
   label(left,a.length*step-1,27,a,ice,med)
   label(left+a.length*step-1+gap,b.length*step-1,27,b,gold,med)
  }
 }else{
  label(44,19,4,g.phase,ice)
  if(g.clock)label(44,19,11,clean(g.clock).replace(/^(\d+:\d\d)\.\d+$/,'$1'),gold)
  if(g.short)label(44,19,18,g.short)
  const yard=clean(g.line).replace(/ /g,'')
  if(yard)label(1,23,27,yard,ice)
  if(Number.isFinite(g.spot)){
   put(box(25,24,38,7,[11,63,43]))
   const pos=n=>Math.max(26,Math.min(61,26+Math.round(n*.35)))
   if(g.need)ops.push(box(pos(g.spot+(g.ball?-g.need:g.need)),24,1,7,gold))
   ops.push(box(pos(g.spot),24,1,7,white))
  }
 }
 const names=g.t.map(t=>clean(t).replace(/[^A-Z0-9]/g,'')||'UNK')
 const size=Math.min(g.pre?6:nba?3:4,Math.max(3,...names.map(t=>t.length)))
 const largeNames=nba||g.pre&&size===3
 const band=nba?23:largeNames?19:4*size+1,right=teamX+band
 for(let i=0;i<2;i++){
  const mid=logoY(i)+5
  areas.push({x:logoX,y:logoY(i),w:logoW,h:logoH})
  put(box(teamX,mid-4,band,9,bandColor(g,i)))
  const team={type:'text',font:largeNames?'med':'small',text:names[i].slice(0,size),color:white}
  const pad=(band-width(team))/2
  assert(Number.isInteger(pad)&&pad>=1)
  ops.push({...team,x:teamX+pad,y:mid-(height(team)-1)/2})
  const arrow=nba?3:2
  if(live&&g.ball===i){
   areas.push({x:right+1,y:mid-arrow+1,w:arrow,h:arrow*2-1})
   for(let j=0;j<arrow;j++)ops.push(box(right+1+j,mid-arrow+1+j,1,2*(arrow-j)-1,gold))
  }
  const start=right+(live?arrow+2:1),end=g.pre||nba?63:43
  const value=clean(g.s?.[i])||'--'
  label(start,end-start,mid,value,g.pre||g.done&&g.win!==i?ice:white,true)
 }
 guard(areas)
 return {ops}
}
