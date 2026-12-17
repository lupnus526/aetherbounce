/* ================= FÍSICA, DADOS DE SKINS & ARENAS ================= */
const PHYSICS = {
  gravity: 1540,
  moveAccel: 2650,
  airAccel: 1950,
  friction: 2200,
  maxRunSpeed: 350,
  jumpForce: 645,
  doubleJumpForce: 820,
  doubleJumpCooldown: 15.0,
  doubleJumpAttackWindow: 0.42,
  doubleJumpKnockbackX: 680,
  doubleJumpKnockbackY: -310,
  overJumpBoostVy: 790,
  overJumpBoostVx: 240,
  wallSlideMaxSpeed: 150,
  minFallForWj: 55,
  wjChargeWindow: 0.25,
  wjJumpVy: 620,
  wjPushVx: 245,
  dashSpeed: 710,
  dashDuration: 0.15,
  dashCooldown: 1.1,
  doubleDashSpeed: 980,
  doubleDashDuration: 0.24,
  doubleDashCooldown: 10.0,
  dashKnockbackX: 540,
  dashKnockbackY: -240,
  doubleDashKnockbackX: 760,
  doubleDashKnockbackY: -320,
  coyoteTime: 0.12,
  jumpBuffer: 0.12
};

const SHOP_ITEM_META = {
  cyan_rat: { category: 'skins', price: 0, accent: '#38bdf8' },
  sakura_rat: { category: 'skins', price: 1, accent: '#f472b6' },
  amber_rat: { category: 'skins', price: 2, accent: '#fbbf24' },
  mint_rat: { category: 'skins', price: 3, accent: '#34d399' },
  violet_rat: { category: 'skins', price: 4, accent: '#c084fc' },
  crimson_rat: { category: 'skins', price: 6, accent: '#f87171' },
  conical_hat_acc: { category: 'accessories', price: 0, accent: '#f59e0b' },
  trail_spark_eff: { category: 'effects', price: 2, accent: '#fde047' },
  trail_sakura_eff: { category: 'effects', price: 3, accent: '#fbcfe8' }
};

const ARENAS = [
  {
    name: 'Fenda da Floresta',
    theme: 'forest',
    width: 1140,
    height: 620,
    startFloorY: 505,
    abyssY: 585,
    pSpawnX: 250,
    rSpawnX: 890,
    startFloorSegments: [
      { x: 95, y: 505, w: 380, h: 18 },
      { x: 665, y: 505, w: 380, h: 18 }
    ],
    upperFloors: [
      { x: 170, y: 345, w: 230, h: 14, color: '#38bdf8' },
      { x: 740, y: 345, w: 230, h: 14, color: '#2dd4bf' }
    ],
    trees: [
      { x: 145, baseY: 595, h: 255, trunkW: 22, canopyR: 68, hue: '#14532d', glow: '#4ade80' },
      { x: 570, baseY: 595, h: 295, trunkW: 26, canopyR: 78, hue: '#0f766e', glow: '#2dd4bf' },
      { x: 995, baseY: 595, h: 265, trunkW: 22, canopyR: 68, hue: '#14532d', glow: '#4ade80' }
    ]
  },
  {
    name: 'Hardcore: Piso Central',
    theme: 'hardcore',
    hardcore: true,
    width: 1140,
    height: 620,
    startFloorY: 470,
    abyssY: 585,
    pSpawnX: 525,
    rSpawnX: 615,
    startFloorSegments: [
      { x: 495, y: 470, w: 150, h: 14 }
    ],
    upperFloors: []
  },
  {
    name: 'Abismo das Pétalas',
    theme: 'sakura',
    width: 1160,
    height: 630,
    startFloorY: 510,
    abyssY: 590,
    pSpawnX: 255,
    rSpawnX: 905,
    startFloorSegments: [
      { x: 100, y: 510, w: 390, h: 18 },
      { x: 670, y: 510, w: 390, h: 18 }
    ],
    upperFloors: [
      { x: 210, y: 330, w: 220, h: 14, color: '#f472b6' },
      { x: 730, y: 330, w: 220, h: 14, color: '#f9a8d4' }
    ],
    toriis: [
      { x: 580, y: 290, w: 190, h: 220, color: '#fb7185' },
      { x: 230, y: 365, w: 120, h: 145, color: '#38bdf8' },
      { x: 930, y: 365, w: 120, h: 145, color: '#38bdf8' }
    ],
    petals: Array.from({ length: 16 }, (_, i) => ({
      x: (i * 67) % 1160,
      y: (i * 41) % 560,
      r: 2.6 + (i % 3),
      speedY: 18 + (i % 4) * 7,
      drift: (i % 2 === 0 ? 1 : -1) * (10 + (i % 3) * 6)
    }))
  },
  {
    name: 'Clavícula dos Cogumelos',
    theme: 'mushrooms',
    width: 1150,
    height: 620,
    startFloorY: 505,
    abyssY: 585,
    pSpawnX: 250,
    rSpawnX: 900,
    startFloorSegments: [
      { x: 95, y: 505, w: 385, h: 18 },
      { x: 670, y: 505, w: 385, h: 18 }
    ],
    upperFloors: [
      { x: 155, y: 365, w: 215, h: 14, color: '#22d3ee' },
      { x: 780, y: 285, w: 215, h: 14, color: '#818cf8' }
    ],
    mushrooms: [
      { x: 165, baseY: 595, stemH: 130, capRx: 56, capRy: 28, color: '#22d3ee' },
      { x: 575, baseY: 595, stemH: 165, capRx: 72, capRy: 34, color: '#a855f7' },
      { x: 985, baseY: 595, stemH: 140, capRx: 60, capRy: 28, color: '#38bdf8' }
    ]
  },
  {
    name: 'Fosso do Dojo',
    theme: 'dojo',
    width: 1180,
    height: 640,
    startFloorY: 515,
    abyssY: 595,
    pSpawnX: 260,
    rSpawnX: 920,
    startFloorSegments: [
      { x: 105, y: 515, w: 395, h: 18 },
      { x: 680, y: 515, w: 395, h: 18 }
    ],
    upperFloors: [
      { x: 185, y: 360, w: 225, h: 14, color: '#fbbf24' },
      { x: 770, y: 300, w: 225, h: 14, color: '#38bdf8' }
    ],
    lanterns: [
      { x: 220, y: 160, color: '#38bdf8' },
      { x: 420, y: 130, color: '#f472b6' },
      { x: 590, y: 110, color: '#fbbf24' },
      { x: 760, y: 130, color: '#f472b6' },
      { x: 960, y: 160, color: '#38bdf8' }
    ]
  },
  {
    name: 'Vazio Estrelado',
    theme: 'starcliff',
    width: 1160,
    height: 630,
    startFloorY: 508,
    abyssY: 588,
    pSpawnX: 255,
    rSpawnX: 905,
    startFloorSegments: [
      { x: 100, y: 508, w: 385, h: 18 },
      { x: 675, y: 508, w: 385, h: 18 }
    ],
    upperFloors: [
      { x: 220, y: 315, w: 215, h: 14, color: '#7dd3fc' },
      { x: 725, y: 315, w: 215, h: 14, color: '#fde047' }
    ],
    stars: Array.from({ length: 32 }, (_, i) => ({
      x: (i * 71 + 40) % 1100,
      y: (i * 43 + 50) % 410,
      r: 1.4 + (i % 3) * 0.85,
      phase: i * 0.7
    })),
    pillars: [
      { x: 130, y: 270, w: 36, h: 318 },
      { x: 990, y: 240, w: 42, h: 348 }
    ]
  },
  {
    name: 'Quebra de Cristais',
    theme: 'crystals',
    width: 1160,
    height: 630,
    startFloorY: 510,
    abyssY: 590,
    pSpawnX: 255,
    rSpawnX: 905,
    startFloorSegments: [
      { x: 100, y: 510, w: 380, h: 18 },
      { x: 680, y: 510, w: 380, h: 18 }
    ],
    upperFloors: [
      { x: 175, y: 355, w: 220, h: 14, color: '#38bdf8' },
      { x: 765, y: 275, w: 220, h: 14, color: '#c084fc' }
    ],
    crystals: [
      { x: 165, baseY: 595, h: 135, w: 34, color: '#38bdf8' },
      { x: 580, baseY: 595, h: 170, w: 42, color: '#a855f7' },
      { x: 995, baseY: 595, h: 145, w: 36, color: '#c084fc' }
    ]
  }
];