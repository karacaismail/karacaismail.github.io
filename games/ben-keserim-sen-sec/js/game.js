export const help='Çitleri kaydırın. En düşük mutluluk puanını yükseltip paylaşın.'
const ink='#302529', cream='#fff4d5', step=54, left=18, top=64
const names=['Ada','Efe','Suna']
const soil=['#a6c85c','#f4be5c','#89cdb2']
const produce=['Elma','Üzüm','Armut']

export function create({font=(size=18)=>`700 ${size}px Outfit, sans-serif`,ctx:c,finish,hint,pulse,rand}){
  const fruit=Array.from({length:24},(_,i)=>i%3)
  for(let i=fruit.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1))
    ;[fruit[i],fruit[j]]=[fruit[j],fruit[i]]
  }
  const fences=Array.from({length:4},()=>[2,4])
  let selected=null, elapsed=0, sharing=false, shown=0
  function forecast(){
    const scores=[[0,0,0],[0,0,0],[0,0,0]]
    fruit.forEach((value,i)=>{
      const [a,b]=fences[Math.floor(i/6)]
      const part=i%6<a?0:i%6<b?1:2
      scores[part].forEach((_,person)=>scores[part][person]+=person===value?3:1)
    })
    const available=[0,1,2]
    return names.map((_,person)=>{
      const part=available.reduce((best,p)=>scores[p][person]>scores[best][person]?p:best)
      available.splice(available.indexOf(part),1)
      return {part,score:scores[part][person]}
    })
  }
  const points=()=>Math.min(...forecast().map(p=>p.score))
  function move(x){
    if(!selected)return
    const {row,side}=selected
    const pair=fences[row]
    const cell=Math.round((x-left)/step)
    pair[side]=side?Math.max(4,Math.min(5,cell)):Math.max(1,Math.min(3,cell))
  }
  function down(x,y){
    if(sharing)return
    if(y>=360&&y<=412&&x>=32&&x<=328){
      sharing=true
      selected=null
      return
    }
    const row=Math.floor((y-top)/step)
    if(!fences[row]){
      hint('Her kardeş sevdiği meyveden 3, diğerlerinden 1 puan alır.')
      return
    }
    const pair=fences[row]
    const side=Number((x-left)/step>(pair[0]+pair[1])/2)
    selected={row,side,old:pair[side]}
    move(x)
  }
  function update(dt){
    if(!sharing||shown===4)return
    elapsed+=dt
    if(elapsed>shown*.5){
      shown++
      if(shown<=3)pulse()
      else finish(points(),names.map((n,i)=>n+' '+forecast()[i].score).join(' · '),points()>0)
    }
  }
  
  function box(x,y,w,h,color,r=0){
    c.fillStyle=color
    c.beginPath()
    c.roundRect(x,y,w,h,r)
    c.fill()
  }
  function dot(x,y,r,color,ry=r){
    c.fillStyle=color
    c.beginPath()
    c.ellipse(x,y,r,ry,0,0,2*Math.PI)
    c.fill()
  }
  function line(x,y,u,v,color,width){
    c.lineCap='round'
    c.strokeStyle=color
    c.lineWidth=width
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(u,v)
    c.stroke()
  }
  function label(value,x,y,color=ink,size=16){
    c.textAlign='center'
    c.textBaseline='middle'
    c.font=font(size)
    c.fillStyle=color
    c.fillText(value,x,y)
  }
  function crop(x,y,id){
    dot(x+1,y+13,17,'#482b2750',5)
    line(x,y-6,x+3,y-17,ink,3)
    dot(x-5,y-14,7,'#245d35',4)
    if(id===1){
      for(let j=0;j<3;j++)for(let k=0;k<3-j;k++){
        const u=x+9*(k-1)+4.5*j,v=y-5+8*j
        dot(u,v,6,'#51315e')
        dot(u-1,v-2,3,'#b67dd3')
      }
    }else{
      const color=id?'#ffeb68':'#c43539'
      dot(x,y+5,13,color,11)
      if(id)dot(x,y-4,8,color,9)
      else for(const i of [-6,6])dot(x+i,y,8,color)
      dot(x-5,y,2,cream,4)
    }
  }
  function rail(x,y,u,v){
    line(x+1,y+2,u+1,v+2,'#633921',9)
    line(x,y,u,v,cream,5)
  }
  function draw(){
    box(0,0,360,420,'#213d33')
    label('Sevilen meyve  +3     •     Diğerleri  +1',180,18,cream)
    const picks=forecast()
    for(let i=0;i<3;i++){
      const x=60+i*120
      const bounds=[0,...fences[0],6]
      label(String.fromCharCode(65+i),left+step*(bounds[i]+bounds[i+1])/2,46,cream)
      const active=i<shown
      box(x-55,294,110,58,active?'#ffe293':cream,10)
      label(names[i]+' · '+produce[i],x,310,ink,14)
      label(String.fromCharCode(65+picks[i].part)+'   '+picks[i].score+' puan',x,333,ink,16)
    }
    box(12,58,336,228,'#88562b',8)
    fruit.forEach((id,i)=>{
      const row=Math.floor(i/6),col=i%6
      const x=left+step*col,y=top+step*row
      const [a,b]=fences[row]
      box(x,y,step,step,soil[col<a?0:col<b?1:2])
      for(let j=0;j<5;j++)line(x+5,y+5+10*j,x+49,y+5+10*j,'#4a2f1722',3)
      crop(x+27,y+26,id)
    })
    fences.forEach((pair,row)=>pair.forEach((col,side)=>{
      const x=left+col*step,y=top+row*step
      if(row)rail(left+step*fences[row-1][side],y,x,y)
      rail(x,y,x,y+step)
      dot(x,y+27,13,ink)
      label('↔',x,y+26,cream,18)
    }))
    box(32,360,296,52,'#ffdb78',16)
    label(sharing?(shown>=3?'Paylaşıldı':names[shown]+' seçiyor…'):'Paylaşın  ·  '+points()+' puan',180,386,ink,19)
  }
  return {down,move,up(){selected=null},cancel(){
    if(selected)fences[selected.row][selected.side]=selected.old
    selected=null
  },draw,update,status:()=>[points(),sharing?'Paylaşılıyor':'En düşük pay'],dispose(){}}
}
