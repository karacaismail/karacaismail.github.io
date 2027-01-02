import {create,help} from './game.js'

const el=id=>document.getElementById(id)
const board=el('board'), canvas=el('scene'), glCanvas=el('gl'), dialog=el('dialog')
const ctx=canvas.getContext('2d')
const slug=document.body.dataset.game
const key='karaca.arcade.'+slug
function read(k){try{return localStorage.getItem(k)}catch{return null}}
function save(k,v){try{localStorage.setItem(k,String(v))}catch{}}
let record=Math.max(0,Number(read(key))||0), sound=read('arcade.sound')==='1', vibration=read('arcade.vibrate')==='1'
let historyScores=[]
try{
 const raw=JSON.parse(read(key+'.last'))
 if(Array.isArray(raw))historyScores=raw.filter(Number.isFinite).slice(-5)
}catch{}
let started=false, game, state='loading', pointer=null, activeKey=false, last=0, accumulator=0, noteTimer=0, audio, lastPulse=-200, THREE
const cursor={x:180,y:210}
const set=(id,s)=>{if(el(id).textContent!==String(s))el(id).textContent=String(s)}
function hint(s){
 clearTimeout(noteTimer)
 set('hint',s||help)
 if(s)noteTimer=setTimeout(()=>set('hint',help),3100)
}
function unlock(){
 if(!sound)return
 try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
function pulse(){
 const t=performance.now()
 if(t-lastPulse<85)return
 lastPulse=t
 if(vibration&&navigator.vibrate)navigator.vibrate(12)
 if(!sound||!audio)return
 const o=audio.createOscillator(),v=audio.createGain(),now=audio.currentTime
 o.frequency.setValueAtTime(640,now)
 o.frequency.exponentialRampToValueAtTime(300,now+.08)
 v.gain.setValueAtTime(.055,now);v.gain.exponentialRampToValueAtTime(.0001,now+.09)
 o.connect(v).connect(audio.destination);o.start();o.stop(now+.1)
}
function switches(){
 el('sound').setAttribute('aria-pressed',String(sound))
 el('vibrate').setAttribute('aria-pressed',String(vibration))
 set('sound','Ses '+(sound?'açık':'kapalı'))
 set('vibrate','Titreşim '+(vibration?'açık':'kapalı'))
 el('vibrate').hidden=typeof navigator.vibrate!=='function'
}
el('sound').onclick=()=>{sound=!sound;save('arcade.sound',+sound);switches();unlock();if(sound)pulse()}
el('vibrate').onclick=()=>{vibration=!vibration;save('arcade.vibrate',+vibration);switches();if(vibration)navigator.vibrate?.(12)}
function stopDrag(){
 const id=pointer
 pointer=null
 if(id!==null||activeKey)game?.cancel?.()
 activeKey=false
 if(id!==null&&board.hasPointerCapture(id))board.releasePointerCapture(id)
}
function menu(title,description){
 set('title',title);set('detail',description)
 el('resume').hidden=state!=='paused'
 dialog.showModal()
 ;(state==='paused'?el('resume'):el('retry')).focus()
}
function pause(){
 if(state!=='playing')return
 state='paused';stopDrag()
 set('comparison','')
 menu('Oyun duraklatıldı',help)
}
function resume(){
 if(state!=='paused')return
 dialog.close();state='playing';last=0;board.focus({preventScroll:true})
}
// Thresholds are practice goals for this fixed layout, never leaderboard estimates.
const goals={'kapak':4,'ben-keserim-sen-sec':18,arik:72,'marti-cemil':2,yufka:100,
 'yeni-sildim':100,'musait-bir-yerde':500,'halay-basi':360,'damdan-dama':425,
 mandal:4,'topu-kesti':5,'askida-cay':600,'uc-tel':100,'buzdan-iz':450,sigmadim:70}
let trail=[],actions=[],touches=0
function rememberRound(score,message,win){
 if(!window.KG)return
 const target=goals[slug]
 let art
 try{
  const sheet=document.createElement('canvas')
  sheet.width=144;sheet.height=168
  const pen=sheet.getContext('2d')
  pen.drawImage(canvas,0,0,144,168)
  if(THREE)pen.drawImage(glCanvas,0,0,144,168)
  art=sheet.toDataURL('image/jpeg',.52)
 }catch{}
 window.KG.finish({slug,art,context:'Sabit düzen',score,unit:'puan',skill:score*100/target,win,
  metrics:{'Ustalık hedefi':target,'Etkileşim':touches,'Sonuç':message},
  path:trail,steps:[...actions.slice(-99),message],tip:help})
}
function finish(score,message,win){
 if(state!=='playing')return
 state='finished';pointer=null;activeKey=false
 paint()
 rememberRound(score,message,win)
 const prior=historyScores.at(-1)
 const improved=win&&score>record
 historyScores.push(score)
 historyScores=historyScores.slice(-5)
 save(key+'.last',JSON.stringify(historyScores))
 const diff=score-prior
 set('comparison',prior===undefined?'İlk tur tamamlandı.':(diff===0?'Önceki turla aynı puan.':'Önceki turdan '+Math.abs(diff)+' puan '+(diff>0?'fazla.':'az.'))+' Son '+historyScores.length+' tur · '+historyScores.join(' / '))
 if(improved){record=score;save(key,record)}
 menu(improved?'Yeni rekor!':'Tur bitti',message+' · '+score+' puan')
 set('record',record)
}
let minFont=14
function scaleText(){
 const width=canvas.getBoundingClientRect().width
 if(width>0) minFont=Math.ceil(14*360/width)
}
const font=(size=18)=>`700 ${Math.max(size,minFont)}px Outfit, sans-serif`
new ResizeObserver(()=>{
 if(game)paint()
}).observe(canvas)
function paint(){
 scaleText()
 ctx.save()
 ctx.setTransform(canvas.width/360,0,0,canvas.height/420,0,0)
 ctx.clearRect(0,0,360,420)
 game.draw()
 ctx.restore()
 const [score,resource]=game.status()
 set('score',score);set('resource',resource)
}
function start(){
 dialog.close();game?.dispose?.();clearTimeout(noteTimer)
 trail=[];actions=[];touches=0
 let seed=87391
 function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 state='playing';started=false;last=0;accumulator=0;activeKey=false;pointer=null
 hint();set('record',record);switches()
 cursor.x=180;cursor.y=210;el('cursor').hidden=true
 scaleText()
 const api={font,ctx,rand,pulse,finish,hint,glCanvas,THREE,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches}
 try{game=create(api);paint()}
 catch(e){
  if(!THREE)throw e
  THREE=undefined;glCanvas.hidden=true
  game=create({...api,THREE});paint()
 }
 document.body.dataset.render=THREE?'3d':'2d'
 document.body.dataset.ready=''
}
function frame(now){
 if(state==='playing'&&started){
  if(last)accumulator+=Math.min(.1,(now-last)/1000)
  last=now
  while(accumulator>=1/60&&state==='playing'){game.update(1/60);accumulator-=1/60}
  paint()
 }
 requestAnimationFrame(frame)
}
function point(e){
 const r=board.getBoundingClientRect()
 return [Math.max(0,Math.min(359.99,(e.clientX-r.left)*360/r.width)),Math.max(0,Math.min(419.99,(e.clientY-r.top)*420/r.height))]
}
function send(action,...args){
 if(action==='down'){
  if(!started)window.KG?.begin(slug)
  started=true;touches++
 }
 const [x,y]=args
 const lastPoint=trail.at(-1)
 if(action!=='move'||!lastPoint||Math.hypot(lastPoint[0]*360-x,lastPoint[1]*420-y)>14){
  if(trail.length>=500)trail=trail.filter((_,i)=>!(i%2))
  trail.push([x/360,y/420])
 }
 if(action==='down'||action==='up'){
  if(actions.length>99)actions.shift()
  actions.push((action==='down'?'Başlangıç':'Bırakma')+' · '+Math.round(x)+', '+Math.round(y)+' · '+game.status()[0]+' puan')
 }
 game[action]?.(...args)
 if(state==='finished')paint()
}
board.onpointerdown=e=>{
 if(state!=='playing'||pointer!==null||e.button!==0||activeKey)return
 unlock();e.preventDefault();pointer=e.pointerId
 board.setPointerCapture(pointer);board.focus({preventScroll:true})
 send('down',...point(e))
}
board.onpointermove=e=>{if(pointer===e.pointerId)send('move',...point(e))}
board.onpointerup=e=>{if(pointer===e.pointerId){pointer=null;send('up',...point(e))}}
board.onpointercancel=board.onlostpointercapture=e=>{if(pointer===e.pointerId)stopDrag()}
board.oncontextmenu=e=>e.preventDefault()
el('pause').onclick=pause
el('resume').onclick=resume
el('retry').onclick=()=>{start();board.focus({preventScroll:true})}
dialog.oncancel=e=>{e.preventDefault();resume()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('blur',pause)
const arrows={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}
function showCursor(){
 const c=el('cursor')
 c.hidden=false;c.style.left=cursor.x/3.6+'%';c.style.top=cursor.y/4.2+'%'
}
for(const type of ['pointerdown','touchstart'])document.addEventListener(type,()=>{
 delete document.documentElement.dataset.klavye;el('cursor').hidden=true
 if(activeKey)stopDrag()
},{capture:true,passive:true})
document.addEventListener('keydown',e=>{
 if(e.key==='Tab'){document.documentElement.dataset.klavye='';if(activeKey)stopDrag();return}
 if(state!=='playing'||e.ctrlKey||e.altKey||e.metaKey)return
 if(e.key==='Escape'||e.key.toLowerCase()==='p'){if(!e.repeat){e.preventDefault();pause()}return}
 if(pointer!==null||e.target!==board&&e.target!==document.body)return
 const delta=arrows[e.key]
 if(delta){
  e.preventDefault();board.focus({preventScroll:true})
  const step=e.shiftKey?2:10
  cursor.x=Math.max(1,Math.min(359,cursor.x+step*delta[0]))
  cursor.y=Math.max(1,Math.min(419,cursor.y+step*delta[1]))
  showCursor()
  if(activeKey)send('move',cursor.x,cursor.y)
 }else if(e.key==='Enter'||e.key===' '){
  e.preventDefault()
  if(e.repeat||activeKey)return
  unlock();showCursor();activeKey=e.key;send('down',cursor.x,cursor.y)
 }
})
document.addEventListener('keyup',e=>{
 if(activeKey===e.key){activeKey=false;send('up',cursor.x,cursor.y)}
})
if(slug==='kapak'&&window.WebGLRenderingContext){
 try{
  if(glCanvas.getContext('webgl2',{alpha:true,antialias:true})||glCanvas.getContext('webgl',{alpha:true,antialias:true}))THREE=await import('./three.js')
 }catch{}
}
glCanvas.hidden=!THREE
await document.fonts.ready
start()
requestAnimationFrame(frame)
