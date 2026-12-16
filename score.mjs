import {normalize,leagues,polls,finishSlate,favoriteCards} from './sports.mjs'
const slugs={NFL:'nfl',NBA:'nba',MLB:'mlb',CFB:'ncaaf'}
const favIds={NFL:{PHI:19,WAS:20},NBA:{LAL:18},MLB:{LAD:26},CFB:{MIA:405,TEX:634,TUL:657}}
const minute=60000,hour=60*minute,day=24*hour
const cache=new Map(),events=new Map()
const array=a=>Array.isArray(a)?a:[]
const clean=v=>String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'')
const school=v=>clean(String(v||'').replace(/\s*\(\d+\)$/,'').replace(/\s+State$/i,' St'))
const code=(lg,t)=>Object.keys(favIds[lg]).find(c=>favIds[lg][c]===Number(t?.id))||t?.abbreviation
async function read(path,ttl=0){
 const hit=cache.get(path)
 if(hit&&hit.until>Date.now())return hit.data
 const url=path.startsWith('https://ncaa-api.henrygd.me/')?path:'https://api.thescore.com/'+path
 const response=await fetch(url,{signal:AbortSignal.timeout(13000),redirect:'error'})
 if(!response.ok)throw Error('Score feed HTTP '+response.status)
 const data=await response.json()
 if(ttl)cache.set(path,{data,until:Date.now()+ttl})
 return data
}
function groupType(g){
 if(/all.star|exhibition|pro bowl|rising stars/i.test(g.label))return 0
 return ({regular:2,post:3,playoffs:3,postseason:3,playin:3,play_in:3})[g.season_type]||0
}
export function catalog(schedule,lg,now){
 const types=new Map(),cfp=new Set(),due=new Set()
 const groups=array(schedule.current_season)
 if(!groups.length)throw Error('Empty season schedule')
 for(const group of groups){
  const type=groupType(group)
  const playoff=lg==='CFB'&&/\bCFP\b|college football playoff|national championship/i.test(group.label)
  const start=Date.parse(group.start_date),end=Date.parse(group.end_date)
  const inRange=start<now+36*hour&&end>now-18*hour
  for(const id of array(group.event_ids)){
   const key=String(id)
   if(!/^\d+$/.test(key))continue
   types.set(key,playoff?3:type)
   if(playoff)cfp.add(key)
   if(type&&(inRange||playoff&&start<now+35*day&&end>now-35*day))due.add(key)
  }
 }
 return {types,cfp,due}
}
function record(row){
 if(!row)return '--'
 return String(row.short_record??(row.wins!=null?[row.wins,row.losses,...(row.ties?[row.ties]:[])].join('-'):'--')).replace(/^(\d+-\d+)-0$/,'$1')
}
function position(row,lg){
 if(!row)return {standing:'',extra:''}
 const division=lg==='CFB'?row.conference_abbreviation||row.conference:row.formatted_division||row.division
 const place=lg==='CFB'?row.conference_rank:row.division_rank||row.division_ranking
 const seed=row.playoff_seed||row.conference_seed
 const extra=row.eliminated_from_playoffs?'ELIMINATED':seed>0?'SEED '+seed:row.wc_games_back!=null?row.wc_games_back+' WC GB':row.conference_rank?'CONF '+row.conference_rank:''
 return {standing:[place,division].filter(Boolean).join(' ').toUpperCase(),extra}
}
// Keep only display data. Full events include large unrelated tables.
export function compact(e){
 const b=e.box_score||{},live=e.live_box_score||{},p=live.progress||b.progress||{}
 const box={...b,...live}
 const team=t=>t&&({abbreviation:t.abbreviation,id:t.id,colour_1:t.colour_1,logo:t.logos?.w72xh72||t.logos?.small||t.logos?.tiny,api_uri:t.api_uri})
 const slim={id:e.id,status:e.status||e.event_status,date:e.game_date,type:e.game_type,bowl:e.bowl,tba:e.tba,
  teams:[team(e.away_team),team(e.home_team)],ranks:[e.away_ranking,e.home_ranking],
  records:[record(e.standings?.away),record(e.standings?.home)],progress:p,score:box.score,
  changed:box.updated_at,ball:box.team_in_possession?.api_uri||box.team_in_possession?.id||box.team_in_possession,
  down:box.down,distance:box.distance??box.formatted_distance,yards:box.yards_from_goal,
  position:box.ball_on||box.field_position,half:p.segment_division||box.segment_division,
  balls:box.balls,strikes:box.strikes,outs:box.outs}
 if('first_base' in box)slim.bases=[!!box.first_base,!!box.second_base,!!box.third_base]
 return slim
}
export function convert(item,lg,ctx,ranking){
 const id=String(item.id),p=item.progress
 if(item.teams.some(t=>!t?.abbreviation)||/pre.?season|spring training|exhibition|all.star|pro bowl|rising stars|celebrity/i.test(item.type))return
 const type=ctx.types.get(id)??(/regular season/i.test(item.type)?2:/postseason|playoff|wild card|world series|bowl|championship|finals/i.test(item.type)?3:0)
 if(!type)return
 const state=({pre_game:'pre',scheduled:'pre',in_progress:'in',half_over:'in',halftime:'in',intermission:'in',end_of_period:'in',final:'post',completed:'post'})[item.status]
 if(!state)return
 const cfp=lg==='CFB'&&(ctx.cfp.has(id)||/college football playoff|national championship|\bCFP\b/i.test(item.bowl||''))
 if(lg==='CFB'&&type===3&&!cfp)return
 const possession=item.teams.findIndex(t=>item.ball!=null&&[t.api_uri,t.abbreviation,t.id].some(v=>v!=null&&String(v)===String(item.ball)))
 const competitors=item.teams.map((t,i)=>{
  const side=i?'home':'away',name=code(lg,t)
  const rec=record(ctx.rows.get(t.id))
  if(cfp&&item.ranks[i]>0)ranking.cfp.set(name,Number(item.ranks[i]))
  return {homeAway:side,team:{abbreviation:name,id:'score-'+t.id,color:t.colour_1,logo:t.logo||ctx.rows.get(t.id)?.team?.logos?.w72xh72},score:item.score?.[side]?.score,
   records:[{summary:rec==='--'?item.records[i]:rec}],curatedRank:{current:item.ranks[i]}}
 })
 const situation={possession:competitors[possession]?.team.id,down:item.down,distance:parseInt(item.distance,10)||undefined,
   isGoalToGo:/goal/i.test(item.distance),possessionText:typeof item.position==='string'?item.position:'',yardLine:item.yards,
   balls:item.balls,strikes:item.strikes,outs:item.outs}
 if(item.bases)[situation.onFirst,situation.onSecond,situation.onThird]=item.bases
 const label=item.status==='half_over'||item.status==='halftime'?'Halftime':p.clock_label||''
 const detail=lg==='MLB'?[item.half,p.segment_description,p.clock].filter(Boolean).join(' '):label
 const status={type:{state,description:label,detail},period:p.segment,displayClock:p.clock}
 const c={competitors,status,situation,timeValid:!item.tba,notes:[{headline:cfp?'College Football Playoff':item.bowl}],
  endDate:state==='post'?item.changed:undefined}
 const g=normalize({id,date:item.date,season:{type},competitions:[c]},lg,ranking)
 if(g&&lg==='CFB'&&cfp)g.ranks=item.ranks
 return g
}
async function getPoll(rows,ranking){
 const doc=await read('https://ncaa-api.henrygd.me/rankings/football/fbs/associated-press',30*minute)
 const names=new Map()
 for(const {team:t} of rows.values()){
  if(!t)continue
  for(const n of [t.short_name,t.medium_name,t.abbreviation,t.full_name])if(n)names.set(school(n),code('CFB',t))
 }
 for(const n of ['Miami','Miami (FL)','Miami FL'])names.set(school(n),'MIA')
 const ap=new Map()
 for(const r of array(doc.data)){
  const k=names.get(school(r.SCHOOL))
  if(k&&Number(r.RANK)>0&&Number(r.RANK)<=25)ap.set(k,Number(r.RANK))
 }
 // Fall back to event rankings if school names could not all be mapped.
 if(ap.size===25)ranking.ranked=ap
 for(const t of array(doc.othersReceivingVotes||doc.others)){
  const k=names.get(school(t.SCHOOL||t.name||t))
  if(k)ranking.votes.add(k)
 }
}
async function slate(lg,now,contexts,ranking,warnings){
 const slug=slugs[lg]
 const schedule=await read(slug+'/schedule',15*minute)
 const ctx=catalog(schedule,lg,now)
 ctx.rows=new Map()
 if(!ctx.due.size)return []
 const rows=await read(slug+'/standings',15*minute).catch(()=>{warnings.push(lg+' standings unavailable');return []})
 for(const s of array(rows))if(s.season_type==='regular'&&s.team&&!s.is_tournament)ctx.rows.set(s.team.id,s)
 if(lg==='CFB')await getPoll(ctx.rows,ranking).catch(()=>warnings.push('Using college game rankings'))
 contexts.set(lg,ctx)
 const pending=[...ctx.due].filter(id=>(events.get(slug+id)?.until||0)<=now)
 for(let i=0;i<pending.length;i+=16){
  const batch=pending.slice(i,i+16)
  const list=await read(slug+'/events?id.in='+batch.join(',')+'&rpp=20')
  if(!Array.isArray(list)||!list.length)throw Error('No scheduled event data')
  for(const e of list){
   const item=compact(e),delta=Date.parse(item.date)-now
   const ttl=item.status==='final'?30*minute:item.status==='pre_game'&&delta>minute?Math.min(delta-minute,10*minute):16000
   events.set(slug+item.id,{item,until:now+ttl})
  }
 }
 const result=[]
 for(const id of ctx.due){
  const cached=events.get(slug+id)
  if(!cached||cached.until<now)continue
  const g=convert(cached.item,lg,ctx,ranking)
  if(g)result.push(g)
 }
 return result
}
export async function fromScore(now=Date.now()){
 const contexts=new Map(),ranking=polls(),warnings=[],errors=[]
 for(const [k,v] of events)if(v.until<now-hour)events.delete(k)
 const groups=await Promise.all(Object.keys(leagues).map(lg=>slate(lg,now,contexts,ranking,warnings).catch(e=>{errors.push(lg+' '+e.message);return []})))
 const games=groups.flat()
 const cards=async(lg,name,rank,when,all)=>{
  const ctx=contexts.get(lg)
  if(!ctx)return []
  const teamId=favIds[lg][name],row=ctx.rows.get(teamId),local=new Map()
  const base=slugs[lg]+'/teams/'+teamId+'/events/'
  const lists=await Promise.all(['previous','upcoming'].map(t=>read(base+t,15*minute).catch(()=>[])))
  for(const e of lists.flat()){
   const g=convert(compact(e),lg,ctx,rank)
   if(g?.favorites.includes(name))local.set(g.id,g)
  }
  for(const g of all)if(g.lg===lg&&g.favorites.includes(name))local.set(g.id,g)
  return favoriteCards(lg,name,rank,when,local,position(row,lg),record(row))
 }
 return finishSlate(games,now,errors,warnings,ranking,cards)
}
