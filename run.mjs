import fs from 'node:fs'
import {join} from 'node:path'
import {cloud,home,secretFile} from './connect.mjs'
import {call} from './config.mjs'
import {Deck} from './deck.mjs'
import {Engine,modeFromDisk} from './engine.mjs'
import {load} from './sports.mjs'
const build=process.env.PLAYBOOK_BUILD||''
const cmd=process.argv[2]||'run'
const file=join(home,'runner.pid')
const statusFile=join(home,'status.json')
const log=s=>console.log(new Date().toLocaleTimeString('en-US'),s)
const write=(s)=>{fs.writeFileSync(statusFile,JSON.stringify(s,null,2),{mode:0o600});if(!cloud&&!process.env.PLAYBOOK_AGENT)fs.writeFileSync(new URL('last-run.json',import.meta.url),JSON.stringify(s,null,2),{mode:0o600})}
const pid=()=>{try{const n=Number(fs.readFileSync(file,'utf8'));if(n<=1)return;process.kill(n,0);return n}catch{}}
async function start(){
 if(cmd==='feed'){
  const data=await load();console.log({games:data.games.length,eligible:data.live.map(g=>g.t.join(' @ ')),cards:data.idle.map(g=>g.card||[g.lg,g.t,g.s]),errors:data.errors,warnings:data.warnings});return
 }
 if(cloud&&!process.env.PIXBIT_TOKEN?.trim())throw Error('Missing PIXBIT_TOKEN in the service variables.')
 if(!process.env.PIXBIT_TOKEN&&!fs.existsSync(secretFile))throw Error('No connection. Run Check.command first.')
 const client=call()
 fs.mkdirSync(home,{recursive:true,mode:0o700})
 const engine=process.env.PLAYBOOK_DECK==='1'?new Deck(client):new Engine(client,modeFromDisk())
 if(cmd==='remove'){
  if(pid())throw Error('Stop the running Playbook window first with Control-C.')
  await engine.stop();log('Only Playbook slots removed.');return
 }
 if(cmd==='status'){
  if(fs.existsSync(statusFile))console.log(fs.readFileSync(statusFile,'utf8'))
  console.log('Running:',!!pid());return
 }
 if(pid())throw Error('Playbook is already running.')
 if(engine.mode==='none')throw Error('No format selected. Run Compare.command or select the working format in panel.json.')
 fs.writeFileSync(file,String(process.pid),{mode:0o600})
 let stop=false,wake
 process.on('exit',()=>{if(pid()===process.pid)fs.rmSync(file,{force:true})})
 for(const sig of ['SIGINT','SIGTERM','SIGHUP'])process.on(sig,()=>{stop=true;wake?.()})
 log(cloud?'Playbook cloud worker · '+engine.mode:'Playbook · '+engine.mode+' · Control-C removes the sports slots and stops.')
 let errors=0,reported=false
 while(!stop){
  let sleep=30000
  try{
   const res=await engine.tick()
   if(cloud&&build)res.build=build
   res.time=new Date().toISOString()
   write(res)
   log([res.mode,res.showing?.join('  |  '),res.state,res.version&&(!res.state||['published','staged offline'].includes(res.state))?'Saved v'+res.version:'',res.issues?.join(', ')].filter(Boolean).join(' · '))
   if(res.exit)return
   if(cloud&&build&&!reported){
    log('Cycle OK '+build+' '+res.mode)
    reported=true
   }
   sleep=res.sleep
   errors=0
  }catch(e){
   errors++
   const detail=[e.message,e.cause?.code].filter(Boolean).join(' ')
   log(detail)
   write({build,error:detail,time:new Date().toISOString()})
   if(/HTTP (401|403|404)|Another Playbook worker/.test(detail)){process.exitCode=1;break}
   sleep=Math.min(120000,15000*errors)
  }
  if(!stop)await new Promise(r=>{const timer=setTimeout(r,sleep);wake=()=>{clearTimeout(timer);r()}})
 }
 if(engine.wrote&&!cloud)await engine.stop()
 log('Stopped.')
}
start().catch(e=>{console.error(e.message);process.exitCode=1})
