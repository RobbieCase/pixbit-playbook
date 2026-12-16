import {readFileSync} from 'node:fs'
export const leagues={NFL:'football/nfl',CFB:'football/college-football',MLB:'baseball/mlb',NBA:'basketball/nba'}
export const settings=JSON.parse(readFileSync(new URL('settings.json',import.meta.url),'utf8'))
const tz='America/Los_Angeles'
const part=(t,opts)=>new Intl.DateTimeFormat('en-US',{timeZone:tz,...opts}).format(t).toUpperCase()
export const day=t=>part(t,{weekday:'short'})
export const dateKey=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(t).replaceAll('-','')
export const time=t=>part(t,{hour:'numeric',minute:'2-digit',hour12:true}).replace(/\s/g,'').slice(0,-1)
const ids={NFL:{PHI:21,WAS:28},NBA:{LAL:13},MLB:{LAD:19},CFB:{MIA:2390,TEX:251,TUL:2655}}
export const fav=lg=>Object.keys(ids[lg]).filter(k=>settings.favorites[lg].includes(k))
export const keyFor=(lg,t)=>{
 const code=(t?.abbreviation||'UNK').toUpperCase()
 const exact=Object.keys(ids[lg]).find(k=>String(ids[lg][k])===String(t?.id))
 if(exact)return exact
 return ({'NFL:WSH':'WAS','MLB:SF':'SFG','MLB:CWS':'CHW','CFB:MIAMI':'MIA','CFB:TULN':'TUL'})[lg+':'+code]||code
}
const cache=new Map()
const endpoint='https://site.api.espn.com/apis/site/v2/sports/'
export async function json(path,ttl=25000,base=endpoint){
 const k=base+path
 const last=cache.get(k)
 if(last&&last.until>Date.now())return last.promise
 const promise=fetch(k,{signal:AbortSignal.timeout(10500)}).then(r=>{
 if(!r.ok)throw Error('Sports HTTP '+r.status)
 return r.json()
 }).then(body=>{
  // Slow down polling of dates with no game approaching or in progress.
  if(path.includes('/scoreboard?')&&Array.isArray(body?.events)){
   const busy=body.events.some(e=>{
    const c=e.competitions?.[0],s=(c?.status||e.status)?.type?.state
    return s==='in'||(s==='pre'&&Math.abs(Date.parse(c?.date||e.date)-Date.now())<10*60000)
   })
   const entry=cache.get(k)
   if(entry?.promise===promise)entry.until=Date.now()+(busy?11000:Math.max(ttl,180000))
  }
  return body
 }).catch(e=>{cache.delete(k);throw e})
 cache.set(k,{until:Date.now()+ttl,promise})
 if(cache.size>350) for(const [key,val] of cache)if(val.until<Date.now())cache.delete(key)
 return promise
}
export function polls(body={}){
 const ranked=new Map(),votes=new Set(),cfp=new Map()
 for(const poll of body.rankings||[]){
  const name=[poll.name,poll.shortName,poll.type,poll.slug].join(' ')
  const isCFP=/playoff|cfp/i.test(name)
  if(!isCFP&&!/\bAP\b|Associated Press/i.test(name))continue
  for(const r of poll.ranks||[]){
   let n=Number(r.current??r.rank)
   if(n>0&&n<=25)(isCFP?cfp:ranked).set(keyFor('CFB',r.team),n)
  }
  if(!isCFP)for(const r of poll.others||poll.othersReceivingVotes||[])votes.add(keyFor('CFB',r.team))
 }
 return {ranked,votes,cfp}
}
const number=v=>v!=null&&v!==''&&Number.isFinite(+v)?+v:undefined
const color=v=>/^[\da-f]{6}$/i.test(v||'')?'#'+v:'#346093'
export function normalize(e,lg,ranking=polls(),fallback={}){
 const c=e.competitions?.[0]
 const type=number(e.season?.type?.type??e.season?.type??fallback.seasonType)
 if(!c||![2,3].includes(type))return
 const start=Date.parse(c.date||e.date)
 if(!Number.isFinite(start))return
 const status=c.status||e.status||{},kind=status.type||{},label=[kind.name,kind.description,kind.detail].join(' ')
 if(/cancel|postpone|suspend|delay|abandon/i.test(label))return
 const eventText=[e.name,e.shortName,c.type?.text,c.type?.abbreviation,...(c.notes||[]).map(n=>n.headline||n.text),e.season?.slug].join(' ')
 if(/preseason|pre-season|all[ -]?star|pro bowl|exhibition|spring training|hall of fame game|rising stars|celebrity/i.test(eventText))return
 if(lg==='CFB'&&type===3&&!/college football playoff|\bCFP\b|national championship|playoff (quarter|semi|first)/i.test(eventText))return
 const entries=['away','home'].map(h=>c.competitors?.find(a=>a.homeAway===h))
 if(entries.some(v=>!v?.team))return
 const t=entries.map(a=>keyFor(lg,a.team))
 const ranks=entries.map((a,i)=>{
  let n=ranking.ranked.get(t[i])||(!ranking.ranked.size&&Number(a.curatedRank?.current))
  return n>=1&&n<=25?n:null
 })
 const favorites=t.filter((k,i)=>fav(lg).includes(k)&&(lg!=='CFB'||type===3||(!settings.collegeOut.includes(k)&&(ranks[i]||ranking.votes.has(k)||ranking.cfp.has(k)))))
 if(lg==='CFB'&&type===2&&!ranks.some((r,i)=>r&&!settings.collegeOut.includes(t[i]))&&!favorites.length)return
 const period=number(status.period)||0
 const done=!!kind.completed||kind.state==='post',pre=!done&&kind.state==='pre'
 if(!done&&!pre&&kind.state!=='in')return
 const scores=entries.map(a=>number(a.score?.value??a.score?.displayValue??a.score))
 if(!pre&&scores.some(v=>v===undefined||v<0||v>999||!Number.isInteger(v)))return
 const rec=entries.map(a=>{const r=a.records?.find(r=>r.type==='total'||r.name==='overall')||a.records?.[0];return r?.summary||r?.displayValue||'--'})
 const g={id:lg+'-'+(e.id||c.id),event:e.id||c.id,lg,t,start,year:e.season?.year||fallback.year,type,ranks,post:type===3,period,pre,done,live:!done&&!pre,rec,s:pre?rec:scores,
 fav:favorites.length>0,favorites,day:day(start),time:c.timeValid===false||e.timeValid===false?'TBD':time(start),teamIds:entries.map(a=>a.team.id),teamColors:entries.map(a=>color(a.team.color)),
 logoUrls:entries.map(a=>a.team.logo||a.team.logos?.[0]?.href),recent:!!c.recent,
 end:Date.parse(c.endDate||e.endDate)||undefined}
 const ot=period>(lg==='MLB'?9:4)
 if(done){
  g.win=scores[0]===scores[1]?null:scores[0]>scores[1]?0:1
  g.finish=ot?(lg==='MLB'?String(period):period===5?'OT':(period-4)+'OT'):''
 }
 if(!g.live)return g
 g.ot=ot;g.pause=/halftime|end of|end_period|intermission/i.test(label)
 const sit=c.situation||{},pos=sit.possession?.id??sit.possession
 const ball=entries.findIndex(a=>pos!=null&&String(a.team.id)===String(pos))
 g.ball=ball<0?null:ball
 g.clock=status.displayClock||'--'
 g.seconds=number(status.clock)
 if(g.seconds===undefined&&/^\d+:\d+$/.test(g.clock)){const [m,s]=g.clock.split(':');g.seconds=60*Number(m)+Number(s)}
 g.phase=/halftime/i.test(label)?'HALF':ot?(period===5?'OT':(period-4)+'OT'):'Q'+period
 if(g.phase==='HALF')g.clock=''
 if(lg==='MLB'){
  const half=kind.shortDetail||kind.detail||kind.description||''
  const where=/bottom|bot|▼/i.test(half)?'BOT':/top|▲/i.test(half)?'TOP':/mid/i.test(half)?'MID':'END'
  g.ball=where==='BOT'?1:where==='TOP'?0:null
  g.phase=where+' '+period
  const bases=['onFirst','onSecond','onThird']
  if(bases.some(k=>k in sit))g.bases=bases.map(k=>!!sit[k])
  g.count=number(sit.balls)!=null&&number(sit.strikes)!=null?sit.balls+'-'+sit.strikes:'--'
  g.outs=number(sit.outs)
 }else if(lg!=='NBA'){
  const d=String(sit.downDistanceText||sit.shortDownDistanceText||'')
  const posText=String(sit.possessionText||d.match(/(?:at|on)\s+(.+)$/i)?.[1]||'').toUpperCase()
  const at=posText.match(/^([A-Z0-9]{2,5})\s+(\d{1,2})/)
  const side=at?t.indexOf(keyFor(lg,{abbreviation:at[1]})):-1
  const yards=number(sit.yardLine)
  if(side>=0)g.spot=side===0?+at[2]:100-Number(at[2])
  else if(posText==='50')g.spot=50
  else if(yards!=null&&yards>=0&&yards<=100&&ball>=0)g.spot=ball===0?100-yards:yards
  g.line=at?posText:g.spot==null?'':g.spot===50?'MID':t[g.spot<50?0:1]+' '+Math.min(g.spot,100-g.spot)
  g.need=number(sit.distance)
  g.short=sit.down?sit.down+'&'+(sit.isGoalToGo||/goal/i.test(d)?'G':g.need??'-'):'--'
 }
 return g
}

const history=new Map()
const hour=3600000,minute=60000
const focusDate=(now,diff)=>dateKey(now+diff*86400000)
function updateHistory(g,now){
 const last=history.get(g.id)
 const fingerprint=JSON.stringify([g.phase,g.clock,g.s,g.ball,g.line,g.bases,g.count,g.outs,g.done,g.pause])
 const changed=last?.fingerprint===fingerprint?last.changed:now
 if(g.done)g.end=g.end||last?.end||(last?.live||g.recent?now:Math.min(now,g.start+({'NFL':195,'CFB':210,'NBA':140,'MLB':160}[g.lg])*minute))
 if(g.live&&!g.pause&&now-changed>12*minute)g.stale=true
 history.set(g.id,{fingerprint,changed,end:g.end,live:g.live})
}
function scheduleType(e,fallback){
 return number(e.seasonType?.id??e.seasonType?.type??e.season?.type?.type??e.season?.type??fallback)
}
export function standing(team,lg){
 const raw=String(team?.standingSummary||'').toUpperCase()
 const primary=raw.replace(/(ST|ND|TH|RD) IN /,' ').replace(/ DIVISION/,'')
 const s=team?.record?.items?.find(i=>i.type==='total')||team?.record?.items?.[0]
 const stats=Object.fromEntries((s?.stats||[]).map(e=>[e.name,e.displayValue||e.value]))
 const seed=number(stats.playoffSeed??stats.playoffRank??team?.playoffSeed)
 const rank=number(stats.conferenceRank??stats.conferenceStanding)
 const extras=seed&&lg!=='CFB'?'SEED '+seed:rank?'CONF '+rank:stats.gamesBehind!=null?stats.gamesBehind+' GB':stats.streak||''
 return {standing:primary,extra:extras,record:s?.summary}
}
async function favoriteData(lg,code,ranking,now,globalGames){
 const teamId=ids[lg][code]
 const url=leagues[lg]+'/teams/'+teamId
 const [reg,post,meta]=await Promise.all([json(url+'/schedule?seasontype=2',15*minute).catch(()=>null),json(url+'/schedule?seasontype=3',15*minute).catch(()=>null),json(url,15*minute).catch(()=>null)])
 const local=new Map()
 for(const [doc,type] of [[reg,2],[post,3]])for(const e of doc?.events||[]){
  const g=normalize(e,lg,ranking,{seasonType:scheduleType(e,type),year:doc.season?.year})
  if(g&&g.t.includes(code)&&g.favorites.includes(code))local.set(g.id,g)
 }
 for(const g of globalGames)if(g.lg===lg&&g.favorites.includes(code))local.set(g.id,g)
 const summary=standing(meta?.team||reg?.team,lg)
 const record=summary.record||reg?.team?.recordSummary||reg?.team?.record?.summary||'--'
 return favoriteCards(lg,code,ranking,now,local,summary,record)
}
export function favoriteCards(lg,code,ranking,now,local,summary,record){
 const teamId=ids[lg][code]
 const all=[...local.values()].sort((a,b)=>a.start-b.start)
 const last=all.filter(g=>g.done&&g.start<now).at(-1)
 const next=all.find(g=>g.pre&&g.start>now-10*minute)
 const playing=all.find(g=>g.live)
 if(!playing&&(!next||next.start-now>35*86400000)&&(!last||now-last.start>24*hour))return []
 if(lg==='CFB'&&!playing&&!next&&last?.post&&last.t[last.win]!==code)return []
 const cards=[]
 if(next&&next.start-now<35*86400000){
  const copy={...next,s:next.s.slice()}
  if(record!=='--')copy.s[copy.t.indexOf(code)]=record
  if(next.start-now>6*86400000)copy.day=part(next.start,{month:'numeric',day:'numeric'})
  cards.push(copy)
 }
 if(last&&now-last.start<15*86400000)cards.push(last)
 const ref=playing||next||last
 const i=ref.t.indexOf(code)
 const base={lg,t:[code],fav:true,teamIds:[teamId],logoUrls:[ref.logoUrls[i]],teamColors:[ref.teamColors[i]]}
 const push=(id,label,main,sub)=>cards.push({...base,id:lg+'-'+code+'-'+id,card:{label,main:String(main),sub:String(sub)}})
 const rank=ranking.cfp.get(code)||ranking.ranked.get(code)
 const position=lg==='CFB'?(rank?(ranking.cfp.has(code)?'CFP ':'AP ')+rank:ranking.votes.has(code)?'AP VOTES':''):summary.extra
 if(record!=='--'||summary.standing)push('record','RECORD',record,summary.standing||position||lg)
 if(position)push('position',lg,position,summary.standing||record)
 return cards
}
export async function load(now=Date.now()){
 if(process.env.PLAYBOOK_RUNTIME==='oracle')return (await import('./score.mjs')).fromScore(now)
 const errors=[],warnings=[]
 const ranking=await json(leagues.CFB+'/rankings',30*minute).then(polls).catch(()=>{warnings.push('College polls unavailable');return polls()})
 const groups=await Promise.all(Object.entries(leagues).map(async([lg,path])=>{
  try{
   const daily=lg==='MLB'||lg==='NBA'
   const docs=await Promise.all((daily?[-1,0,1]:[0]).map(d=>json(path+'/scoreboard?'+(daily?'dates='+focusDate(now,d)+'&limit=100':lg==='CFB'?'groups=80&limit=250':'limit=50'),d===1?15*minute:19000).catch(e=>{if(!d)throw e;return {events:[]}})))
   return docs.flatMap(doc=>(doc.events||[]).map(e=>normalize(e,lg,ranking)).filter(Boolean))
  }catch(e){errors.push(lg+': '+e.message);return []}
 }))
 const games=[...new Map(groups.flat().map(g=>[g.id,g])).values()].filter(g=>g.start>now-8*86400000&&g.start<now+40*86400000)
 return finishSlate(games,now,errors,warnings,ranking,favoriteData)
}
export async function finishSlate(games,now,errors,warnings,ranking,teamCards){
 for(const g of games)updateHistory(g,now)
 for(const [id,r] of history)if(now-r.changed>10*86400000)history.delete(id)
 const live=games.filter(g=>g.live&&!g.stale&&now-g.start<12*hour)
 let idle=[]
 if(!live.length){
  const sources=Object.keys(leagues).flatMap(lg=>fav(lg).map(code=>teamCards(lg,code,ranking,now,games).catch(e=>{warnings.push(lg+' '+code+' '+e.message);return []})))
  const cards=await Promise.all(sources)
  for(let i=0;i<4;i++)for(const team of cards)if(team[i]&&!idle.some(c=>c.id===team[i].id))idle.push(team[i])
 }
 return {games,live,idle,errors,warnings}
}
