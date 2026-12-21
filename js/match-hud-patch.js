/* ================= PATCH HUD PARTIDA: CHAT, BANNER & CONTROLES (5S CD) ================= */
(function () {
  const PATCH_STYLE_ID = 'eldash-match-hud-patch-style';
  const CONTROLS_ID = 'eldash-match-touch-controls';
  const COOLDOWN_SEC = 5.0;

  const state = {
    leftHeld: false,
    rightHeld: false,
    dashCd: 0,
    jumpCd: 0,
    lastTick: performance.now(),
    bound: false
  };

  function injectStyles() {
    if (document.getElementById(PATCH_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = PATCH_STYLE_ID;
    style.textContent = `
      /* 1. Esconde o painel central com o nome do mapa durante a partida */
      .match-map-banner,
      .arena-banner,
      .round-banner,
      #match-banner,
      #arena-title-banner,
      [data-match-banner="true"] {
        display: none !important;
      }

      /* 2. Reposiciona o chat para baixo do painel do jogador */
      .eldash-chat-under-hud {
        position: fixed !important;
        left: 16px !important;
        top: var(--eldash-chat-top, 212px) !important;
        bottom: auto !important;
        right: auto !important;
        width: min(320px, calc(100vw - 32px)) !important;
        max-height: 210px !important;
        z-index: 45 !important;
      }

      /* 3. Controles inferiores: andar (esquerda) e dash/pulo com 5s CD (direita) */
      #${CONTROLS_ID} {
        position: fixed;
        inset: auto 18px 18px 18px;
        display: none;
        justify-content: space-between;
        align-items: flex-end;
        pointer-events: none;
        z-index: 55;
        user-select: none;
        -webkit-user-select: none;
      }
      body.in-match #${CONTROLS_ID},
      .match-active #${CONTROLS_ID} {
        display: flex;
      }
      .eldash-pad-group {
        display: flex;
        gap: 10px;
        pointer-events: auto;
      }
      .eldash-ctrl-btn {
        position: relative;
        overflow: hidden;
        min-width: 72px;
        height: 58px;
        padding: 0 14px;
        border-radius: 14px;
        border: 1px solid rgba(125, 211, 252, 0.45);
        background: rgba(9, 21, 44, 0.88);
        color: #f8fafc;
        font-weight: 800;
        font-size: 13px;
        letter-spacing: 0.03em;
        cursor: pointer;
        touch-action: none;
        backdrop-filter: blur(6px);
        box-shadow: 0 10px 24px rgba(2, 6, 23, 0.45);
      }
      .eldash-ctrl-btn.action-dash {
        border-color: rgba(250, 204, 21, 0.65);
        color: #fef08a;
      }
      .eldash-ctrl-btn.action-jump {
        border-color: rgba(56, 189, 248, 0.75);
        color: #bae6fd;
      }
      .eldash-ctrl-btn.on-cooldown {
        opacity: 0.72;
        cursor: not-allowed;
      }
      .eldash-cd-fill {
        position: absolute;
        inset: 0 auto 0 0;
        width: 0%;
        background: rgba(15, 23, 42, 0.72);
        pointer-events: none;
      }
      .eldash-cd-label {
        position: relative;
        z-index: 2;
        display: flex;
        flex-direction: column;
        align-items: center;
        line-height: 1.15;
      }
      .eldash-cd-sub {
        font-size: 10px;
        color: #fde047;
        margin-top: 2px;
      }
    `;
    document.head.appendChild(style);
  }

  function isMatchActive() {
    if (typeof gameMode !== 'undefined' && gameMode === 'match') return true;
    const backdrop = document.getElementById('lobby-showcase-ui');
    const matchHud = document.querySelector('.match-hud, #match-hud, .hud-player-card');
    return Boolean(matchHud && (!backdrop || getComputedStyle(backdrop).display === 'none'));
  }

  function hideCenterMapBanner() {
    const candidates = document.querySelectorAll('div, section, header');
    for (const el of candidates) {
      if (el.id === CONTROLS_ID || el.closest(`#${CONTROLS_ID}`)) continue;
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      const rect = el.getBoundingClientRect();
      const isCenteredTop =
        rect.width > 160 &&
        rect.width < window.innerWidth * 0.65 &&
        rect.height > 36 &&
        rect.height < 140 &&
        Math.abs((rect.left + rect.width * 0.5) - window.innerWidth * 0.5) < 160 &&
        rect.top < window.innerHeight * 0.48;

      if (isCenteredTop && /rounds?\s*[•·—-]/i.test(text) && /sala\s*"/i.test(text)) {
        el.style.setProperty('display', 'none', 'important');
      }
    }
  }

  function findChatContainer() {
    const explicit = document.querySelector('#room-chat, #match-chat, .room-chat, .chat-panel, [data-chat-panel]');
    if (explicit) return explicit;
    const boxes = document.querySelectorAll('aside, section, div');
    for (const el of boxes) {
      if (el.children.length > 8) continue;
      const title = (el.textContent || '').trim();
      if (title.startsWith('Chat da Sala') && el.offsetHeight > 90 && el.offsetHeight < 360) {
        return el;
      }
    }
    return null;
  }

  function findPlayerHudCard() {
    return document.querySelector('.player-hud, .hud-left, #player-hud, [data-player-hud]') || null;
  }

  function positionChatUnderPlayerHud() {
    const chat = findChatContainer();
    if (!chat) return;
    chat.classList.add('eldash-chat-under-hud');

    const hud = findPlayerHudCard();
    if (hud) {
      const rect = hud.getBoundingClientRect();
      if (rect.height > 0) {
        const topPx = Math.round(rect.bottom + 10);
        document.documentElement.style.setProperty('--eldash-chat-top', `${topPx}px`);
      }
    }
  }

  function setMoveKey(dir, pressed) {
    if (dir === 'left') state.leftHeld = pressed;
    if (dir === 'right') state.rightHeld = pressed;

    try {
      if (typeof keys !== 'undefined' && keys) {
        if (dir === 'left') {
          keys.ArrowLeft = pressed;
          keys.KeyA = pressed;
          keys.a = pressed;
        } else {
          keys.ArrowRight = pressed;
          keys.KeyD = pressed;
          keys.d = pressed;
        }
      }
      if (typeof inputState !== 'undefined' && inputState) {
        if (dir === 'left') inputState.left = pressed;
        if (dir === 'right') inputState.right = pressed;
      }
      if (typeof player !== 'undefined' && player) {
        if (pressed) player.facing = dir === 'left' ? -1 : 1;
      }
    } catch (e) {}
  }

  function triggerDashWithCooldown() {
    if (state.dashCd > 0) return;
    state.dashCd = COOLDOWN_SEC;

    try {
      if (typeof triggerDash === 'function') {
        triggerDash();
      } else if (typeof performDash === 'function') {
        performDash();
      } else if (typeof player !== 'undefined' && player) {
        const dir = state.leftHeld ? -1 : (state.rightHeld ? 1 : (player.facing || 1));
        player.facing = dir;
        player.vx = dir * 760;
        player.dashTimer = 0.18;
      }
    } catch (e) {}
  }

  function triggerJumpWithCooldown() {
    if (state.jumpCd > 0) return;
    state.jumpCd = COOLDOWN_SEC;

    try {
      if (typeof triggerJump === 'function') {
        triggerJump();
      } else if (typeof performJump === 'function') {
        performJump();
      } else if (typeof player !== 'undefined' && player) {
        player.vy = -660;
        player.onGround = false;
      }
    } catch (e) {}
  }

  function ensureControlsDom() {
    if (document.getElementById(CONTROLS_ID)) return;
    const wrap = document.createElement('div');
    wrap.id = CONTROLS_ID;
    wrap.innerHTML = `
      <div class="eldash-pad-group">
        <button type="button" class="eldash-ctrl-btn" id="btn-move-left" aria-label="Andar para a esquerda">
          <span class="eldash-cd-label">◀ Esq</span>
        </button>
        <button type="button" class="eldash-ctrl-btn" id="btn-move-right" aria-label="Andar para a direita">
          <span class="eldash-cd-label">Dir ▶</span>
        </button>
      </div>
      <div class="eldash-pad-group">
        <button type="button" class="eldash-ctrl-btn action-dash" id="btn-match-dash" aria-label="Dash">
          <span class="eldash-cd-fill" id="cd-fill-dash"></span>
          <span class="eldash-cd-label">DASH<span class="eldash-cd-sub" id="cd-label-dash">Pronto</span></span>
        </button>
        <button type="button" class="eldash-ctrl-btn action-jump" id="btn-match-jump" aria-label="Pulo">
          <span class="eldash-cd-fill" id="cd-fill-jump"></span>
          <span class="eldash-cd-label">PULO<span class="eldash-cd-sub" id="cd-label-jump">Pronto</span></span>
        </button>
      </div>
    `;
    document.body.appendChild(wrap);
  }

  function bindControls() {
    if (state.bound) return;
    state.bound = true;

    const bindHold = (id, dir) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      const down = e => { e.preventDefault(); setMoveKey(dir, true); };
      const up = e => { e.preventDefault(); setMoveKey(dir, false); };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('pointerleave', up);
    };

    bindHold('btn-move-left', 'left');
    bindHold('btn-move-right', 'right');

    const dashBtn = document.getElementById('btn-match-dash');
    const jumpBtn = document.getElementById('btn-match-jump');
    if (dashBtn) dashBtn.addEventListener('pointerdown', e => { e.preventDefault(); triggerDashWithCooldown(); });
    if (jumpBtn) jumpBtn.addEventListener('pointerdown', e => { e.preventDefault(); triggerJumpWithCooldown(); });
  }

  function updateCooldownUi(id, fillId, labelId, remaining) {
    const btn = document.getElementById(id);
    const fill = document.getElementById(fillId);
    const label = document.getElementById(labelId);
    if (!btn || !fill || !label) return;

    const active = remaining > 0;
    btn.classList.toggle('on-cooldown', active);
    btn.disabled = active;
    const pct = active ? Math.min(100, (remaining / COOLDOWN_SEC) * 100) : 0;
    fill.style.width = `${pct}%`;
    label.textContent = active ? `${remaining.toFixed(1)}s` : 'Pronto';
  }

  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - state.lastTick) / 1000));
    state.lastTick = now;

    if (state.dashCd > 0) state.dashCd = Math.max(0, state.dashCd - dt);
    if (state.jumpCd > 0) state.jumpCd = Math.max(0, state.jumpCd - dt);

    const inMatch = isMatchActive();
    document.body.classList.toggle('in-match', inMatch);

    if (inMatch) {
      hideCenterMapBanner();
      positionChatUnderPlayerHud();
      if (state.leftHeld) setMoveKey('left', true);
      if (state.rightHeld) setMoveKey('right', true);
    }

    updateCooldownUi('btn-match-dash', 'cd-fill-dash', 'cd-label-dash', state.dashCd);
    updateCooldownUi('btn-match-jump', 'cd-fill-jump', 'cd-label-jump', state.jumpCd);

    requestAnimationFrame(tick);
  }

  function init() {
    injectStyles();
    ensureControlsDom();
    bindControls();
    hideCenterMapBanner();
    positionChatUnderPlayerHud();
    requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();