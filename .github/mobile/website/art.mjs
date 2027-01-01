// Each illustration uses a shared ink, soft cast shadow and flecks of light.
const cream='#fff8dc', peach='#ff8363', ink='#25293f', green='#53cb95', blue='#5a8bf4', yellow='#ffca47'
const box=(x,y,w,h,fill=cream,r=6)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`
const dot=(x,y,r,fill=cream)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
const path=(d,fill='none')=>`<path d="${d}" fill="${fill}"/>`
const face=(x,y)=>dot(x-17,y,2,ink)+dot(x+17,y,2,ink)+path(`M${x-6} ${y+4}q6 8 12 0`)
const row=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('')
// One panel and one colour per series game, in the order of catalog.mjs:
// Tiny Hotel, Two Little Friends, Tiny Island.
const panels=[
  box(54,48,92,97,peach)+box(48,37,104,17,yellow)+row(6,i=>box(64+i%3*26,64+Math.floor(i/3)*26,19,18))+box(86,117,28,28,blue),
  dot(67,100,43,peach)+face(67,96)+dot(133,86,42,green)+face(133,82),
  path('M33 133Q90 81 167 133Q102 161 33 133Z',yellow)+path('M91 120Q115 89 101 60L113 57Q135 93 107 120Z',peach)+
  path('M107 57Q68 20 51 66L96 59Q57 65 68 90L109 60Q155 96 155 87Q155 65 120 56L162 56Q140 18 112 49Q88 9 76 33Z',green)
]
export const colors=['#ffcbda','#b6efdb','#a1e2f6']
// draw() frames any panel markup. Extra catalog games pass their own shapes.
export function art(i){return draw(panels[i])}
export function draw(panel){
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 180" aria-hidden="true">
  <ellipse cx="100" cy="148" rx="68" ry="7" fill="${ink}" opacity=".13"/>
  <g fill="white"><path d="M22 48q10-2 10-15 1 13 11 15-10 2-11 15 0-13-10-15M153 27q9-2 9-12 0 10 9 12-9 2-9 12 0-10-9-12M162 115q10-1 10-15 1 14 11 15-10 1-11 15 0-14-10-15"/></g>
  <g stroke="${ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${panel}</g></svg>`
}
