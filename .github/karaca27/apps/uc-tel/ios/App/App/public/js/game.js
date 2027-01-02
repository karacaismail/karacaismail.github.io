export const help='İki teli sırayla gerin. Son oku iki telden sektirip hedefi vurun.'
const ink='#14203d', gold='#ffcf59', white='#f6fbff', wires=['#5af1e4','#ff83b7']
const target={x:304,y:150}
const origins=[108,308,208]

function path(index,x,y,lines) {
  let a=26,b=origins[index]
  const points=[{x:a,y:b}]
  if(index<2) {
    const end=b+(y-b)*308/Math.max(60,x-a)
    return {points:[...points,{x:334,y:Math.max(b-78,Math.min(b+78,end))}]}
  }
  let angle=Math.atan2(y-b,Math.max(24,x-a))
  const hits=new Set()
  for(let i=0;i<450;i++) {
    const u=a+3*Math.cos(angle),v=b+3*Math.sin(angle)
    for(const [j,l] of lines.entries()) {
      const dist=(x,y)=>y-origins[j]-(x-26)*l
      if(u>=26&&u<=334&&dist(a,b)*dist(u,v)<=0&&Math.abs(dist(a,b))>1e-6) {
        const f=dist(a,b)/(dist(a,b)-dist(u,v))
        a+=(u-a)*f
        b+=(v-b)*f
        angle=2*Math.atan(l)-angle
        hits.add(j)
        points.push({x:a,y:b})
        break
      }
    }
    a+=3*Math.cos(angle)
    b+=3*Math.sin(angle)
    if(hits.size===2&&Math.hypot(a-target.x,b-target.y)<29) {
      points.push({x:a,y:b})
      return {points,won:true,hits:hits.size}
    }
    if(a<0||a>360||b<0||b>420) break
  }
  points.push({x:a,y:b})
  return {points,hits:hits.size}
}

export function create({ctx,finish,pulse,hint}) {
  const lines=[]
  let flight,done=false,score=0,aim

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
    if(!flight&&!done) aim=path(lines.length,x,y,lines)
  }
  function release(x,y) {
    if(!aim) return
    aimAt(x,y)
    flight={...aim,i:1,...aim.points[0]}
    aim=null
  }
  function update(dt) {
    if(!flight||done) return
    const f=flight, p=f.points[f.i]
    const distance=Math.hypot(p.x-f.x,p.y-f.y)
    const t=Math.min(1,dt*430/(distance||.001))
    f.x+=(p.x-f.x)*t
    f.y+=(p.y-f.y)*t
    if(t<1) return
    pulse()
    if(++f.i<f.points.length) return
    if(lines.length<2) {
      lines.push((f.y-origins[lines.length])/308)
      hint(lines.length===1?'Alt teli gerin.':'İki tele de değecek bir yol seçin.')
      flight=null
    } else {
      done=true
      score=f.won?100:f.hits*20
      finish(score,f.won?'İki sekme, tam isabet!':f.hits<2?'Ok iki tele de değmedi.':'Ok hedefi ıskaladı.',!!f.won)
    }
  }
  function draw() {
    sky('#100e31','#34436b')
    for(let i=0;i<64;i++) disc(i*113%360,i*i*47%420,i%5===0?1.6:.8,'#faf6ff90')
    disc(282,48,30,'#f9ebce')
    disc(271,38,28,'#171637')
    for(let i=0;i<10;i++) {
      const x=i*42-6,y=340+(i*29)%50
      box(x,y,38,100,ink)
      for(let j=0;j<4;j++) box(x+6+13*(j%2),y+9+15*Math.floor(j/2),5,7,'#ffc77277')
    }
    for(const [i,r] of [28,22,15,8].entries()) disc(target.x,target.y,r,[white,'#d63763',white,'#d63763'][i])
    for(let i=0;i<2;i++) {
      const b=origins[i],y=b+308*(lines[i]??0)
      ctx.setLineDash(lines[i]==null?[4,9]:[])
      line(lines[i]==null?'#ffffff66':wires[i],3,26,b,334,y)
      ctx.setLineDash([])
      disc(26,b,9,wires[i])
      disc(334,y,7,wires[i])
      disc(26,b,4,ink)
    }
    const idx=lines.length
    const preview=aim??path(idx,idx===2?90:334,idx===2?100:origins[idx],lines)
    if(!flight) {
      ctx.setLineDash([3,8])
      line(gold,3,...preview.points.flatMap(p=>[p.x,p.y]))
      ctx.setLineDash([])
      for(const p of preview.points.slice(1,-1)) disc(p.x,p.y,5,gold)
    } else line(gold,3,...flight.points.slice(0,flight.i).flatMap(p=>[p.x,p.y]),flight.x,flight.y)
    const p=flight??preview.points[0]
    const next=flight?flight.points[flight.i]??p:preview.points[1]
    ctx.save()
    ctx.translate(p.x,p.y)
    ctx.rotate(Math.atan2(next.y-p.y,next.x-p.x))
    line(gold,4,-18,0,16,0)
    line(white,4,7,-6,16,0,7,6)
    line(gold,3,-18,-5,-12,0,-18,5)
    ctx.restore()
  }
  return {draw,update,down:aimAt,move:aimAt,up:release,cancel(){aim=null},status:()=>[score,(done?0:3-lines.length)+' ok']}
}
