/* =============== CATÁLOGO: APENAS SKINS (SPRITE SHEET) =============== */
const SPRITE_SKINS = [
  {
    id: 'chibi_default',
    name: 'Chibi Clássico',
    category: 'skins',
    price: 0,
    unlocked: true,
    sheetPath: './assets/sprites/chibi-sheet.png',
    cols: 5,
    rows: 1,
    targetHeight: 90,
    spriteScale: 1
  },
  {
    id: 'elfo_arqueiro_sheet',
    name: 'Elfo Arqueiro',
    category: 'skins',
    price: 250,
    unlocked: false,
    sheetPath: './assets/sprites/elfo-arqueiro-sheet.png',
    cols: 5,
    rows: 1,
    targetHeight: 74,
    spriteScale: 0.82
  }
];

const SKINS = SPRITE_SKINS;
const DEFAULT_BASE_MODEL = SPRITE_SKINS[0];
const INITIAL_PLAYER_COINS = 1000;

const SAFE_AUTH_TOKEN_KEY = typeof AUTH_TOKEN_KEY !== 'undefined' ? AUTH_TOKEN_KEY : 'eldash_auth_token';
const SAFE_STATE_SEND_INTERVAL = typeof STATE_SEND_INTERVAL !== 'undefined' ? STATE_SEND_INTERVAL : 65;
const SAFE_MAX_PARTICLES = typeof MAX_PARTICLES !== 'undefined' ? MAX_PARTICLES : 120;

const SAFE_PHYSICS = typeof PHYSICS !== 'undefined' ? PHYSICS : {
  gravity: 1350,
  maxRunSpeed: 310,
  moveAccel: 2200,
  airAccel: 1500,
  friction: 1850,
  jumpForce: 540,
  coyoteTime: 0.12,
  jumpBuffer: 0.12,
  wallSlideMaxSpeed: 190,
  minFallForWj: 140,
  wjChargeWindow: 0.35,
  wjJumpVy: 520,
  wjPushVx: 320,
  doubleJumpForce: 560,
  doubleJumpCooldown: 15,
  doubleJumpAnimTimer: 0.35,
  doubleJumpAttackWindow: 0.35,
  doubleJumpKnockbackX: 460,
  doubleJumpKnockbackY: -360,
  dashSpeed: 640,
  dashDuration: 0.16,
  dashCooldown: 1.2,
  dashKnockbackX: 380,
  dashKnockbackY: -280,
  doubleDashSpeed: 760,
  doubleDashDuration: 0.2,
  doubleDashCooldown: 10,
  doubleDashKnockbackX: 520,
  doubleDashKnockbackY: -400,
  overJumpBoostVx: 240,
  overJumpBoostVy: 480
};

if (typeof window.roomConfig === 'undefined') {
  window.roomConfig = { mapIdx: 0, totalRounds: 4, roomLabel: 'Sala Principal' };
}

if (typeof window.camera === 'undefined') {
  window.camera = { x: 0, y: 0, zoom: 1, shake: 0 };
}

if (!Array.isArray(window.activePlatforms)) {
  window.activePlatforms = [];
}

function getActivePlatforms() {
  return Array.isArray(window.activePlatforms) ? window.activePlatforms : [];
}

function setActivePlatforms(list) {
  window.activePlatforms = Array.isArray(list) ? list : [];
}

let playerCoins = INITIAL_PLAYER_COINS;
let currentSkin = DEFAULT_BASE_MODEL;
let hasKawaiiHat = false;
let hasConicalHat = false;
let previewSkin = DEFAULT_BASE_MODEL;
let previewYawAngle = 0;
let activeShopTab = 'skins';
let activeShopSection = 'shop';
let playerDisplayName = 'Jogador';
let lobbyReady = false;
let isSyncingShopUI = false;
let rankingEndpointAvailable = true;

/* Referências separadas: Lobby, Loja e Ranking */
const lobbyShowcaseEl = document.getElementById('lobby-showcase-ui');
const lobbyNameInputEl = document.getElementById('lobby-name-input');
const lobbySkinGridEl = document.getElementById('lobby-skin-grid');
const lobbySkinCountEl = document.getElementById('lobby-skin-count');
const heroTitleNameEl = document.getElementById('hero-title-name');
const heroSkinLabelEl = document.getElementById('hero-skin-label');
const lobbyRoomSummaryEl = document.getElementById('lobby-room-summary');
const lobbyWinsChipEl = document.getElementById('lobby-wins-chip');
const lobbySelectedInfoEl = document.getElementById('lobby-selected-info');
const roomsModalBackdropEl = document.getElementById('rooms-modal-backdrop');
const btnToggleConicalHatEl = document.getElementById('btn-toggle-conical-hat');

/* Novo Lobby da Sala (substitui o modal antigo) */
const roomLobbyScreenEl = document.getElementById('room-lobby-screen');
const btnCloseRoomLobbyEl = document.getElementById('btn-close-room-lobby');
const btnRoomLogoutEl = document.getElementById('room-btn-logout');
const roomToggleSoundEl = document.getElementById('room-toggle-sound');
const roomTopNameEl = document.getElementById('room-top-name');
const roomTopSubEl = document.getElementById('room-top-sub');
const roomWinsChipEl = document.getElementById('room-wins-chip');
const roomHeaderTitleEl = document.getElementById('room-header-title');
const roomHeaderMetaEl = document.getElementById('room-header-meta');
const roomSelectedMapNameEl = document.getElementById('room-selected-map-name');
const roomMapCaptionEl = document.getElementById('room-map-caption');
const roomStartSubEl = document.getElementById('room-start-sub');
const roomEquippedSkinNameEl = document.getElementById('room-equipped-skin-name');
const roomChatEmbedEl = document.getElementById('room-chat-embed');
const btnMapPrevEl = document.getElementById('btn-map-prev');
const btnMapNextEl = document.getElementById('btn-map-next');
const btnChangeMapEl = document.getElementById('btn-change-map');
const btnSlotEditSkinEl = document.getElementById('btn-slot-edit-skin');

/* Loja */
const skinShopModalBackdropEl = document.getElementById('skin-shop-modal-backdrop');
const shopSkinsGridEl = document.getElementById('shop-skins-grid');
const shopMySkinsCountEl = document.getElementById('shop-my-skins-count');
const btnOpenSkinShopEl = document.getElementById('btn-open-skin-shop');
const btnCloseSkinShopEl = document.getElementById('btn-close-skin-shop');

/* Ranking */
const rankingModalBackdropEl = document.getElementById('ranking-modal-backdrop');
const rankingListContainerEl = document.getElementById('ranking-list-container');
const btnOpenRankingEl = document.getElementById('btn-open-ranking-lobby');
const btnCloseRankingEl = document.getElementById('btn-close-ranking');
const btnRefreshRankingEl = document.getElementById('btn-refresh-ranking');

function safeEscapeHtml(value) {
  if (typeof escapeHtml === 'function') return escapeHtml(value);
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getArenasSafe() {
  return (typeof ARENAS !== 'undefined' && Array.isArray(ARENAS) && ARENAS.length > 0)
    ? ARENAS
    : [{
        name: 'Fenda da Floresta',
        theme: 'forest',
        width: 1140,
        height: 640,
        startFloorY: 500,
        abyssY: 565,
        pSpawnX: 300,
        rSpawnX: 840,
        hardcore: false
      }];
}

function safeResolveApiBaseUrl() {
  if (typeof resolveApiBaseUrl === 'function') return resolveApiBaseUrl();
  return window.location.origin;
}

function safeGetServerWsUrl() {
  if (typeof getServerWsUrl === 'function') return getServerWsUrl();
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}`;
}

/* =============== REGRAS DE CONTA E LIMPEZA DE ABAS REMOVIDAS =============== */
function applyAccountOwnershipRules() {
  hasKawaiiHat = false;
  hasConicalHat = false;
}

function resetLocalCatalogAndWallet() {
  SPRITE_SKINS.forEach((s, idx) => { s.unlocked = idx === 0; });

  playerCoins = INITIAL_PLAYER_COINS;
  currentSkin = DEFAULT_BASE_MODEL;
  hasKawaiiHat = false;
  hasConicalHat = false;
  previewSkin = DEFAULT_BASE_MODEL;
}

function hideRemovedShopTabsAndLabels() {
  if (btnToggleConicalHatEl) {
    const parentCard = btnToggleConicalHatEl.closest('div');
    if (parentCard && parentCard.parentElement) {
      parentCard.parentElement.style.display = 'none';
    }
  }

  const removedTabPattern = /^(acessórios|acessorios|efeitos|pacotes|packs)$/i;
  const shopRoot = skinShopModalBackdropEl || document;

  shopRoot.querySelectorAll('button, a, [role="tab"]').forEach(el => {
    const txt = (el.textContent || '').trim();
    if (removedTabPattern.test(txt)) {
      el.style.display = 'none';
    }
  });

  shopRoot.querySelectorAll('div, section, p, span').forEach(el => {
    if (el.children.length === 0 && typeof el.textContent === 'string') {
      const txt = el.textContent.trim();
      if (/kawaii hat/i.test(txt) || /acessório de cabeça/i.test(txt) || /não comprados\s*-\s*packs/i.test(txt)) {
        el.style.display = 'none';
      }
      if (txt === 'Minhas Skins') el.textContent = 'Inventário';
    }
  });

  document.querySelectorAll('div, section').forEach(el => {
    if (el.children.length <= 4 && /ACESSÓRIO DE CABEÇA/i.test(el.textContent)) {
      el.style.display = 'none';
    }
  });
}

function getAllCatalogItems() {
  return [...SPRITE_SKINS];
}

function getItemById(id) {
  if (!id || id === DEFAULT_BASE_MODEL.id) return DEFAULT_BASE_MODEL;
  return SPRITE_SKINS.find(item => item.id === id) || DEFAULT_BASE_MODEL;
}

function getSkinById(id) {
  return getItemById(id);
}

function formatItemPrice(price) {
  return typeof price === 'number' && price > 0 ? `${price} moedas` : 'Grátis';
}

function isItemEquipped(item) {
  if (!item || !item.unlocked) return false;
  return currentSkin.id === item.id;
}

function updateOwnedCounters() {
  const ownedSkinsCount = SPRITE_SKINS.filter(s => s.unlocked).length;
  if (lobbySkinCountEl) lobbySkinCountEl.textContent = String(ownedSkinsCount);
  if (shopMySkinsCountEl) shopMySkinsCountEl.textContent = `${ownedSkinsCount} ${ownedSkinsCount === 1 ? 'Skin' : 'Skins'}`;
}

/* =============== CACHE DE SPRITE SHEETS & THUMBNAILS =============== */
const spriteSheetCache = new Map();
const frameDataUrlCache = new Map();

function getSpriteSheet(skinObj) {
  const sheetPath = (skinObj && skinObj.sheetPath) || DEFAULT_BASE_MODEL.sheetPath;
  let entry = spriteSheetCache.get(sheetPath);
  if (entry) return entry;

  const img = new Image();
  entry = { img, loaded: false };
  img.onload = () => {
    entry.loaded = true;
    frameDataUrlCache.delete(sheetPath);
    if (typeof renderLobbySkins === 'function') renderLobbySkins();
    if (lobbyReady && typeof drawHeroShowcaseCanvas === 'function') {
      drawHeroShowcaseCanvas(performance.now() * 0.001);
    }
    repairShopOwnedThumbnails();
  };
  img.onerror = () => {
    entry.loaded = false;
  };
  img.src = sheetPath;
  spriteSheetCache.set(sheetPath, entry);
  return entry;
}

function getFirstFrameDataUrl(skinObj) {
  const skin = skinObj && skinObj.sheetPath ? skinObj : DEFAULT_BASE_MODEL;
  const cached = frameDataUrlCache.get(skin.sheetPath);
  if (cached) return cached;

  const entry = getSpriteSheet(skin);
  if (!entry.loaded || !entry.img.naturalWidth || !entry.img.naturalHeight) return '';

  const cols = skin.cols || 5;
  const rows = skin.rows || 1;
  const frameW = entry.img.naturalWidth / cols;
  const frameH = entry.img.naturalHeight / rows;

  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.round(frameW));
  off.height = Math.max(1, Math.round(frameH));
  const octx = off.getContext('2d');
  if (!octx) return '';

  octx.imageSmoothingEnabled = false;
  octx.drawImage(entry.img, 0, 0, frameW, frameH, 0, 0, off.width, off.height);
  const url = off.toDataURL('image/png');
  frameDataUrlCache.set(skin.sheetPath, url);
  return url;
}

function matchSkinFromCardText(cardEl) {
  if (!cardEl) return null;
  const raw = (cardEl.textContent || '').toLowerCase();
  return SPRITE_SKINS.find(sk => raw.includes(sk.name.toLowerCase())) || null;
}

function repairShopOwnedThumbnails() {
  if (!skinShopModalBackdropEl) return;

  const cards = skinShopModalBackdropEl.querySelectorAll('.shop-skin-item, [class*="owned"], [class*="bought"], [class*="card"]');
  cards.forEach((card, idx) => {
    const skin =
      (card.dataset && card.dataset.skinId ? getSkinById(card.dataset.skinId) : null) ||
      matchSkinFromCardText(card);
    if (!skin) return;

    const canvas = card.querySelector('canvas');
    if (canvas && !canvas.classList.contains('shop-skin-avatar')) {
      drawIsolatedShopItem(canvas, skin, idx);
    }

    const img = card.querySelector('img');
    if (img) {
      const url = getFirstFrameDataUrl(skin);
      if (url && img.src !== url) {
        img.src = url;
        img.style.objectFit = 'contain';
        img.style.imageRendering = 'pixelated';
      }
    }
  });
}

SPRITE_SKINS.forEach(skin => getSpriteSheet(skin));

function drawIsolatedShopItem(targetCanvas, item, phaseIndex = 0) {
  if (!targetCanvas || !item) return;
  const sctx = targetCanvas.getContext('2d');
  if (!sctx) return;
  const w = targetCanvas.width;
  const h = targetCanvas.height;
  const t = performance.now() * 0.001;
  const floatY = Math.sin(t * 2.6 + phaseIndex) * 1.4;
  const itemScale = item.spriteScale || 1;

  sctx.clearRect(0, 0, w, h);
  sctx.save();
  sctx.translate(w * 0.5, h * 0.56 + floatY);

  const entry = getSpriteSheet(item);
  if (entry.loaded && entry.img.naturalWidth && entry.img.naturalHeight) {
    const cols = item.cols || 5;
    const rows = item.rows || 1;
    const frameW = entry.img.naturalWidth / cols;
    const frameH = entry.img.naturalHeight / rows;
    const targetH = Math.min(w, h) * 0.78 * itemScale;
    const scale = targetH / frameH;
    const drawW = frameW * scale;
    const drawH = frameH * scale;
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(entry.img, 0, 0, frameW, frameH, -drawW * 0.5, -drawH * 0.55, drawW, drawH);
  }

  sctx.restore();
}

function drawChibiSpriteSheet(context, options = {}, animTime = performance.now() * 0.001, skinObj = currentSkin) {
  const skin = skinObj && skinObj.sheetPath ? skinObj : DEFAULT_BASE_MODEL;
  const entry = getSpriteSheet(skin);
  if (!entry.loaded || !entry.img.naturalWidth || !entry.img.naturalHeight) {
    return false;
  }

  const { facing = 1, isMoving = false, targetHeight = skin.targetHeight || 90 } = options;
  const cols = skin.cols || 5;
  const rows = skin.rows || 1;
  const frameW = entry.img.naturalWidth / cols;
  const frameH = entry.img.naturalHeight / rows;

  const walkFrame = 1 + (Math.floor(animTime * 10) % Math.max(1, cols - 1));
  const frameIndex = isMoving ? Math.min(cols - 1, walkFrame) : 0;
  const sx = frameIndex * frameW;

  const scale = targetHeight / frameH;
  const drawW = frameW * scale;
  const drawH = frameH * scale;

  context.save();
  context.imageSmoothingEnabled = false;
  if (facing === -1) context.scale(-1, 1);
  context.drawImage(entry.img, sx, 0, frameW, frameH, -drawW * 0.5, -drawH * 0.62, drawW, drawH);
  context.restore();
  return true;
}

function drawCharacterSprite(context, skinObj, options = {}) {
  const { facing = 1, isMoving = false } = options;
  const skin = skinObj || currentSkin;
  drawChibiSpriteSheet(context, { facing, isMoving, targetHeight: skin.targetHeight || 90 }, performance.now() * 0.001, skin);
}

function drawAvatarPortrait(targetCanvas, skinObj, _hatIgnored = false, phaseIndex = 0) {
  if (!targetCanvas) return;
  const actx = targetCanvas.getContext('2d');
  if (!actx) return;
  const cw = targetCanvas.width;
  const ch = targetCanvas.height;
  const t = performance.now() * 0.001;
  const floatY = Math.sin(t * 3.1 + phaseIndex * 1.1) * 2.6;
  const skin = skinObj || DEFAULT_BASE_MODEL;

  actx.clearRect(0, 0, cw, ch);
  actx.save();
  actx.translate(cw * 0.52, ch * 0.62 + floatY);
  const sc = (Math.min(cw, ch) / 72) * (skin.spriteScale || 1);
  actx.scale(sc, sc);
  drawCharacterSprite(actx, skin, { facing: 0, isMoving: false });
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

  const skin = currentSkin || DEFAULT_BASE_MODEL;
  const bob = Math.sin(nowSec * 3.4) * 5;
  hctx.save();
  hctx.translate(cw * 0.52, ch * 0.60 + bob);
  const sc = 2.55 * (skin.spriteScale || 1);
  hctx.scale(sc, sc);
  drawCharacterSprite(hctx, skin, { facing: 0, isMoving: false });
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

  const skin = previewSkin || DEFAULT_BASE_MODEL;
  const bob = Math.sin(t * 3.2) * 4.5;
  const facingFromYaw = Math.abs(Math.sin(previewYawAngle)) < 0.35 ? 0 : (Math.sin(previewYawAngle) > 0 ? 1 : -1);
  const scaleXFromYaw = Math.max(0.32, Math.abs(Math.cos(previewYawAngle)));

  sctx.save();
  sctx.translate(w * 0.52, h * 0.57 + bob);
  const baseScale = (Math.min(w, h) / 48) * 1.15 * (skin.spriteScale || 1);
  sctx.scale(baseScale * scaleXFromYaw, baseScale);
  drawCharacterSprite(sctx, skin, { facing: facingFromYaw, isMoving: false });
  sctx.restore();
}

/* =============== LOJA (APENAS SKINS) E INVENTÁRIO =============== */
function syncKawaiiHatUI() {
  hasKawaiiHat = false;
  hasConicalHat = false;
  hideRemovedShopTabsAndLabels();
  if (heroSkinLabelEl) {
    heroSkinLabelEl.textContent = currentSkin.name;
  }
}

function renderLobbySkins() {
  if (isSyncingShopUI) return;
  isSyncingShopUI = true;
  try {
    updateOwnedCounters();

    if (lobbySkinGridEl) {
      const ownedSkins = SPRITE_SKINS.filter(s => s.unlocked);
      lobbySkinGridEl.innerHTML = ownedSkins.map((s, idx) => {
        const isEquipped = s.id === currentSkin.id;
        return `
          <button type="button" class="lobby-skin-swatch ${isEquipped ? 'equipped' : ''}" title="${safeEscapeHtml(s.name)}" onclick="equipItemFromLobby('${safeEscapeHtml(s.id)}')">
            <canvas class="lobby-skin-mini" data-skin-id="${safeEscapeHtml(s.id)}" data-idx="${idx}" width="36" height="36"></canvas>
          </button>
        `;
      }).join('');

      lobbySkinGridEl.querySelectorAll('.lobby-skin-mini').forEach(c => {
        const sk = getSkinById(c.dataset.skinId);
        drawIsolatedShopItem(c, sk, Number(c.dataset.idx) || 0);
      });
    }

    syncKawaiiHatUI();
    drawAvatarPortrait(document.getElementById('lobby-top-avatar'), currentSkin, false);
    drawAvatarPortrait(document.getElementById('ui-player-avatar'), currentSkin, false);
    drawHeroShowcaseCanvas(performance.now() * 0.001);
    renderSkinShopModal();
    if (document.body.classList.contains('in-room-lobby')) {
      syncRoomLobbyUI();
    }
  } finally {
    isSyncingShopUI = false;
  }
}

async function applyEquippedSkin(id, persist = true) {
  const item = getItemById(id);
  if (!item) return;

  item.unlocked = true;
  currentSkin = item;
  previewSkin = item;

  if (heroSkinLabelEl) heroSkinLabelEl.textContent = item.name;
  const titleEl = document.getElementById('shop-active-skin-title');
  if (titleEl) titleEl.textContent = item.name;

  drawHeroShowcaseCanvas(performance.now() * 0.001);
  renderLobbySkins();

  if (typeof sendSocket === 'function') {
    sendSocket({
      type: 'hello',
      token: authToken,
      name: playerDisplayName,
      skinId: currentSkin.id,
      hasKawaiiHat: false,
      hasConicalHat: false
    });
  }

  if (persist && typeof savePlayerProgress === 'function') {
    await savePlayerProgress(true, {
      skinId: item.id,
      currentSkinId: item.id,
      equippedId: item.id,
      coins: playerCoins
    });
  }
}

window.equipItemFromLobby = async function(id) {
  await applyEquippedSkin(id, true);
};

function getItemsForCurrentTab() {
  activeShopTab = 'skins';
  if (activeShopSection === 'mine') {
    return SPRITE_SKINS.filter(item => Boolean(item.unlocked));
  }
  return SPRITE_SKINS;
}

function animateShopAvatars() {
  if (!shopSkinsGridEl) return;
  shopSkinsGridEl.querySelectorAll('.shop-skin-avatar').forEach((canvasEl, idx) => {
    const itemObj = getItemById(canvasEl.dataset.skinId);
    if (itemObj) drawIsolatedShopItem(canvasEl, itemObj, idx);
  });
  repairShopOwnedThumbnails();
}

function renderSkinShopModal() {
  hideRemovedShopTabsAndLabels();

  const btnEquipPreviewEl = document.getElementById('btn-equip-preview');
  if (btnEquipPreviewEl) {
    btnEquipPreviewEl.style.display = '';
    btnEquipPreviewEl.disabled = false;
    btnEquipPreviewEl.onclick = e => {
      e.preventDefault();
      e.stopPropagation();
      applyEquippedSkin(previewSkin?.id || currentSkin.id, true);
    };
  }

  const titleEl = document.getElementById('shop-active-skin-title');
  if (titleEl) titleEl.textContent = previewSkin.name;
  drawShopFittingStage();

  if (!shopSkinsGridEl) return;
  const items = getItemsForCurrentTab();
  const isInventorySection = activeShopSection === 'mine';

  if (items.length === 0) {
    const emptyMsg = isInventorySection
      ? 'Ainda não tens skins no Inventário.'
      : 'Nenhuma skin disponível.';
    shopSkinsGridEl.innerHTML = `<div style="grid-column:1/-1;padding:20px;text-align:center;opacity:0.75;font-size:12px;">${emptyMsg}</div>`;
    return;
  }

  shopSkinsGridEl.innerHTML = items.map(item => {
    const owned = Boolean(item.unlocked);
    const equipped = isItemEquipped(item);
    const isPreviewing = item.id === previewSkin.id;
    const priceLabel = formatItemPrice(item.price);

    let actionButtonHtml = '';
    if (owned) {
      actionButtonHtml = `<button type="button" class="shop-skin-badge ${equipped ? 'owned' : ''}" onclick="event.stopPropagation(); equipItemFromShop('${item.id}')">${equipped ? 'Equipado' : 'Equipar'}</button>`;
    } else {
      actionButtonHtml = `<button type="button" class="shop-skin-badge" onclick="event.stopPropagation(); buyItemInShop('${item.id}')">Comprar (${priceLabel})</button>`;
    }

    return `
      <div class="shop-skin-item ${equipped ? 'equipped' : ''} ${isPreviewing ? 'previewing' : ''}" data-skin-id="${item.id}" onclick="previewItemInShop('${item.id}')">
        <div class="shop-skin-top">
          ${!isInventorySection && !owned && priceLabel ? `<span class="shop-skin-price">${priceLabel}</span>` : '<span></span>'}
          ${equipped ? '<span style="font-size:9.5px;font-weight:900;color:#86efac;">EQUIPADO</span>' : ''}
        </div>
        <canvas class="shop-skin-avatar" data-skin-id="${item.id}" width="64" height="64"></canvas>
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
  previewSkin = item;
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
  previewSkin = item;

  renderLobbySkins();
  if (typeof playTone === 'function') playTone(620, 'triangle', 0.09, 0.06, 140);
  if (typeof savePlayerProgress === 'function') {
    await savePlayerProgress(true, { itemId: item.id, coins: playerCoins });
  }
};

window.equipItemFromShop = async function(id) {
  if (typeof markUserInteraction === 'function') markUserInteraction();
  await applyEquippedSkin(id, true);
  if (typeof playTone === 'function') playTone(540, 'sine', 0.09, 0.06, 120);
};

window.rotateShopPreview360 = function() {
  previewYawAngle += Math.PI * 0.5;
  drawShopFittingStage();
};

window.setShopCategoryTab = function() {
  activeShopTab = 'skins';
  renderSkinShopModal();
};

window.setShopSectionTab = function(sectionName) {
  activeShopSection = sectionName;
  renderSkinShopModal();
};

window.equipSkinFromShop = function(id) {
  window.equipItemFromShop(id);
};

/* Captura de cliques em cards/botões do modal mesmo que o HTML use marcação antiga */
document.addEventListener('click', e => {
  const modal = document.getElementById('skin-shop-modal-backdrop');
  if (!modal || !modal.classList.contains('open')) return;

  const card = e.target.closest('[data-skin-id], .shop-skin-item, .shop-card, [class*="skin"]');
  if (!card) return;

  const rawText = (card.textContent || '').toLowerCase();
  const skinId =
    card.dataset?.skinId ||
    (rawText.includes('elfo arqueiro') ? 'elfo_arqueiro_sheet' : null) ||
    ((rawText.includes('chibi clássico') || rawText.includes('chibi classico')) ? 'chibi_default' : null);

  if (!skinId) return;

  const clickedBtn = e.target.closest('button');
  const isEquipAction = clickedBtn && /equipar|usar|selecionar/i.test(clickedBtn.textContent || '');
  if (isEquipAction || e.detail === 2) {
    e.preventDefault();
    e.stopPropagation();
    applyEquippedSkin(skinId, true);
  }
}, true);

function openSkinShopModal() {
  closeRankingModal();
  closeRoomsModal();
  if (!skinShopModalBackdropEl) return;
  activeShopTab = 'skins';
  previewSkin = currentSkin;
  renderSkinShopModal();
  skinShopModalBackdropEl.classList.add('open');
}

function closeSkinShopModal() {
  if (!skinShopModalBackdropEl) return;
  skinShopModalBackdropEl.classList.remove('open');
}

if (btnOpenSkinShopEl) btnOpenSkinShopEl.addEventListener('click', openSkinShopModal);
if (btnCloseSkinShopEl) btnCloseSkinShopEl.addEventListener('click', closeSkinShopModal);
if (skinShopModalBackdropEl) {
  skinShopModalBackdropEl.addEventListener('click', e => {
    if (e.target === skinShopModalBackdropEl) closeSkinShopModal();
  });

  const shopObserver = new MutationObserver(() => {
    hideRemovedShopTabsAndLabels();
    repairShopOwnedThumbnails();
  });
  shopObserver.observe(skinShopModalBackdropEl, { childList: true, subtree: true });
}

updateOwnedCounters();
hideRemovedShopTabsAndLabels();

setInterval(() => {
  if (skinShopModalBackdropEl && skinShopModalBackdropEl.classList.contains('open')) {
    hideRemovedShopTabsAndLabels();
    drawShopFittingStage();
    animateShopAvatars();
  }
}, 33);

/* =============== RANKING GLOBAL (SEPARADO DA LOJA) =============== */
let globalRankingEntries = [];

function normalizeRankingEntry(entry) {
  const name = String(entry.displayName || entry.username || entry.name || 'Jogador').trim().slice(0, 16) || 'Jogador';
  const skinId = entry.skinId || DEFAULT_BASE_MODEL.id;
  const wins = Math.max(0, Math.floor(Number(entry.matchWins ?? entry.wins ?? 0) || 0));
  return { name, skinId, hasKawaiiHat: false, matchWins: wins };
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
    return `
      <div class="ranking-row-card ${rankClass}">
        <div class="ranking-left-group">
          <div class="ranking-pos-badge">#${pos}</div>
          <canvas id="${canvasId}" class="ranking-char-photo" width="88" height="88"></canvas>
          <div style="min-width:0;">
            <div class="ranking-player-name">${safeEscapeHtml(entry.name)}</div>
            <div class="ranking-player-sub">${safeEscapeHtml(sk.name)}</div>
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
      drawAvatarPortrait(c, resolveSkinItem(entry.skinId), false, idx);
    }
  });
}

async function fetchGlobalRankingFromServer(force = false) {
  sendSocket({ type: 'getRanking' });
  if (!rankingEndpointAvailable && !force) return;
  try {
    const apiUrl = safeResolveApiBaseUrl();
    const res = await fetch(`${apiUrl}/api/ranking`);
    if (res.status === 404) {
      rankingEndpointAvailable = false;
      return;
    }
    if (res.ok) {
      rankingEndpointAvailable = true;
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
  closeSkinShopModal();
  closeRoomsModal();
  renderGlobalRanking();
  fetchGlobalRankingFromServer(true);
  if (rankingModalBackdropEl) rankingModalBackdropEl.classList.add('open');
}

function closeRankingModal() {
  if (rankingModalBackdropEl) rankingModalBackdropEl.classList.remove('open');
}

if (btnOpenRankingEl) btnOpenRankingEl.addEventListener('click', openRankingModal);
if (btnCloseRankingEl) btnCloseRankingEl.addEventListener('click', closeRankingModal);
if (btnRefreshRankingEl) btnRefreshRankingEl.addEventListener('click', () => fetchGlobalRankingFromServer(true));
if (rankingModalBackdropEl) {
  rankingModalBackdropEl.addEventListener('click', e => {
    if (e.target === rankingModalBackdropEl) closeRankingModal();
  });
}

/* ================= LOOP PRINCIPAL, AUTH, WEBSOCKET, SALAS & CONTROLES ================= */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas ? canvas.getContext('2d', { alpha: false, desynchronized: true }) : null;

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
  skinId: DEFAULT_BASE_MODEL.id,
  hasKawaiiHat: false,
  hasConicalHat: false,
  x: 890, y: 490, w: 28, h: 30,
  vx: 0, vy: 0, facing: -1,
  bounceCooldown: 0, bounces: 0, matchWins: 0
};

const particles = [];
const floatingTexts = [];

function safeIsMobileDevice() {
  if (typeof isMobileDevice === 'function') return isMobileDevice();
  return window.innerWidth <= 900 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
}

function handleResize() {
  if (!canvas || !ctx) return;
  W = Math.max(320, window.innerWidth || 800);
  H = Math.max(240, window.innerHeight || 600);
  const maxDpr = safeIsMobileDevice() ? 1.5 : 2;
  dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (typeof rebuildBackgroundCache === 'function') rebuildBackgroundCache();
  if (typeof updateCamera === 'function') updateCamera(1, true);
}
handleResize();
window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', () => setTimeout(handleResize, 120));

async function lockLandscapeAndFullscreen() {
  if (!safeIsMobileDevice()) return;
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
  if (roomToggleSoundEl) roomToggleSoundEl.textContent = txt;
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
let authToken = localStorage.getItem(SAFE_AUTH_TOKEN_KEY) || '';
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

function writeHatState() {
  hasKawaiiHat = false;
  hasConicalHat = false;
}

function hydratePlayerFromServer(profile) {
  if (!profile) return;
  const loadedName = String(profile.displayName || profile.username || playerDisplayName || 'Jogador').trim().slice(0, 16) || 'Jogador';
  resetLocalCatalogAndWallet();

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

  if (profile.skinId) {
    const resolved = resolveSkinItem(profile.skinId);
    resolved.unlocked = true;
    currentSkin = resolved;
    previewSkin = resolved;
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
  const apiUrl = safeResolveApiBaseUrl();

  const doSave = async () => {
    const unlockedIds = getAllCatalogItems().filter(item => Boolean(item.unlocked)).map(item => item.id);

    const payload = {
      displayName: playerDisplayName,
      skinId: currentSkin.id,
      currentSkinId: currentSkin.id,
      hasKawaiiHat: false,
      hasConicalHat: false,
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
          writeHatState();
          renderLobbySkins();
        }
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
  localStorage.removeItem(SAFE_AUTH_TOKEN_KEY);
  resetLocalCatalogAndWallet();
  player.matchWins = 0;
  remotePeers = [];
  currentStagingRoom = null;
  pendingInvite = null;
  hideInviteToast();
  clearTouchInputs();

  lobbyReady = false;
  gameMode = 'lobby';
  setActivePlatforms([]);
  roundPaused = false;
  matchFinished = false;
  player.trail = [];

  closeRoomsModal();
  closeSkinShopModal();
  closeRankingModal();
  document.body.classList.remove('ready-in-lobby', 'in-match', 'in-room-lobby');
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
  localStorage.removeItem(SAFE_AUTH_TOKEN_KEY);
  resetLocalCatalogAndWallet();
  player.matchWins = 0;
  currentStagingRoom = null;
  pendingInvite = null;
  hideInviteToast();
  sendSocket({ type: 'leaveRoom' });
  if (ws) {
    try { ws.close(); } catch (e) {}
    ws = null;
  }
  closeRoomsModal();
  lobbyReady = false;
  gameMode = 'lobby';
  document.body.classList.remove('ready-in-lobby', 'in-match', 'in-room-lobby');
  if (lobbyShowcaseEl) lobbyShowcaseEl.classList.remove('active');
  if (startPassInputEl) startPassInputEl.value = '';
  setAuthFeedback('Sessão encerrada.', true);
  if (startScreenEl) startScreenEl.classList.remove('hidden');
}

const btnLogoutEl = document.getElementById('btn-logout');
if (btnLogoutEl) btnLogoutEl.addEventListener('click', logoutAccount);

async function tryAutoLoginWithSavedToken() {
  if (!authToken || forcedLogoutPending) return;
  const apiUrl = safeResolveApiBaseUrl();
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
    localStorage.removeItem(SAFE_AUTH_TOKEN_KEY);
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
    const apiUrl = safeResolveApiBaseUrl();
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
    localStorage.setItem(SAFE_AUTH_TOKEN_KEY, authToken);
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
      hasKawaiiHat: false,
      hasConicalHat: false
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

/* ================= NOVO LOBBY DA SALA (OPEN / CLOSE / SYNC) ================= */
function syncRoomLobbyUI() {
  const arenas = getArenasSafe();
  const arena = arenas[roomConfig.mapIdx] || arenas[0];
  const rLabel = `${roomConfig.totalRounds}R`;

  if (roomTopNameEl) roomTopNameEl.textContent = playerDisplayName;
  if (roomTopSubEl) roomTopSubEl.textContent = `Quarto • ${arena.name} (${rLabel})`;
  if (roomWinsChipEl) roomWinsChipEl.textContent = `Vitórias: ${player.matchWins}`;
  if (roomHeaderTitleEl) roomHeaderTitleEl.textContent = `${(roomConfig.roomLabel || 'SALA').toUpperCase()} - ${arena.name.toUpperCase()}`;
  if (roomHeaderMetaEl) roomHeaderMetaEl.textContent = `Modo: Arena 2v2 / 4 Jogadores`;
  if (roomSelectedMapNameEl) roomSelectedMapNameEl.textContent = arena.name.toUpperCase();
  if (roomMapCaptionEl) roomMapCaptionEl.textContent = `Quarto • ${arena.name} (${rLabel})`;
  if (roomEquippedSkinNameEl) roomEquippedSkinNameEl.textContent = currentSkin.name;

  drawAvatarPortrait(document.getElementById('room-top-avatar'), currentSkin, false);
  drawAvatarPortrait(document.getElementById('room-slot-1-avatar'), currentSkin, false);

  if (roomToggleSoundEl) roomToggleSoundEl.textContent = soundEnabled ? 'Som: On' : 'Som: Off';

  document.querySelectorAll('#room-map-thumbs .map-thumb').forEach((btn, idx) => {
    btn.classList.toggle('active', idx === roomConfig.mapIdx);
  });
}

function cycleRoomMap(step = 1) {
  markUserInteraction();
  const arenas = getArenasSafe();
  if (!arenas.length) return;
  roomConfig.mapIdx = (roomConfig.mapIdx + step + arenas.length) % arenas.length;
  updateLobbySelectionTexts();
  syncRoomLobbyUI();
  updateHUD(true);
}

if (btnMapPrevEl) btnMapPrevEl.addEventListener('click', () => cycleRoomMap(-1));
if (btnMapNextEl) btnMapNextEl.addEventListener('click', () => cycleRoomMap(1));
if (btnChangeMapEl) btnChangeMapEl.addEventListener('click', () => cycleRoomMap(1));

document.querySelectorAll('#room-map-thumbs .map-thumb').forEach((btn, idx) => {
  btn.addEventListener('click', () => {
    markUserInteraction();
    roomConfig.mapIdx = idx;
    updateLobbySelectionTexts();
    syncRoomLobbyUI();
    updateHUD(true);
  });
});

function openRoomsModal() {
  if (gameMode === 'match') return;
  markUserInteraction();
  closeSkinShopModal();
  closeRankingModal();
  syncPlayerNameFromLobbyInput();

  document.body.classList.add('in-room-lobby');

  if (chatDockEl && roomChatEmbedEl && chatDockEl.parentElement !== roomChatEmbedEl) {
    roomChatEmbedEl.appendChild(chatDockEl);
    setChatMinimized(false);
  }

  if (!currentStagingRoom && ws && ws.readyState === WebSocket.OPEN) {
    createRoomAction();
  }

  syncRoomLobbyUI();
  renderStagingAndPresence();
}

function closeRoomsModal() {
  document.body.classList.remove('in-room-lobby');

  if (chatDockEl && chatDockEl.parentElement !== document.body) {
    document.body.appendChild(chatDockEl);
  }
}

const btnOpenRoomsEl = document.getElementById('btn-open-rooms-modal');
const btnCloseRoomsEl = document.getElementById('btn-close-rooms-modal');
if (btnOpenRoomsEl) btnOpenRoomsEl.addEventListener('click', () => openRoomsModal());
if (btnCloseRoomsEl) btnCloseRoomsEl.addEventListener('click', closeRoomsModal);
if (btnCloseRoomLobbyEl) btnCloseRoomLobbyEl.addEventListener('click', () => {
  markUserInteraction();
  closeRoomsModal();
});
if (btnRoomLogoutEl) btnRoomLogoutEl.addEventListener('click', logoutAccount);
if (roomToggleSoundEl) roomToggleSoundEl.addEventListener('click', toggleSound);
if (btnSlotEditSkinEl) btnSlotEditSkinEl.addEventListener('click', () => {
  closeRoomsModal();
  openSkinShopModal();
});
if (roomsModalBackdropEl) {
  roomsModalBackdropEl.addEventListener('click', e => {
    if (e.target === roomsModalBackdropEl) closeRoomsModal();
  });
}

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

    if (!prev) {
      return { ...raw, hasKawaiiHat: false, hasConicalHat: false, x: targetX, y: targetY, targetX, targetY, targetVx, targetVy, staggerTimer: 0, staggerTilt: 0, facing };
    }

    const dist = Math.hypot(targetX - prev.x, targetY - prev.y);
    const snapFar = dist > 280;
    return {
      ...prev,
      ...raw,
      hasKawaiiHat: false,
      hasConicalHat: false,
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
    ws = new WebSocket(safeGetServerWsUrl());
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
      hasKawaiiHat: false,
      hasConicalHat: false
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
      const arenas = getArenasSafe();
      roomConfig.mapIdx = Math.max(0, Math.min(arenas.length - 1, Number(data.room.mapIdx) || 0));
      roomConfig.totalRounds = Math.max(1, Math.min(8, Number(data.room.rounds) || 4));
      roomConfig.roomLabel = data.room.title || `Sala de ${playerDisplayName}`;
      updateLobbySelectionTexts();
      renderStagingAndPresence();

      if (gameMode === 'match' || data.room.status === 'playing') {
        closeRoomsModal();
        return;
      }

      if (gameMode === 'lobby') {
        document.body.classList.add('in-room-lobby');
        if (chatDockEl && roomChatEmbedEl && chatDockEl.parentElement !== roomChatEmbedEl) {
          roomChatEmbedEl.appendChild(chatDockEl);
          setChatMinimized(false);
        }
        syncRoomLobbyUI();
      }
    }

    if (data.type === 'roomInvite') {
      if (gameMode === 'match') return;
      pendingInvite = data;
      const arenas = getArenasSafe();
      const mapName = arenas[data.mapIdx] ? arenas[data.mapIdx].name : 'Arena';
      if (inviteToastTitleEl) inviteToastTitleEl.textContent = `Convite de ${data.fromName || 'Jogador'}!`;
      if (inviteToastSubEl) inviteToastSubEl.textContent = `Sala "${data.roomTitle || 'Duelo'}" • ${mapName} • ${data.rounds || 4} Rounds`;
      if (inviteToastEl) inviteToastEl.classList.add('show');
      playTone(640, 'sine', 0.12, 0.06, 180);
    }

    if (data.type === 'kickedFromRoom') {
      currentStagingRoom = null;
      isRoomHost = true;
      closeRoomsModal();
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
  const members = (currentStagingRoom && Array.isArray(currentStagingRoom.members))
    ? currentStagingRoom.members
    : [{ id: mySocketId, name: playerDisplayName, skinId: currentSkin.id, matchWins: player.matchWins }];

  if (roomStartSubEl) {
    roomStartSubEl.textContent = `Aguardando jogadores (${Math.min(4, members.length)}/4)`;
  }

  if (btnStartStagingMatchEl) {
    btnStartStagingMatchEl.disabled = !isRoomHost;
  }

  if (stagingMembersGridEl) {
    const slotsHtml = [0, 1, 2, 3].map(idx => {
      const m = members[idx];
      if (!m) {
        return `
          <article class="room-slot-card is-empty" data-slot="${idx + 1}">
            <div class="slot-empty-icon">👤+</div>
            <div class="slot-empty-label">CONVIDAR AMIGO</div>
            <button type="button" class="slot-invite-btn" onclick="focusFriendsInvite()">CONVIDAR</button>
            <div class="slot-empty-sub">Slot Disponível</div>
          </article>
        `;
      }

      const isHostMember = currentStagingRoom ? m.id === currentStagingRoom.hostId : idx === 0;
      const isMe = m.id === mySocketId || idx === 0;
      const canvasId = `room-slot-${idx + 1}-avatar`;

      return `
        <article class="room-slot-card ${isHostMember ? 'is-host' : ''}">
          <div class="slot-role-tag">${isHostMember ? 'DONO / HOST' : 'DESAFIANTE'}</div>
          <div class="slot-player-name">${safeEscapeHtml(m.name || 'Jogador')}</div>
          <div class="slot-player-sub">Jogador ${idx + 1}${isHostMember ? ' • Dono da Sala' : ''}</div>
          <div class="slot-ready-pill">● PRONTO!</div>
          <div class="slot-avatar-stage">
            <span class="slot-level-badge">${idx + 1}</span>
            <canvas id="${canvasId}" class="slot-avatar-canvas" width="96" height="96"></canvas>
            ${isMe ? `<button type="button" class="slot-edit-btn" onclick="closeRoomsModal(); openSkinShopModal();" title="Personalizar">✎</button>` : ''}
          </div>
          <div class="slot-mini-actions">
            <button type="button" class="slot-mini-btn" onclick="chatInputEl && chatInputEl.focus()" title="Chat">💬</button>
            ${isRoomHost && !isMe
              ? `<button type="button" class="ui-btn danger" style="flex:1;padding:4px;" onclick="kickStagingMember('${safeEscapeHtml(m.id)}')">Remover</button>`
              : `<button type="button" class="slot-ready-btn">✓ PRONTO!</button>`}
          </div>
        </article>
      `;
    }).join('');

    stagingMembersGridEl.innerHTML = slotsHtml;

    members.slice(0, 4).forEach((m, idx) => {
      const c = document.getElementById(`room-slot-${idx + 1}-avatar`);
      if (c) drawAvatarPortrait(c, resolveSkinItem(m.skinId || currentSkin.id), false, idx);
    });
  }

  if (stagingInviteListEl) {
    const invitable = onlinePlayersList.filter(p => p.id !== mySocketId && !members.some(m => m.id === p.id));
    if (invitable.length === 0) {
      stagingInviteListEl.innerHTML = `<div class="room-item-meta" style="padding:8px 0;">Nenhum outro jogador online agora.</div>`;
    } else {
      stagingInviteListEl.innerHTML = invitable.map(p => {
        const isBusy = p.status === 'em_partida' || members.length >= 4;
        const statusClass = p.status === 'em_partida' ? 'playing' : 'online';
        const statusText = p.status === 'em_partida' ? 'JOGANDO' : 'ONLINE';
        return `
          <div class="friend-row">
            <div class="friend-info">
              <span class="friend-avatar">🐭</span>
              <div>
                <div class="friend-name">${safeEscapeHtml(p.name)}</div>
                <div class="friend-status ${statusClass}">${statusText}</div>
              </div>
            </div>
            <button type="button" class="friend-invite-btn" ${isBusy ? 'disabled' : ''} onclick="inviteOnlinePlayer('${safeEscapeHtml(p.id)}')">+</button>
          </div>
        `;
      }).join('');
    }
  }
}

window.focusFriendsInvite = function() {
  const list = document.getElementById('staging-invite-list');
  if (list) list.scrollIntoView({ behavior: 'smooth', block: 'center' });
};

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
    closeRoomsModal();
    renderStagingAndPresence();
  });
}

function updateLobbySelectionTexts() {
  const arenas = getArenasSafe();
  const arena = arenas[roomConfig.mapIdx] || arenas[0];
  const rLabel = `${roomConfig.totalRounds}R`;
  if (lobbySelectedInfoEl) lobbySelectedInfoEl.textContent = `${arena.name} • ${rLabel}`;
  if (lobbyRoomSummaryEl) lobbyRoomSummaryEl.textContent = `Quarto • ${arena.name} (${rLabel})`;
}

function renderCreateRoomOptions() {
  const arenas = getArenasSafe();
  if (roomMapListEl) {
    roomMapListEl.innerHTML = arenas.map((a, idx) => `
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
  if (document.body.classList.contains('in-room-lobby')) syncRoomLobbyUI();
  updateHUD(true);
};

window.selectRoomRounds = function(r) {
  markUserInteraction();
  roomConfig.totalRounds = r;
  renderCreateRoomOptions();
  if (document.body.classList.contains('in-room-lobby')) syncRoomLobbyUI();
  updateHUD(true);
};

function renderPublicRooms() {
  if (!publicRoomsListEl) return;
  const arenas = getArenasSafe();
  const term = (roomSearchInputEl ? roomSearchInputEl.value : '').trim().toLowerCase();
  const filtered = serverRooms.filter(r => {
    const mapName = (arenas[r.mapIdx] ? arenas[r.mapIdx].name : '').toLowerCase();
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
    const mapName = arenas[r.mapIdx] ? arenas[r.mapIdx].name : 'Arena';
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
      hasKawaiiHat: false,
      hasConicalHat: false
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
  const arenas = getArenasSafe();
  const isHardcore = Boolean(arenas[roomConfig.mapIdx]?.hardcore);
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

function clearLobbyCanvas() {
  if (!ctx || !canvas) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}

function syncBodyModeClasses() {
  const isMatch = gameMode === 'match';
  document.body.classList.toggle('in-match', isMatch);
  if (isMatch) {
    document.body.classList.remove('in-room-lobby');
    if (chatDockEl && chatDockEl.parentElement !== document.body) {
      document.body.appendChild(chatDockEl);
    }
  }
  if (canvas) {
    canvas.style.display = isMatch ? 'block' : 'none';
  }
  if (lobbyShowcaseEl) {
    lobbyShowcaseEl.classList.toggle('active', gameMode === 'lobby' && lobbyReady);
  }
  if (isMatch) {
    closeRoomsModal();
    closeSkinShopModal();
    closeRankingModal();
  } else {
    clearLobbyCanvas();
    closeRoomsModal();
    closeSkinShopModal();
    closeRankingModal();
  }
}

function enterLobbyMode(showWelcome = true) {
  syncPlayerNameFromLobbyInput();
  clearTouchInputs();
  gameMode = 'lobby';
  setActivePlatforms([]);
  roundPaused = false;
  matchFinished = false;
  dashHitCooldown = 0;
  doubleJumpHitCooldown = 0;
  player.trail = [];
  remotePeers = [];

  if (heroSkinLabelEl && currentSkin) heroSkinLabelEl.textContent = currentSkin.name;
  if (lobbyWinsChipEl) lobbyWinsChipEl.textContent = `Vitórias: ${player.matchWins}`;

  sendSocket({
    type: 'state',
    x: Math.round(player.x),
    y: Math.round(player.y),
    vx: 0,
    vy: 0,
    facing: player.facing,
    mode: 'lobby',
    hasKawaiiHat: false,
    hasConicalHat: false
  });

  syncSoundButtons();
  renderLobbySkins();
  renderCreateRoomOptions();
  renderPublicRooms();
  renderStagingAndPresence();
  syncBodyModeClasses();
  updateHUD(true);

  if (showWelcome) showBanner('LOBBY PRONTO', 'Gere as tuas skins ou entra numa sala.', 1200);
}

function resetPositionsForRound() {
  const arena = (typeof currentArena !== 'undefined' && currentArena) ? currentArena : getArenasSafe()[0];
  const spawnX = isRoomHost ? arena.pSpawnX : arena.rSpawnX;
  const spawnFacing = isRoomHost ? 1 : -1;
  const spawnY = arena.startFloorY - player.h * 0.5 - 4;
  dashHitCooldown = 0;
  doubleJumpHitCooldown = 0;

  Object.assign(player, {
    x: spawnX, y: spawnY, vx: 0, vy: 0, facing: spawnFacing,
    onGround: false, onWall: 0, wjWallSide: 0, wjTimer: 0, wjReady: false,
    coyoteTimer: SAFE_PHYSICS.coyoteTime, jumpBufferTimer: 0,
    doubleJumpCooldown: 0, doubleJumpAnimTimer: 0, doubleJumpAttackTimer: 0,
    dashTimer: 0, dashCooldown: 0, isDoubleDashActive: false,
    doubleDashCooldown: 0, staggerTimer: 0, bounceCooldown: 0, trail: []
  });
}

function applyServerRoomMatch(room) {
  const arenas = getArenasSafe();
  currentStagingRoom = null;
  syncPlayerNameFromLobbyInput();
  clearTouchInputs();
  gameMode = 'match';
  closeRoomsModal();
  closeSkinShopModal();
  closeRankingModal();

  roomConfig.mapIdx = Math.max(0, Math.min(arenas.length - 1, Number(room.mapIdx) || 0));
  roomConfig.totalRounds = Math.max(1, Math.min(8, Number(room.rounds) || 4));
  roomConfig.roomLabel = room.title || `Sala de ${playerDisplayName}`;
  window.currentArena = arenas[roomConfig.mapIdx];
  currentArena = window.currentArena;
  setActivePlatforms(typeof buildArenaPlatforms === 'function' ? buildArenaPlatforms(currentArena) : []);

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
    hasKawaiiHat: false,
    hasConicalHat: false
  });
  syncRivalFromPeers();
  if (typeof updateCamera === 'function') updateCamera(1, true);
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
    rival.name = peer.name || 'Oponente';
    rival.skinId = sk.id;
    rival.hasKawaiiHat = false;
    rival.hasConicalHat = false;
  } else if (gameMode === 'match') {
    rival.name = 'A aguardar...';
    rival.hasKawaiiHat = false;
    rival.hasConicalHat = false;
  }
  if (typeof drawAvatarPortrait === 'function') {
    drawAvatarPortrait(document.getElementById('ui-rival-avatar'), getSkinById(rival.skinId), false);
  }
  updateHUD(true);
}

function getWinsNeeded(rounds) {
  return Math.floor(rounds / 2) + 1;
}

function spawnParticles(x, y, color, count = 10, speed = 170) {
  const scaledCount = safeIsMobileDevice() ? Math.ceil(count * 0.6) : count;
  const allowed = Math.min(scaledCount, SAFE_MAX_PARTICLES - particles.length);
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
  player.jumpBufferTimer = SAFE_PHYSICS.jumpBuffer;
}

function executeJump(fighter, isPlayer = true) {
  if (fighter.onGround || fighter.coyoteTimer > 0) {
    fighter.vy = -SAFE_PHYSICS.jumpForce;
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
    fighter.vy = -SAFE_PHYSICS.wjJumpVy;
    fighter.vx = -side * SAFE_PHYSICS.wjPushVx;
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
    fighter.doubleJumpCooldown = SAFE_PHYSICS.doubleJumpCooldown;
    fighter.doubleJumpAnimTimer = 0.35;
    fighter.doubleJumpAttackTimer = SAFE_PHYSICS.doubleJumpAttackWindow;
    fighter.vy = -SAFE_PHYSICS.doubleJumpForce;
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
    fighter.doubleDashCooldown = SAFE_PHYSICS.doubleDashCooldown;
    fighter.dashCooldown = SAFE_PHYSICS.dashCooldown;
    fighter.dashTimer = SAFE_PHYSICS.doubleDashDuration;
    fighter.dashSpeedActive = SAFE_PHYSICS.doubleDashSpeed;
    fighter.isDoubleDashActive = true;
  } else {
    if (fighter.dashCooldown > 0) return;
    fighter.dashCooldown = SAFE_PHYSICS.dashCooldown;
    fighter.dashTimer = SAFE_PHYSICS.dashDuration;
    fighter.dashSpeedActive = SAFE_PHYSICS.dashSpeed;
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
      spawnParticles(fighter.x, fighter.y, '#38bdf8', 9, 140);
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
  const abyssY = (typeof currentArena !== 'undefined' && currentArena) ? currentArena.abyssY : 565;
  spawnParticles(player.x, Math.min(player.y, abyssY - 6), '#ef4444', 18, 200);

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
        const kbVx = dirSign * (wasDouble ? SAFE_PHYSICS.doubleDashKnockbackX : SAFE_PHYSICS.dashKnockbackX);
        const kbVy = wasDouble ? SAFE_PHYSICS.doubleDashKnockbackY : SAFE_PHYSICS.dashKnockbackY;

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
        const kbVx = dirSign * SAFE_PHYSICS.doubleJumpKnockbackX;
        const kbVy = SAFE_PHYSICS.doubleJumpKnockbackY;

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

  const spdCap = SAFE_PHYSICS.maxRunSpeed;
  const effectiveMove = fighter.staggerTimer > 0.25 ? 0 : moveInput;

  if (Math.abs(effectiveMove) > 0.05 && fighter.dashTimer <= 0) {
    fighter.facing = effectiveMove > 0 ? 1 : -1;
  }

  if (fighter.dashTimer > 0) {
    fighter.dashTimer -= dt;
    const spd = fighter.dashSpeedActive || SAFE_PHYSICS.dashSpeed;
    fighter.vx = fighter.dashDirX * spd;
    fighter.vy = fighter.dashDirY * spd * 0.78;
    if (isPlayer) {
      fighter.trail.push({ x: fighter.x, y: fighter.y, alpha: 0.5, color: fighter.isDoubleDashActive ? '#fde047' : '#38bdf8' });
      if (fighter.trail.length > 5) fighter.trail.shift();
    }
    if (fighter.dashTimer <= 0) fighter.isDoubleDashActive = false;
    if (isPlayer && Math.random() < 0.45) {
      spawnParticles(fighter.x, fighter.y, fighter.isDoubleDashActive ? '#fde047' : '#38bdf8', fighter.isDoubleDashActive ? 2 : 1, 55);
    }
  } else {
    const accel = fighter.onGround ? SAFE_PHYSICS.moveAccel : SAFE_PHYSICS.airAccel;
    if (Math.abs(effectiveMove) > 0.04) {
      fighter.vx += effectiveMove * accel * dt;
      if (Math.abs(fighter.vx) > spdCap && fighter.staggerTimer <= 0) {
        fighter.vx = Math.sign(fighter.vx) * spdCap;
      }
    } else {
      const decel = (fighter.staggerTimer > 0 ? SAFE_PHYSICS.friction * 0.5 : SAFE_PHYSICS.friction) * dt;
      if (Math.abs(fighter.vx) <= decel) fighter.vx = 0;
      else fighter.vx -= Math.sign(fighter.vx) * decel;
    }

    fighter.vy += SAFE_PHYSICS.gravity * dt;
    if (fighter.onWall !== 0 && !fighter.onGround && fighter.vy > SAFE_PHYSICS.wallSlideMaxSpeed) {
      fighter.vy = SAFE_PHYSICS.wallSlideMaxSpeed;
    }
  }

  if (isPlayer && Array.isArray(fighter.trail)) {
    for (let i = fighter.trail.length - 1; i >= 0; i--) {
      fighter.trail[i].alpha -= dt * 3.4;
      if (fighter.trail[i].alpha <= 0) fighter.trail.splice(i, 1);
    }
  }

  if (fighter.jumpBufferTimer > 0) executeJump(fighter, isPlayer);

  const platforms = getActivePlatforms();
  const prevVy = fighter.vy;
  fighter.x += fighter.vx * dt;
  fighter.onWall = 0;

  for (const p of platforms) {
    if (p.type === 'startFloor' || p.type === 'upperFloor') continue;
    if (rectsOverlap(fighter.x - fighter.w / 2, fighter.y - fighter.h / 2, fighter.w, fighter.h, p.x, p.y, p.w, p.h)) {
      if (fighter.vx > 0) {
        fighter.x = p.x - fighter.w / 2;
        fighter.vx = 0;
        fighter.onWall = 1;
        if (!fighter.onGround && prevVy > SAFE_PHYSICS.minFallForWj) {
          fighter.wjReady = true; fighter.wjWallSide = 1; fighter.wjTimer = SAFE_PHYSICS.wjChargeWindow;
        }
      } else if (fighter.vx < 0) {
        fighter.x = p.x + p.w + fighter.w / 2;
        fighter.vx = 0;
        fighter.onWall = -1;
        if (!fighter.onGround && prevVy > SAFE_PHYSICS.minFallForWj) {
          fighter.wjReady = true; fighter.wjWallSide = -1; fighter.wjTimer = SAFE_PHYSICS.wjChargeWindow;
        }
      }
    }
  }

  if (fighter.onWall !== 0 && !fighter.onGround && fighter.vy > SAFE_PHYSICS.minFallForWj) {
    fighter.wjReady = true;
    fighter.wjWallSide = fighter.onWall;
    fighter.wjTimer = Math.max(fighter.wjTimer, SAFE_PHYSICS.wjChargeWindow);
  }

  const prevBottom = fighter.y + fighter.h / 2;
  const wasGround = fighter.onGround;
  fighter.y += fighter.vy * dt;
  fighter.onGround = false;

  for (const p of platforms) {
    if (rectsOverlap(fighter.x - fighter.w / 2, fighter.y - fighter.h / 2, fighter.w, fighter.h, p.x, p.y, p.w, p.h)) {
      if (p.type === 'startFloor' || p.type === 'upperFloor') {
        if (fighter.vy >= 0 && prevBottom <= p.y + 18) {
          fighter.y = p.y - fighter.h / 2;
          fighter.vy = 0;
          fighter.onGround = true;
          fighter.wjReady = false;
          fighter.wjTimer = 0;
          fighter.coyoteTimer = SAFE_PHYSICS.coyoteTime;
        }
      } else if (fighter.vy < 0) {
        fighter.y = p.y + p.h + fighter.h / 2;
        fighter.vy = 0;
      }
    }
  }

  if (wasGround && !fighter.onGround && fighter.vy >= 0) fighter.coyoteTimer = SAFE_PHYSICS.coyoteTime;

  const abyssY = (typeof currentArena !== 'undefined' && currentArena) ? currentArena.abyssY : 565;
  if (gameMode === 'match' && fighter.y + fighter.h / 2 >= abyssY) {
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
      player.vy = -SAFE_PHYSICS.overJumpBoostVy;
      player.vx = forwardDir * SAFE_PHYSICS.overJumpBoostVx;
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
  const dashPct = Math.round(Math.max(0, Math.min(100, (1 - ddCd / SAFE_PHYSICS.doubleDashCooldown) * 100)));

  const djCd = Math.max(0, player.doubleJumpCooldown || 0);
  const isJumpReady = djCd <= 0;
  const jumpPct = Math.round(Math.max(0, Math.min(100, (1 - djCd / SAFE_PHYSICS.doubleJumpCooldown) * 100)));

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

  const arena = (typeof currentArena !== 'undefined' && currentArena) ? currentArena : getArenasSafe()[0];
  if (hudEls.playerName) hudEls.playerName.textContent = playerDisplayName;
  if (hudEls.modeBadge) hudEls.modeBadge.textContent = roundNumber > roomConfig.totalRounds ? 'Decisivo' : `Round ${roundNumber} / ${roomConfig.totalRounds}`;
  if (hudEls.roomCfg) hudEls.roomCfg.textContent = `${arena.name} • ${roomConfig.totalRounds}R`;
  if (hudEls.bounces) hudEls.bounces.textContent = player.bounces;
  if (hudEls.rivalName) hudEls.rivalName.textContent = rival.name;
  if (hudEls.score) hudEls.score.textContent = `${playerRoundWins} - ${rivalRoundWins}`;
  if (hudEls.matchWins) hudEls.matchWins.textContent = player.matchWins;
}

/* =============== FALLBACK DE ENQUADRAMENTO E RENDERIZAÇÃO DA ARENA =============== */
function ensureArenaFallbackRender(now) {
  if (gameMode !== 'match' || !ctx) return;

  const arena = (typeof currentArena !== 'undefined' && currentArena) ? currentArena : getArenasSafe()[0];
  let platforms = getActivePlatforms();
  if (platforms.length === 0 && typeof buildArenaPlatforms === 'function') {
    platforms = buildArenaPlatforms(arena);
    setActivePlatforms(platforms);
  }

  const zoom = Number.isFinite(camera.zoom) && camera.zoom > 0 ? camera.zoom : 1;
  const camX = Number.isFinite(camera.x) ? camera.x : 0;
  const camY = Number.isFinite(camera.y) ? camera.y : 0;

  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);

  if (platforms.length > 0) {
    for (const p of platforms) {
      if (!p) continue;
      ctx.fillStyle = p.type === 'wall' ? '#334155' : '#1e293b';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x, p.y, p.w, p.h);
    }
  }

  ctx.save();
  ctx.translate(player.x, player.y + player.h * 0.5);
  if (!drawChibiSpriteSheet(ctx, { facing: player.facing, isMoving: Math.abs(player.vx) > 15 }, now * 0.001, currentSkin)) {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-player.w * 0.5, -player.h, player.w, player.h);
  }
  ctx.restore();

  for (const peer of remotePeers) {
    const peerSkin = getSkinById(peer.skinId);
    ctx.save();
    ctx.translate(peer.x, peer.y + 15);
    if (!drawChibiSpriteSheet(ctx, { facing: peer.facing || -1, isMoving: Math.abs(peer.vx || 0) > 15 }, now * 0.001, peerSkin)) {
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-14, -30, 28, 30);
    }
    ctx.restore();
  }

  ctx.restore();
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

    if (now - lastStateSentAt >= SAFE_STATE_SEND_INTERVAL) {
      lastStateSentAt = now;
      sendSocket({
        type: 'state',
        x: Math.round(player.x),
        y: Math.round(player.y),
        vx: Math.round(player.vx),
        vy: Math.round(player.vy),
        facing: player.facing,
        mode: gameMode,
        hasKawaiiHat: false,
        hasConicalHat: false
      });
    }

    if (typeof updateArenaPetals === 'function') updateArenaPetals(dt);
    if (typeof updateCamera === 'function') updateCamera(dt, false);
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
  if (gameMode === 'match') {
    if (typeof draw === 'function') draw(now);
    else ensureArenaFallbackRender(now);
  } else {
    clearLobbyCanvas();
    if (lobbyReady && typeof drawHeroShowcaseCanvas === 'function') {
      drawHeroShowcaseCanvas(now * 0.001);
    }
  }
  requestAnimationFrame(loop);
}

syncSoundButtons();
renderLobbySkins();
renderCreateRoomOptions();
renderPublicRooms();
renderStagingAndPresence();
tryAutoLoginWithSavedToken();
requestAnimationFrame(loop);
