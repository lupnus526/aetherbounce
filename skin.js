/* =============== 1. ESTADOS, CORES DAS SKINS E ACESSÓRIOS =============== */
const SKINS = [
  {
    id: 'skin_red',
    name: 'Vermelho',
    category: 'skins',
    animal: 'rat',
    animalLabel: 'Skin de Cor',
    price: 100,
    unlocked: false,
    body: '#ef4444',
    ear: '#fecaca',
    hat: '#eab308',
    hatShade: '#ca8a04',
    bgTheme: 'coral'
  },
  {
    id: 'skin_yellow',
    name: 'Amarelo',
    category: 'skins',
    animal: 'rat',
    animalLabel: 'Skin de Cor',
    price: 100,
    unlocked: false,
    body: '#eab308',
    ear: '#fef08a',
    hat: '#f59e0b',
    hatShade: '#d97706',
    bgTheme: 'solar'
  },
  {
    id: 'skin_green',
    name: 'Verde',
    category: 'skins',
    animal: 'rat',
    animalLabel: 'Skin de Cor',
    price: 100,
    unlocked: false,
    body: '#22c55e',
    ear: '#bbf7d0',
    hat: '#eab308',
    hatShade: '#ca8a04',
    bgTheme: 'emerald'
  },
  {
    id: 'skin_cyan',
    name: 'Cyan',
    category: 'skins',
    animal: 'rat',
    animalLabel: 'Skin de Cor',
    price: 120,
    unlocked: false,
    body: '#06b6d4',
    ear: '#a5f3fc',
    hat: '#eab308',
    hatShade: '#ca8a04',
    bgTheme: 'cyan'
  },
  {
    id: 'skin_aqua',
    name: 'Água',
    category: 'skins',
    animal: 'rat',
    animalLabel: 'Skin de Cor',
    price: 120,
    unlocked: false,
    body: '#2dd4bf',
    ear: '#99f6e4',
    hat: '#eab308',
    hatShade: '#ca8a04',
    bgTheme: 'cyan'
  },
  {
    id: 'skin_emerald',
    name: 'Esmeralda',
    category: 'skins',
    animal: 'rat',
    animalLabel: 'Skin de Cor',
    price: 150,
    unlocked: false,
    body: '#10b981',
    ear: '#a7f3d0',
    hat: '#eab308',
    hatShade: '#ca8a04',
    bgTheme: 'emerald'
  },
  {
    id: 'skin_purple',
    name: 'Roxo',
    category: 'skins',
    animal: 'rat',
    animalLabel: 'Skin de Cor',
    price: 150,
    unlocked: false,
    body: '#a855f7',
    ear: '#e9d5ff',
    hat: '#eab308',
    hatShade: '#ca8a04',
    bgTheme: 'night'
  }
];

const SHOP_ACCESSORIES = [
  {
    id: 'hat_kawaii',
    name: 'Hat Kawaii',
    category: 'accessories',
    subtitle: 'Acessório de Cabeça',
    price: 120,
    unlocked: false,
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

let playerCoins = 1000;
let currentSkin = DEFAULT_BASE_MODEL;
let hasHatKawaii = false;
let currentEffectId = null;
let previewSkin = DEFAULT_BASE_MODEL;
let previewHatKawaii = false;
let previewEffectId = null;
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

function applyAccountOwnershipRules() {
  const nameInput = lobbyNameInputEl && lobbyNameInputEl.value ? lobbyNameInputEl.value.trim() : playerDisplayName;
  const activeName = (nameInput || '').toLowerCase();
  const hatItem = SHOP_ACCESSORIES.find(item => item.id === 'hat_kawaii');

  // Conta "Shuri" já possui o Hat Kawaii para equipar no Inventário -> Acessórios
  if (hatItem && activeName === 'shuri') {
    hatItem.unlocked = true;
  }
}

function renameMySkinsLabelsToInventory() {
  document.querySelectorAll('button, a, span, div, h1, h2, h3, label').forEach(el => {
    if (el.children.length === 0 && typeof el.textContent === 'string') {
      if (el.textContent.trim() === 'Minhas Skins') {
        el.textContent = 'Inventário';
      }
    }
  });
}

function hideStaticHeadAccessoryPanel() {
  if (btnToggleConicalHatEl) {
    const parentCard = btnToggleConicalHatEl.closest('div');
    if (parentCard && parentCard.parentElement) {
      parentCard.parentElement.style.display = 'none';
    }
  }
  document.querySelectorAll('div, section').forEach(el => {
    if (el.children.length <= 4 && /ACESSÓRIO DE CABEÇA/i.test(el.textContent) && /(Conical Hat|Hat Kawaii)/i.test(el.textContent)) {
      el.style.display = 'none';
    }
  });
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

function isItemEquipped(item) {
  if (!item || !item.unlocked) return false;
  if (item.category === 'skins') return currentSkin.id === item.id;
  if (item.category === 'accessories' && item.id === 'hat_kawaii') return Boolean(hasHatKawaii);
  if (item.category === 'effects') return currentEffectId === item.id;
  return false;
}

function updateOwnedCounters() {
  applyAccountOwnershipRules();
  const ownedSkinsCount = SKINS.filter(s => s.unlocked).length;
  const totalOwnedCount = getAllCatalogItems().filter(i => i.unlocked).length;
  if (lobbySkinCountEl) lobbySkinCountEl.textContent = String(ownedSkinsCount);
  if (shopMySkinsCountEl) shopMySkinsCountEl.textContent = `${totalOwnedCount} ${totalOwnedCount === 1 ? 'Item' : 'Itens'}`;
}

updateOwnedCounters();

/* =============== 2. DESENHO DE ITENS ISOLADOS E DO PERSONAGEM =============== */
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

function buildBenchConfig(skinObj, hatKawaii) {
  const bodyHex = (skinObj && skinObj.body)
    ? skinObj.body
    : ((BODY_RGB.r !== 0 || BODY_RGB.g !== 0 || BODY_RGB.b !== 0)
      ? rgbToHex(BODY_RGB.r, BODY_RGB.g, BODY_RGB.b)
      : DEFAULT_BASE_MODEL.body);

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
    hatType: hatKawaii ? HAT_CONFIG.type : 'none',
    hatY: HAT_CONFIG.y,
    hatColor: HAT_CONFIG.color
  };
}

function drawBackPanel(context, sway = 0, t = 0, cfg = buildBenchConfig(previewSkin, previewHatKawaii)) {
  if (cfg.backType === 'none') return;
  context.save();
  context.translate(cfg.backX, -1);
  context.rotate(cfg.backRot + sway * 0.03);

  if (cfg.backType === 'bow') {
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

function drawEarsPanel(context, airLift = 0, t = 0, cfg = buildBenchConfig(previewSkin, previewHatKawaii)) {
  if (cfg.earMode === 'off') return;
  const lift = airLift * 0.45;
  context.save();

  const isLong = cfg.earMode === 'long';
  const ry = isLong ? Math.max(cfg.earRy, 7.6) : cfg.earRy;
  const rx = isLong ? Math.max(2.4, cfg.earRx * 0.92) : cfg.earRx;
  const spreadX = isLong ? 6.4 : 5.5;

  drawSingleStyledEar(context, -spreadX, cfg.earY - lift, rx, ry, -0.22, cfg.earColor, isLong, t);
  drawSingleStyledEar(context, spreadX, cfg.earY - lift, rx, ry, 0.22, cfg.earColor, isLong, t);

  context.restore();
}

function drawHatPanel(context, airLift = 0, t = 0, cfg = buildBenchConfig(previewSkin, previewHatKawaii)) {
  if (cfg.hatType === 'none') return;
  const lift = airLift * 0.55 + cfg.hatY;
  context.save();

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

  context.restore();
}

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

  if (item.category === 'skins') {
    const baseColor = item.body || '#38bdf8';
    const grad = ctx.createLinearGradient(-18, -18, 18, 18);
    grad.addColorStop(0, shadeHex(baseColor, 35));
    grad.addColorStop(0.6, baseColor);
    grad.addColorStop(1, shadeHex(baseColor, -35));

    ctx.fillStyle = grad;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, -16, -16, 32, 32, 9);
    ctx.fill();
    ctx.stroke();
  } else if (item.id === 'hat_kawaii' || item.category === 'accessories') {
    ctx.scale(1.15, 1.15);
    const hatColor = HAT_CONFIG.color || '#322a2a';
    const hatGrad = ctx.createLinearGradient(0, -16, 0, 8);
    hatGrad.addColorStop(0, shadeHex(hatColor, 38));
    hatGrad.addColorStop(0.6, hatColor);
    hatGrad.addColorStop(1, shadeHex(hatColor, -32));

    ctx.fillStyle = hatGrad;
    ctx.strokeStyle = '#07101f';
    ctx.lineWidth = 1.8;

    [-11.5, 11.5].forEach((kx, idx) => {
      const dir = idx === 0 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(kx - dir * 3.5, -5.5);
      ctx.lineTo(kx + dir * 2.2, -14.5);
      ctx.lineTo(kx + dir * 5.8, -6.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.moveTo(kx - dir * 1.5, -6.2);
      ctx.lineTo(kx + dir * 1.8, -11.8);
      ctx.lineTo(kx + dir * 4.0, -6.6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = hatGrad;
    });

    drawRoundedRect(ctx, -14, -7, 28, 9.8, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#07101f';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -2.5);
    ctx.lineTo(-4.8, -5.2);
    ctx.lineTo(-4.8, 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -2.5);
    ctx.lineTo(4.8, -5.2);
    ctx.lineTo(4.8, 0.2);
    ctx.closePath();
    ctx.fill();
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
    conicalHat: hasHatKawaii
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
    conicalHat: previewHatKawaii
  });
  sctx.restore();
}

/* =============== 3. RENDERIZAÇÃO DA LOJA E DO INVENTÁRIO =============== */
function syncConicalHatUI() {
  hideStaticHeadAccessoryPanel();
  renameMySkinsLabelsToInventory();
  if (heroSkinLabelEl) {
    heroSkinLabelEl.textContent = hasHatKawaii
      ? `${currentSkin.name} • Hat Kawaii Equipado`
      : `${currentSkin.name} • Sem Hat Kawaii`;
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
  drawAvatarPortrait(document.getElementById('lobby-top-avatar'), currentSkin, hasHatKawaii);
  drawAvatarPortrait(document.getElementById('ui-player-avatar'), currentSkin, hasHatKawaii);
  renderSkinShopModal();
  if (typeof renderGlobalRanking === 'function') {
    renderGlobalRanking();
  }
}

function getItemsForCurrentTab() {
  applyAccountOwnershipRules();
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
  const hatLabel = previewHatKawaii ? 'Hat Kawaii' : 'Sem Hat';
  return `${previewSkin.name} • ${hatLabel}`;
}

function renderSkinShopModal() {
  hideStaticHeadAccessoryPanel();
  renameMySkinsLabelsToInventory();

  const btnEquipPreviewEl = document.getElementById('btn-equip-preview');
  if (btnEquipPreviewEl) {
    btnEquipPreviewEl.style.display = activeShopSection === 'mine' ? '' : 'none';
  }

  const titleEl = document.getElementById('shop-active-skin-title');
  if (titleEl) {
    titleEl.textContent = getActivePreviewLabel();
  }
  drawShopFittingStage();

  if (!shopSkinsGridEl) return;
  const items = getItemsForCurrentTab();
  const isInventorySection = activeShopSection === 'mine';

  if (items.length === 0) {
    const emptyMsg = isInventorySection
      ? 'Você ainda não possui itens nesta aba do Inventário.'
      : 'Nenhum item disponível nesta aba da loja.';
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
    const isPreviewing =
      (item.category === 'skins' && item.id === previewSkin.id) ||
      (item.id === 'hat_kawaii' && previewHatKawaii);
    const priceLabel = formatItemPrice(item.price);

    let actionButtonHtml = '';
    if (isInventorySection) {
      // Equipar só aparece no Inventário para itens que a conta possui
      actionButtonHtml = `
        <button type="button" class="shop-skin-badge" onclick="event.stopPropagation(); equipItemFromShop('${item.id}')">
          ${equipped ? 'Equipado' : 'Equipar'}
        </button>
      `;
    } else if (owned) {
      actionButtonHtml = `
        <span class="shop-skin-badge owned">Possui</span>
      `;
    } else {
      // Na Loja só aparece Comprar
      actionButtonHtml = `
        <button type="button" class="shop-skin-badge" onclick="event.stopPropagation(); buyItemInShop('${item.id}')">
          Comprar (${priceLabel})
        </button>
      `;
    }

    return `
      <div class="shop-skin-item ${equipped ? 'equipped' : ''} ${isPreviewing ? 'previewing' : ''}" onclick="previewItemInShop('${item.id}')">
        <div class="shop-skin-top">
          ${!isInventorySection && !owned && priceLabel ? `<span class="shop-skin-price">${priceLabel}</span>` : '<span></span>'}
          ${isInventorySection && equipped ? '<span style="font-size:9.5px;font-weight:900;color:#86efac;">EQUIPADO</span>' : ''}
        </div>
        <canvas class="shop-skin-avatar" data-skin-id="${item.id}" width="54" height="54"></canvas>
        <div class="shop-skin-name">${item.name}</div>
        ${actionButtonHtml}
      </div>
    `;
  }).join('');

  animateShopAvatars();
}

/* =============== 4. AÇÕES DE CLIQUE (PRÉVIA, COMPRA E EQUIPAR) =============== */
window.previewItemInShop = function(id) {
  const item = getItemById(id);
  if (!item) return;

  if (item.category === 'skins') {
    previewSkin = item;
  } else if (item.id === 'hat_kawaii') {
    previewHatKawaii = !previewHatKawaii;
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

  // Mostra na prévia ao clicar/comprar, mas só equipa quando o jogador usar "Equipar" no Inventário
  window.previewItemInShop(item.id);
  renderLobbySkins();
  if (typeof playTone === 'function') playTone(620, 'triangle', 0.09, 0.06, 140);
};

window.equipItemFromShop = function(id) {
  if (typeof markUserInteraction === 'function') markUserInteraction();
  if (activeShopSection !== 'mine') return;

  const item = getItemById(id);
  if (!item || !item.unlocked) return;

  if (item.category === 'skins') {
    currentSkin = item;
    previewSkin = item;
  } else if (item.id === 'hat_kawaii') {
    hasHatKawaii = !hasHatKawaii;
    previewHatKawaii = hasHatKawaii;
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

hideStaticHeadAccessoryPanel();
renameMySkinsLabelsToInventory();

setInterval(() => {
  if (skinShopModalBackdropEl && skinShopModalBackdropEl.classList.contains('open')) {
    hideStaticHeadAccessoryPanel();
    renameMySkinsLabelsToInventory();
    drawShopFittingStage();
    animateShopAvatars();
  }
}, 33);
