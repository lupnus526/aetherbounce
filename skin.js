/* =============== ESTILOS BÁSICOS + ACESSÓRIO CONICAL HAT =============== */
const SKINS = [
  { id: 'cyan_rat', name: 'Aether Ciano', animal: 'rat', animalLabel: 'Rato Básico', body: '#38bdf8', ear: '#bae6fd', hat: '#eab308', hatShade: '#ca8a04' },
  { id: 'sakura_rat', name: 'Rato Sakura', animal: 'rat', animalLabel: 'Rato Básico', body: '#f472b6', ear: '#fbcfe8', hat: '#f59e0b', hatShade: '#d97706' },
  { id: 'emerald_rat', name: 'Rato Esmeralda', animal: 'rat', animalLabel: 'Rato Básico', body: '#34d399', ear: '#a7f3d0', hat: '#eab308', hatShade: '#ca8a04' },
  { id: 'gold_rat', name: 'Rato Solar', animal: 'rat', animalLabel: 'Rato Básico', body: '#fbbf24', ear: '#fef08a', hat: '#d97706', hatShade: '#b45309' },
  { id: 'indigo_rat', name: 'Rato Noturno', animal: 'rat', animalLabel: 'Rato Básico', body: '#818cf8', ear: '#c7d2fe', hat: '#eab308', hatShade: '#ca8a04' },
  { id: 'coral_rat', name: 'Rato Coral', animal: 'rat', animalLabel: 'Rato Básico', body: '#fb923c', ear: '#fed7aa', hat: '#eab308', hatShade: '#ca8a04' }
];

let currentSkin = SKINS[0];
let hasConicalHat = true;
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

function drawBambooBack(context, sway = 0) {
  context.save();
  context.translate(-9.5, -1);
  context.rotate(-0.44 + sway * 0.035);

  const bambooGrad = context.createLinearGradient(-3.6, 0, 3.6, 0);
  bambooGrad.addColorStop(0, '#15803d');
  bambooGrad.addColorStop(0.45, '#22c55e');
  bambooGrad.addColorStop(1, '#166534');

  context.fillStyle = bambooGrad;
  context.strokeStyle = '#0f172a';
  context.lineWidth = 1.65;
  drawRoundedRect(context, -3.5, -16.5, 7, 30.5, 2.5);
  context.fill();
  context.stroke();

  const nodesY = [-7.5, 1.5, 10.5];
  for (const ny of nodesY) {
    context.strokeStyle = '#0f172a';
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(-4, ny);
    context.lineTo(4, ny);
    context.stroke();

    context.strokeStyle = '#bbf7d0';
    context.lineWidth = 1.1;
    context.beginPath();
    context.moveTo(-3.2, ny - 1.3);
    context.lineTo(3.2, ny - 1.3);
    context.stroke();
  }

  context.strokeStyle = 'rgba(220, 252, 231, 0.35)';
  context.lineWidth = 1.1;
  context.beginPath();
  context.moveTo(-1, -14);
  context.lineTo(-1, 11.5);
  context.stroke();

  context.restore();
}

function drawAnimalEars(context, ear, airLift = 0) {
  context.save();
  context.fillStyle = ear;
  context.strokeStyle = '#0f172a';
  context.lineWidth = 1.75;

  const baseLift = airLift * 0.65;

  context.save();
  context.translate(-7.2, -18.5 - baseLift);
  context.rotate(-0.28);
  context.beginPath();
  context.ellipse(0, 0, 4.4, 7.2, 0, 0, 6.283185);
  context.fill();
  context.stroke();

  context.fillStyle = 'rgba(255, 255, 255, 0.35)';
  context.beginPath();
  context.ellipse(0, 0.5, 1.9, 4.2, 0, 0, 6.283185);
  context.fill();
  context.restore();

  context.save();
  context.translate(7.2, -18.5 - baseLift);
  context.rotate(0.28);
  context.fillStyle = ear;
  context.beginPath();
  context.ellipse(0, 0, 4.4, 7.2, 0, 0, 6.283185);
  context.fill();
  context.stroke();

  context.fillStyle = 'rgba(255, 255, 255, 0.35)';
  context.beginPath();
  context.ellipse(0, 0.5, 1.9, 4.2, 0, 0, 6.283185);
  context.fill();
  context.restore();

  context.restore();
}

function drawConicalHat(context, skinObj, airLift = 0) {
  const hatBaseY = -11.5 - airLift * 0.55;
  const hatPeakY = -22.0 - airLift * 0.75;
  const hatColor = skinObj.hat || '#eab308';
  const hatShade = skinObj.hatShade || '#ca8a04';

  context.save();

  const grad = context.createLinearGradient(0, hatPeakY, 0, hatBaseY);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.55, hatColor);
  grad.addColorStop(1, hatShade);

  context.fillStyle = grad;
  context.strokeStyle = '#0f172a';
  context.lineWidth = 1.75;
  context.lineJoin = 'round';

  context.beginPath();
  context.moveTo(0, hatPeakY);
  context.quadraticCurveTo(9.5, hatBaseY - 4.2, 18.5, hatBaseY);
  context.quadraticCurveTo(0, hatBaseY + 3.4, -18.5, hatBaseY);
  context.quadraticCurveTo(-9.5, hatBaseY - 4.2, 0, hatPeakY);
  context.closePath();
  context.fill();
  context.stroke();

  context.strokeStyle = 'rgba(15, 23, 42, 0.38)';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(0, hatPeakY + 1);
  context.lineTo(-9.2, hatBaseY + 0.5);
  context.moveTo(0, hatPeakY + 1);
  context.lineTo(9.2, hatBaseY + 0.5);
  context.stroke();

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

  if (showTail) {
    const tDir = facing === 0 ? 1 : facing;
    context.save();
    context.strokeStyle = skinObj.ear;
    context.lineWidth = 2.3;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(-tDir * 12, 8);
    context.quadraticCurveTo(-tDir * 21, 5 + tailWave, -tDir * 23, -4);
    context.stroke();
    context.restore();
  }

  drawBambooBack(context, bambooSway);

  const bodyGrad = context.createLinearGradient(0, -13, 0, 13);
  bodyGrad.addColorStop(0, '#ffffff');
  bodyGrad.addColorStop(0.18, skinObj.body);
  bodyGrad.addColorStop(1, skinObj.body);
  context.fillStyle = bodyGrad;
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

  if (conicalHat) {
    drawConicalHat(context, skinObj, earLift);
  }
  drawAnimalEars(context, skinObj.ear, earLift);
}

function drawAvatarPortrait(targetCanvas, skinObj, conicalHat = true) {
  if (!targetCanvas) return;
  const actx = targetCanvas.getContext('2d');
  const cw = targetCanvas.width;
  const ch = targetCanvas.height;
  actx.clearRect(0, 0, cw, ch);

  const bgGrad = actx.createLinearGradient(0, 0, 0, ch);
  bgGrad.addColorStop(0, '#0f1d36');
  bgGrad.addColorStop(1, '#081020');
  actx.fillStyle = bgGrad;
  actx.fillRect(0, 0, cw, ch);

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
  lobbySkinGridEl.innerHTML = SKINS.map(s => {
    const isEquipped = s.id === currentSkin.id;
    return `
      <div class="lobby-skin-swatch ${isEquipped ? 'equipped' : ''}" title="${s.name} (Minhas Skins)">
        <span class="color-dot" style="background:${s.body}"></span>
      </div>
    `;
  }).join('');

  syncConicalHatUI();
  drawAvatarPortrait(document.getElementById('lobby-top-avatar'), currentSkin, hasConicalHat);
  drawAvatarPortrait(document.getElementById('ui-player-avatar'), currentSkin, hasConicalHat);
  renderSkinShopModal();
  renderGlobalRanking();
}

function renderSkinShopModal() {
  document.getElementById('shop-active-skin-title').textContent = `${currentSkin.name} • ${currentSkin.animalLabel}`;
  syncConicalHatUI();
  drawAvatarPortrait(document.getElementById('shop-preview-avatar'), currentSkin, hasConicalHat);

  shopSkinsGridEl.innerHTML = SKINS.map(s => {
    const isEquipped = s.id === currentSkin.id;
    return `
      <button type="button" class="shop-skin-item ${isEquipped ? 'equipped' : ''}" onclick="equipSkinFromShop('${s.id}')">
        <span class="shop-skin-name">
          <span class="color-dot" style="background:${s.body}"></span>
          <span>${s.name}</span>
        </span>
        <span class="shop-skin-badge">${isEquipped ? 'Equipado' : 'Equipar'}</span>
      </button>
    `;
  }).join('');
}

window.equipSkinFromShop = function(id) {
  markUserInteraction();
  currentSkin = getSkinById(id);
  renderLobbySkins();
  playTone(540, 'sine', 0.09, 0.05, 140);
  sendSocket({
    type: 'hello',
    token: authToken,
    name: playerDisplayName,
    skinId: currentSkin.id,
    hasConicalHat: Boolean(hasConicalHat)
  });
  savePlayerProgress(true);
};

function toggleConicalHat() {
  markUserInteraction();
  hasConicalHat = !hasConicalHat;
  renderLobbySkins();
  playTone(hasConicalHat ? 620 : 380, 'triangle', 0.09, 0.055, hasConicalHat ? 150 : -110);
  sendSocket({
    type: 'hello',
    token: authToken,
    name: playerDisplayName,
    skinId: currentSkin.id,
    hasConicalHat: Boolean(hasConicalHat)
  });
  savePlayerProgress(true);
  if (gameMode === 'match') {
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
  markUserInteraction();
  renderSkinShopModal();
  skinShopModalBackdropEl.classList.add('open');
}

function closeSkinShopModal() {
  skinShopModalBackdropEl.classList.remove('open');
}

document.getElementById('btn-open-skin-shop').addEventListener('click', openSkinShopModal);
document.getElementById('btn-close-skin-shop').addEventListener('click', closeSkinShopModal);
skinShopModalBackdropEl.addEventListener('click', e => {
  if (e.target === skinShopModalBackdropEl) closeSkinShopModal();
});
