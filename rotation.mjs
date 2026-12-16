import {day,settings} from './sports.mjs'
import {minutes} from './config.mjs'
const minute=60000
export function closeGame(g){
 if(!g.live||g.pause||g.stale)return false
 const delta=Math.abs(g.s[0]-g.s[1])
 if(g.ot)return true
 if(g.lg==='MLB')return g.period>=8&&delta<=2
 const nba=g.lg==='NBA'
 return g.period===4&&g.seconds!=null&&g.seconds<=(nba?180:300)&&delta<=(nba?6:8)
}
export function asleep(device,now){
 const s=device.sleep
 if(!s?.enabled)return false
 const t=minutes(now)
 return s.from<s.to?t>=s.from&&t<s.to:t>=s.from||t<s.to
}
export function weight(g,feature){
 if(g.pause)return .5
 let w=g.fav?3:1
 if(closeGame(g))w=g.fav?5:3
 if(g.post)w=Math.max(w,2)
 if(g.lg==='CFB'&&g.live&&g.period>=3&&g.s[0]!==g.s[1]&&!g.ranks?.[g.s[0]>g.s[1]?0:1])w=Math.max(w,2)
 if(g.done||g.pre)w*=.5
 if(feature===g.lg)w*=3
 return w
}
export class Rotation{
 constructor(){this.ledger=new Map();this.hot=new Map();this.seq=0;this.last=null;this.run=0;this.prevLeague=null}
 choose(pool,n,feature){
  const out=[]
  let options=[...new Map(pool.map(g=>[g.id,g])).values()]
  for(const k of this.ledger.keys())if(!options.some(g=>g.id===k))this.ledger.delete(k)
  while(out.length<Math.min(n,options.length)){
   let avail=options.filter(g=>!out.includes(g))
   if(avail.length>1)avail=avail.filter(g=>g.id!==this.last)
   if(this.run>=3&&avail.some(g=>g.lg!==this.prevLeague))avail=avail.filter(g=>g.lg!==this.prevLeague)
   const priority=g=>{
    const entry=this.ledger.get(g.id)
    const since=this.seq-(entry?.seq??-1)
    if(!entry)return 100000+weight(g,feature)
    if(since>=options.length*2)return 10000+since
    return since*weight(g,feature)
   }
   const best=avail.sort((a,b)=>priority(b)-priority(a))[0]
   this.ledger.set(best.id,{seq:this.seq++})
   this.last=best.id;this.run=best.lg===this.prevLeague?this.run+1:1;this.prevLeague=best.lg
   out.push(best)
  }
  return out
 }
 plan(data,now=Date.now(),device={}){
  const {games,live,idle}=data
  const empty=(mode)=>({mode,pool:[],count:0,secs:10,pinned:false})
  if(asleep(device,now))return empty('Sleep')
  const eligible=games.filter(g=>!g.stale)
  for(const g of live)if(g.fav&&closeGame(g))this.hot.set(g.id,{until:now+minute})
  const spotlight=[]
  for(const [key,r] of this.hot){
   const g=eligible.find(g=>g.id===key)
   if(g?.done&&!r.done){r.done=true;r.until=now+30000}
   if(!g||r.until<=now||g.stale){this.hot.delete(key);continue}
   spotlight.push(g)
  }
  const canPin=!device.otherPin
  if(spotlight.length&&settings.closeGameTakeovers&&canPin)return {mode:'Close finish',pool:spotlight,count:Math.min(6,spotlight.length),secs:8,pinned:true}
  const upcoming=eligible.filter(g=>g.pre&&g.start>=now-10*minute&&g.start<=now+30*minute)
  const recent=eligible.filter(g=>g.done&&now>=g.end&&now-g.end<=30*minute)
  const weekend=g=>g.lg==='NFL'&&day(g.start)==='SUN'||g.lg==='CFB'&&day(g.start)==='SAT'
  const lead=[...live,...upcoming,...recent].find(weekend)
  const feature=canPin&&settings.weekendTakeovers&&lead?.lg
  if(feature){
   const pool=[...live,...upcoming.filter(g=>g.lg===feature),...recent.filter(g=>g.lg===feature)]
   return {mode:feature==='NFL'?'NFL Sunday':'College Saturday',feature,pool,count:Math.min(6,pool.length),secs:pool.length>=16?4:pool.length>=9?5:pool.length>=5?6:8,pinned:true}
  }
  if(live.length){
   const pool=[...live,...recent.filter(g=>g.fav||now-g.end<15*minute),...upcoming.filter(g=>g.fav)]
   return {mode:'Live rotation',pool,count:Math.min(pool.length,3),secs:pool.length>8?6:8,pinned:false}
  }
  const pool=[...new Map([...upcoming.filter(g=>g.fav),...recent.filter(g=>g.fav),...idle].map(g=>[g.id,g])).values()]
  if(!pool.length)return empty('No eligible games')
  return {mode:'Favorites',pool,count:Math.min(2,pool.length),secs:10,pinned:false}
 }
}
