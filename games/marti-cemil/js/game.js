export const help='Basılı tutup simit atın. Puanınız en aç martının tokluğu.'
const ink='#152845',white='#fff9e8',unit=' simit',amber='#ffb434'
const seats=[[77,94],[247,62],[122,212],[281,180]]
export function create({font=(size=18)=>`700 ${size}px Outfit, sans-serif`,ctx,finish,pulse,hint,rand}) {
  let shots=10,offset=0
  const flock=[0,0,0,0]
  function formation() {
    return seats.map(([x,y],i)=>[
      x+Math.sin(offset*1.5+i)*10, y+Math.cos(offset*2+i)*6
    ])
  }
  const score=()=>Math.min(...flock)
  const wind=()=>Math.sin(offset*2+shots)*28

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
    const seat=formation().findIndex(([u,v])=>Math.hypot(u-x,v-y)<42)
    if(seat>=0) {
      flock[(seat+offset)%4]++
      pulse()
    }
    offset=(offset+1+Math.floor(rand()*3))%4
    ended=shots===0
    if(ended) finish(score(),score()===2?'Her martı en az iki simit yedi!':score()?'Bütün martılar simit yedi.':'Aç kalan martı var.',score()>0)
    else hint(seat<0?'Simit boşa gitti.':'Bir simit yedi. En küçük sayıyı bulun.')
  }
  function gull(x,y,total) {
    ctx.save()
    ctx.translate(x,y)
    if(x>180) ctx.scale(-1,1)
    line(ink,9,-45,-16,-19,-9,4,11,30,-15,49,-18)
    line('#c4d2da',6,-38,-14,-19,-9,4,11,30,-15,42,-17)
    disc(1,8,19,ink)
    disc(1,8,16,white)
    disc(15,-3,14,ink)
    disc(15,-3,12,white)
    line(amber,6,25,-1,35,2)
    disc(17,-6,3,ink)
    line('#b8cbd3',7,-4,6,-14,8,-24,3)
    ctx.restore()
    disc(x,y-38,17,total===score()?ink:'#355576')
    ctx.font=font()
    ctx.textAlign='center'
    ctx.fillStyle=white
    ctx.fillText(String(total),x,y-32)
    if(total===score()) line(amber,4,x-9,y-21,x+9,y-21)
  }
  function scene() {
    sky('#4095cf','#ffeeb3')
    disc(332,80,48,'#ffe9a8')
    for(let i=0;i<23;i++) {
      const h=14+i*23%39
      box(i*17,301-h,18,h,'#7197ae')
    }
    for(const x of [68,285]) {
      box(x-5,210,10,90,'#426889')
      box(x-10,206,20,7,'#426889')
    }
    ctx.strokeStyle='#426889'
    ctx.lineWidth=3
    ctx.beginPath()
    ctx.moveTo(-10,245)
    ctx.lineTo(68,210)
    ctx.quadraticCurveTo(180,302,285,210)
    ctx.lineTo(370,242)
    ctx.stroke()
    box(0,269,360,6,'#426889')
    box(0,298,360,122,'#18769a')
    for(let i=0;i<37;i++) box(i*83%360,306+i*31%107,8+i%6*4,2,'#90d8df')
    box(38,306,81,12,white)
    box(48,294,57,15,white)
    box(54,285,8,9,redStack)
    box(82,285,8,9,redStack)
    for(let i=0;i<6;i++) box(51+9*i,298,6,5,ink)
    line(ink,6,34,315,118,315,126,308)
    formation().forEach(([x,y],i)=>gull(x,y,flock[(i+offset)%4]))
  }
  const redStack='#d44738'
  function projectile() {
    for(let i=0;i<26;i++) {
      ctx.rotate(Math.PI/13)
      disc(0,-25,10,'#823819')
      disc(0,-24,8,i%2?'#da6825':'#e48230')
      line('#ffdf9a',2,-3,-28,0,-25)
      line('#ffdf9a',2,1,-21,4,-22)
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
