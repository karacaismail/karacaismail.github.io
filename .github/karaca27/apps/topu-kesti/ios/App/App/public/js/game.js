export const help='Basılı tutup nişan alın. Camları kırmadan beş kutuyu devirin.'
const ink='#36273c',white='#fff7e2',red='#c63336',unit=' top'
export function create({ctx,finish,pulse,hint}) {
  let shots=7
  const windows=[], cans=[]
  for(let i=0;i<9;i++) {
    const x=70+i%3*110,y=78+Math.floor(i/3)*99
    if(i%2===0) cans.push({x,y})
    else windows.push({x,y})
  }
  const score=()=>5-cans.length
  const wind=()=>[0,-27,20,-21,29,-18,0,23][shots]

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

  function resolve({x,y}) {
    const broken=windows.find(p=>Math.abs(p.x-x)<41&&Math.abs(p.y-y)<44)
    const hit=cans.findIndex(p=>Math.hypot(p.x-x,p.y-y)<27)
    if(hit>=0) {
      pulse()
      cans.splice(hit,1)
    }
    if(broken) broken.crack=true
    ended=!!broken||shots===0||!cans.length
    if(ended) finish(score(),broken?'Cam kırıldı.':!cans.length?'Tüm kutular indi!':'Toplar bitti.',!broken&&!cans.length)
    else hint(hit>=0?'Kutu düştü! Rüzgâr değişti.':'Top boşa gitti. Kesik çizgiyi izleyin.')
  }
  function scene() {
    sky('#9bdaed','#ffe0aa')
    box(11,28,338,314,'#efa769')
    box(11,28,338,13,'#c37753')
    for(let i=0;i<42;i++) box(16+i*41%299,41+i*37%278,29,8,'#bc59312e')
    for(let x=8;x<350;x+=22) {
      box(x,15,22,12,red)
      disc(x+11,26,11,x%44===8?'#d34837':'#a23536')
    }
    for(const {x,y,crack} of windows) {
      box(x-36,y-39,72,81,ink)
      box(x-32,y-35,64,70,'#4185a8')
      line('#91cfe2',7,x-24,y-6,x-5,y-25)
      line('#91cfe2',3,x+8,y+28,x+24,y+12)
      box(x-2,y-35,4,70,white)
      box(x-32,y-3,64,5,white)
      box(x-40,y+37,80,7,white)
      if(crack) for(let i=0;i<7;i++) line(ink,2,x,y,x+12*Math.cos(i),y+9*Math.sin(i),x+27*Math.cos(i+.3),y+32*Math.sin(i+.3))
    }
    for(let i=0;i<9;i+=2) {
      const x=70+i%3*110,y=78+Math.floor(i/3)*99
      box(x-32,y+21,64,10,'#7f4540')
      box(x-35,y+19,70,6,white)
    }
    for(const {x,y} of cans) {
      box(x-15,y-20,30,39,red)
      box(x-15,y-20,6,39,'#9b2530')
      for(const dy of [-21,15]) box(x-16,y+dy,32,5,white)
      disc(x,y,11,white)
      disc(x,y,7,red)
      disc(x,y,3,white)
    }
    box(0,335,360,85,'#775764')
    box(0,335,360,10,'#d7b99b')
    line(white,3,46,403,46,356)
    const w=wind()
    line('#ffba47',10,46,361,46+w,365)
    line(white,4,46+w*.55,359,46+w*.55,367)
    box(0,409,360,3,'#ecb584')
  }
  function projectile() {
    disc(0,0,31,ink)
    disc(0,0,28,white)
    disc(0,0,10,ink)
    for(let i=0;i<5;i++) {
      ctx.rotate(Math.PI*2/5)
      line(ink,2,0,0,0,25)
      disc(0,24,7,ink)
    }
  }

  let aim, flight, ended=false
  function aimAt(x,y) {
    if(!flight&&!ended) aim={x,y}
  }
  function release(x,y) {
    if(!aim) return
    aimAt(x,y)
    flight={...aim,t:0}
    aim=null
  }
  // t = 1 when the projectile reaches the plane of the targets.
  function point({x,y},t) {
    return {x:180+(x-180)*t+wind()*t*t,y:370+(y-370)*t-142*t*(1-t)}
  }
  function update(dt) {
    if(!flight||ended) return
    flight.t=Math.min(1,flight.t+dt/.78)
    if(flight.t<1) return
    const p=point(flight,1)
    flight=null
    shots--
    resolve(p)
  }
  function draw() {
    scene()
    if(aim) {
      for(let i=1;i<13;i++) {
        const {x,y}=point(aim,i/13)
        disc(x,y,3.8,ink)
        disc(x,y,2,white)
      }
      const p=point(aim,1)
      for(const d of [-1,1]) {
        line(ink,4,p.x+8*d,p.y,p.x+20*d,p.y)
        line(ink,4,p.x,p.y+8*d,p.x,p.y+20*d)
        line(white,2,p.x+8*d,p.y,p.x+20*d,p.y)
        line(white,2,p.x,p.y+8*d,p.x,p.y+20*d)
      }
    }
    const p=flight?point(flight,flight.t):{x:180,y:370}
    ctx.save()
    ctx.translate(p.x,p.y)
    const scale=1-.56*(flight?.t??0)
    ctx.scale(scale,scale)
    ctx.rotate((flight?.t??0)*8)
    projectile()
    ctx.restore()
  }
  return {draw,update,down:aimAt,move:aimAt,up:release,cancel(){aim=null},status:()=>[score(),shots+unit]}
}
