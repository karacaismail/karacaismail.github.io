export const help='Delikten geçip yemleri yiyin. Gerekirse baloncukta küçülüp çıkın.'
const ink='#092c42', cream='#fff8dc', gate=22, top=292, bottom=320
const bubble={x:60,y:230}
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

export function create({font=(size=18)=>`700 ${size}px Outfit, sans-serif`,ctx:c,finish,pulse,hint}){
  const fish={x:180,y:365,r:14}
  const food=[[180,169],[180,85],[62,84],[100,143],[280,90],[303,200],[243,227]]
    .map(([x,y])=>({x,y,eaten:false}))
  let goal=null,time=26,score=0,done=false,blocked=false
  function move(x,y){
    if(done)return
    goal={x,y}
  }
  function collides(x,y,r){
    for(const [a,b] of [[0,180-gate],[180+gate,360]]){
      const dx=x-clamp(x,a,b)
      const dy=y-clamp(y,top,bottom)
      if(dx*dx+dy*dy<r*r)return true
    }
    return false
  }
  function update(dt){
    if(done||!goal)return
    time=Math.max(0,time-dt)
    const r=fish.r
    const scale=Math.min(1,dt*(204-2*r)/Math.max(.001,dist(goal,fish)))
    const x=clamp(fish.x+(goal.x-fish.x)*scale,r,360-r)
    const y=clamp(fish.y+(goal.y-fish.y)*scale,40+r,420-r)
    if(!collides(x,fish.y,r))fish.x=x
    if(!collides(fish.x,y,r))fish.y=y
    else if(r>gate&&!blocked&&goal.y>top){
      blocked=true
      hint('Geçide sığmıyorsunuz. Soldaki baloncuğa gidin.')
    }
    for(const item of food){
      if(!item.eaten&&dist(fish,item)<fish.r+10){
        item.eaten=true
        score+=10+fish.r-14
        fish.r+=6
        fish.x=clamp(fish.x,fish.r,360-fish.r)
        fish.y=clamp(fish.y,40+fish.r,top-fish.r)
        pulse()
      }
    }
    if(fish.r>14&&dist(fish,bubble)<32){
      fish.r=14
      blocked=false
      time=Math.max(0,time-2)
      pulse()
      hint('Küçüldünüz. Geçide dönebilirsiniz.')
    }
    if(!time){
      done=true
      score=0
      finish(0,'Süre doldu. Puan için yemle birlikte çıkın.',false)
    }else if(score&&fish.y>=bottom+fish.r){
      done=true
      finish(score,food.filter(f=>f.eaten).length+' yemle geçitten çıktınız.',score>0)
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
  function draw(){
    box(0,0,360,420,'#105773')
    for(let i=0;i<36;i++){
      const x=(i*89)%360,y=40+(i*137)%380
      dot(x,y,3+i%6,'#21728d')
      dot(x-2,y-2,1.5,'#87d8d9')
    }
    for(const x of [15,345,31,325]){
      for(let j=0;j<4;j++)line(x,top,x+14*Math.sin(x+j),top-22-9*j,'#3b9880',6)
    }
    for(const start of [0,202]){
      box(start,top,158,bottom-top,ink,4)
      for(let i=0;i<4;i++){
        box(start+i*39+2,top+2,37,22,'#bb7951',5)
        box(start+i*39+3,top+2,35,6,'#f3bf80',3)
      }
    }
    box(210,top,106,bottom-top,cream,6)
    label('Geçit 44',263,306,ink,14)
    label(score?'Çıkış':'Giriş',83,366,cream,19)
    for(const k of [-1,1])line(180,score?381:349,180+k*10,365,cream,4)
    for(const {x,y,eaten} of food){
      if(eaten)continue
      dot(x,y,15,'#fdac363b')
      dot(x,y,10,'#ffc347')
      dot(x+2,y,6,'#ca552c')
      dot(x-3,y-4,3,cream)
    }
    dot(60,230,31,'#70e1e3')
    dot(60,230,28,ink)
    dot(49,212,5,cream,3)
    label('−2 sn',60,231,cream,15)
    label('Küçülün',60,272,cream)
    const {x,y,r}=fish
    if(goal){
      dot(goal.x,goal.y,6,cream)
      dot(goal.x,goal.y,4,ink)
    }
    dot(x,y+3,r,ink)
    dot(x,y,r,'#f59063')
    dot(x,y-r*.25,r*.87,'#ffb476',r*.68)
    for(const k of [-1,1]){
      dot(x+k*r*.38,y-r*.18,r*.31,cream)
      dot(x+k*r*.38,y-r*.13,r*.17,ink)
      dot(x+k*r*.63,y+r*.25,r*.14,'#dc574c',r*.08)
    }
    dot(x,y+r*.34,r*.17,ink,r*.12)
    box(0,0,360,40,ink)
    label('Çap '+r*2+' / 44',64,20,cream)
    label(r>gate?'Önce küçülün':'Sığıyorsunuz',250,20,r>gate?'#ffc483':cream)
  }
  return {down:move,move,up(){},cancel(){if(goal)goal={...fish}},update,draw,dispose(){},
    status:()=>[score,Math.ceil(time)+' sn']}
}
