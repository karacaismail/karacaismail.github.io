// Bölüm verisi ve yerleşim. Oyunun tek içerik kaynağı budur.
// YAPI alanları (name, cols, rows, seed, gems, hazards, tutorial), SeededRandom ve generateMaze
// değişmez. Özet denetimi: node kanit/derinlik-plan/icerik-ozeti.mjs
//
// AYAR alanları: lives, starTimes, fogDensity, color, desc.
// starTimes iki sayıdır: [puanda süre priminin bittiği saniye, süre hedefi saniyesi].
// Süre hedefi ölçümle konur. Gerekçe ve tablo: OLCUM.md

export const LEVELS = [
  {
    name: "EMERALD GROVE",
    cols: 15, rows: 11,
    seed: 42,
    color: { wall: 0x2d6a4f, floor: 0x1b4332, accent: 0x40916c, fog: 0x0a1f14, sky: 0x0d2818 },
    gems: 5, lives: 10,
    fogDensity: 0.02,
    hazards: [],
    tutorial: true,
    starTimes: [60, 17],
    desc: "A peaceful grove. Learn the basics."
  },
  {
    name: "ANCIENT RUINS",
    cols: 17, rows: 13,
    seed: 137,
    color: { wall: 0x8d6e4c, floor: 0x5c4033, accent: 0xc9a96e, fog: 0x1a130a, sky: 0x1a130a },
    gems: 8, lives: 8,
    fogDensity: 0.025,
    hazards: [],
    starTimes: [90, 30],
    desc: "Crumbling walls and winding corridors."
  },
  {
    name: "CRYSTAL CAVERNS",
    cols: 19, rows: 13,
    seed: 256,
    color: { wall: 0x4a3080, floor: 0x1a1040, accent: 0x7c5cbf, fog: 0x0d0820, sky: 0x0d0820 },
    gems: 10, lives: 8,
    fogDensity: 0.03,
    hazards: [],
    starTimes: [100, 26],
    desc: "Glowing crystals illuminate dark paths."
  },
  {
    name: "HAUNTED CATACOMBS",
    cols: 19, rows: 15,
    seed: 404,
    color: { wall: 0x3a3a4a, floor: 0x1a1a24, accent: 0x6a6a8a, fog: 0x0a0a14, sky: 0x050510 },
    gems: 10, lives: 8,
    fogDensity: 0.06,
    hazards: ['fog'],
    starTimes: [120, 44],
    desc: "Thick fog conceals the way forward."
  },
  {
    name: "MAGMA CORE",
    cols: 21, rows: 15,
    seed: 666,
    color: { wall: 0x5c1a1a, floor: 0x2a0a0a, accent: 0xcc4422, fog: 0x1a0505, sky: 0x1a0505 },
    gems: 12, lives: 8,
    fogDensity: 0.03,
    hazards: ['lava'],
    starTimes: [140, 58],
    desc: "Molten lava blocks the safe paths."
  },
  {
    name: "FROZEN DEPTHS",
    cols: 21, rows: 15,
    seed: 777,
    color: { wall: 0x4a7a9a, floor: 0x1a3a5a, accent: 0x7abadd, fog: 0x0a1a2a, sky: 0x0a1a2a },
    gems: 12, lives: 8,
    fogDensity: 0.025,
    hazards: ['ice'],
    starTimes: [140, 41],
    desc: "Icy floors make movement treacherous."
  },
  {
    name: "STORM SPIRE",
    cols: 23, rows: 17,
    seed: 888,
    color: { wall: 0x3a4a5a, floor: 0x1a2a3a, accent: 0x6a8aaa, fog: 0x0a1520, sky: 0x0a1520 },
    gems: 14, lives: 6,
    fogDensity: 0.035,
    hazards: ['wind'],
    starTimes: [160, 48],
    desc: "Fierce winds push you off course."
  },
  {
    name: "SHADOW VOID",
    cols: 23, rows: 17,
    seed: 999,
    color: { wall: 0x2a2a3a, floor: 0x0a0a15, accent: 0x5a5a7a, fog: 0x020208, sky: 0x020208 },
    gems: 14, lives: 6,
    fogDensity: 0.09,
    hazards: ['darkness'],
    starTimes: [180, 56],
    desc: "Near total darkness. Trust your instincts."
  },
  {
    name: "DRAGON'S SANCTUM",
    cols: 25, rows: 19,
    seed: 1337,
    color: { wall: 0x6a3a1a, floor: 0x2a1a0a, accent: 0xdd8833, fog: 0x1a0d05, sky: 0x1a0d05 },
    gems: 18, lives: 6,
    fogDensity: 0.04,
    hazards: ['lava', 'wind'],
    starTimes: [220, 59],
    desc: "The ultimate challenge awaits."
  }
];

export class SeededRandom {
  constructor(seed) { this.s = seed; }
  next() {
    this.s = (this.s * 16807 + 0) % 2147483647;
    return (this.s - 1) / 2147483646;
  }
  nextInt(min, max) { return Math.floor(this.next() * (max - min + 1)) + min; }
  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = this.nextInt(0, i);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
}

export function generateMaze(cols, rows, seed) {
  const rng = new SeededRandom(seed);
  const mc = Math.floor(cols / 2);
  const mr = Math.floor(rows / 2);

  // Initialize all walls
  const grid = Array.from({ length: rows }, () => Array(cols).fill(1));

  // Carve paths using DFS
  const visited = Array.from({ length: mr }, () => Array(mc).fill(false));
  const stack = [[0, 0]];
  visited[0][0] = true;
  grid[1][1] = 0; // start cell

  const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  while (stack.length > 0) {
    const [cx, cy] = stack[stack.length - 1];
    const neighbors = [];

    for (const [dx, dy] of dirs) {
      const nx = cx + dx, ny = cy + dy;
      if (nx >= 0 && nx < mc && ny >= 0 && ny < mr && !visited[ny][nx]) {
        neighbors.push([nx, ny, dx, dy]);
      }
    }

    if (neighbors.length === 0) {
      stack.pop();
      continue;
    }

    const [nx, ny, dx, dy] = neighbors[rng.nextInt(0, neighbors.length - 1)];
    visited[ny][nx] = true;
    // Carve the wall between cells
    grid[1 + cy * 2 + dy][1 + cx * 2 + dx] = 0;
    // Carve the destination cell
    grid[1 + ny * 2][1 + nx * 2] = 0;
    stack.push([nx, ny]);
  }

  // Ensure start and exit are open
  grid[1][1] = 0;
  const exitR = rows - 2;
  const exitC = cols - 2;
  grid[exitR][exitC] = 0;

  // Create some extra openings for less linearity
  for (let i = 0; i < Math.floor(mc * mr * 0.1); i++) {
    const r = rng.nextInt(2, rows - 3);
    const c = rng.nextInt(2, cols - 3);
    if (grid[r][c] === 1) {
      // Check if opening this wall connects two paths
      let adjPaths = 0;
      if (grid[r - 1]?.[c] === 0) adjPaths++;
      if (grid[r + 1]?.[c] === 0) adjPaths++;
      if (grid[r]?.[c - 1] === 0) adjPaths++;
      if (grid[r]?.[c + 1] === 0) adjPaths++;
      if (adjPaths >= 2) grid[r][c] = 0;
    }
  }

  return grid;
}

// Yerleşim üretimi. Sıra ve sabitler özgün oyunla aynıdır:
// taş karıştırması (seed + 1000), lav 0,12 ve en çok 20, buz 0,10 ve en çok 15,
// rüzgâr 0,15 ve en çok 25, sonra rüzgâr yönleri.
function duzenUret(level) {
  const { cols, rows, seed } = level;
  const grid = generateMaze(cols, rows, seed);
  const exitC = cols - 2, exitR = rows - 2;
  const rng = new SeededRandom(seed + 1000);
  const pathCells = [];
  for (let r = 1; r < rows - 1; r++) {
    for (let c = 1; c < cols - 1; c++) {
      if (grid[r][c] === 0 && !(c === 1 && r === 1) && !(c === exitC && r === exitR)) {
        pathCells.push([c, r]);
      }
    }
  }
  rng.shuffle(pathCells);

  const numGems = Math.min(level.gems, pathCells.length);
  const gems = pathCells.slice(0, numGems).map(([c, r]) => [c, r]);
  const hazards = [];

  if (level.hazards.includes('lava')) {
    const lavaCells = pathCells.slice(numGems);
    const numLava = Math.min(Math.floor(lavaCells.length * 0.12), 20);
    for (let i = 0; i < numLava; i++) {
      const [lc, lr] = lavaCells[i];
      if (Math.abs(lc - 1) + Math.abs(lr - 1) < 4) continue;
      if (Math.abs(lc - exitC) + Math.abs(lr - exitR) < 4) continue;
      hazards.push({ c: lc, r: lr, type: 'lava' });
    }
  }

  if (level.hazards.includes('ice')) {
    const iceCells = pathCells.slice(numGems);
    const numIce = Math.min(Math.floor(iceCells.length * 0.1), 15);
    for (let i = 0; i < numIce; i++) {
      const [ic, ir] = iceCells[i];
      if (Math.abs(ic - 1) + Math.abs(ir - 1) < 3) continue;
      hazards.push({ c: ic, r: ir, type: 'ice' });
    }
  }

  if (level.hazards.includes('wind')) {
    const windCells = pathCells.slice(numGems);
    const numWind = Math.min(Math.floor(windCells.length * 0.15), 25);
    const windDirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let i = 0; i < numWind; i++) {
      const [wc, wr] = windCells[i];
      if (Math.abs(wc - 1) + Math.abs(wr - 1) < 3) continue;
      const dir = windDirs[rng.nextInt(0, 3)];
      hazards.push({ c: wc, r: wr, type: 'wind', dx: dir[0], dy: dir[1] });
    }
  }

  return { grid, gems, hazards };
}

const onbellek = new Map();

// Dönüş: { grid, gems: [[c, r]], hazards: [{ c, r, type, dx?, dy? }] }
export function bolumDuzeni(idx) {
  if (!onbellek.has(idx)) onbellek.set(idx, duzenUret(LEVELS[idx]));
  const d = onbellek.get(idx);
  return {
    grid: d.grid.map((row) => row.slice()),
    gems: d.gems.map(([c, r]) => [c, r]),
    hazards: d.hazards.map((h) => ({ ...h })),
  };
}

export const BOLUM_SAYISI = LEVELS.length;
export const BASLANGIC = Object.freeze({ c: 1, r: 1 });
export const kapi = (level) => ({ c: level.cols - 2, r: level.rows - 2 });
