/* ================= PLATAFORMAS, CÂMERA & SELEÇÃO DE MAPAS ================= */
const FALLBACK_ARENAS = (typeof ARENAS !== 'undefined' && Array.isArray(ARENAS) && ARENAS.length > 0)
  ? ARENAS
  : [{
      name: 'Fenda da Floresta',
      theme: 'forest',
      bgImage: './assets/forest-gap.png',
      usePhotoOnly: true,
      width: 1140,
      height: 620,
      startFloorY: 486,
      abyssY: 595,
      pSpawnX: 210,
      rSpawnX: 930,
      hardcore: false,
      startFloorSegments: [
        { x: 20, y: 486, w: 435, h: 18 },
        { x: 685, y: 486, w: 435, h: 18 }
      ],
      upperFloors: [
        { x: 35, y: 246, w: 385, h: 18, color: '#4ade80' },
        { x: 715, y: 256, w: 395, h: 18, color: '#4ade80' }
      ],
      petals: []
    }];

let currentArena = FALLBACK_ARENAS[0];
let activePlatforms = [];
const camera = { x: 0, y: 0, zoom: 1, shake: 0 };

function buildArenaPlatforms(a) {
  if (!a) return [];
  const list = [];

  if (!a.usePhotoOnly) {
    list.push(
      { x: 0, y: 0, w: 32, h: a.height, type: 'wall' },
      { x: a.width - 32, y: 0, w: 32, h: a.height, type: 'wall' },
      { x: 0, y: 0, w: a.width, h: 32, type: 'wall' }
    );
  }

  for (const seg of (a.startFloorSegments || [])) {
    list.push({ ...seg, type: 'startFloor', hardcore: Boolean(a.hardcore) });
  }
  for (const uf of (a.upperFloors || [])) {
    list.push({ ...uf, type: 'upperFloor' });
  }
  return list;
}

function updateCamera(dt, snap = false) {
  if (typeof gameMode === 'undefined' || gameMode !== 'match' || !currentArena) return;
  const worldW = currentArena.width;
  const worldH = currentArena.height;

  const fitHeightZoom = H / (worldH + 35);
  const fitWidthZoom = W / worldW;
  const desiredZoom = currentArena.usePhotoOnly
    ? Math.max(fitWidthZoom, fitHeightZoom)
    : Math.max(0.56, Math.min(1.05, Math.max(fitWidthZoom * 0.96, fitHeightZoom)));

  camera.zoom = snap ? desiredZoom : camera.zoom + (desiredZoom - camera.zoom) * Math.min(1, 8 * dt);

  const viewW = W / camera.zoom;
  const viewH = H / camera.zoom;
  const peer = (typeof remotePeers !== 'undefined' && remotePeers.length > 0) ? remotePeers[0] : null;

  let focusX = player.x;
  let focusY = player.y;
  if (peer) {
    focusX = (player.x + peer.x) * 0.5;
    focusY = (player.y + peer.y) * 0.5;
  } else {
    focusY = Math.min(currentArena.startFloorY - 95, Math.max(240, player.y - 35));
  }

  const verticalBias = isMobileDevice() ? 0.52 : 0.54;
  const desiredX = worldW <= viewW
    ? (worldW - viewW) * 0.5
    : Math.max(0, Math.min(worldW - viewW, focusX - viewW * 0.5));
  const desiredY = worldH <= viewH
    ? (worldH - viewH) * 0.5
    : Math.max(0, Math.min(worldH - viewH, focusY - viewH * verticalBias));

  if (snap) {
    camera.x = desiredX;
    camera.y = desiredY;
  } else {
    const factor = Math.min(1, 10 * dt);
    camera.x += (desiredX - camera.x) * factor;
    camera.y += (desiredY - camera.y) * factor;
  }
}

function updateArenaPetals(dt) {
  if (!currentArena || !Array.isArray(currentArena.petals)) return;
  for (const pt of currentArena.petals) {
    pt.y += pt.speedY * dt;
    pt.x += pt.drift * dt;
    if (pt.y > currentArena.abyssY) {
      pt.y = 40;
      pt.x = Math.random() * currentArena.width;
    }
    if (pt.x < 32) pt.x = currentArena.width - 40;
    if (pt.x > currentArena.width - 32) pt.x = 40;
  }
}
