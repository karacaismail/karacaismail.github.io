// Each illustration uses a shared ink, soft cast shadow and flecks of light.
const cream='#fff8dc', peach='#ff8363', ink='#25293f', green='#53cb95', blue='#5a8bf4', yellow='#ffca47'
const box=(x,y,w,h,fill=cream,r=6)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`
const dot=(x,y,r,fill=cream)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
const path=(d,fill='none')=>`<path d="${d}" fill="${fill}"/>`
const face=(x,y)=>dot(x-17,y,2,ink)+dot(x+17,y,2,ink)+path(`M${x-6} ${y+4}q6 8 12 0`)
const row=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('')
const panels=[
  box(47,76,106,65,yellow)+box(61,90,35,51)+box(106,94,34,27,blue)+
  row(6,i=>path(`M${52+16*i} 47h16l${(i-2)*4} 26q0 20 -20 0Z`,i%2?cream:peach)),
  box(79,44,42,37,peach)+box(42,62,116,76,yellow,14)+box(61,62,11,76,peach)+box(128,62,11,76,peach)+face(100,97),
  dot(78,84,38,peach)+dot(122,84,38,blue)+dot(100,114,34,yellow)+face(100,114),
  path('M60 131l54-78 32 28-34 61z',blue)+box(48,85,109,52,yellow,23)+dot(63,58,18)+dot(95,35,10)+face(102,111),
  path('M100 106V70Q61 85 51 41Q88 34 100 70Q102 27 144 32Q142 72 100 70',green)+
  path('M58 90h84l-12 55H70Z',peach)+box(51,78,98,20,yellow)+face(100,117),
  path('M123 109l36 30',ink)+path('M121 119l28 28q14 6 14-13l-30-28z',peach)+dot(88,80,48,yellow)+dot(88,80,36)+face(88,79),
  box(54,48,92,97,peach)+box(48,37,104,17,yellow)+row(6,i=>box(64+i%3*26,64+Math.floor(i/3)*26,19,18))+box(86,117,28,28,blue),
  dot(58,57,23,yellow)+dot(142,57,23,yellow)+dot(100,94,55,yellow)+dot(100,112,23)+face(100,95)+path('M107 48l19 17m-11-15-6 7m13 0-6 7'),
  dot(67,100,43,peach)+face(67,96)+dot(133,86,42,green)+face(133,82),
  row(3,i=>box([52,43,58][i],111-36*i,94,36,[blue,yellow,peach][i])+row(3,j=>box([64,55,70][i]+27*j,121-36*i,14,16))),
  path('M33 133Q90 81 167 133Q102 161 33 133Z',yellow)+path('M91 120Q115 89 101 60L113 57Q135 93 107 120Z',peach)+
  path('M107 57Q68 20 51 66L96 59Q57 65 68 90L109 60Q155 96 155 87Q155 65 120 56L162 56Q140 18 112 49Q88 9 76 33Z',green),
  path('M76 120L48 152M124 120L152 152')+box(52,36,96,98,blue,22)+box(63,58,74,40)+dot(77,115,8,yellow)+dot(123,115,8,yellow)+path('M89 47h22')
]
export const colors=['#ffc9ac','#c3d6ff','#ebd1ff','#a2ecde','#ccef9a','#ffdf8d','#ffcbda','#c7d7ff','#b6efdb','#ffe197','#a1e2f6','#efc4f6']
export function art(i){
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 180" aria-hidden="true">
  <ellipse cx="100" cy="148" rx="68" ry="7" fill="${ink}" opacity=".13"/>
  <g fill="white"><path d="M22 48q10-2 10-15 1 13 11 15-10 2-11 15 0-13-10-15M153 27q9-2 9-12 0 10 9 12-9 2-9 12 0-10-9-12M162 115q10-1 10-15 1 14 11 15-10 1-11 15 0-14-10-15"/></g>
  <g stroke="${ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${panels[i]}</g></svg>`
}
