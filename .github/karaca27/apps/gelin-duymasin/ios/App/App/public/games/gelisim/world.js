;(()=>{
 const app=document.getElementById('app')
 const requested=new URLSearchParams(location.search).get('game')
 renderProgress(app,requested)
 const game=KG.games.find(g=>g.slug===requested)||KG.games.reduce((a,b)=>(KG.get(a.slug).runs.at(-1)?.at||0)>=(KG.get(b.slug).runs.at(-1)?.at||0)?a:b)
 const p=KG.get(game.slug),host=app.querySelector('.gp-grid section')
 if(!host)return
 const features={
  'tiny-hotel':['🛎️','🛋️','🪴','🍽️','🌟'],'two-little-friends':['🐾','🌉','🧸','🤝','✨'],'tiny-island':['🌱','🌾','🏠','🌳','🏛️'],
  'pota':['⚗️','🧪','🔮','🌀','💎'],'pipsworth':['⚀','⚁','⚂','⚃','⚅'],'gelin-duymasin':['💌','💐','🎀','🍰','💍'],
  'bir-corap-daha':['🎟️','🛂','🗺️','🧭','✈️'],'poz-kacti':['📷','🎞️','🖼️','🎨','🏛️'],'monster-maze-3d':['🛡️','⛺','🗝️','🗼','🏰'],
  'yarim-duvar':['📏','📐','🧱','🔷','🖼️'],'kenardan':['🔸','🔹','🧩','🎯','📚'],'kor-sekmesi':['🧲','⚡','🔥','⚛️','🌋']
 }
 const symbols=features[game.slug]
 if(symbols){
  const picture=document.createElement('div')
  picture.className='kg-scene'
  const shelf=document.createElement('div')
  shelf.className='kg-shelf'
  const id='karaca.vitrin.'+game.slug
  const owned=p.badges.flatMap((b,i)=>b.earned?[i]:[])
  let pin=owned[0]
  try{const saved=Number(localStorage.getItem(id));if(owned.includes(saved))pin=saved}catch{}
  const text=document.createElement('p');text.setAttribute('role','status')
  const icon=app.querySelector('.gp-hero .gp-game-icon')
  function display(){
   picture.innerHTML=kgScene(game.slug,p,pin??0)
   shelf.querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===pin)))
   if(pin!==undefined)icon.textContent=symbols[pin]
  }
  p.badges.forEach((b,i)=>{
   const button=document.createElement('button')
   button.textContent=b.earned?symbols[i]:'◇'
   button.setAttribute('aria-label',b.name+(b.earned?' simgesini seçin':' · '+b.detail))
   button.onclick=()=>{
    if(!b.earned){text.textContent=b.detail;return}
    pin=i;display()
    try{localStorage.setItem(id,String(i));text.textContent=b.name+' simgesi seçildi.'}catch{text.textContent='Simge yalnızca bu görünümde değişti.'}
   }
   shelf.append(button)
  })
  display()
  text.textContent=owned.length?'Sahnenizi süslemek için kazandığınız bir simgeyi seçin.':'Simgeleri açmak için bir hedef seçip koşulunu inceleyin.'
  host.querySelector('h2').after(picture,shelf,text)
 }
 const note=document.createElement('p')
 note.className='kg-note'
 note.textContent='İlerlemeniz bu tarayıcıda saklanır. Son 12 turu inceleyebilirsiniz.'
 if(KG.durable)app.append(note)
})()
