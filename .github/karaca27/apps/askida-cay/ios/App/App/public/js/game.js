export const help='Askıyı yavaşça sürükleyin. Okun altında durup çayla boşu değiştirin.'

const ink='#362333', cream='#fff2ca', copper='#d98252', mint='#68f3cf', red='#b62e26'
const rope=117, counters=[59,180,301], route=[1,2,0,2,1,0]
export function create({font=(size=18)=>`700 ${size}px Outfit, sans-serif`,ctx:c,pulse,finish,hint}){
  let x=60, target=x, speed=0, angle=0, omega=0, delivered=0
  let time=48, started=false, fill=1, steady=0, score=0, spilled=0
  const tray=()=>x+rope*Math.sin(angle)
  function move(px){
    started=true
    target=Math.min(314,Math.max(46,px))
  }
  function stop(){target=x}
  function update(dt){
    if(!started) return
    time-=dt
    if(time<=0) return finish(score,'Süre doldu. '+delivered+' boş bardak topladınız.',false)
    const desired=Math.min(155,Math.max(-155,(target-x)*6))
    const acceleration=(desired-speed)*10
    x+=(speed+=acceleration*dt)*dt
    // Askı noktasının yatay ivmesi, sarkaç üzerinde ek tork oluşturur.
    omega-=dt*(1320*Math.sin(angle)/rope+acceleration*Math.cos(angle)/rope+3.1*omega)
    angle+=omega*dt
    if(Math.abs(angle)>0.21){
      fill=Math.max(0,fill-dt*3*(Math.abs(angle)-0.21))
      if(!spilled) hint('Çay dökülüyor. Daha yavaş taşıyın.')
      spilled=1
    }
    if(fill<=0) return finish(score,'Çayın tamamı döküldü.',false)
    const aligned=Math.abs(tray()-counters[route[delivered]])<24
    steady=aligned && Math.abs(angle)<0.085 && Math.abs(omega)<0.28 && Math.abs(speed)<18?steady+dt:0
    if(steady>=0.55){
      score+=Math.ceil(fill*100)
      delivered++
      pulse()
      if(delivered===route.length) return finish(score,'Altı çay verdiniz ve boşları topladınız.',true)
      steady=0
      fill=1
      spilled=0
      hint('Boş bardağı aldınız. Sıradaki oka gidin.')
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

  function glass(px,py,level){
    c.save()
    c.translate(px,py)
    rect(-17,-2,34,4,cream)
    c.beginPath()
    c.moveTo(-12,-35)
    c.bezierCurveTo(-3,-16,-15,-12,-9,-3)
    c.lineTo(9,-3)
    c.bezierCurveTo(15,-12,3,-16,12,-35)
    c.closePath()
    c.fillStyle='#ffefd7bb'
    c.fill()
    c.strokeStyle=cream
    c.lineWidth=2
    c.stroke()
    c.clip()
    rect(-12,-3-29*level,24,29*level,red)
    rect(-7,-28,3,14,'#ffffffaa')
    c.restore()
  }
  function draw(){
    const px=tray(), py=120+rope*Math.cos(angle)
    rect(0,0,360,420,'#255655')
    for(let i=0;i<9;i++){
      rect(i*42,0,3,330,'#214649')
      for(let j=0;j<8;j++){
        rect(i*42,j*42,42,2,'#214649')
        dot(i*42+22,j*42+21,5,'#30645f')
      }
    }
    for(let i=0;i<3;i++){
      const left=counters[i]-50
      rect(left,18,100,70,ink)
      rect(left+6,24,88,57,'#eeaa70')
      dot(left+60,47,18,cream)
      for(let j=0;j<6;j++) rect(left+7+j*14,57+j*7%16,14,24-j*7%16,'#97585a')
      rect(left+46,21,6,64,ink)
    }
    rect(0,96,360,10,copper)
    rect(0,106,360,5,ink)
    rect(0,338,360,82,ink)
    counters.forEach((v,i)=>{
      const active=route[delivered]===i
      rect(v-52,331,104,75,'#874733')
      for(let j=0;j<6;j++) rect(v-47+j*17,346,5,60,'#a9593a')
      rect(v-56,329,112,12,active?mint:copper)
      glass(v,327,route[delivered-1]===i?1:0)
      if(active){
        line(v,254,v,281,6,mint)
        for(const d of [-1,1]) line(v,281,v+12*d,269,6,mint)
        rect(v-45,357,90,30,ink)
        label('Servis',v,378,cream)
        rect(v-45,389,90*Math.min(steady/0.55,1),6,mint)
      }
    })
    c.save()
    c.translate(px,py)
    c.rotate(-angle)
    for(const sign of [-1,1]) line(0,-rope,sign*44,0,4,copper)
    glass(-19,-5,fill)
    if(delivered) glass(19,-5,0)
    rect(-48,-5,96,10,copper)
    rect(-46,-5,92,3,cream)
    c.restore()
    dot(x,111,19,ink)
    dot(x,111,14,copper)
    dot(x,111,8,ink)
    if(Math.abs(angle)>0.21){
      for(let i=0;i<4;i++) dot(px-Math.sign(angle)*(29+i*4),py-19+i*12,4,'#ff815e')
    }
  }
  return {draw,update,down:move,move,up:move,cancel:stop,dispose:stop,
    status:()=>[score,Math.ceil(time)+' sn · '+delivered+'/6']}
}
