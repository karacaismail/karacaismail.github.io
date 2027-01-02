export const help='Altın kuşu sürükleyin. Beyaz kuşların yanında durup sürüyü toplayın.'

const ink='#193754', snow='#f9ffff', gold='#ffd049', sea='#5dbbc2'
const bird=(x,y)=>({x,y,vx:0,vy:0})
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value))
export function create({font=(size=18)=>`700 ${size}px Outfit, sans-serif`,ctx:c,pulse,hint,finish}){
  const flock=[bird(108,210),bird(84,180),bird(84,240)]
  const lead=flock[0]
  const loose=[[255,200],[243,119],[312,71],[74,77],[124,98],
    [48,300],[89,353],[208,292],[284,350],[305,277]].map(([x,y])=>bird(x,y))
  let tx=lead.x,ty=lead.y, time=50, started=false, tight=true, score=0, warned=false
  function move(x,y){
    tx=clamp(x,22,338)
    ty=clamp(y,33,388)
    started=true
  }
  function stop(){tx=lead.x; ty=lead.y}
  function update(dt){
    if(!started) return
    time-=dt
    if(time<=0) return finish(score,'Süre doldu. Sürüde '+flock.length+' kuş var.',false)
    for(const [i,p] of flock.entries()){
      const x=i?lead.x:tx, y=i?lead.y:ty
      const power=i?20:52
      let ax=(x-p.x)*power, ay=(y-p.y)*power
      if(i){
        for(const other of flock){
          if(p===other) continue
          const dx=p.x-other.x,dy=p.y-other.y,d=Math.hypot(dx,dy)||1
          const push=Math.max(0,39-d)*90/d
          ax+=dx*push
          ay+=dy*push
        }
      }
      const drag=i?6:11
      p.vx+=(ax-drag*p.vx)*dt
      p.vy+=(ay-drag*p.vy)*dt
      const step=dt*Math.min(1,(i?190:235)/(Math.hypot(p.vx,p.vy)||1))
      p.x=clamp(p.x+step*p.vx,16,344)
      p.y=clamp(p.y+step*p.vy,18,402)
    }
    tight=flock.every(p=>Math.hypot(p.x-lead.x,p.y-lead.y)<57+flock.length*2)
    for(let i=loose.length-1;i>=0;i--){
      const p=loose[i]
      p.x+=Math.cos(time*1.7+i)*dt*13
      p.y+=Math.sin(time*1.4-i)*dt*11
      if(Math.hypot(p.x-lead.x,p.y-lead.y)>46) continue
      if(!tight){
        if(!warned) hint('Sürü dağıldı. Toparlanana kadar bekleyin.')
        warned=true
        continue
      }
      warned=false
      flock.push(...loose.splice(i,1))
      score+=flock.length*5
      pulse()
      if(!loose.length) return finish(score,'Bütün güvercinleri topladınız!',true)
    }
  }

  function rect(x,y,w,h,color) {
    c.fillStyle=color
    c.fillRect(x,y,w,h)
  }
  function dot(x,y,r,color) {
    c.fillStyle=color
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    c.fill()
  }
  function line(x,y,u,v,width,color) {
    c.strokeStyle=color
    c.lineWidth=width
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(u,v)
    c.stroke()
  }
  function label(text,x,y,color) {
    c.font=font()
    c.textAlign='center'
    c.fillStyle=color
    c.fillText(text,x,y)
  }

  function roof(x,y,w,h,tile){
    rect(x+10,y+12,w,h,'#233c5755')
    rect(x,y,w,h,'#a3524b')
    rect(x+2,y+2,w-4,h/2,tile)
    for(let i=6;i<w;i+=8){
      rect(x+i,y,2,h,'#80354755')
      rect(x+i-2,y,2,h/2,'#ffecb944')
    }
    rect(x,y+h/2,w,5,tile)
    rect(x+18,y+12,14,16,'#a26554')
    rect(x+16,y+10,18,10,'#f8c491')
    rect(x+20,y+12,10,5,ink)
  }
  function pigeon(p,index,color){
    c.save()
    c.translate(p.x,p.y)
    c.rotate(Math.atan2(p.vx,70-p.vy))
    const span=14+(started?Math.sin(time*11+index)*4:1)
    dot(3,6,9,'#17355555')
    for(const side of [-1,1]){
      line(side*3,-1,side*span,6,10,ink)
      line(side*3,-1,side*span,6,6,color)
      line(side*3,5,side*5,14,5,ink)
    }
    dot(0,0,9,ink)
    dot(0,0,7,color)
    rect(-2,-17,4,6,gold)
    dot(0,-9,7,ink)
    dot(0,-9,5,color)
    dot(2,-11,1.5,ink)
    c.restore()
  }
  function draw(){
    rect(0,0,360,420,sea)
    for(let i=0;i<70;i++) rect(i*73%360,i*97%420,9+i%22,2,'#91d5cf')
    rect(0,131,360,148,'#e1ba91')
    rect(0,152,360,103,'#b49a88')
    for(let i=0;i<18;i++) rect(i*23,160,1,88,'#84665855')
    roof(-12,10,141,96,'#db8762')
    roof(218,-20,168,139,'#e19562')
    roof(55,307,127,148,'#dc875a')
    roof(236,304,137,123,'#d5805f')
    for(const [x,y] of [[43,137],[326,156],[205,338],[30,354],[146,39]]){
      dot(x+6,y+6,25,'#38555b88')
      dot(x,y,25,'#357e6f')
      dot(x-4,y-8,17,'#74ae79')
      dot(x+9,y-7,10,'#94bf72')
    }
    if(tight) dot(lead.x,lead.y,46,'#fff7b444')
    loose.forEach((p,i)=>pigeon(p,i,snow))
    for(let i=flock.length-1;i>=0;i--) pigeon(flock[i],i,i?'#84cbea':gold)
    rect(81,384,198,36,ink)
    label(tight?'Sürü bir arada':'Yavaşlayın',180,408,snow)
  }
  return {draw,update,down:move,move,up:move,cancel:stop,dispose:stop,
    status:()=>[score,Math.ceil(time)+' sn · '+loose.length+' kaldı']}
}
