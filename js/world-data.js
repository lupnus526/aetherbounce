{
  name: 'Fenda da Floresta',
  theme: 'forest',
  bgImage: './assets/maps/forest-gap.png',
  width: 1140,
  height: 620,
  startFloorY: 505,
  abyssY: 585,
  pSpawnX: 220,
  rSpawnX: 920,
  // Grama esquerda e direita; o vão central fica livre para cair e morrer
  startFloorSegments: [
    { x: 40, y: 505, w: 430, h: 24 },
    { x: 670, y: 505, w: 430, h: 24 }
  ],
  // Plataformas superiores alinhadas às bordas verdes da foto
  upperFloors: [
    { x: 65, y: 345, w: 340, h: 20, color: '#4ade80' },
    { x: 735, y: 345, w: 340, h: 20, color: '#4ade80' }
  ]
}
