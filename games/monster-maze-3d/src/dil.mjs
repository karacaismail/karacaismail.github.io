import { dilKur } from '../kabuk/dil.mjs';
export const dil = await dilKur({
  anahtar:'monsterMaze3D.dil',
  tabanlar:[new URL('../kabuk/diller/',import.meta.url), new URL('../diller/',import.meta.url)],
}).catch(()=>null);
