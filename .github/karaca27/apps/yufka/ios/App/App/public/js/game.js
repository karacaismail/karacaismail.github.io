export const help='Hamuru ortadan dışa doğru açın. Kesik çizgiye ulaşınca yön değiştirin.'
const ink='#4a271d', cream='#fff1cc'
const cx=180,cy=210, target=137, limit=165, sectors=32, turn=Math.PI*2
const angle=i=>i*turn/sectors
const pos=(a,r)=>[cx+r*Math.cos(a),cy+r*Math.sin(a)]

export function create({font=(size=18)=>`700 ${size}px Outfit, sans-serif`,ctx:c,finish,pulse,hint}){
  let radii=Array(sectors).fill(75)
  let pin=null, strokes=0, torn=-1, done=false
  const score=()=>Math.floor(100*radii.reduce((s,r)=>s+Math.min(1,(r-75)/(target-75)),0)/sectors)
  function down(x,y){
    if(done)return
    const a=Math.atan2(y-cy,x-cx)
    const r=Math.hypot(y-cy,x-cx)
    if(r>radii[Math.round(a*sectors/turn+sectors)%sectors]+12){
      hint('Oklavayı hamurun üstünden başlatın.')
      return
    }
    pin={r,x,y,a,old:[...radii],pressed:false}
  }
  function move(x,y){
    if(!pin||done)return
    const a=Math.atan2(y-cy,x-cx)
    const r=Math.min(170,Math.hypot(y-cy,x-cx))
    const travel=Math.max(0,r-pin.r)
    Object.assign(pin,{r,x,y,a})
    if(!travel)return
    pin.pressed=true
    // Pressure falls off across the ends of the rolling pin.
    radii=radii.map((radius,i)=>{
      const weight=Math.max(0,(Math.cos(angle(i)-a)-.72)/.28)
      return radius+travel*.2*weight
    })
    torn=radii.findIndex(v=>v>=limit)
    if(torn>=0||score()===100){
      done=true
      pin=null
      pulse()
      finish(score(),torn>=0?'Hamur yırtıldı. İnce kenarlara tekrar bastırmayın.':'Yufka siniye tam oturdu.',torn<0)
    }
  }
  function up(x,y){
    if(!pin)return
    move(x,y)
    if(!pin)return
    if(pin.pressed){
      strokes++
      if(Math.max(...radii)>139)hint('Çatlaklara dikkat edin. Kalın kenarlara geçin.')
    }else hint('Hamura dokunup kenara doğru sürükleyin.')
    pin=null
  }
  function cancel(){
    if(pin)radii=pin.old
    pin=null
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
    box(0,0,360,420,'#88482d')
    for(let i=0;i<7;i++){
      box(i*56,0,54,420,i%2?'#a66140':'#995337')
      for(let j=0;j<4;j++)line(i*56+j*12+6,25*j,i*56+j*12+3,400-j*18,'#64301d44',2)
    }
    dot(cx,cy+5,177,'#5d3126')
    dot(cx,cy,176,'#cfdbcd')
    dot(cx,cy,170,'#586b72')
    dot(cx,cy,166,'#849b9d')
    for(let i=0;i<60;i++)dot(...pos(angle(i*sectors/60),158),3,'#c7d7cc')
    c.fillStyle=cream
    c.beginPath()
    radii.forEach((r,i)=>c.lineTo(...pos(angle(i),r)))
    c.closePath()
    c.strokeStyle='#c48d52'
    c.lineWidth=7
    c.stroke()
    c.fill()
    for(let i=0;i<sectors;i++){
      const a=angle(i),r=radii[i]
      for(let j=0;j<5;j++)dot(...pos(a+j*.034,r*(.2+((i*3+j*5)%17)*.044)),1+j%3,'#ce914338')
      if(r>139){
        line(...pos(a,r-2),...pos(a+.028,r-11),'#9d3622',3)
        line(...pos(a+.028,r-11),...pos(a-.01,r-18),'#9d3622',3)
      }
      line(...pos(a-.06,target),...pos(a+.06,target),r>=target?'#227043':'#392729',4)
    }
    if(torn>=0)dot(...pos(angle(torn),128),12,'#586b72',18)
    if(!done){
      const p=pin??{x:cx,y:cy,a:-Math.PI/2}
      c.save()
      c.translate(p.x,p.y)
      c.rotate(p.a+Math.PI/2)
      box(-79,-5,158,10,ink,5)
      box(-53,-13,106,28,ink,9)
      box(-51,-12,102,24,'#c37a3c',8)
      box(-49,-9,98,6,'#f3bb75',3)
      for(const x of [-43,41])box(x,-12,3,24,'#824729')
      c.restore()
    }
    box(0,0,360,33,ink)
    box(0,386,360,34,ink)
    label('Açılan kısım  %'+score(),cx,17,cream,18)
    label('Kesik çizgi hedefi, çatlaklar riski gösterir.',cx,402,cream,15)
  }
  return {down,move,up,cancel,draw,update(){},dispose(){},status:()=>[score(),strokes+' hamle']}
}
