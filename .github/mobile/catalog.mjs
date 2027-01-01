export const games=Object.entries({
'little-shop':30,'pack-and-go':30,'color-factory':30,'clean-my-world':15,'pocket-garden':0,'lost-and-found':20,'tiny-hotel':0,'toy-hospital':6,'two-little-friends':20,'one-more-floor':1,'tiny-island':5,'mini-metro-town':15
}).map(([slug,max],i)=>({slug,max,name:slug.split('-').map(x=>x==='and'?'&':x[0].toUpperCase()+x.slice(1)).join(' '),id:'io.github.karacaismail.'+slug.replaceAll('-',''),icon:[ '🛍️','🧳','🎨','🧽','🌷','🔍','🏨','🧸','🐾','🏢','🏝️','🚍'][i]}))
