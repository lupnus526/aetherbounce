/* =============== CATÁLOGO: CORES, ACESSÓRIOS (KAWAII HAT) E EFEITOS =============== */
const SKINS = [
  { id: 'color_red', name: 'Vermelho', category: 'skins', price: 100, unlocked: false, body: '#ef4444', ear: '#fecaca' },
  { id: 'color_yellow', name: 'Amarelo', category: 'skins', price: 100, unlocked: false, body: '#eab308', ear: '#fef08a' },
  { id: 'color_green', name: 'Verde', category: 'skins', price: 100, unlocked: false, body: '#22c55e', ear: '#bbf7d0' },
  { id: 'color_cyan', name: 'Cyan', category: 'skins', price: 120, unlocked: false, body: '#06b6d4', ear: '#a5f3fc' },
  { id: 'color_water', name: 'Água', category: 'skins', price: 120, unlocked: false, body: '#2dd4bf', ear: '#99f6e4' },
  { id: 'color_emerald', name: 'Esmeralda', category: 'skins', price: 150, unlocked: false, body: '#10b981', ear: '#a7f3d0' },
  { id: 'color_purple', name: 'Roxo', category: 'skins', price: 150, unlocked: false, body: '#a855f7', ear: '#e9d5ff' }
];

const SHOP_ACCESSORIES = [
  { id: 'kawaii_hat', name: 'Kawaii Hat', category: 'accessories', drawType: 'kawaii_hat', price: 120, unlocked: false }
];

const SHOP_EFFECTS = [];

const DEFAULT_BASE_MODEL = {
  id: 'base_model',
  name: 'Modelo Base',
  category: 'skins',
  price: 0,
  unlocked: true,
  body: '#38bdf8',
  ear: '#bae6fd'
};

const INITIAL_PLAYER_COINS = 1000;

let playerCoins = INITIAL_PLAYER_COINS;
let currentSkin = DEFAULT_BASE_MODEL;
let hasKawaiiHat = false;
let hasConicalHat = false;
let currentEffectId = null;
let previewSkin = DEFAULT_BASE_MODEL;
let previewKawaiiHat = false;
let previewYawAngle = 0;
let activeShopTab = 'skins';
let activeShopSection = 'shop';
let playerDisplayName = 'Jogador';
let lobbyReady = false;
let isSyncingShopUI = false;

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

function safeEscapeHtml(value) {
  if (typeof escapeHtml === 'function') return escapeHtml(value);
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* =============== REGRAS DE CONTA (SHURI) E RÓTULOS DO MENU =============== */
function applyAccountOwnershipRules() {
  const nameInputEl = lobbyNameInputEl || document.getElementById('lobby-name-input');
  const rawName = (nameInputEl && nameInputEl.value ? nameInputEl.value : playerDisplayName || '').trim().toLowerCase();
  const kawaiiItem = SHOP_ACCESSORIES.find(item => item.id === 'kawaii_hat');

  if (kawaiiItem && rawName === 'shuri') {
    kawaiiItem.unlocked = true;
  }
}

function resetLocalCatalogAndWallet(nameHint = '') {
  SKINS.forEach(s => { s.unlocked = false; });
  SHOP_ACCESSORIES.forEach(a => { a.unlocked = false; });
  SHOP_EFFECTS.forEach(ef => { ef.unlocked = false; });

  playerCoins = INITIAL_PLAYER_COINS;
  currentSkin = DEFAULT_BASE_MODEL;
  hasKawaiiHat = false;
  hasConicalHat = false;
  currentEffectId = null;
  previewSkin = DEFAULT_BASE_MODEL;
  previewKawaiiHat = false;

  const normalized = String(nameHint || '').trim().toLowerCase();
  const kawaiiItem = SHOP_ACCESSORIES.find(item => item.id === 'kawaii_hat');
  if (kawaiiItem && normalized === 'shuri') {
    kawaiiItem.unlocked = true;
  }
}

function syncShopLabels() {
  document.querySelectorAll('button, a, span, div, label').forEach(el => {
    if (el.children.length === 0 && typeof el.textContent === 'string') {
      const txt = el.textContent.trim();
      if (txt === 'Minhas Skins') el.textContent = 'Inventário';
      else if (txt === 'SKINS' || txt === 'Skins') el.textContent = 'CORES';
      else if (txt === 'Conical Hat') el.textContent = 'Kawaii Hat';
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
    if (el.children.length <= 4 && /ACESSÓRIO DE CABEÇA/i.test(el.textContent) && /(Conical Hat|Kawaii Hat|Hat Kawaii)/i.test(el.textContent)) {
      el.style.display = 'none';
    }
  });
}

function getAllCatalogItems() {
  return [DEFAULT_BASE_MODEL, ...SKINS, ...SHOP_ACCESSORIES, ...SHOP_EFFECTS];
}

function getItemById(id) {
  if (!id || id === DEFAULT_BASE_MODEL.id) return DEFAULT_BASE_MODEL;
  return getAllCatalogItems().find(item => item.id === id) || DEFAULT_BASE_MODEL;
}

function getSkinById(id) {
  return getItemById(id);
}

function formatItemPrice(price) {
  return typeof price === 'number' && price > 0 ? `${price} moedas` : 'Grátis';
}

function isItemEquipped(item) {
  if (!item || !item.unlocked) return false;
  if (item.category === 'skins') return currentSkin.id === item.id;
  if (item.category === 'accessories' && item.id === 'kawaii_hat') return Boolean(hasKawaiiHat);
  if (item.category === 'effects') return currentEffectId === item.id;
  return false;
}

function updateOwnedCounters() {
  applyAccountOwnershipRules();
  const ownedColorsCount = SKINS.filter(s => s.unlocked).length;
  const totalOwnedCount = getAllCatalogItems().filter(i => i.unlocked).length;
  if (lobbySkinCountEl) lobbySkinCountEl.textContent = String(ownedColorsCount);
  if (shopMySkinsCountEl) shopMySkinsCountEl.textContent = `${totalOwnedCount} ${totalOwnedCount === 1 ? 'Item' : 'Itens'}`;
}

/* =============== DESENHO ISOLADO DO ITEM E DO PERSONAGEM =============== */
const EAR_CONFIG = { mode: 'long', rx: 4, ry: 9.5, y: -22, color: '#000000' };
const HAT_CONFIG = { type: 'kawaii', y: -2.5, color: '#322a2a' };
const BACK_CONFIG = { type: 'bow', x: -10.5, rot: -0.4 };

const CHIBI_SHEET_COLS = 5;
const CHIBI_SHEET_ROWS = 1;
const CHIBI_SHEET_PATH = './assets/sprites/chibi-sheet.png';

const chibiSpriteSheet = new Image();
let chibiSpriteLoaded = false;

chibiSpriteSheet.onload = () => { chibiSpriteLoaded = true; };
chibiSpriteSheet.onerror = () => { chibiSpriteLoaded = false; };
chibiSpriteSheet.src = CHIBI_SHEET_PATH;

function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

function shadeHex(hex, amount) {
  const clean = String(hex || '#38bdf8').replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
  if (Number.isNaN(num)) return '#38bdf8';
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

function buildBenchConfig(skinObj, kawaiiHat) {
  const safeSkin = skinObj || DEFAULT_BASE_MODEL;
  const bodyHex = safeSkin.body || DEFAULT_BASE_MODEL.body;
  return {
    backType: BACK_CONFIG.type,
    backX: BACK_CONFIG.x,
    backRot: BACK_CONFIG.rot,
    bodyColor: bodyHex,
    earMode: EAR_CONFIG.mode,
    earRx: EAR_CONFIG.rx,
    earRy: EAR_CONFIG.ry,
    earY: EAR_CONFIG.y,
    earColor: EAR_CONFIG.color === '#000000' && safeSkin.ear ? safeSkin.ear : EAR_CONFIG.color,
    hatType: kawaiiHat ? HAT_CONFIG.type : 'none',
    hatY: HAT_CONFIG.y,
    hatColor: HAT_CONFIG.color
  };
}

function drawBackPanel(context, sway = 0, t = 0, cfg = buildBenchConfig(previewSkin, previewKawaiiHat)) {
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

function drawEarsPanel(context, airLift = 0, t = 0, cfg = buildBenchConfig(previewSkin, previewKawaiiHat)) {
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

function drawKawaiiHatShape(context, baseY, hatColor) {
  const hatGrad = context.createLinearGradient(0, baseY - 16, 0, baseY + 1);
  hatGrad.addColorStop(0, shadeHex(hatColor, 38));
  hatGrad.addColorStop(0.6, hatColor);
  hatGrad.addColorStop(1, shadeHex(hatColor, -32));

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

function drawHatPanel(context, airLift = 0, t = 0, cfg = buildBenchConfig(previewSkin, previewKawaiiHat)) {
  if (cfg.hatType === 'none') return;
  const lift = airLift * 0.55 + cfg.hatY;
  context.save();
  drawKawaiiHatShape(context, -12 - lift, cfg.hatColor);
  context.restore();
}

function drawIsolatedShopItem(targetCanvas, item, phaseIndex = 0) {
  if (!targetCanvas || !item) return;
  const sctx = targetCanvas.getContext('2d');
  if (!sctx) return;
  const w = targetCanvas.width;
  const h = targetCanvas.height;
  const t = performance.now() * 0.001;
  const floatY = Math.sin(t * 2.6 + phaseIndex) * 1.2;

  sctx.clearRect(0, 0, w, h);
  sctx.save();
  sctx.translate(w * 0.5, h * 0.5 + floatY);

  if (item.category === 'skins') {
    const baseColor = item.body || '#38bdf8';
    const grad = sctx.createLinearGradient(-16, -16, 16, 16);
    grad.addColorStop(0, shadeHex(baseColor, 35));
    grad.addColorStop(0.6, baseColor);
    grad.addColorStop(1, shadeHex(baseColor, -35));

    sctx.fillStyle = grad;
    sctx.strokeStyle = '#ffffff';
    sctx.lineWidth = 2;
    drawRoundedRect(sctx, -14, -14, 28, 28, 8);
    sctx.fill();
    sctx.stroke();
  } else if (item.category === 'accessories') {
    sctx.scale(1.15, 1.15);
    drawKawaiiHatShape(sctx, 2, HAT_CONFIG.color || '#322a2a');
  }

  sctx.restore();
}

function drawChibiSpriteSheet(context, options = {}, animTime = performance.now() * 0.001) {
  if (!chibiSpriteLoaded || !chibiSpriteSheet.naturalWidth || !chibiSpriteSheet.naturalHeight) {
    return false;
  }

  const { facing = 1, isMoving = false, kawaiiHat = false, targetHeight = 90 } = options;
  const frameW = chibiSpriteSheet.naturalWidth / CHIBI_SHEET_COLS;
  const frameH = chibiSpriteSheet.naturalHeight / CHIBI_SHEET_ROWS;

  const walkFrame = 1 + (Math.floor(animTime * 10) % 4);
  const frameIndex = isMoving ? walkFrame : 0;
  const sx = frameIndex * frameW;

  const scale = targetHeight / frameH;
  const drawW = frameW * scale;
  const drawH = frameH * scale;

  context.save();
  context.imageSmoothingEnabled = false;
  if (facing === -1) context.scale(-1, 1);
  context.drawImage(chibiSpriteSheet, sx, 0, frameW, frameH, -drawW * 0.5, -drawH * 0.62, drawW, drawH);

  if (kawaiiHat) {
    drawKawaiiHatShape(context, -drawH * 0.48, HAT_CONFIG.color || '#322a2a');
  }
  context.restore();
  return true;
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
    kawaiiHat = false,
    conicalHat,
    isMoving = false
  } = options;

  const hatFlag = kawaiiHat !== undefined && kawaiiHat !== null ? Boolean(kawaiiHat) : Boolean(conicalHat);
  const t = performance.now() * 0.001;
  const usedSheet = drawChibiSpriteSheet(context, { facing, isMoving, kawaiiHat: hatFlag }, t);
  if (usedSheet) return;

  const cfg = buildBenchConfig(skinObj, hatFlag);
  drawBackPanel(context, bambooSway, t, cfg);
  drawBodyPanel(context, cfg.bodyColor, t, strokeColor, lineWidth, showTail, tailWave, facing);
  drawHatPanel(context, earLift, t, cfg);
  drawEarsPanel(context, earLift, t, cfg);
}

function drawAvatarPortrait(targetCanvas, skinObj, kawaiiHat = false, phaseIndex = 0) {
  if (!targetCanvas) return;
  const actx = targetCanvas.getContext('2d');
  if (!actx) return;
  const cw = targetCanvas.width;
  const ch = targetCanvas.height;
  const t = performance.now() * 0.001;
  const floatY = Math.sin(t * 3.1 + phaseIndex * 1.1) * 2.6;

  actx.clearRect(0, 0, cw, ch);
  actx.save();
  actx.translate(cw * 0.52, ch * 0.62 + floatY);
  const sc = Math.min(cw, ch) / 72;
  actx.scale(sc, sc);
  drawCharacterSprite(actx, skinObj || DEFAULT_BASE_MODEL, {
    earLift: Math.sin(t * 4 + phaseIndex) * 0.8,
    bambooSway: Math.sin(t * 3 + phaseIndex) * 0.4,
    facing: 0,
    strokeColor: '#ffffff',
    lineWidth: 1.9,
    showTail: true,
    tailWave: Math.sin(t * 5 + phaseIndex) * 1.8,
    kawaiiHat: Boolean(kawaiiHat),
    isMoving: false
  });
  actx.restore();
}

function drawHeroShowcaseCanvas(nowSec) {
  const heroCanvas = document.getElementById('hero-preview-canvas');
  if (!heroCanvas) return;
  const hctx = heroCanvas.getContext('2d');
  if (!hctx) return;
  const cw = heroCanvas.width;
  const ch = heroCanvas.height;
  hctx.clearRect(0, 0, cw, ch);

  const bob = Math.sin(nowSec * 3.4) * 5;
  const earWiggle = Math.cos(nowSec * 5.2) * 1.4;
  const bambooSway = Math.sin(nowSec * 2.8);

  hctx.save();
  hctx.translate(cw * 0.52, ch * 0.60 + bob);
  hctx.scale(2.55, 2.55);

  drawCharacterSprite(hctx, currentSkin || DEFAULT_BASE_MODEL, {
    earLift: earWiggle * 0.6,
    bambooSway,
    facing: 0,
    strokeColor: '#ffffff',
    lineWidth: 2.1,
    showTail: true,
    tailWave: Math.sin(nowSec * 4) * 3,
    kawaiiHat: Boolean(hasKawaiiHat),
    isMoving: false
  });
  hctx.restore();
}

function drawShopFittingStage(targetCanvas = document.getElementById('shop-preview-avatar')) {
  if (!targetCanvas) return;
  const sctx = targetCanvas.getContext('2d');
  if (!sctx) return;
  const w = targetCanvas.width;
  const h = targetCanvas.height;
  const t = performance.now() * 0.001;

  sctx.clearRect(0, 0, w, h);

  const bob = Math.sin(t * 3.2) * 4.5;
  const facingFromYaw = Math.abs(Math.sin(previewYawAngle)) < 0.35 ? 0 : (Math.sin(previewYawAngle) > 0 ? 1 : -1);
  const scaleXFromYaw = Math.max(0.32, Math.abs(Math.cos(previewYawAngle)));

  sctx.save();
  sctx.translate(w * 0.52, h * 0.57 + bob);
  const baseScale = (Math.min(w, h) / 48) * 1.15;
  sctx.scale(baseScale * scaleXFromYaw, baseScale);
  drawCharacterSprite(sctx, previewSkin || DEFAULT_BASE_MODEL, {
    earLift: Math.cos(t * 4.5) * 1.1,
    bambooSway: Math.sin(t * 2.6) * 0.6,
    facing: facingFromYaw,
    strokeColor: '#ffffff',
    lineWidth: 2.1,
    showTail: true,
    tailWave: Math.sin(t * 4) * 2.5,
    kawaiiHat: Boolean(previewKawaiiHat),
    isMoving: false
  });
  sctx.restore();
}

/* =============== LOJA (APENAS COMPRAR) E INVENTÁRIO (APENAS EQUIPAR) =============== */
function syncKawaiiHatUI() {
  hasConicalHat = Boolean(hasKawaiiHat);
  hideStaticHeadAccessoryPanel();
  syncShopLabels();
  if (heroSkinLabelEl) {
    heroSkinLabelEl.textContent = hasKawaiiHat
      ? `${currentSkin.name} • Kawaii Hat Equipado`
      : `${currentSkin.name} • Sem Kawaii Hat`;
  }
}

function renderLobbySkins() {
  if (isSyncingShopUI) return;
  isSyncingShopUI = true;
  try {
    updateOwnedCounters();

    if (lobbySkinGridEl) {
      const ownedColors = SKINS.filter(s => s.unlocked);
      lobbySkinGridEl.innerHTML = ownedColors.map(s => {
        const isEquipped = s.id === currentSkin.id;
        return `
          <div class="lobby-skin-swatch ${isEquipped ? 'equipped' : ''}" title="${safeEscapeHtml(s.name)}">
            <span class="color-dot" style="background:${safeEscapeHtml(s.body)}"></span>
          </div>
        `;
      }).join('');
    }

    syncKawaiiHatUI();
    drawAvatarPortrait(document.getElementById('lobby-top-avatar'), currentSkin, hasKawaiiHat);
    drawAvatarPortrait(document.getElementById('ui-player-avatar'), currentSkin, hasKawaiiHat);
    renderSkinShopModal();
  } finally {
    isSyncingShopUI = false;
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
    const itemObj = getItemById(canvasEl.dataset.skinId);
    if (itemObj) drawIsolatedShopItem(canvasEl, itemObj, idx);
  });
}

function getActivePreviewLabel() {
  const hatLabel = previewKawaiiHat ? 'Kawaii Hat' : 'Sem Hat';
  return `${previewSkin.name} • ${hatLabel}`;
}

function renderSkinShopModal() {
  hideStaticHeadAccessoryPanel();
  syncShopLabels();

  const btnEquipPreviewEl = document.getElementById('btn-equip-preview');
  if (btnEquipPreviewEl) {
    btnEquipPreviewEl.style.display = activeShopSection === 'mine' ? '' : 'none';
  }

  const titleEl = document.getElementById('shop-active-skin-title');
  if (titleEl) titleEl.textContent = getActivePreviewLabel();
  drawShopFittingStage();

  if (!shopSkinsGridEl) return;
  const items = getItemsForCurrentTab();
  const isInventorySection = activeShopSection === 'mine';

  if (items.length === 0) {
    const emptyMsg = isInventorySection
      ? 'Ainda não tens itens nesta aba do Inventário.'
      : 'Nenhum item disponível nesta aba.';
    shopSkinsGridEl.innerHTML = `<div style="grid-column:1/-1;padding:20px;text-align:center;opacity:0.75;font-size:12px;">${emptyMsg}</div>`;
    return;
  }

  shopSkinsGridEl.innerHTML = items.map(item => {
    const owned = Boolean(item.unlocked);
    const equipped = isItemEquipped(item);
    const isPreviewing = (item.category === 'skins' && item.id === previewSkin.id) || (item.id === 'kawaii_hat' && previewKawaiiHat);
    const priceLabel = formatItemPrice(item.price);

    let actionButtonHtml = '';
    if (isInventorySection) {
      actionButtonHtml = `<button type="button" class="shop-skin-badge" onclick="event.stopPropagation(); equipItemFromShop('${item.id}')">${equipped ? 'Equipado' : 'Equipar'}</button>`;
    } else if (owned) {
      actionButtonHtml = `<span class="shop-skin-badge owned">Possui</span>`;
    } else {
      actionButtonHtml = `<button type="button" class="shop-skin-badge" onclick="event.stopPropagation(); buyItemInShop('${item.id}')">Comprar (${priceLabel})</button>`;
    }

    return `
      <div class="shop-skin-item ${equipped ? 'equipped' : ''} ${isPreviewing ? 'previewing' : ''}" onclick="previewItemInShop('${item.id}')">
        <div class="shop-skin-top">
          ${!isInventorySection && !owned && priceLabel ? `<span class="shop-skin-price">${priceLabel}</span>` : '<span></span>'}
          ${isInventorySection && equipped ? '<span style="font-size:9.5px;font-weight:900;color:#86efac;">EQUIPADO</span>' : ''}
        </div>
        <canvas class="shop-skin-avatar" data-skin-id="${item.id}" width="54" height="54"></canvas>
        <div class="shop-skin-name">${safeEscapeHtml(item.name)}</div>
        ${actionButtonHtml}
      </div>
    `;
  }).join('');

  animateShopAvatars();
}

window.previewItemInShop = function(id) {
  const item = getItemById(id);
  if (!item) return;

  if (item.category === 'skins') {
    previewSkin = item;
    previewKawaiiHat = Boolean(hasKawaiiHat);
  } else if (item.id === 'kawaii_hat') {
    previewKawaiiHat = !previewKawaiiHat;
  }

  renderSkinShopModal();
};

window.previewSkinInShop = function(id) {
  window.previewItemInShop(id);
};

window.buyItemInShop = async function(id) {
  if (typeof markUserInteraction === 'function') markUserInteraction();
  const item = getItemById(id);
  if (!item || item.unlocked) return;

  const cost = typeof item.price === 'number' && item.price > 0 ? item.price : 0;
  if (playerCoins < cost) {
    if (typeof showBanner === 'function') showBanner('MOEDAS INSUFICIENTES', `Precisas de ${cost} moedas para ${item.name}.`, 1500);
    if (typeof pushChat === 'function') pushChat('Sistema', `Saldo insuficiente para comprar ${item.name} (${playerCoins}/${cost} moedas).`, 'sys');
    return;
  }

  playerCoins -= cost;
  item.unlocked = true;

  if (item.category === 'skins') previewSkin = item;
  else if (item.id === 'kawaii_hat') previewKawaiiHat = true;

  renderLobbySkins();
  if (typeof playTone === 'function') playTone(620, 'triangle', 0.09, 0.06, 140);
  if (typeof savePlayerProgress === 'function') {
    await savePlayerProgress(true, { itemId: item.id, coins: playerCoins });
  }
};

window.equipItemFromShop = async function(id) {
  if (typeof markUserInteraction === 'function') markUserInteraction();
  if (activeShopSection !== 'mine') return;

  const item = getItemById(id);
  if (!item || !item.unlocked) return;

  if (item.category === 'skins') {
    currentSkin = item;
    previewSkin = item;
  } else if (item.id === 'kawaii_hat') {
    hasKawaiiHat = !hasKawaiiHat;
    hasConicalHat = Boolean(hasKawaiiHat);
    previewKawaiiHat = hasKawaiiHat;
  } else if (item.category === 'effects') {
    currentEffectId = currentEffectId === item.id ? null : item.id;
  }

  renderLobbySkins();
  if (typeof playTone === 'function') playTone(540, 'sine', 0.09, 0.06, 120);
  if (typeof savePlayerProgress === 'function') {
    await savePlayerProgress(true, { equippedId: item.id, coins: playerCoins });
  }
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

function openSkinShopModal() {
  if (!skinShopModalBackdropEl) return;
  previewSkin = currentSkin;
  previewKawaiiHat = Boolean(hasKawaiiHat);
  renderSkinShopModal();
  skinShopModalBackdropEl.classList.add('open');
}

function closeSkinShopModal() {
  if (!skinShopModalBackdropEl) return;
  skinShopModalBackdropEl.classList.remove('open');
}

const btnOpenSkinShopEl = document.getElementById('btn-open-skin-shop');
const btnCloseSkinShopEl = document.getElementById('btn-close-skin-shop');
if (btnOpenSkinShopEl) btnOpenSkinShopEl.addEventListener('click', openSkinShopModal);
if (btnCloseSkinShopEl) btnCloseSkinShopEl.addEventListener('click', closeSkinShopModal);
if (skinShopModalBackdropEl) {
  skinShopModalBackdropEl.addEventListener('click', e => {
    if (e.target === skinShopModalBackdropEl) closeSkinShopModal();
  });
}

updateOwnedCounters();
hideStaticHeadAccessoryPanel();
syncShopLabels();

setInterval(() => {
  if (skinShopModalBackdropEl && skinShopModalBackdropEl.classList.contains('open')) {
    hideStaticHeadAccessoryPanel();
    syncShopLabels();
    drawShopFittingStage();
    animateShopAvatars();
  }
}, 33);

/* ================= LOOP PRINCIPAL, AUTH, WEBSOCKET, SALAS & CONTROLES ================= */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });

let W = 800;
let H = 600;
let dpr = 1;

let gameMode = 'lobby';
let remotePeers = [];

const player = {
  x: 250, y: 485, w: 28, h: 30,
  vx: 0, vy: 0, facing: 1,
  onGround: false, onWall: 0, wjWallSide: 0, wjTimer: 0, wjReady: false,
  coyoteTimer: 0.12, jumpBufferTimer: 0,
  doubleJumpCooldown: 0, doubleJumpAnimTimer: 0, doubleJumpAttackTimer: 0,
  dashTimer: 0, dashCooldown: 0, dashSpeedActive: 710, isDoubleDashActive: false,
  doubleDashCooldown: 0, dashDirX: 1, dashDirY: 0,
  staggerTimer: 0,
  bounceCooldown: 0, bounces: 0, matchWins: 0,
  trail: []
};

const rival = {
  name: 'Aguardando',
  skinId: 'base_model',
  hasKawaiiHat: false,
  hasConicalHat: false,
  body: '#f472b6',
  ear: '#fbcfe8',
  hat: '#f59e0b',
  hatShade: '#d97706',
  x: 890, y: 490, w: 28, h: 30,
  vx: 0, vy: 0, facing: -1,
  bounceCooldown: 0, bounces: 0, matchWins: 0
};

const particles = [];
const floatingTexts = [];
const rankingModalBackdropEl = document.getElementById('ranking-modal-backdrop');
const rankingListContainerEl = document.getElementById('ranking-list-container');

function handleResize() {
  W = Math.max(320, window.innerWidth || 800);
  H = Math.max(240, window.innerHeight || 600);
  const maxDpr = isMobileDevice() ? 1.5 : 2;
  dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  rebuildBackgroundCache();
  updateCamera(1, true);
}
handleResize();
window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', () => setTimeout(handleResize, 120));

async function lockLandscapeAndFullscreen() {
  if (!isMobileDevice()) return;
  try {
    const docEl = document.documentElement;
    if (!document.fullscreenElement && docEl.requestFullscreen) {
      await docEl.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    } else if (!document.webkitFullscreenElement && docEl.webkitRequestFullscreen) {
      docEl.webkitRequestFullscreen();
    }
  } catch (e) {}

  try {
    if (screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock('landscape').catch(() => {});
    }
  } catch (e) {}
}

const btnForceLandscapeEl = document.getElementById('btn-force-landscape');
if (btnForceLandscapeEl) {
  btnForceLandscapeEl.addEventListener('click', () => {
    markUserInteraction();
    document.body.classList.add('ignore-rotate');
    lockLandscapeAndFullscreen();
    handleResize();
  });
}

/* ================= ÁUDIO PROCEDURAL ================= */
let soundEnabled = true;
let userInteracted = false;
let audioCtx = null;

function syncSoundButtons() {
  const txt = soundEnabled ? 'Som: On' : 'Som: Off';
  const lobbyBtn = document.getElementById('lobby-toggle-sound');
  const hudBtn = document.getElementById('hud-toggle-sound');
  if (lobbyBtn) lobbyBtn.textContent = txt;
  if (hudBtn) hudBtn.textContent = txt;
}

function toggleSound() {
  markUserInteraction();
  soundEnabled = !soundEnabled;
  syncSoundButtons();
}

function markUserInteraction() {
  userInteracted = true;
  if (soundEnabled && !audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {}
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}
window.addEventListener('pointerdown', markUserInteraction, { passive: true });
window.addEventListener('keydown', markUserInteraction, { passive: true });

function playTone(freq, type, duration, vol = 0.07, slide = 0) {
  if (!soundEnabled || !userInteracted || !audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), audioCtx.currentTime + duration);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

/* ================= AUTENTICAÇÃO & PERSISTÊNCIA ================= */
let authToken = localStorage.getItem(AUTH_TOKEN_KEY) || '';
let authMode = 'login';
let saveProgressTimer = null;
let forcedLogoutPending = false;

const startScreenEl = document.getElementById('start-screen');
const startFormEl = document.getElementById('start-form');
const startNameInputEl = document.getElementById('start-name-input');
const startPassInputEl = document.getElementById('start-pass-input');
const authFeedbackEl = document.getElementById('auth-feedback');
const btnPlayStartEl = document.getElementById('btn-play-start');
const tabAuthLoginEl = document.getElementById('tab-auth-login');
const tabAuthRegisterEl = document.getElementById('tab-auth-register');

function setAuthFeedback(message, isOk = false) {
  if (!authFeedbackEl) return;
  authFeedbackEl.textContent = message || '';
  authFeedbackEl.classList.toggle('ok', Boolean(isOk));
}

function setAuthMode(mode) {
  authMode = mode === 'register' ? 'register' : 'login';
  if (tabAuthLoginEl) tabAuthLoginEl.classList.toggle('active', authMode === 'login');
  if (tabAuthRegisterEl) tabAuthRegisterEl.classList.toggle('active', authMode === 'register');
  if (btnPlayStartEl) btnPlayStartEl.textContent = authMode === 'login' ? 'Entrar no Jogo' : 'Criar Conta e Jogar';
  if (startPassInputEl) {
    startPassInputEl.setAttribute('autocomplete', authMode === 'login' ? 'current-password' : 'new-password');
  }
  setAuthFeedback('');
}

if (tabAuthLoginEl) tabAuthLoginEl.addEventListener('click', () => { markUserInteraction(); setAuthMode('login'); });
if (tabAuthRegisterEl) tabAuthRegisterEl.addEventListener('click', () => { markUserInteraction(); setAuthMode('register'); });

function resolveSkinItem(skinId) {
  return typeof getSkinById === 'function' ? getSkinById(skinId) : currentSkin;
}

function readHatState(fallback = false) {
  if (typeof hasKawaiiHat !== 'undefined') return Boolean(hasKawaiiHat);
  if (typeof hasConicalHat !== 'undefined') return Boolean(hasConicalHat);
  return Boolean(fallback);
}

function writeHatState(value) {
  const boolVal = Boolean(value);
  if (typeof hasKawaiiHat !== 'undefined') hasKawaiiHat = boolVal;
  if (typeof hasConicalHat !== 'undefined') hasConicalHat = boolVal;
}

function hydratePlayerFromServer(profile) {
  if (!profile) return;
  const loadedName = String(profile.displayName || profile.username || playerDisplayName || 'Jogador').trim().slice(0, 16) || 'Jogador';
  resetLocalCatalogAndWallet(loadedName);

  playerDisplayName = loadedName;
  if (startNameInputEl) startNameInputEl.value = loadedName;
  if (lobbyNameInputEl) lobbyNameInputEl.value = loadedName;
  if (heroTitleNameEl) heroTitleNameEl.textContent = loadedName;
  const uiNameEl = document.getElementById('ui-player-name');
  if (uiNameEl) uiNameEl.textContent = loadedName;

  const rawCoins = profile.coins !== undefined ? profile.coins : profile.playerCoins;
  if (rawCoins !== undefined && rawCoins !== null && Number.isFinite(Number(rawCoins))) {
    playerCoins = Math.max(0, Math.floor(Number(rawCoins)));
  }

  if (Array.isArray(profile.unlockedIds)) {
    const unlockedSet = new Set(profile.unlockedIds.map(String));
    getAllCatalogItems().forEach(item => {
      if (unlockedSet.has(item.id)) item.unlocked = true;
    });
  }

  if ('currentEffectId' in profile) currentEffectId = profile.currentEffectId || null;

  if (profile.skinId) {
    const resolved = resolveSkinItem(profile.skinId);
    resolved.unlocked = true;
    currentSkin = resolved;
    previewSkin = resolved;
  }

  const hatFromProfile = profile.hasKawaiiHat !== undefined && profile.hasKawaiiHat !== null
    ? profile.hasKawaiiHat
    : profile.hasConicalHat;
  if (hatFromProfile !== undefined && hatFromProfile !== null) {
    const parsedHat = parseClientBoolean(hatFromProfile, false);
    writeHatState(parsedHat);
    previewKawaiiHat = parsedHat;
    if (parsedHat) {
      const kawaiiItem = SHOP_ACCESSORIES.find(item => item.id === 'kawaii_hat');
      if (kawaiiItem) kawaiiItem.unlocked = true;
    }
  }

  if (Number.isFinite(Number(profile.matchWins))) {
    player.matchWins = Math.max(0, Math.floor(Number(profile.matchWins)));
  }

  if (lobbyWinsChipEl) lobbyWinsChipEl.textContent = `Vitórias: ${player.matchWins}`;
  renderLobbySkins();
  renderGlobalRanking();
  updateHUD(true);
}

async function savePlayerProgress(immediate = false, extraPayload = {}) {
  if (!authToken) return;
  const apiUrl = resolveApiBaseUrl();

  const doSave = async () => {
    const hatValue = readHatState(false);
    const unlockedIds = getAllCatalogItems().filter(item => Boolean(item.unlocked)).map(item => item.id);

    const payload = {
      displayName: playerDisplayName,
      skinId: currentSkin.id,
      currentSkinId: currentSkin.id,
      hasKawaiiHat: hatValue,
      hasConicalHat: hatValue,
      currentEffectId: currentEffectId || null,
      coins: Math.max(0, Math.floor(Number(playerCoins) || 0)),
      playerCoins: Math.max(0, Math.floor(Number(playerCoins) || 0)),
      unlockedIds,
      matchWins: Math.max(0, Math.floor(Number(player.matchWins) || 0)),
      ...extraPayload
    };

    sendSocket({ type: 'saveProgress', token: authToken, ...payload });

    try {
      let res = await fetch(`${apiUrl}/api/progress`, {
        method: 'PUT',
        keepalive: true,
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
        body: JSON.stringify(payload)
      });

      if (res.status === 404 || res.status === 405) {
        res = await fetch(`${apiUrl}/api/progress`, {
          method: 'POST',
          keepalive: true,
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
          body: JSON.stringify(payload)
        });
      }

      if (res.ok) {
        const data = await res.json().catch(() => null);
        const saved = data && (data.player || data.user);
        if (saved && typeof saved === 'object') {
          if (saved.coins !== undefined && Number.isFinite(Number(saved.coins))) {
            playerCoins = Math.max(0, Math.floor(Number(saved.coins)));
          }
          if (Array.isArray(saved.unlockedIds)) {
            const set = new Set(saved.unlockedIds.map(String));
            getAllCatalogItems().forEach(item => { if (set.has(item.id)) item.unlocked = true; });
          }
          const savedHat = saved.hasKawaiiHat !== undefined ? saved.hasKawaiiHat : saved.hasConicalHat;
          if (savedHat !== undefined) writeHatState(parseClientBoolean(savedHat, hatValue));
          renderLobbySkins();
        }
        fetchGlobalRankingFromServer();
      }
    } catch (err) {
      console.warn('Falha ao guardar progresso:', err);
    }
  };

  clearTimeout(saveProgressTimer);
  if (immediate) await doSave();
  else saveProgressTimer = setTimeout(doSave, 350);
}

function enterAuthenticatedLobby() {
  forcedLogoutPending = false;
  if (startScreenEl) startScreenEl.classList.add('hidden');
  lobbyReady = true;
  document.body.classList.add('ready-in-lobby');
  enterLobbyMode(true);
  fetchGlobalRankingFromServer();

  try { lockLandscapeAndFullscreen(); } catch (err) {}
  try { connectSocket(); } catch (err) {}
}

function handleForceLogout(reason = 'A tua conta foi ligada noutro dispositivo.') {
  forcedLogoutPending = true;
  authToken = '';
  localStorage.removeItem(AUTH_TOKEN_KEY);
  resetLocalCatalogAndWallet('');
  player.matchWins = 0;
  remotePeers = [];
  currentStagingRoom = null;
  pendingInvite = null;
  hideInviteToast();
  clearTouchInputs();

  lobbyReady = false;
  gameMode = 'lobby';
  activePlatforms = [];
  roundPaused = false;
  matchFinished = false;
  player.trail = [];

  closeRoomsModal();
  closeSkinShopModal();
  closeRankingModal();
  document.body.classList.remove('ready-in-lobby', 'in-match');
  if (lobbyShowcaseEl) lobbyShowcaseEl.classList.remove('active');
  if (startPassInputEl) startPassInputEl.value = '';
  setAuthMode('login');
  setAuthFeedback(reason, false);
  showBanner('DESCONECTADO', reason, 2200);
  pushChat('Sistema', reason, 'sys');
  setChatStatus('Desconectado', false);
  if (startScreenEl) startScreenEl.classList.remove('hidden');

  if (ws) {
    try { ws.close(4001, 'Logged in from another device'); } catch (e) {}
    ws = null;
  }
}

function logoutAccount() {
  markUserInteraction();
  forcedLogoutPending = false;
  authToken = '';
  localStorage.removeItem(AUTH_TOKEN_KEY);
  resetLocalCatalogAndWallet('');
  player.matchWins = 0;
  currentStagingRoom = null;
  pendingInvite = null;
  hideInviteToast();
  sendSocket({ type: 'leaveRoom' });
  if (ws) {
    try { ws.close(); } catch (e) {}
    ws = null;
  }
  lobbyReady = false;
  gameMode = 'lobby';
  document.body.classList.remove('ready-in-lobby', 'in-match');
  if (lobbyShowcaseEl) lobbyShowcaseEl.classList.remove('active');
  if (startPassInputEl) startPassInputEl.value = '';
  setAuthFeedback('Sessão encerrada.', true);
  if (startScreenEl) startScreenEl.classList.remove('hidden');
}

const btnLogoutEl = document.getElementById('btn-logout');
if (btnLogoutEl) btnLogoutEl.addEventListener('click', logoutAccount);

async function tryAutoLoginWithSavedToken() {
  if (!authToken || forcedLogoutPending) return;
  const apiUrl = resolveApiBaseUrl();
  setAuthFeedback('A restaurar sessão guardada...', true);
  if (btnPlayStartEl) btnPlayStartEl.disabled = true;

  try {
    const res = await fetch(`${apiUrl}/api/me`, { headers: { 'Authorization': `Bearer ${authToken}` } });
    if (!res.ok) throw new Error(`Sessão inválida (${res.status})`);
    const data = await res.json();
    if (forcedLogoutPending) return;
    hydratePlayerFromServer(data.user || data.player || data);
    setAuthFeedback('');
    enterAuthenticatedLobby();
  } catch (err) {
    console.warn('Auto-login falhou:', err);
    authToken = '';
    localStorage.removeItem(AUTH_TOKEN_KEY);
    if (!forcedLogoutPending) setAuthFeedback('');
  } finally {
    if (btnPlayStartEl) btnPlayStartEl.disabled = false;
  }
}

async function handleAuthSubmit(e) {
  if (e) e.preventDefault();
  if (startScreenEl && startScreenEl.classList.contains('hidden')) return;

  markUserInteraction();
  const username = String(startNameInputEl ? startNameInputEl.value : '').trim();
  const password = String(startPassInputEl ? startPassInputEl.value : '');

  if (username.length < 3) return setAuthFeedback('O utilizador precisa de pelo menos 3 caracteres.');
  if (password.length < 4) return setAuthFeedback('A palavra-passe precisa de pelo menos 4 caracteres.');

  if (btnPlayStartEl) btnPlayStartEl.disabled = true;
  setAuthFeedback(authMode === 'login' ? 'A entrar...' : 'A criar conta...', true);

  try {
    const apiUrl = resolveApiBaseUrl();
    const endpoint = authMode === 'login' ? '/api/login' : '/api/register';
    const res = await fetch(`${apiUrl}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.token) {
      setAuthFeedback(data.error || data.message || `Falha na autenticação (${res.status}).`);
      return;
    }

    authToken = data.token;
    localStorage.setItem(AUTH_TOKEN_KEY, authToken);
    hydratePlayerFromServer(data.user || data.player || { username });
    setAuthFeedback('');
    enterAuthenticatedLobby();
  } catch (err) {
    console.error('Erro de ligação em handleAuthSubmit:', err);
    setAuthFeedback('Erro de ligação com o servidor. Tenta novamente.');
  } finally {
    if (btnPlayStartEl) btnPlayStartEl.disabled = false;
  }
}

if (startFormEl) startFormEl.addEventListener('submit', handleAuthSubmit);

/* ================= RANKING GLOBAL ================= */
let globalRankingEntries = [];

function normalizeRankingEntry(entry) {
  const name = String(entry.displayName || entry.username || entry.name || 'Jogador').trim().slice(0, 16) || 'Jogador';
  const skinId = entry.skinId || 'base_model';
  const rawHat = entry.hasKawaiiHat !== undefined && entry.hasKawaiiHat !== null ? entry.hasKawaiiHat : entry.hasConicalHat;
  const hat = rawHat !== undefined && rawHat !== null ? parseClientBoolean(rawHat, false) : false;
  const wins = Math.max(0, Math.floor(Number(entry.matchWins ?? entry.wins ?? 0) || 0));
  return { name, skinId, hasKawaiiHat: hat, matchWins: wins };
}

function renderGlobalRanking() {
  if (!rankingListContainerEl) return;

  const mapByName = new Map();
  for (const item of globalRankingEntries) {
    const norm = normalizeRankingEntry(item);
    mapByName.set(norm.name.toLowerCase(), norm);
  }

  for (const p of onlinePlayersList) {
    const norm = normalizeRankingEntry(p);
    const key = norm.name.toLowerCase();
    const existing = mapByName.get(key);
    mapByName.set(key, { ...norm, matchWins: Math.max(norm.matchWins, existing ? existing.matchWins : 0) });
  }

  if (lobbyReady && playerDisplayName) {
    const selfNorm = normalizeRankingEntry({
      name: playerDisplayName,
      skinId: currentSkin.id,
      hasKawaiiHat: readHatState(false),
      matchWins: player.matchWins
    });
    const selfKey = selfNorm.name.toLowerCase();
    const existingSelf = mapByName.get(selfKey);
    mapByName.set(selfKey, { ...selfNorm, matchWins: Math.max(selfNorm.matchWins, existingSelf ? existingSelf.matchWins : 0) });
  }

  const sorted = Array.from(mapByName.values()).sort((a, b) => b.matchWins - a.matchWins || a.name.localeCompare(b.name));

  if (sorted.length === 0) {
    rankingListContainerEl.innerHTML = `<div class="ranking-row-card"><span class="ranking-player-sub">Nenhum jogador registado no ranking ainda.</span></div>`;
    return;
  }

  rankingListContainerEl.innerHTML = sorted.map((entry, idx) => {
    const pos = idx + 1;
    const rankClass = pos === 1 ? 'rank-1' : (pos === 2 ? 'rank-2' : (pos === 3 ? 'rank-3' : ''));
    const canvasId = `rank-photo-${idx}-${pos}`;
    const sk = resolveSkinItem(entry.skinId);
    const hatActive = Boolean(entry.hasKawaiiHat);
    return `
      <div class="ranking-row-card ${rankClass}">
        <div class="ranking-left-group">
          <div class="ranking-pos-badge">#${pos}</div>
          <canvas id="${canvasId}" class="ranking-char-photo" width="88" height="88"></canvas>
          <div style="min-width:0;">
            <div class="ranking-player-name">${safeEscapeHtml(entry.name)}</div>
            <div class="ranking-player-sub">${safeEscapeHtml(sk.name)} • ${hatActive ? 'Kawaii Hat' : 'Sem Hat'}</div>
          </div>
        </div>
        <div class="ranking-wins-badge">${entry.matchWins} ${entry.matchWins === 1 ? 'Vitória' : 'Vitórias'}</div>
      </div>
    `;
  }).join('');

  sorted.forEach((entry, idx) => {
    const pos = idx + 1;
    const c = document.getElementById(`rank-photo-${idx}-${pos}`);
    if (c && typeof drawAvatarPortrait === 'function') {
      drawAvatarPortrait(c, resolveSkinItem(entry.skinId), Boolean(entry.hasKawaiiHat), idx);
    }
  });
}

async function fetchGlobalRankingFromServer() {
  sendSocket({ type: 'getRanking' });
  try {
    const apiUrl = resolveApiBaseUrl();
    const res = await fetch(`${apiUrl}/api/ranking`);
    if (res.ok) {
      const data = await res.json().catch(() => null);
      const list = data && (data.ranking || data.players || data.users);
      if (Array.isArray(list)) {
        globalRankingEntries = list;
        renderGlobalRanking();
      }
    }
  } catch (e) {}
}

function openRankingModal() {
  markUserInteraction();
  renderGlobalRanking();
  fetchGlobalRankingFromServer();
  if (rankingModalBackdropEl) rankingModalBackdropEl.classList.add('open');
}

function closeRankingModal() {
  if (rankingModalBackdropEl) rankingModalBackdropEl.classList.remove('open');
}

const btnOpenRankingEl = document.getElementById('btn-open-ranking-lobby');
const btnCloseRankingEl = document.getElementById('btn-close-ranking');
const btnRefreshRankingEl = document.getElementById('btn-refresh-ranking');
if (btnOpenRankingEl) btnOpenRankingEl.addEventListener('click', openRankingModal);
if (btnCloseRankingEl) btnCloseRankingEl.addEventListener('click', closeRankingModal);
if (btnRefreshRankingEl) btnRefreshRankingEl.addEventListener('click', fetchGlobalRankingFromServer);
if (rankingModalBackdropEl) {
  rankingModalBackdropEl.addEventListener('click', e => {
    if (e.target === rankingModalBackdropEl) closeRankingModal();
  });
}

function applyPlayerName(rawName, persist = true) {
  const clean = String(rawName || '').trim().slice(0, 16) || 'Jogador';
  const changed = clean !== playerDisplayName;
  playerDisplayName = clean;
  if (lobbyNameInputEl) lobbyNameInputEl.value = clean;
  if (heroTitleNameEl) heroTitleNameEl.textContent = clean;
  const uiNameEl = document.getElementById('ui-player-name');
  if (uiNameEl) uiNameEl.textContent = clean;
  if (lobbyReady) {
    sendSocket({
      type: 'hello',
      token: authToken,
      name: playerDisplayName,
      skinId: currentSkin.id,
      hasKawaiiHat: readHatState(false),
      hasConicalHat: readHatState(false)
    });
    renderLobbySkins();
    renderGlobalRanking();
    if (persist && changed) savePlayerProgress(false);
  }
}

function syncPlayerNameFromLobbyInput() {
  if (!lobbyNameInputEl) return;
  applyPlayerName(lobbyNameInputEl.value, true);
}

if (lobbyNameInputEl) {
  lobbyNameInputEl.addEventListener('change', syncPlayerNameFromLobbyInput);
  lobbyNameInputEl.addEventListener('input', () => {
    const val = lobbyNameInputEl.value.trim().slice(0, 16) || 'Jogador';
    if (heroTitleNameEl) heroTitleNameEl.textContent = val;
    const uiNameEl = document.getElementById('ui-player-name');
    if (uiNameEl) uiNameEl.textContent = val;
    updateOwnedCounters();
  });
}

const lobbyToggleSoundEl = document.getElementById('lobby-toggle-sound');
if (lobbyToggleSoundEl) lobbyToggleSoundEl.addEventListener('click', toggleSound);

function openRoomsModal(defaultTab = 'create') {
  markUserInteraction();
  syncPlayerNameFromLobbyInput();
  if (!currentStagingRoom) setLobbyTab(defaultTab);
  renderStagingAndPresence();
  if (roomsModalBackdropEl) roomsModalBackdropEl.classList.add('open');
}

function closeRoomsModal() {
  if (roomsModalBackdropEl) roomsModalBackdropEl.classList.remove('open');
}

const btnOpenRoomsEl = document.getElementById('btn-open-rooms-modal');
const btnCloseRoomsEl = document.getElementById('btn-close-rooms-modal');
if (btnOpenRoomsEl) btnOpenRoomsEl.addEventListener('click', () => openRoomsModal('create'));
if (btnCloseRoomsEl) btnCloseRoomsEl.addEventListener('click', closeRoomsModal);
if (roomsModalBackdropEl) {
  roomsModalBackdropEl.addEventListener('click', e => {
    if (e.target === roomsModalBackdropEl) closeRoomsModal();
  });
}

/* ================= CHAT RETRÁTIL ================= */
const chatDockEl = document.getElementById('chat-dock');
const btnToggleChatEl = document.getElementById('btn-toggle-chat');
let chatMinimized = false;

function setChatMinimized(state) {
  chatMinimized = state;
  if (chatDockEl) chatDockEl.classList.toggle('minimized', chatMinimized);
  if (btnToggleChatEl) btnToggleChatEl.textContent = chatMinimized ? 'Abrir' : '—';
}

if (btnToggleChatEl) btnToggleChatEl.addEventListener('click', () => setChatMinimized(!chatMinimized));

/* ================= WEBSOCKET, SALA DE ESPERA & CONVITES ================= */
let ws = null;
let mySocketId = null;
let isRoomHost = true;
let serverRooms = [];
let onlinePlayersList = [];
let currentStagingRoom = null;
let pendingInvite = null;
let lastStateSentAt = 0;

const inviteToastEl = document.getElementById('invite-toast');
const inviteToastTitleEl = document.getElementById('invite-toast-title');
const inviteToastSubEl = document.getElementById('invite-toast-sub');
const btnAcceptInviteEl = document.getElementById('btn-accept-invite');
const btnDeclineInviteEl = document.getElementById('btn-decline-invite');

function hideInviteToast() {
  pendingInvite = null;
  if (inviteToastEl) inviteToastEl.classList.remove('show');
}

if (btnDeclineInviteEl) btnDeclineInviteEl.addEventListener('click', () => { markUserInteraction(); hideInviteToast(); });
if (btnAcceptInviteEl) {
  btnAcceptInviteEl.addEventListener('click', () => {
    markUserInteraction();
    if (!pendingInvite) return;
    const targetRoomId = pendingInvite.roomId;
    hideInviteToast();
    isRoomHost = false;
    sendSocket({ type: 'joinRoom', roomId: targetRoomId });
  });
}

function setChatStatus(label, connected) {
  const el = document.getElementById('ui-chat-status');
  if (!el) return;
  el.textContent = label;
  el.style.color = connected ? '#6ee7b7' : '#fca5a5';
}

function mergeRemotePeers(incomingPeers) {
  const prevById = new Map(remotePeers.map(p => [p.id, p]));
  remotePeers = incomingPeers.map(raw => {
    const prev = prevById.get(raw.id);
    const targetX = Number.isFinite(Number(raw.x)) ? Number(raw.x) : (prev ? prev.targetX : 480);
    const targetY = Number.isFinite(Number(raw.y)) ? Number(raw.y) : (prev ? prev.targetY : 470);
    const targetVx = Number.isFinite(Number(raw.vx)) ? Number(raw.vx) : 0;
    const targetVy = Number.isFinite(Number(raw.vy)) ? Number(raw.vy) : 0;
    const facing = raw.facing === -1 ? -1 : 1;
    const rawHat = raw.hasKawaiiHat !== undefined && raw.hasKawaiiHat !== null ? raw.hasKawaiiHat : raw.hasConicalHat;
    const peerHasHat = rawHat !== undefined && rawHat !== null
      ? parseClientBoolean(rawHat, false)
      : (prev && prev.hasKawaiiHat !== undefined ? Boolean(prev.hasKawaiiHat) : false);

    if (!prev) {
      return { ...raw, hasKawaiiHat: peerHasHat, hasConicalHat: peerHasHat, x: targetX, y: targetY, targetX, targetY, targetVx, targetVy, staggerTimer: 0, staggerTilt: 0, facing };
    }

    const dist = Math.hypot(targetX - prev.x, targetY - prev.y);
    const snapFar = dist > 280;
    return {
      ...prev,
      ...raw,
      hasKawaiiHat: peerHasHat,
      hasConicalHat: peerHasHat,
      x: snapFar ? targetX : prev.x,
      y: snapFar ? targetY : prev.y,
      targetX, targetY, targetVx, targetVy,
      staggerTimer: prev.staggerTimer || 0,
      staggerTilt: prev.staggerTilt || 0,
      facing
    };
  });
}

function connectSocket() {
  if (forcedLogoutPending) return;
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
  setChatStatus('A ligar...', false);
  try {
    ws = new WebSocket(getServerWsUrl());
  } catch (e) {
    setChatStatus('Offline', false);
    return;
  }

  ws.addEventListener('open', () => {
    setChatStatus('Online', true);
    pushChat('Sistema', `Ligado como ${playerDisplayName}.`, 'sys');
    sendSocket({
      type: 'hello',
      token: authToken,
      name: playerDisplayName,
      skinId: currentSkin.id,
      hasKawaiiHat: readHatState(false),
      hasConicalHat: readHatState(false)
    });
    sendSocket({ type: 'getRanking' });
  });

  ws.addEventListener('message', event => {
    let data;
    try { data = JSON.parse(event.data); } catch { return; }

    if (data.type === 'force_logout') return handleForceLogout(data.reason || 'A tua conta foi ligada noutro dispositivo.');

    if (data.type === 'ranking' || data.type === 'rankingUpdate') {
      const list = data.ranking || data.players || data.users;
      if (Array.isArray(list)) {
        globalRankingEntries = list;
        renderGlobalRanking();
      }
    }

    if (data.type === 'welcome') {
      mySocketId = data.id;
      if (Array.isArray(data.rooms)) serverRooms = data.rooms;
      if (Array.isArray(data.onlinePlayers)) onlinePlayersList = data.onlinePlayers;
      if (Array.isArray(data.ranking)) globalRankingEntries = data.ranking;
      renderPublicRooms();
      renderStagingAndPresence();
      renderGlobalRanking();
    }

    if (data.type === 'presence') {
      if (Array.isArray(data.rooms)) serverRooms = data.rooms;
      if (Array.isArray(data.onlinePlayers)) onlinePlayersList = data.onlinePlayers;
      if (Array.isArray(data.ranking)) globalRankingEntries = data.ranking;
      renderPublicRooms();
      renderStagingAndPresence();
      renderGlobalRanking();
    }

    if (data.type === 'rooms' && Array.isArray(data.rooms)) {
      serverRooms = data.rooms;
      renderPublicRooms();
    }

    if (data.type === 'roomUpdated' && data.room) {
      currentStagingRoom = data.room;
      isRoomHost = data.room.hostId === mySocketId;
      roomConfig.mapIdx = Math.max(0, Math.min(ARENAS.length - 1, Number(data.room.mapIdx) || 0));
      roomConfig.totalRounds = Math.max(1, Math.min(8, Number(data.room.rounds) || 4));
      roomConfig.roomLabel = data.room.title || `Sala de ${playerDisplayName}`;
      updateLobbySelectionTexts();
      renderStagingAndPresence();
      if (gameMode === 'lobby' && roomsModalBackdropEl && !roomsModalBackdropEl.classList.contains('open')) {
        roomsModalBackdropEl.classList.add('open');
      }
    }

    if (data.type === 'roomInvite') {
      if (gameMode === 'match') return;
      pendingInvite = data;
      const mapName = ARENAS[data.mapIdx] ? ARENAS[data.mapIdx].name : 'Arena';
      if (inviteToastTitleEl) inviteToastTitleEl.textContent = `Convite de ${data.fromName || 'Jogador'}!`;
      if (inviteToastSubEl) inviteToastSubEl.textContent = `Sala "${data.roomTitle || 'Duelo'}" • ${mapName} • ${data.rounds || 4} Rounds`;
      if (inviteToastEl) inviteToastEl.classList.add('show');
      playTone(640, 'sine', 0.12, 0.06, 180);
    }

    if (data.type === 'kickedFromRoom') {
      currentStagingRoom = null;
      isRoomHost = true;
      renderStagingAndPresence();
      if (gameMode === 'match') enterLobbyMode(false);
      showBanner('SALA ENCERRADA', data.reason || 'Saíste da sala.', 1500);
    }

    if (data.type === 'peers' && Array.isArray(data.peers)) {
      mergeRemotePeers(data.peers);
      syncRivalFromPeers();
    }

    if ((data.type === 'dashHit' || data.type === 'doubleJumpHit') && (!data.targetId || data.targetId === mySocketId)) {
      const kbX = Number(data.kbX) || 0;
      const kbY = Number(data.kbY) || -280;
      const isDoubleJump = data.type === 'doubleJumpHit';
      player.vx = kbX;
      player.vy = kbY;
      player.onGround = false;
      player.staggerTimer = Math.min(0.45, (data.isDouble || isDoubleJump) ? 0.45 : 0.32);
      camera.shake = (data.isDouble || isDoubleJump) ? 11 : 7;
      spawnParticles(player.x, player.y, '#fde047', (data.isDouble || isDoubleJump) ? 18 : 10, 195);
      addFloatingText(player.x, player.y - 26, isDoubleJump ? 'DOUBLE JUMP HIT!' : (data.isDouble ? 'DOUBLE DASH HIT!' : 'DESEQUILIBRADO!'), '#fde047');
    }

    if (data.type === 'matchStart' && data.room) {
      currentStagingRoom = data.room;
      isRoomHost = data.room.hostId === mySocketId;
      applyServerRoomMatch(data.room);
    }

    if (data.type === 'chat') {
      const isMe = data.sender === playerDisplayName;
      pushChat(data.sender || 'Jogador', data.text || '', isMe ? 'you' : 'rival');
    }
  });

  ws.addEventListener('close', event => {
    remotePeers = [];
    currentStagingRoom = null;
    renderStagingAndPresence();
    if (event && event.code === 4001 && !forcedLogoutPending) {
      handleForceLogout('A tua conta foi ligada noutro dispositivo.');
      return;
    }
    setChatStatus('Offline', false);
  });

  ws.addEventListener('error', () => setChatStatus('Offline', false));
}

function sendSocket(payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify(payload));
      return true;
    } catch { return false; }
  }
  return false;
}

/* ================= CHAT ================= */
const chatMessagesEl = document.getElementById('chat-messages');
const chatFormEl = document.getElementById('chat-form');
const chatInputEl = document.getElementById('chat-input');

function pushChat(sender, text, role = 'sys') {
  if (!chatMessagesEl) return;
  const line = document.createElement('div');
  line.className = 'chat-line';
  const tagClass = role === 'you' ? 'tag-you' : (role === 'rival' ? 'tag-rival' : 'tag-sys');
  line.innerHTML = `<span class="${tagClass}">[${safeEscapeHtml(sender)}]</span> ${safeEscapeHtml(text)}`;
  chatMessagesEl.appendChild(line);
  while (chatMessagesEl.children.length > 35) chatMessagesEl.removeChild(chatMessagesEl.firstChild);
  chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
}

if (chatFormEl && chatInputEl) {
  chatFormEl.addEventListener('submit', e => {
    e.preventDefault();
    markUserInteraction();
    const raw = chatInputEl.value.trim();
    if (!raw) return;
    chatInputEl.value = '';

    if (raw.toLowerCase() === '/limpar') {
      chatMessagesEl.innerHTML = '';
      pushChat('Sistema', 'Chat limpo.', 'sys');
      return;
    }

    if (!sendSocket({ type: 'chat', text: raw })) {
      pushChat('Sistema', 'Servidor offline de momento.', 'sys');
    }
  });
}

/* ================= CRIAR, ESPERAR, CONVIDAR & PROCURAR SALA ================= */
const roomMapListEl = document.getElementById('room-map-list');
const roomRoundsListEl = document.getElementById('room-rounds-list');
const panelStagingRoomEl = document.getElementById('panel-staging-room');
const panelCreateRoomEl = document.getElementById('panel-create-room');
const panelFindRoomEl = document.getElementById('panel-find-room');
const roomSearchInputEl = document.getElementById('room-search-input');
const publicRoomsListEl = document.getElementById('public-rooms-list');
const stagingMembersGridEl = document.getElementById('staging-members-grid');
const stagingInviteListEl = document.getElementById('staging-invite-list');
const findOnlinePlayersListEl = document.getElementById('find-online-players-list');
const btnStartStagingMatchEl = document.getElementById('btn-start-staging-match');
const btnLeaveStagingRoomEl = document.getElementById('btn-leave-staging-room');
let lobbyActiveTab = 'create';

function setLobbyTab(tab) {
  lobbyActiveTab = tab;
  const createTab = document.getElementById('tab-create-room');
  const findTab = document.getElementById('tab-find-room');
  if (createTab) createTab.classList.toggle('active', tab === 'create');
  if (findTab) findTab.classList.toggle('active', tab === 'find');
  renderStagingAndPresence();
  if (tab === 'create') renderCreateRoomOptions();
  else renderPublicRooms();
}

const tabCreateRoomEl = document.getElementById('tab-create-room');
const tabFindRoomEl = document.getElementById('tab-find-room');
if (tabCreateRoomEl) tabCreateRoomEl.onclick = () => setLobbyTab('create');
if (tabFindRoomEl) tabFindRoomEl.onclick = () => setLobbyTab('find');

function renderStagingAndPresence() {
  const inStaging = Boolean(currentStagingRoom && currentStagingRoom.status !== 'playing' && gameMode === 'lobby');
  if (panelStagingRoomEl) panelStagingRoomEl.style.display = inStaging ? 'block' : 'none';
  if (panelCreateRoomEl) panelCreateRoomEl.style.display = (!inStaging && lobbyActiveTab === 'create') ? 'block' : 'none';
  if (panelFindRoomEl) panelFindRoomEl.style.display = (!inStaging && lobbyActiveTab === 'find') ? 'block' : 'none';

  if (inStaging && currentStagingRoom) {
    const arena = ARENAS[currentStagingRoom.mapIdx] || ARENAS[0];
    const titleEl = document.getElementById('staging-room-title');
    const metaEl = document.getElementById('staging-room-meta');
    if (titleEl) titleEl.textContent = currentStagingRoom.title || 'Sala de Espera';
    if (metaEl) metaEl.textContent = `${arena.name} • ${currentStagingRoom.rounds || 4} Rounds • ${currentStagingRoom.players || '1/2'}`;

    const members = Array.isArray(currentStagingRoom.members) ? currentStagingRoom.members : [];
    const renderSlot = (m, idx) => {
      if (!m) return `<div class="staging-slot empty">Vaga ${idx + 1}/2 • A aguardar jogador ou convite</div>`;
      const isHostMember = m.id === currentStagingRoom.hostId;
      const canKick = isRoomHost && m.id !== mySocketId;
      return `
        <div class="staging-slot">
          <div>
            <div class="staging-member-name">${safeEscapeHtml(m.name)}</div>
            <div class="staging-member-role">${isHostMember ? 'Anfitrião' : 'Desafiante'} • ${Number(m.matchWins) || 0} Vitórias</div>
          </div>
          ${canKick ? `<button type="button" class="ui-btn danger" onclick="kickStagingMember('${safeEscapeHtml(m.id)}')">Remover</button>` : ''}
        </div>
      `;
    };

    if (stagingMembersGridEl) stagingMembersGridEl.innerHTML = renderSlot(members[0], 0) + renderSlot(members[1], 1);

    if (btnStartStagingMatchEl) {
      btnStartStagingMatchEl.disabled = !isRoomHost;
      btnStartStagingMatchEl.textContent = isRoomHost
        ? (members.length >= 2 ? 'Iniciar Partida (2/2)' : 'Iniciar Partida')
        : 'A aguardar o anfitrião iniciar...';
    }

    if (stagingInviteListEl) {
      const invitable = onlinePlayersList.filter(p => p.id !== mySocketId && !members.some(m => m.id === p.id));
      if (invitable.length === 0) {
        stagingInviteListEl.innerHTML = `<div class="room-item-meta">Nenhum outro jogador online disponível para convidar agora.</div>`;
      } else {
        stagingInviteListEl.innerHTML = invitable.map(p => {
          const isBusy = p.status === 'em_partida' || members.length >= 2;
          const statusText = p.status === 'em_partida' ? 'Em partida' : (p.status === 'na_sala' ? 'Noutra sala' : 'Disponível');
          return `
            <div class="online-player-row">
              <div>
                <div class="room-item-title">${safeEscapeHtml(p.name)}</div>
                <div class="room-item-meta">${statusText} • ${p.matchWins || 0} Vitórias</div>
              </div>
              <button type="button" class="invite-btn" ${isBusy ? 'disabled' : ''} onclick="inviteOnlinePlayer('${safeEscapeHtml(p.id)}')">Convidar</button>
            </div>
          `;
        }).join('');
      }
    }
  }

  if (findOnlinePlayersListEl) {
    const others = onlinePlayersList.filter(p => p.id !== mySocketId);
    if (others.length === 0) {
      findOnlinePlayersListEl.innerHTML = `<div class="room-item-meta">Nenhum outro jogador online neste momento.</div>`;
    } else {
      findOnlinePlayersListEl.innerHTML = others.map(p => {
        const statusText = p.status === 'em_partida' ? 'Em partida' : (p.status === 'na_sala' ? 'Na sala' : 'No lobby');
        return `
          <div class="online-player-row">
            <div>
              <div class="room-item-title">${safeEscapeHtml(p.name)}</div>
              <div class="room-item-meta">${statusText} • ${p.matchWins || 0} Vitórias</div>
            </div>
            <span class="room-item-meta" style="color:#7dd3fc;font-weight:800;">${statusText}</span>
          </div>
        `;
      }).join('');
    }
  }
}

window.inviteOnlinePlayer = function(targetId) {
  markUserInteraction();
  if (sendSocket({ type: 'invitePlayer', targetId })) pushChat('Sistema', 'Convite enviado para o jogador.', 'sys');
};

window.kickStagingMember = function(targetId) {
  markUserInteraction();
  sendSocket({ type: 'kickPlayer', targetId });
};

if (btnStartStagingMatchEl) {
  btnStartStagingMatchEl.addEventListener('click', () => {
    markUserInteraction();
    if (isRoomHost) sendSocket({ type: 'startRoomMatch' });
  });
}

if (btnLeaveStagingRoomEl) {
  btnLeaveStagingRoomEl.addEventListener('click', () => {
    markUserInteraction();
    currentStagingRoom = null;
    sendSocket({ type: 'leaveRoom' });
    renderStagingAndPresence();
  });
}

function updateLobbySelectionTexts() {
  const arena = ARENAS[roomConfig.mapIdx] || ARENAS[0];
  const rLabel = `${roomConfig.totalRounds}R`;
  if (lobbySelectedInfoEl) lobbySelectedInfoEl.textContent = `${arena.name} • ${rLabel}`;
  if (lobbyRoomSummaryEl) lobbyRoomSummaryEl.textContent = `Quarto • ${arena.name} (${rLabel})`;
}

function renderCreateRoomOptions() {
  if (roomMapListEl) {
    roomMapListEl.innerHTML = ARENAS.map((a, idx) => `
      <button type="button" class="map-option ${a.hardcore ? 'hardcore' : ''} ${roomConfig.mapIdx === idx ? 'selected' : ''}" onclick="selectRoomMap(${idx})">
        ${safeEscapeHtml(a.name)}
      </button>
    `).join('');
  }

  if (roomRoundsListEl) {
    roomRoundsListEl.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8].map(r => `
      <button type="button" class="round-chip ${roomConfig.totalRounds === r ? 'selected' : ''}" onclick="selectRoomRounds(${r})">
        ${r}
      </button>
    `).join('');
  }

  updateLobbySelectionTexts();
}

window.selectRoomMap = function(idx) {
  markUserInteraction();
  roomConfig.mapIdx = idx;
  renderCreateRoomOptions();
  updateHUD(true);
};

window.selectRoomRounds = function(r) {
  markUserInteraction();
  roomConfig.totalRounds = r;
  renderCreateRoomOptions();
  updateHUD(true);
};

function renderPublicRooms() {
  if (!publicRoomsListEl) return;
  const term = (roomSearchInputEl ? roomSearchInputEl.value : '').trim().toLowerCase();
  const filtered = serverRooms.filter(r => {
    const mapName = (ARENAS[r.mapIdx] ? ARENAS[r.mapIdx].name : '').toLowerCase();
    return !term ||
      String(r.title || '').toLowerCase().includes(term) ||
      String(r.host || '').toLowerCase().includes(term) ||
      mapName.includes(term);
  });

  if (filtered.length === 0) {
    publicRoomsListEl.innerHTML = `<div class="room-item"><span class="room-item-meta">Nenhuma sala ativa no servidor de momento. Cria uma no separador "Criar Sala"!</span></div>`;
    return;
  }

  publicRoomsListEl.innerHTML = filtered.map(r => {
    const mapName = ARENAS[r.mapIdx] ? ARENAS[r.mapIdx].name : 'Arena';
    const stageBadge = r.status === 'playing' ? 'Em jogo' : 'Em espera';
    return `
      <div class="room-item">
        <div>
          <div class="room-item-title">${safeEscapeHtml(r.title)} <span style="color:#fde047;font-size:10px;">[${stageBadge}]</span></div>
          <div class="room-item-meta">Host: <b>${safeEscapeHtml(r.host)}</b> • ${safeEscapeHtml(mapName)} • ${r.rounds}R • ${r.players}</div>
        </div>
        <button type="button" class="join-room-btn" onclick="joinServerRoom('${safeEscapeHtml(r.id)}')">Entrar</button>
      </div>
    `;
  }).join('');
}

if (roomSearchInputEl) roomSearchInputEl.addEventListener('input', renderPublicRooms);

const btnRefreshRoomsEl = document.getElementById('btn-refresh-rooms');
if (btnRefreshRoomsEl) {
  btnRefreshRoomsEl.onclick = () => {
    sendSocket({
      type: 'hello',
      token: authToken,
      name: playerDisplayName,
      skinId: currentSkin.id,
      hasKawaiiHat: readHatState(false),
      hasConicalHat: readHatState(false)
    });
    renderPublicRooms();
    renderStagingAndPresence();
  };
}

window.joinServerRoom = function(roomId) {
  markUserInteraction();
  lockLandscapeAndFullscreen();
  syncPlayerNameFromLobbyInput();
  isRoomHost = false;
  if (!sendSocket({ type: 'joinRoom', roomId })) {
    pushChat('Sistema', 'Verifica se o servidor está online para entrar na sala.', 'sys');
  }
};

function createRoomAction() {
  markUserInteraction();
  lockLandscapeAndFullscreen();
  syncPlayerNameFromLobbyInput();
  isRoomHost = true;
  const isHardcore = Boolean(ARENAS[roomConfig.mapIdx]?.hardcore);
  const title = isHardcore ? `Hardcore • ${playerDisplayName}` : `Sala de ${playerDisplayName}`;
  if (!sendSocket({ type: 'createRoom', title, mapIdx: roomConfig.mapIdx, rounds: roomConfig.totalRounds })) {
    pushChat('Sistema', 'Verifica se o servidor está online para criar a sala.', 'sys');
  }
}

const btnStartRoomFightEl = document.getElementById('btn-start-room-fight');
if (btnStartRoomFightEl) btnStartRoomFightEl.onclick = createRoomAction;

/* ================= TRANSIÇÃO LOBBY / BATALHA ================= */
let roundNumber = 1;
let playerRoundWins = 0;
let rivalRoundWins = 0;
let roundPaused = false;
let matchFinished = false;
let dashHitCooldown = 0;
let doubleJumpHitCooldown = 0;

function syncBodyModeClasses() {
  document.body.classList.toggle('in-match', gameMode === 'match');
  if (lobbyShowcaseEl) lobbyShowcaseEl.classList.toggle('active', gameMode === 'lobby' && lobbyReady);
  if (gameMode !== 'lobby') {
    closeRoomsModal();
    closeSkinShopModal();
    closeRankingModal();
  }
}

function enterLobbyMode(showWelcome = true) {
  syncPlayerNameFromLobbyInput();
  clearTouchInputs();
  gameMode = 'lobby';
  activePlatforms = [];
  roundPaused = false;
  matchFinished = false;
  dashHitCooldown = 0;
  doubleJumpHitCooldown = 0;
  player.trail = [];

  if (lobbyWinsChipEl) lobbyWinsChipEl.textContent = `Vitórias: ${player.matchWins}`;
  syncSoundButtons();
  renderLobbySkins();
  renderCreateRoomOptions();
  renderPublicRooms();
  renderStagingAndPresence();
  syncBodyModeClasses();
  updateHUD(true);

  if (showWelcome) showBanner('LOBBY PRONTO', 'Gere as tuas cores e o Kawaii Hat ou entra numa sala.', 1200);
}

function resetPositionsForRound() {
  const spawnX = isRoomHost ? currentArena.pSpawnX : currentArena.rSpawnX;
  const spawnFacing = isRoomHost ? 1 : -1;
  const spawnY = currentArena.startFloorY - player.h * 0.5 - 4;
  dashHitCooldown = 0;
  doubleJumpHitCooldown = 0;

  Object.assign(player, {
    x: spawnX, y: spawnY, vx: 0, vy: 0, facing: spawnFacing,
    onGround: false, onWall: 0, wjWallSide: 0, wjTimer: 0, wjReady: false,
    coyoteTimer: PHYSICS.coyoteTime, jumpBufferTimer: 0,
    doubleJumpCooldown: 0, doubleJumpAnimTimer: 0, doubleJumpAttackTimer: 0,
    dashTimer: 0, dashCooldown: 0, isDoubleDashActive: false,
    doubleDashCooldown: 0, staggerTimer: 0, bounceCooldown: 0, trail: []
  });
}

function applyServerRoomMatch(room) {
  currentStagingRoom = null;
  syncPlayerNameFromLobbyInput();
  clearTouchInputs();
  gameMode = 'match';
  roomConfig.mapIdx = Math.max(0, Math.min(ARENAS.length - 1, Number(room.mapIdx) || 0));
  roomConfig.totalRounds = Math.max(1, Math.min(8, Number(room.rounds) || 4));
  roomConfig.roomLabel = room.title || `Sala de ${playerDisplayName}`;
  currentArena = ARENAS[roomConfig.mapIdx];
  activePlatforms = buildArenaPlatforms(currentArena);

  roundNumber = 1;
  playerRoundWins = 0;
  rivalRoundWins = 0;
  player.bounces = 0;
  rival.bounces = 0;
  roundPaused = false;
  matchFinished = false;

  resetPositionsForRound();
  syncBodyModeClasses();
  sendSocket({
    type: 'state',
    x: Math.round(player.x),
    y: Math.round(player.y),
    vx: 0, vy: 0,
    facing: player.facing,
    mode: gameMode,
    hasKawaiiHat: readHatState(false),
    hasConicalHat: readHatState(false)
  });
  syncRivalFromPeers();
  updateCamera(1, true);
  updateHUD(true);

  showBanner(
    `${currentArena.name} • ${roomConfig.totalRounds} Rounds`,
    currentArena.hardcore
      ? `HARDCORE — Apenas 1 piso pequeno no meio! Round 1 / ${roomConfig.totalRounds}`
      : `Sala "${roomConfig.roomLabel}" — Round 1 / ${roomConfig.totalRounds}`,
    1600
  );
  pushChat('Sistema', `Partida iniciada em "${roomConfig.roomLabel}" (${currentArena.name}).`, 'sys');
}

const hudButtonsEl = document.getElementById('hud-buttons');
if (hudButtonsEl) {
  hudButtonsEl.innerHTML = `
    <button type="button" class="ui-btn" id="hud-leave-room">Voltar ao Lobby</button>
    <button type="button" class="ui-btn" id="hud-toggle-sound">Som: On</button>
  `;
  const leaveBtn = document.getElementById('hud-leave-room');
  const soundBtn = document.getElementById('hud-toggle-sound');
  if (leaveBtn) {
    leaveBtn.onclick = () => {
      markUserInteraction();
      currentStagingRoom = null;
      sendSocket({ type: 'leaveRoom' });
      enterLobbyMode(true);
    };
  }
  if (soundBtn) soundBtn.onclick = toggleSound;
}

function syncRivalFromPeers() {
  if (gameMode === 'match' && remotePeers.length > 0) {
    const peer = remotePeers[0];
    const sk = getSkinById(peer.skinId);
    const rawHat = peer.hasKawaiiHat !== undefined && peer.hasKawaiiHat !== null ? peer.hasKawaiiHat : peer.hasConicalHat;
    rival.name = peer.name || 'Oponente';
    rival.skinId = sk.id;
    rival.hasKawaiiHat = rawHat !== undefined && rawHat !== null ? parseClientBoolean(rawHat, false) : false;
    rival.hasConicalHat = rival.hasKawaiiHat;
    rival.body = sk.body;
    rival.ear = sk.ear;
    rival.hat = sk.hat;
    rival.hatShade = sk.hatShade;
  } else if (gameMode === 'match') {
    rival.name = 'A aguardar...';
    rival.hasKawaiiHat = false;
    rival.hasConicalHat = false;
  }
  if (typeof drawAvatarPortrait === 'function') {
    drawAvatarPortrait(document.getElementById('ui-rival-avatar'), {
      body: rival.body || '#f472b6',
      ear: rival.ear || '#fbcfe8',
      hat: rival.hat || '#f59e0b',
      hatShade: rival.hatShade || '#d97706'
    }, rival.hasKawaiiHat);
  }
  updateHUD(true);
}

function getWinsNeeded(rounds) {
  return Math.floor(rounds / 2) + 1;
}

function spawnParticles(x, y, color, count = 10, speed = 170) {
  const scaledCount = isMobileDevice() ? Math.ceil(count * 0.6) : count;
  const allowed = Math.min(scaledCount, MAX_PARTICLES - particles.length);
  for (let i = 0; i < allowed; i++) {
    const a = Math.random() * 6.283185;
    const s = 35 + Math.random() * speed;
    particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 0.28 + Math.random() * 0.2, maxLife: 0.48,
      size: 2.5 + Math.random() * 2.5, color
    });
  }
}

function addFloatingText(x, y, text, color = '#fff') {
  if (floatingTexts.length > 8) floatingTexts.shift();
  floatingTexts.push({ x, y, text, color, life: 0.9 });
}

function showBanner(title, sub, durationMs = 1500) {
  const b = document.getElementById('duel-banner');
  if (!b) return;
  const titleEl = document.getElementById('banner-title');
  const subEl = document.getElementById('banner-sub');
  if (titleEl) titleEl.textContent = title;
  if (subEl) subEl.textContent = sub;
  b.classList.add('show');
  clearTimeout(showBanner._t);
  if (durationMs > 0) showBanner._t = setTimeout(() => b.classList.remove('show'), durationMs);
}

/* ================= FÍSICA DE COMBATE & MOVIMENTO ================= */
function requestJump() {
  player.jumpBufferTimer = PHYSICS.jumpBuffer;
}

function executeJump(fighter, isPlayer = true) {
  if (fighter.onGround || fighter.coyoteTimer > 0) {
    fighter.vy = -PHYSICS.jumpForce;
    fighter.onGround = false;
    fighter.coyoteTimer = 0;
    fighter.jumpBufferTimer = 0;
    fighter.wjReady = false;
    fighter.wjTimer = 0;
    if (isPlayer) {
      playTone(340, 'sine', 0.12, 0.06, 160);
      spawnParticles(fighter.x, fighter.y + fighter.h / 2, '#94a3b8', 5, 90);
    }
    return true;
  }

  if (fighter.wjReady && fighter.wjTimer > 0) {
    const side = fighter.wjWallSide || fighter.onWall || fighter.facing;
    fighter.vy = -PHYSICS.wjJumpVy;
    fighter.vx = -side * PHYSICS.wjPushVx;
    fighter.facing = -side;
    fighter.wjReady = false;
    fighter.wjTimer = 0;
    fighter.jumpBufferTimer = 0;
    if (isPlayer) {
      playTone(500, 'triangle', 0.13, 0.075, 240);
      spawnParticles(fighter.x + side * (fighter.w / 2), fighter.y, '#38bdf8', 8, 130);
      addFloatingText(fighter.x, fighter.y - 22, 'WJ!', '#38bdf8');
    }
    return true;
  }

  if (isPlayer && (fighter.doubleJumpCooldown || 0) <= 0) {
    fighter.doubleJumpCooldown = PHYSICS.doubleJumpCooldown;
    fighter.doubleJumpAnimTimer = 0.35;
    fighter.doubleJumpAttackTimer = PHYSICS.doubleJumpAttackWindow;
    fighter.vy = -PHYSICS.doubleJumpForce;
    fighter.onGround = false;
    fighter.jumpBufferTimer = 0;
    playTone(580, 'triangle', 0.18, 0.085, 280);
    spawnParticles(fighter.x, fighter.y + fighter.h / 2, '#fde047', 14, 180);
    addFloatingText(fighter.x, fighter.y - 24, 'DOUBLE JUMP!', '#fde047');
    updateHUD(true);
    return true;
  }

  return false;
}

function triggerDash(fighter, dirX, dirY, isPlayer = true) {
  if (fighter.dashTimer > 0) return;
  const canUseDoubleDash = isPlayer && fighter.doubleDashCooldown <= 0;

  if (canUseDoubleDash) {
    fighter.doubleDashCooldown = PHYSICS.doubleDashCooldown;
    fighter.dashCooldown = PHYSICS.dashCooldown;
    fighter.dashTimer = PHYSICS.doubleDashDuration;
    fighter.dashSpeedActive = PHYSICS.doubleDashSpeed;
    fighter.isDoubleDashActive = true;
  } else {
    if (fighter.dashCooldown > 0) return;
    fighter.dashCooldown = PHYSICS.dashCooldown;
    fighter.dashTimer = PHYSICS.dashDuration;
    fighter.dashSpeedActive = PHYSICS.dashSpeed;
    fighter.isDoubleDashActive = false;
  }

  let dx = dirX, dy = dirY;
  if (dx === 0 && dy === 0) dx = fighter.facing;
  const len = Math.hypot(dx, dy) || 1;
  fighter.dashDirX = dx / len;
  fighter.dashDirY = dy / len;

  if (isPlayer) {
    if (fighter.isDoubleDashActive) {
      playTone(620, 'sawtooth', 0.2, 0.09, 320);
      spawnParticles(fighter.x, fighter.y, '#fde047', 16, 220);
      addFloatingText(fighter.x, fighter.y - 24, 'DOUBLE DASH!', '#fde047');
    } else {
      playTone(460, 'sine', 0.14, 0.08, 220);
      spawnParticles(fighter.x, fighter.y, currentSkin.body, 9, 140);
    }
    updateHUD(true);
  }
}

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function finishRoundByFall(fallenIsPlayer) {
  if (roundPaused || matchFinished || gameMode !== 'match') return;
  roundPaused = true;
  camera.shake = 9;
  playTone(150, 'sawtooth', 0.28, 0.09, -90);
  spawnParticles(player.x, Math.min(player.y, currentArena.abyssY - 6), '#ef4444', 18, 200);

  if (fallenIsPlayer) rivalRoundWins++;
  else playerRoundWins++;
  updateHUD(true);

  const roundsPlayed = playerRoundWins + rivalRoundWins;
  const winsTarget = getWinsNeeded(roomConfig.totalRounds);
  const reachedTarget = playerRoundWins >= winsTarget || rivalRoundWins >= winsTarget;
  const reachedMaxRounds = roundsPlayed >= roomConfig.totalRounds && playerRoundWins !== rivalRoundWins;

  if (reachedTarget || reachedMaxRounds) {
    matchFinished = true;
    const playerWonMatch = playerRoundWins > rivalRoundWins;
    if (playerWonMatch) {
      player.matchWins++;
      if (lobbyWinsChipEl) lobbyWinsChipEl.textContent = `Vitórias: ${player.matchWins}`;
      renderGlobalRanking();
      sendSocket({ type: 'pvpWin', token: authToken, winnerName: playerDisplayName, matchWins: player.matchWins });
      savePlayerProgress(true);
      fetchGlobalRankingFromServer();
      showBanner('VITÓRIA NA PARTIDA!', `Resultado final: ${playerRoundWins} x ${rivalRoundWins}. +1 Vitória guardada no ranking!`, 1800);
    } else {
      rival.matchWins++;
      showBanner('DERROTA NA PARTIDA', `${rival.name} venceu ${rivalRoundWins} x ${playerRoundWins}. A voltar ao Lobby...`, 1800);
    }
    updateHUD(true);

    setTimeout(() => {
      if (gameMode === 'match') {
        sendSocket({ type: 'leaveRoom' });
        enterLobbyMode(true);
      }
    }, 1850);
    return;
  }

  const isSuddenDeath = roundsPlayed >= roomConfig.totalRounds && playerRoundWins === rivalRoundWins;
  const nextLabel = isSuddenDeath ? 'ROUND DECISIVO!' : `ROUND ${roundNumber + 1} / ${roomConfig.totalRounds}`;

  showBanner(
    fallenIsPlayer ? `${rival.name} venceu o round!` : `${playerDisplayName} venceu o round!`,
    `${nextLabel} — Placar: ${playerRoundWins} - ${rivalRoundWins}`,
    1400
  );

  setTimeout(() => {
    if (gameMode !== 'match' || matchFinished) return;
    roundNumber++;
    resetPositionsForRound();
    roundPaused = false;
    updateHUD(true);
  }, 1450);
}

function resolveFighterCollisions(dt) {
  if (roundPaused || matchFinished || remotePeers.length === 0) return;
  dashHitCooldown = Math.max(0, dashHitCooldown - dt);
  doubleJumpHitCooldown = Math.max(0, doubleJumpHitCooldown - dt);

  for (const peer of remotePeers) {
    if (peer.mode && peer.mode !== gameMode) continue;
    const dx = peer.x - player.x;
    const dy = peer.y - player.y;
    const overlapX = (player.w + 28) * 0.5 - Math.abs(dx);
    const overlapY = (player.h + 30) * 0.5 - Math.abs(dy);

    if (overlapX > 0 && overlapY > 0) {
      if (player.dashTimer > 0 && dashHitCooldown <= 0) {
        const wasDouble = player.isDoubleDashActive;
        dashHitCooldown = 0.25;
        player.dashTimer = 0;
        player.isDoubleDashActive = false;

        const dirSign = (player.dashDirX >= 0 ? 1 : -1) || (dx >= 0 ? 1 : -1);
        const kbVx = dirSign * (wasDouble ? PHYSICS.doubleDashKnockbackX : PHYSICS.dashKnockbackX);
        const kbVy = wasDouble ? PHYSICS.doubleDashKnockbackY : PHYSICS.dashKnockbackY;

        peer.targetVx = kbVx;
        peer.targetVy = kbVy;
        peer.targetX += dirSign * (wasDouble ? 56 : 38);
        peer.targetY -= wasDouble ? 20 : 12;
        peer.staggerTimer = wasDouble ? 0.68 : 0.5;
        peer.staggerTilt = dirSign * (wasDouble ? 0.48 : 0.36);

        player.vx = -dirSign * (wasDouble ? 180 : 140);
        player.vy = wasDouble ? -160 : -120;
        camera.shake = wasDouble ? 11 : 8;

        playTone(wasDouble ? 165 : 210, 'square', wasDouble ? 0.24 : 0.18, 0.09, -120);
        spawnParticles(peer.x, peer.y, '#fde047', wasDouble ? 18 : 14, 220);
        addFloatingText(peer.x, peer.y - 26, wasDouble ? 'DOUBLE DASH!' : 'DESEQUILIBRADO!', '#fde047');

        sendSocket({ type: 'dashHit', targetId: peer.id, kbX: kbVx, kbY: kbVy, isDouble: wasDouble });
      } else if ((player.doubleJumpAttackTimer || 0) > 0 && doubleJumpHitCooldown <= 0) {
        doubleJumpHitCooldown = 0.35;
        player.doubleJumpAttackTimer = 0;

        const dirSign = (dx >= 0 ? 1 : -1) || player.facing || 1;
        const kbVx = dirSign * PHYSICS.doubleJumpKnockbackX;
        const kbVy = PHYSICS.doubleJumpKnockbackY;

        peer.targetVx = kbVx;
        peer.targetVy = kbVy;
        peer.targetX += dirSign * 48;
        peer.targetY -= 18;
        peer.staggerTimer = 0.65;
        peer.staggerTilt = dirSign * 0.45;

        player.vy = Math.min(player.vy, -360);
        player.vx = -dirSign * 140;
        camera.shake = 10;

        playTone(520, 'sawtooth', 0.22, 0.09, 260);
        spawnParticles(peer.x, peer.y, '#fde047', 16, 210);
        addFloatingText(peer.x, peer.y - 28, 'DOUBLE JUMP HIT!', '#fde047');

        sendSocket({ type: 'doubleJumpHit', targetId: peer.id, kbX: kbVx, kbY: kbVy, isDouble: true });
      } else if (overlapX < overlapY) {
        const pushDir = dx >= 0 ? 1 : -1;
        const sep = overlapX * 0.5;
        player.x -= pushDir * sep;
        peer.x += pushDir * sep;
        peer.targetX += pushDir * sep;
        if (player.vx * pushDir > 0) player.vx *= 0.25;
      }
    }
  }
}

function stepFighter(fighter, moveInput, dt, isPlayer) {
  if (roundPaused || matchFinished) return;

  fighter.coyoteTimer = Math.max(0, fighter.coyoteTimer - dt);
  fighter.jumpBufferTimer = Math.max(0, fighter.jumpBufferTimer - dt);
  fighter.dashCooldown = Math.max(0, fighter.dashCooldown - dt);
  fighter.doubleDashCooldown = Math.max(0, (fighter.doubleDashCooldown || 0) - dt);
  fighter.doubleJumpCooldown = Math.max(0, (fighter.doubleJumpCooldown || 0) - dt);
  fighter.doubleJumpAnimTimer = Math.max(0, (fighter.doubleJumpAnimTimer || 0) - dt);
  fighter.doubleJumpAttackTimer = Math.max(0, (fighter.doubleJumpAttackTimer || 0) - dt);
  fighter.wjTimer = Math.max(0, fighter.wjTimer - dt);
  fighter.bounceCooldown = Math.max(0, fighter.bounceCooldown - dt);
  fighter.staggerTimer = Math.max(0, Math.min(0.45, (fighter.staggerTimer || 0) - dt));
  if (fighter.wjTimer <= 0) fighter.wjReady = false;

  const spdCap = PHYSICS.maxRunSpeed;
  const effectiveMove = fighter.staggerTimer > 0.25 ? 0 : moveInput;

  if (Math.abs(effectiveMove) > 0.05 && fighter.dashTimer <= 0) {
    fighter.facing = effectiveMove > 0 ? 1 : -1;
  }

  if (fighter.dashTimer > 0) {
    fighter.dashTimer -= dt;
    const spd = fighter.dashSpeedActive || PHYSICS.dashSpeed;
    fighter.vx = fighter.dashDirX * spd;
    fighter.vy = fighter.dashDirY * spd * 0.78;
    if (isPlayer) {
      fighter.trail.push({ x: fighter.x, y: fighter.y, alpha: 0.5, color: fighter.isDoubleDashActive ? '#fde047' : currentSkin.body });
      if (fighter.trail.length > 5) fighter.trail.shift();
    }
    if (fighter.dashTimer <= 0) fighter.isDoubleDashActive = false;
    if (isPlayer && Math.random() < 0.45) {
      spawnParticles(fighter.x, fighter.y, fighter.isDoubleDashActive ? '#fde047' : currentSkin.body, fighter.isDoubleDashActive ? 2 : 1, 55);
    }
  } else {
    const accel = fighter.onGround ? PHYSICS.moveAccel : PHYSICS.airAccel;
    if (Math.abs(effectiveMove) > 0.04) {
      fighter.vx += effectiveMove * accel * dt;
      if (Math.abs(fighter.vx) > spdCap && fighter.staggerTimer <= 0) {
        fighter.vx = Math.sign(fighter.vx) * spdCap;
      }
    } else {
      const decel = (fighter.staggerTimer > 0 ? PHYSICS.friction * 0.5 : PHYSICS.friction) * dt;
      if (Math.abs(fighter.vx) <= decel) fighter.vx = 0;
      else fighter.vx -= Math.sign(fighter.vx) * decel;
    }

    fighter.vy += PHYSICS.gravity * dt;
    if (fighter.onWall !== 0 && !fighter.onGround && fighter.vy > PHYSICS.wallSlideMaxSpeed) {
      fighter.vy = PHYSICS.wallSlideMaxSpeed;
    }
  }

  if (isPlayer && Array.isArray(fighter.trail)) {
    for (let i = fighter.trail.length - 1; i >= 0; i--) {
      fighter.trail[i].alpha -= dt * 3.4;
      if (fighter.trail[i].alpha <= 0) fighter.trail.splice(i, 1);
    }
  }

  if (fighter.jumpBufferTimer > 0) executeJump(fighter, isPlayer);

  const prevVy = fighter.vy;
  fighter.x += fighter.vx * dt;
  fighter.onWall = 0;

  for (const p of activePlatforms) {
    if (p.type === 'startFloor' || p.type === 'upperFloor') continue;
    if (rectsOverlap(fighter.x - fighter.w / 2, fighter.y - fighter.h / 2, fighter.w, fighter.h, p.x, p.y, p.w, p.h)) {
      if (fighter.vx > 0) {
        fighter.x = p.x - fighter.w / 2;
        fighter.vx = 0;
        fighter.onWall = 1;
        if (!fighter.onGround && prevVy > PHYSICS.minFallForWj) {
          fighter.wjReady = true; fighter.wjWallSide = 1; fighter.wjTimer = PHYSICS.wjChargeWindow;
        }
      } else if (fighter.vx < 0) {
        fighter.x = p.x + p.w + fighter.w / 2;
        fighter.vx = 0;
        fighter.onWall = -1;
        if (!fighter.onGround && prevVy > PHYSICS.minFallForWj) {
          fighter.wjReady = true; fighter.wjWallSide = -1; fighter.wjTimer = PHYSICS.wjChargeWindow;
        }
      }
    }
  }

  if (fighter.onWall !== 0 && !fighter.onGround && fighter.vy > PHYSICS.minFallForWj) {
    fighter.wjReady = true;
    fighter.wjWallSide = fighter.onWall;
    fighter.wjTimer = Math.max(fighter.wjTimer, PHYSICS.wjChargeWindow);
  }

  const prevBottom = fighter.y + fighter.h / 2;
  const wasGround = fighter.onGround;
  fighter.y += fighter.vy * dt;
  fighter.onGround = false;

  for (const p of activePlatforms) {
    if (rectsOverlap(fighter.x - fighter.w / 2, fighter.y - fighter.h / 2, fighter.w, fighter.h, p.x, p.y, p.w, p.h)) {
      if (p.type === 'startFloor' || p.type === 'upperFloor') {
        if (fighter.vy >= 0 && prevBottom <= p.y + 18) {
          fighter.y = p.y - fighter.h / 2;
          fighter.vy = 0;
          fighter.onGround = true;
          fighter.wjReady = false;
          fighter.wjTimer = 0;
          fighter.coyoteTimer = PHYSICS.coyoteTime;
        }
      } else if (fighter.vy < 0) {
        fighter.y = p.y + p.h + fighter.h / 2;
        fighter.vy = 0;
      }
    }
  }

  if (wasGround && !fighter.onGround && fighter.vy >= 0) fighter.coyoteTimer = PHYSICS.coyoteTime;

  if (gameMode === 'match' && fighter.y + fighter.h / 2 >= currentArena.abyssY) {
    finishRoundByFall(isPlayer);
  }
}

function checkAirHeadBounce() {
  if (roundPaused || matchFinished || player.bounceCooldown > 0 || remotePeers.length === 0) return;
  for (const peer of remotePeers) {
    if (peer.mode && peer.mode !== gameMode) continue;
    const dx = Math.abs(player.x - peer.x);
    const dy = peer.y - player.y;
    if (dx < 32 && dy > 6 && dy < 44 && player.vy >= -90) {
      const forwardDir = (peer.x >= player.x ? 1 : -1) * (player.facing || 1);
      player.vy = -PHYSICS.overJumpBoostVy;
      player.vx = forwardDir * PHYSICS.overJumpBoostVx;
      player.onGround = false;
      player.dashCooldown = Math.max(0, player.dashCooldown - 0.45);
      player.bounceCooldown = 0.24;
      player.bounces++;
      playTone(680, 'triangle', 0.16, 0.085, 260);
      spawnParticles(player.x, player.y + player.h / 2, '#fde047', 12, 175);
      addFloatingText(player.x, player.y - 26, 'IMPULSO EXTRA!', '#fde047');
      break;
    }
  }
}

/* ================= CONTROLES & HUD ================= */
const keys = {};
const btnLeftEl = document.getElementById('btn-left');
const btnRightEl = document.getElementById('btn-right');
const activeSlidePointers = new Map();

function clearTouchInputs() {
  activeSlidePointers.clear();
  if (btnLeftEl) btnLeftEl.classList.remove('pressed');
  if (btnRightEl) btnRightEl.classList.remove('pressed');
  const jumpBtn = document.getElementById('btn-jump');
  const dashBtn = document.getElementById('btn-dash');
  if (jumpBtn) jumpBtn.classList.remove('pressed');
  if (dashBtn) dashBtn.classList.remove('pressed');
}

function syncSlideButtonsVisual() {
  let leftPressed = false, rightPressed = false;
  for (const dir of activeSlidePointers.values()) {
    if (dir === -1) leftPressed = true;
    else if (dir === 1) rightPressed = true;
  }
  if (btnLeftEl) btnLeftEl.classList.toggle('pressed', leftPressed);
  if (btnRightEl) btnRightEl.classList.toggle('pressed', rightPressed);
}

function getButtonDirAtPoint(clientX, clientY) {
  const hit = document.elementFromPoint(clientX, clientY);
  if (hit && btnLeftEl && btnRightEl) {
    if (hit === btnLeftEl || btnLeftEl.contains(hit)) return -1;
    if (hit === btnRightEl || btnRightEl.contains(hit)) return 1;
  }
  if (btnLeftEl && btnRightEl) {
    const lRect = btnLeftEl.getBoundingClientRect();
    const rRect = btnRightEl.getBoundingClientRect();
    if (clientY >= lRect.top - 32 && clientY <= lRect.bottom + 32) {
      if (clientX >= lRect.left - 24 && clientX <= lRect.right + 8) return -1;
      if (clientX > lRect.right + 8 && clientX <= rRect.right + 24) return 1;
    }
  }
  return 0;
}

function handleSlidePointerDown(e, fallbackDir) {
  if (gameMode !== 'match') return;
  markUserInteraction();
  e.preventDefault();
  try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
  activeSlidePointers.set(e.pointerId, getButtonDirAtPoint(e.clientX, e.clientY) || fallbackDir);
  syncSlideButtonsVisual();
}

function handleSlidePointerMove(e) {
  if (!activeSlidePointers.has(e.pointerId)) return;
  e.preventDefault();
  activeSlidePointers.set(e.pointerId, getButtonDirAtPoint(e.clientX, e.clientY));
  syncSlideButtonsVisual();
}

function handleSlidePointerUp(e) {
  if (!activeSlidePointers.has(e.pointerId)) return;
  e.preventDefault();
  activeSlidePointers.delete(e.pointerId);
  syncSlideButtonsVisual();
}

if (btnLeftEl) {
  btnLeftEl.addEventListener('pointerdown', e => handleSlidePointerDown(e, -1));
  btnLeftEl.addEventListener('pointermove', handleSlidePointerMove);
  btnLeftEl.addEventListener('pointerup', handleSlidePointerUp);
  btnLeftEl.addEventListener('pointercancel', handleSlidePointerUp);
}
if (btnRightEl) {
  btnRightEl.addEventListener('pointerdown', e => handleSlidePointerDown(e, 1));
  btnRightEl.addEventListener('pointermove', handleSlidePointerMove);
  btnRightEl.addEventListener('pointerup', handleSlidePointerUp);
  btnRightEl.addEventListener('pointercancel', handleSlidePointerUp);
}
window.addEventListener('pointerup', handleSlidePointerUp);
window.addEventListener('pointercancel', handleSlidePointerUp);
window.addEventListener('blur', clearTouchInputs);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearTouchInputs(); });

window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeRoomsModal();
    closeSkinShopModal();
    closeRankingModal();
  }
  if (gameMode !== 'match' || document.activeElement === chatInputEl || document.activeElement === roomSearchInputEl) return;
  markUserInteraction();
  const k = e.key.toLowerCase();
  if (!e.repeat && !keys[k]) {
    if (k === 'w' || k === 'arrowup' || e.code === 'Space') {
      e.preventDefault();
      requestJump();
    }
    if (k === 'shift' || k === 'k') {
      e.preventDefault();
      const dx = (keys['a'] || keys['arrowleft']) ? -1 : ((keys['d'] || keys['arrowright']) ? 1 : player.facing);
      const dy = (keys['w'] || keys['arrowup']) ? -0.55 : -0.25;
      triggerDash(player, dx, dy, true);
    }
  }
  keys[k] = true;
});

window.addEventListener('keyup', e => {
  if (!e || typeof e.key !== 'string') return;
  keys[e.key.toLowerCase()] = false;
});

function bindPulse(id, fn) {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('pointerdown', e => {
    if (gameMode !== 'match') return;
    markUserInteraction();
    e.preventDefault();
    el.classList.add('pressed');
    fn();
  });
  const clear = () => el.classList.remove('pressed');
  el.addEventListener('pointerup', clear);
  el.addEventListener('pointercancel', clear);
  el.addEventListener('pointerleave', clear);
}

bindPulse('btn-jump', requestJump);
bindPulse('btn-dash', () => {
  let touchDir = 0;
  for (const dir of activeSlidePointers.values()) {
    if (dir === -1 || dir === 1) { touchDir = dir; break; }
  }
  triggerDash(player, touchDir || player.facing, -0.45, true);
});

const hudEls = {
  dashFill: document.getElementById('dash-fill'),
  dashTxt: document.getElementById('ui-dash-txt'),
  jumpSpecialFill: document.getElementById('jump-special-fill'),
  jumpTxt: document.getElementById('ui-jump-txt'),
  playerName: document.getElementById('ui-player-name'),
  modeBadge: document.getElementById('ui-mode-badge'),
  roomCfg: document.getElementById('ui-room-cfg'),
  bounces: document.getElementById('ui-bounces'),
  rivalName: document.getElementById('ui-rival-name'),
  score: document.getElementById('ui-score'),
  matchWins: document.getElementById('ui-match-wins'),
  btnDash: document.getElementById('btn-dash'),
  dashCooldownLabel: document.getElementById('dash-cooldown-label'),
  btnJump: document.getElementById('btn-jump'),
  jumpCooldownLabel: document.getElementById('jump-cooldown-label')
};

let lastHudSyncAt = 0;
function updateHUD(force = false) {
  const now = performance.now();
  if (!force && now - lastHudSyncAt < 80) return;
  lastHudSyncAt = now;

  const ddCd = Math.max(0, player.doubleDashCooldown || 0);
  const isDashReady = ddCd <= 0;
  const dashPct = Math.round(Math.max(0, Math.min(100, (1 - ddCd / PHYSICS.doubleDashCooldown) * 100)));

  const djCd = Math.max(0, player.doubleJumpCooldown || 0);
  const isJumpReady = djCd <= 0;
  const jumpPct = Math.round(Math.max(0, Math.min(100, (1 - djCd / PHYSICS.doubleJumpCooldown) * 100)));

  if (hudEls.btnDash) {
    hudEls.btnDash.classList.toggle('special-ready', isDashReady);
    hudEls.btnDash.classList.toggle('cooling', !isDashReady);
  }
  if (hudEls.dashCooldownLabel) hudEls.dashCooldownLabel.textContent = isDashReady ? '2X DASH' : `${ddCd.toFixed(1)}s`;
  if (hudEls.dashFill) {
    hudEls.dashFill.style.width = `${dashPct}%`;
    hudEls.dashFill.style.background = isDashReady ? 'linear-gradient(90deg, #eab308, #fde047)' : 'linear-gradient(90deg, #0284c7, #38bdf8)';
  }
  if (hudEls.dashTxt) hudEls.dashTxt.textContent = isDashReady ? '2X Pronto!' : `${ddCd.toFixed(1)}s`;

  if (hudEls.btnJump) {
    hudEls.btnJump.classList.toggle('special-ready', isJumpReady);
    hudEls.btnJump.classList.toggle('cooling', !isJumpReady);
  }
  if (hudEls.jumpCooldownLabel) hudEls.jumpCooldownLabel.textContent = isJumpReady ? '2X PULO' : `${djCd.toFixed(1)}s`;
  if (hudEls.jumpSpecialFill) {
    hudEls.jumpSpecialFill.style.width = `${jumpPct}%`;
    hudEls.jumpSpecialFill.style.background = isJumpReady ? 'linear-gradient(90deg, #eab308, #fde047)' : 'linear-gradient(90deg, #0284c7, #38bdf8)';
  }
  if (hudEls.jumpTxt) hudEls.jumpTxt.textContent = isJumpReady ? '2X Pronto!' : `${djCd.toFixed(1)}s`;

  if (hudEls.playerName) hudEls.playerName.textContent = playerDisplayName;
  if (hudEls.modeBadge) hudEls.modeBadge.textContent = roundNumber > roomConfig.totalRounds ? 'Decisivo' : `Round ${roundNumber} / ${roomConfig.totalRounds}`;
  if (hudEls.roomCfg) hudEls.roomCfg.textContent = `${currentArena.name} • ${roomConfig.totalRounds}R`;
  if (hudEls.bounces) hudEls.bounces.textContent = player.bounces;
  if (hudEls.rivalName) hudEls.rivalName.textContent = rival.name;
  if (hudEls.score) hudEls.score.textContent = `${playerRoundWins} - ${rivalRoundWins}`;
  if (hudEls.matchWins) hudEls.matchWins.textContent = player.matchWins;
}

function update(dt, now) {
  if (!lobbyReady) return;

  if (gameMode === 'match') {
    let moveInput = 0;
    if (document.activeElement !== chatInputEl && document.activeElement !== roomSearchInputEl) {
      if (keys['a'] || keys['arrowleft']) moveInput -= 1;
      if (keys['d'] || keys['arrowright']) moveInput += 1;
      for (const dir of activeSlidePointers.values()) {
        if (dir === -1 || dir === 1) { moveInput = dir; break; }
      }
    }

    if (!roundPaused && !matchFinished) {
      stepFighter(player, moveInput, dt, true);
      resolveFighterCollisions(dt);
      checkAirHeadBounce();
    }

    const smoothFactor = Math.min(1, 20 * dt);
    for (const peer of remotePeers) {
      peer.staggerTimer = Math.max(0, (peer.staggerTimer || 0) - dt);
      if (peer.staggerTimer <= 0) peer.staggerTilt = (peer.staggerTilt || 0) * Math.pow(0.05, dt);
      if (Number.isFinite(peer.targetX)) {
        peer.targetX += (peer.targetVx || 0) * dt * 0.65;
        peer.x += (peer.targetX - peer.x) * smoothFactor;
      }
      if (Number.isFinite(peer.targetY)) {
        peer.targetY += (peer.targetVy || 0) * dt * 0.65;
        peer.y += (peer.targetY - peer.y) * smoothFactor;
      }
    }

    if (now - lastStateSentAt >= STATE_SEND_INTERVAL) {
      lastStateSentAt = now;
      sendSocket({
        type: 'state',
        x: Math.round(player.x),
        y: Math.round(player.y),
        vx: Math.round(player.vx),
        vy: Math.round(player.vy),
        facing: player.facing,
        mode: gameMode,
        hasKawaiiHat: readHatState(false),
        hasConicalHat: readHatState(false)
      });
    }

    updateArenaPetals(dt);
    updateCamera(dt, false);
    camera.shake = Math.max(0, camera.shake - 24 * dt);
    updateHUD(false);
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y -= 30 * dt; ft.life -= dt;
    if (ft.life <= 0) floatingTexts.splice(i, 1);
  }
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt, now);
  draw(now);
  requestAnimationFrame(loop);
}

syncSoundButtons();
renderLobbySkins();
renderCreateRoomOptions();
renderPublicRooms();
renderStagingAndPresence();
tryAutoLoginWithSavedToken();
requestAnimationFrame(loop);
