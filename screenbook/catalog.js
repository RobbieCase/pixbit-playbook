const chapters=['LA clock','Sawtelle','NFL','College','NBA','MLB','Favorites','Rotations','Fallbacks']
const leagueName={NFL:'NFL',CFB:'College',NBA:'NBA',MLB:'MLB'}
const climate={sun:'Clear',mix:'Partly cloudy',cloud:'Overcast',rain:'Rain',storm:'Thunderstorms',snow:'Snow'}
const seasons={
 Winter:['2026-12-15T08:00Z',411,1005],Spring:['2026-04-15T07:00Z',381,1165],
 Summer:['2026-07-15T07:00Z',354,1206],Fall:['2026-10-15T07:00Z',418,1097]}
const pretty=m=>((Math.floor(m/60)%12)||12)+':'+String(m%60).padStart(2,'0')+(m<720?' AM':' PM')
const labelPhase={'late':'Late night','night':'Night','sunrise':'Sunrise','morning gold':'Morning gold','day':'Daylight','evening gold':'Evening gold','sunset':'Sunset'}
const library=[],book=Object.create(null),register=(id,ch,title,note,state)=>{
 const p={id,ch,title,note,state,index:library.length}
 if(book[id])throw Error(id)
 book[id]=p;library.push(p);return p
}
function cityData(s){
 const [base,rise,set]=seasons[s.season],now=Date.parse(base)+s.minute*60000
 return [now,[{day:dateKey(now),rise,set}]]
}
const homeTime=Date.parse('2026-12-15T08:00:00Z')
for(const [id,title,minute,note] of [
 ['dawn','Sunrise',411,'Peach light comes up behind downtown. The windows go dark at the local sunrise.'],
 ['morning','Morning gold',466,'For an hour after the sunrise window, pale yellow at the horizon blends into blue.'],
 ['day','Daylight',725,'The borderless time changes to dark ink when it reads better against the sky.'],
 ['gold','Evening gold',950,'The hills warm up for an hour before the sunset window. Watch the shadows change.'],
 ['sunset','Sunset',1002,'The lights come on at sunset. The warm sky lasts another 25 minutes.'],
 ['night','Night',1152,'Stars, a crescent moon and lit windows take over. Only the Wilshire Grand spire blinks.'],
 ['late','Late night',72,'From 11:30 PM to 4:30 AM Pacific, fewer windows glow and the digits cool down.']
])register(id,0,title,note,{kind:'clock',season:'Winter',minute})
const sky=(icon,extra={})=>({day:'20261215',rise:411,set:1005,icon,current:67,high:74,low:54,rain:10,...extra})
function currentPage(id,title,icon,extra={},night=false,note=''){
 register(id,1,title,note||'The large reading is the current temperature. The bottom row shows the high, low and chance of precipitation.',{kind:'now',d:sky(icon,extra),night})
}
currentPage('now','Sunny afternoon','sun',{rain:0})
currentPage('mixed','Passing clouds','mix')
currentPage('overcast','Overcast','cloud',{current:59,high:63,rain:30})
currentPage('rain','Rain showers','rain',{current:55,high:62,low:50,rain:80})
currentPage('storm','Thunderstorms','storm',{rain:100,current:58})
currentPage('snow','Snow symbol','snow',{current:29,high:32,low:23,rain:90},false,'A cold-weather test for the snow icon. This is a simulated reading in the Sawtelle layout.')
currentPage('moon','Clear night','sun',{current:60,rain:0},true,'The moon replaces the sun after sunset when a current temperature is available.')
currentPage('moonCloud','Cloudy night','mix',{current:56,rain:20},true)
currentPage('heat','Triple digits','sun',{current:101,high:104,low:69,rain:0})
const days=(icons,temps,rains)=>icons.map((icon,i)=>({day:'2026121'+(6+i),icon,high:temps[i],rain:rains[i]}))
function outlook(id,title,icons,temps,rains,note='Each column starts with the weekday, followed by a daytime icon, the high and precipitation chance. The first column is tomorrow.'){
 register(id,1,title,note,{kind:'outlook',days:days(icons,temps,rains)})
}
outlook('outlook','Three-day outlook',['sun','mix','rain'],[74,71,65],[0,20,80])
outlook('wet','Storm front',['cloud','storm','rain'],[65,58,61],[40,100,80])
outlook('cold','Cold front',['rain','snow','sun'],[42,30,39],[90,80,0],'A sample forecast for testing the cold-weather artwork.')
outlook('wide','Wide readings',['sun','mix','storm'],[105,100,98],[0,40,100])
const defaults={
 NFL:{t:['PHI','WAS'],s:[24,21],phase:'Q4',clock:'1:48',ball:1,short:'3&4',line:'PHI 38',spot:38,need:4},
 CFB:{t:['TEX','MIA'],s:[31,28],phase:'Q4',clock:'2:16',ball:0,short:'2&6',line:'MIA 24',spot:76,need:6},
 NBA:{t:['BOS','LAL'],s:[108,112],phase:'Q4',clock:'0:34',ball:1},
 MLB:{t:['SFG','LAD'],s:[4,5],phase:'BOT 8',ball:1,bases:[1,1,0],count:'2-1',outs:1}
}
const leagueIndex={NFL:2,CFB:3,NBA:4,MLB:5}
function game(lg,id,title,over={},note='',ch=leagueIndex[lg]){
 const g={lg,...defaults[lg],...over}
 register(id,ch,title,note||(g.pre?'Away team on top, home team below. Records appear beside each team. All start times are Pacific.':g.done?'The final score stays visible with the winner below. Overtime or extra innings replace the league label.':lg==='MLB'?'Gold bases are occupied. The arrow marks the batting team. The count reads balls, then strikes.':lg==='NBA'?'The score, possession, period and clock share the screen. No timeouts or bonus indicators.':'The arrow marks possession. The white line shows the ball and gold marks the first down.'),{kind:'game',g})
}
function upcoming(lg,id,title,t,s,day,time){game(lg,id,title,{t,s,pre:true,day,time})}
function final(lg,id,title,s,finish='',t=defaults[lg].t){game(lg,id,title,{done:true,t,s,finish,win:s[0]===s[1]?null:s[0]>s[1]?0:1})}
for(const lg of ['NFL','CFB']){
 const pro=lg==='NFL',id=pro?'nfl':'cfb'
 if(pro){
  upcoming(lg,'nflPre','Sunday kickoff',['SEA','PHI'],['8-5','4-9'],'SUN','2:00P')
  upcoming(lg,'nflTieRec','Washington’s tie',['ATL','WAS'],['3-10','5-6-1'],'SUN','10:00A')
 }else{
  upcoming(lg,'cfbPre','Saturday kickoff',['TEX','MIA'],['10-2','11-1'],'SAT','4:30P')
  upcoming(lg,'cfbTbd','Kickoff pending',['TUL','CLEM'],['10-2','9-3'],'12/29','TBD')
 }
 game(lg,id+'Kick','Opening drive',{s:[0,0],phase:'Q1',clock:'14:32',ball:0,spot:25,short:'1&10',need:10,line:defaults[lg].t[0]+' 25'})
 game(lg,id+'Mid','Midfield',{t:pro?['BUF','KC']:['UGA','ALA'],s:[7,10],phase:'Q2',clock:'6:15',spot:50,ball:1,line:'MID',short:'2&8',need:8})
 game(lg,id+'Half','Halftime',{s:[10,14],phase:'HALF',ball:null,spot:null,line:'',clock:'',short:'--'},'During the break the clock clears. The field disappears if there is no ball position.')
 game(lg,id+'Goal','Goal to go',{t:pro?['DAL','NYG']:['USC','ORE'],s:[14,17],phase:'Q3',clock:'8:20',ball:0,spot:98,line:pro?'NYG 2':'ORE 2',short:'1&G',need:null})
 game(lg,id+'Live','Fourth quarter')
 game(lg,id+'OT','Overtime',{s:[24,24],phase:pro?'OT':'2OT',clock:pro?'5:18':'--',ball:1,spot:25,line:defaults[lg].t[0]+' 25',need:10,short:'1&10'})
 final(lg,id+'Final','Final score',[31,24])
 final(lg,id+'FinalOT','Overtime final',[27,30],pro?'OT':'2OT')
 if(pro)final(lg,'tied','Tied final',[21,21],'OT')
 else game(lg,'cfbLong','Four-letter schools',{t:['CLEM','UTAH'],phase:'Q2',ball:0,spot:62,line:'UTAH 38',short:'3&12',need:12,s:[10,7]})
}
upcoming('NBA','nbaPre','Lakers at Minnesota',['LAL','MIN'],['19-6','20-7'],'WED','6:30P')
upcoming('NBA','nbaTwo','Two-letter code',['NO','LAL'],['8-18','19-6'],'MON','7:00P')
game('NBA','nbaStart','Opening quarter',{s:[6,9],phase:'Q1',clock:'10:41',ball:0,t:['DEN','POR']})
game('NBA','nbaHalf','Halftime',{s:[54,56],phase:'HALF',clock:'',ball:null})
game('NBA','nbaThird','Third quarter',{s:[79,83],phase:'Q3',clock:'2:10',ball:null})
game('NBA','nbaLive','Closing seconds')
game('NBA','nbaDecimal','Tenths of a second',{s:[112,113],clock:'0:00.8',ball:0})
game('NBA','nbaOT','Overtime',{s:[120,119],phase:'OT',clock:'1:30',ball:0})
game('NBA','nba2OT','Double overtime',{s:[129,130],phase:'2OT',clock:'0:12'})
final('NBA','nbaFinal','Final score',[111,114])
final('NBA','nbaFinalOT','Overtime final',[127,125],'OT')
upcoming('MLB','mlbPre','First pitch',['SFG','LAD'],['32-29','38-23'],'FRI','7:10P')
upcoming('MLB','mlbLong','Long records',['SFG','LAD'],['101-61','102-60'],'10/21','11:05A')
for(let i=0;i<8;i++){
 const bases=[i&1,(i>>1)&1,(i>>2)&1],title=['Bases empty','On first','On second','First and second','On third','First and third','Second and third','Bases loaded'][i]
 game('MLB','bases'+i,title,{bases,phase:i%2?'BOT 8':'TOP 7',ball:i%2,outs:i%3,count:i===7?'3-2':i===3?'2-1':i%4+'-'+i%3})
}
game('MLB','mlbMid','Middle of inning',{phase:'MID 7',ball:null,bases:[0,0,0],count:'--',outs:3})
game('MLB','mlbEnd','End of inning',{phase:'END 8',ball:null,bases:null,count:'--',outs:3})
game('MLB','mlbExtra','Extra innings',{phase:'TOP 12',ball:0,s:[6,6],bases:[0,1,0]})
final('MLB','mlbFinal','Final score',[4,5])
final('MLB','mlbFinalX','Extra-inning final',[7,6],'12')
const favs=[
 ['NFL','PHI','Eagles','9-4','1 NFC EAST','SEED 3'],
 ['NFL','WAS','Commanders','5-6-1','3 NFC EAST','SEED 7'],
 ['CFB','MIA','Miami','11-1','1 ACC','CFP 5'],
 ['CFB','TEX','Texas','10-2','2 SEC','AP 9'],
 ['CFB','TUL','Tulane','10-2','1 AAC','AP VOTES'],
 ['NBA','LAL','Lakers','19-6','1 PACIFIC','SEED 2'],
 ['MLB','LAD','Dodgers','89-66','2 NL WEST','1.5 WC GB']]
for(const [lg,t,name,record,sub,pos] of favs){
 game(lg,t+'Record',name+' record',{t:[t],card:{label:'RECORD',main:record,sub}},'When games are idle, a favorite can show its record and division or conference standing.',6)
 game(lg,t+'Pos',name+' '+(lg==='CFB'?'poll':'position'),{t:[t],card:{label:lg,main:pos,sub}},'The center line shows the available seed, conference rank, wild-card gap or poll status.',6)
}
game('NBA','conference','Conference rank',{t:['LAL'],card:{label:'NBA',main:'CONF 4',sub:'2 PACIFIC'}},'A conference rank can appear when a seed is unavailable.',6)
game('NFL','eliminated','Eliminated',{t:['WAS'],card:{label:'NFL',main:'ELIMINATED',sub:'4 NFC EAST'}},'A pro team can show its elimination status when the feed provides it.',6)
const loops=[
 ['regular','Everyday loop',['night','moon','outlook','nbaStart'],[20,10,10,20],'One minute of Playbook with a game in progress. New sports cards can appear on subsequent passes.'],
 ['idle','No live games',['day','now','outlook','PHIRecord'],[20,10,10,20],'The sports slot can show a favorite’s record, standings, previous result or next game.'],
 ['sunday','NFL Sunday',['nflKick','nflMid','nflGoal'],[16,16,16],'Up to three consecutive games per group. A Sunday NFL game takes priority from 30 minutes before kickoff through 30 minutes after the final.'],
 ['saturday','College Saturday',['cfbKick','cfbLong','cfbGoal'],[16,16,16],'Saturday college football gets the weekend takeover. Rankings and eligibility are upstream of the screen.'],
 ['finish','Close finish',['nbaLive'],[16],'A favorite in a close finish can take over. Football needs an eight-point game or closer in the last five minutes. NBA needs six or fewer in the last three minutes. MLB needs two or fewer from the eighth inning. Overtime also qualifies.'],
 ['several','Two close games',['nflLive','bases3'],[16,16],'Multiple close favorites share the takeover. The regular clock and forecast return afterward.'],
 ['empty','No sports cards',['day','now','outlook'],[20,10,10],'When no game or favorite card qualifies, only the clock and available weather cards remain.'],
 ['noWeather','No weather feed',['morning','nflMid','nbaStart'],[20,20,20],'After weather expires the loop can fit a second game. Clock light uses a solar estimate.'],
 ['backup','Backup forecast',['night','outlook','PHIRecord'],[20,20,20],'When the backup feed only has future days, the outlook fills the weather slot.'],
 ['only','Clock alone',['late'],[20],'If both feeds are unavailable, the clock remains.'],
 ['sleep','Scheduled sleep',[],[],'Playbook releases its slots during scheduled sleep. The device controls the screen.'],
 ['pin','Another app pinned',[],[],'Manual Focus gives the screen to the pinned app. Playbook supplies no drawing.'],
 ['muted','Playbook muted',[],[],'Muting or unpinning a Playbook slot stops the worker on its next check. No separate pause card is drawn.'],
 ['hold','Waiting for the panel',['day','now','outlook','nflKick'],[20,10,10,20],'While a configuration is unacknowledged, the previous set remains in place. New writes wait for up to two minutes.'],
 ['offline','Offline panel',[],[],'The worker holds updates while the display is offline. The last visible frame depends on the device.']
]
for(const [id,title,ids,durations,note] of loops)register(id,7,title,note,{kind:'loop',ids,durations})
for(const [id,title,source,patch,note] of [
 ['stillClock','Still skyline','night',{still:true},'A missing or low heap report disables decorative motion.'],
 ['stillNow','Still weather','mixed',{still:true},'Below 24,000 bytes of reported free memory, Playbook sends one frame per card.'],
 ['stillOut','Still outlook','outlook',{still:true},'The three-day forecast keeps its labels and symbols in the static frame.'],
 ['leanClock','Simplified city','night',{lean:true},'Following a restart or a report below 18,000 bytes, Playbook uses simplified drawings for 15 minutes.'],
 ['expired','Stale temperature','mixed',{d:sky('mix',{current:null})},'A current temperature older than 30 minutes clears. The daily high and low can remain.'],
 ['missing','Missing low and rain','overcast',{d:sky('cloud',{low:null,current:null,rain:null})},'Dashes indicate unavailable readings. A zero means the feed reported zero.'],
 ['noPop','Missing forecast values','outlook',{days:days(['mix','sun','rain'],[74,71,65],[null,0,null])},'The forecast can show a missing probability beside a real zero.'],
 ['unknown','Missing team artwork','nflLive',{unknown:true},'An unrecognized team gets an initial. Known teams keep their regular marks.'],
 ['leanScore','Initials only','nbaLive',{lean:true},'Low-memory mode replaces both logos with initials and keeps the scoreboard.'],
 ['leanRecord','Favorite without logo','TEXRecord',{lean:true},'The record stays visible when artwork is suspended.'],
 ['basic','Basic scoreboard','nflLive',{basic:true},'The worker tries a compact three-line drawing if it cannot render the main scoreboard.'],
 ['basicPre','Basic pregame','nbaPre',{basic:true},'The third line combines day and time.'],
 ['basicRec','Basic record','LADRecord',{basic:true},'The fallback supports a single favorite too.']
])register(id,8,title,note,{...book[source].state,...patch})
game('NFL','noSpot','Missing field data',{line:'',spot:null,ball:null,short:'--',clock:'--'},'When the feed has no possession, clock or field position, the associated parts clear.',8)
game('MLB','noBases','Missing diamond',{bases:null,count:'--',ball:null,outs:null},'Missing bases, count and outs display differently from empty bases.',8)
game('CFB','noRecord','Missing records',{pre:true,day:'SAT',time:'TBD',s:['--','--']},'No invented record or kickoff time is substituted.',8)
function picture(s){
 if(s.kind==='clock')return clock(...cityData(s),!!(s.still||s.lean))
 if(s.kind==='now')return today(s.d,!!s.still,homeTime+(s.night?21:12)*3600000)
 if(s.kind==='outlook')return forecast(s.days,!!s.still)
 if(s.kind==='game'){
  const g=s.unknown?{...s.g,t:['XYZ',s.g.t[1]]}:s.g
  if(s.basic)return basic(g)
  return compactFrame(raster(scoreboard(g,!!s.lean)))
 }
}
function decode(f){
 const led=new Uint16Array(2048)
 for(const o of f.ops){
  const data=Buffer.from(o.data),bits=7-data[0];let n=0
  for(const cmd of data.subarray(2+2*data[1])){
   if(cmd<128){n+=cmd+1;continue}
   const v=data.readUInt16BE(2*((cmd&127)>>bits))
   for(let r=(cmd&((1<<bits)-1))+1;r;r--,n++)led[(o.y+Math.floor(n/o.w))*64+o.x+n%o.w]=v
  }
  assert(n===o.w*o.h,'sprite size')
 }
 return led
}
