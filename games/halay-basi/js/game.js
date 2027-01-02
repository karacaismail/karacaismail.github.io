export const help='Mendili sürükleyin. Konukları halaya katın, masalardan kaçının.'

const dark='#34233c', cream='#fff7d2', gold='#ffc656', teal='#57f2c9', red='#ef3857'
const tables=[[180,108],[105,320],[275,290]]
const guests=[[264,210],[62,84],[308,358],[70,228],[244,54],[174,344],[290,124],[50,370]]
const person=(x,y)=>({x,y,vx:0,vy:0})
export function create({font=(size=18)=>`700 ${size}px Outfit, sans-serif`,ctx:c,pulse,finish,hint}){
  const chain=[person(152,210),person(122,210),person(92,210)]
  const lead=chain[0]
  let tx=lead.x, ty=lead.y, time=45, started=false, count=0, crash=false
  function move(x,y){
    tx=Math.min(341,Math.max(19,x))
    ty=Math.min(391,Math.max(32,y))
    started=true
  }
  function stop(){tx=lead.x; ty=lead.y}
  const score=()=>count*(count+1)*5
  function update(dt){
    if(!started) return
    time-=dt
    const scale=Math.min(10,(152+count*5)/(Math.hypot(tx-lead.x,ty-lead.y)||1))
    lead.x+=(tx-lead.x)*scale*dt
    lead.y+=(ty-lead.y)*scale*dt
    for(let i=1;i<chain.length;i++){
      const p=chain[i], prev=chain[i-1]
      const dx=prev.x-p.x, dy=prev.y-p.y, d=Math.hypot(dx,dy)||1
      // Elleri bağlı iki dansçı arasında esnek bir bağ.
      const force=(d-29)*160/d
      p.vx+=(dx*force-8*p.vx)*dt
      p.vy+=(dy*force-8*p.vy)*dt
      p.x+=dt*p.vx
      p.y+=dt*p.vy
      const length=Math.hypot(p.x-prev.x,p.y-prev.y)
      if(length>36){
        p.x=prev.x+(p.x-prev.x)*36/length
        p.y=prev.y+(p.y-prev.y)*36/length
      }
      p.x=Math.min(347,Math.max(13,p.x))
      p.y=Math.min(397,Math.max(19,p.y))
    }
    crash=tables.some(([x,y])=>chain.some(p=>Math.hypot(p.x-x,p.y-y)<40))
    if(crash) return finish(score(),'Halay baklava masasına çarptı.',false)
    if(time<=0) return finish(score(),'Düğün bitti. Halaya '+count+' kişi katıldı.',false)
    const [x,y]=guests[count]
    if(Math.hypot(lead.x-x,lead.y-y)<26){
      count++
      pulse()
      if(count===guests.length) return finish(score(),'Bütün konuklar halayda!',true)
      const last=chain.at(-1), before=chain.at(-2)
      chain.push(person(last.x+(last.x-before.x)*0.45,last.y+(last.y-before.y)*0.45))
      hint('Bir kişi daha katıldı. Kuyruğa dikkat edin.')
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

  function dancer(x,y,i){
    const lift=started?Math.sin(time*10+i)*3:0
    dot(x,y+14,9,'#30173766')
    for(const side of [-1,1]) line(x+side*4,y,x+side*6,y+14+side*lift,5,dark)
    dot(x,y,11,dark)
    dot(x,y,9,i<0?teal:[red,gold,'#86abe7',cream][i%4])
    rect(x-8,y+3,16,3,dark)
    dot(x,y-11,10,dark)
    dot(x,y-9,7,'#f8bc8a')
    dot(x-3,y-10,1.3,dark)
    dot(x+3,y-10,1.3,dark)
  }
  function draw(){
    rect(0,0,360,420,'#80506a')
    for(let row=0;row<14;row++){
      for(let col=0;col<7;col++){
        const x=col*64-(row%2)*32,y=row*32
        rect(x+1,y+1,62,30,(row+col)%2?'#935871':'#88546f')
        rect(x+8,y+13,42,2,'#9b6681')
      }
    }
    for(const y of [0,404]){
      rect(0,y,360,16,dark)
      for(let x=10;x<360;x+=20) dot(x,y+8,4,x%40===10?gold:cream)
    }
    for(const [x,y] of tables){
      dot(x,y+6,32,dark)
      dot(x,y,32,red)
      dot(x,y,28,cream)
      dot(x,y,23,dark)
      for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){
        rect(x+12*i-5,y+12*j-5,10,10,gold)
        dot(x+12*i,y+12*j,2.5,'#628731')
      }
    }
    if(count<guests.length){
      const [x,y]=guests[count]
      dot(x,y,25,dark)
      dot(x,y,22,cream)
      dancer(x,y,-1)
      label('+',x+18,y-10,dark)
    }
    chain.forEach((p,i)=>{
      if(!i) return
      const prev=chain[i-1]
      line(prev.x,prev.y,p.x,p.y,7,dark)
      line(prev.x,prev.y,p.x,p.y,4,cream)
    })
    for(let i=chain.length-1;i>=0;i--) dancer(chain[i].x,chain[i].y,i)
    line(lead.x+7,lead.y,lead.x+17,lead.y-18,5,cream)
    rect(lead.x+12,lead.y-25,13,16,red)
    rect(lead.x+12,lead.y-14,13,3,cream)
  }
  return {draw,update,down:move,move,up:move,cancel:stop,dispose:stop,
    status:()=>[score(),crash?'Masaya çarptı':Math.ceil(time)+' sn · '+chain.length+' kişi']}
}
