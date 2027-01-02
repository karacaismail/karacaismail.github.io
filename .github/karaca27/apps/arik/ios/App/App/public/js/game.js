export const help='Kaynağın altındaki çukurları kazın. Üç günde beş fidanı sulayın.'
const ink='#362023', cream='#fff4d5', blue='#127898'
const at=(row,i)=>[180+60*i-30*row,55+68*row]
const demand=[6,4,4,4,6]
const matrix=value=>Array.from({length:5},(_,row)=>Array(row+1).fill(value))

// A fork apportions available water in proportion to the widths of its outlets.
export function route(width){
  const water=matrix(0)
  water[0][0]=24
  for(let row=0;row<4;row++)water[row].forEach((amount,i)=>{
    const exits=width[row+1]
    const total=exits[i]+exits[i+1]
    if(total)for(const j of [i,i+1])water[row+1][j]+=amount*exits[j]/total
  })
  return water
}

export function create({font=(size=18)=>`700 ${size}px Outfit, sans-serif`,ctx:c,finish,hint,pulse}){
  const width=matrix(0)
  width[0][0]=1
  width[4].fill(1)
  let water=route(width), remaining=6, day=1, score=0, flow=0, running=false
  const harvest=()=>water[4].reduce((sum,v,i)=>sum+Math.min(v,demand[i]),0)
  function down(x,y){
    if(running)return
    if(y>=364&&x>=22&&x<=338){
      if(!harvest()){hint('Önce kaynaktan bir fidana yol açın.');return}
      running=true
      flow=0
      return
    }
    for(let row=1;row<=3;row++)for(let i=0;i<=row;i++){
      const [u,v]=at(row,i)
      if(Math.hypot(u-x,v-y)>29)continue
      if(width[row][i]){
        width[row][i]=0
        remaining++
      }else if(remaining){
        width[row][i]=1
        remaining--
      }else{
        hint('Bir arığa dokunup kapatarak yer açın.')
        return
      }
      water=route(width)
      return
    }
    hint('Fidanın altındaki sayılar gelen suyu ve ihtiyacı gösterir.')
  }
  function update(dt){
    if(!running||day>3)return
    flow+=dt*3.8
    if(flow<5)return
    score+=Math.round(harvest())
    pulse()
    if(++day>3){
      finish(score,'Fidanlar 72 ölçü suyun '+score+' ölçüsünü kullandı.',score>=54)
      return
    }
    for(let r=1;r<=3;r++)water[r].forEach((amount,i)=>{
      if(amount>0)width[r][i]++
    })
    water=route(width)
    running=false
    hint('Su geçen yollar genişledi. Çatallarda daha çok su çekerler.')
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
    box(0,0,360,420,'#ecc582')
    for(let i=0;i<80;i++)dot((71*i)%360,(83*i)%360,2+i%4,'#a868393b',2)
    label(Math.min(day,3)+'. gün',55,38)
    label(remaining+' kazı',305,38)
    for(let row=1;row<=4;row++)for(let i=0;i<=row;i++){
      const [x,y]=at(row,i)
      for(const j of [i-1,i]){
        if(j<0||j>=row)continue
        const [u,v]=at(row-1,j)
        const open=width[row][i]&&width[row-1][j]
        const radius=6+width[row][i]*4
        line(x,y,u,v,open?'#805031':'#b88248',open?radius+5:2)
        if(open&&water[row-1][j]){
          const amount=running?Math.max(0,Math.min(1,flow-row+1)):1
          line(u,v,u+(x-u)*amount,v+(y-v)*amount,blue,radius)
          const t=running?amount:.5
          dot(u+(x-u)*t,v+(y-v)*t,2,cream,4)
        }
      }
    }
    for(let r=0;r<=3;r++)width[r].forEach((w,i)=>{
      const [x,y]=at(r,i)
      const wet=water[r][i]&&(!running||flow>=r)
      dot(x,y+3,23,'#895432')
      dot(x,y,22,w?wet?blue:'#57342b':cream)
      if(!w)label('+',x,y,ink,23)
      else{
        label(Math.round(water[r][i]),x,y-2,cream,18)
        if(r)for(let k=0;k<w;k++)dot(x+(k-(w-1)/2)*7,y+12,2,cream)
      }
    })
    demand.forEach((want,i)=>{
      const [x,y]=at(4,i)
      const full=water[4][i]>=want
      dot(x,y-4,23,'#854d34',9)
      line(x,y-5,x,y-27,'#285432',4)
      dot(x-10,y-19,10,'#467326',6)
      dot(x+10,y-26,11,'#31633a',7)
      if(full){
        for(let a=0;a<6;a++)dot(x+7*Math.sin(a),y-37+7*Math.cos(a),5,cream)
        dot(x,y-37,5,'#df6a20')
      }
      box(x-28,y+4,56,26,full?'#275738':cream,9)
      label(Math.round(water[4][i])+'/'+want,x,y+17,full?cream:ink)
    })
    box(22,364,316,48,ink,15)
    label(running?'Su akıyor…':'Sulayın  ·  +'+Math.round(harvest())+' puan',180,388,cream,19)
  }
  return {down,draw,update,move(){},up(){},cancel(){},dispose(){},
    status:()=>[score,Math.min(day,3)+'. gün / 3']}
}
