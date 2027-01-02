export const help='Lekeleri sürükleyerek silin. Islak zemine basanlar iz bırakır.'
const ink='#2b2b44', cream='#fff8e6', left=18, top=48, tile=54
const center=i=>[left+(i%6+.5)*tile,top+(Math.floor(i/6)+.5)*tile]

export function create({font=(size=18)=>`700 ${size}px Outfit, sans-serif`,ctx:c,finish,pulse,hint,rand}){
  const floor=Array.from({length:36},(_,i)=>({wet:0,dirt:i===0||rand()<.63?1:0}))
  const people=[
    {x:18,y:129,vx:52,vy:0,shirt:'#c64237',last:-1},
    {x:261,y:372,vx:0,vy:-66,shirt:'#424ba6',last:-1},
    {x:342,y:291,vx:-42,vy:0,shirt:'#8d376e',last:-1}
  ]
  let time=30,started=false,done=false,mop=null,marked=false
  const clean=()=>floor.filter(t=>!t.dirt).length
  const score=()=>Math.floor(100*clean()/36)
  function check(){
    if(done)return
    if(clean()===36||time<=0){
      done=true
      pulse()
      finish(score(),clean()===36?'Tüm evi temizlediniz.':(36-clean())+' kare kirli kaldı.',clean()===36)
    }
  }
  function move(x,y){
    if(!mop||done)return
    const dx=x-mop.x,dy=y-mop.y
    const distance=dx*dx+dy*dy
    floor.forEach((t,i)=>{
      const [u,v]=center(i)
      const s=distance?Math.max(0,Math.min(1,((u-mop.x)*dx+(v-mop.y)*dy)/distance)):0
      if(Math.hypot(u-mop.x-dx*s,v-mop.y-dy*s)<32){
        t.dirt=0
        t.wet=3.5
      }
    })
    mop={x,y}
    check()
  }
  function down(x,y){
    if(done||x<left||x>342||y<top||y>372)return
    started=true
    mop={x,y}
    move(x,y)
  }
  function up(){mop=null}
  function update(dt){
    if(!started||done)return
    time=Math.max(0,time-dt)
    for(const t of floor)t.wet=Math.max(0,t.wet-dt)
    for(const p of people){
      p.x+=dt*p.vx
      p.y+=dt*p.vy
      if(p.x<left||p.x>342){p.vx*=-1;p.x=Math.max(left,Math.min(342,p.x))}
      if(p.y<top||p.y>372){p.vy*=-1;p.y=Math.max(top,Math.min(372,p.y))}
      const cell=Math.min(5,Math.floor((p.y-top)/tile))*6+Math.min(5,Math.floor((p.x-left)/tile))
      if(p.last===cell)continue
      p.last=cell
      if(floor[cell].wet){
        floor[cell].dirt=2
        if(!marked){hint('Ayak izi kaldı. Kişi geçince tekrar silin.');marked=true}
      }
    }
    check()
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
    box(0,0,360,420,ink)
    label('Temiz  '+clean()+' / 36',76,23,cream,17)
    box(155,19,182,8,'#626383',4)
    if(time>0)box(155,19,182*time/30,8,'#8de6da',4)
    box(11,41,338,338,'#975832',6)
    floor.forEach(({wet,dirt},i)=>{
      const [x,y]=center(i)
      box(x-26,y-26,52,52,wet?'#94dddb':(i+Math.floor(i/6))%2?'#f1d29a':'#ffe6b7',3)
      if(wet){
        line(x-17,y+18,x-17+34*wet/3.5,y+18,'#176c83',3)
        line(x-16,y-7,x-7,y-16,cream,3)
        dot(x+14,y+3,4,cream)
      }
      if(dirt===1){
        dot(x,y,14,'#905126',10)
        dot(x-10,y+6,10,'#905126',6)
        dot(x+13,y-8,6,'#905126')
        dot(x-14,y-14,4,'#905126')
        dot(x+3,y+1,7,'#6d3d21',4)
      }else if(dirt===2){
        for(const k of [-1,1]){
          dot(x+9*k,y+4*k-4,6,ink,8)
          dot(x+9*k,y+4*k+9,5,ink,4)
        }
      }
    })
    for(const p of people){
      const {x,y,vx,vy,shirt}=p
      dot(x,y+6,19,'#421e224d',16)
      c.save()
      c.translate(x,y)
      c.rotate(Math.atan2(vy,vx))
      for(const k of [-1,1]){
        dot(9+Math.sin(time*14)*k*5,k*9,8,ink,5)
        dot(3,k*18,5,'#be7147')
      }
      dot(0,0,12,shirt,19)
      dot(3,0,12,'#ffc794')
      dot(-2,0,11,'#4e3027',13)
      for(const k of [-1,1])line(19,k*4,24,0,ink,3)
      c.restore()
    }
    if(mop){
      const {x,y}=mop
      for(let j=-4;j<=4;j++)line(x+j*5,y-3,x+j*6,y+11,cream,6)
      box(x-24,y-9,48,11,'#146e76',4)
      line(x,y-7,x+23,y-61,ink,7)
      line(x,y-7,x+23,y-61,'#f1b33c',4)
    }
    label('Islak karedeki çizgi bitince zemin kurur.',180,399,cream,15)
  }
  return {down,move,up,cancel:up,update,draw,dispose(){},status:()=>[score(),Math.ceil(time)+' sn']}
}
