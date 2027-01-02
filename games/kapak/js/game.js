export const help='Sarı kapağın yönünü seçip bırakın. Dört kapağı yıldızlı yüze çevirin.'
const ink='#15282b',white='#fffae2',gold='#ffd352',back='#375166'
const radius=22, palette=[gold,'#cf344b','#1169b6','#b3267b','#168263']
const star=Array.from({length:10},(_,i)=>{
  const a=i*Math.PI/5,r=i%2?5:12
  return [r*Math.sin(a),r*Math.cos(a)]
})

function models(T,canvas,caps) {
  if(!T||!canvas) return
  let renderer
  const assets=new Set()
  function dispose() {
    assets.forEach(a=>a.dispose())
    renderer?.clear()
    renderer?.dispose()
  }
  try {
    renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
    renderer.setSize(720,840,false)
    const scene=new T.Scene(),camera=new T.OrthographicCamera(0,360,420,0,.1,500)
    camera.position.z=200
    const light=new T.DirectionalLight(white,2.1)
    light.position.set(-80,120,165)
    scene.add(light,new T.AmbientLight(0xffffff,1.65))
    const outline=new T.Shape()
    for(let i=0;i<42;i++) {
      const a=i*Math.PI/21,r=i%2?20:22
      outline[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))
    }
    outline.closePath()
    const rim=new T.ExtrudeGeometry(outline,{depth:7,bevelSize:.6,bevelThickness:1,bevelSegments:2})
    const badge=new T.Shape()
    for(const [i,p] of star.entries()) badge[i?'lineTo':'moveTo'](...p)
    badge.closePath()
    const groups=caps.map(c=>{
      const g=new T.Group()
      function part(shape,color,z) {
        const mat=new T.MeshStandardMaterial({color,metalness:.25,roughness:.5})
        assets.add(shape)
        assets.add(mat)
        const mesh=new T.Mesh(shape,mat)
        mesh.position.z=z
        g.add(mesh)
      }
      part(rim,c.color,-3.5)
      part(new T.TorusGeometry(16,1,6,40),white,4.6)
      part(new T.ShapeGeometry(badge),c===caps[0]?ink:white,4.7)
      const underside=new T.CircleGeometry(17,40)
      underside.rotateY(Math.PI)
      part(underside,back,-4.7)
      part(new T.TorusGeometry(16,1.3,6,40),'#b6c8c9',-5)
      scene.add(g)
      return g
    })
    return {
      draw() {
        groups.forEach((g,i)=>{
          const c=caps[i]
          g.position.set(c.x,420-c.y+12*Math.sin(c.spin*Math.PI),35)
          g.rotation.x=(c.up?0:Math.PI)+c.spin*Math.PI+.17
          g.rotation.z=c.angle
        })
        renderer.render(scene,camera)
      },dispose
    }
  } catch {
    dispose()
  }
}

export function create({ctx,finish,pulse,hint,THREE,glCanvas}) {
  const caps=[[180,349],[88,105],[272,105],[117,218],[243,218]].map(([x,y],i)=>({
    x,y,vx:0,vy:0,up:!i,color:palette[i],angle:0,spin:0
  }))
  const cue=caps[0],view=models(THREE,glCanvas,caps)
  let shots=10,aim,moving=false,done=false
  const score=()=>caps.slice(1).filter(c=>c.up).length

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
    if(moving||done) return
    const d=Math.hypot(x-cue.x,y-cue.y)
    aim={dx:(x-cue.x)/(d||1),dy:(y-cue.y)/(d||1),speed:d<10?0:Math.min(850,260+2*d)}
  }
  function release(x,y) {
    if(!aim) return
    aimAt(x,y)
    if(aim.speed) {
      cue.vx=aim.speed*aim.dx
      cue.vy=aim.speed*aim.dy
      shots--
      moving=true
    }
    aim=null
  }
  function collide(a,b) {
    const d=Math.hypot(b.x-a.x,b.y-a.y)
    if(!d||d>=radius*2) return
    const nx=(b.x-a.x)/d,ny=(b.y-a.y)/d
    const overlap=radius-d/2
    a.x-=nx*overlap
    a.y-=ny*overlap
    b.x+=nx*overlap
    b.y+=ny*overlap
    const impact=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny
    if(impact<=0) return
    const impulse=.89*impact
    a.vx-=impulse*nx
    a.vy-=impulse*ny
    b.vx+=impulse*nx
    b.vy+=impulse*ny
    if(impact>40) {
      for(const c of [a,b]) if(c!==cue&&!c.spin) {
        c.up=!c.up
        c.spin=1
      }
      pulse()
    }
  }
  function update(dt) {
    if(!moving||done) return
    for(let i=0;i<caps.length;i++) {
      const c=caps[i]
      c.spin=Math.max(0,c.spin-3.5*dt)
      c.x+=dt*c.vx
      c.y+=dt*c.vy
      c.angle+=dt*c.vx*.008
      if(c.x<34||c.x>326) c.vx*=-.72
      if(c.y<34||c.y>386) c.vy*=-.72
      c.x=Math.max(34,Math.min(326,c.x))
      c.y=Math.max(34,Math.min(386,c.y))
      const drag=Math.exp(-1.6*dt)
      c.vx*=drag
      c.vy*=drag
      for(let j=0;j<i;j++) collide(caps[j],c)
    }
    moving=caps.some(c=>c.spin||Math.hypot(c.vx,c.vy)>9)
    if(!moving) {
      for(const c of caps) c.vx=c.vy=0
      done=!shots||score()===4
      if(done) finish(score(),score()===4?'Dört yıldız da yukarıda!':'Fiske hakkınız bitti.',score()===4)
      else hint('Yıldızlı kapaklara çarparsanız geri dönerler.')
    }
  }
  function paint(c) {
    ctx.save()
    ctx.translate(c.x,c.y-12*Math.sin(c.spin*Math.PI))
    const face=Math.cos(Math.PI*c.spin)*(c.up?1:-1)>0
    ctx.scale(1,.2+.8*Math.abs(Math.cos(c.spin*Math.PI)))
    ctx.rotate(-c.angle)
    for(let i=0;i<21;i++) {
      ctx.rotate(Math.PI*2/21)
      disc(0,-19,3,c.color)
    }
    disc(0,0,19,c.color)
    disc(0,0,17,white)
    disc(0,0,15,face?c.color:back)
    if(face) {
      ctx.beginPath()
      for(const [x,y] of star) ctx.lineTo(x,-y)
      ctx.fillStyle=c===cue?ink:white
      ctx.fill()
    }
    ctx.restore()
  }
  function draw() {
    sky('#aa663d','#6d3e2e')
    box(10,10,340,400,ink)
    box(13,13,334,394,'#16706a')
    for(let i=0;i<180;i++) box(16+i*137%325,16+i*i*31%385,3,1,'#ffffff25')
    ctx.setLineDash([6,9])
    line('#ffffff4a',2,14,210,346,210)
    ctx.setLineDash([])
    disc(180,210,54,'#ffffff4a')
    disc(180,210,51,'#16706a')
    for(const x of [6,354]) for(const y of [6,414]) disc(x,y,3,'#e0b583')
    if(!moving) {
      disc(cue.x,cue.y,28,gold)
      disc(cue.x,cue.y,26,ink)
    }
    if(aim) for(let d=36;d<aim.speed/1.6;d+=12) {
      const x=cue.x+d*aim.dx,y=cue.y+d*aim.dy
      if(x<34||x>326||y<34||y>386||caps.slice(1).some(c=>Math.hypot(x-c.x,y-c.y)<44)) break
      disc(x,y,3,white)
    }
    for(const c of caps) {
      disc(c.x+2,c.y+4,22,'#061b2b66')
      if(!view) paint(c)
    }
    view?.draw()
  }
  return {draw,update,down:aimAt,move:aimAt,up:release,cancel(){aim=null},status:()=>[score(),shots+' fiske'],dispose(){view?.dispose()}}
}
