import {readFileSync} from 'node:fs'
import {today,clock,forecast} from '../city.mjs'
import {raster} from '../pixels.mjs'
import {scoreboard} from '../scoreboard.mjs'
import strict from 'node:assert/strict'
const load=f=>readFileSync(f,'utf8')
const {library,picture,book,art,cityData,homeTime}=Function(load('core.js')+load('catalog.js')+';return {library,picture,book,art,cityData,homeTime}')()
let checks=0,max=0
function compare(st){
 const screen=picture(st)
 if(!screen||st.basic)return
 let actual
 if(st.kind==='clock')actual=clock(...cityData(st),!!(st.still||st.lean))
 if(st.kind==='now')actual=today(st.d,!!st.still,homeTime+(st.night?21:12)*3600000)
 if(st.kind==='outlook')actual=forecast(st.days,!!st.still)
 if(st.kind==='game')actual=raster(scoreboard(st.unknown?{...st.g,t:['XYZ',st.g.t[1]]}:st.g,!!st.lean))
 strict.deepEqual(screen,actual)
 max=Math.max(max,JSON.stringify(screen).length)
 strict(max<=2000)
 checks++
}
for(const p of library)compare(p.state)
for(const key of Object.keys(art)){
 const [lg,code]=key.split(':')
 const g=structuredClone(book[({NFL:'nflLive',CFB:'cfbLive',MLB:'bases3',NBA:'nbaLive'})[lg]].state.g)
 g.t[0]=code
 for(const variant of [{},{pre:true,s:['10-5-1','103-59'],day:'12/31',time:'11:00A'},{done:true,win:0},{t:[code],card:{label:'RECORD',main:'11-1',sub:'1 DIVISION'}}])compare({kind:'game',g:{...g,...variant}})
}
for(let season of ['Winter','Spring','Summer','Fall'])for(let minute=0;minute<1440;minute++)compare({kind:'clock',season,minute})
const icons=['sun','cloud','mix','rain','snow','storm']
for(const a of icons)for(const b of icons)for(const c of icons)compare({kind:'outlook',days:[a,b,c].map((icon,i)=>({icon,day:'2026121'+(6+i),high:101,rain:100}))})
console.log('Matching packets',checks,'maximum size',max)
