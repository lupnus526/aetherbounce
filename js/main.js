/* =============== CATÁLOGO: CORES, ACESSÓRIOS E EFEITOS =============== */
const SKINS = [
  {
    id: 'color_red',
    name: 'Vermelho',
    category: 'skins',
    price: 100,
    unlocked: false,
    body: '#ef4444',
    ear: '#fecaca'
  },
  {
    id: 'color_yellow',
    name: 'Amarelo',
    category: 'skins',
    price: 100,
    unlocked: false,
    body: '#eab308',
    ear: '#fef08a'
  },
  {
    id: 'color_green',
    name: 'Verde',
    category: 'skins',
    price: 100,
    unlocked: false,
    body: '#22c55e',
    ear: '#bbf7d0'
  },
  {
    id: 'color_cyan',
    name: 'Cyan',
    category: 'skins',
    price: 120,
    unlocked: false,
    body: '#06b6d4',
    ear: '#a5f3fc'
  },
  {
    id: 'color_water',
    name: 'Água',
    category: 'skins',
    price: 120,
    unlocked: false,
    body: '#2dd4bf',
    ear: '#99f6e4'
  },
  {
    id: 'color_emerald',
    name: 'Esmeralda',
    category: 'skins',
    price: 150,
    unlocked: false,
    body: '#10b981',
    ear: '#a7f3d0'
  },
  {
    id: 'color_purple',
    name: 'Roxo',
    category: 'skins',
    price: 150,
    unlocked: false,
    body: '#a855f7',
    ear: '#e9d5ff'
  }
];

/* Adicione novos acessórios aqui seguindo este mesmo padrão (um objeto por acessório) */
const SHOP_ACCESSORIES = [
  {
    id: 'kawaii_hat',
    name: 'Kawaii Hat',
    category: 'accessories',
    drawType: 'kawaii_hat',
    price: 120,
    unlocked: false
  }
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

let playerCoins = 1000;
let currentSkin = DEFAULT_BASE_MODEL;
let hasKawaiiHat = false;
let hasConicalHat = false;
let currentEffectId = null;
let previewSkin = DEFAULT_BASE_MODEL;
let previewKawaiiHat = false;
let previewYawAngle = 0;
let previewTargetYaw = 0;
let activeShopTab = 'skins';
let activeShopSection = 'shop';
let playerDisplayName = 'Jogador';
let lobbyReady = false;
let isSyncingShopUI = false;
let lobbyHeroRafId = null;
let shuriPresetApplied = false;

const startScreenEl = document.getElementById('start-screen');
const startFormEl = document.getElementById('start-form');
const startNameInputEl = document.getElementById('start-name-input');
const startPassInputEl = document.getElementById('start-pass-input');
const authFeedbackEl = document.getElementById('auth-feedback');
const tabAuthLoginEl = document.getElementById('tab-auth-login');
const tabAuthRegisterEl = document.getElementById('tab-auth-register');
const rotateOverlayEl = document.getElementById('rotate-overlay');
const btnForceLandscapeEl = document.getElementById('btn-force-landscape');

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
const chatDockEl = document.getElementById('chat-dock');
const chatMessagesEl = document.getElementById('chat-messages');
const uiChatStatusEl = document.getElementById('ui-chat-status');

function injectPrettyShopButtonStyles() {
  if (document.getElementById('eldash-pretty-shop-btn-style')) return;
  const style = document.createElement('style');
  style.id = 'eldash-pretty-shop-btn-style';
  style.textContent = `
    .eldash-buy-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      width: 100%;
      margin-top: 6px;
      padding: 7px 10px;
      border-radius: 10px;
      border: 1px solid rgba(253, 224, 71, 0.55);
      background: linear-gradient(135deg, rgba(245, 158, 11, 0.24), rgba(234, 179, 8, 0.12));
      color: #fef08a;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.2px;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(2, 6, 23, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.16);
      transition: transform 0.14s ease, box-shadow 0.14s ease, background 0.14s ease, border-color 0.14s ease;
    }
    .eldash-buy-btn:hover:not(:disabled) {
      transform: translateY(-1px);
      border-color: #fde047;
      background: linear-gradient(135deg, rgba(250, 204, 21, 0.36), rgba(217, 119, 6, 0.24));
      box-shadow: 0 6px 16px rgba(250, 204, 21, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.28);
    }
    .eldash-buy-btn:active:not(:disabled) {
      transform: translateY(0);
    }
    .eldash-buy-btn:disabled {
      opacity: 0.48;
      cursor: not-allowed;
      border-color: rgba(148, 163, 184, 0.28);
      background: rgba(30, 41, 59, 0.55);
      color: #94a3b8;
      box-shadow: none;
    }
    .eldash-equip-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      width: 100%;
      margin-top: 6px;
      padding: 7px 10px;
      border-radius: 10px;
      border: 1px solid rgba(56, 189, 248, 0.45);
      background: linear-gradient(135deg, rgba(14, 165, 233, 0.24), rgba(2, 132, 199, 0.14));
      color: #e0f2fe;
      font-size: 11px;
      font-weight: 800;
      cursor: pointer;
      transition: transform 0.14s ease, background 0.14s ease, border-color 0.14s ease;
    }
    .eldash-equip-btn:hover {
      transform: translateY(-1px);
      border-color: #38bdf8;
      background: linear-gradient(135deg, rgba(56, 189, 248, 0.35), rgba(2, 132, 199, 0.24));
    }
    .eldash-equip-btn.is-equipped {
      border-color: rgba(74, 222, 128, 0.5);
      background: rgba(22, 163, 74, 0.2);
      color: #86efac;
    }
    .eldash-owned-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      margin-top: 6px;
      padding: 6px 10px;
      border-radius: 10px;
      border: 1px solid rgba(125, 211, 252, 0.28);
      background: rgba(15, 23, 42, 0.65);
      color: #7dd3fc;
      font-size: 10.5px;
      font-weight: 800;
    }
  `;
  document.head.appendChild(style);
}

function safeParseBool(val, fallback = false) {
  if (typeof parseClientBoolean === 'function') {
    return parseClientBoolean(val, fallback);
  }
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  if (typeof val === 'string') {
    const clean = val.trim().toLowerCase();
    if (clean === 'true' || clean === '1') return true;
    if (clean === 'false' || clean === '0') return false;
  }
  return fallback;
}

function setHatEquippedState(enabled) {
  const nextVal = Boolean(enabled);
  hasKawaiiHat = nextVal;
  hasConicalHat = nextVal;
  if (typeof player !== 'undefined' && player) {
    player.hasKawaiiHat = nextVal;
    player.hasConicalHat = nextVal;
  }
}

/* =============== REGRAS DE CONTA (SHURI) E RÓTULOS DO MENU =============== */
function applyAccountOwnershipRules() {
  const nameInputEl = lobbyNameInputEl || document.getElementById('lobby-name-input');
  const rawName = (nameInputEl && nameInputEl.value ? nameInputEl.value : playerDisplayName || '').trim().toLowerCase();
  const kawaiiItem = SHOP_ACCESSORIES.find(item => item.id === 'kawaii_hat');
  const redSkin = SKINS.find(item => item.id === 'color_red');

  if (rawName === 'shuri') {
    if (kawaiiItem) kawaiiItem.unlocked = true;
    if (!shuriPresetApplied) {
      shuriPresetApplied = true;
      if (redSkin) {
        currentSkin = redSkin;
        previewSkin = redSkin;
      }
      setHatEquippedState(true);
      previewKawaiiHat = true;
    }
  }
}

function syncShopLabels() {
  document.querySelectorAll('button, a, span, div, label').forEach(el => {
    if (el.children.length === 0 && typeof el.textContent === 'string') {
      const txt = el.textContent.trim();
      if (txt === 'Minhas Skins') {
        el.textContent = 'Inventário';
      } else if (txt === 'SKINS' || txt === 'Skins') {
        el.textContent = 'CORES';
      } else if (txt === 'Conical Hat') {
        el.textContent = 'Kawaii Hat';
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
    if (el.children.length <= 4 && /ACESSÓRIO DE CABEÇA/i.test(el.textContent) && /(Conical Hat|Kawaii Hat|Hat Kawaii)/i.test(el.textContent)) {
      el.style.display = 'none';
    }
  });
}

function ensureShopCoinsBadge() {
  if (!skinShopModalBackdropEl) return;
  let badgeEl = document.getElementById('shop-coins-badge');
  if (!badgeEl) {
    const catTabsEl = skinShopModalBackdropEl.querySelector('.shop-category-tabs');
    if (!catTabsEl) return;
    badgeEl = document.createElement('div');
    badgeEl.id = 'shop-coins-badge';
    badgeEl.style.cssText = [
      'margin-left:auto',
      'padding:5px 12px',
      'border-radius:999px',
      'background:linear-gradient(135deg, rgba(250,204,21,0.22), rgba(217,119,6,0.14))',
      'border:1px solid rgba(250,204,21,0.55)',
      'color:#fef08a',
      'font-size:11.5px',
      'font-weight:800',
      'white-space:nowrap'
    ].join(';');
    catTabsEl.appendChild(badgeEl);
  }
  badgeEl.textContent = `🪙 ${Math.max(0, Math.floor(Number(playerCoins) || 0))} moedas`;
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
  if (typeof price === 'number' && price > 0) {
    return `${price} moedas`;
  }
  return 'Grátis';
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
  const w = targetCanvas.width;
  const h = targetCanvas.height;
  const floatY = Math.sin(performance.now() * 0.0026 + phaseIndex) * 1.0;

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
    sctx.save();
    sctx.translate(0, 7);
    sctx.scale(0.86, 0.86);
    drawBodyPanel(sctx, currentSkin.body || '#38bdf8', 0, '#cbd5e1', 1.6, false, 0, 0);
    sctx.restore();

    sctx.save();
    sctx.translate(0, -1);
    sctx.scale(1.12, 1.12);
    drawKawaiiHatShape(sctx, 0, item.hatColor || HAT_CONFIG.color || '#322a2a');
    sctx.restore();
  }

  sctx.restore();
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
    conicalHat
  } = options;

  const hatFlag = kawaiiHat !== undefined && kawaiiHat !== null
    ? Boolean(kawaiiHat)
    : Boolean(conicalHat);

  const t = performance.now() * 0.001;
  const cfg = buildBenchConfig(skinObj, hatFlag);

  drawBackPanel(context, bambooSway, t, cfg);
  drawBodyPanel(context, cfg.bodyColor, t, strokeColor, lineWidth, showTail, tailWave, facing);
  drawHatPanel(context, earLift, t, cfg);
  drawEarsPanel(context, earLift, t, cfg);
}

function drawAvatarPortrait(targetCanvas, skinObj, kawaiiHat = false, phaseIndex = 0) {
  if (!targetCanvas) return;
  const actx = targetCanvas.getContext('2d');
  const cw = targetCanvas.width;
  const ch = targetCanvas.height;
  const t = performance.now() * 0.001;
  const floatY = Math.sin(t * 3.1 + phaseIndex * 1.1) * 2.2;

  actx.clearRect(0, 0, cw, ch);
  actx.save();
  actx.translate(cw * 0.52, ch * 0.62 + floatY);
  const sc = Math.min(cw, ch) / 72;
  actx.scale(sc, sc);
  drawCharacterSprite(actx, skinObj || DEFAULT_BASE_MODEL, {
    earLift: Math.sin(t * 4 + phaseIndex) * 0.6,
    bambooSway: Math.sin(t * 3 + phaseIndex) * 0.35,
    facing: 0,
    strokeColor: '#ffffff',
    lineWidth: 1.9,
    showTail: true,
    tailWave: Math.sin(t * 5 + phaseIndex) * 1.5,
    kawaiiHat: Boolean(kawaiiHat)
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

  drawCharacterSprite(hctx, currentSkin || DEFAULT_BASE_MODEL, {
    earLift: earWiggle * 0.6,
    bambooSway,
    facing: 0,
    strokeColor: '#ffffff',
    lineWidth: 2.1,
    showTail: true,
    tailWave: Math.sin(nowSec * 4) * 3,
    kawaiiHat: Boolean(hasKawaiiHat)
  });
  hctx.restore();
}

function tickLobbyHeroLoop() {
  const isLobbyVisible =
    lobbyShowcaseEl &&
    lobbyShowcaseEl.style.display !== 'none' &&
    !lobbyShowcaseEl.classList.contains('hidden');

  if (!isLobbyVisible) {
    lobbyHeroRafId = null;
    return;
  }

  drawHeroShowcaseCanvas(performance.now() * 0.001);
  lobbyHeroRafId = requestAnimationFrame(tickLobbyHeroLoop);
}

function ensureLobbyHeroLoop() {
  if (lobbyHeroRafId) return;
  lobbyHeroRafId = requestAnimationFrame(tickLobbyHeroLoop);
}

/* =============== LOJA (APENAS COMPRAR) E INVENTÁRIO (APENAS EQUIPAR) =============== */
function syncKawaiiHatUI() {
  setHatEquippedState(hasKawaiiHat);
  hideStaticHeadAccessoryPanel();
  syncShopLabels();
  ensureShopCoinsBadge();
  const hatCaptionEl = document.getElementById('shop-hat-status-caption');
  if (hatCaptionEl) {
    hatCaptionEl.textContent = hasKawaiiHat ? 'Kawaii Hat: Equipado' : 'Kawaii Hat: Desequipado';
  }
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
          <div class="lobby-skin-swatch ${isEquipped ? 'equipped' : ''}" title="${s.name}">
            <span class="color-dot" style="background:${s.body}"></span>
          </div>
        `;
      }).join('');
    }

    syncKawaiiHatUI();
    drawHeroShowcaseCanvas(performance.now() * 0.001);
    drawAvatarPortrait(document.getElementById('lobby-top-avatar'), currentSkin, hasKawaiiHat);
    drawAvatarPortrait(document.getElementById('ui-player-avatar'), currentSkin, hasKawaiiHat);
    if (skinShopModalBackdropEl && skinShopModalBackdropEl.classList.contains('open') && typeof window.renderSkinShopModal === 'function') {
      window.renderSkinShopModal();
    }
  } finally {
    isSyncingShopUI = false;
  }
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

  if (typeof window.renderSkinShopModal === 'function') {
    window.renderSkinShopModal();
  }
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

  if (item.category === 'skins') {
    previewSkin = item;
    currentSkin = item;
  } else if (item.id === 'kawaii_hat') {
    previewKawaiiHat = true;
    setHatEquippedState(true);
  }

  renderLobbySkins();
  if (skinShopModalBackdropEl && skinShopModalBackdropEl.classList.contains('open') && typeof window.renderSkinShopModal === 'function') {
    window.renderSkinShopModal();
  }
  if (typeof savePlayerProgress === 'function') savePlayerProgress(false);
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
  } else if (item.id === 'kawaii_hat') {
    setHatEquippedState(!hasKawaiiHat);
    previewKawaiiHat = hasKawaiiHat;
  }

  if (typeof sendSocket === 'function') {
    sendSocket({
      type: 'hello',
      token: typeof authToken !== 'undefined' ? authToken : undefined,
      name: playerDisplayName,
      skinId: currentSkin.id,
      hasKawaiiHat: Boolean(hasKawaiiHat),
      hasConicalHat: Boolean(hasKawaiiHat)
    });
  }

  renderLobbySkins();
  if (skinShopModalBackdropEl && skinShopModalBackdropEl.classList.contains('open') && typeof window.renderSkinShopModal === 'function') {
    window.renderSkinShopModal();
  }
  if (typeof savePlayerProgress === 'function') savePlayerProgress(false);
  if (typeof playTone === 'function') playTone(540, 'sine', 0.09, 0.06, 120);
};

window.equipSkinFromShop = function(id) {
  if (activeShopSection === 'mine' && previewKawaiiHat !== Boolean(hasKawaiiHat) && (!id || id === 'kawaii_hat')) {
    setHatEquippedState(previewKawaiiHat);
    if (typeof sendSocket === 'function') {
      sendSocket({
        type: 'hello',
        token: typeof authToken !== 'undefined' ? authToken : undefined,
        name: playerDisplayName,
        skinId: currentSkin.id,
        hasKawaiiHat: Boolean(hasKawaiiHat),
        hasConicalHat: Boolean(hasKawaiiHat)
      });
    }
    renderLobbySkins();
    if (skinShopModalBackdropEl && skinShopModalBackdropEl.classList.contains('open') && typeof window.renderSkinShopModal === 'function') {
      window.renderSkinShopModal();
    }
    if (typeof savePlayerProgress === 'function') savePlayerProgress(false);
    return;
  }
  window.equipItemFromShop(id);
};

function openSkinShopModal() {
  previewSkin = currentSkin;
  previewKawaiiHat = Boolean(hasKawaiiHat);
  previewYawAngle = 0;
  previewTargetYaw = 0;
  if (typeof window.openSkinShopModal === 'function' && window.openSkinShopModal !== openSkinShopModal) {
    window.openSkinShopModal();
    return;
  }
  if (!skinShopModalBackdropEl) return;
  skinShopModalBackdropEl.classList.add('open');
  if (typeof window.renderSkinShopModal === 'function') {
    window.renderSkinShopModal();
  }
}

function closeSkinShopModal() {
  if (typeof window.closeSkinShopModal === 'function' && window.closeSkinShopModal !== closeSkinShopModal) {
    window.closeSkinShopModal();
    return;
  }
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

/* =============== MODAL DE SALAS (#btn-open-rooms-modal) =============== */
(function () {
  const btnOpenRoomsEl = document.getElementById('btn-open-rooms-modal');
  const btnCloseRoomsEl = document.getElementById('btn-close-rooms-modal');
  const tabCreateRoomEl = document.getElementById('tab-create-room');
  const tabFindRoomEl = document.getElementById('tab-find-room');
  const panelCreateRoomEl = document.getElementById('panel-create-room');
  const panelFindRoomEl = document.getElementById('panel-find-room');

  function setRoomsTab(mode) {
    const isCreate = mode !== 'find';
    if (tabCreateRoomEl) tabCreateRoomEl.classList.toggle('active', isCreate);
    if (tabFindRoomEl) tabFindRoomEl.classList.toggle('active', !isCreate);
    if (panelCreateRoomEl) panelCreateRoomEl.style.display = isCreate ? '' : 'none';
    if (panelFindRoomEl) panelFindRoomEl.style.display = isCreate ? 'none' : '';
  }

  function openRoomsModal() {
    if (typeof window.openRoomsModal === 'function' && window.openRoomsModal !== openRoomsModal) {
      window.openRoomsModal();
      return;
    }
    if (!roomsModalBackdropEl) return;
    roomsModalBackdropEl.style.display = '';
    roomsModalBackdropEl.classList.add('open');
    setRoomsTab('create');
  }

  function closeRoomsModal() {
    if (typeof window.closeRoomsModal === 'function' && window.closeRoomsModal !== closeRoomsModal) {
      window.closeRoomsModal();
      return;
    }
    if (!roomsModalBackdropEl) return;
    roomsModalBackdropEl.classList.remove('open');
  }

  if (btnOpenRoomsEl && !btnOpenRoomsEl.dataset.eldashRoomsBound) {
    btnOpenRoomsEl.dataset.eldashRoomsBound = '1';
    btnOpenRoomsEl.addEventListener('click', openRoomsModal);
  }

  if (btnCloseRoomsEl && !btnCloseRoomsEl.dataset.eldashRoomsBound) {
    btnCloseRoomsEl.dataset.eldashRoomsBound = '1';
    btnCloseRoomsEl.addEventListener('click', closeRoomsModal);
  }

  if (roomsModalBackdropEl && !roomsModalBackdropEl.dataset.eldashRoomsBound) {
    roomsModalBackdropEl.dataset.eldashRoomsBound = '1';
    roomsModalBackdropEl.addEventListener('click', function (e) {
      if (e.target === roomsModalBackdropEl) {
        closeRoomsModal();
      }
    });
  }

  if (tabCreateRoomEl && !tabCreateRoomEl.dataset.eldashRoomsBound) {
    tabCreateRoomEl.dataset.eldashRoomsBound = '1';
    tabCreateRoomEl.addEventListener('click', function () {
      setRoomsTab('create');
    });
  }

  if (tabFindRoomEl && !tabFindRoomEl.dataset.eldashRoomsBound) {
    tabFindRoomEl.dataset.eldashRoomsBound = '1';
    tabFindRoomEl.addEventListener('click', function () {
      setRoomsTab('find');
    });
  }
})();

/* =============== TELA DE LOGIN -> LOBBY (#start-form) =============== */
function ensureLobbyChatPreview(userName) {
  if (chatDockEl) {
    chatDockEl.style.display = '';
    chatDockEl.classList.remove('hidden');
  }
  if (uiChatStatusEl && (!uiChatStatusEl.textContent || uiChatStatusEl.textContent === 'Conectando...')) {
    uiChatStatusEl.textContent = 'ONLINE';
  }
  if (chatMessagesEl && chatMessagesEl.children.length === 0) {
    const sysLine = document.createElement('div');
    sysLine.className = 'chat-msg system';
    sysLine.textContent = `[Sistema] Conectado como ${userName}.`;
    chatMessagesEl.appendChild(sysLine);
  }
}

function enterLobbyView() {
  const typedName = (startNameInputEl && startNameInputEl.value ? startNameInputEl.value : playerDisplayName || 'Jogador').trim() || 'Jogador';
  playerDisplayName = typedName;

  if (lobbyNameInputEl) lobbyNameInputEl.value = typedName;
  if (heroTitleNameEl) heroTitleNameEl.textContent = typedName;
  if (authFeedbackEl) authFeedbackEl.textContent = '';

  if (rotateOverlayEl) {
    rotateOverlayEl.style.display = 'none';
    rotateOverlayEl.classList.remove('open', 'active');
  }

  if (startScreenEl) {
    startScreenEl.style.display = 'none';
    startScreenEl.classList.remove('open', 'active');
  }

  if (lobbyShowcaseEl) {
    lobbyShowcaseEl.style.display = '';
    lobbyShowcaseEl.classList.add('open', 'active');
  }

  if (typeof gameMode !== 'undefined') {
    gameMode = 'lobby';
  }
  lobbyReady = true;

  updateOwnedCounters();
  renderLobbySkins();
  ensureLobbyChatPreview(typedName);
  ensureLobbyHeroLoop();
}

if (tabAuthLoginEl && tabAuthRegisterEl) {
  tabAuthLoginEl.addEventListener('click', () => {
    tabAuthLoginEl.classList.add('active');
    tabAuthRegisterEl.classList.remove('active');
    if (authFeedbackEl) authFeedbackEl.textContent = '';
  });
  tabAuthRegisterEl.addEventListener('click', () => {
    tabAuthRegisterEl.classList.add('active');
    tabAuthLoginEl.classList.remove('active');
    if (authFeedbackEl) authFeedbackEl.textContent = '';
  });
}

if (btnForceLandscapeEl && rotateOverlayEl) {
  btnForceLandscapeEl.addEventListener('click', () => {
    rotateOverlayEl.style.display = 'none';
    rotateOverlayEl.classList.remove('open', 'active');
  });
}

if (startFormEl) {
  startFormEl.addEventListener('submit', e => {
    e.preventDefault();
    const rawUser = (startNameInputEl && startNameInputEl.value ? startNameInputEl.value : '').trim();
    const rawPass = (startPassInputEl && startPassInputEl.value ? startPassInputEl.value : '').trim();

    if (!rawUser) {
      if (authFeedbackEl) authFeedbackEl.textContent = 'Digite um usuário ou nickname.';
      return;
    }
    if (!rawPass) {
      if (authFeedbackEl) authFeedbackEl.textContent = 'Digite sua senha.';
      return;
    }

    enterLobbyView();
  });
}

injectPrettyShopButtonStyles();
updateOwnedCounters();
hideStaticHeadAccessoryPanel();
syncShopLabels();
ensureShopCoinsBadge();
if (lobbyShowcaseEl && lobbyShowcaseEl.style.display !== 'none') {
  ensureLobbyHeroLoop();
}
