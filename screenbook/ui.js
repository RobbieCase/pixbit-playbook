const $=id=>document.getElementById(id),pad=n=>String(n).padStart(2,'0'),esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const symbols={index:'M3 3H10V10H3Z M14 3H21V10H14Z M3 14H10V21H3Z M14 14H21V21H14Z',logos:'M4 4L12 2L20 4V11Q20 17 12 22Q4 17 4 11Z M9 11L11 13L15 9',loop:'M4 8H21L17 4 M20 16H3L7 20',prev:'M20 12H4M11 5L4 12L11 19',next:'M4 12H20M13 5L20 12L13 19',pause:'M8 5V19M16 5V19',play:'M6 4V20L20 12Z',zoom:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',exit:'M5 5L19 19M5 19L19 5',led:'M3 6H21M3 12H21M3 18H21M6 3V21M12 3V21M18 3V21',empty:'M12 3V11M6 6A9 9 0 1 0 18 6',reset:'M3 5V11H9 M4 10A8 8 0 1 1 6 18'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+symbols[k]+'"/></svg>'
for(const [id,text] of Object.entries({index:'All pages',logos:'Teams',loop:'Watch loop',prev:'',next:'',exit:'',zoom:'Enlarge',reset:'Reset page'}))$(id).innerHTML=icon(id)+(text?'<span>'+text+'</span>':'')
const clone=o=>JSON.parse(JSON.stringify(o)),dlg=$('dialog'),panel=$('panel')
const list=Object.keys(art),byLeague=lg=>list.filter(k=>k.startsWith(lg+':')).sort((a,b)=>names[a].localeCompare(names[b]))
const short=k=>k.split(':')[1]
let current,s,frame=0,images=[],activeSpec,interval=0,began=0,slide=0,elapsed=0,rate=1,run=false,playing=false,style=0,modal='',paused=matchMedia('(prefers-reduced-motion: reduce)').matches
const memo=new Map()
function paint(c,matrix,W=64,H=32,mode=style){
 const ctx=c.getContext('2d'),step=c.width/W,gap=mode===1?0:Math.max(1,Math.round(step*.085))
 ctx.fillStyle='#020508';ctx.fillRect(0,0,c.width,c.height)
 if(!matrix)return
 for(let i=0;i<W*H;i++){
  const v=matrix[i];if(!v&&mode===1)continue
  ctx.fillStyle=v?'rgb('+((v>>11)*8)+','+((v>>5&63)*4)+','+((v&31)*8)+')':'#0a1015'
  ctx.fillRect(i%W*step,Math.floor(i/W)*step,step-gap,step-gap)
 }
}
function first(p){
 if(!memo.has(p.id)){
  const item=p.state.kind==='loop'?book[p.state.ids[0]]:p
  if(!item)return null
  const spec=picture(item.state)
  memo.set(p.id,decode(spec.frames?spec.frames[0]:spec))
 }
 return memo.get(p.id)
}
function thumb(p){
 const b=document.createElement('button')
 b.className='thumb';b.dataset.id=p.id
 b.setAttribute('aria-pressed',String(p===current))
 const img=first(p)
 b.innerHTML=(img?'<canvas width="384" height="192"></canvas>':'<span class="placeholder">'+icon('empty')+'</span>')+'<span class="caption"><span class="micro">'+pad(p.index+1)+'</span>'+esc(p.title)+'</span>'
 if(img)paint(b.firstChild,img,64,32,1)
 b.onclick=()=>go(p.id)
 return b
}
function reveal(parent,el){
 if(!el)return
 const a=parent.getBoundingClientRect(),b=el.getBoundingClientRect()
 if(b.right>a.right-3)parent.scrollLeft+=b.right-a.right+6
 else if(b.left<a.left+3)parent.scrollLeft+=b.left-a.left-6
}
function go(id,auto=false){
 const p=book[id];if(!p)return
 if(dlg.open)dlg.close()
 const changed=current?.ch!==p.ch
 current=p;s=clone(p.state);initBaseball();run=auto;playing=false;slide=0;elapsed=0;frame=0;rate=1
 $('chapter').textContent='Chapter '+pad(p.ch+1)+'  /  '+chapters[p.ch]
 $('folio').textContent='Page '+pad(p.index+1)+' of '+library.length
 $('title').textContent=p.title;$('description').textContent=p.note
 document.title=p.title+' · Playbook'
 const group=library.filter(x=>x.ch===p.ch)
 if(changed){
  $('section').textContent=chapters[p.ch];$('amount').textContent=group.length+' pages'
  $('rail').replaceChildren(...group.map(thumb))
  for(const [i,button] of [...$('tabs').children].entries())button.setAttribute('aria-pressed',String(i===p.ch))
  reveal($('tabs'),$('tabs').children[p.ch])
 }
 for(const b of $('rail').children)b.setAttribute('aria-pressed',String(b.dataset.id===id))
 reveal($('rail'),$('rail').querySelector('[aria-pressed=true]'))
 controls();render()
 if($('case').getBoundingClientRect().top<0)window.scrollTo(0,0)
 try{history.replaceState(null,'','#'+id)}catch{}
}
function turn(n){go(library[(current.index+n+library.length)%library.length].id)}
function draw(){
 paint(panel,images[frame])
 if(modal==='zoom'&&$('large'))paint($('large'),images[frame])
}
function buttonText(){
 $('pause').innerHTML=icon(paused?'play':'pause')+'<span>'+(paused?'Animate':'Pause')+'</span>'
 $('pause').setAttribute('aria-label',paused?'Play panel motion':'Pause panel motion')
 $('led').innerHTML=icon('led')+'<span>'+(style?'LED grid':'Solid pixels')+'</span>'
}
function render(){
 frame=0;began=performance.now()
 const chosen=s.kind==='loop'?book[s.ids[slide]]?.state:s
 $('hint').textContent=''
 try{
  activeSpec=chosen?picture(chosen):null
  images=activeSpec?(activeSpec.frames||[activeSpec]).map(decode):[]
 }catch(err){
  images=[];activeSpec=null;$('hint').textContent='Outside drawing limits. Reset or edit a value.'
 }
 interval=activeSpec?.frame_ms||0
 panel.setAttribute('aria-label',current.title+' LED preview')
 $('empty').hidden=!!images.length
 $('empty').innerHTML=icon('empty')+(chosen?'Drawing unavailable':'No Playbook frame')
 $('stats').innerHTML=activeSpec?'<i class="dot"></i>64 × 32 &nbsp;·&nbsp; '+bytes(activeSpec).toLocaleString('en-US')+' B &nbsp;·&nbsp; '+images.length+(images.length===1?' frame':' frames'):'Device controlled'
 $('pause').hidden=images.length<2;$('zoom').disabled=!images.length;$('led').disabled=!images.length
 draw();buttonText()
 if(s.kind==='clock'){
  $('timeVal').textContent=pretty(s.minute)
  const [t,d]=cityData(s)
  $('sun').textContent='↑ '+pretty(d[0].rise)+'   ↓ '+pretty(d[0].set)
  $('title').textContent=labelPhase[light(t,d)]
  const match=library.find(p=>p.ch===0&&p.title===$('title').textContent)
  $('description').textContent=match?.note||current.note
  $('minute').value=s.minute
 }
 if(s.kind==='loop'&&s.ids.length)syncLoop()
 if(s.kind==='game'&&s.g.lg==='MLB'&&!s.g.done&&!s.g.pre&&!s.g.card&&s.g.bases&&!s.basic)
  $('hint').textContent=s.g.bases.every(Boolean)?'Bases loaded':s.g.bases.some(Boolean)?'Gold = occupied':'Bases empty'
}
const access=path=>path.split('.').reduce((v,k)=>v[k],s)
function set(path,val){const keys=path.split('.'),k=keys.pop();keys.reduce((v,x)=>v[x],s)[k]=val}
const opt=(value,label,v)=>'<option value="'+esc(value)+'" '+(String(value)===String(v)?'selected':'')+'>'+esc(label)+'</option>'
const fields=(...els)=>'<div class="fields">'+els.join('')+'</div>'
const field=(l,html)=>'<label>'+esc(l)+html+'</label>'
function input(l,path,min,max,len){
 const v=access(path)??''
 const attrs=min==null?'type="text" maxlength="'+(len||10)+'" autocomplete="off" spellcheck="false"':'type="number" min="'+min+'" max="'+max+'" step="1"'
 return field(l,'<input data-key="'+path+'" '+attrs+' value="'+esc(v)+'">')
}
const select=(l,path,options,numeric=false)=>field(l,'<select data-key="'+path+'" '+(numeric?'data-num="1"':'')+'>'+Object.entries(options).map(([k,v])=>opt(k,v,access(path))).join('')+'</select>')
const choices=xs=>Object.fromEntries(xs.map(v=>[v,v]))
const details=(label,body)=>'<details><summary>'+esc(label)+'</summary><div>'+body+'</div></details>'
const action=(key,label,on)=>'<button data-action="'+key+'"'+(on==null?'':' aria-pressed="'+on+'"')+'>'+esc(label)+'</button>'
const actions=(...els)=>'<div class="tools small">'+els.join('')+'</div>'
function teams(g,i){
 const code=g.t[i],keys=byLeague(g.lg)
 const opts=Object.fromEntries(keys.map(k=>[short(k),short(k)+' · '+names[k]]))
 if(!opts[code])opts[code]=code
 return select(g.card?'Team':i?'Home':'Away','g.t.'+i,opts)
}
function possession(g){
 return select('Possession','g.ball',{0:g.t[0],1:g.t[1],none:'Unknown'},true).replace('value="none"',g.ball==null?'value="none" selected':'value="none"')
}
const weekdays=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
function weekdaySelect(label){
 return select(label,'firstDay',Object.fromEntries(weekdays.map((v,i)=>[i,v])),true)
}
function controls(){
 let h=''
 if(s.kind==='clock'){
  h='<div class="split"><output id="timeVal"></output><span class="micro" id="sun"></span></div><input aria-label="Time of day" id="minute" data-key="minute" type="range" min="0" max="1439" value="'+s.minute+'">'+fields(select('Sample season','season',choices(Object.keys(seasons))),field('Time lapse','<button id="runDay" data-action="day">Play day</button>'))+actions(action('rise','Sunrise'),action('mid','Noon'),action('set','Sunset'),action('dark','Night'))
 }else if(s.kind==='now'){
  s.firstDay??=1
  h=fields(weekdaySelect('Weekday'),select('Conditions','d.icon',climate),select('Light','night',{false:'Day',true:'Night'}))+fields(input('Now °F','d.current',-99,150),input('High °F','d.high',-99,150),input('Low °F','d.low',-99,150),input('Rain %','d.rain',0,100))
  h+='<span class="micro">Clear a reading to see missing data</span>'
 }else if(s.kind==='outlook'){
  s.firstDay??=2
  h=weekdaySelect('First forecast day')+s.days.map((d,i)=>fields(select(weekdays[(s.firstDay+i)%7],'days.'+i+'.icon',climate),input('High °F','days.'+i+'.high',-99,150),input('Rain %','days.'+i+'.rain',0,100))).join('')
 }else if(s.kind==='game'){
  const g=s.g
  if(g.card){
   h=teams(g,0)+fields(input('Header','g.card.label',null,null,10),input('Value','g.card.main',null,null,22))+input('Standing','g.card.sub',null,null,30)
  }else{
   if(!s.unknown)h=fields(teams(g,0),teams(g,1))
   if(g.pre)h+=fields(input('Away record','g.s.0'),input('Home record','g.s.1'))+fields(input('Day or date','g.day',null,null,5),input('Start · PT','g.time',null,null,6))
   else{
    h+=fields(input('Away score','g.s.0',0,999),input('Home score','g.s.1',0,999),g.done?input('Finish','g.finish',null,null,5):g.lg==='MLB'?select('Half','half',choices(['TOP','MID','BOT','END'])):possession(g))
    if(!g.done&&g.lg==='MLB'){
     h+=fields(input('Inning','inning',1,99),input('Balls','balls',0,3),input('Strikes','strikes',0,2),input('Outs','g.outs',0,3))
     h+='<div class="tools small" id="bases">'+['First','Second','Third'].map((l,j)=>action('base'+j,l,!!g.bases?.[j])).join('')+action('clear','Clear')+'</div>'
    }else if(!g.done){
     h+=fields(select('Period','g.phase',choices(['Q1','Q2','HALF','Q3','Q4','OT','2OT','3OT','4OT'])),input('Game clock','g.clock',null,null,7))
     if(g.lg!=='NBA')h+=fields(input('Down & yards','g.short',null,null,5),input('Ball spot · 0–100','g.spot',0,100))
    }
   }
  }
  h+=details('Rendering options',actions(action('initials','Initials',!!s.lean),action('basic','Basic fallback',!!s.basic))+'<small>Team selection changes the artwork. Records, scores and standings are editable samples.</small>')
 }else if(s.kind==='loop'){
  if(s.ids.length){
   h='<div class="tools small">'+action('run',run?'Pause loop':'Play loop')+action('speed',rate===1?'Real time':'4× speed',rate===4)+'</div><progress aria-label="Slot progress" id="progress"></progress><div class="stack">'+s.ids.map((id,i)=>'<button class="loopbtn" data-action="slide'+i+'"><canvas width="128" height="64"></canvas><span>'+esc(book[id].title)+'</span><span class="micro">'+s.durations[i]+'s</span></button>').join('')+'</div>'
  }else h='<div class="micro">No dedicated screen in this state</div>'+actions(action('regular','View everyday loop'))
 }
 if(s.kind==='now'||s.kind==='outlook'||s.kind==='clock')h+=actions(action('still','Still frame',!!s.still),...(s.kind==='clock'?[action('lean','Low memory',!!s.lean)]:[]))
 $('editor').innerHTML=h
 if(s.kind==='loop')document.querySelectorAll('.loopbtn canvas').forEach((c,i)=>paint(c,first(book[s.ids[i]]),64,32,1))
}
function syncLoop(){
 const d=s.durations[slide];$('progress').max=d;$('progress').value=elapsed
 document.querySelectorAll('.loopbtn').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===slide)))
 $('hint').textContent=run?'Playing · '+Math.ceil(d-elapsed)+'s left':'Slot '+(slide+1)+' / '+s.ids.length
}
function initBaseball(){
 if(s.g?.lg!=='MLB'||s.g.pre||s.g.done||s.g.card)return
 const g=s.g
 ;[s.half,s.inning]=g.phase.split(' ')
 ;[s.balls,s.strikes]=g.count==='--'?['','']:g.count.split('-')
}
const parseValue=el=>{
 if(el.type==='number'||el.type==='range')return el.value===''?null:Math.min(Number(el.max),Math.max(Number(el.min),Math.round(Number(el.value))))
 if(el.dataset.num)return el.value==='none'?null:Number(el.value)
 if(el.dataset.key==='night')return el.value==='true'
 if(el.tagName==='SELECT')return el.value
 return el.value.toUpperCase().replace(/[^A-Z0-9 .&:/#+@-]/g,'')
}
function change(el){
 const k=el.dataset.key;if(!k)return
 set(k,parseValue(el))
 if(k==='firstDay'){
  if(s.kind==='now')s.d.day='202612'+(14+s.firstDay)
  else s.days.forEach((d,i)=>d.day='202612'+(14+s.firstDay+i))
  controls()
 }
 if(s.kind==='clock'){playing=false;$('runDay').textContent='Play day'}
 if(s.kind==='game'){
  const g=s.g
  if(g.done)g.win=g.s[0]===g.s[1]?null:g.s[0]>g.s[1]?0:1
  if(!g.pre&&!g.done&&!g.card){
   if(g.lg==='MLB'){
    g.phase=s.half+' '+(s.inning||1)
    g.count=[s.balls,s.strikes].some(v=>v==null||v==='')?'--':s.balls+'-'+s.strikes
    g.ball=s.half==='BOT'?1:s.half==='TOP'?0:null
   }else{
    if(k==='g.phase'){
     if(g.phase==='HALF'){g.clock='';g.ball=null}
     else if(!g.clock)g.clock=g.lg==='NBA'?'12:00':'15:00'
    }
    if(g.lg!=='NBA'){
     if(k==='g.phase'&&g.phase==='HALF'){g.spot=null;g.short='--'}
     g.line=g.spot==null?'':g.spot===50?'MID':g.t[g.spot<50?0:1]+' '+Math.min(g.spot,100-g.spot)
     g.need=Number(g.short?.split('&')[1])||null
    }
   }
  }
  if(k.startsWith('g.t.')||k==='g.phase'){
   controls()
   if(k.startsWith('g.t.')){
    $('title').textContent=g.card?g.t[0]+' '+g.card.label.toLowerCase():g.t.join(' at ')
    $('description').textContent='Sample '+groupName(g.lg)+' screen. Changing a team keeps the other values on this page.'
   }
  }
 }
 render()
}
$('editor').oninput=e=>{if(e.target.tagName==='INPUT')change(e.target)}
$('editor').onchange=e=>{
 const el=e.target;if(el.tagName==='SELECT')change(el)
 if(el.tagName==='INPUT'&&el.dataset.key)el.value=access(el.dataset.key)??''
}
$('editor').onclick=e=>{
 const b=e.target.closest('[data-action]');if(!b)return
 const a=b.dataset.action
 if(a==='day'){playing=!playing;b.textContent=playing?'Stop day':'Play day';return}
 if(a==='regular'){go('regular',true);return}
 if(['rise','mid','set','dark'].includes(a)){
  const [,rise,set]=seasons[s.season]
  s.minute=({rise,mid:720,set,dark:1200})[a];playing=false
 }else if(a==='run')run=!run
 else if(a==='speed')rate=rate===1?4:1
 else if(a.startsWith('slide')){slide=+a.slice(5);elapsed=0}
 else if(a==='clear')s.g.bases=[0,0,0]
 else if(a.startsWith('base')){
  const i=+a.slice(4);s.g.bases??=[0,0,0];s.g.bases[i]=Number(!s.g.bases[i])
 }else if(['initials','basic','still','lean'].includes(a)){
  const key=a==='initials'?'lean':a;s[key]=!s[key]
  if(s.kind==='game'&&s[key])s[key==='basic'?'lean':'basic']=false
  if(s.kind==='clock')playing=false
 }
 const open=$('editor').querySelector('details')?.open
 controls();if(open)$('editor').querySelector('details').open=true
 render()
}
function showDialog(kind){
 modal=kind
 $('toolbar').replaceChildren();$('contents').replaceChildren()
 $('dialogTitle').textContent=kind==='index'?'All pages':kind==='teams'?'Team artwork':current.title
 if(kind==='zoom'){
  $('contents').innerHTML='<div class="shell"><canvas id="large" width="1920" height="960"></canvas></div><p class="micro" style="text-align:center;margin-top:18px">64 × 32  /  '+esc(current.title)+'</p>'
  draw()
 }else{
  const teams=kind==='teams'
  const scope=teams?Object.keys(leagueName):chapters
  $('toolbar').innerHTML='<input id="query" type="search" aria-label="Search" placeholder="'+(teams?'Find a school, city or team…':'Search pages, teams and situations…')+'"><select id="filter" aria-label="Filter results"><option value="all">'+(teams?'All leagues':'All chapters')+'</option>'+scope.map((x,i)=>opt(teams?x:i,teams?leagueName[x]:x,'')).join('')+'</select>'
  if(teams)$('toolbar').insertAdjacentHTML('beforeend','<select id="side" aria-label="Place team in row"><option value="0">Away team</option><option value="1">Home team</option></select>')
  $('query').oninput=results;$('filter').onchange=results;results()
 }
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
 if(kind!=='zoom'&&innerWidth>750)$('query').focus()
}
function groupName(lg){return lg==='CFB'?'College football':lg}
function useTeam(k){
 const [lg,code]=k.split(':'),i=+$('side').value
 const id=({NFL:'nflLive',CFB:'cfbLive',NBA:'nbaLive',MLB:'bases3'})[lg]
 if(s.g?.lg!==lg||s.g.card||s.unknown||s.basic)go(id)
 else dlg.close()
 const g=s.g
 if(g.t[1-i]===code)g.t[1-i]=g.t[i]
 g.t[i]=code;s.lean=false
 if(!g.pre&&!g.done&&['NFL','CFB'].includes(lg)&&g.spot!=null)g.line=g.spot===50?'MID':g.t[g.spot<50?0:1]+' '+Math.min(g.spot,100-g.spot)
 controls();render();$('title').textContent=g.t.join(' at ')
 $('description').textContent=names[k]+' · '+groupName(lg)+' artwork on a sample scoreboard. Open Teams to pick another matchup.'
}
function results(){
 const q=$('query').value.toLowerCase().trim().split(/\s+/)
 const matches=str=>q.every(w=>str.toLowerCase().includes(w))
 const filter=$('filter').value,container=$('contents')
 container.replaceChildren()
 const total=document.createElement('p');total.className='note';container.append(total)
 let n=0
 if(modal==='index'){
  chapters.forEach((name,ch)=>{
   if(filter!=='all'&&Number(filter)!==ch)return
   const found=library.filter(p=>{
    const g=p.state.g
    return p.ch===ch&&matches([name,p.title,p.note,p.id,p.index+1,g?.lg,...(g?.t||[]).flatMap(c=>[c,names[g.lg+':'+c]]),g?.card?.main,g?.card?.sub,g?.phase].join(' '))
   })
   if(!found.length)return
   n+=found.length
   const h=document.createElement('h3');h.style.marginTop='22px';h.textContent=pad(ch+1)+'   /   '+name
   const box=document.createElement('div');box.className='shelf'
   box.append(...found.map(thumb));container.append(h,box)
  })
  total.textContent=n+' of '+library.length+' pages · Select a screen to open it.'
 }else{
  const box=document.createElement('div');box.className='logos'
  for(const lg of Object.keys(leagueName)){
   if(filter!=='all'&&lg!==filter)continue
   for(const k of byLeague(lg)){
    if(!matches(k+' '+names[k]+' '+groupName(lg)))continue
    const b=document.createElement('button')
    b.className='logo'
    b.innerHTML='<canvas width="130" height="110"></canvas><span class="micro">'+lg+' · '+esc(short(k))+'</span>'+esc(names[k])
    const data=Buffer.from(art[k][3]);paint(b.firstChild,Array.from({length:143},(_,j)=>data.readUInt16BE(j*2)),13,11,0)
    b.onclick=()=>useTeam(k);box.append(b);n++
   }
  }
  total.textContent=n+' of '+list.length+' team marks · Select a team to put it on a sample scoreboard. College artwork includes schools outside the ranked feed.'
  container.append(box)
 }
 if(!n)total.textContent='No results. Try a shorter search or change the filter.'
 dlg.scrollTop=0
}
$('index').onclick=()=>showDialog('index')
$('logos').onclick=()=>showDialog('teams')
$('zoom').onclick=()=>showDialog('zoom')
$('exit').onclick=()=>dlg.close()
dlg.addEventListener('close',()=>{modal='';$('contents').replaceChildren();$('toolbar').replaceChildren()})
dlg.onclick=e=>{const r=dlg.getBoundingClientRect();if(e.target===dlg&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dlg.close()}
$('loop').onclick=()=>go('regular',true)
$('reset').onclick=()=>go(current.id)
$('next').onclick=()=>turn(1);$('prev').onclick=()=>turn(-1)
$('pause').onclick=()=>{paused=!paused;buttonText()}
$('led').onclick=()=>{style=1-style;buttonText();draw()}
chapters.forEach((text,i)=>{
 const b=document.createElement('button');b.className='tab';b.innerHTML='<span>'+pad(i+1)+'</span>'+text
 b.onclick=()=>go(library.find(p=>p.ch===i).id)
 $('tabs').append(b)
})
let startPoint
$('case').addEventListener('touchstart',e=>{startPoint=e.touches[0]},{passive:true})
$('case').addEventListener('touchend',e=>{
 const end=e.changedTouches[0]
 if(startPoint&&Math.abs(startPoint.clientX-end.clientX)>45&&Math.abs(startPoint.clientY-end.clientY)<45)turn(startPoint.clientX>end.clientX?1:-1)
 startPoint=null
},{passive:true})
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||dlg.open||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}
 if(e.key==='/'){e.preventDefault();showDialog('index')}
})
let lastTick=performance.now()
setInterval(()=>{
 const now=performance.now(),dt=Math.min(0.25,(now-lastTick)/1000)
 lastTick=now
 if(document.hidden||dlg.open&&modal!=='zoom')return
 if(playing&&s.kind==='clock'){s.minute=(s.minute+1)%1440;render()}
 if(run&&s.kind==='loop'&&s.ids.length){
  elapsed+=dt*rate
  if(elapsed>=s.durations[slide]){elapsed=0;slide=(slide+1)%s.ids.length;render()}
  else syncLoop()
 }
 if(!paused&&images.length>1&&now-began>=interval){frame=(frame+1)%images.length;began=now;draw()}
},50)
go(Object.hasOwn(book,location.hash.slice(1))?location.hash.slice(1):'dawn')
