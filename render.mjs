const white='#f3f7ff',ice='#a8c1d6',dim='#60788d',amber='#ffbe47',lime='#76ffb4',cyan='#79cfff',red='#ff5d43',ink='#07090c';
const style={power:100,bloom:24,squares:true};
const teams={
 TUL:['#83e3ff','#083c38','#35c58b','Tulane'],
 PHI:['#60ebdf','#083d40','#129998','Eagles'],
 WAS:['#ffc844','#510f23','#c32c4a','Commanders'],
 BOS:['#5eee91','#073f24','#15bb69','Celtics'],
 LAL:['#ffcb3c','#381958','#9551e6','Lakers'],
 SFG:['#ff8641','#512209','#df5417','Giants'],
 LAD:['#79bdff','#0a2e65','#287ce9','Dodgers'],
 TEX:['#ff964b','#522408','#dc6a24','Texas'],
 MIA:['#5de9aa','#05452f','#00bf79','Miami'],
 HOU:['#85beff','#112b50','#e83145','Texans'],
 CHW:['#e4e5ed','#30313a','#91939b','White Sox']
};
export const examples=[
 {lg:'NFL',t:['PHI','WAS'],rec:['9-3','8-4'],day:'SUN',time:'1:25P',final:[27,24],finish:'OT',tag:'NFC EAST',
  plays:[
   {s:[24,21],phase:'Q4',clock:'1:48',short:'3&4',line:'PHI 38',ball:1,spot:38,need:4,info:'Washington has 3rd & 4 at the Philadelphia 38.'},
   {s:[24,24],phase:'Q4',clock:'0:51',short:'1&10',line:'PHI 35',ball:0,spot:35,need:10,info:'Philadelphia takes over after a tying field goal.'}]},
 {lg:'CFB',t:['TEX','MIA'],rec:['10-1','9-2'],day:'SAT',time:'4:30P',final:[31,35],finish:'',tag:'CFB TOP 25',
  plays:[
   {s:[31,28],phase:'Q4',clock:'2:16',short:'2&6',line:'MIA 24',ball:0,spot:76,need:6,info:'No. 5 Texas has 2nd & 6 at the Miami 24.'},
   {s:[31,28],phase:'Q4',clock:'1:57',short:'1&10',line:'MIA 20',ball:1,spot:80,need:10,info:'No. 7 Miami takes over at its own 20.'}]},
 {lg:'MLB',t:['SFG','LAD'],rec:['32-29','38-23'],day:'FRI',time:'7:10P',final:[4,5],finish:'',tag:'NL WEST',
  plays:[
   {s:[4,5],phase:'BOT 8',ball:1,bases:[1,1,0],count:'2-1',outs:1,info:'Dodgers batting. Runners on first and second, 2–1 count, one out.'},
   {s:[4,5],phase:'TOP 9',ball:0,bases:[1,1,1],count:'3-2',outs:2,info:'Giants batting. Bases loaded, full count, two outs.'}]},
 {lg:'NBA',t:['BOS','LAL'],rec:['22-9','19-12'],day:'TUE',time:'7:00P',final:[111,114],finish:'',tag:'NBA',
  plays:[
   {s:[108,112],phase:'Q4',clock:'0:34',ball:1,info:'Lakers ball with 34 seconds left in the fourth.'},
   {s:[108,114],phase:'Q4',clock:'0:28',ball:0,info:'Celtics ball with 28 seconds left in the fourth.'}]}
];
export function situation(m,i){
 if(i<2)return {...m,...m.plays[i]};
 if(i===2){
  const win=m.final[1]>m.final[0]?1:0;
  return {...m,s:m.final,done:true,win,info:teams[m.t[win]][3]+' win '+Math.max(...m.final)+'–'+Math.min(...m.final)+(m.finish?' in overtime.':'.')};
 }
 return {...m,pre:true,s:m.rec,info:teams[m.t[0]][3]+' ('+m.rec[0]+') at '+teams[m.t[1]][3]+' ('+m.rec[1]+').'};
}
export const small={
'0':'75557','1':'26227','2':'71747','3':'71717','4':'55711','5':'74717','6':'74757','7':'71222','8':'75757','9':'75717',
A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',I:'72227',J:'11152',K:'55655',L:'44447',M:'57755',N:'57775',O:'25552',P:'65644',Q:'25573',R:'65655',S:'34216',T:'72222',U:'55557',V:'55552',W:'55775',X:'55255',Y:'55222',Z:'71247','-':'00700','/':'11244',':':'01010',' ':'00000','.':'00001','&':'46565','#':'57575','+':'02720','@':'25743'
};
export const big={
A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[15,16,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
'0':[14,17,17,17,17,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],'3':[30,1,1,14,1,1,30],'4':[2,6,10,18,31,2,2],'5':[31,16,16,30,1,1,30],'6':[14,16,16,30,17,17,14],'7':[31,1,2,4,4,4,4],'8':[14,17,17,14,17,17,14],'9':[14,17,17,15,1,1,14],':':[0,1,1,0,1,1,0],'-':[0,0,0,15,0,0,0],' ':[0,0,0,0,0,0,0]
};
const marks={
 TUL:['..aaaaaaa....','.aawwwwwaa...','aaawaaaawaa..','...aaaakaawa.','..aaawwwawaa.','.aaaawwwaaaaa','aaawaaaaaaww.','..wwaaawww...','....www......'],
 PHI:['...assssssssa','..awwwwwwwsa.','.awwwwsssa...','.askwwwwwwsa.','askkkwwwwsa..','swwwawwsaa...','wwkasswwwwsa.','wk...aaswsa..','.......asa...'],
 WAS:['gggg.ggg.gggg','.gyg.gyg.gyg.','.gyg.gyg.gyg.','.gygggygggyg.','..gygggggyg..','..gygg.ggyg..','..ggg...ggg..','...g.....g...'],
 HOU:['w..........r.','ww........rr.','sw.......rrr.','.ww..w..rrr..','.awwaw.rrr...','..awwwrrr....','...aawrr.....','....awr......','.....w.......'],
 CHW:['...wwww......','..ww..s......','...www..sw...','..s..wwwws...','..wwwsw.ww...','.....wwww.s..','......s.wws..','.......sww...','......ww.sww.'],
 LAD:['..www........','...w.........','...w...ww....','...w..w.ww...','...w..w..w...','...wwwwwww...','.....ww..ww..','.....w....w..','....www..www.'],
 BOS:['.....aaa.....','....aawaa....','....aaaaa....','.aaa.aaa.aaa.','aawaaaaaaawaa','aaaaaawaaaaaa','.aaaaa.aaaaa.','.....a.......','....aa.......'],
 LAL:['.....gggg....','...ggyggyg...','..gyggggygg..','ggggpppppppg.','..gpppppppgg.','ggpppppppppg.','..gyggggygg..','...ggygygg...','.....gggg....'],
 SFG:['...ooooooo...','..oo.....o...','..oo.oooooo..','...ooooo..o..','.....ooooo...','..o..oo.oo...','..ooooooo....','.....oo......','....oooo.....'],
 MIA:['ooo.......aaa','ooo.......aaa','ooo.......aaa','ooo.......aaa','ooo.......aaa','ooo.......aaa','.ooo.....aaa.','..oooo.aaaa..','....oo.aa....'],
 TEX:['o...........o','oo.........oo','.ooooooooooo.','...ooooooo...','..ooooooooo..','....ooooo....','.....ooo.....','.....ooo.....','.....ooo.....']
};
export function board(g,layout){
 g={...g,t:g.t.map(v=>String(v).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,3)||'UNK')}
 const colors=g.t.map((t,i)=>g.colors?.[i]||teams[t]||['#b5ccea','#163850','#5483b2'])

 const p=Array(2048).fill(null);
 const put=(x,y,c)=>{if(x<0||x>63||y<0||y>31||!Number.isInteger(x+y)||!c)throw Error('Bad LED '+[x,y,c,layout,g.lg]);p[y*64+x]=c};
 function rect(x,y,w,h,c){for(let a=x;a<x+w;a++)for(let b=y;b<y+h;b++)put(a,b,c)}
 const mid=(x,w)=>Math.floor(x-(w-1)/2);
 function txt(str,x,y,c,size=0,align='left',gap=1){
  str=String(str||'').toUpperCase().replace(/[^A-Z0-9 &@+#:./-]/g,' ')
  const limit=align==='right'?x+1:align==='mid'?Math.floor(2*Math.min(x+1,64-x)):64-x;
  let symbols=Array.from(str,ch=>{
   const special={'&':[12,18,12,18,13],Q:[6,9,9,10,5],M:[17,27,21,17,17],N:[9,13,15,11,9],W:[17,17,21,21,10],R:[6,5,6,5,5]};
   const rows=size?big[ch]:special[ch]||small[ch];
   if(!rows)throw Error('Missing letter '+ch);
   return {rows,w:ch===':'||ch==='.'?1:ch===' '?2:size?(ch==='-'?4:5):special[ch]&&ch!=='R'?('QN'.includes(ch)?4:5):3};
  });
  let width=symbols.reduce((sum,o)=>sum+o.w+gap,-gap);
  if(width>limit&&size)return txt(str,x,y+1,c,0,align,gap)
  if(width>limit&&gap>1)return txt(str,x,y,c,size,align,1)
  if(width>limit&&str.length>1)return txt(str.slice(0,-1),x,y,c,size,align,gap)
  if(align==='mid')x=mid(x,width);else if(align==='right')x-=width-1;
  symbols.forEach(o=>{for(let j=0;j<o.rows.length;j++)for(let i=0;i<o.w;i++)if((o.rows[j]>>(o.w-i-1))&1)put(x+i,y+j,c);x+=o.w+gap});
 }
 const ct=(s,x,y,c,z=0,gap=1)=>txt(s,x,y,c,z,'mid',gap);
 const rt=(s,x,y,c,z=0)=>txt(s,x,y,c,z,'right');
 const clr=i=>colors[i][0], bg=i=>colors[i][1], trim=i=>colors[i][2];
 function logo(i,x,y,wide=false){
  const pal={a:trim(i),s:'#8ba6b9',w:white,k:'#07111c',g:'#ffcc39',o:'#ff7b29',r:'#fd334b',y:'#df8417',p:'#7138a8'};
  const id=g.t[i],art=marks[id];
  if(g.logos?.[i]){
   g.logos[i].forEach((color,k)=>{if(color)put(x+k%13,y+Math.floor(k/13),color)})
   return
  }
  if(!art||g.generic?.[i]){
   for(let j=0;j<9;j++)rect(x+1+Math.max(0,j-5),y+j,11-2*Math.max(0,j-5),1,trim(i))
   ct(id[0],x+6,y+1,white,1);return
  }
  const dx=wide&&art.length===9?2:0;
  art.forEach((line,b)=>{
   if(id==='MIA'||id==='WAS')line=line.slice(0,6)+line.slice(7);
   [...line].forEach((ch,a)=>{if(ch!=='.')put(x+dx+a,y+dx/2+b,pal[ch])});
  });
 }
 const arrow=(x,y,c)=>{rect(x,y,1,5,c);rect(x+1,y+1,1,3,c);put(x+2,y+2,c)};
 function digits(str,x,y,w,h,c,retro=false){
  const gap=retro?2:1;
  x=mid(x,(w+gap)*str.length-gap);
  for(const d of str){
   let mask=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'][Number(d)];
   const t=w>=10?3:2,m=Math.floor((h-t)/2);
   if(retro&&d==='1'){
    let v=x+Math.floor((w-t)/2);
    rect(v,y+1,t,m-1,c);rect(v,y+m+t,t,h-1-m-t,c);
   } else if(!retro&&d==='1'){
    let v=x+Math.floor((w-t)/2);
    rect(v,y,t,h,c);rect(v-1,y+1,1,t,c);rect(v-2,y+2,1,1,c);rect(x+1,y+h-t,w-2,t,c);
   } else {
    const gapX=retro?1:0,corner=retro?2:1;
    const seg=(name,a,b,l,r)=>{if(mask.includes(name))rect(x+a,y+b,l,r,c)};
    seg('a',corner,0,w-corner*2,t);seg('d',corner,h-t,w-corner*2,t);
    seg('g',corner,m,w-corner*2,t);
    seg('f',0,1,t,m-1+(retro?0:t));seg('b',w-t,1,t,m-1+(retro?0:t));
    seg('e',0,m+gapX*t,t,h-1-m-gapX*t);seg('c',w-t,m+gapX*t,t,h-1-m-gapX*t);
    if(!retro){
     if('45'.includes(d)){rect(x,y,t,2,c)}
     if('47'.includes(d)){rect(x+w-t,y+h-2,t,2,c)}
     if('2357'.includes(d))rect(x,y,2,t,c);
     if('235'.includes(d))rect(x,y+h-t,2,t,c);
     if('27'.includes(d))rect(x+w-t,y,2,t,c);
     if('2'.includes(d))rect(x+w-t,y+h-t,2,t,c);
     if('47'.includes(d))rect(x+w-t,y,2,t,c);
     if('4'.includes(d))rect(x+w-t,y+h-t,t,t,c);
    }
   }
   x+=w+gap;
  }
 }
 if(g.card){
   rect(0,0,64,11,bg(0));logo(0,0,1)
   txt(g.t[0],14,2,white,1)
   rt(g.card.label,62,3,clr(0))
   ct(g.card.main,31.5,14,white,g.card.main.length<=10?1:0)
   ct(g.card.sub,31.5,25,amber)
   return p
 }
 const nba=g.lg==='NBA',mlb=g.lg==='MLB';
 const side=g.pre?48:44;
 const center=(side+63)/2;
 const bright='#ffbd39',panel='#14212e';
 function basketballScore(num,y,color){
  const glyphs=['699999996','262222227','e1116888f','e1116111e','9999f1111','f888e111e','6888e9996','f11224444','699969996','699971116'];
  const s=String(num);
  let x=(g.done?43:45)-(s.length*5-1);
  for(let ch of s){
   const bits=glyphs[+ch];
   for(let row=0;row<9;row++)for(let col=0;col<4;col++)if(parseInt(bits[row],16)&(8>>col))put(x+col,y+row,color);
   x+=5;
  }
 }
 if(nba&&!g.done&&!g.pre){
  for(let i=0;i<2;i++){
   const y=i*12;
   rect(0,y,32,11,bg(i));
   logo(i,0,y+1);
   txt(g.t[i],14,y+2,white,1);
   if(g.ball===i)arrow(33,y+3,bright);
   const score=String(g.s[i]);
   digits(score,49.5,y,8,11,white);
  }
  rect(0,24,64,8,panel);
  rt(g.phase,23,25,ice,1);
  txt(g.clock,30,25,amber,1);
  return p;
 }
 for(let i=0;i<2;i++){
  const y=i*12;
  rect(0,y,27,11,bg(i));
  logo(i,0,y+1);
  ct(g.t[i],/[WMN]/.test(g.t[i])?19:20,y+3,white);
  if(g.ball===i)arrow(27,y+3,bright);
  let c=g.done&&g.win!==i?'#89a1b7':white;
  if(g.pre)rt(g.s[i],46,y+3,ice);
  else if(nba||String(g.s[i]).length>2)basketballScore(g.s[i],y+1,c);
  else digits(String(g.s[i]),g.done?36:37,y+1,6,9,c);
 }
 rect(side,0,64-side,23,panel);
 if(g.pre){
  ct(g.lg,center,4,cyan);
  ct(g.day,center,14,white);
  ct(g.time==='TBD'?'TIME TBD':g.time+' PT',31.5,25,cyan,1);
 }else if(g.done){
  ct('FINAL',center,4,white);
  ct(g.finish||g.lg,center,14,g.finish?amber:ice);
  ct(g.win==null?'TIE':g.t[g.win]+' WIN',31.5,25,g.win==null?ice:clr(g.win),1);
 }else if(mlb){
  ct(g.phase?.replace(/^(BOT|TOP) (\d\d)$/,(_,a,b)=>a[0]+b),center,1,amber);
  function diamond(x,y,occupied){
   for(let k=-3;k<=3;k++){
    const w=3-Math.abs(k);
    if(occupied)rect(x-w,y+k,w*2+1,1,amber);
    else {put(x-w,y+k,dim);put(x+w,y+k,dim)}
   }
  }
  if(g.bases){diamond(60,17,g.bases[0]);diamond(54,11,g.bases[1]);diamond(48,17,g.bases[2])}else ct('MLB',center,12,ice);
  rect(0,25,64,7,'#0c1723');
  txt('COUNT',1,26,ice);txt(g.count,23,26,white);
  rect(37,26,1,5,'#38556d');
  rt(g.outs==null?'--':g.outs+' OUT',62,26,white);
 }else{
  ct(g.phase,center,2,ice);ct(g.clock,center,9,amber);ct(g.short,center,16,white);
  txt(g.line?.length>6?g.line.replace(' ',''):g.line,0,26,ice);
  if(!Number.isFinite(g.spot)||g.ball==null){rt(g.lg,62,26,ice);return p}
  rect(25,25,39,7,'#0c432c');
  rect(25,25,2,7,trim(0));rect(62,25,2,7,trim(1));
  for(let j=0;j<=10;j++){
   const a=27+Math.round(j*3.4);
   rect(a,25,1,2,'#7db29a');rect(a,30,1,2,'#7db29a');
  }
  const line=27+Math.round(g.spot*.34);
  const gain=27+Math.round((g.spot+(g.ball===1?-g.need:g.need))*.34);
  if(g.need>0)rect(Math.max(27,Math.min(gain,61)),25,1,7,amber);rect(line,25,1,7,white);
 }
 return p;
}
