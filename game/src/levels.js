// levels.js — the three heist rooms of Velvet Vault.
// Each room is data: walls, cover, guard patrols, cameras, loot and the exit.
// The engine in the other modules reads this data; no behaviour lives here.

export const WORLD_W = 1280;
export const WORLD_H = 720;
export const HUD_H = 64;
export const PLAY_TOP = 72;

// The outer shell every room shares: the walls around the playfield.
function shell() {
  return [
    { x: 0, y: PLAY_TOP, w: 1280, h: 12 }, // top, under the HUD
    { x: 0, y: 708, w: 1280, h: 12 }, // bottom
    { x: 0, y: PLAY_TOP, w: 12, h: 648 }, // left
    { x: 1268, y: PLAY_TOP, w: 12, h: 648 }, // right
  ];
}

export const LEVELS = [
  {
    id: 1,
    name: 'The Gallery',
    sub: 'The Star Sapphire hangs behind glass. Two guards, two cameras.',
    par: 90,
    lootValue: 12000,
    spawn: { x: 90, y: 640 },
    exit: { x: 1170, y: 620, w: 84, h: 72, label: 'SERVICE DOOR' },
    walls: [
      ...shell(),
      { x: 420, y: 210, w: 22, h: 300 }, // west partition: routes above and below
      { x: 838, y: 150, w: 22, h: 300 }, // east partition
      { x: 560, y: 380, w: 200, h: 22 }, // central plinth wall
      { x: 560, y: 150, w: 200, h: 22 }, // north plinth wall
    ],
    // Low cover: blocks sight and movement, but a thief crouched behind it is hidden.
    cover: [
      { x: 180, y: 150, w: 90, h: 60, kind: 'pedestal' },
      { x: 180, y: 520, w: 90, h: 60, kind: 'pedestal' },
      { x: 620, y: 560, w: 110, h: 56, kind: 'bench' },
      { x: 980, y: 150, w: 110, h: 56, kind: 'bench' },
      { x: 980, y: 540, w: 90, h: 60, kind: 'pedestal' },
    ],
    guards: [
      {
        name: 'Guard Mara',
        path: [[300, 190], [720, 190], [720, 300], [300, 300]],
        speed: 62, range: 235, halfAngle: 0.62, pause: 1.2, color: '#7fb3ff',
      },
      {
        name: 'Guard Okafor',
        path: [[1000, 620], [1000, 470], [560, 470], [560, 620]],
        speed: 70, range: 250, halfAngle: 0.62, pause: 0.9, color: '#ffb37f',
      },
    ],
    cameras: [
      { x: 1270, y: 96, base: Math.PI * 0.72, sweep: 0.85, range: 260, speed: 0.55 },
      { x: 860, y: 96, base: Math.PI * 0.5, sweep: 0.7, range: 240, speed: 0.42 },
    ],
    loot: { x: 1062, y: 300, value: 12000, label: 'STAR SAPPHIRE', lockTime: 2.5 },
    sideLoot: [
      { x: 300, y: 180, value: 400, label: 'Gilt portrait', taken: false },
      { x: 700, y: 600, value: 300, label: 'Porcelain vase', taken: false },
    ],
    tools: { emp: 1, smoke: 2, disguise: 1 },
  },
  {
    id: 2,
    name: 'The Vault',
    sub: 'The Crown Jewels sleep in the strongroom. Three guards, three cameras.',
    par: 120,
    lootValue: 25000,
    spawn: { x: 90, y: 640 },
    exit: { x: 1170, y: 110, w: 84, h: 72, label: 'VAULT STAIR' },
    walls: [
      ...shell(),
      { x: 300, y: 150, w: 22, h: 260 }, // west vault wall, gap at bottom
      { x: 300, y: 520, w: 340, h: 22 }, // south corridor wall
      { x: 640, y: 150, w: 22, h: 170 }, // strongroom west, gap at bottom
      { x: 640, y: 430, w: 22, h: 170 }, // strongroom west lower
      { x: 640, y: 150, w: 340, h: 22 }, // strongroom north
      { x: 958, y: 150, w: 22, h: 260 }, // strongroom east, gap at bottom
      { x: 980, y: 520, w: 288, h: 22 }, // east corridor wall
    ],
    cover: [
      { x: 120, y: 200, w: 100, h: 60, kind: 'desk' },
      { x: 120, y: 560, w: 100, h: 60, kind: 'desk' },
      { x: 420, y: 600, w: 110, h: 56, kind: 'crate' },
      { x: 1080, y: 600, w: 110, h: 56, kind: 'crate' },
      { x: 760, y: 560, w: 90, h: 56, kind: 'crate' },
      { x: 700, y: 390, w: 100, h: 56, kind: 'crate' }, // hiding spot by the jewels
    ],
    guards: [
      {
        name: 'Guard Reyes',
        path: [[180, 150], [180, 640], [260, 640], [260, 150]],
        speed: 66, range: 245, halfAngle: 0.6, pause: 1.0, color: '#7fb3ff',
      },
      {
        name: 'Guard Ito',
        path: [[700, 260], [920, 260], [920, 360], [700, 360]],
        speed: 74, range: 255, halfAngle: 0.6, pause: 0.8, color: '#ffb37f',
      },
      {
        name: 'Guard Novak',
        path: [[1060, 620], [1060, 470], [700, 470], [700, 620]],
        speed: 70, range: 250, halfAngle: 0.62, pause: 1.1, color: '#c9ff7f',
      },
    ],
    cameras: [
      { x: 12, y: 96, base: 0.35, sweep: 0.8, range: 250, speed: 0.5 },
      { x: 640, y: 96, base: Math.PI * 0.5, sweep: 0.65, range: 250, speed: 0.38 },
      { x: 1270, y: 96, base: Math.PI * 0.75, sweep: 0.8, range: 260, speed: 0.6 },
    ],
    loot: { x: 810, y: 300, value: 25000, label: 'CROWN JEWELS', lockTime: 4 },
    sideLoot: [
      { x: 180, y: 620, value: 600, label: 'Cash drawer', taken: false },
      { x: 1120, y: 620, value: 600, label: 'Cash drawer', taken: false },
      { x: 810, y: 620, value: 900, label: 'Gold bars', taken: false },
    ],
    tools: { emp: 2, smoke: 2, disguise: 1 },
  },
  {
    id: 3,
    name: 'The Penthouse',
    sub: 'The Velvet Diamond crowns the top floor. Four guards, four cameras.',
    par: 150,
    lootValue: 50000,
    spawn: { x: 90, y: 640 },
    exit: { x: 1170, y: 620, w: 84, h: 72, label: 'ROOF LIFT' },
    walls: [
      ...shell(),
      { x: 380, y: 150, w: 22, h: 220 }, // west suite wall
      { x: 380, y: 470, w: 22, h: 150 }, // west suite lower
      { x: 380, y: 370, w: 300, h: 22 }, // suite divider
      { x: 900, y: 150, w: 22, h: 220 }, // east suite wall
      { x: 900, y: 470, w: 22, h: 150 }, // east suite lower
      { x: 680, y: 470, w: 220, h: 22 }, // east divider
    ],
    cover: [
      { x: 150, y: 180, w: 120, h: 64, kind: 'sofa' },
      { x: 150, y: 540, w: 120, h: 64, kind: 'sofa' },
      { x: 560, y: 180, w: 110, h: 56, kind: 'table' },
      { x: 560, y: 560, w: 110, h: 56, kind: 'table' },
      { x: 1020, y: 180, w: 120, h: 64, kind: 'sofa' },
      { x: 1020, y: 540, w: 120, h: 64, kind: 'sofa' },
    ],
    guards: [
      {
        name: 'Guard Hale',
        path: [[200, 160], [340, 160], [340, 640], [200, 640]],
        speed: 72, range: 260, halfAngle: 0.58, pause: 0.8, color: '#7fb3ff',
      },
      {
        name: 'Guard Sorel',
        path: [[480, 260], [840, 260], [840, 340], [480, 340]],
        speed: 80, range: 265, halfAngle: 0.58, pause: 0.7, color: '#ffb37f',
      },
      {
        name: 'Guard Vane',
        path: [[1040, 160], [1180, 160], [1180, 640], [1040, 640]],
        speed: 72, range: 260, halfAngle: 0.58, pause: 0.9, color: '#c9ff7f',
      },
      {
        name: 'Guard Quill',
        path: [[480, 560], [840, 560], [840, 640], [480, 640]],
        speed: 78, range: 255, halfAngle: 0.6, pause: 0.7, color: '#ff9fd4',
      },
    ],
    cameras: [
      { x: 12, y: 96, base: 0.3, sweep: 0.75, range: 260, speed: 0.55 },
      { x: 640, y: 96, base: Math.PI * 0.5, sweep: 0.6, range: 260, speed: 0.45 },
      { x: 1270, y: 96, base: Math.PI * 0.72, sweep: 0.75, range: 260, speed: 0.58 },
      { x: 640, y: 708, base: -Math.PI * 0.5, sweep: 0.6, range: 250, speed: 0.5 },
    ],
    loot: { x: 640, y: 300, value: 50000, label: 'VELVET DIAMOND', lockTime: 5 },
    sideLoot: [
      { x: 200, y: 300, value: 1200, label: 'Jade statue', taken: false },
      { x: 1080, y: 300, value: 1200, label: 'Jade statue', taken: false },
      { x: 640, y: 620, value: 1500, label: 'Safe deposit', taken: false },
    ],
    tools: { emp: 2, smoke: 3, disguise: 2 },
  },
];
