export const help='Sağa kaydırıp bırakın. Yolcuyu işaretli kapıya yakın indirin.'

const ink='#213347', gold='#ffc548', cream='#fff4d8', mint='#68ffd8'
const start=58, brake=280, stops=[236,155,287,194,263]
export function create({font=(size=18)=>`700 ${size}px Outfit, sans-serif`,ctx:c,finish,pulse,hint}){
  let x=start, speed=0, trip=0, score=0, from=null, aim=0, walk=0, gain=0
  const destination=()=>stops[trip%stops.length]
  function down(px){
    if(speed || walk) return
    from=px
    aim=0
  }
  function move(px){
    if(from!==null) aim=Math.max(0,Math.min(250,px-from))
  }
  function cancel(){from=null; aim=0}
  function up(px){
    if(from===null) return
    move(px)
    if(aim<8) hint('Sağa doğru daha uzun kaydırın.')
    else speed=Math.sqrt(2*brake*aim)
    cancel()
  }
  function update(dt){
    if(speed>0){
      const next=Math.max(0,speed-brake*dt)
      x+=(speed+next)*dt/2
      speed=next
      if(!speed){
        walk=0.001
        const miss=Math.abs(destination()-x)
        gain=Math.max(0,100-Math.round(miss*1.6))
        score+=gain
        if(miss<12) pulse()
        hint(miss<12?'Tam kapının önü!':x<destination()?'Biraz erken durdunuz.':'Kapıyı geçtiniz.')
      }
    } else if(walk){
      walk+=dt/(0.85+Math.abs(destination()-x)/190)
      if(walk>=1){
        walk=1
        if(trip===stops.length-1) return finish(score,'Beş yolcu da evine ulaştı.',true)
        trip++
        walk=0
        x=start
      }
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

  function draw(){
    const target=destination()
    rect(0,0,360,420,'#a1dee5')
    dot(285,36,26,cream)
    for(let i=0;i<8;i++){
      const left=i*48-8, top=18+i*47%48
      rect(left,top,46,87,'#749eaf')
      for(let j=0;j<3;j++) rect(left+6+j*13,top+9,7,18,'#578496')
    }
    for(let i=0;i<4;i++){
      const left=i*94-6, top=59+i%2*14
      rect(left,top,92,140,['#ba564b','#dd9165','#31969a','#bb6747'][i])
      rect(left-2,top,96,7,ink)
      for(let j=0;j<3;j++){
        rect(left+8+j*27,top+16,20,36,cream)
        rect(left+11+j*27,top+19,14,30,ink)
        rect(left+11+j*27,top+23,14,2,'#759dad')
      }
      rect(left+6,142,78,42,'#814b47')
      for(let j=0;j<7;j++) rect(left+5+j*12,135,12,13,j%2?cream:'#e5494e')
    }
    rect(0,184,360,60,'#e1c4a0')
    for(let i=0;i<10;i++) rect(i*40,185,2,57,'#c7a687')
    rect(0,244,360,176,'#435263')
    for(let i=0;i<10;i++) rect(i*40,244,39,9,i%2?gold:cream)
    rect(target-23,121,46,65,mint)
    rect(target-18,126,36,59,ink)
    dot(target+10,156,3,gold)
    rect(target-30,87,60,31,ink)
    label('Ev',target,109,mint)
    for(let i=0;i<5;i++) rect(target-4,193+i*12,8,7,ink)
    for(let i=0;i<8;i++) rect(i*50,345,29,5,cream)
    const left=x-52
    rect(left,269,95,58,ink)
    rect(left+3,263,85,58,gold)
    rect(left+87,283,8,32,gold)
    for(let i=0;i<4;i++){
      rect(left+8+i*20,270,16,21,ink)
      rect(left+10+i*20,272,12,6,'#69cdd7')
    }
    rect(left+3,295,91,7,cream)
    rect(left+43,269,19,49,walk?ink:'#ca802f')
    rect(left+45,271,15,28,ink)
    for(const a of [18,77]){
      dot(left+a,324,12,ink)
      dot(left+a,324,6,cream)
      dot(left+a,324,3,ink)
    }
    rect(left+88,304,6,7,cream)
    if(walk){
      const t=Math.min(1,walk*1.25), px=x+(target-x)*t, py=269-t*85
      const step=Math.sin(t*30)*4
      for(const d of [-1,1]) line(px+d*3,py-12,px+d*(4+step),py,4,ink)
      rect(px-7,py-27,14,17,'#e73549')
      dot(px,py-33,9,ink)
      dot(px,py-31,7,'#efae79')
    }
    rect(0,364,360,56,ink)
    if(from!==null){
      line(start,393,start+aim,393,7,gold)
      dot(start+aim,393,9,mint)
      line(target,375,target,410,3,cream)
    } else label(walk?'+'+gain+' puan':speed?'Dolmuş yavaşlıyor':'Sağa kaydırın  →',180,399,cream)
  }
  return {down,move,up,cancel,update,draw,status:()=>[score,(5-trip)+' yolcu'],dispose:cancel}
}
