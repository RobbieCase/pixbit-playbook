import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8'),source=p=>read('../'+p+'.mjs')
const clean=s=>s.replace(/^import .*$/gm,'').replace(/^export /gm,'').trim()
const part=(s,start,end)=>s.slice(s.indexOf(start),end?s.indexOf(end,s.indexOf(start)+1):undefined)
const artwork=JSON.parse(read('../team-art.json'))
const names=JSON.parse(read('names.json'))
const wrap=(body,ex)=>'(()=>{\n'+clean(body)+'\nreturn {'+ex+'}})()'
const core=`
class Buffer extends Uint8Array {
 static alloc(n){return new Buffer(n)}
 static from(v){return new Buffer(typeof v==='string'?Uint8Array.from(atob(v),c=>c.charCodeAt(0)):v)}
 static byteLength(s){return new TextEncoder().encode(s).length}
 readUInt16BE(i){return this[i]*256+this[i+1]}
 writeUInt16BE(v,i){this[i]=v>>8;this[i+1]=v}
 toString(){return btoa(String.fromCharCode(...this))}
}
function assert(t,msg){if(!t)throw Error(msg||'Layout error')}
const art=${JSON.stringify(artwork)},names=${JSON.stringify(names).replaceAll('<','\\u003c')};
${clean(part(source('sports'),'const tz=','const ids='))}
${clean(source('config').split('\n').find(l=>l.startsWith('export const minutes=')))}
const {small,big}=${wrap(part(source('render'),'export const small=','const marks='),'small,big')}
const {centered,bandColor}=${wrap(source('layout'),'centered,bandColor')}
const {encode,scoreboard}=${wrap('const teams=art;\n'+part(source('scoreboard'),'const byID='),'encode,scoreboard')}
const {canvas,raster,bytes,motion,compactFrame}=${wrap(source('pixels'),'canvas,raster,bytes,motion,compactFrame')}
const {solar,lighting,light}=${wrap(source('weather').split('\n').filter(l=>/^(export const location|const \{latitude|const hm=)/.test(l)).join('\n')+'\n'+part(source('weather'),'export function solar('),'solar,lighting,light')}
const {clock,forecast,today}=${wrap(source('city').replace(/^export \{.*$/gm,''),'clock,forecast,today')}
function basic(g){
${part(source('deck'),'     const p=canvas()', '     add(g.lg,{ops:')}
return {ops:[p.sprite()]}
}
`
fs.writeFileSync('core.js',core)
const script=[core,read('catalog.js'),read('ui.js')].join('\n')
if(/pbk_|ssh-key|https?:\/\/|<\/script/i.test(script))throw Error('External reference')
const html=read('book.tpl').replace('/*CODE*/',()=>script)
fs.writeFileSync('../Playbook-Screenbook.html',html)
