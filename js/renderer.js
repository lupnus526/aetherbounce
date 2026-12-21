/* ================= RENDERIZAÇÃO DE CENÁRIO, LUTADORES, LOJA & HUD ================= */
let cachedBgLobby = null;
let cachedBgMatch = null;
const arenaImageCache = new Map();

function getArenaImage(src) {
  if (!src) return null;
  if (arenaImageCache.has(src)) return arenaImageCache.get(src);
  const img = new Image();
  img.src = src;
  const entry = { img, loaded: false };
  img.onload = () => { entry.loaded = true; };
  arenaImageCache.set(src, entry);
  return entry;
}

const arenaImageCache = new Map();

function getArenaImage(src) {
  if (!src) return null;
  if (arenaImageCache.has(src)) return arenaImageCache.get(src);

  const img = new Image();
  img.decoding = 'async';
  const entry = { img, loaded: false };

  img.addEventListener('load', () => {
    entry.loaded = true;
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  });
  img.src = src;

  arenaImageCache.set(src, entry);
  return entry;
}

(function preloadArenaImages() {
  if (typeof ARENAS === 'undefined' || !Array.isArray(ARENAS)) return;
  for (const arena of ARENAS) {
    if (arena && arena.bgImage) getArenaImage(arena.bgImage);
  }
})();

function drawArenaPhotoBackdrop(arena) {
  if (!arena || !arena.bgImage) return false;
  const entry = getArenaImage(arena.bgImage);
  if (!entry) return false;

  const ready = (entry.loaded || entry.img.complete) && entry.img.naturalWidth > 0;
  if (!ready) return false;

  entry.loaded = true;
  const targetW = arena.width || W;
  const targetH = arena.height || H;
  ctx.drawImage(entry.img, 0, 0, targetW, targetH);
  return true;
}

function checkAbyssDeath(fighter, arena, onKill) {
  if (!fighter || !arena) return false;
  const footY = fighter.y + (fighter.h || 30) * 0.5;
  const inCenterGap = fighter.x > arena.width * 0.38 && fighter.x < arena.width * 0.62;
  if (footY >= arena.abyssY || (inCenterGap && footY >= arena.startFloorY + 65)) {
    if (typeof onKill === 'function') onKill(fighter);
    return true;
  }
  return false;
}

window.drawArenaPhotoBackdrop = drawArenaPhotoBackdrop;
window.checkAbyssDeath = checkAbyssDeath;

function drawRoundedRect(context, x, y, w, h, r = 6) {
  const targetCtx = (context && typeof context.beginPath === 'function') ? context : ctx;
  if (!targetCtx) return;

  const rx = (typeof x === 'number' && typeof context?.beginPath !== 'function') ? context : x;
  const ry = (typeof x === 'number' && typeof context?.beginPath !== 'function') ? x : y;
  const rw = (typeof x === 'number' && typeof context?.beginPath !== 'function') ? y : w;
  const rh = (typeof x === 'number' && typeof context?.beginPath !== 'function') ? w : h;
  const rr = (typeof x === 'number' && typeof context?.beginPath !== 'function') ? h : r;

  const radius = Math.max(0, Math.min(rr, Math.abs(rw) * 0.5, Math.abs(rh) * 0.5));
  targetCtx.beginPath();
  if (typeof targetCtx.roundRect === 'function') {
    targetCtx.roundRect(rx, ry, rw, rh, radius);
    return;
  }
  targetCtx.moveTo(rx + radius, ry);
  targetCtx.arcTo(rx + rw, ry, rx + rw, ry + rh, radius);
  targetCtx.arcTo(rx + rw, ry + rh, rx, ry + rh, radius);
  targetCtx.arcTo(rx, ry + rh, rx, ry, radius);
  targetCtx.arcTo(rx, ry, rx + rw, ry, radius);
  targetCtx.closePath();
}

window.drawRoundedRect = drawRoundedRect;

function safeEscapeText(value) {
  if (typeof escapeHtml === 'function') return escapeHtml(value);
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getRendererPlatforms() {
  if (Array.isArray(window.activePlatforms)) return window.activePlatforms;
  if (typeof activePlatforms !== 'undefined' && Array.isArray(activePlatforms)) return activePlatforms;
  return [];
}

function rebuildBackgroundCache() {
  if (!ctx) return;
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
  if (!currentArena) return;
  if (drawArenaPhotoBackdrop(currentArena)) return;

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
  } else if (currentArena.theme === 'forest' && Array.isArray(currentArena.trees)) {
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
    for (const g of (currentArena.toriis || [])) {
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
    for (const pt of (currentArena.petals || [])) {
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, pt.r * 1.4, pt.r * 0.8, 0.5, 0, 6.283185);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (currentArena.theme === 'mushrooms') {
    for (const m of (currentArena.mushrooms || [])) {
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
    for (const l of (currentArena.lanterns || [])) {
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
    for (const st of (currentArena.stars || [])) {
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
    for (const pil of (currentArena.pillars || [])) {
      ctx.fillRect(pil.x, pil.y, pil.w, pil.h);
      ctx.strokeRect(pil.x, pil.y, pil.w, pil.h);
    }
  } else if (currentArena.theme === 'crystals') {
    ctx.lineWidth = 2;
    for (const cr of (currentArena.crystals || [])) {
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
  const platforms = getRendererPlatforms();
  if (!platforms.length) return;
  let nearestY = null;
  for (const p of platforms) {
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
      ctx.fillStyle = tr.color || (skinObj && skinObj.body) || '#38bdf8';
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

  const isMoving = Math.abs(f.vx || 0) > 5;

  if (typeof drawChibiSpriteSheet === 'function') {
    ctx.save();
    ctx.translate(0, f.h * 0.5);
    drawChibiSpriteSheet(ctx, { facing: f.facing || 1, isMoving, targetHeight: (skinObj && skinObj.targetHeight) || 90 }, nowSec, skinObj);
    ctx.restore();
  } else if (typeof drawCharacterSprite === 'function') {
    drawCharacterSprite(ctx, skinObj, {
      earLift,
      bambooSway: Math.sin(nowSec * 4 + (f.x || 0) * 0.02) * 0.6,
      facing: f.facing || 1,
      strokeColor: f.staggerTimer > 0 ? '#facc15' : (isMe && f.isDoubleDashActive ? '#fde047' : (isMe ? '#ffffff' : '#0f172a')),
      lineWidth: isMe ? 2.3 : 1.8,
      showTail: true,
      tailWave: Math.sin(nowSec * 6 + (f.x || 0) * 0.03) * 2.5,
      isMoving
    });
  } else {
    ctx.fillStyle = (skinObj && skinObj.body) || '#38bdf8';
    drawRoundedRect(ctx, -f.w * 0.5, -f.h * 0.5, f.w, f.h, 8);
    ctx.fill();
  }

  ctx.restore();

  ctx.fillStyle = isMe ? '#f8fafc' : '#e2e8f0';
  ctx.font = isMe ? 'bold 11.5px sans-serif' : 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, f.x, f.y - f.h * 0.5 - 22);
}

function draw(now = performance.now()) {
  if (!ctx) return;
  if (!cachedBgLobby || !cachedBgMatch) rebuildBackgroundCache();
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

  const arena = (typeof currentArena !== 'undefined' && currentArena)
    ? currentArena
    : (typeof getArenasSafe === 'function' ? getArenasSafe()[0] : null);

  let platforms = getRendererPlatforms();
  if (platforms.length === 0 && arena && typeof buildArenaPlatforms === 'function') {
    platforms = buildArenaPlatforms(arena);
    if (typeof setActivePlatforms === 'function') setActivePlatforms(platforms);
    else window.activePlatforms = platforms;
  }

  const cam = (typeof window.camera !== 'undefined' && window.camera)
    ? window.camera
    : ((typeof camera !== 'undefined' && camera) ? camera : { x: 0, y: 0, zoom: 1, shake: 0 });
  const zoom = cam.zoom || 1;
  const camX = Number.isFinite(cam.x) ? cam.x : 0;
  const camY = Number.isFinite(cam.y) ? cam.y : 0;
  const shake = cam.shake || 0;

  const sx = shake > 0.1 ? (Math.random() - 0.5) * shake : 0;
  const sy = shake > 0.1 ? (Math.random() - 0.5) * shake : 0;

  ctx.fillStyle = cachedBgMatch;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  const targetW = (arena && arena.width) ? arena.width : W;
  const targetH = (arena && arena.height) ? arena.height : H;
  const fitScaleX = W / targetW;
  const fitScaleY = H / targetH;
  const renderScale = Math.max(fitScaleX, fitScaleY) * zoom;

  ctx.scale(renderScale, renderScale);
  ctx.translate(-camX + sx, -camY + sy);
  const photoDrawn = drawArenaPhotoBackdrop(arena);
  if (!photoDrawn) {
    if (!isMobileDevice()) {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.055)';
      ctx.lineWidth = 1;
      const gridSize = 60;
      ctx.beginPath();
      for (let x = 0; x < (arena ? arena.width : W); x += gridSize) {
        ctx.moveTo(x, 0); ctx.lineTo(x, arena ? arena.height : H);
      }
      for (let y = 0; y < (arena ? arena.height : H); y += gridSize) {
        ctx.moveTo(0, y); ctx.lineTo(arena ? arena.width : W, y);
      }
      ctx.stroke();
    }

    drawArenaBackdrop();

    if (arena) {
      const viewW = W / zoom;
      const viewH = H / zoom;
      const abyssLeft = Math.min(-40, camX - 40);
      const abyssWidth = Math.max(viewW + 160, arena.width + 160);
      const abyssHeight = Math.max(180, (camY + viewH) - arena.abyssY + 120);

      ctx.fillStyle = 'rgba(185, 28, 28, 0.36)';
      ctx.fillRect(abyssLeft, arena.abyssY, abyssWidth, abyssHeight);

      ctx.strokeStyle = 'rgba(248, 113, 113, 0.78)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(abyssLeft, arena.abyssY);
      ctx.lineTo(abyssLeft + abyssWidth, arena.abyssY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    for (const p of platforms) {
      if (!p || p.type === 'wall') continue;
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
  }

  for (const peer of (remotePeers || [])) {
    if (peer.mode && peer.mode !== 'match') continue;
    const sk = typeof getSkinById === 'function' ? getSkinById(peer.skinId) : currentSkin;
    const peerOnGround = arena ? Math.abs((peer.y + 15) - arena.startFloorY) < 4 : false;

    drawFighter(
      {
        x: peer.x,
        y: peer.y,
        vx: peer.targetVx || 0,
        vy: peer.targetVy || 0,
        onGround: peerOnGround,
        dashTimer: 0,
        w: 28,
        h: 30,
        facing: peer.facing || 1,
        wjReady: false,
        staggerTimer: peer.staggerTimer || 0,
        tilt: peer.staggerTilt || 0
      },
      sk,
      peer.name || 'Jogador',
      false,
      nowSec
    );
  }

  drawFighter(
    {
      ...player,
      tilt: player.staggerTimer > 0 ? -player.facing * 0.28 : 0
    },
    currentSkin,
    playerDisplayName,
    true,
    nowSec
  );

  for (const p of (particles || [])) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.283185); ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const ft of (floatingTexts || [])) {
    ctx.globalAlpha = Math.max(0, ft.life);
    ctx.fillStyle = ft.color;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;

  ctx.restore();
}

/* ===== LOJA E PROVADOR ELDASH (APENAS SKINS) ===== */
(function () {
  let activeShopSection = 'shop'; // 'shop' | 'mine'
  let previewSpinAngle = 0;
  let previewSpinTimer = null;

  function getSkinCatalog() {
    try {
      if (typeof SPRITE_SKINS !== 'undefined' && Array.isArray(SPRITE_SKINS) && SPRITE_SKINS.length) return SPRITE_SKINS;
      if (typeof SKINS !== 'undefined' && Array.isArray(SKINS) && SKINS.length) return SKINS;
      if (typeof currentSkin !== 'undefined' && currentSkin) return [currentSkin];
    } catch (e) {}
    return [{
      id: 'chibi_default',
      name: 'Chibi Clássico',
      sheetPath: './assets/sprites/chibi-sheet.png',
      cols: 5,
      rows: 1,
      targetHeight: 90,
      spriteScale: 1
    }];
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

  function getOwnedSkinIds() {
    try {
      if (typeof player !== 'undefined' && player && Array.isArray(player.ownedSkins) && player.ownedSkins.length) {
        return new Set(player.ownedSkins);
      }
    } catch (e) {}
    return new Set(getSkinCatalog().filter(s => s.unlocked !== false).map(s => s.id));
  }

  function ensurePreviewState(forceSyncToCurrent = false) {
    const catalog = getSkinCatalog();
    const base = getCurrentSkinObj();
    if (forceSyncToCurrent || !window.previewSkin || !catalog.some(s => s.id === window.previewSkin.id)) {
      window.previewSkin = { ...base };
    }
    return window.previewSkin;
  }

  function paintSpriteOnStage(sCtx, w, h, skin, t, spinAngle) {
    sCtx.clearRect(0, 0, w, h);

    sCtx.save();
    sCtx.strokeStyle = 'rgba(125,211,252,.28)';
    sCtx.lineWidth = 1.5;
    sCtx.beginPath();
    sCtx.ellipse(w * 0.5, h * 0.8, w * 0.28, 9, 0, 0, Math.PI * 2);
    sCtx.stroke();
    sCtx.restore();

    const bob = Math.sin(t * 3.2) * 3;
    const facing = Math.cos(spinAngle) >= 0 ? 1 : -1;
    const scaleX = Math.max(0.28, Math.abs(Math.cos(spinAngle)));

    sCtx.save();
    sCtx.translate(w * 0.5, h * 0.62 + bob);
    sCtx.scale(scaleX * 1.25, 1.25);

    try {
      if (typeof drawChibiSpriteSheet === 'function') {
        drawChibiSpriteSheet(sCtx, { facing, isMoving: false, targetHeight: 84 }, t, skin);
      } else if (typeof drawCharacterSprite === 'function') {
        sCtx.translate(0, -10);
        drawCharacterSprite(sCtx, skin, { facing, isMoving: false });
      }
    } catch (e) {}
    sCtx.restore();
  }

  function drawShopFittingStage() {
    const stageCanvas = document.getElementById('shop-preview-avatar');
    const skin = ensurePreviewState(false);
    const t = performance.now() * 0.001;

    if (stageCanvas) {
      const sCtx = stageCanvas.getContext('2d');
      if (sCtx) {
        paintSpriteOnStage(sCtx, stageCanvas.width || 140, stageCanvas.height || 140, skin, t, previewSpinAngle);
      }
    }

    const title = document.getElementById('shop-active-skin-title');
    const subtitle = document.getElementById('shop-hat-status-caption');
    const equipBtn = document.getElementById('btn-equip-preview');
    const active = getCurrentSkinObj();
    const owned = getOwnedSkinIds();

    if (title) title.textContent = skin.name || 'Personagem';
    if (subtitle) subtitle.textContent = owned.has(skin.id) ? 'No inventário' : 'Disponível na loja';

    if (equipBtn) {
      const equipped = Boolean(active && active.id === skin.id);
      const isOwned = owned.has(skin.id);
      const price = (typeof SHOP_ITEM_META !== 'undefined' && SHOP_ITEM_META[skin.id] && SHOP_ITEM_META[skin.id].price) || 0;
      equipBtn.textContent = equipped ? 'Equipado' : (isOwned ? 'Equipar' : `Desbloquear (${price} vitórias)`);
      equipBtn.disabled = equipped;
      equipBtn.dataset.skinId = skin.id;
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
    if (!id) return;
    const found = getSkinCatalog().find(s => String(s.id) === String(id));
    if (!found) return;
    window.previewSkin = { ...found };
    previewSpinAngle = 0;
    drawShopFittingStage();
    renderSkinShopModal();
  };

  window.equipSkinFromShop = function (id) {
    const found = getSkinCatalog().find(s => String(s.id) === String(id));
    if (!found) return;
    const owned = getOwnedSkinIds();
    const meta = (typeof SHOP_ITEM_META !== 'undefined' && SHOP_ITEM_META[id]) || { price: 0 };

    if (!owned.has(id)) {
      const wins = (typeof player !== 'undefined' && player) ? Number(player.matchWins) || 0 : 0;
      if (wins < meta.price) {
        if (typeof showBanner === 'function') {
          showBanner('VITÓRIAS INSUFICIENTES', `Você precisa de ${meta.price} vitória(s) para desbloquear ${found.name}.`, 1600);
        }
        return;
      }
      found.unlocked = true;
      if (typeof player !== 'undefined' && player) {
        if (!Array.isArray(player.ownedSkins)) player.ownedSkins = Array.from(owned);
        if (!player.ownedSkins.includes(id)) player.ownedSkins.push(id);
      }
    }

    try {
      if (typeof applyEquippedSkin === 'function') {
        applyEquippedSkin(found.id, true);
      } else if (typeof currentSkin !== 'undefined') {
        currentSkin = found;
      }
      window.previewSkin = { ...found };
      if (typeof renderLobbySkins === 'function') renderLobbySkins();
    } catch (e) {
      console.warn('Falha ao equipar skin:', e);
    }

    drawShopFittingStage();
    renderSkinShopModal();
  };

  window.setShopCategoryTab = function () {
    renderSkinShopModal();
  };

  window.setShopSectionTab = function (section) {
    activeShopSection = section === 'mine' ? 'mine' : 'shop';
    renderSkinShopModal();
  };

  window.toggleShopInventorySection = function () {
    activeShopSection = activeShopSection === 'mine' ? 'shop' : 'mine';
    renderSkinShopModal();
  };

  function renderSkinShopModal() {
    const grid = document.getElementById('shop-skins-grid');
    if (!grid) return;

    const catalog = getSkinCatalog();
    const owned = getOwnedSkinIds();
    const active = getCurrentSkinObj();
    const preview = ensurePreviewState(false);

    const shopTab = document.getElementById('tab-shop-catalog');
    const mineTab = document.getElementById('tab-shop-mine');
    if (shopTab) shopTab.classList.toggle('active', activeShopSection === 'shop');
    if (mineTab) mineTab.classList.toggle('active', activeShopSection === 'mine');

    const items = activeShopSection === 'mine'
      ? catalog.filter(item => owned.has(item.id) || item.unlocked)
      : catalog;

    const title = document.getElementById('shop-grid-section-title');
    const count = document.getElementById('shop-my-skins-count');
    if (title) {
      title.textContent = activeShopSection === 'mine' ? 'Meu Inventário · Skins' : 'Catálogo de Skins';
    }
    if (count) count.textContent = `${owned.size}/${catalog.length} Skins`;

    if (!items.length) {
      grid.innerHTML = `<div class="shop-empty-state">${
        activeShopSection === 'mine'
          ? 'Você ainda não possui skins neste inventário.'
          : 'Nenhuma skin disponível no momento.'
      }</div>`;
      drawShopFittingStage();
      return;
    }

    grid.innerHTML = items.map((skin) => {
      const equipped = Boolean(active && active.id === skin.id);
      const isPreview = Boolean(preview && preview.id === skin.id);
      const isOwned = Boolean(owned.has(skin.id) || skin.unlocked);
      const price = (typeof SHOP_ITEM_META !== 'undefined' && SHOP_ITEM_META[skin.id] && SHOP_ITEM_META[skin.id].price) || 0;
      const label = isOwned
        ? (equipped ? 'EQUIPADA' : 'OBTIDA')
        : (price === 0 ? 'GRÁTIS' : `${price} VITÓRIA${price > 1 ? 'S' : ''}`);

      return `<div class="shop-skin-item ${equipped ? 'equipped' : ''} ${isPreview ? 'previewing' : ''}" data-shop-skin="${safeEscapeText(skin.id)}">
        <div class="shop-skin-top"><span class="shop-skin-price">${label}</span></div>
        <canvas class="shop-skin-avatar" data-skin-id="${safeEscapeText(skin.id)}" width="96" height="96"></canvas>
        <div class="shop-skin-name">${safeEscapeText(skin.name || 'Skin')}</div>
        <button type="button" class="shop-skin-action-btn ${equipped ? 'equipped' : 'equip'}" data-equip-skin="${safeEscapeText(skin.id)}" ${equipped ? 'disabled' : ''}>${equipped ? 'Equipado' : (isOwned ? 'Equipar' : 'Desbloquear')}</button>
      </div>`;
    }).join('');

    grid.querySelectorAll('.shop-skin-avatar').forEach((sCanvas, idx) => {
      const skin = catalog.find(item => String(item.id) === String(sCanvas.dataset.skinId));
      if (!skin) return;
      try {
        if (typeof drawIsolatedShopItem === 'function') {
          drawIsolatedShopItem(sCanvas, skin, idx);
        } else if (typeof drawAvatarPortrait === 'function') {
          drawAvatarPortrait(sCanvas, skin, false, idx);
        }
      } catch (e) {}
    });

    drawShopFittingStage();
  }

  window.renderSkinShopModal = renderSkinShopModal;

  window.openSkinShopModal = function () {
    const backdrop = document.getElementById('skin-shop-modal-backdrop');
    ensurePreviewState(true);
    renderSkinShopModal();
    if (backdrop) backdrop.classList.add('open');
  };
})();
