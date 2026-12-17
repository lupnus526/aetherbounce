/* ================= RENDERIZAÇÃO DE CENÁRIO, LUTADORES, LOJA & HUD ================= */
let cachedBgLobby = null;
let cachedBgMatch = null;

function safeHatBool(val, fallback = false) {
  if (typeof safeParseBool === 'function') return safeParseBool(val, fallback);
  if (typeof parseClientBoolean === 'function') return parseClientBoolean(val, fallback);
  if (val === undefined || val === null) return fallback;
  return Boolean(val);
}

function rebuildBackgroundCache() {
  cachedBgLobby = ctx.createLinearGradient(0, 0, W, H);
  cachedBgLobby.addColorStop(0, '#061126');
  cachedBgLobby.addColorStop(0.5, '#0b2244');
  cachedBgLobby.addColorStop(1, '#12335e');

  cachedBgMatch = ctx.createLinearGradient(0, 0, 0, H);
  cachedBgMatch.addColorStop(0, '#081024');
  cachedBgMatch.addColorStop(0.55, '#0e1f3d');
  cachedBgMatch.addColorStop(1, '#152d54');
}

function drawArenaBackdrop() {
  const cx = currentArena.width * 0.5;
  const cy = currentArena.height * 0.42;
  const aura = ctx.createRadialGradient(cx, cy, 30, cx, cy, 520);
  aura.addColorStop(0, currentArena.hardcore ? 'rgba(250, 204, 21, 0.12)' : 'rgba(56, 189, 248, 0.14)');
  aura.addColorStop(1, 'rgba(8, 16, 36, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, currentArena.width, currentArena.height);

  if (currentArena.theme === 'hardcore') {
    ctx.save();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(570, 80);
    ctx.lineTo(570, currentArena.abyssY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.font = 'bold 11.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HARDCORE • PISO ÚNICO CENTRAL', 570, 435);
    ctx.restore();
  } else if (currentArena.theme === 'forest') {
    for (const t of currentArena.trees) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(t.x - t.trunkW * 0.5, t.baseY - t.h, t.trunkW, t.h);
      ctx.beginPath();
      ctx.arc(t.x, t.baseY - t.h, t.canopyR, 0, 6.283185);
      ctx.fillStyle = t.hue;
      ctx.globalAlpha = 0.85;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = t.glow;
      ctx.globalAlpha = 0.52;
      ctx.stroke();
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(t.x - t.canopyR * 0.45, t.baseY - t.h + 14, t.canopyR * 0.68, 0, 6.283185);
      ctx.arc(t.x + t.canopyR * 0.45, t.baseY - t.h + 14, t.canopyR * 0.68, 0, 6.283185);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  } else if (currentArena.theme === 'sakura') {
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 8;
    for (const g of currentArena.toriis) {
      ctx.strokeStyle = g.color;
      ctx.beginPath();
      ctx.moveTo(g.x - g.w * 0.36, g.y + g.h);
      ctx.lineTo(g.x - g.w * 0.36, g.y);
      ctx.moveTo(g.x + g.w * 0.36, g.y + g.h);
      ctx.lineTo(g.x + g.w * 0.36, g.y);
      ctx.moveTo(g.x - g.w * 0.56, g.y - 6);
      ctx.quadraticCurveTo(g.x, g.y + 8, g.x + g.w * 0.56, g.y - 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#fbcfe8';
    ctx.globalAlpha = 0.85;
    for (const pt of currentArena.petals) {
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, pt.r * 1.4, pt.r * 0.8, 0.5, 0, 6.283185);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (currentArena.theme === 'mushrooms') {
    for (const m of currentArena.mushrooms) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(m.x - 9, m.baseY - m.stemH, 18, m.stemH);
      ctx.beginPath();
      ctx.ellipse(m.x, m.baseY - m.stemH, m.capRx, m.capRy, 0, Math.PI, 6.283185);
      ctx.fillStyle = m.color;
      ctx.globalAlpha = 0.78;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#e0f2fe';
      ctx.stroke();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(m.x - m.capRx * 0.35, m.baseY - m.stemH - m.capRy * 0.35, 4.2, 0, 6.283185);
      ctx.arc(m.x + m.capRx * 0.25, m.baseY - m.stemH - m.capRy * 0.45, 3.2, 0, 6.283185);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  } else if (currentArena.theme === 'dojo') {
    for (const l of currentArena.lanterns) {
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(l.x, 32);
      ctx.lineTo(l.x, l.y - 12);
      ctx.stroke();

      const glow = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, 32);
      glow.addColorStop(0, l.color);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 32, 0, 6.283185);
      ctx.fill();

      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 12, 0, 6.283185);
      ctx.fillStyle = l.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  } else if (currentArena.theme === 'starcliff') {
    const nowSec = performance.now() * 0.003;
    ctx.fillStyle = '#f0f9ff';
    for (const st of currentArena.stars) {
      ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(nowSec + st.phase));
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, 6.283185);
      ctx.fill();
    }
    ctx.fillStyle = '#fef08a';
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(920, 125, 28, 0, 6.283185);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#1e3557';
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.5)';
    ctx.lineWidth = 1.6;
    for (const pil of currentArena.pillars) {
      ctx.fillRect(pil.x, pil.y, pil.w, pil.h);
      ctx.strokeRect(pil.x, pil.y, pil.w, pil.h);
    }
  } else if (currentArena.theme === 'crystals') {
    ctx.lineWidth = 2;
    for (const cr of currentArena.crystals) {
      ctx.fillStyle = cr.color;
      ctx.strokeStyle = '#e0f2fe';
      ctx.globalAlpha = 0.68;
      ctx.beginPath();
      ctx.moveTo(cr.x - cr.w * 0.5, cr.baseY);
      ctx.lineTo(cr.x - cr.w * 0.22, cr.baseY - cr.h);
      ctx.lineTo(cr.x + cr.w * 0.22, cr.baseY - cr.h);
      ctx.lineTo(cr.x + cr.w * 0.5, cr.baseY);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.85;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

function drawGroundShadow(f) {
  let nearestY = null;
  for (const p of activePlatforms) {
    if (p.type === 'wall') continue;
    if (f.x >= p.x - 6 && f.x <= p.x + p.w + 6 && p.y >= f.y + f.h * 0.5 - 4) {
      if (nearestY === null || p.y < nearestY) {
        nearestY = p.y;
      }
    }
  }
  if (nearestY === null) return;
  const dist = Math.max(0, nearestY - (f.y + f.h * 0.5));
  if (dist > 140) return;
  const factor = 1 - dist / 140;
  ctx.save();
  ctx.fillStyle = `rgba(2, 6, 23, ${0.48 * factor})`;
  ctx.beginPath();
  ctx.ellipse(f.x, nearestY + 1, (f.w * 0.55) * (0.5 + 0.5 * factor), 3.5 * factor, 0, 0, 6.283185);
  ctx.fill();
  ctx.restore();
}

function drawFighter(f, skinObj, label, isMe, nowSec = 0) {
  drawGroundShadow(f);

  if (Array.isArray(f.trail)) {
    for (const tr of f.trail) {
      ctx.save();
      ctx.translate(tr.x, tr.y);
      ctx.globalAlpha = Math.max(0, tr.alpha * 0.55);
      ctx.fillStyle = tr.color || skinObj.body;
      drawRoundedRect(ctx, -f.w * 0.5, -f.h * 0.5, f.w, f.h, 8);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.save();
  ctx.translate(f.x, f.y);

  let scaleX = 1, scaleY = 1, rotAngle = f.tilt || 0, earLift = 0;
  if (f.dashTimer > 0) {
    scaleX = f.isDoubleDashActive ? 1.24 : 1.15;
    scaleY = f.isDoubleDashActive ? 0.82 : 0.88;
    rotAngle = (f.facing || 1) * (f.isDoubleDashActive ? 0.22 : 0.14);
    earLift = -2;
  } else if (!f.onGround) {
    const vy = f.vy || 0;
    if (vy < -80) { scaleX = 0.91; scaleY = 1.1; earLift = 2.5; }
    else if (vy > 120) { scaleX = 1.07; scaleY = 0.93; earLift = -1.5; }
  }

  ctx.rotate(rotAngle);
  ctx.scale(scaleX, scaleY);

  if (isMe && (f.doubleJumpAnimTimer || 0) > 0) {
    const p = 1 - (f.doubleJumpAnimTimer / 0.35);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, f.h * 0.5 + 4, 14 + p * 16, 5 + p * 5, 0, 0, 6.283185);
    ctx.stroke();
    ctx.restore();
  }

  if (isMe && f.wjReady) {
    ctx.beginPath();
    ctx.arc(0, 0, f.w * 0.85, 0, 6.283185);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (isMe && f.isDoubleDashActive) {
    ctx.beginPath();
    ctx.arc(0, 0, f.w * 0.95, 0, 6.283185);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  const rawHat = f.hasKawaiiHat !== undefined && f.hasKawaiiHat !== null
    ? f.hasKawaiiHat
    : f.hasConicalHat;
  const hatFlag = isMe
    ? safeHatBool(typeof hasKawaiiHat !== 'undefined' ? hasKawaiiHat : rawHat, false)
    : safeHatBool(rawHat, false);

  drawCharacterSprite(ctx, skinObj, {
    earLift,
    bambooSway: Math.sin(nowSec * 4 + (f.x || 0) * 0.02) * 0.6,
    facing: f.facing || 1,
    strokeColor: f.staggerTimer > 0 ? '#facc15' : (isMe && f.isDoubleDashActive ? '#fde047' : (isMe ? '#ffffff' : '#0f172a')),
    lineWidth: isMe ? 2.3 : 1.8,
    showTail: true,
    tailWave: Math.sin(nowSec * 6 + (f.x || 0) * 0.03) * 2.5,
    kawaiiHat: hatFlag,
    conicalHat: hatFlag
  });

  ctx.restore();

  ctx.fillStyle = isMe ? '#f8fafc' : '#e2e8f0';
  ctx.font = isMe ? 'bold 11.5px sans-serif' : 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, f.x, f.y - f.h * 0.5 - 22);
}

function draw(now = performance.now()) {
  const nowSec = now * 0.001;

  if (gameMode !== 'match') {
    ctx.fillStyle = cachedBgLobby;
    ctx.fillRect(0, 0, W, H);

    const glowGrad = ctx.createRadialGradient(W * 0.5, H * 0.52, 16, W * 0.5, H * 0.52, Math.max(W, H) * 0.45);
    glowGrad.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
    glowGrad.addColorStop(0.45, 'rgba(250, 204, 21, 0.07)');
    glowGrad.addColorStop(1, 'rgba(6, 10, 20, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.08)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.55, Math.min(W, H) * 0.34, 0, 6.283185);
    ctx.stroke();

    if (lobbyReady && typeof drawHeroShowcaseCanvas === 'function') {
      drawHeroShowcaseCanvas(nowSec);
    }
    return;
  }

  const sx = camera.shake > 0.1 ? (Math.random() - 0.5) * camera.shake : 0;
  const sy = camera.shake > 0.1 ? (Math.random() - 0.5) * camera.shake : 0;

  ctx.fillStyle = cachedBgMatch;
  ctx.fillRect(0, 0, W, H);

  if (!isMobileDevice()) {
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.055)';
    ctx.lineWidth = 1;
    const gridSize = 60 * camera.zoom;
    const offsetX = -((camera.x * camera.zoom) % gridSize);
    const offsetY = -((camera.y * camera.zoom) % gridSize);
    ctx.beginPath();
    for (let x = offsetX; x < W; x += gridSize) {
      ctx.moveTo(x, 0); ctx.lineTo(x, H);
    }
    for (let y = offsetY; y < H; y += gridSize) {
      ctx.moveTo(0, y); ctx.lineTo(W, y);
    }
    ctx.stroke();
  }

  ctx.save();
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x + sx, -camera.y + sy);

  drawArenaBackdrop();

  const viewW = W / camera.zoom;
  const viewH = H / camera.zoom;
  const abyssLeft = Math.min(-40, camera.x - 40);
  const abyssWidth = Math.max(viewW + 160, currentArena.width + 160);
  const abyssHeight = Math.max(180, (camera.y + viewH) - currentArena.abyssY + 120);

  ctx.fillStyle = 'rgba(185, 28, 28, 0.36)';
  ctx.fillRect(abyssLeft, currentArena.abyssY, abyssWidth, abyssHeight);

  ctx.strokeStyle = 'rgba(248, 113, 113, 0.78)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(abyssLeft, currentArena.abyssY);
  ctx.lineTo(abyssLeft + abyssWidth, currentArena.abyssY);
  ctx.stroke();
  ctx.setLineDash([]);

  for (const p of activePlatforms) {
    if (p.type === 'wall') continue;
    if (p.type === 'upperFloor') {
      const uGrad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      uGrad.addColorStop(0, '#1e3a5f');
      uGrad.addColorStop(1, '#0d1f38');
      ctx.fillStyle = uGrad;
      ctx.strokeStyle = p.color || '#38bdf8';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(p.x + 4, p.y + 1, Math.max(0, p.w - 8), 2);
    } else if (p.hardcore) {
      const hGrad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      hGrad.addColorStop(0, '#452b0d');
      hGrad.addColorStop(1, '#271a0a');
      ctx.fillStyle = hGrad;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
      ctx.fillRect(p.x + 4, p.y + 1, Math.max(0, p.w - 8), 2);
    } else {
      const fGrad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      fGrad.addColorStop(0, '#193b63');
      fGrad.addColorStop(1, '#0f2942');
      ctx.fillStyle = fGrad;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(186, 230, 253, 0.42)';
      ctx.fillRect(p.x + 4, p.y + 1, Math.max(0, p.w - 8), 2.5);
    }
  }

  for (const peer of remotePeers) {
    if (peer.mode && peer.mode !== 'match') continue;
    const sk = getSkinById(peer.skinId);
    const peerOnGround = Math.abs((peer.y + 15) - currentArena.startFloorY) < 4;
    const peerHat = peer.hasKawaiiHat !== undefined && peer.hasKawaiiHat !== null
      ? safeHatBool(peer.hasKawaiiHat, false)
      : safeHatBool(peer.hasConicalHat, false);
    drawFighter(
      {
        x: peer.x,
        y: peer.y,
        vy: peer.targetVy || 0,
        onGround: peerOnGround,
        dashTimer: 0,
        w: 28,
        h: 30,
        facing: peer.facing || 1,
        wjReady: false,
        staggerTimer: peer.staggerTimer || 0,
        tilt: peer.staggerTilt || 0,
        hasKawaiiHat: peerHat,
        hasConicalHat: peerHat
      },
      sk,
      peer.name || 'Jogador',
      false,
      nowSec
    );
  }

  const myHat = safeHatBool(typeof hasKawaiiHat !== 'undefined' ? hasKawaiiHat : hasConicalHat, false);
  drawFighter(
    {
      ...player,
      tilt: player.staggerTimer > 0 ? -player.facing * 0.28 : 0,
      hasKawaiiHat: myHat,
      hasConicalHat: myHat
    },
    currentSkin,
    playerDisplayName,
    true,
    nowSec
  );

  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.283185); ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const ft of floatingTexts) {
    ctx.globalAlpha = Math.max(0, ft.life);
    ctx.fillStyle = ft.color;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;

  ctx.restore();
}

/* ===== LOJA E PROVADOR ELDASH ===== */
(function () {
  let activeShopTab = 'skins';
  let activeShopSection = 'shop';
  let previewSpinAngle = 0;
  let previewSpinTimer = null;

  function getSkinCatalog() {
    try {
      if (typeof SKINS !== 'undefined' && Array.isArray(SKINS) && SKINS.length) return SKINS;
      if (typeof currentSkin !== 'undefined' && currentSkin) return [currentSkin];
    } catch (e) {}
    return [{
      id: 'base_model',
      name: 'Modelo Base',
      category: 'skins',
      price: 0,
      unlocked: true,
      body: '#38bdf8',
      ear: '#bae6fd'
    }];
  }

  function getAccessoryCatalog() {
    try {
      if (typeof SHOP_ACCESSORIES !== 'undefined' && Array.isArray(SHOP_ACCESSORIES)) {
        return SHOP_ACCESSORIES;
      }
    } catch (e) {}
    return [];
  }

  function getCurrentSkinObj() {
    const catalog = getSkinCatalog();
    try {
      if (typeof currentSkin !== 'undefined' && currentSkin) {
        return catalog.find(s => s.id === currentSkin.id) || currentSkin;
      }
    } catch (e) {}
    return catalog[0];
  }

  function getCurrentCoins() {
    try {
      if (typeof playerCoins !== 'undefined') return Math.max(0, Math.floor(Number(playerCoins) || 0));
    } catch (e) {}
    return 0;
  }

  function getHatEquippedState() {
    try {
      if (typeof hasKawaiiHat !== 'undefined') return Boolean(hasKawaiiHat);
      if (typeof hasConicalHat !== 'undefined') return Boolean(hasConicalHat);
    } catch (e) {}
    return false;
  }

  function setHatEquippedState(value) {
    const nextVal = Boolean(value);
    try {
      if (typeof hasKawaiiHat !== 'undefined') hasKawaiiHat = nextVal;
      if (typeof hasConicalHat !== 'undefined') hasConicalHat = nextVal;
      if (typeof player !== 'undefined' && player) {
        player.hasKawaiiHat = nextVal;
        player.hasConicalHat = nextVal;
      }
      if (typeof syncHatVisuals === 'function') syncHatVisuals();
      if (typeof savePlayerProgress === 'function') savePlayerProgress(false);
      if (typeof renderLobbySkins === 'function') renderLobbySkins();
    } catch (e) {
      console.warn('Não foi possível atualizar o chapéu:', e);
    }
  }

  function ensurePreviewState() {
    const catalog = getSkinCatalog();
    const base = getCurrentSkinObj();
    if (!window.previewSkin || !catalog.some(s => s.id === window.previewSkin.id)) {
      window.previewSkin = { ...base };
    }
    if (window.previewKawaiiHat === undefined || window.previewKawaiiHat === null) {
      window.previewKawaiiHat = getHatEquippedState();
    }
    return window.previewSkin;
  }

  function getOwnedSkinIds() {
    const catalog = getSkinCatalog();
    const owned = new Set(catalog.filter(s => Boolean(s.unlocked)).map(s => s.id));
    try {
      if (typeof player !== 'undefined' && player && Array.isArray(player.ownedSkins)) {
        player.ownedSkins.forEach(id => owned.add(id));
      }
    } catch (e) {}
    const active = getCurrentSkinObj();
    if (active && active.id) owned.add(active.id);
    return owned;
  }

  function paintCardBackdrop(canvas, itemObj, index) {
    if (!canvas) return;
    const c = canvas.getContext('2d');
    if (!c) return;
    const w = canvas.width || 180, h = canvas.height || 120;
    const accent = (itemObj && itemObj.body) || '#38bdf8';
    c.clearRect(0, 0, w, h);
    c.save();
    c.globalAlpha = 0.16;
    c.fillStyle = accent;
    c.beginPath();
    c.arc(w * (0.25 + (index % 3) * 0.22), h * 0.35, Math.max(w, h) * 0.38, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = (itemObj && itemObj.ear) || '#bae6fd';
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(0, h * (0.72 + (index % 2) * 0.08));
    c.quadraticCurveTo(w * 0.5, h * 0.45, w, h * 0.78);
    c.stroke();
    c.restore();
  }

  function drawShopFittingStage() {
    const stageCanvas = document.getElementById('shop-preview-avatar');
    if (!stageCanvas) return;
    const sCtx = stageCanvas.getContext('2d');
    if (!sCtx) return;
    const skin = ensurePreviewState();
    const hatOn = Boolean(window.previewKawaiiHat);
    const t = performance.now() * 0.001;
    const w = stageCanvas.width, h = stageCanvas.height;

    sCtx.clearRect(0, 0, w, h);

    sCtx.save();
    sCtx.strokeStyle = 'rgba(125,211,252,.22)';
    sCtx.lineWidth = 1.5;
    sCtx.beginPath();
    sCtx.ellipse(w * 0.5, h * 0.78, w * 0.28, 10, 0, 0, Math.PI * 2);
    sCtx.stroke();
    sCtx.restore();

    const bob = Math.sin(t * 3.2) * 3;
    const scaleX = Math.max(0.28, Math.abs(Math.cos(previewSpinAngle)));
    sCtx.save();
    sCtx.translate(w * 0.5, h * 0.56 + bob);
    sCtx.scale(scaleX * 1.65, 1.65);
    try {
      if (typeof drawCharacterSprite === 'function') {
        drawCharacterSprite(sCtx, skin, {
          earLift: Math.sin(t * 4) * 1.2,
          bambooSway: Math.sin(t * 3.5) * 0.6,
          facing: Math.cos(previewSpinAngle) >= 0 ? 1 : -1,
          strokeColor: '#fff',
          lineWidth: 2,
          showTail: true,
          tailWave: Math.sin(t * 5.5) * 2.2,
          kawaiiHat: hatOn,
          conicalHat: hatOn
        });
      } else {
        sCtx.fillStyle = skin.body || '#38bdf8';
        sCtx.beginPath();
        sCtx.arc(0, 0, 14, 0, Math.PI * 2);
        sCtx.fill();
      }
    } catch (e) {
      sCtx.fillStyle = skin.body || '#38bdf8';
      sCtx.beginPath();
      sCtx.arc(0, 0, 14, 0, Math.PI * 2);
      sCtx.fill();
    }
    sCtx.restore();

    const title = document.getElementById('shop-active-skin-title');
    const subtitle = document.getElementById('shop-hat-status-caption');
    const equipBtn = document.getElementById('btn-equip-preview');
    const active = getCurrentSkinObj();
    const owned = getOwnedSkinIds();
    const coins = getCurrentCoins();
    const accList = getAccessoryCatalog();
    const kawaiiAcc = accList.find(a => a.id === 'kawaii_hat');
    const kawaiiOwned = Boolean(kawaiiAcc && kawaiiAcc.unlocked);
    const equippedHatNow = getHatEquippedState();

    if (title) title.textContent = `${skin.name || 'Personagem'} • ${hatOn ? 'Kawaii Hat' : 'Sem Hat'}`;
    if (subtitle) {
      subtitle.textContent = `Saldo: 🪙 ${coins} moedas • Kawaii Hat: ${equippedHatNow ? 'Equipado' : 'Desequipado'}`;
    }

    if (equipBtn) {
      const skinEquipped = active && active.id === skin.id;
      const skinOwned = owned.has(skin.id);
      const skinPrice = Math.max(0, Number(skin.price) || 0);

      if (activeShopTab === 'accessories' && kawaiiAcc) {
        const accPrice = Math.max(0, Number(kawaiiAcc.price) || 0);
        if (!kawaiiOwned) {
          equipBtn.textContent = `Comprar (🪙 ${accPrice})`;
          equipBtn.disabled = coins < accPrice;
        } else {
          equipBtn.textContent = equippedHatNow ? 'Desequipar Hat' : 'Equipar Hat';
          equipBtn.disabled = false;
        }
      } else if (!skinOwned) {
        equipBtn.textContent = `Comprar (🪙 ${skinPrice})`;
        equipBtn.disabled = coins < skinPrice;
      } else {
        equipBtn.textContent = skinEquipped ? 'Equipado' : 'Equipar';
        equipBtn.disabled = Boolean(skinEquipped);
      }
    }
  }

  window.drawShopFittingStage = drawShopFittingStage;

  window.rotateShopPreview360 = function () {
    if (previewSpinTimer) clearInterval(previewSpinTimer);
    let steps = 0;
    const total = 24;
    previewSpinTimer = setInterval(() => {
      steps++;
      previewSpinAngle += (Math.PI * 2) / total;
      drawShopFittingStage();
      if (steps >= total) {
        clearInterval(previewSpinTimer);
        previewSpinTimer = null;
        previewSpinAngle = 0;
        drawShopFittingStage();
      }
    }, 24);
  };

  window.previewSkinInShop = function (id) {
    const found = getSkinCatalog().find(s => s.id === id);
    if (!found) return;
    window.previewSkin = { ...found };
    window.previewKawaiiHat = getHatEquippedState();
    drawShopFittingStage();
    renderSkinShopModal();
  };

  window.equipSkinFromShop = function (id) {
    const accList = getAccessoryCatalog();
    const accItem = accList.find(a => a.id === id);
    if (accItem) {
      const price = Math.max(0, Number(accItem.price) || 0);
      if (!accItem.unlocked) {
        if (typeof window.buyItemInShop === 'function') {
          window.buyItemInShop(accItem.id);
        } else {
          const coins = getCurrentCoins();
          if (coins < price) {
            if (typeof showBanner === 'function') {
              showBanner('MOEDAS INSUFICIENTES', `Você precisa de ${price} moedas para comprar ${accItem.name}.`, 1600);
            }
            return;
          }
          if (typeof playerCoins !== 'undefined') playerCoins = coins - price;
          accItem.unlocked = true;
          setHatEquippedState(true);
        }
      } else {
        const nextHat = !getHatEquippedState();
        setHatEquippedState(nextHat);
        if (typeof sendSocket === 'function' && typeof authToken !== 'undefined' && typeof playerDisplayName !== 'undefined' && typeof currentSkin !== 'undefined') {
          sendSocket({
            type: 'hello',
            token: authToken,
            name: playerDisplayName,
            skinId: currentSkin.id,
            hasKawaiiHat: nextHat,
            hasConicalHat: nextHat
          });
        }
      }
      window.previewKawaiiHat = getHatEquippedState();
      drawShopFittingStage();
      renderSkinShopModal();
      return;
    }

    const found = getSkinCatalog().find(s => s.id === id);
    if (!found) return;
    const owned = getOwnedSkinIds();
    const price = Math.max(0, Number(found.price) || 0);

    if (!owned.has(id)) {
      if (typeof window.buyItemInShop === 'function') {
        window.buyItemInShop(id);
        window.previewSkin = { ...found };
        drawShopFittingStage();
        renderSkinShopModal();
        return;
      }
      const coins = getCurrentCoins();
      if (coins < price) {
        if (typeof showBanner === 'function') {
          showBanner('MOEDAS INSUFICIENTES', `Você precisa de ${price} moedas para comprar ${found.name}.`, 1600);
        }
        return;
      }
      if (typeof playerCoins !== 'undefined') playerCoins = coins - price;
      found.unlocked = true;
      if (typeof player !== 'undefined' && player) {
        if (!Array.isArray(player.ownedSkins)) player.ownedSkins = Array.from(owned);
        if (!player.ownedSkins.includes(id)) player.ownedSkins.push(id);
      }
    }

    try {
      if (typeof currentSkin !== 'undefined') currentSkin = found;
      window.previewSkin = { ...found };
      if (typeof applySkinSelection === 'function') applySkinSelection(found.id, true);
      if (typeof savePlayerProgress === 'function') savePlayerProgress(false);
      if (typeof renderLobbySkins === 'function') renderLobbySkins();
    } catch (e) {
      console.warn('Falha ao equipar skin:', e);
    }
    drawShopFittingStage();
    renderSkinShopModal();
  };

  window.setShopCategoryTab = function (cat) {
    activeShopTab = cat;
    renderSkinShopModal();
  };

  window.setShopSectionTab = function (section) {
    activeShopSection = section;
    renderSkinShopModal();
  };

  function renderSkinShopModal() {
    const grid = document.getElementById('shop-skins-grid');
    if (!grid) return;
    const skinCatalog = getSkinCatalog();
    const accCatalog = getAccessoryCatalog();
    const owned = getOwnedSkinIds();
    const active = getCurrentSkinObj();
    const preview = ensurePreviewState();
    const coins = getCurrentCoins();
    const hatOn = getHatEquippedState();

    ['skins', 'accessories', 'effects'].forEach(cat => {
      const el = document.getElementById(`cat-tab-${cat}`);
      if (el) el.classList.toggle('active', activeShopTab === cat);
    });
    const shopTab = document.getElementById('tab-shop-catalog');
    const mineTab = document.getElementById('tab-shop-mine');
    if (shopTab) shopTab.classList.toggle('active', activeShopSection === 'shop');
    if (mineTab) mineTab.classList.toggle('active', activeShopSection === 'mine');

    const title = document.getElementById('shop-grid-section-title');
    const count = document.getElementById('shop-my-skins-count');
    if (title) {
      const catLabel = activeShopTab === 'skins' ? 'Cores' : (activeShopTab === 'accessories' ? 'Acessórios' : 'Efeitos');
      title.textContent = `${activeShopSection === 'mine' ? 'Inventário' : 'Loja'} • ${catLabel}`;
    }
    if (count) {
      count.textContent = `🪙 ${coins} moedas`;
    }

    if (activeShopTab === 'accessories') {
      const accItems = activeShopSection === 'mine'
        ? accCatalog.filter(a => Boolean(a.unlocked))
        : accCatalog;

      if (!accItems.length) {
        grid.innerHTML = `<div class="shop-empty-state">${activeShopSection === 'mine' ? 'Você ainda não possui acessórios no inventário.' : 'Nenhum acessório disponível no momento.'}</div>`;
        drawShopFittingStage();
        return;
      }

      grid.innerHTML = accItems.map((acc) => {
        const isOwned = Boolean(acc.unlocked);
        const equipped = acc.id === 'kawaii_hat' && hatOn;
        const isPreview = acc.id === 'kawaii_hat' && Boolean(window.previewKawaiiHat);
        const price = Math.max(0, Number(acc.price) || 0);
        const badgeLabel = isOwned
          ? (equipped ? 'EQUIPADO' : 'OBTIDO')
          : (price === 0 ? 'GRÁTIS' : `🪙 ${price}`);
        const btnLabel = isOwned ? (equipped ? 'Desequipar' : 'Equipar') : `Comprar (🪙 ${price})`;

        return `<div class="shop-skin-item ${equipped ? 'equipped' : ''} ${isPreview ? 'previewing' : ''}" data-shop-acc="${acc.id}">
          <canvas class="shop-card-bg-canvas" width="180" height="120"></canvas>
          <div class="shop-skin-top"><span class="shop-skin-price">${badgeLabel}</span></div>
          <canvas class="shop-skin-avatar" data-acc-id="${acc.id}" width="96" height="96"></canvas>
          <div class="shop-skin-name">${escapeHtml(acc.name || 'Acessório')}</div>
          <button type="button" class="shop-skin-action-btn ${equipped ? 'equipped' : 'equip'}" data-equip-acc="${acc.id}" ${!isOwned && coins < price ? 'disabled' : ''}>${btnLabel}</button>
        </div>`;
      }).join('');

      grid.querySelectorAll('.shop-skin-item').forEach(card => {
        const id = card.getAttribute('data-shop-acc');
        card.addEventListener('click', () => {
          if (id === 'kawaii_hat') {
            window.previewKawaiiHat = !Boolean(window.previewKawaiiHat);
            drawShopFittingStage();
            renderSkinShopModal();
          }
        });
        const bg = card.querySelector('.shop-card-bg-canvas');
        const acc = accCatalog.find(item => item.id === id);
        paintCardBackdrop(bg, active, 1);
        const avatarCanvas = card.querySelector('.shop-skin-avatar');
        if (avatarCanvas && typeof drawIsolatedShopItem === 'function' && acc) {
          drawIsolatedShopItem(avatarCanvas, acc, 1);
        }
      });

      grid.querySelectorAll('[data-equip-acc]').forEach(button => {
        button.addEventListener('click', event => {
          event.stopPropagation();
          window.equipSkinFromShop(button.getAttribute('data-equip-acc'));
        });
      });

      drawShopFittingStage();
      return;
    }

    let items = activeShopTab === 'skins' ? skinCatalog : [];
    if (activeShopSection === 'mine') items = items.filter(item => owned.has(item.id));

    if (!items.length) {
      grid.innerHTML = `<div class="shop-empty-state">${activeShopTab === 'skins' ? 'Você ainda não possui cores nesta lista.' : 'Novos efeitos serão adicionados em uma próxima atualização.'}</div>`;
      drawShopFittingStage();
      return;
    }

    grid.innerHTML = items.map((skin) => {
      const equipped = active && active.id === skin.id;
      const isPreview = preview && preview.id === skin.id;
      const isOwned = owned.has(skin.id);
      const price = Math.max(0, Number(skin.price) || 0);
      const label = isOwned
        ? (equipped ? 'EQUIPADA' : 'OBTIDA')
        : (price === 0 ? 'GRÁTIS' : `🪙 ${price}`);
      const btnLabel = equipped ? 'Equipado' : (isOwned ? 'Equipar' : `Comprar (🪙 ${price})`);
      return `<div class="shop-skin-item ${equipped ? 'equipped' : ''} ${isPreview ? 'previewing' : ''}" data-shop-skin="${skin.id}">
        <canvas class="shop-card-bg-canvas" width="180" height="120"></canvas>
        <div class="shop-skin-top"><span class="shop-skin-price">${label}</span></div>
        <canvas class="shop-skin-avatar" data-skin-id="${skin.id}" width="96" height="96"></canvas>
        <div class="shop-skin-name">${escapeHtml(skin.name || 'Cor')}</div>
        <button type="button" class="shop-skin-action-btn ${equipped ? 'equipped' : 'equip'}" data-equip-skin="${skin.id}" ${equipped || (!isOwned && coins < price) ? 'disabled' : ''}>${btnLabel}</button>
      </div>`;
    }).join('');

    grid.querySelectorAll('.shop-skin-item').forEach(card => {
      const id = card.getAttribute('data-shop-skin');
      card.addEventListener('click', () => window.previewSkinInShop(id));
      const bg = card.querySelector('.shop-card-bg-canvas');
      const skin = skinCatalog.find(item => item.id === id);
      paintCardBackdrop(bg, skin, skinCatalog.indexOf(skin));
    });
    grid.querySelectorAll('[data-equip-skin]').forEach(button => {
      button.addEventListener('click', event => {
        event.stopPropagation();
        window.equipSkinFromShop(button.getAttribute('data-equip-skin'));
      });
    });
    grid.querySelectorAll('.shop-skin-avatar').forEach(sCanvas => {
      const skin = skinCatalog.find(item => item.id === sCanvas.dataset.skinId);
      try {
        if (typeof drawAvatarPortrait === 'function') drawAvatarPortrait(sCanvas, skin, hatOn);
        else {
          const sCtx = sCanvas.getContext('2d');
          sCtx.clearRect(0, 0, sCanvas.width, sCanvas.height);
          sCtx.fillStyle = skin.body || '#38bdf8';
          sCtx.beginPath(); sCtx.arc(48, 48, 28, 0, Math.PI * 2); sCtx.fill();
        }
      } catch (e) {}
    });
    drawShopFittingStage();
  }

  window.renderSkinShopModal = renderSkinShopModal;

  window.openSkinShopModal = function () {
    const backdrop = document.getElementById('skin-shop-modal-backdrop');
    if (!backdrop) return;
    window.previewSkin = { ...getCurrentSkinObj() };
    window.previewKawaiiHat = getHatEquippedState();
    renderSkinShopModal();
    backdrop.classList.add('open');
  };

  window.closeSkinShopModal = function () {
    const backdrop = document.getElementById('skin-shop-modal-backdrop');
    if (backdrop) backdrop.classList.remove('open');
    if (previewSpinTimer) {
      clearInterval(previewSpinTimer);
      previewSpinTimer = null;
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    const openBtn = document.getElementById('btn-open-skin-shop');
    const closeBtn = document.getElementById('btn-close-skin-shop');
    const backdrop = document.getElementById('skin-shop-modal-backdrop');
    if (openBtn) openBtn.addEventListener('click', window.openSkinShopModal);
    if (closeBtn) closeBtn.addEventListener('click', window.closeSkinShopModal);
    if (backdrop) backdrop.addEventListener('click', event => {
      if (event.target === backdrop) window.closeSkinShopModal();
    });
    const rotateBtn = document.getElementById('btn-rotate-preview');
    const equipPreviewBtn = document.getElementById('btn-equip-preview');
    if (equipPreviewBtn) equipPreviewBtn.addEventListener('click', () => {
      const skin = ensurePreviewState();
      if (activeShopTab === 'accessories') {
        window.equipSkinFromShop('kawaii_hat');
      } else {
        window.equipSkinFromShop(skin.id);
      }
    });
    if (rotateBtn) rotateBtn.addEventListener('click', window.rotateShopPreview360);
    if (backdrop) {
      window.setInterval(() => {
        if (backdrop.classList.contains('open')) drawShopFittingStage();
      }, 50);
    }
  });
})();
