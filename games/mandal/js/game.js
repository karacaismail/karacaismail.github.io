export const help='Alt ipi aşağı çekip bırakın. Üstteki dört mandala çamaşır asın.'
const ink='#473047',white='#fff9da',colors=['#e04455','#00877b','#6c50ab','#c15316']
const pegs=[54,138,222,306], height=108
export function create({ctx,finish,pulse,hint}) {
  const hung=new Map()
  let shots=7,aim,flight,done=false

  function disc(x,y,r,color) {
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fill()
  }
  function line(color,w,...points) {
    ctx.strokeStyle=color
    ctx.lineWidth=w
    ctx.lineCap='round'
    ctx.beginPath()
    for(let i=0;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1])
    ctx.stroke()
  }
  function box(x,y,w,h,color) {
    ctx.fillStyle=color
    ctx.fillRect(x,y,w,h)
  }
  function sky(top,bottom) {
    const gradient=ctx.createLinearGradient(0,0,0,420)
    gradient.addColorStop(0,top)
    gradient.addColorStop(1,bottom)
    box(0,0,360,420,gradient)
  }

  function aimAt(x,y) {
    if(flight||done) return
    // A tap on the upper part of the scene provides a one-point alternative.
    aim=y<280?{x:180-(x-180)/6,y:408}:{x:Math.min(295,Math.max(65,x)),y:Math.min(415,Math.max(300,y))}
  }
  function release(x,y) {
    if(!aim) return
    aimAt(x,y)
    if(aim.y>310) flight={...aim,t:0}
    else hint('İpi biraz daha aşağı çekin.')
    aim=null
  }
  function point(p,t) {
    return {x:p.x+(180-p.x)*6.8*t,y:p.y-(p.y-300)*6.8*t+440*t*t}
  }
  function update(dt) {
    if(!flight||done) return
    const before=point(flight,flight.t)
    flight.t+=dt
    const {x,y}=point(flight,flight.t)
    const peg=before.y<height&&y>=height?pegs.find(p=>Math.abs(p-x)<34&&!hung.has(p)):null
    if(!peg&&y<=460&&x>=-32&&x<=392) return
    if(peg) {
      hung.set(peg,colors[hung.size])
      pulse()
    }
    shots--
    flight=null
    done=hung.size===4||!shots
    if(done) finish(hung.size,hung.size===4?'Tüm çamaşırlar güneşte!':'Atışlar bitti.',hung.size===4)
    else hint(peg?'Asıldı! Boş bir mandal seçin.':'Düşerken boş mandala değsin.')
  }
  function shirt(x,y,color,angle=0) {
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    for(const [w,c] of [[17,ink],[12,color]]) line(c,w,-24,14,-13,4,13,4,24,14)
    box(-18,1,36,43,ink)
    box(-15,1,30,40,color)
    box(-15,24,30,6,white)
    disc(0,0,8,ink)
    disc(0,-2,7,white)
    ctx.restore()
  }
  function draw() {
    sky('#67cdeb','#fff5d5')
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6
      line('#ffe275',4,284+34*Math.cos(a),50+34*Math.sin(a),284+42*Math.cos(a),50+42*Math.sin(a))
    }
    disc(284,50,27,'#ffd140')
    for(const [x,y] of [[64,52],[204,181]]) {
      disc(x,y,21,white)
      disc(x+24,y+6,15,white)
      disc(x-22,y+7,14,white)
      box(x-22,y,46,21,white)
    }
    for(let i=0;i<7;i++) {
      const x=i*58,y=234+(i*29)%50
      box(x,y,57,195,i%2?'#eaa676':'#fed49b')
      box(x,y,57,7,'#c5755f')
      for(let j=0;j<4;j++) box(x+8+j%2*24,y+18+32*Math.floor(j/2),14,20,'#957875')
    }
    box(0,324,360,96,'#80b671')
    for(let i=0;i<25;i++) disc(i*81%360,342+i*13%82,3,white)
    for(const x of [12,348]) {
      box(x-7,71,14,325,'#92543f')
      box(x-6,71,5,325,'#c68253')
    }
    line(ink,4,12,height,348,height)
    for(const p of pegs) {
      if(hung.has(p)) shirt(p,height,hung.get(p))
      else {
        ctx.setLineDash([4,6])
        line('#395d73',2,p-25,height+11,p-25,height+50,p+25,height+50,p+25,height+11)
        ctx.setLineDash([])
      }
      line(ink,12,p-2,96,p+2,118)
      line('#ffba42',7,p-2,96,p+2,118)
      disc(p,105,3,ink)
    }
    const p=aim??{x:180,y:300}
    line(ink,5,12,300,p.x,p.y,348,300)
    if(aim) for(let i=1;i<34;i++) {
      const q=point(aim,i*.05)
      if(q.y>420||q.x<0||q.x>360) break
      disc(q.x,q.y,3.2,ink)
      disc(q.x,q.y,1.5,white)
    }
    const q=flight?point(flight,flight.t):p
    if(hung.size<4) shirt(q.x,q.y-24,colors[hung.size],flight?Math.sin(flight.t*6)*.5:0)
    if(!aim&&!flight) line(ink,4,168,352,180,365,192,352)
  }
  return {draw,update,down:aimAt,move:aimAt,up:release,cancel(){aim=null},status:()=>[hung.size,shots+' atış']}
}
