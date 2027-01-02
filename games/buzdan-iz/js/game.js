export const help='Yıldızı sürükleyin. İzinizi kesip geniş bir alanı çevreleyin.'

const ice='#85f7ff', snow='#f9ffff', purple='#9473ff', deep='#090f31'
const cross=(x,y,u,v)=>x*v-y*u
function crossing(a,b,p,q){
  const dx=b.x-a.x,dy=b.y-a.y,ex=q.x-p.x,ey=q.y-p.y
  const det=cross(dx,dy,ex,ey)
  if(Math.abs(det)<0.00001) return
  const t=cross(p.x-a.x,p.y-a.y,ex,ey)/det
  const u=cross(p.x-a.x,p.y-a.y,dx,dy)/det
  if(t>0 && t<=1 && u>=0 && u<=1) return {x:a.x+t*dx,y:a.y+t*dy}
}

function area(points){
  let sum=0
  for(let i=1;i<points.length;i++){
    const a=points[i-1], b=points[i]
    sum+=cross(a.x,a.y,b.x,b.y)
  }
  return Math.abs(sum)/2
}

export function create({font=(size=18)=>`700 ${size}px Outfit, sans-serif`,ctx:c,pulse,finish,rand}){
  const stars=Array.from({length:112},()=>[360*rand(),420*rand(),0.45+1.25*rand()])
  let x=40,y=110,vx=0,vy=0,tx=x,ty=y, trail=[{x,y}], glow=[], fade=0
  let started=false, time=45, score=0, gain=0
  function move(px,py){
    started=true
    tx=Math.min(346,Math.max(14,px))
    ty=Math.min(406,Math.max(14,py))
  }
  function stop(){tx=x;ty=y}
  function update(dt){
    if(!started) return
    time-=dt
    if(time<=0) return finish(score, 'Süre doldu. Çevrelediğiniz alanlar puana dönüştü.',score>0)
    fade=Math.max(0,fade-dt)
    const dx=180-x,dy=210-y,d=Math.hypot(dx,dy)||1
    const gravity=800000/(d*d+2000)
    const scale=Math.min(8,216/(Math.hypot(tx-x,ty-y)||1))
    vx+=((scale*(tx-x)-vx)*9+gravity*dx/d)*dt
    vy+=((scale*(ty-y)-vy)*9+gravity*dy/d)*dt
    x+=vx*dt
    y+=vy*dt
    const r=Math.hypot(x-180,y-210)
    if(r<51){
      const nx=(x-180)/r,ny=(y-210)/r
      const impulse=Math.min(0,nx*vx+ny*vy)
      vx-=1.4*impulse*nx
      vy-=1.4*impulse*ny
      x=180+nx*51
      y=210+ny*51
    }
    const a=trail.at(-1), b={x,y}
    if(Math.hypot(x-a.x,y-a.y)<3) return
    for(let i=trail.length-3;i>=0;i--){
      const cut=crossing(a,b,trail[i],trail[i+1])
      if(!cut) continue
      const loop=[cut,...trail.slice(i+1),cut]
      const size=area(loop)
      if(size>=500){
        gain=Math.round(size/100)
        score+=gain
        fade=1.3
        glow=loop
        pulse()
      }
      if(size>=500) trail=[cut]
      else trail.splice(i+1,trail.length,cut)
      break
    }
    trail.push(b)
    if(trail.length>650) trail.shift()
  }
  function dot(x,y,r,color) {
    c.fillStyle=color
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    c.fill()
  }
  function path(points){
    c.beginPath()
    for(const p of points) c.lineTo(p.x,p.y)
  }
  function draw(){
    const sky=c.createRadialGradient(202,226,40,206,222,260)
    sky.addColorStop(0,'#383282')
    sky.addColorStop(1,deep)
    c.fillStyle=sky
    c.fillRect(0,0,360,420)
    for(const [sx,sy,r] of stars) dot(sx,sy,r,r<1?purple:snow)
    c.lineWidth=1
    c.strokeStyle='#888aff55'
    for(const radius of [85,143,196]){
      c.beginPath()
      c.ellipse(180,210,radius,radius*0.83,-0.6,0,2*Math.PI)
      c.stroke()
    }
    if(fade){
      c.save()
      c.globalAlpha=Math.min(1,fade)
      path(glow)
      c.fillStyle='#56ece451'
      c.fill()
      c.strokeStyle=ice
      c.lineWidth=3
      c.stroke()
      c.restore()
    }
    const planet=c.createRadialGradient(160,186,3,179,211,45)
    planet.addColorStop(0,'#ffecb6')
    planet.addColorStop(0.65,'#ef8196')
    planet.addColorStop(1,'#72256f')
    dot(180,210,47,purple)
    dot(180,210,45,planet)
    dot(162,199,7,'#c2548066')
    dot(173,184,4,'#c2548066')
    dot(202,225,12,'#72256f44')
    c.beginPath()
    c.ellipse(180,210,68,15,-0.48,-0.5,Math.PI+0.5)
    c.strokeStyle='#ffd2aa'
    c.lineWidth=5
    c.stroke()
    path(trail)
    c.lineTo(x,y)
    c.lineJoin='round'
    c.strokeStyle='#48faff40'
    c.lineWidth=10
    c.stroke()
    c.lineWidth=3
    c.strokeStyle=ice
    c.stroke()
    dot(trail[0].x,trail[0].y,6,ice)
    dot(x,y,18,'#8beeff40')
    dot(x,y,12,ice)
    dot(x,y,8,snow)
    if(fade){
      c.fillStyle=deep
      c.fillRect(126,192,108,36)
      c.font=font()
      c.fillStyle=snow
      c.textAlign='center'
      c.fillText('+'+gain,180,216)
    }
  }
  return {draw,update,down:move,move,up:move,cancel:stop,dispose:stop,status:()=>[score,Math.ceil(time)+' sn']}
}
