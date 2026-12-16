import {dateKey} from './sports.mjs'
import {minutes} from './config.mjs'
const zone='America/Los_Angeles',minute=60000
export const location={name:'Sawtelle',latitude:34.04,longitude:-118.44}
const {latitude,longitude}=location
const query=new URLSearchParams({latitude,longitude,timezone:zone,temperature_unit:'fahrenheit',forecast_days:'5',
 current:'temperature_2m,weather_code',hourly:'weather_code,is_day',
 daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset'})
const key=d=>d.slice(0,10).replaceAll('-','')
const hm=s=>/^([01]\d|2[0-3]):[0-5]\d/.test(s)?Number(s.slice(0,2))*60+Number(s.slice(3,5)):null
const rain=v=>Number.isFinite(v)?Math.round(Math.min(100,Math.max(0,v))):null
const temp=v=>Number.isFinite(v)&&v>=-99&&v<=150?Math.round(v):null
const icon=v=>!Number.isFinite(v)?null:v===0?'sun':v<=2?'mix':v<=48?'cloud':v>=95?'storm':(v>=71&&v<=77||v===85||v===86)?'snow':'rain'
function typical(codes){
 if(!codes.length)return null
 // Prefer representative daylight. Preserve meaningful rain and severe weather.
 for(const kind of ['storm','snow','rain'])if(codes.filter(c=>c===kind).length>=(kind==='rain'?2:1))return kind
 const fair=codes.filter(c=>c!=='rain')
 const votes=kind=>fair.filter(c=>c===kind).length
 if(!fair.length)return 'rain'
 if(votes('sun')>fair.length/2)return 'sun'
 if(votes('cloud')>fair.length/2)return 'cloud'
 return 'mix'
}
export function parseDaily({daily:d,hourly,current,utc_offset_seconds}){
 const daylight=new Map()
 for(const [i,t] of (hourly?.time||[]).entries()){
  const value=icon(hourly.weather_code?.[i])
  if(hourly.is_day?.[i]!==1||!value)continue
  if(!daylight.has(key(t)))daylight.set(key(t),[])
  daylight.get(key(t)).push(value)
 }
 return d.time.map((s,i)=>{
  const day=key(s),cur=current?.time&&key(current.time)===day?current:null
  const stamp=cur?Date.parse(cur.time+'Z')-1000*utc_offset_seconds:NaN
  return {day,high:temp(d.temperature_2m_max[i]),low:temp(d.temperature_2m_min?.[i]),rain:rain(d.precipitation_probability_max?.[i]),
   rise:hm(d.sunrise?.[i]?.slice(11)),set:hm(d.sunset?.[i]?.slice(11)),
   icon:typical(daylight.get(day)||[])||icon(d.weather_code?.[i]),
   current:temp(cur?.temperature_2m),nowIcon:icon(cur?.weather_code),stamp}
 }).filter(r=>r.high!=null&&r.icon)
}
export function parseNws({properties:{periods}}){
 return periods.filter(p=>p.isDaytime&&Number.isFinite(p.temperature)).map(p=>{
  const desc=p.shortForecast.toLowerCase()
  const icon=/thunder/.test(desc)?'storm':/snow/.test(desc)?'snow':/rain|drizzle|shower/.test(desc)?'rain':/partly|mostly sunny/.test(desc)?'mix':/cloud|fog|haze|overcast/.test(desc)?'cloud':'sun'
  const same=periods.filter(q=>key(q.startTime)===key(p.startTime)),night=same.find(q=>!q.isDaytime)
  const probs=same.map(q=>q.probabilityOfPrecipitation?.value).filter(Number.isFinite)
  const degrees=q=>Number.isFinite(q?.temperature)?temp(q.temperatureUnit==='C'?32+q.temperature*1.8:q.temperature):null
  return {day:key(p.startTime),icon,high:degrees(p),low:degrees(night),rain:probs.length?rain(Math.max(...probs)):null}
 }).filter(r=>r.high!=null)
}
async function get(url){
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(5500),headers:{'user-agent':'Playbook LA / personal PixBit weather display'}})
 if(!r.ok)throw Error('Weather HTTP '+r.status)
 return r.json()
}
async function nws(){
 const {properties:{forecast}}=await get('https://api.weather.gov/points/'+latitude+','+longitude)
 if(!forecast.startsWith('https://api.weather.gov/gridpoints/'))throw Error('Bad forecast location')
 return parseNws(await get(forecast))
}
export function weatherSource(request=async()=>parseDaily(await get('https://api.open-meteo.com/v1/forecast?'+query)),fallback=nws){
 let saved=[],provider,at=0,next=0,lastDate
 return async now=>{
  const today=dateKey(now)
  const dates=Array.from({length:4},(_,i)=>dateKey(Date.UTC(+today.slice(0,4),+today.slice(4,6)-1,+today.slice(6)+i,18)))
  const select=rows=>dates.map(k=>rows.find(d=>d.day===k))
  if(now>=next||lastDate!==today){
   lastDate=today;next=now+5*minute
   for(const [label,load] of [['Open-Meteo',request],['NWS',fallback]]){
    try{
     const rows=await load(now),[first,...rest]=select(rows)
     if(!rest.every(Boolean)||(!first&&label==='Open-Meteo'))continue
     saved=rows;at=now;provider=label
     if(label==='Open-Meteo')next=now+15*minute
     break
    }catch{}
   }
  }
  let [local,...days]=select(now-at<=6*60*minute?saved:[])
  if(local&&(!Number.isFinite(local.stamp)||now-local.stamp>30*minute||local.stamp-now>minute))
   local={...local,current:null,nowIcon:null}
  if(!days.every(Boolean))days=[]
  return {today:local,days,provider:days.length||local?provider:'unavailable',age:Math.round((now-at)/minute)}
 }
}
// Approximate solar noon, equation of time and daylight if the forecast lacks sun times.
export function solar(now,days=[]){
 const key=dateKey(now),d=days.find(r=>r.day===key),local=hm(minutes(now))
 const utc=new Date(now),offset=(local-utc.getUTCHours()*60-utc.getUTCMinutes()+1440)%1440-1440
 const year=Number(key.slice(0,4)),n=(Date.UTC(year,+key.slice(4,6)-1,+key.slice(6))-Date.UTC(year,0,0))/86400000
 const b=2*Math.PI*(n-81)/365,lat=latitude*Math.PI/180,dec=.4091*Math.sin(b)
 const noon=720-4*longitude+offset-(9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b))
 const span=720/Math.PI*Math.acos((-.01454-Math.sin(lat)*Math.sin(dec))/(Math.cos(lat)*Math.cos(dec)))
 const rise=d?.rise??noon-span,set=d?.set??noon+span
 return {local,rise,set}
}
// Pacific phases are named by their scheduled window. The palette can
// straddle a boundary, reaching full golden color halfway through each hour.
export function lighting(now,days=[]){
 const times=solar(now,days),{local,rise,set}=times
 const phase=local<270||local>=1410?'late':
  local<rise-25||local>=set+25?'night':
  local<rise+25?'sunrise':local<rise+85?'morning gold':
  local<set-85?'day':local<set-25?'evening gold':'sunset'
 const anchors=[
  [0,'late'],[255,'late'],[285,'night'],
  [rise-25,'night'],[rise,'sunrise'],[rise+55,'morning gold'],
  [rise+85,'day'],[set-85,'day'],[set-55,'evening gold'],
  [set,'sunset'],[set+25,'night'],[1395,'night'],[1425,'late'],[1440,'late']
 ]
 const i=anchors.findIndex(([minute])=>minute>local)
 const [a,from]=anchors[i-1],[b,to]=anchors[i]
 const t=(local-a)/(b-a)
 return {...times,phase,from,to,mix:t*t*(3-2*t)}
}
export function light(now,days=[]){return lighting(now,days).phase}
