/* =============== ESTILOS BÁSICOS + LOJA COM PROVADOR E FUNDOS NO CANVAS =============== */
const SKINS = [
  {
    id: 'cyan_rat',
    name: 'Aether Ciano',
    category: 'skins',
    animal: 'rat',
    animalLabel: 'Rato Básico',
    price: 0,
    unlocked: true,
    body: '#38bdf8',
    ear: '#bae6fd',
    hat: '#eab308',
    hatShade: '#ca8a04',
    bgTheme: 'cyan'
  },
  {
    id: 'sakura_rat',
    name: 'Rato Sakura',
    category: 'skins',
    animal: 'rat',
    animalLabel: 'Rato Básico',
    price: 0,
    unlocked: true,
    body: '#f472b6',
    ear: '#fbcfe8',
    hat: '#f59e0b',
    hatShade: '#d97706',
    bgTheme: 'sakura'
  },
  {
    id: 'emerald_rat',
    name: 'Rato Esmeralda',
    category: 'skins',
    animal: 'rat',
    animalLabel: 'Rato Básico',
    price: 0,
    unlocked: true,
    body: '#34d399',
    ear: '#a7f3d0',
    hat: '#eab308',
    hatShade: '#ca8a04',
    bgTheme: 'emerald'
  },
  {
    id: 'gold_rat',
    name: 'Rato Solar',
    category: 'skins',
    animal: 'rat',
    animalLabel: 'Rato Básico',
    price: 0,
    unlocked: true,
    body: '#fbbf24',
    ear: '#fef08a',
    hat: '#d97706',
    hatShade: '#b45309',
    bgTheme: 'solar'
  },
  {
    id: 'indigo_rat',
    name: 'Rato Noturno',
    category: 'skins',
    animal: 'rat',
    animalLabel: 'Rato Básico',
    price: 0,
    unlocked: true,
    body: '#818cf8',
    ear: '#c7d2fe',
    hat: '#eab308',
    hatShade: '#ca8a04',
    bgTheme: 'night'
  },
  {
    id: 'coral_rat',
    name: 'Rato Coral',
    category: 'skins',
    animal: 'rat',
    animalLabel: 'Rato Básico',
    price: 0,
    unlocked: true,
    body: '#fb923c',
    ear: '#fed7aa',
    hat: '#eab308',
    hatShade: '#ca8a04',
    bgTheme: 'coral'
  }
];

const SHOP_ACCESSORIES = [
  {
    id: 'conical_hat',
    name: 'Conical Hat',
    category: 'accessories',
    subtitle: 'Chapéu Cônico',
    price: 0,
    unlocked: true,
    bgTheme: 'solar'
  }
];

const SHOP_EFFECTS = [
  {
    id: 'aura_default',
    name: 'Brilho Padrão',
    category: 'effects',
    subtitle: 'Aura de Arena',
    price: 0,
    unlocked: true,
    bgTheme: 'cyan'
  }
];

let currentSkin = SKINS[0];
let hasConicalHat = true;
let previewSkin = SKINS[0];
let previewConicalHat = true;
let previewYawAngle = 0;
let activeShopTab = 'skins';
let activeShopSection = 'shop';
let playerDisplayName = 'Jogador';
let lobbyReady = false;

const lobbyShowcaseEl = document.getElementById('lobby-showcase-ui');
const lobbyNameInputEl = document.getElementById('lobby-name-input');
const lobbySkinGridEl = document.getElementById('lobby-skin-grid');
const lobbySkinCountEl = document.getElementById('lobby-skin-count');
const shopSkinsGridEl = document.getElementById('shop-skins-grid');
const shopMySkinsCountEl = document.getElementById('shop-my-skins-count');
const heroTitleNameEl = document.getElementById('hero-title-name');
const heroSkinLabelEl = document.getElementById('hero-skin-label');
const lobbyRoomSummaryEl = document.getElementById('lobby-room-summary');
const lobbyWinsChipEl = document.getElementById('lobby-wins-chip');
const lobbySelectedInfoEl = document.getElementById('lobby-selected-info');
const roomsModalBackdropEl = document.getElementById('rooms-modal-backdrop');
const skinShopModalBackdropEl = document.getElementById('skin-shop-modal-backdrop');
const btnToggleConicalHatEl = document.getElementById('btn-toggle-conical-hat');
const shopHatStatusCaptionEl = document.getElementById('shop-hat-status-caption');
const shopHatBadgeEl = document.getElementById('shop-hat-badge');

if (lobbySkinCountEl) lobbySkinCountEl.textContent = String(SKINS.length);
if (shopMySkinsCountEl) shopMySkinsCountEl.textContent = `${SKINS.length} Skins`;

function getSkinById(id) {
  return SKINS.find(s => s.id === id) || SKINS[0];
}

function formatItemPrice(price) {
  if (typeof price === 'number' && price > 0) {
    return `${price} moedas`;
  }
  return '';
}

/* =============== CÓDIGO DA BANCADA DE SKINS =============== */
const EAR_CONFIG = { mode: 'long', rx: 4, ry: 9.5, y: -22, color: '#000000' };
const HAT_CONFIG = { type: 'kawaii', y: -2.5, color: '#322a2a' };
const BACK_CONFIG = { type: 'bow', x: -10.5, rot: -0.4 };
const BODY_RGB = { r: 0, g: 0, b: 0 };

function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

function shadeHex(hex, amount) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
  const clamp = v => Math.max(0, Math.min(255, v));
  return rgbToHex(clamp(((num >> 16) & 255) + amount), clamp(((num >> 8) & 255) + amount), clamp((num & 255) + amount));
}

function drawRoundedRect(context, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  context.beginPath();
  context.moveTo(x + rad, y);
  context.arcTo(x + w, y, x + w, y + h, rad);
  context.arcTo(x + w, y + h, x, y + h, rad);
  context.arcTo(x, y + h, x, y, rad);
  context.arcTo(x, y, x + w, y, rad);
  context.closePath();
}

function drawSingleStyledEar(context, x, y, rx, ry, rot, baseColor, isLong = false, t = 0) {
  context.save();
  context.translate(x, y);
  context.rotate(rot + (isLong ? Math.sin(t * 3.5) * 0.05 : 0));

  const grad = context.createLinearGradient(-rx, -ry, rx, ry);
  grad.addColorStop(0, shadeHex(baseColor, 36));
  grad.addColorStop(0.6, baseColor);
  grad.addColorStop(1, shadeHex(baseColor, -34));

  context.fillStyle = grad;
  context.strokeStyle = '#07101f';
  context.lineWidth = 1.8;
  context.beginPath();
  context.ellipse(0, 0, rx, ry, 0, 0, 6.283185);
  context.fill();
  context.stroke();

  context.fillStyle = shadeHex(baseColor, -18);
  context.beginPath();
  context.ellipse(0, ry * 0.12, rx * 0.46, ry * 0.58, 0, 0, 6.283185);
  context.fill();

  context.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  context.lineWidth = 0.9;
  context.beginPath();
  context.ellipse(-rx * 0.25, -ry * 0.2, rx * 0.35, ry * 0.5, 0, 0, 6.283185);
  context.stroke();

  context.restore();
}

function buildBenchConfig(skinObj, conicalHat) {
  const bodyHex = (BODY_RGB.r !== 0 || BODY_RGB.g !== 0 || BODY_RGB.b !== 0)
    ? rgbToHex(BODY_RGB.r, BODY_RGB.g, BODY_RGB.b)
    : ((skinObj && skinObj.body) || rgbToHex(BODY_RGB.r, BODY_RGB.g, BODY_RGB.b));

  return {
    backType: BACK_CONFIG.type,
    backX: BACK_CONFIG.x,
    backRot: BACK_CONFIG.rot,
    bodyColor: bodyHex,
    earMode: EAR_CONFIG.mode,
    earRx: EAR_CONFIG.rx,
    earRy: EAR_CONFIG.ry,
    earY: EAR_CONFIG.y,
    earColor: EAR_CONFIG.color === '#000000' && skinObj && skinObj.ear ? skinObj.ear : EAR_CONFIG.color,
    hatType: conicalHat ? HAT_CONFIG.type : 'none',
    hatY: HAT_CONFIG.y,
    hatColor: HAT_CONFIG.color
  };
}

function drawItemBackgroundCanvas(targetCanvas, theme = 'cyan', t = 0) {
  if (!targetCanvas) return;
  const ctx = targetCanvas.getContext('2d');
  const w = targetCanvas.width;
  const h = targetCanvas.height;
  ctx.clearRect(0, 0, w, h);

  const palettes = {
    cyan: ['#082f49', '#0369a1', '#22d3ee'],
    sakura: ['#4a1535', '#9d174d', '#f472b6'],
    emerald: ['#064e3b', '#047857', '#34d399'],
    solar: ['#451a03', '#b45309', '#fbbf24'],
    night: ['#1e1b4b', '#3730a3', '#818cf8'],
    coral: ['#431407', '#c2410c', '#fb923c']
  };
  const [c1, c2, accent] = palettes[theme] || palettes.cyan;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, c1);
  bg.addColorStop(0.6, c2);
  bg.addColorStop(1, '#07101f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.5, h * 0.45, 4, w * 0.5, h * 0.45, Math.max(w, h) * 0.65);
  glow.addColorStop(0, `${accent}44`);
  glow.addColorStop(1, 'rgba(7, 16, 31, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.strokeStyle = `${accent}55`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.48, Math.min(w, h) * 0.28 + Math.sin(t * 2) * 2, 0, 6.283185);
  ctx.stroke();

  for (let i = 0; i < 6; i++) {
    const px = ((i * 37 + t * 14) % (w - 12)) + 6;
    const py = ((i * 23 + Math.cos(t + i) * 6) % (h - 12)) + 6;
    ctx.fillStyle = `${accent}88`;
    ctx.beginPath();
    ctx.arc(px, py, (i % 2) + 1.2, 0, 6.283185);
    ctx.fill();
  }
  ctx.restore();
}

function drawBackPanel(context, sway = 0, t = 0, cfg = buildBenchConfig(previewSkin, previewConicalHat)) {
  if (cfg.backType === 'none') return;
  context.save();
  context.translate(cfg.backX, -1);
  context.rotate(cfg.backRot + sway * 0.03);

  if (cfg.backType === 'bamboo') {
    const grad = context.createLinearGradient(-3.6, 0, 3.6, 0);
    grad.addColorStop(0, '#14532d');
    grad.addColorStop(0.35, '#22c55e');
    grad.addColorStop(0.65, '#4ade80');
    grad.addColorStop(1, '#15803d');

    context.fillStyle = grad;
    context.strokeStyle = '#07101f';
    context.lineWidth = 1.75;
    drawRoundedRect(context, -3.5, -16.5, 7, 30.5, 2.6);
    context.fill();
    context.stroke();

    [-6.5, 3.5].forEach(ny => {
      context.strokeStyle = '#07101f';
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(-3.6, ny);
      context.lineTo(3.6, ny);
      context.stroke();

      context.strokeStyle = '#86efac';
      context.lineWidth = 0.9;
      context.beginPath();
      context.moveTo(-2.8, ny - 1.1);
      context.lineTo(2.8, ny - 1.1);
      context.stroke();
    });

    context.fillStyle = '#4ade80';
    context.strokeStyle = '#07101f';
    context.lineWidth = 1.2;
    context.beginPath();
    context.moveTo(3.2, -11);
    context.quadraticCurveTo(10.5, -15, 11.5, -9.5);
    context.quadraticCurveTo(7.2, -7.5, 3.2, -9.5);
    context.closePath();
    context.fill();
    context.stroke();

    context.beginPath();
    context.moveTo(-3.2, -3);
    context.quadraticCurveTo(-10.5, -6.5, -11.2, -1.5);
    context.quadraticCurveTo(-6.8, 0.2, -3.2, -1.5);
    context.closePath();
    context.fill();
    context.stroke();
  } else if (cfg.backType === 'bow') {
    context.strokeStyle = '#e2e8f0';
    context.lineWidth = 1.15;
    context.beginPath();
    context.moveTo(0, -16.5);
    context.lineTo(0, 16.5);
    context.stroke();

    const woodGrad = context.createLinearGradient(-10, -16, 0, 16);
    woodGrad.addColorStop(0, '#b45309');
    woodGrad.addColorStop(0.5, '#d97706');
    woodGrad.addColorStop(1, '#78350f');

    context.strokeStyle = '#07101f';
    context.lineWidth = 4.6;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(0, -16.5);
    context.quadraticCurveTo(-9.5, -8.5, -6.2, 0);
    context.quadraticCurveTo(-9.5, 8.5, 0, 16.5);
    context.stroke();

    context.strokeStyle = woodGrad;
    context.lineWidth = 2.8;
    context.beginPath();
    context.moveTo(0, -16.5);
    context.quadraticCurveTo(-9.5, -8.5, -6.2, 0);
    context.quadraticCurveTo(-9.5, 8.5, 0, 16.5);
    context.stroke();

    context.strokeStyle = '#facc15';
    context.lineWidth = 3.4;
    context.beginPath();
    context.moveTo(-6.3, -2.5);
    context.lineTo(-6.3, 2.5);
    context.stroke();

    context.strokeStyle = '#fde68a';
    context.lineWidth = 1.65;
    context.beginPath();
    context.moveTo(-2.2, 14);
    context.lineTo(-2.2, -18.5);
    context.stroke();

    context.fillStyle = '#38bdf8';
    context.beginPath();
    context.moveTo(-2.2, 13.5);
    context.lineTo(-5.2, 11);
    context.lineTo(-2.2, 9.5);
    context.closePath();
    context.fill();

    context.beginPath();
    context.moveTo(-2.2, 13.5);
    context.lineTo(0.8, 11);
    context.lineTo(-2.2, 9.5);
    context.closePath();
    context.fill();

    context.fillStyle = '#e2e8f0';
    context.strokeStyle = '#07101f';
    context.lineWidth = 1.2;
    context.beginPath();
    context.moveTo(-2.2, -22.5);
    context.lineTo(-5.8, -16.5);
    context.lineTo(1.4, -16.5);
    context.closePath();
    context.fill();
    context.stroke();
  } else if (cfg.backType === 'sword') {
    const shine = 0.65 + Math.sin(t * 4) * 0.25;

    const bladeGrad = context.createLinearGradient(-2.6, -24, 2.6, 6);
    bladeGrad.addColorStop(0, '#f8fafc');
    bladeGrad.addColorStop(0.45, '#cbd5e1');
    bladeGrad.addColorStop(1, '#64748b');

    context.fillStyle = bladeGrad;
    context.strokeStyle = '#07101f';
    context.lineWidth = 1.65;
    context.lineJoin = 'round';
    context.beginPath();
    context.moveTo(-2.5, 5.5);
    context.lineTo(-2.5, -18.5);
    context.lineTo(0, -24.5);
    context.lineTo(2.5, -18.5);
    context.lineTo(2.5, 5.5);
    context.closePath();
    context.fill();
    context.stroke();

    context.strokeStyle = `rgba(255, 255, 255, ${shine})`;
    context.lineWidth = 1.1;
    context.beginPath();
    context.moveTo(0, -22.5);
    context.lineTo(0, 4.5);
    context.stroke();

    const guardGrad = context.createLinearGradient(-7, 5.2, 7, 8.8);
    guardGrad.addColorStop(0, '#fef08a');
    guardGrad.addColorStop(0.5, '#facc15');
    guardGrad.addColorStop(1, '#ca8a04');
    context.fillStyle = guardGrad;
    drawRoundedRect(context, -7.2, 5.2, 14.4, 3.6, 1.6);
    context.fill();
    context.stroke();

    context.fillStyle = '#38bdf8';
    context.beginPath();
    context.arc(0, 7.0, 1.35, 0, 6.283185);
    context.fill();

    context.fillStyle = '#7c2d12';
    drawRoundedRect(context, -2.1, 8.8, 4.2, 6.4, 1.2);
    context.fill();
    context.stroke();

    context.fillStyle = '#facc15';
    context.beginPath();
    context.arc(0, 15.8, 2.2, 0, 6.283185);
    context.fill();
    context.stroke();
  }

  context.restore();
}

function drawBodyPanel(context, bodyRgb, t = 0, strokeColor = '#ffffff', lineWidth = 2.1, showTail = true, tailWave = 0, facing = 1) {
  const tDir = facing === 0 ? 1 : facing;
  context.save();
  if (showTail) {
    context.strokeStyle = bodyRgb;
    context.lineWidth = 2.4;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(-tDir * 12, 8);
    context.quadraticCurveTo(-tDir * 22, 5 + (tailWave || Math.sin(t * 4) * 3), -tDir * 24, -4);
    context.stroke();
  }

  context.fillStyle = bodyRgb;
  drawRoundedRect(context, -13, -13, 26, 26, 8);
  context.fill();
  context.lineWidth = lineWidth;
  context.strokeStyle = strokeColor;
  context.stroke();

  const ex = facing * 4;
  context.fillStyle = '#090d16';
  context.beginPath();
  context.arc(ex - 3.5, 0.5, 2.5, 0, 6.283185);
  context.arc(ex + 3.5, 0.5, 2.5, 0, 6.283185);
  context.fill();

  context.fillStyle = '#ffffff';
  context.beginPath();
  context.arc(ex - 4.3, -0.3, 0.85, 0, 6.283185);
  context.arc(ex + 2.7, -0.3, 0.85, 0, 6.283185);
  context.fill();
  context.restore();
}

function drawEarsPanel(context, airLift = 0, t = 0, cfg = buildBenchConfig(previewSkin, previewConicalHat)) {
  if (cfg.earMode === 'off') return;
  const lift = airLift * 0.45;
  context.save();

  if (cfg.earMode === 'panda') {
    const r = Math.max(3.6, cfg.earRx + 1.5);
    [-8.8, 8.8].forEach((ex, idx) => {
      context.save();
      context.translate(ex, cfg.earY + 4.5 - lift);
      context.rotate(idx === 0 ? -0.18 : 0.18);

      const grad = context.createRadialGradient(-r * 0.25, -r * 0.25, 0.5, 0, 0, r);
      grad.addColorStop(0, '#334155');
      grad.addColorStop(0.7, '#0f172a');
      grad.addColorStop(1, '#020617');
      context.fillStyle = grad;
      context.strokeStyle = '#f8fafc';
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(0, 0, r, 0, 6.283185);
      context.fill();
      context.stroke();

      context.fillStyle = 'rgba(255, 255, 255, 0.16)';
      context.beginPath();
      context.arc(-r * 0.28, -r * 0.28, r * 0.35, 0, 6.283185);
      context.fill();
      context.restore();
    });
    context.restore();
    return;
  }

  const isLong = cfg.earMode === 'long';
  const ry = isLong ? Math.max(cfg.earRy, 7.6) : cfg.earRy;
  const rx = isLong ? Math.max(2.4, cfg.earRx * 0.92) : cfg.earRx;
  const spreadX = isLong ? 6.4 : 5.5;

  drawSingleStyledEar(context, -spreadX, cfg.earY - lift, rx, ry, -0.22, cfg.earColor, isLong, t);
  drawSingleStyledEar(context, spreadX, cfg.earY - lift, rx, ry, 0.22, cfg.earColor, isLong, t);

  context.restore();
}

function drawHatPanel(context, airLift = 0, t = 0, cfg = buildBenchConfig(previewSkin, previewConicalHat)) {
  if (cfg.hatType === 'none') return;
  const lift = airLift * 0.55 + cfg.hatY;
  context.save();

  if (cfg.hatType === 'conical') {
    const baseY = -11.5 - lift;
    const peakY = -23.0 - lift;
    const grad = context.createLinearGradient(-18, peakY, 18, baseY);
    grad.addColorStop(0, shadeHex(cfg.hatColor, 45));
    grad.addColorStop(0.55, cfg.hatColor);
    grad.addColorStop(1, shadeHex(cfg.hatColor, -40));

    context.strokeStyle = '#fde68a';
    context.lineWidth = 1.1;
    context.beginPath();
    context.moveTo(-7.5, baseY + 1.5);
    context.lineTo(-5.5, baseY + 8);
    context.moveTo(7.5, baseY + 1.5);
    context.lineTo(5.5, baseY + 8);
    context.stroke();

    context.fillStyle = grad;
    context.strokeStyle = '#07101f';
    context.lineWidth = 1.85;
    context.lineJoin = 'round';
    context.beginPath();
    context.moveTo(0, peakY);
    context.quadraticCurveTo(9.8, baseY - 4.4, 19.2, baseY);
    context.quadraticCurveTo(0, baseY + 3.8, -19.2, baseY);
    context.quadraticCurveTo(-9.8, baseY - 4.4, 0, peakY);
    context.closePath();
    context.fill();
    context.stroke();

    context.strokeStyle = 'rgba(15, 23, 42, 0.28)';
    context.lineWidth = 0.9;
    [-9, -4.5, 4.5, 9].forEach(nx => {
      context.beginPath();
      context.moveTo(0, peakY + 1.2);
      context.quadraticCurveTo(nx * 0.7, (peakY + baseY) * 0.52, nx * 1.85, baseY + 0.5);
      context.stroke();
    });

    context.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    context.lineWidth = 1.2;
    context.beginPath();
    context.moveTo(0, peakY + 1.5);
    context.quadraticCurveTo(-4.5, (peakY + baseY) * 0.45, -10.5, baseY - 1.5);
    context.stroke();
  } else if (cfg.hatType === 'wizard') {
    const baseY = -12 - lift;
    const coneGrad = context.createLinearGradient(-12, -30 - lift, 12, baseY);
    coneGrad.addColorStop(0, shadeHex(cfg.hatColor, 42));
    coneGrad.addColorStop(0.6, cfg.hatColor);
    coneGrad.addColorStop(1, shadeHex(cfg.hatColor, -42));

    context.fillStyle = coneGrad;
    context.strokeStyle = '#07101f';
    context.lineWidth = 1.85;
    context.beginPath();
    context.moveTo(0, -30.5 - lift);
    context.bezierCurveTo(6.5, -24 - lift, 10.5, -16 - lift, 12.2, baseY);
    context.lineTo(-12.2, baseY);
    context.bezierCurveTo(-9.5, -17 - lift, -4, -24 - lift, 0, -30.5 - lift);
    context.closePath();
    context.fill();
    context.stroke();

    context.fillStyle = '#facc15';
    context.beginPath();
    context.moveTo(-11.8, baseY - 2.6);
    context.lineTo(11.8, baseY - 2.6);
    context.lineTo(12.2, baseY);
    context.lineTo(-12.2, baseY);
    context.closePath();
    context.fill();

    const brimGrad = context.createLinearGradient(0, baseY - 3, 0, baseY + 4);
    brimGrad.addColorStop(0, shadeHex(cfg.hatColor, 20));
    brimGrad.addColorStop(1, shadeHex(cfg.hatColor, -36));
    context.fillStyle = brimGrad;
    context.beginPath();
    context.ellipse(0, baseY, 17.8, 3.9, 0, 0, 6.283185);
    context.fill();
    context.stroke();

    const starY = -17.5 - lift;
    const twinkle = 0.88 + Math.sin(t * 5) * 0.14;
    context.save();
    context.translate(0, starY);
    context.scale(twinkle, twinkle);
    context.fillStyle = '#fef08a';
    context.strokeStyle = '#ca8a04';
    context.lineWidth = 0.8;
    context.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? 3.5 : 1.3;
      const ang = (i * Math.PI) / 4;
      const sx = Math.cos(ang) * rad;
      const sy = Math.sin(ang) * rad;
      if (i === 0) context.moveTo(sx, sy);
      else context.lineTo(sx, sy);
    }
    context.closePath();
    context.fill();
    context.stroke();
    context.restore();
  } else if (cfg.hatType === 'kawaii') {
    const baseY = -12 - lift;
    const hatGrad = context.createLinearGradient(0, baseY - 16, 0, baseY + 1);
    hatGrad.addColorStop(0, shadeHex(cfg.hatColor, 38));
    hatGrad.addColorStop(0.6, cfg.hatColor);
    hatGrad.addColorStop(1, shadeHex(cfg.hatColor, -32));

    context.fillStyle = hatGrad;
    context.strokeStyle = '#07101f';
    context.lineWidth = 1.8;

    [-11.5, 11.5].forEach((kx, idx) => {
      const dir = idx === 0 ? -1 : 1;
      context.beginPath();
      context.moveTo(kx - dir * 3.5, baseY - 7.5);
      context.lineTo(kx + dir * 2.2, baseY - 16.5);
      context.lineTo(kx + dir * 5.8, baseY - 8.2);
      context.closePath();
      context.fill();
      context.stroke();

      context.fillStyle = '#fbcfe8';
      context.beginPath();
      context.moveTo(kx - dir * 1.5, baseY - 8.2);
      context.lineTo(kx + dir * 1.8, baseY - 13.8);
      context.lineTo(kx + dir * 4.0, baseY - 8.6);
      context.closePath();
      context.fill();
      context.fillStyle = hatGrad;
    });

    drawRoundedRect(context, -14, baseY - 9, 28, 9.8, 5);
    context.fill();
    context.stroke();

    context.fillStyle = 'rgba(255, 255, 255, 0.45)';
    context.beginPath();
    context.ellipse(-8.5, baseY - 4.2, 2.4, 1.3, 0, 0, 6.283185);
    context.ellipse(8.5, baseY - 4.2, 2.4, 1.3, 0, 0, 6.283185);
    context.fill();

    context.fillStyle = '#fde047';
    context.strokeStyle = '#07101f';
    context.lineWidth = 1.1;
    context.beginPath();
    context.moveTo(0, baseY - 4.5);
    context.lineTo(-4.8, baseY - 7.2);
    context.lineTo(-4.8, baseY - 1.8);
    context.closePath();
    context.fill();
    context.stroke();

    context.beginPath();
    context.moveTo(0, baseY - 4.5);
    context.lineTo(4.8, baseY - 7.2);
    context.lineTo(4.8, baseY - 1.8);
    context.closePath();
    context.fill();
    context.stroke();

    context.fillStyle = '#facc15';
    context.beginPath();
    context.arc(0, baseY - 4.5, 1.7, 0, 6.283185);
    context.fill();
  } else if (cfg.hatType === 'aquarium') {
    context.translate(0, -14 - lift * 0.4);

    context.save();
    context.beginPath();
    context.arc(0, 0, 10.6, 0, 6.283185);
    context.clip();

    const waterGrad = context.createLinearGradient(0, -2, 0, 11);
    waterGrad.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
    waterGrad.addColorStop(1, 'rgba(2, 132, 199, 0.72)');
    context.fillStyle = waterGrad;
    context.fillRect(-14, -2.2, 28, 16);

    context.strokeStyle = 'rgba(224, 242, 254, 0.85)';
    context.lineWidth = 1.2;
    context.beginPath();
    for (let wx = -11; wx <= 11; wx += 2) {
      const wy = -2.2 + Math.sin(t * 4 + wx * 0.5) * 0.9;
      if (wx === -11) context.moveTo(wx, wy);
      else context.lineTo(wx, wy);
    }
    context.stroke();

    context.strokeStyle = '#22c55e';
    context.lineWidth = 1.6;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(-5.5, 10);
    context.quadraticCurveTo(-7.5, 5, -5, 2.5);
    context.stroke();

    const swimPhase = Math.sin(t * 4.2);
    const fishX = swimPhase * 4.0;
    const fishY = 2.6 + Math.cos(t * 5.8) * 1.4;
    const dir = swimPhase >= 0 ? 1 : -1;

    context.save();
    context.translate(fishX, fishY);
    context.scale(dir, 1);

    context.fillStyle = '#f97316';
    context.beginPath();
    context.moveTo(-3.2, 0);
    context.lineTo(-6.6, -2.6);
    context.lineTo(-5.6, 0);
    context.lineTo(-6.6, 2.6);
    context.closePath();
    context.fill();

    context.fillStyle = '#fb923c';
    context.beginPath();
    context.ellipse(0, 0, 3.8, 2.2, 0, 0, 6.283185);
    context.fill();

    context.fillStyle = '#0f172a';
    context.beginPath();
    context.arc(2.0, -0.4, 0.65, 0, 6.283185);
    context.fill();
    context.restore();

    context.fillStyle = 'rgba(240, 249, 255, 0.75)';
    const b1Y = 6 - ((t * 7) % 8);
    const b2Y = 4 - ((t * 5 + 3) % 7);
    context.beginPath();
    context.arc(4.5, b1Y, 1.1, 0, 6.283185);
    context.arc(2.5, b2Y, 0.8, 0, 6.283185);
    context.fill();

    context.restore();

    context.strokeStyle = '#bae6fd';
    context.fillStyle = 'rgba(224, 242, 254, 0.14)';
    context.lineWidth = 1.9;
    context.beginPath();
    context.arc(0, 0, 11.2, 0, 6.283185);
    context.fill();
    context.stroke();

    context.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    context.lineWidth = 1.4;
    context.beginPath();
    context.arc(0, 0, 8.6, Math.PI * 1.15, Math.PI * 1.48);
    context.stroke();

    context.fillStyle = '#475569';
    context.strokeStyle = '#07101f';
    context.lineWidth = 1.5;
    drawRoundedRect(context, -7.8, -13.4, 15.6, 3.2, 1.6);
    context.fill();
    context.stroke();
  }

  context.restore();
}

function drawCharacterSprite(context, skinObj, options = {}) {
  const {
    earLift = 0,
    bambooSway = 0,
    facing = 1,
    strokeColor = '#ffffff',
    lineWidth = 2.1,
    showTail = false,
    tailWave = 0,
    conicalHat = true
  } = options;

  const t = performance.now() * 0.001;
  const cfg = buildBenchConfig(skinObj, conicalHat);

  drawBackPanel(context, bambooSway, t, cfg);
  drawBodyPanel(context, cfg.bodyColor, t, strokeColor, lineWidth, showTail, tailWave, facing);
  drawHatPanel(context, earLift, t, cfg);
  drawEarsPanel(context, earLift, t, cfg);
}

function drawAvatarPortrait(targetCanvas, skinObj, conicalHat = true) {
  if (!targetCanvas) return;
  const actx = targetCanvas.getContext('2d');
  const cw = targetCanvas.width;
  const ch = targetCanvas.height;
  actx.clearRect(0, 0, cw, ch);

  drawItemBackgroundCanvas(targetCanvas, (skinObj && skinObj.bgTheme) || 'cyan', performance.now() * 0.001);

  actx.save();
  actx.translate(cw * 0.52, ch * 0.66);
  const sc = Math.min(cw, ch) / 66;
  actx.scale(sc, sc);
  drawCharacterSprite(actx, skinObj, {
    earLift: 0,
    bambooSway: 0,
    facing: 0,
    strokeColor: '#ffffff',
    lineWidth: 1.9,
    conicalHat
  });
  actx.restore();
}

function drawHeroShowcaseCanvas(nowSec) {
  const heroCanvas = document.getElementById('hero-preview-canvas');
  if (!heroCanvas) return;
  const hctx = heroCanvas.getContext('2d');
  const cw = heroCanvas.width;
  const ch = heroCanvas.height;
  hctx.clearRect(0, 0, cw, ch);

  const bob = Math.sin(nowSec * 3.4) * 5;
  const earWiggle = Math.cos(nowSec * 5.2) * 1.4;
  const bambooSway = Math.sin(nowSec * 2.8);

  hctx.save();
  hctx.translate(cw * 0.52, ch * 0.60 + bob);
  hctx.scale(2.55, 2.55);

  drawCharacterSprite(hctx, currentSkin, {
    earLift: earWiggle * 0.6,
    bambooSway,
    facing: 0,
    strokeColor: '#ffffff',
    lineWidth: 2.1,
    showTail: true,
    tailWave: Math.sin(nowSec * 4) * 3,
    conicalHat: hasConicalHat
  });

  hctx.restore();
}

function drawShopFittingStage(targetCanvas = document.getElementById('shop-preview-avatar')) {
  if (!targetCanvas) return;
  const ctx = targetCanvas.getContext('2d');
  const w = targetCanvas.width;
  const h = targetCanvas.height;
  const t = performance.now() * 0.001;

  drawItemBackgroundCanvas(targetCanvas, (previewSkin && previewSkin.bgTheme) || 'cyan', t);

  ctx.save();
  ctx.translate(w * 0.5, h * 0.76);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, Math.min(w, h) * 0.32, Math.min(w, h) * 0.085, 0, 0, 6.283185);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const bob = Math.sin(t * 3.2) * 3;
  const facingFromYaw = Math.abs(Math.sin(previewYawAngle)) < 0.35 ? 0 : (Math.sin(previewYawAngle) > 0 ? 1 : -1);
  const scaleXFromYaw = Math.max(0.35, Math.abs(Math.cos(previewYawAngle)));

  ctx.save();
  ctx.translate(w * 0.52, h * 0.58 + bob);
  const baseScale = Math.min(w, h) / 56;
  ctx.scale(baseScale * scaleXFromYaw, baseScale);
  drawCharacterSprite(ctx, previewSkin, {
    earLift: Math.cos(t * 4.5) * 0.9,
    bambooSway: Math.sin(t * 2.6),
    facing: facingFromYaw,
    strokeColor: '#ffffff',
    lineWidth: 2.0,
    showTail: true,
    tailWave: Math.sin(t * 4) * 2.5,
    conicalHat: previewConicalHat
  });
  ctx.restore();
}

function syncConicalHatUI() {
  if (btnToggleConicalHatEl) {
    btnToggleConicalHatEl.textContent = hasConicalHat ? 'Desequipar' : 'Equipar';
    btnToggleConicalHatEl.classList.toggle('equipped', hasConicalHat);
    btnToggleConicalHatEl.classList.toggle('unequipped', !hasConicalHat);
  }
  if (shopHatStatusCaptionEl) {
    shopHatStatusCaptionEl.textContent = hasConicalHat
      ? 'Conical Hat: Equipado'
      : 'Conical Hat: Desequipado';
  }
  if (shopHatBadgeEl) {
    shopHatBadgeEl.textContent = hasConicalHat ? 'Equipado' : 'Desequipado';
  }
  if (heroSkinLabelEl) {
    heroSkinLabelEl.textContent = hasConicalHat
      ? `${currentSkin.name} • Conical Hat Equipado`
      : `${currentSkin.name} • Sem Conical Hat`;
  }
}

function renderLobbySkins() {
  if (lobbySkinGridEl) {
    lobbySkinGridEl.innerHTML = SKINS.map(s => {
      const isEquipped = s.id === currentSkin.id;
      return `
        <div class="lobby-skin-swatch ${isEquipped ? 'equipped' : ''}" title="${s.name} (Minhas Skins)">
          <span class="color-dot" style="background:${s.body}"></span>
        </div>
      `;
    }).join('');
  }

  syncConicalHatUI();
  drawAvatarPortrait(document.getElementById('lobby-top-avatar'), currentSkin, hasConicalHat);
  drawAvatarPortrait(document.getElementById('ui-player-avatar'), currentSkin, hasConicalHat);
  renderSkinShopModal();
  if (typeof renderGlobalRanking === 'function') {
    renderGlobalRanking();
  }
}

function getItemsForCurrentTab() {
  if (activeShopTab === 'accessories') return SHOP_ACCESSORIES;
  if (activeShopTab === 'effects') return SHOP_EFFECTS;
  if (activeShopSection === 'mine') {
    return SKINS.filter(s => s.unlocked !== false);
  }
  return SKINS;
}

function renderSkinShopModal() {
  const titleEl = document.getElementById('shop-active-skin-title');
  if (titleEl) {
    titleEl.textContent = `${previewSkin.name} • ${previewSkin.animalLabel}`;
  }
  syncConicalHatUI();
  drawShopFittingStage();

  if (!shopSkinsGridEl) return;
  const items = getItemsForCurrentTab();

  shopSkinsGridEl.innerHTML = items.map(item => {
    const isSkin = activeShopTab === 'skins';
    const isEquipped = isSkin && item.id === currentSkin.id;
    const isPreviewing = isSkin && item.id === previewSkin.id;
    const priceLabel = formatItemPrice(item.price);

    return `
      <div class="shop-skin-item ${isEquipped ? 'equipped' : ''} ${isPreviewing ? 'previewing' : ''}" onclick="previewSkinInShop('${item.id}')">
        <canvas class="shop-card-bg-canvas" width="140" height="90" data-theme="${item.bgTheme || 'cyan'}"></canvas>
        <span class="shop-skin-name">
          <span class="color-dot" style="background:${item.body || '#38bdf8'}"></span>
          <span>${item.name}</span>
        </span>
        ${priceLabel ? `<span class="shop-skin-price">${priceLabel}</span>` : ''}
        <button type="button" class="shop-skin-badge" onclick="event.stopPropagation(); equipSkinFromShop('${item.id}')">
          ${isEquipped ? 'Equipado' : 'Equipar'}
        </button>
      </div>
    `;
  }).join('');

  shopSkinsGridEl.querySelectorAll('.shop-card-bg-canvas').forEach(c => {
    drawItemBackgroundCanvas(c, c.dataset.theme, performance.now() * 0.001);
  });
}

window.previewSkinInShop = function(id) {
  previewSkin = getSkinById(id);
  renderSkinShopModal();
};

window.rotateShopPreview360 = function() {
  previewYawAngle += Math.PI * 0.5;
  drawShopFittingStage();
};

window.setShopCategoryTab = function(tabName) {
  activeShopTab = tabName;
  renderSkinShopModal();
};

window.setShopSectionTab = function(sectionName) {
  activeShopSection = sectionName;
  renderSkinShopModal();
};

window.equipSkinFromShop = function(id) {
  if (typeof markUserInteraction === 'function') markUserInteraction();
  currentSkin = getSkinById(id);
  previewSkin = currentSkin;
  renderLobbySkins();
  if (typeof playTone === 'function') playTone(540, 'sine', 0.09, 0.05, 140);
  if (typeof sendSocket === 'function') {
    sendSocket({
      type: 'hello',
      token: typeof authToken !== 'undefined' ? authToken : undefined,
      name: playerDisplayName,
      skinId: currentSkin.id,
      hasConicalHat: Boolean(hasConicalHat)
    });
  }
  if (typeof savePlayerProgress === 'function') savePlayerProgress(true);
};

function toggleConicalHat() {
  if (typeof markUserInteraction === 'function') markUserInteraction();
  hasConicalHat = !hasConicalHat;
  previewConicalHat = hasConicalHat;
  renderLobbySkins();
  if (typeof playTone === 'function') {
    playTone(hasConicalHat ? 620 : 380, 'triangle', 0.09, 0.055, hasConicalHat ? 150 : -110);
  }
  if (typeof sendSocket === 'function') {
    sendSocket({
      type: 'hello',
      token: typeof authToken !== 'undefined' ? authToken : undefined,
      name: playerDisplayName,
      skinId: currentSkin.id,
      hasConicalHat: Boolean(hasConicalHat)
    });
  }
  if (typeof savePlayerProgress === 'function') savePlayerProgress(true);
  if (typeof gameMode !== 'undefined' && gameMode === 'match' && typeof sendSocket === 'function') {
    sendSocket({
      type: 'state',
      x: Math.round(player.x),
      y: Math.round(player.y),
      vx: Math.round(player.vx),
      vy: Math.round(player.vy),
      facing: player.facing,
      mode: gameMode,
      hasConicalHat: Boolean(hasConicalHat)
    });
  }
}

if (btnToggleConicalHatEl) {
  btnToggleConicalHatEl.addEventListener('click', toggleConicalHat);
}

function openSkinShopModal() {
  if (typeof markUserInteraction === 'function') markUserInteraction();
  previewSkin = currentSkin;
  previewConicalHat = hasConicalHat;
  renderSkinShopModal();
  if (skinShopModalBackdropEl) skinShopModalBackdropEl.classList.add('open');
}

function closeSkinShopModal() {
  if (skinShopModalBackdropEl) skinShopModalBackdropEl.classList.remove('open');
}

const btnOpenShop = document.getElementById('btn-open-skin-shop');
const btnCloseShop = document.getElementById('btn-close-skin-shop');
if (btnOpenShop) btnOpenShop.addEventListener('click', openSkinShopModal);
if (btnCloseShop) btnCloseShop.addEventListener('click', closeSkinShopModal);
if (skinShopModalBackdropEl) {
  skinShopModalBackdropEl.addEventListener('click', e => {
    if (e.target === skinShopModalBackdropEl) closeSkinShopModal();
  });
}
