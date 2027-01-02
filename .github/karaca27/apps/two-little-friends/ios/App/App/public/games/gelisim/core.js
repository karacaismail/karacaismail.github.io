window.KGGames=[{"slug": "two-little-friends", "name": "Two Little Friends", "icon": "\ud83d\udc3b", "world": "Arkada\u015fl\u0131k alb\u00fcm\u00fcm", "color": "#b6efdb", "href": "/index.html"}];
;(()=>{
 const games=window.KGGames, cache=new Map(), ready=new Set(), active=new Set()
 const key=s=>'karaca.ustalik.v1.'+s
 const clean=(v,n=120)=>String(v??'').slice(0,n)
 const better=(a,b)=>a.lower?a.score<b.score:a.score>b.score
 const day=t=>{const d=new Date(t);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000}
 function read(s){
  if(!games.some(g=>g.slug===s))throw Error('Oyun bulunamadı')
  let saved
  try{saved=JSON.parse(localStorage.getItem(key(s))||'null')}catch{kg.durable=false}
  if(!kg.durable&&cache.has(s))return cache.get(s)
  if(saved&&saved.v===1&&Array.isArray(saved.runs)&&saved.counts&&Array.isArray(saved.items))return saved
  return {v:1,runs:[],items:[],best:{},total:0,wins:0,mastery:0,starts:0,visits:0,replays:0,improved:0,compared:0,counts:{},earned:[]}
 }
 function write(s,p){
  cache.set(s,p)
  try{localStorage.setItem(key(s),JSON.stringify(p))}
  catch{
   // Keep the measurements even when there is no space left for photographs.
   try{localStorage.setItem(key(s),JSON.stringify(p,(k,v)=>k==='art'?undefined:v))}
   catch{kg.durable=false}
  }
 }
 const challenges={
  'tiny-hotel':['Bir siparişi en fazla sekiz hamlede teslim edin.',r=>r.score<=8],
  'tiny-island':['En fazla iki hasatla bitirin.',r=>r.metrics.Hasat<=2],
  'two-little-friends':['İki yıldızı da alarak çıkın.',r=>r.metrics['Alınan yıldız']===2],
  'monster-maze-3d':['Hasar almadan çıkışı bulun.',r=>r.metrics.Hasar===0],
  pota:['En az iki taşlık zincir kurun ve dalgayı kazanın.',r=>r.metrics['En uzun zincir']>=2],
  pipsworth:['Rakibe karşı olumlu fark elde edin.',r=>r.score>0],
  'gelin-duymasin':['En fazla bir davetliyi çevirip üç kişiye ulaşın.',r=>r.metrics['Yönü değişen']<=1&&r.score>=3],
  'bir-corap-daha':['Çatlak oluşturmadan bavulu kapatın.',r=>r.metrics['Çatlak']===0],
  'poz-kacti':['Üç pozu en az %70 netlikle yakalayın.',r=>r.skill>=70],
  'yarim-duvar':['Duvar yıkılmadan hedef alanı kapatın.',r=>r.metrics['Yıkılan']===0],
  'kenardan':['Son taşı da temizleyin.',r=>r.metrics['Kalan taş']===0],
  'kor-sekmesi':['En az iki kor atışıyla hedefe ulaşın.',r=>r.metrics['Kor atışı']>=2]
 }
 function get(s){
  const p=read(s),today=day(Date.now()),monday=today-(today+3)%7
  const badges=[['İlk iz','Bir tur tamamlayın.'],['Başarı','Bir turu hedefe ulaşarak bitirin.'],['Kendi rekorunuz','Aynı koşulda rekorunuzu iyileştirin.'],['İnce iş','Bir turda en az %85 ustalık gösterin.'],['Tutarlılık','Üç başarılı turda en az %70 ustalık gösterin.']]
  const challenge=challenges[s]
  const daily=challenge&&today%2?{label:challenge[0],value:p.counts[today]?.special||0,target:1}:today%2?{label:'Bir turu başarıyla tamamlayın.',value:p.counts[today]?.wins||0,target:1}:{label:'Bir turda en az %60 ustalık gösterin.',value:p.counts[today]?.good||0,target:1}
  const weekly={label:'Üç turda en az %60 ustalık gösterin.',value:Object.entries(p.counts).filter(([k])=>+k>=monday&&+k<=today).reduce((a,[,v])=>a+v.good,0),target:3}
  for(const g of [daily,weekly])g.value=Math.min(g.value,g.target)
  return {...p,daily,weekly,badges:badges.map(([name,detail],i)=>({name,detail,earned:p.earned.includes(i)}))}
 }
 function begin(s){
  if(active.has(s))return
  const p=read(s)
  active.add(s);p.starts++
  if(ready.delete(s))p.replays++
  write(s,p)
 }
 function finish(raw){
  const s=raw.slug,g=games.find(x=>x.slug===s)
  if(!g||!Number.isFinite(raw.score)||!Number.isFinite(raw.skill))return
  begin(s);active.delete(s);ready.add(s)
  const p=read(s),at=Date.now(),d=day(at),context=clean(raw.context)||'Serbest tur'
  if(Object.hasOwn(Object.prototype,context))return
  const run={context,at,score:raw.score,unit:clean(raw.unit,24),win:!!raw.win,lower:!!raw.lower,skill:Math.round(Math.max(0,Math.min(100,raw.skill))),tip:clean(raw.tip,240),
   steps:(raw.steps||[]).slice(0,100).map(v=>clean(v,140)),metrics:Object.fromEntries(Object.entries(raw.metrics||{}).slice(0,12).map(([k,v])=>[clean(k,45),typeof v==='number'?v:clean(v,80)]))}
  if(s==='poz-kacti'&&raw.scene)run.scene=clean(raw.scene,50)
  if(Array.isArray(raw.path))run.path=raw.path.filter(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(v=>Number.isFinite(v)&&v>=0&&v<=1)).slice(0,500)
  if(/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(raw.art)&&raw.art.length<30000)run.art=raw.art
  if(run.path?.length<2)delete run.path
  if(run.path?.length&&run.path.every(([x,y])=>x===run.path[0][0]&&y===run.path[0][1]))delete run.path
  const prior=p.best[context], improved=run.win&&prior&&better(run,prior)
  p.total++;p.wins+=+run.win
  if(run.win&&(!prior||improved)){
   const {art,...best}=run
   p.best[context]=best
   if(Object.keys(p.best).length>48)delete p.best[Object.keys(p.best).sort((a,b)=>p.best[a].at-p.best[b].at)[0]]
  }
  const prev=p.runs.findLast(r=>r.context===context)
  if(prev){p.compared++;if(run.win&&(!prev.win||better(run,prev)))p.improved++}
  p.runs=[...p.runs.slice(-11),run]
  p.mastery=Math.max(p.mastery,run.skill)
  const count=p.counts[d]??={wins:0,good:0}
  if(run.win&&challenges[s]?.[1](run))count.special=1
  count.wins+=+run.win;count.good+=+(run.skill>=60)
  for(const k of Object.keys(p.counts))if(+k<d-8)delete p.counts[k]
  p.strong=(p.strong||0)+ +(run.win&&run.skill>=70)
  const awards=[true,run.win,improved,run.skill>=85,p.strong>=3]
  awards.forEach((v,i)=>{if(v&&!p.earned.includes(i))p.earned.push(i)})
  // A keepsake is tied to a real outcome. A repeat of the same approach replaces only an inferior example.
  const signature=context+'|'+(run.steps[0]||run.skill)+'|'+run.win
  const item={signature,at,icon:g.icon,name:context==='Sabit düzen'?run.score+' '+run.unit:context,detail:run.score+' '+run.unit+' · '+(run.steps.at(-1)||run.tip),art:run.art,path:run.path,skill:run.skill}
  const index=p.items.findIndex(i=>i.signature===signature)
  if(index<0&&p.items.length<12)p.items.push(item)
  else if(index>=0&&item.skill>p.items[index].skill)p.items[index]=item
  write(s,p)
  window.onKGFinish?.(s,run)
  return run
 }
 function gameUrl(g,r){
  const u=new URL(g.href,location.href)
  if(['tiny-island','tiny-hotel','two-little-friends'].includes(g.slug)){
   const id=r.context.match(/\d+/)?.[0]
   if(id)u.searchParams.set('seed',id)
  }
  if(g.slug==='bir-corap-daha')u.searchParams.set('tohum',r.context.split(' ')[1])
  if(g.slug==='poz-kacti'&&r.scene)u.searchParams.set('sahne',r.scene)
  return u.href
 }
 function shared(s){
  if(!location.hash.startsWith('#tur=')||location.hash.length>42000)return
  try{
   const r=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(location.hash.slice(5)),x=>x.charCodeAt(0))))
   if(r.slug!==s||!Number.isFinite(r.score)||!Array.isArray(r.steps)||r.steps.length>100||!r.steps.every(v=>typeof v==='string'&&v.length<=140))return
   if(!Array.isArray(r.path)||r.path.length>500||!r.path.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(v=>Number.isFinite(v)&&v>=0&&v<=1)))return
   return {context:clean(r.context),score:r.score,unit:clean(r.unit,24),steps:r.steps,path:r.path,scene:clean(r.scene,50)}
  }catch{return}
 }
 async function share(s,r,replay=false){
  const g=games.find(x=>x.slug===s)
  const text=g.name+' · '+r.context+' · '+r.score+' '+r.unit+' · Ustalık %'+r.skill
  let url=new URL("/games/two-little-friends/play/?lang=tr",'https://karacaismail.github.io');url.search=new URL(gameUrl(g,r)).search;url=url.href
  if(replay){
   const record={slug:s,context:r.context,unit:r.unit,score:r.score,steps:r.steps,scene:r.scene,path:(r.path||[]).map(pt=>pt.map(v=>+v.toFixed(3)))}
   const token=btoa(Array.from(new TextEncoder().encode(JSON.stringify(record)),v=>String.fromCharCode(v)).join(''))
   if(token.length>41000)return 'Bu tur bağlantıyla paylaşmak için çok uzun.'
   url=new URL('/games/gelisim/index.html?game='+s+'#tur='+token,'https://karacaismail.github.io').href
  }
  try{
   if(navigator.share){await navigator.share({title:g.name,text,url});return 'Paylaşıldı.'}
   await navigator.clipboard.writeText(text+' '+url);return 'Sonuç ve oyun bağlantısı kopyalandı.'
  }catch(e){return e.name==='AbortError'?'Paylaşım iptal edildi.':text+' '+url}
 }
 const kg=window.KG={games,get,begin,finish,share,shared,gameUrl,durable:true,visit(s){const p=read(s);p.visits++;write(s,p)}}
})()

;(()=>{
 const slug=document.currentScript.dataset.kg
 const html=document.documentElement
 document.addEventListener('keydown',e=>{if(e.key==='Tab')html.dataset.klavye=''},true)
 for(const event of ['pointerdown','touchstart'])document.addEventListener(event,()=>delete html.dataset.klavye,true)
 if(!slug)return
 const url='/games/gelisim/index.html?game='+slug
 const selectors={
  'tiny-hotel':'dialog','two-little-friends':'dialog','tiny-island':'dialog',
  pota:'#ayarlar',pipsworth:'.sonuc-isler',
  'gelin-duymasin':'#panel-kutu','bir-corap-daha':'#menu,#sonuc','poz-kacti':'#ayarlarPencere',
  'monster-maze-3d':'#menuEkrani .panel,#sonucEkrani .panel,#bittiEkrani .panel',
  'yarim-duvar':'#ayarlar,#sonuc',kenardan:'#menu,#sonucGovde','kor-sekmesi':'#menu,#sonuc'
 }
 function mount(){
  const data=KG.get(slug)
  for(const node of document.querySelectorAll(selectors[slug]||'#dialog')){
   if(node.tagName==='DIALOG'&&!node.open)continue
   let a=node.querySelector('.kg-link')
   if(!a){
    a=document.createElement('a')
    a.className='kg-link';a.href=url;a.lang='tr';a.dir='ltr'
    node.append(a)
   }
   if(!KG.durable){
    a.removeAttribute('href')
    const r=data.runs.at(-1)
    a.textContent='Kayıt kapalı. Bu sayfadan ayrılırsanız ilerleme kaybolur.'
    if(r){
     const details=document.createElement('details')
     const title=document.createElement('summary')
     title.textContent='Geçici turu inceleyin · '+r.score+' '+r.unit
     details.append(title)
     for(const line of [r.context,'Ustalık %'+r.skill,...Object.entries(r.metrics).map(([k,v])=>k+' · '+v),...r.steps,r.tip]){
      const row=document.createElement('p');row.textContent=line;details.append(row)
     }
     a.append(details)
    }
    continue
   }
   const text=KG.durable?'Gelişimim · %'+data.mastery:'Kayıt kapalı. Ayrılırsanız bu tur kaybolur.'
   if(a.textContent!==text)a.textContent=text
   a.title=data.daily.label
  }
 }
 document.addEventListener('DOMContentLoaded',()=>{
  KG.visit(slug)
  mount()
  for(const dlg of document.querySelectorAll('dialog')){
   new MutationObserver(mount).observe(dlg,{attributes:true,attributeFilter:['open'],childList:true})
  }
 })
 window.onKGFinish=()=>requestAnimationFrame(mount)
})()
