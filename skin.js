/* =============== ESTILOS BÁSICOS + LOJA COM PROVADOR FLUTUANTE =============== */
const SKINS = [];

const SHOP_ACCESSORIES = [
  {
    id: 'conical_hat',
    name: 'Conical Hat',
    category: 'accessories',
    subtitle: 'Chapéu Cônico',
    price: 100,
    unlocked: true,
    bgTheme: 'solar'
  }
];

const SHOP_EFFECTS = [];

const DEFAULT_BASE_MODEL = {
  id: 'base_model',
  name: 'Modelo Base',
  category: 'skins',
  animal: 'rat',
  animalLabel: 'Personagem',
  price: 0,
  unlocked: true,
  body: '#38bdf8',
  ear: '#bae6fd',
  hat: '#eab308',
  hatShade: '#ca8a04',
  bgTheme: 'cyan'
};

let playerCoins = 500;
let currentSkin = DEFAULT_BASE_MODEL;
let hasConicalHat = false;
let currentEffectId = null;
let previewSkin = DEFAULT_BASE_MODEL;
let previewConicalHat = false;
let previewEffectId = null;
let previewYawAngle = 0;
let activeShopTab = 'accessories';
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

function getHeadAccessoryBoxEl() {
  return (
    document.getElementById('shop-head-accessory-box') ||
    document.getElementById('shop-accessory-box') ||
    document.querySelector('[data-head-accessory-box]') ||
    (btnToggleConicalHatEl ? btnToggleConicalHatEl.closest('.shop-accessory-card, .head-accessory-panel, .shop-card, div[class*="accessory"]') : null)
  );
}

function getAllCatalogItems() {
  return [...SKINS, ...SHOP_ACCESSORIES, ...SHOP_EFFECTS];
}

function getSkinById(id) {
  return SKINS.find(s => s.id === id) || DEFAULT_BASE_MODEL;
}

function getItemById(id) {
  return getAllCatalogItems().find(item => item.id === id) || null;
}

function formatItemPrice(price) {
  if (typeof price === 'number' && price > 0) {
    return `${price} moedas`;
  }
  return 'Grátis';
}

function getSellValue(item) {
  const base = typeof item.price === 'number' && item.price > 0 ? item.price : 50;
  return Math.max(10, Math.floor(base * 0.5));
}

function isItemEquipped(item) {
  if (!item || !item.unlocked) return false;
  if (item.category === 'skins') return currentSkin.id === item.id;
  if (item.category === 'accessories' && item.id === 'conical_hat') return Boolean(hasConicalHat);
  if (item.category === 'effects') return currentEffectId === item.id;
  return false;
}

function updateOwnedCounters() {
  const ownedSkinsCount = SKINS.filter(s => s.unlocked).length;
  const totalOwnedCount = getAllCatalogItems().filter(i => i.unlocked).length;
  if (lobbySkinCountEl) lobbySkinCountEl.textContent = String(ownedSkinsCount);
  if (shopMySkinsCountEl) shopMySkinsCountEl.textContent = `${totalOwnedCount} ${totalOwnedCount === 1 ? 'Item' : 'Itens'}`;
}

updateOwnedCounters();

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
  }

  context.restore();
}

/* Desenha APENAS o ícone/desenho do item (sem modelo do personagem) */
function drawIsolatedShopItem(targetCanvas, item, phaseIndex = 0) {
  if (!targetCanvas || !item) return;
  const ctx = targetCanvas.getContext('2d');
  const w = targetCanvas.width;
  const h = targetCanvas.height;
  const t = performance.now() * 0.001;
  const floatY = Math.sin(t * 2.6 + phaseIndex) * 1.2;

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w * 0.5, h * 0.5 + floatY);

  if (item.id === 'conical_hat' || item.category === 'accessories') {
    ctx.scale(1.25, 1.25);
    const hatColor = HAT_CONFIG.color || '#eab308';
    const grad = ctx.createLinearGradient(-18, -14, 18, 12);
    grad.addColorStop(0, shadeHex(hatColor, 42));
    grad.addColorStop(0.6, hatColor);
    grad.addColorStop(1, shadeHex(hatColor, -35));

    ctx.fillStyle = grad;
    ctx.strokeStyle = '#07101f';
    ctx.lineWidth = 1.9;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.quadraticCurveTo(10, -2, 19, 6);
    ctx.quadraticCurveTo(0, 11, -19, 6);
    ctx.quadraticCurveTo(-10, -2, 0, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-11, 4);
    ctx.quadraticCurveTo(0, 7.5, 11, 4);
    ctx.stroke();
  }

  ctx.restore();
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
    conicalHat = false
  } = options;

  const t = performance.now() * 0.001;
  const cfg = buildBenchConfig(skinObj, conicalHat);

  drawBackPanel(context, bambooSway, t, cfg);
  drawBodyPanel(context, cfg.bodyColor, t, strokeColor, lineWidth, showTail, tailWave, facing);
  drawHatPanel(context, earLift, t, cfg);
  drawEarsPanel(context, earLift, t, cfg);
}

function drawAvatarPortrait(targetCanvas, skinObj, conicalHat = false, phaseIndex = 0) {
  if (!targetCanvas) return;
  const actx = targetCanvas.getContext('2d');
  const cw = targetCanvas.width;
  const ch = targetCanvas.height;
  const t = performance.now() * 0.001;
  const floatY = Math.sin(t * 3.1 + phaseIndex * 1.1) * 2.6;

  actx.clearRect(0, 0, cw, ch);

  actx.save();
  actx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  actx.beginPath();
  actx.ellipse(cw * 0.5, ch * 0.85, cw * 0.22 - Math.abs(floatY) * 0.6, 3.2, 0, 0, 6.283185);
  actx.fill();
  actx.restore();

  actx.save();
  actx.translate(cw * 0.52, ch * 0.62 + floatY);
  const sc = Math.min(cw, ch) / 72;
  actx.scale(sc, sc);
  drawCharacterSprite(actx, skinObj, {
    earLift: Math.sin(t * 4 + phaseIndex) * 0.8,
    bambooSway: Math.sin(t * 3 + phaseIndex) * 0.4,
    facing: 0,
    strokeColor: '#ffffff',
    lineWidth: 1.9,
    showTail: true,
    tailWave: Math.sin(t * 5 + phaseIndex) * 1.8,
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
  const sctx = targetCanvas.getContext('2d');
  const w = targetCanvas.width;
  const h = targetCanvas.height;
  const t = performance.now() * 0.001;

  sctx.clearRect(0, 0, w, h);

  const bob = Math.sin(t * 3.2) * 4.5;
  const facingFromYaw = Math.abs(Math.sin(previewYawAngle)) < 0.35 ? 0 : (Math.sin(previewYawAngle) > 0 ? 1 : -1);
  const scaleXFromYaw = Math.max(0.32, Math.abs(Math.cos(previewYawAngle)));

  sctx.save();
  sctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
  sctx.beginPath();
  sctx.ellipse(w * 0.5, h * 0.85, Math.min(w, h) * 0.25 - Math.abs(bob) * 0.8, 5.5, 0, 0, 6.283185);
  sctx.fill();
  sctx.restore();

  sctx.save();
  sctx.translate(w * 0.52, h * 0.57 + bob);
  const baseScale = (Math.min(w, h) / 48) * 1.15;
  sctx.scale(baseScale * scaleXFromYaw, baseScale);
  drawCharacterSprite(sctx, previewSkin, {
    earLift: Math.cos(t * 4.5) * 1.1,
    bambooSway: Math.sin(t * 2.6) * 0.6,
    facing: facingFromYaw,
    strokeColor: '#ffffff',
    lineWidth: 2.1,
    showTail: true,
    tailWave: Math.sin(t * 4) * 2.5,
    conicalHat: previewConicalHat
  });
  sctx.restore();
}

function syncConicalHatUI() {
  const headBoxEl = getHeadAccessoryBoxEl();
  if (headBoxEl) {
    // O bloco/botão de equipar acessório de cabeça só aparece em "Minhas Skins", nunca na "Loja de Skins"
    headBoxEl.style.display = activeShopSection === 'mine' ? '' : 'none';
  }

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
  updateOwnedCounters();

  if (lobbySkinGridEl) {
    const ownedSkins = SKINS.filter(s => s.unlocked);
    lobbySkinGridEl.innerHTML = ownedSkins.map(s => {
      const isEquipped = s.id === currentSkin.id;
      return `
        <div class="lobby-skin-swatch ${isEquipped ? 'equipped' : ''}" title="${s.name}">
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
  let baseList = [];
  if (activeShopTab === 'skins') baseList = SKINS;
  else if (activeShopTab === 'accessories') baseList = SHOP_ACCESSORIES;
  else if (activeShopTab === 'effects') baseList = SHOP_EFFECTS;

  if (activeShopSection === 'mine') {
    return baseList.filter(item => Boolean(item.unlocked));
  }
  return baseList;
}

function animateShopAvatars() {
  if (!shopSkinsGridEl) return;
  shopSkinsGridEl.querySelectorAll('.shop-skin-avatar').forEach((canvasEl, idx) => {
    const itemId = canvasEl.dataset.skinId;
    const itemObj = getItemById(itemId);
    if (itemObj) {
      drawIsolatedShopItem(canvasEl, itemObj, idx);
    }
  });
}

function getActivePreviewLabel() {
  const hatLabel = previewConicalHat ? 'Conical Hat' : 'Sem Hat';
  return `${previewSkin.name} • ${hatLabel}`;
}

function renderSkinShopModal() {
  const titleEl = document.getElementById('shop-active-skin-title');
  if (titleEl) {
    titleEl.textContent = getActivePreviewLabel();
  }
  syncConicalHatUI();
  drawShopFittingStage();

  if (!shopSkinsGridEl) return;
  const items = getItemsForCurrentTab();
  const isMineSection = activeShopSection === 'mine';

  if (items.length === 0) {
    const emptyMsg = activeShopTab === 'skins'
      ? 'Nenhuma skin disponível no momento.'
      : (isMineSection ? 'Você ainda não possui itens nesta aba.' : 'Nenhum item disponível nesta aba.');
    shopSkinsGridEl.innerHTML = `
      <div style="grid-column:1/-1;padding:20px;text-align:center;opacity:0.75;font-size:12px;">
        ${emptyMsg}
      </div>
    `;
    return;
  }

  shopSkinsGridEl.innerHTML = items.map(item => {
    const owned = Boolean(item.unlocked);
    const equipped = isItemEquipped(item);
    const isPreviewing = item.id === 'conical_hat' && previewConicalHat;
    const priceLabel = formatItemPrice(item.price);
    const sellValue = getSellValue(item);

    let actionButtonHtml = '';
    if (isMineSection) {
      actionButtonHtml = `
        <button type="button" class="shop-skin-badge" onclick="event.stopPropagation(); equipItemFromShop('${item.id}')">
          ${equipped ? 'Equipado' : 'Equipar'}
        </button>
      `;
    } else if (owned) {
      actionButtonHtml = `
        <button type="button" class="shop-skin-badge" onclick="event.stopPropagation(); sellItemInShop('${item.id}')">
          Vender (+${sellValue})
        </button>
      `;
    } else {
      actionButtonHtml = `
        <button type="button" class="shop-skin-badge" onclick="event.stopPropagation(); buyItemInShop('${item.id}')">
          Comprar (${priceLabel})
        </button>
      `;
    }

    return `
      <div class="shop-skin-item ${equipped ? 'equipped' : ''} ${isPreviewing ? 'previewing' : ''}" onclick="previewItemInShop('${item.id}')">
        <div class="shop-skin-top">
          ${!isMineSection && !owned && priceLabel ? `<span class="shop-skin-price">${priceLabel}</span>` : '<span></span>'}
          ${isMineSection && equipped ? '<span style="font-size:9.5px;font-weight:900;color:#86efac;">EQUIPADO</span>' : ''}
          ${!isMineSection && owned ? '<span style="font-size:9.5px;font-weight:900;color:#93c5fd;">POSSUI</span>' : ''}
        </div>
        <canvas class="shop-skin-avatar" data-skin-id="${item.id}" width="54" height="54"></canvas>
        <div class="shop-skin-name">${item.name}</div>
        ${actionButtonHtml}
      </div>
    `;
  }).join('');

  animateShopAvatars();
}

window.previewItemInShop = function(id) {
  const item = getItemById(id);
  if (!item) return;

  if (item.id === 'conical_hat') {
    previewConicalHat = !previewConicalHat;
  }

  renderSkinShopModal();
};

window.previewSkinInShop = function(id) {
  window.previewItemInShop(id);
};

window.buyItemInShop = function(id) {
  if (typeof markUserInteraction === 'function') markUserInteraction();
  const item = getItemById(id);
  if (!item || item.unlocked) return;

  const cost = typeof item.price === 'number' && item.price > 0 ? item.price : 0;
  if (playerCoins < cost) return;

  playerCoins -= cost;
  item.unlocked = true;

  if (item.id === 'conical_hat') {
    previewConicalHat = true;
  }

  renderLobbySkins();
  if (typeof playTone === 'function') playTone(620, 'triangle', 0.09, 0.06, 140);
};

window.sellItemInShop = function(id) {
  if (typeof markUserInteraction === 'function') markUserInteraction();
  const item = getItemById(id);
  if (!item || !item.unlocked) return;

  if (item.id === 'conical_hat') {
    hasConicalHat = false;
    previewConicalHat = false;
  }

  item.unlocked = false;
  playerCoins += getSellValue(item);

  renderLobbySkins();
  if (typeof playTone === 'function') playTone(380, 'sine', 0.08, 0.05, -90);
};

window.equipItemFromShop = function(id) {
  if (typeof markUserInteraction === 'function') markUserInteraction();
  if (activeShopSection !== 'mine') return;

  const item = getItemById(id);
  if (!item || !item.unlocked) return;

  if (item.id === 'conical_hat') {
    hasConicalHat = !hasConicalHat;
    previewConicalHat = hasConicalHat;
  }

  renderLobbySkins();
  if (typeof playTone === 'function') playTone(540, 'sine', 0.09, 0.06, 120);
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
  window.equipItemFromShop(id);
};

setInterval(() => {
  if (skinShopModalBackdropEl && skinShopModalBackdropEl.classList.contains('open')) {
    drawShopFittingStage();
    animateShopAvatars();
  }
}, 33);
