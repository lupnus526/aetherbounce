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

/* ===== LOJA E PROVADOR ELDASH (CONTROLE ÚNICO SEM DUPLICIDADE) ===== */
(function () {
  let localTab = 'skins';
  let localSection = 'shop';
  let shopRaf = null;
  let spinCurrent = 0;
  let spinTarget = 0;

  function ensureShopButtonStyle() {
    if (document.getElementById('eldash-shop-ui-style')) return;
    const style = document.createElement('style');
    style.id = 'eldash-shop-ui-style';
    style.textContent = `
      .shop-cat-btn.active, .lobby-tab.active {
        background: linear-gradient(135deg, rgba(56, 189, 248, 0.28), rgba(14, 165, 233, 0.16)) !important;
        border-color: #38bdf8 !important;
        color: #f8fafc !important;
      }
      .eldash-shop-buy-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        width: 100%;
        margin-top: 6px;
        padding: 7px 10px;
        border-radius: 10px;
        border: 1px solid rgba(250, 204, 21, 0.55);
        background: linear-gradient(135deg, rgba(245, 158, 11, 0.28), rgba(202, 138, 4, 0.14));
        color: #fef08a;
        font-size: 11px;
        font-weight: 800;
        cursor: pointer;
        transition: transform 0.14s ease, border-color 0.14s ease, background 0.14s ease;
      }
      .eldash-shop-buy-btn:hover:not(:disabled) {
        transform: translateY(-1px);
        border-color: #fde047;
        background: linear-gradient(135deg, rgba(250, 204, 21, 0.38), rgba(217, 119, 6, 0.24));
      }
      .eldash-shop-buy-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
        border-color: rgba(148, 163, 184, 0.25);
        background: rgba(30, 41, 59, 0.55);
        color: #94a3b8;
      }
      .eldash-shop-equip-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        width: 100%;
        margin-top: 6px;
        padding: 7px 10px;
        border-radius: 10px;
        border: 1px solid rgba(56, 189, 248, 0.5);
        background: linear-gradient(135deg, rgba(14, 165, 233, 0.25), rgba(2, 132, 199, 0.14));
        color: #e0f2fe;
        font-size: 11px;
        font-weight: 800;
        cursor: pointer;
      }
      .eldash-shop-equip-btn.is-equipped {
        border-color: rgba(74, 222, 128, 0.55);
        background: rgba(22, 163, 74, 0.22);
        color: #86efac;
      }
      .eldash-shop-owned-tag {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        margin-top: 6px;
        padding: 6px 10px;
        border-radius: 10px;
        border: 1px solid rgba(125, 211, 252, 0.25);
        background: rgba(15, 23, 42, 0.65);
        color: #7dd3fc;
        font-size: 10.5px;
        font-weight: 800;
      }
    `;
    document.head.appendChild(style);
  }

  function getRefs() {
    return {
      backdrop: document.getElementById('skin-shop-modal-backdrop'),
      stageCanvas: document.getElementById('shop-preview-avatar'),
      titleEl: document.getElementById('shop-active-skin-title'),
      subtitleEl: document.getElementById('shop-hat-status-caption'),
      equipPreviewBtn: document.getElementById('btn-equip-preview'),
      rotateBtn: document.getElementById('btn-rotate-preview'),
      gridEl: document.getElementById('shop-skins-grid'),
      sectionTitleEl: document.getElementById('shop-grid-section-title'),
      countEl: document.getElementById('shop-my-skins-count'),
      tabShop: document.getElementById('tab-shop-catalog'),
      tabMine: document.getElementById('tab-shop-mine'),
      catSkins: document.getElementById('cat-tab-skins'),
      catAccessories: document.getElementById('cat-tab-accessories'),
      catEffects: document.getElementById('cat-tab-effects')
    };
  }

  function getColors() {
    if (typeof SKINS !== 'undefined' && Array.isArray(SKINS) && SKINS.length) return SKINS;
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

  function getAccessories() {
    if (typeof SHOP_ACCESSORIES !== 'undefined' && Array.isArray(SHOP_ACCESSORIES)) return SHOP_ACCESSORIES;
    return [{ id: 'kawaii_hat', name: 'Kawaii Hat', category: 'accessories', price: 120, unlocked: false }];
  }

  function getEffects() {
    if (typeof SHOP_EFFECTS !== 'undefined' && Array.isArray(SHOP_EFFECTS)) return SHOP_EFFECTS;
    return [];
  }

  function getCoins() {
    return typeof playerCoins !== 'undefined' ? Math.max(0, Math.floor(Number(playerCoins) || 0)) : 0;
  }

  function getActiveColor() {
    const colors = getColors();
    if (typeof currentSkin !== 'undefined' && currentSkin) {
      return colors.find(c => c.id === currentSkin.id) || currentSkin;
    }
    return colors[0];
  }

  function getHatState() {
    if (typeof hasKawaiiHat !== 'undefined') return Boolean(hasKawaiiHat);
    if (typeof hasConicalHat !== 'undefined') return Boolean(hasConicalHat);
    return false;
  }

  function syncTabsVisual() {
    const refs = getRefs();
    if (refs.tabShop) refs.tabShop.classList.toggle('active', localSection === 'shop');
    if (refs.tabMine) refs.tabMine.classList.toggle('active', localSection === 'mine');
    if (refs.catSkins) refs.catSkins.classList.toggle('active', localTab === 'skins');
    if (refs.catAccessories) refs.catAccessories.classList.toggle('active', localTab === 'accessories');
    if (refs.catEffects) refs.catEffects.classList.toggle('active', localTab === 'effects');
  }

  function drawStage() {
    const refs = getRefs();
    const canvas = refs.stageCanvas;
    if (!canvas) return;
    const sctx = canvas.getContext('2d');
    if (!sctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const nowSec = performance.now() * 0.001;

    spinCurrent += (spinTarget - spinCurrent) * 0.2;
    sctx.clearRect(0, 0, w, h);

    sctx.save();
    sctx.strokeStyle = 'rgba(125, 211, 252, 0.24)';
    sctx.lineWidth = 1.5;
    sctx.beginPath();
    sctx.ellipse(w * 0.5, h * 0.78, w * 0.26, 8, 0, 0, Math.PI * 2);
    sctx.stroke();
    sctx.restore();

    const skinObj = (typeof previewSkin !== 'undefined' && previewSkin) ? previewSkin : getActiveColor();
    const hatFlag = (typeof previewKawaiiHat !== 'undefined' && previewKawaiiHat !== null)
      ? Boolean(previewKawaiiHat)
      : getHatState();

    const bob = Math.sin(nowSec * 2.8) * 2.2;
    const facing = Math.abs(Math.sin(spinCurrent)) < 0.35 ? 0 : (Math.sin(spinCurrent) > 0 ? 1 : -1);
    const scaleX = Math.max(0.35, Math.abs(Math.cos(spinCurrent)));

    sctx.save();
    sctx.translate(w * 0.5, h * 0.56 + bob);
    const baseScale = (Math.min(w, h) / 48) * 1.1;
    sctx.scale(baseScale * scaleX, baseScale);

    if (typeof drawCharacterSprite === 'function') {
      drawCharacterSprite(sctx, skinObj, {
        earLift: Math.cos(nowSec * 3.5) * 0.6,
        bambooSway: Math.sin(nowSec * 2.4) * 0.4,
        facing,
        strokeColor: '#ffffff',
        lineWidth: 2,
        showTail: true,
        tailWave: Math.sin(nowSec * 3.8) * 1.5,
        kawaiiHat: hatFlag,
        conicalHat: hatFlag
      });
    }
    sctx.restore();

    if (refs.titleEl) {
      refs.titleEl.textContent = `${(skinObj && skinObj.name) || 'Modelo Base'} • ${hatFlag ? 'Kawaii Hat' : 'Sem Hat'}`;
    }
    if (refs.subtitleEl) {
      refs.subtitleEl.textContent = `Saldo: 🪙 ${getCoins()} • Hat: ${getHatState() ? 'Equipado' : 'Desequipado'}`;
    }
    if (refs.equipPreviewBtn) {
      refs.equipPreviewBtn.style.display = localSection === 'mine' ? '' : 'none';
      if (localSection === 'mine') {
        if (localTab === 'accessories') {
          const hatAcc = getAccessories().find(a => a.id === 'kawaii_hat');
          const ownedHat = Boolean(hatAcc && hatAcc.unlocked);
          refs.equipPreviewBtn.disabled = !ownedHat;
          refs.equipPreviewBtn.textContent = !ownedHat ? 'Sem Hat' : (getHatState() ? 'Desequipar Hat' : 'Equipar Hat');
        } else {
          const activeColor = getActiveColor();
          const isSame = activeColor && skinObj && activeColor.id === skinObj.id;
          refs.equipPreviewBtn.disabled = Boolean(isSame);
          refs.equipPreviewBtn.textContent = isSame ? 'Equipado' : 'Equipar Cor';
        }
      }
    }
  }

  function drawCardsCanvas() {
    const refs = getRefs();
    if (!refs.gridEl) return;
    const all = [...getColors(), ...getAccessories(), ...getEffects()];
    refs.gridEl.querySelectorAll('.shop-skin-avatar').forEach((c, idx) => {
      const item = all.find(x => x.id === c.dataset.skinId);
      if (item && typeof drawIsolatedShopItem === 'function') {
        drawIsolatedShopItem(c, item, idx);
      }
    });
  }

  function startShopLoop() {
    if (shopRaf) return;
    const step = () => {
      const refs = getRefs();
      if (!refs.backdrop || !refs.backdrop.classList.contains('open')) {
        shopRaf = null;
        return;
      }
      drawStage();
      drawCardsCanvas();
      shopRaf = requestAnimationFrame(step);
    };
    shopRaf = requestAnimationFrame(step);
  }

  function stopShopLoop() {
    if (shopRaf) {
      cancelAnimationFrame(shopRaf);
      shopRaf = null;
    }
  }

  window.renderSkinShopModal = function () {
    const refs = getRefs();
    if (!refs.gridEl) return;
    ensureShopButtonStyle();
    syncTabsVisual();

    const coins = getCoins();
    const activeColor = getActiveColor();
    const hatOn = getHatState();

    if (refs.sectionTitleEl) {
      const catLabel = localTab === 'skins' ? 'Cores' : (localTab === 'accessories' ? 'Acessórios' : 'Efeitos');
      refs.sectionTitleEl.textContent = `${localSection === 'mine' ? 'Inventário' : 'Loja'} • ${catLabel}`;
    }
    if (refs.countEl) {
      refs.countEl.textContent = `🪙 ${coins}`;
    }

    let list = [];
    if (localTab === 'skins') list = getColors();
    else if (localTab === 'accessories') list = getAccessories();
    else list = getEffects();

    const items = localSection === 'mine' ? list.filter(it => Boolean(it.unlocked)) : list;

    if (!items.length) {
      const msg = localTab === 'effects'
        ? 'Nenhum efeito disponível no momento.'
        : (localSection === 'mine' ? 'Você ainda não tem itens nesta aba do Inventário.' : 'Nenhum item disponível nesta aba.');
      refs.gridEl.innerHTML = `<div style="grid-column:1/-1;padding:22px;text-align:center;color:#cbd5e1;font-size:12px;">${msg}</div>`;
      drawStage();
      return;
    }

    refs.gridEl.innerHTML = items.map(item => {
      const owned = Boolean(item.unlocked);
      const price = Math.max(0, Number(item.price) || 0);
      const canAfford = coins >= price;
      const equipped = item.category === 'skins'
        ? (activeColor && activeColor.id === item.id)
        : (item.id === 'kawaii_hat' && hatOn);
      const isPreviewing = item.category === 'skins'
        ? (typeof previewSkin !== 'undefined' && previewSkin && previewSkin.id === item.id)
        : (item.id === 'kawaii_hat' && Boolean(typeof previewKawaiiHat !== 'undefined' ? previewKawaiiHat : false));

      let actionHtml = '';
      if (localSection === 'mine') {
        actionHtml = `
          <button type="button" class="eldash-shop-equip-btn ${equipped ? 'is-equipped' : ''}" onclick="event.stopPropagation(); equipItemFromShop('${item.id}')">
            ${equipped ? '✓ Equipado' : 'Equipar'}
          </button>
        `;
      } else if (owned) {
        actionHtml = `<span class="eldash-shop-owned-tag">✓ Já possui</span>`;
      } else {
        actionHtml = `
          <button type="button" class="eldash-shop-buy-btn" ${canAfford ? '' : 'disabled'} onclick="event.stopPropagation(); buyItemInShop('${item.id}')">
            <span>🪙</span>
            <span>${canAfford ? `Comprar (${price})` : `Faltam ${price - coins}`}</span>
          </button>
        `;
      }

      return `
        <div class="shop-skin-item ${equipped ? 'equipped' : ''} ${isPreviewing ? 'previewing' : ''}" onclick="previewItemInShop('${item.id}')">
          <div class="shop-skin-top">
            ${localSection === 'shop' && !owned ? `<span class="shop-skin-price">🪙 ${price}</span>` : '<span></span>'}
            ${equipped ? '<span style="font-size:9.5px;font-weight:900;color:#86efac;">ATIVO</span>' : ''}
          </div>
          <canvas class="shop-skin-avatar" data-skin-id="${item.id}" width="58" height="58"></canvas>
          <div class="shop-skin-name">${item.name}</div>
          ${actionHtml}
        </div>
      `;
    }).join('');

    drawCardsCanvas();
    drawStage();
  };

  window.setShopCategoryTab = function (catName) {
    localTab = catName;
    if (typeof activeShopTab !== 'undefined') activeShopTab = catName;
    window.renderSkinShopModal();
  };

  window.setShopSectionTab = function (secName) {
    localSection = secName;
    if (typeof activeShopSection !== 'undefined') activeShopSection = secName;
    window.renderSkinShopModal();
  };

  window.rotateShopPreview360 = function () {
    spinTarget += Math.PI * 2;
    startShopLoop();
  };

  window.openSkinShopModal = function () {
    const refs = getRefs();
    if (!refs.backdrop) return;
    if (typeof previewSkin !== 'undefined') previewSkin = getActiveColor();
    if (typeof previewKawaiiHat !== 'undefined') previewKawaiiHat = getHatState();
    spinCurrent = 0;
    spinTarget = 0;
    refs.backdrop.classList.add('open');
    window.renderSkinShopModal();
    startShopLoop();
  };

  window.closeSkinShopModal = function () {
    const refs = getRefs();
    stopShopLoop();
    if (refs.backdrop) refs.backdrop.classList.remove('open');
  };

  document.addEventListener('DOMContentLoaded', () => {
    const refs = getRefs();
    if (refs.catSkins) refs.catSkins.addEventListener('click', () => window.setShopCategoryTab('skins'));
    if (refs.catAccessories) refs.catAccessories.addEventListener('click', () => window.setShopCategoryTab('accessories'));
    if (refs.catEffects) refs.catEffects.addEventListener('click', () => window.setShopCategoryTab('effects'));
    if (refs.tabShop) refs.tabShop.addEventListener('click', () => window.setShopSectionTab('shop'));
    if (refs.tabMine) refs.tabMine.addEventListener('click', () => window.setShopSectionTab('mine'));
    if (refs.rotateBtn) refs.rotateBtn.addEventListener('click', window.rotateShopPreview360);
    if (refs.equipPreviewBtn) {
      refs.equipPreviewBtn.addEventListener('click', () => {
        if (localTab === 'accessories') {
          if (typeof window.equipItemFromShop === 'function') window.equipItemFromShop('kawaii_hat');
        } else if (typeof previewSkin !== 'undefined' && previewSkin && typeof window.equipItemFromShop === 'function') {
          window.equipItemFromShop(previewSkin.id);
        }
      });
    }
  });
})();
