// The three series games. `max` is the number of levels. Tiny Hotel is open play and has none.
// The index of a row selects its art and colour (website/art.mjs) and its games.txt column.
export const games=Object.entries({
'tiny-hotel':0,'two-little-friends':20,'tiny-island':5
}).map(([slug,max],i)=>({slug,max,name:slug.split('-').map(x=>x[0].toUpperCase()+x.slice(1)).join(' '),id:'io.github.karacaismail.'+slug.replaceAll('-',''),icon:['🏨','🐾','🏝️'][i]}))

// THE publishing decision. Only the games named here are on the air: catalog, promo and /play/
// pages, sitemap, llms.txt, JSON-LD, hreflang, the game count and the portal all follow this list.
// The order here is the order of the cards.
const onAir=['tiny-hotel','two-little-friends','tiny-island']
for(const slug of onAir)if(!games.some(g=>g.slug===slug))throw Error('unknown published game '+slug)
export const live=slug=>onAir.includes(slug)
export const published=onAir.map(slug=>games.find(g=>g.slug===slug))

// Nine games were deleted on Friday 1 January 2027. Nothing of them is left but these names.
// Their former addresses still forward to the catalog, and /play/sw.js still removes the offline
// copy on the player's device. website/build.mjs writes those pages from this list.
const gone={'little-shop':'Little Shop','pack-and-go':'Pack & Go','color-factory':'Color Factory','clean-my-world':'Clean My World','pocket-garden':'Pocket Garden','lost-and-found':'Lost & Found','toy-hospital':'Toy Hospital','one-more-floor':'One More Floor','mini-metro-town':'Mini Metro Town'}
// A series game that is taken off `onAir` later joins them: it keeps its source, but its addresses forward too.
export const retired=[...Object.entries(gone).map(([slug,name])=>({slug,name})),...games.filter(g=>!live(g.slug)).map(({slug,name})=>({slug,name}))]
