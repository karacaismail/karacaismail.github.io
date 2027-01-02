(() => {
  'use strict';
  const p = {
    night: '#151b3d', dusk: '#293463', land: '#45517f', blue: '#78bffd',
    wave: '#387cbc', mint: '#71e6c6', green: '#329d85', peach: '#ffa174',
    gold: '#ffda76', pink: '#ff91bc', lilac: '#b7a0ff', white: '#fff5db',
    ink: '#10142f', rose: '#de597f', sand: '#dfa266'
  };
  const accents = [p.gold, p.mint, p.pink, p.blue, p.lilac];
  const rect = (x,y,w,h,c,r=2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const dot = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const path = (d,c,stroke='none',w=2) => `<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const line = (d,c,w) => path(d,'none',c,w);
  const group = (x,y,content,angle=0,scale=1) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${content}</g>`;
  const repeat = (count,fn) => Array.from({length:count},(_,i) => fn(i)).join('');
  const star = (x,y,c,s=1) => group(x,y,path('M0-7L2-2 6 0 2 2 0 7-2 2-6 0-2-2Z',c),0,s);
  const tree = (x,y,s=1) => group(x,y,rect(-2,-18,4,18,p.sand)+dot(0,-24,10,p.green)+dot(-3,-29,7,p.mint),0,s);
  const heart = c => path('M0 9C-24-6-6-14 0-6C6-14 24-6 0 9',c);
  const photo = (x,y,angle,c,subject) => group(x,y,rect(-24,-23,48,53,p.white)+rect(-20,-19,40,39,c)+subject,angle);
  const face = (x,c) => group(x,0,dot(-8,-8,5,c)+dot(8,-8,5,c)+dot(0,0,11,c)+dot(-4,0,1.5,p.ink)+dot(4,0,1.5,p.ink)+line('M-2 4Q0 7 2 4',p.ink,1.5));
  const peak = c => path('M-20 12L-7-6 2 5 9-4 20 12V20H-20Z',c);
  const die = (x,y,angle,c,n) => group(x,y,rect(-20,-16,40,40,p.ink,7)+rect(-20,-20,40,40,c,7)+
    (n%2 ? dot(0,0,3.5,p.ink) : '')+
    [[-10,-10],[10,10],[10,-10],[-10,10],[-10,0],[10,0]].slice(0,n-n%2).map(([a,b])=>dot(a,b,3.5,p.ink)).join(''),angle);
  const flask = (x,y,c,s) => group(x,y,
    path('M-6-47V-30L-21-6Q-23 0-16 0H16Q23 0 21-6L6-30V-47Z',p.dusk,p.white)+
    path('M-10-19Q0-14 10-19L19-4H-19Z',c)+dot(-6,-10,2,p.white)+dot(3,-22,2,c)+rect(-9,-50,18,5,p.sand),0,s);

  window.kgScene = (slug,state,variant=0) => {
    const v = accents[variant] || p.gold;
    const total = Number(state.total) || 0;
    const wins = Number(state.wins) || 0;
    const items = state.items?.length || 0;
    const earned = state.earned?.length || 0;
    const level = Math.min(5, Number(total>0)+Number(total>=3)+Number(wins>0 || items>=3)+
      Number(state.mastery>=50 || earned>=3)+Number(state.mastery>=90 || items>=10));
    const extra = (n,art) => level>=n ? art : '';
    const motif = (x,y,s=1) => group(x,y,[
      star(0,0,v,1.5),path('M0-10L8 0 0 10-8 0Z',v)+line('M0-7V7',p.green),
      heart(v),dot(0,0,9,v)+dot(4,-3,7,p.dusk),
      repeat(6,i=>group(0,0,dot(0,-6,4,v),i*60))+dot(0,0,4,p.gold)
    ][variant] || star(0,0,v),0,s);
    const windows = (x,y,n) => repeat(n,i=>rect(x+i*15,y,9,10,i<level?p.gold:p.night));
    const frame = (x,c,art) => group(x,54,rect(-29,-30,58,60,p.sand)+rect(-26,-27,52,54,p.white)+rect(-20,-20,40,40,c)+art);
    let world = '';
    switch (slug) {
      case 'tiny-hotel':
        world = extra(1,rect(64,46,54,46,p.lilac)+windows(70,54,3)+windows(70,72,3))+
          extra(2,rect(182,46,54,46,p.lilac)+windows(191,54,3)+windows(191,72,3))+
          rect(108,28,84,64,p.peach)+rect(103,24,94,7,p.rose)+rect(129,13,42,13,p.rose)+
          windows(115,38,5)+windows(115,53,5)+rect(138,72,24,20,p.dusk)+rect(131,68,38,6,v)+
          motif(150,19,.65)+extra(3,tree(48,93)+tree(252,93))+
          repeat(Math.min(wins,5),i=>star(124+13*i,8,p.gold,.55));
        break;
      case 'tiny-island':
        world = rect(0,76,300,34,p.wave,0)+path('M35 88Q150 48 265 88Q150 113 35 88',p.gold)+
          path('M63 81Q144 41 235 81Q140 94 63 81',p.green)+
          line('M108 76Q113 46 95 33',p.sand,7)+
          repeat(5,i=>group(95,33,path('M0 0Q20-17 36 5Q15 0 0 6',p.mint),i*48-184))+
          extra(1,rect(136,47,45,29,p.peach)+path('M128 49L158 23 189 49Z',v)+rect(151,57,14,19,p.ink))+
          extra(2,tree(205,78,.85))+extra(3,tree(223,82,.6))+
          extra(4,path('M236 78H282L272 87H246Z',p.sand)+path('M258 39V75H236Z',p.white))+
          motif(66,81,.8)+repeat(level,i=>rect(23+i*55,96+i%2*6,20,2,p.mint));
        break;
      case 'two-little-friends':
      case 'gelin-duymasin': {
        const wedding = slug==='gelin-duymasin';
        world = rect(47,22,206,74,wedding?p.rose:p.lilac,7)+rect(52,18,96,72,p.white,5)+rect(152,18,96,72,p.white,5)+
          repeat(5,i=>rect(144,26+13*i,12,4,p.sand))+
          photo(97,50,-7,wedding?p.pink:p.blue,wedding?
            line('M-2-10A11 11 0 1 1-3-10M9-5A11 11 0 1 1 8-5',p.gold,4):
            face(-8,p.peach)+extra(1,face(8,p.white)))+
          (level ? photo(201,51,7,p.dusk,wedding?
            rect(-17,5,34,13,p.white)+rect(-11,-7,22,13,p.pink)+group(0,-10,heart(v),0,.6):
            peak(p.green)+dot(10,-10,5,p.gold)) : rect(175,28,50,51,p.sand))+
          motif(214,70,.85)+repeat(level,i=>group(60+i*15,84,heart(wedding?p.rose:p.blue),0,.4))+
          extra(3,motif(41,36)+motif(260,79));
        break;
      }
      case 'pota':
        world = rect(37,84,226,9,p.sand)+flask(148,84,v,1.32)+
          extra(1,flask(94,84,p.mint,.9))+extra(2,flask(203,84,p.pink,.8))+
          extra(3,flask(58,84,p.blue,.5))+extra(4,flask(240,84,p.lilac,.6))+
          repeat(level,i=>dot(128+i*10,12+i%3*8,3,v))+motif(179,38);
        break;
      case 'pipsworth':
        world = rect(44,78,212,15,p.sand)+rect(53,76,194,10,p.green)+
          die(150,55,0,v,level+1)+extra(1,die(99,57,-12,p.white,3))+
          extra(2,die(201,55,15,p.pink,4))+extra(3,die(150,22,-12,p.blue,5))+
          extra(4,repeat(5,i=>rect(233,79-5*i,20,4,p.gold)))+motif(67,36);
        break;
      case 'bir-corap-daha':
        world = group(113,54,rect(-43,-40,86,80,p.wave,6)+rect(-36,-33,72,66,p.dusk)+
          dot(0,0,23,p.mint)+path('M-21-4L-6-19 9-8 2 1 8 15-1 22-6 4Z',p.green)+motif(12,-11),-10)+
          group(188,58,rect(-36,-36,72,72,p.white,5)+
            repeat(level,i=>group(-17+i%2*33,-22+Math.floor(i/2)*22,dot(0,0,11,accents[i])+path('M-4-7H4V0Q13 7 3 7H-4Z',p.dusk),i*19)),9)+
          extra(3,path('M227 29L278 12 256 49 252 30Z',v));
        break;
      case 'poz-kacti':
        world = line('M8 16Q150 42 292 16',p.sand)+
          photo(150,55,-3,p.blue,peak(p.wave)+motif(8,-10,.6))+
          extra(1,photo(84,51,9,p.lilac,face(0,p.white)))+
          extra(2,photo(216,51,-8,p.peach,peak(p.rose)+dot(-9,-9,6,p.gold)))+
          repeat(Math.min(level+1,3),i=>rect([147,81,213][i],23,6,14,p.sand))+
          extra(3,motif(35,51))+extra(4,motif(265,51));
        break;
      case 'monster-maze-3d':
        world = extra(1,rect(57,58,186,34,p.land))+
          repeat(Math.min(level,2),i=>group(75+150*i,91,rect(-16,-51,32,51,p.lilac)+path('M-21-51L0-77 21-51Z',v)+rect(-5,-41,10,14,p.night)))+
          rect(108,37,84,55,p.blue)+repeat(4,i=>rect(108+i*23,26,15,15,p.blue))+
          path('M133 92V71A17 17 0 0 1 167 71V92Z',p.ink)+motif(150,45,.8)+
          extra(3,tree(42,93)+tree(258,93))+extra(4,line('M150 31V6',p.sand)+path('M151 6L180 13 151 20Z',v));
        break;
      case 'yarim-duvar':
        world = rect(29,88,242,5,p.sand)+frame(150,p.dusk,path('M-20 20L20-20V20Z',v)+motif(-6,-6,.75))+
          extra(1,frame(78,p.pink,dot(-6,0,13,p.rose)+rect(0,-15,14,32,p.blue)))+
          extra(2,frame(222,p.blue,peak(p.green)+dot(-7,-8,7,p.gold)))+
          repeat(Math.min(level,3),i=>rect(135+i*72*(i===1?-1:.5),11,30,5,p.gold))+
          extra(4,tree(29,90,.8)+tree(271,90,.8));
        break;
      case 'kenardan':
        world = rect(44,16,212,77,p.sand)+repeat(6,i=>group(50+i%3*68,22+Math.floor(i/3)*36,
          rect(0,0,64,30,p.dusk)+(i<=level ? motif(14,15,.7)+
            group(33,15,star(0,0,accents[i%5]),i*18)+dot(51,15,6,accents[(i+2)%5]) : rect(22,12,20,6,p.land))));
        break;
      case 'kor-sekmesi':
        world = rect(86,87,128,8,p.land)+rect(111,80,78,8,p.blue)+
          repeat(Math.min(level,4),i=>group([87,213,50,250][i],85,rect(-10,-50,20,50,p.land)+
            repeat(level,j=>rect(-6,-10-j*8,12,5,j%2?v:p.mint))))+
          repeat(3,i=>`<ellipse cx="150" cy="46" rx="43" ry="17" fill="none" stroke="${i===0?v:p.blue}" stroke-width="2" transform="rotate(${i*60} 150 46)"/>`)+
          dot(150,46,15+level,p.dusk)+motif(150,46,1.4);
        break;
      default: return '';
    }
    const sky = rect(0,0,300,110,p.night,10)+dot(150,93,91,p.dusk)+
      repeat(14,i=>dot((i*97+11)%295,8+i*17%74,1,p.lilac))+
      path('M0 89Q150 81 300 89V110H0Z',p.land);
    const lights = repeat(Math.min(earned+items,12),i=>star(14+(i%2)*272,12+Math.floor(i/2)*15,accents[i%5],.55));
    return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 300 110">${sky+world+lights}</svg>`;
  };
})();
