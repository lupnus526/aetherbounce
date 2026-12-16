(() => {
  'use strict';

  const DEFAULT_WS_URL = (() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const customWs = params.get('ws');
      if (customWs && customWs.trim()) return customWs.trim();
    } catch (_) {}

    const isLocal =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (isLocal && window.location.port !== '3000' && !window.location.port) {
      return 'ws://localhost:8080';
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}`;
  })();

  const API_BASE_URL = (() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const customApi = params.get('api');
      if (customApi && customApi.trim()) return customApi.trim().replace(/\/+$/, '');
    } catch (_) {}
    return '';
  })();

  const STORAGE_KEYS = {
    token: 'eldash_auth_token_v1',
    player: 'eldash_player_cache_v1',
    sound: 'eldash_sound_v1',
    forceLandscape: 'eldash_force_landscape_v1'
  };

  const FALLBACK_SKINS = [
    {
      id: 'cyan_rat',
      name: 'Aether Ciano',
      category: 'skins',
      price: 0,
      body: '#22d3ee',
      belly: '#cffafe',
      ear: '#0891b2',
      hat: '#0284c7',
      accent: '#67e8f9'
    },
    {
      id: 'sakura_rat',
      name: 'Sakura Ronin',
      category: 'skins',
      price: 150,
      body: '#f472b6',
      belly: '#fce7f3',
      ear: '#db2777',
      hat: '#be185d',
      accent: '#fbcfe8'
    },
    {
      id: 'amber_rat',
      name: 'Ouro Solar',
      category: 'skins',
      price: 200,
      body: '#fbbf24',
      belly: '#fef3c7',
      ear: '#d97706',
      hat: '#b45309',
      accent: '#fde68a'
    },
    {
      id: 'mint_rat',
      name: 'Jade da Floresta',
      category: 'skins',
      price: 200,
      body: '#34d399',
      belly: '#d1fae5',
      ear: '#059669',
      hat: '#047857',
      accent: '#a7f3d0'
    },
    {
      id: 'violet_rat',
      name: 'Sombra Violeta',
      category: 'skins',
      price: 300,
      body: '#a78bfa',
      belly: '#ede9fe',
      ear: '#7c3aed',
      hat: '#6d28d9',
      accent: '#ddd6fe'
    },
    {
      id: 'crimson_rat',
      name: 'Chama Escarlate',
      category: 'skins',
      price: 350,
      body: '#f87171',
      belly: '#fee2e2',
      ear: '#dc2626',
      hat: '#b91c1c',
      accent: '#fecaca'
    }
  ];

  const MAPS = [
    {
      id: 'forest',
      name: 'Fenda da Floresta',
      hardcore: false,
      gravityMult: 1,
      bgTop: '#071b26',
      bgBottom: '#0f3d3e',
      platformFill: '#14532d',
      platformStroke: '#4ade80',
      oneWayFill: '#1e3a5f',
      oneWayStroke: '#38bdf8',
      spawnA: { x: 220, y: 420 },
      spawnB: { x: 780, y: 420 },
      platforms: [
        { x: 60, y: 520, w: 880, h: 36, oneWay: false },
        { x: 150, y: 410, w: 220, h: 16, oneWay: true },
        { x: 630, y: 410, w: 220, h: 16, oneWay: true },
        { x: 370, y: 300, w: 260, h: 16, oneWay: true }
      ]
    },
    {
      id: 'sky_ruins',
      name: 'Ruínas Celestes',
      hardcore: false,
      gravityMult: 1,
      bgTop: '#0b132b',
      bgBottom: '#1c2541',
      platformFill: '#334155',
      platformStroke: '#94a3b8',
      oneWayFill: '#1e40af',
      oneWayStroke: '#60a5fa',
      spawnA: { x: 200, y: 430 },
      spawnB: { x: 800, y: 430 },
      platforms: [
        { x: 80, y: 525, w: 840, h: 32, oneWay: false },
        { x: 120, y: 395, w: 190, h: 16, oneWay: true },
        { x: 405, y: 335, w: 190, h: 16, oneWay: true },
        { x: 690, y: 395, w: 190, h: 16, oneWay: true }
      ]
    },
    {
      id: 'neon_grid',
      name: 'Grade Neon',
      hardcore: false,
      gravityMult: 1,
      bgTop: '#09091a',
      bgBottom: '#191338',
      platformFill: '#1e1b4b',
      platformStroke: '#22d3ee',
      oneWayFill: '#312e81',
      oneWayStroke: '#e879f9',
      spawnA: { x: 210, y: 420 },
      spawnB: { x: 790, y: 420 },
      platforms: [
        { x: 70, y: 520, w: 860, h: 34, oneWay: false },
        { x: 220, y: 400, w: 170, h: 14, oneWay: true },
        { x: 610, y: 400, w: 170, h: 14, oneWay: true },
        { x: 350, y: 275, w: 300, h: 14, oneWay: true }
      ]
    },
    {
      id: 'void_spire',
      name: 'Pináculo do Vazio',
      hardcore: false,
      gravityMult: 1,
      bgTop: '#090514',
      bgBottom: '#240b36',
      platformFill: '#2e1065',
      platformStroke: '#c084fc',
      oneWayFill: '#3b0764',
      oneWayStroke: '#f472b6',
      spawnA: { x: 220, y: 430 },
      spawnB: { x: 780, y: 430 },
      platforms: [
        { x: 100, y: 525, w: 800, h: 32, oneWay: false },
        { x: 410, y: 420, w: 180, h: 16, oneWay: true },
        { x: 160, y: 320, w: 180, h: 16, oneWay: true },
        { x: 660, y: 320, w: 180, h: 16, oneWay: true }
      ]
    },
    {
      id: 'abyss_core',
      name: 'Núcleo Abissal',
      hardcore: true,
      gravityMult: 1.22,
      bgTop: '#12060c',
      bgBottom: '#2b0918',
      platformFill: '#3f0d22',
      platformStroke: '#fb7185',
      oneWayFill: '#4c1d95',
      oneWayStroke: '#f43f5e',
      spawnA: { x: 200, y: 430 },
      spawnB: { x: 800, y: 430 },
      platforms: [
        { x: 70, y: 525, w: 860, h: 34, oneWay: false },
        { x: 170, y: 390, w: 180, h: 16, oneWay: true },
        { x: 650, y: 390, w: 180, h: 16, oneWay: true },
        { x: 390, y: 270, w: 220, h: 16, oneWay: true }
      ]
    },
    {
      id: 'bamboo_sanctuary',
      name: 'Santuário do Bambu',
      hardcore: false,
      gravityMult: 1,
      bgTop: '#071a14',
      bgBottom: '#133829',
      platformFill: '#166534',
      platformStroke: '#86efac',
      oneWayFill: '#155e75',
      oneWayStroke: '#67e8f9',
      spawnA: { x: 210, y: 425 },
      spawnB: { x: 790, y: 425 },
      platforms: [
        { x: 60, y: 520, w: 880, h: 34, oneWay: false },
        { x: 140, y: 405, w: 210, h: 16, oneWay: true },
        { x: 650, y: 405, w: 210, h: 16, oneWay: true },
        { x: 360, y: 290, w: 280, h: 16, oneWay: true }
      ]
    },
    {
      id: 'solar_forge',
      name: 'Forja Solar',
      hardcore: true,
      gravityMult: 1.25,
      bgTop: '#1c0a00',
      bgBottom: '#431407',
      platformFill: '#7c2d12',
      platformStroke: '#fb923c',
      oneWayFill: '#78350f',
      oneWayStroke: '#facc15',
      spawnA: { x: 200, y: 430 },
      spawnB: { x: 800, y: 430 },
      platforms: [
        { x: 80, y: 525, w: 840, h: 34, oneWay: false },
        { x: 230, y: 400, w: 180, h: 16, oneWay: true },
        { x: 590, y: 400, w: 180, h: 16, oneWay: true },
        { x: 380, y: 280, w: 240, h: 16, oneWay: true }
      ]
    },
    {
      id: 'glacier_peak',
      name: 'Pico Glacial',
      hardcore: false,
      gravityMult: 1,
      bgTop: '#061626',
      bgBottom: '#0e3759',
      platformFill: '#1e3a8a',
      platformStroke: '#7dd3fc',
      oneWayFill: '#0369a1',
      oneWayStroke: '#bae6fd',
      spawnA: { x: 210, y: 425 },
      spawnB: { x: 790, y: 425 },
      platforms: [
        { x: 75, y: 520, w: 850, h: 34, oneWay: false },
        { x: 150, y: 400, w: 200, h: 16, oneWay: true },
        { x: 650, y: 400, w: 200, h: 16, oneWay: true },
        { x: 370, y: 285, w: 260, h: 16, oneWay: true }
      ]
    },
    {
      id: 'crimson_citadel',
      name: 'Cidadela Carmesim',
      hardcore: true,
      gravityMult: 1.28,
      bgTop: '#190509',
      bgBottom: '#3b0a14',
      platformFill: '#5c1120',
      platformStroke: '#f87171',
      oneWayFill: '#4c0519',
      oneWayStroke: '#fda4af',
      spawnA: { x: 200, y: 430 },
      spawnB: { x: 800, y: 430 },
      platforms: [
        { x: 70, y: 525, w: 860, h: 34, oneWay: false },
        { x: 180, y: 395, w: 180, h: 16, oneWay: true },
        { x: 640, y: 395, w: 180, h: 16, oneWay: true },
        { x: 380, y: 270, w: 240, h: 16, oneWay: true }
      ]
    },
    {
      id: 'starlight_bridge',
      name: 'Ponte Estelar',
      hardcore: false,
      gravityMult: 1,
      bgTop: '#070b1e',
      bgBottom: '#16214c',
      platformFill: '#1e293b',
      platformStroke: '#fde047',
      oneWayFill: '#312e81',
      oneWayStroke: '#a5b4fc',
      spawnA: { x: 210, y: 425 },
      spawnB: { x: 790, y: 425 },
      platforms: [
        { x: 70, y: 520, w: 860, h: 34, oneWay: false },
        { x: 160, y: 400, w: 200, h: 16, oneWay: true },
        { x: 640, y: 400, w: 200, h: 16, oneWay: true },
        { x: 375, y: 280, w: 250, h: 16, oneWay: true }
      ]
    }
  ];

  function getSkinsCatalog() {
    if (Array.isArray(window.SKINS) && window.SKINS.length > 0) {
      return window.SKINS;
    }
    return FALLBACK_SKINS;
  }

  function findSkinById(skinId) {
    const list = getSkinsCatalog();
    return list.find(s => s.id === skinId) || list[0] || FALLBACK_SKINS[0];
  }

  const state = {
    authMode: 'login',
    token: localStorage.getItem(STORAGE_KEYS.token) || '',
    authenticated: false,
    mySocketId: null,
    player: {
      id: null,
      username: 'Jogador',
      displayName: 'Jogador',
      skinId: 'cyan_rat',
      hasConicalHat: true,
      matchWins: 0,
      ownedSkins: ['cyan_rat']
    },
    soundEnabled: localStorage.getItem(STORAGE_KEYS.sound) !== 'false',
    ws: null,
    wsConnected: false,
    reconnectTimer: null,
    selectedMapIdx: 0,
    selectedRounds: 4,
    currentRoom: null,
    rooms: [],
    onlinePlayers: [],
    pendingInvite: null,
    mode: 'lobby',
    round: 1,
    scoreMe: 0,
    scoreRival: 0,
    bounces: 0,
    dashCharges: 2,
    dashCooldownTimer: 0,
    dashActiveTimer: 0,
    jumpCharges: 2,
    jumpCooldownTimer: 0,
    meEntity: {
      x: 520,
      y: 470,
      vx: 0,
      vy: 0,
      w: 36,
      h: 36,
      facing: 1,
      grounded: false,
      dropThroughTimer: 0,
      knockbackTimer: 0
    },
    rivalEntity: null,
    particles: [],
    keys: Object.create(null),
    touch: { left: false, right: false },
    chatCollapsed: false,
    lastFrameTime: performance.now(),
    lastStateSendTime: 0
  };

  let audioCtx = null;
  function playTone(freq = 440, duration = 0.08, type = 'sine', gainVal = 0.06) {
    if (!state.soundEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {}
  }

  function $(id) {
    return document.getElementById(id);
  }

  function setAuthFeedback(msg, isError = false) {
    const el = $('auth-feedback');
    if (!el) return;
    el.textContent = msg || '';
    el.style.color = isError ? '#f87171' : '#86efac';
  }

  function updateRotateOverlay() {
    const overlay = $('rotate-overlay');
    if (!overlay) return;
    const forced = localStorage.getItem(STORAGE_KEYS.forceLandscape) === '1';
    const isPortrait = window.innerHeight > window.innerWidth && window.innerWidth <= 900;
    overlay.style.display = state.authenticated && isPortrait && !forced ? 'flex' : 'none';
  }

  function syncScreenVisibility() {
    const startScreen = $('start-screen');
    const lobbyUi = $('lobby-showcase-ui');
    const hudLeft = $('hud-top-left');
    const hudRight = $('hud-top-right');
    const banner = $('duel-banner');
    const touchLeft = $('touch-left');
    const touchRight = $('touch-right');
    const chatDock = $('chat-dock');

    if (!state.authenticated) {
      if (startScreen) startScreen.style.display = 'flex';
      if (lobbyUi) lobbyUi.style.display = 'none';
      if (hudLeft) hudLeft.style.display = 'none';
      if (hudRight) hudRight.style.display = 'none';
      if (banner) banner.style.display = 'none';
      if (touchLeft) touchLeft.style.display = 'none';
      if (touchRight) touchRight.style.display = 'none';
      if (chatDock) chatDock.style.display = 'none';
      updateRotateOverlay();
      return;
    }

    if (startScreen) startScreen.style.display = 'none';
    if (chatDock) chatDock.style.display = 'flex';

    const inMatch = state.mode === 'match';
    if (lobbyUi) lobbyUi.style.display = inMatch ? 'none' : 'flex';
    if (hudLeft) hudLeft.style.display = inMatch ? 'block' : 'none';
    if (hudRight) hudRight.style.display = inMatch ? 'flex' : 'none';
    if (banner) banner.style.display = inMatch ? 'block' : 'none';

    const isMobileTouch =
      'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 900;
    if (touchLeft) touchLeft.style.display = inMatch && isMobileTouch ? 'flex' : 'none';
    if (touchRight) touchRight.style.display = inMatch && isMobileTouch ? 'flex' : 'none';

    updateRotateOverlay();
  }

  function drawRatCharacter(ctx, w, h, opts = {}) {
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);

    const skin = findSkinById(opts.skinId || state.player.skinId);
    const hasHat = opts.hasConicalHat !== undefined ? Boolean(opts.hasConicalHat) : Boolean(state.player.hasConicalHat);
    const facing = opts.facing === -1 ? -1 : 1;
    const angleDeg = Number(opts.angleDeg) || 0;

    ctx.save();
    ctx.translate(w / 2, h / 2);
    if (angleDeg) ctx.rotate((angleDeg * Math.PI) / 180);
    ctx.scale(facing, 1);

    const scale = Math.min(w, h) / 120;
    ctx.scale(scale, scale);

    // Cauda
    ctx.strokeStyle = skin.ear || '#0891b2';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, 16);
    ctx.quadraticCurveTo(-40, 8, -36, -12);
    ctx.stroke();

    // Corpo
    ctx.fillStyle = skin.body || '#22d3ee';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 8, 24, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Barriga
    ctx.fillStyle = skin.belly || '#cffafe';
    ctx.beginPath();
    ctx.ellipse(4, 11, 13, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Orelhas
    ctx.fillStyle = skin.ear || '#0891b2';
    ctx.beginPath();
    ctx.arc(-8, -14, 9, 0, Math.PI * 2);
    ctx.arc(10, -14, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Olhos
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(6, -2, 3.2, 0, Math.PI * 2);
    ctx.arc(17, -2, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(7, -3.2, 1.2, 0, Math.PI * 2);
    ctx.arc(18, -3.2, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Chapéu Cônico (Conical Hat)
    if (hasHat) {
      ctx.fillStyle = skin.hat || '#eab308';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(4, -44);
      ctx.lineTo(-28, -17);
      ctx.lineTo(36, -17);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function renderAllAvatars() {
    const skin = findSkinById(state.player.skinId);
    const hatText = state.player.hasConicalHat ? 'Conical Hat Equipado' : 'Sem Conical Hat';
    const currentMap = MAPS[state.selectedMapIdx] || MAPS[0];

    const topAvatar = $('lobby-top-avatar');
    if (topAvatar) {
      drawRatCharacter(topAvatar.getContext('2d'), topAvatar.width, topAvatar.height, {
        skinId: state.player.skinId,
        hasConicalHat: state.player.hasConicalHat
      });
    }

    const heroCanvas = $('hero-preview-canvas');
    if (heroCanvas) {
      drawRatCharacter(heroCanvas.getContext('2d'), heroCanvas.width, heroCanvas.height, {
        skinId: state.player.skinId,
        hasConicalHat: state.player.hasConicalHat
      });
    }

    const pAvatar = $('ui-player-avatar');
    if (pAvatar) {
      drawRatCharacter(pAvatar.getContext('2d'), pAvatar.width, pAvatar.height, {
        skinId: state.player.skinId,
        hasConicalHat: state.player.hasConicalHat
      });
    }

    const rAvatar = $('ui-rival-avatar');
    if (rAvatar) {
      if (state.rivalEntity) {
        drawRatCharacter(rAvatar.getContext('2d'), rAvatar.width, rAvatar.height, {
          skinId: state.rivalEntity.skinId || 'sakura_rat',
          hasConicalHat: state.rivalEntity.hasConicalHat !== false
        });
      } else {
        rAvatar.getContext('2d').clearRect(0, 0, rAvatar.width, rAvatar.height);
      }
    }

    if ($('lobby-name-input') && document.activeElement !== $('lobby-name-input')) {
      $('lobby-name-input').value = state.player.displayName;
    }
    if ($('hero-title-name')) $('hero-title-name').textContent = state.player.displayName;
    if ($('ui-player-name')) $('ui-player-name').textContent = state.player.displayName;
    if ($('hero-skin-label')) $('hero-skin-label').textContent = `${skin.name} • ${hatText}`;
    if ($('lobby-wins-chip')) $('lobby-wins-chip').textContent = `Vitórias: ${state.player.matchWins}`;
    if ($('lobby-skin-count')) $('lobby-skin-count').textContent = String(state.player.ownedSkins.length);

    const mapTag = `${currentMap.name} (${state.selectedRounds}R)`;
    if ($('lobby-room-summary')) $('lobby-room-summary').textContent = `Quarto • ${mapTag}`;
    if ($('lobby-selected-info')) {
      $('lobby-selected-info').textContent = `${currentMap.name} • ${state.selectedRounds}R`;
    }
    if ($('ui-room-cfg')) {
      $('ui-room-cfg').textContent = `${currentMap.name.split(' ')[0]} • ${state.selectedRounds}R`;
    }
    if ($('lobby-toggle-sound')) {
      $('lobby-toggle-sound').textContent = `Som: ${state.soundEnabled ? 'On' : 'Off'}`;
    }

    renderLobbyQuickSkins();
    if (typeof window.refreshEldashStoreUI === 'function') {
      window.refreshEldashStoreUI();
    }
  }

  function renderLobbyQuickSkins() {
    const grid = $('lobby-skin-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const skins = getSkinsCatalog();
    skins.forEach(skin => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lobby-skin-tile' + (state.player.skinId === skin.id ? ' active' : '');
      btn.title = skin.name;

      const c = document.createElement('canvas');
      c.width = 44;
      c.height = 44;
      drawRatCharacter(c.getContext('2d'), 44, 44, {
        skinId: skin.id,
        hasConicalHat: state.player.hasConicalHat
      });
      btn.appendChild(c);

      btn.addEventListener('click', () => {
        equipSkin(skin.id);
      });
      grid.appendChild(btn);
    });
  }

  async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    if (state.token && !headers.Authorization) {
      headers.Authorization = `Bearer ${state.token}`;
    }
    const resp = await fetch(url, Object.assign({}, options, { headers }));
    let data = {};
    try {
      data = await resp.json();
    } catch (_) {}
    if (!resp.ok) {
      throw new Error(data.error || `Erro HTTP ${resp.status}`);
    }
    return data;
  }

  function applyAuthenticatedPlayer(payload, token) {
    if (token) {
      state.token = token;
      localStorage.setItem(STORAGE_KEYS.token, token);
    }
    const p = payload || {};
    const username = String(p.username || p.displayName || 'Jogador').trim().slice(0, 16) || 'Jogador';
    const skinId = findSkinById(p.skinId).id;
    const owned = new Set(['cyan_rat', skinId]);
    if (Array.isArray(p.ownedSkins)) {
      p.ownedSkins.forEach(id => owned.add(id));
    }

    state.player = {
      id: p.id ?? state.player.id,
      username,
      displayName: username,
      skinId,
      hasConicalHat: p.hasConicalHat !== undefined ? Boolean(p.hasConicalHat) : true,
      matchWins: Math.max(0, Number(p.matchWins) || 0),
      ownedSkins: Array.from(owned)
    };
    state.authenticated = true;
    localStorage.setItem(STORAGE_KEYS.player, JSON.stringify(state.player));

    syncScreenVisibility();
    renderAllAvatars();
    sendHelloToServer();
  }

  function clearSessionAndLogout(reasonMsg) {
    state.authenticated = false;
    state.token = '';
    state.mode = 'lobby';
    state.currentRoom = null;
    state.rivalEntity = null;
    localStorage.removeItem(STORAGE_KEYS.token);
    localStorage.removeItem(STORAGE_KEYS.player);

    syncScreenVisibility();
    if (reasonMsg) {
      setAuthFeedback(reasonMsg, true);
    }
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    const userInput = $('start-name-input');
    const passInput = $('start-pass-input');
    const btn = $('btn-play-start');

    const username = (userInput ? userInput.value : '').trim();
    const password = passInput ? passInput.value : '';

    if (!username) {
      setAuthFeedback('Digite seu usuário ou nickname.', true);
      return;
    }
    if (!password || password.length < 4) {
      setAuthFeedback('Digite uma senha com pelo menos 4 caracteres.', true);
      return;
    }

    if (btn) btn.disabled = true;
    setAuthFeedback(state.authMode === 'register' ? 'Criando conta...' : 'Entrando...', false);

    try {
      const route = state.authMode === 'register' ? '/api/register' : '/api/login';
      const data = await apiRequest(route, {
        method: 'POST',
        body: JSON.stringify({ username, password })
      });
      applyAuthenticatedPlayer(data.player, data.token);
      setAuthFeedback('');
      playTone(660, 0.1, 'triangle', 0.08);
    } catch (err) {
      setAuthFeedback(err.message || 'Falha na autenticação.', true);
      playTone(220, 0.14, 'sawtooth', 0.06);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function persistProgress() {
    localStorage.setItem(STORAGE_KEYS.player, JSON.stringify(state.player));
    renderAllAvatars();

    const payload = {
      skinId: state.player.skinId,
      hasConicalHat: Boolean(state.player.hasConicalHat),
      matchWins: Number(state.player.matchWins) || 0
    };

    if (state.wsConnected && state.ws && state.ws.readyState === WebSocket.OPEN) {
      state.ws.send(
        JSON.stringify({
          type: 'saveProgress',
          token: state.token || undefined,
          ...payload
        })
      );
    }

    if (state.token) {
      try {
        await apiRequest('/api/progress', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      } catch (_) {}
    }
  }

  function equipSkin(skinId) {
    const skin = findSkinById(skinId);
    state.player.skinId = skin.id;
    if (!state.player.ownedSkins.includes(skin.id)) {
      state.player.ownedSkins.push(skin.id);
    }
    persistProgress();
    sendHelloToServer();
    playTone(580, 0.07, 'sine', 0.06);
  }

  function unlockAndEquipSkin(skinId) {
    const skin = findSkinById(skinId);
    if (!state.player.ownedSkins.includes(skin.id)) {
      state.player.ownedSkins.push(skin.id);
    }
    state.player.skinId = skin.id;
    persistProgress();
    sendHelloToServer();
    playTone(720, 0.09, 'triangle', 0.08);
  }

  function setConicalHat(enabled) {
    state.player.hasConicalHat = Boolean(enabled);
    persistProgress();
    sendHelloToServer();
    playTone(state.player.hasConicalHat ? 640 : 420, 0.06, 'sine', 0.05);
  }

  function setChatStatus(text, isOnline = false) {
    const el = $('ui-chat-status');
    if (!el) return;
    el.textContent = text;
    el.style.color = isOnline ? '#4ade80' : '#f87171';
  }

  function appendChatMessage(sender, text) {
    const box = $('chat-messages');
    if (!box) return;
    const row = document.createElement('div');
    row.className = 'chat-msg';
    const who = document.createElement('b');
    who.textContent = `${sender}: `;
    const body = document.createElement('span');
    body.textContent = text;
    row.appendChild(who);
    row.appendChild(body);
    box.appendChild(row);
    box.scrollTop = box.scrollHeight;
  }

  function sendHelloToServer() {
    if (!state.wsConnected || !state.ws || state.ws.readyState !== WebSocket.OPEN) return;
    state.ws.send(
      JSON.stringify({
        type: 'hello',
        token: state.token || undefined,
        name: state.player.displayName,
        skinId: state.player.skinId,
        hasConicalHat: Boolean(state.player.hasConicalHat),
        matchWins: Number(state.player.matchWins) || 0
      })
    );
  }

  function connectWebSocket() {
    if (state.reconnectTimer) {
      clearTimeout(state.reconnectTimer);
      state.reconnectTimer = null;
    }

    if (state.ws && (state.ws.readyState === WebSocket.OPEN || state.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    setChatStatus('Conectando...', false);

    let ws;
    try {
      ws = new WebSocket(DEFAULT_WS_URL);
    } catch (_) {
      scheduleReconnect();
      return;
    }

    state.ws = ws;

    ws.addEventListener('open', () => {
      state.wsConnected = true;
      setChatStatus('Online', true);
      if (state.authenticated && $('auth-feedback')) {
        setAuthFeedback('');
      }
      sendHelloToServer();
    });

    ws.addEventListener('message', event => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch (_) {
        return;
      }
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'welcome') {
        state.mySocketId = msg.id || null;
        if (Array.isArray(msg.rooms)) state.rooms = msg.rooms;
        if (Array.isArray(msg.onlinePlayers)) state.onlinePlayers = msg.onlinePlayers;
        renderRoomsAndPlayers();
        renderRankingList();
      } else if (msg.type === 'presence') {
        if (Array.isArray(msg.rooms)) state.rooms = msg.rooms;
        if (Array.isArray(msg.onlinePlayers)) state.onlinePlayers = msg.onlinePlayers;
        if (state.currentRoom) {
          const updated = state.rooms.find(r => r.id === state.currentRoom.id);
          if (updated) state.currentRoom = updated;
        }
        renderRoomsAndPlayers();
        renderRankingList();
      } else if (msg.type === 'roomUpdated' || msg.type === 'rooms') {
        if (Array.isArray(msg.rooms)) state.rooms = msg.rooms;
        if (msg.room) {
          state.currentRoom = msg.room;
          if (typeof msg.room.mapIdx === 'number') {
            state.selectedMapIdx = Math.max(0, Math.min(MAPS.length - 1, msg.room.mapIdx));
          }
          if (typeof msg.room.rounds === 'number') {
            state.selectedRounds = Math.max(1, Math.min(8, msg.room.rounds));
          }
          renderAllAvatars();
        }
        renderRoomsAndPlayers();
      } else if (msg.type === 'kickedFromRoom') {
        state.currentRoom = null;
        state.mode = 'lobby';
        state.rivalEntity = null;
        syncScreenVisibility();
        renderRoomsAndPlayers();
        if (msg.reason) appendChatMessage('Sistema', msg.reason);
      } else if (msg.type === 'roomInvite') {
        state.pendingInvite = msg;
        showInviteToast(msg);
      } else if (msg.type === 'matchStart') {
        if (msg.room) {
          state.currentRoom = msg.room;
          if (typeof msg.room.mapIdx === 'number') {
            state.selectedMapIdx = Math.max(0, Math.min(MAPS.length - 1, msg.room.mapIdx));
          }
          if (typeof msg.room.rounds === 'number') {
            state.selectedRounds = Math.max(1, Math.min(8, msg.room.rounds));
          }
        }
        startMatchFromRoom();
      } else if (msg.type === 'peers') {
        handlePeersMessage(Array.isArray(msg.peers) ? msg.peers : []);
      } else if (msg.type === 'dashHit' || msg.type === 'doubleJumpHit') {
        handleIncomingKnockback(msg);
      } else if (msg.type === 'chat') {
        appendChatMessage(msg.sender || 'Jogador', msg.text || '');
      } else if (msg.type === 'force_logout') {
        clearSessionAndLogout(msg.reason || 'Sua conta foi conectada em outro dispositivo.');
      }
    });

    ws.addEventListener('close', () => {
      state.wsConnected = false;
      setChatStatus('Reconectando...', false);
      scheduleReconnect();
    });

    ws.addEventListener('error', () => {
      state.wsConnected = false;
      setChatStatus('Sem conexão', false);
    });
  }

  function scheduleReconnect() {
    if (state.reconnectTimer) return;
    state.reconnectTimer = setTimeout(() => {
      state.reconnectTimer = null;
      connectWebSocket();
    }, 2500);
  }

  function showInviteToast(invite) {
    const toast = $('invite-toast');
    if (!toast) return;
    if ($('invite-toast-title')) {
      $('invite-toast-title').textContent = `Convite de ${invite.fromName || 'Jogador'}`;
    }
    if ($('invite-toast-sub')) {
      const m = MAPS[invite.mapIdx] || MAPS[0];
      $('invite-toast-sub').textContent = `${invite.roomTitle || 'Sala'} • ${m.name} (${invite.rounds || 4}R)`;
    }
    toast.style.display = 'block';
    playTone(520, 0.12, 'triangle', 0.08);
  }

  function hideInviteToast() {
    const toast = $('invite-toast');
    if (toast) toast.style.display = 'none';
    state.pendingInvite = null;
  }

  function openModal(id) {
    const el = $(id);
    if (el) el.style.display = 'flex';
  }

  function closeModal(id) {
    const el = $(id);
    if (el) el.style.display = 'none';
  }

  function renderRankingList() {
    const container = $('ranking-list-container');
    if (!container) return;

    const mapByName = new Map();
    (state.onlinePlayers || []).forEach(p => {
      const key = String(p.name || 'Jogador').toLowerCase();
      mapByName.set(key, {
        name: p.name || 'Jogador',
        skinId: p.skinId || 'cyan_rat',
        hasConicalHat: p.hasConicalHat !== undefined ? Boolean(p.hasConicalHat) : true,
        matchWins: Number(p.matchWins) || 0,
        online: true
      });
    });

    const selfKey = String(state.player.displayName || 'Jogador').toLowerCase();
    mapByName.set(selfKey, {
      name: state.player.displayName,
      skinId: state.player.skinId,
      hasConicalHat: Boolean(state.player.hasConicalHat),
      matchWins: Number(state.player.matchWins) || 0,
      online: true
    });

    const list = Array.from(mapByName.values()).sort((a, b) => b.matchWins - a.matchWins);
    container.innerHTML = '';

    if (list.length === 0) {
      container.innerHTML = '<div style="color:#94a3b8;font-size:12px;">Nenhum jogador encontrado.</div>';
      return;
    }

    list.forEach((entry, idx) => {
      const row = document.createElement('div');
      row.className = 'ranking-row';

      const pos = document.createElement('span');
      pos.className = 'ranking-pos';
      pos.textContent = `#${idx + 1}`;

      const avatar = document.createElement('canvas');
      avatar.width = 40;
      avatar.height = 40;
      avatar.className = 'avatar-canvas';
      drawRatCharacter(avatar.getContext('2d'), 40, 40, {
        skinId: entry.skinId,
        hasConicalHat: entry.hasConicalHat
      });

      const info = document.createElement('div');
      info.className = 'ranking-info';
      const skinObj = findSkinById(entry.skinId);
      info.innerHTML = `<b>${escapeHtml(entry.name)}</b><span>${escapeHtml(skinObj.name)}${entry.hasConicalHat ? ' • Conical Hat' : ''}</span>`;

      const wins = document.createElement('span');
      wins.className = 'ranking-wins';
      wins.textContent = `${entry.matchWins} V`;

      row.appendChild(pos);
      row.appendChild(avatar);
      row.appendChild(info);
      row.appendChild(wins);
      container.appendChild(row);
    });
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderCreateRoomOptions() {
    const mapList = $('room-map-list');
    if (mapList) {
      mapList.innerHTML = '';
      MAPS.forEach((m, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'map-choice-btn' + (state.selectedMapIdx === idx ? ' active' : '');
        btn.textContent = m.hardcore ? `${m.name} [HARDCORE]` : m.name;
        btn.addEventListener('click', () => {
          state.selectedMapIdx = idx;
          renderCreateRoomOptions();
          renderAllAvatars();
        });
        mapList.appendChild(btn);
      });
    }

    const roundsRow = $('room-rounds-list');
    if (roundsRow) {
      roundsRow.innerHTML = '';
      for (let r = 1; r <= 8; r += 1) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'round-choice-btn' + (state.selectedRounds === r ? ' active' : '');
        btn.textContent = `${r}R`;
        btn.addEventListener('click', () => {
          state.selectedRounds = r;
          renderCreateRoomOptions();
          renderAllAvatars();
        });
        roundsRow.appendChild(btn);
      }
    }
  }

  function renderRoomsAndPlayers() {
    renderCreateRoomOptions();

    const stagingBox = $('panel-staging-room');
    const createBox = $('panel-create-room');
    const findTabActive = $('tab-find-room') && $('tab-find-room').classList.contains('active');
    const findBox = $('panel-find-room');

    if (state.currentRoom) {
      if (stagingBox) stagingBox.style.display = 'block';
      if (createBox) createBox.style.display = 'none';
      if (findBox) findBox.style.display = 'none';

      const r = state.currentRoom;
      const mapObj = MAPS[r.mapIdx] || MAPS[0];
      if ($('staging-room-title')) $('staging-room-title').textContent = r.title || 'Sala de Espera';
      if ($('staging-room-meta')) {
        $('staging-room-meta').textContent = `${mapObj.name} • ${r.rounds || 4} Rounds (${r.players || '1/2'})`;
      }

      const membersGrid = $('staging-members-grid');
      if (membersGrid) {
        membersGrid.innerHTML = '';
        const members = Array.isArray(r.members) ? r.members : [];
        for (let slot = 0; slot < 2; slot += 1) {
          const m = members[slot];
          const card = document.createElement('div');
          card.className = 'staging-member-card';
          if (m) {
            const av = document.createElement('canvas');
            av.width = 40;
            av.height = 40;
            av.className = 'avatar-canvas';
            drawRatCharacter(av.getContext('2d'), 40, 40, {
              skinId: m.skinId,
              hasConicalHat: m.hasConicalHat
            });
            const label = document.createElement('div');
            label.innerHTML = `<b>${escapeHtml(m.name)}</b><br><small>${m.id === r.hostId ? 'Anfitrião' : 'Desafiante'} • ${m.matchWins || 0} V</small>`;
            card.appendChild(av);
            card.appendChild(label);

            if (r.hostId === state.mySocketId && m.id !== state.mySocketId) {
              const kickBtn = document.createElement('button');
              kickBtn.type = 'button';
              kickBtn.className = 'ui-btn danger';
              kickBtn.textContent = 'Kick';
              kickBtn.addEventListener('click', () => {
                if (state.ws && state.ws.readyState === WebSocket.OPEN) {
                  state.ws.send(JSON.stringify({ type: 'kickPlayer', targetId: m.id }));
                }
              });
              card.appendChild(kickBtn);
            }
          } else {
            card.innerHTML = '<span style="color:#94a3b8;font-size:12px;">Aguardando jogador...</span>';
          }
          membersGrid.appendChild(card);
        }
      }

      const startMatchBtn = $('btn-start-staging-match');
      if (startMatchBtn) {
        const isHost = r.hostId === state.mySocketId;
        startMatchBtn.disabled = !isHost;
        startMatchBtn.textContent = isHost ? 'Iniciar Partida Agora' : 'Aguardando o anfitrião iniciar...';
      }

      const inviteList = $('staging-invite-list');
      if (inviteList) {
        inviteList.innerHTML = '';
        const others = (state.onlinePlayers || []).filter(p => p.id !== state.mySocketId);
        if (others.length === 0) {
          inviteList.innerHTML = '<div style="color:#94a3b8;font-size:11px;">Nenhum outro jogador online no momento.</div>';
        } else {
          others.forEach(p => {
            const item = document.createElement('div');
            item.className = 'online-player-row';
            item.innerHTML = `<span><b>${escapeHtml(p.name)}</b> <small>(${escapeHtml(p.status || 'online')})</small></span>`;
            const invBtn = document.createElement('button');
            invBtn.type = 'button';
            invBtn.className = 'ui-btn primary';
            invBtn.textContent = 'Convidar';
            invBtn.addEventListener('click', () => {
              if (state.ws && state.ws.readyState === WebSocket.OPEN) {
                state.ws.send(JSON.stringify({ type: 'invitePlayer', targetId: p.id }));
                invBtn.textContent = 'Enviado!';
                invBtn.disabled = true;
              }
            });
            item.appendChild(invBtn);
            inviteList.appendChild(item);
          });
        }
      }
    } else {
      if (stagingBox) stagingBox.style.display = 'none';
      if (findTabActive) {
        if (createBox) createBox.style.display = 'none';
        if (findBox) findBox.style.display = 'block';
      } else {
        if (createBox) createBox.style.display = 'block';
        if (findBox) findBox.style.display = 'none';
      }
    }

    const roomsListEl = $('public-rooms-list');
    if (roomsListEl) {
      const query = ($('room-search-input') ? $('room-search-input').value : '').trim().toLowerCase();
      const filtered = (state.rooms || []).filter(r => {
        if (!query) return true;
        const mapName = (MAPS[r.mapIdx] || MAPS[0]).name.toLowerCase();
        return (
          String(r.title || '').toLowerCase().includes(query) ||
          String(r.host || '').toLowerCase().includes(query) ||
          mapName.includes(query)
        );
      });

      roomsListEl.innerHTML = '';
      if (filtered.length === 0) {
        roomsListEl.innerHTML = '<div style="color:#94a3b8;font-size:12px;">Nenhuma sala disponível no momento.</div>';
      } else {
        filtered.forEach(r => {
          const mapObj = MAPS[r.mapIdx] || MAPS[0];
          const row = document.createElement('div');
          row.className = 'room-row';
          row.innerHTML = `
            <div>
              <b>${escapeHtml(r.title || 'Sala')}</b>
              <div style="font-size:11px;color:#94a3b8;">Host: ${escapeHtml(r.host || '-')} • ${escapeHtml(mapObj.name)} • ${r.rounds || 4}R (${escapeHtml(r.players || '1/2')})</div>
            </div>
          `;
          const joinBtn = document.createElement('button');
          joinBtn.type = 'button';
          joinBtn.className = 'ui-btn primary';
          joinBtn.textContent = 'Entrar';
          joinBtn.disabled = (r.playersCount || 0) >= 2;
          joinBtn.addEventListener('click', () => {
            if (state.ws && state.ws.readyState === WebSocket.OPEN) {
              state.ws.send(JSON.stringify({ type: 'joinRoom', roomId: r.id }));
            }
          });
          row.appendChild(joinBtn);
          roomsListEl.appendChild(row);
        });
      }
    }

    const findOnlineEl = $('find-online-players-list');
    if (findOnlineEl) {
      findOnlineEl.innerHTML = '';
      const list = state.onlinePlayers || [];
      if (list.length === 0) {
        findOnlineEl.innerHTML = '<div style="color:#94a3b8;font-size:11px;">Nenhum jogador online.</div>';
      } else {
        list.forEach(p => {
          const row = document.createElement('div');
          row.className = 'online-player-row';
          row.innerHTML = `<span><b>${escapeHtml(p.name)}</b> • ${p.matchWins || 0} V</span><small style="color:#94a3b8;">${escapeHtml(p.status || 'online')}</small>`;
          findOnlineEl.appendChild(row);
        });
      }
    }
  }

  function resetRoundPositions() {
    const mapObj = MAPS[state.selectedMapIdx] || MAPS[0];
    state.meEntity.x = mapObj.spawnA.x;
    state.meEntity.y = mapObj.spawnA.y;
    state.meEntity.vx = 0;
    state.meEntity.vy = 0;
    state.meEntity.facing = 1;
    state.meEntity.grounded = false;
    state.meEntity.dropThroughTimer = 0;
    state.meEntity.knockbackTimer = 0;
    state.bounces = 0;
  }

  function startMatchFromRoom() {
    closeModal('rooms-modal-backdrop');
    state.mode = 'match';
    state.round = 1;
    state.scoreMe = 0;
    state.scoreRival = 0;
    state.dashCharges = 2;
    state.dashCooldownTimer = 0;
    state.dashActiveTimer = 0;
    state.jumpCharges = 2;
    state.jumpCooldownTimer = 0;
    resetRoundPositions();
    syncScreenVisibility();
    updateBattleHud();
    showBanner(`Round 1 / ${state.selectedRounds}`, 'Boa sorte na arena!');
    playTone(587, 0.14, 'triangle', 0.08);
  }

  function returnToLobbyFromMatch() {
    state.mode = 'lobby';
    state.rivalEntity = null;
    if (state.currentRoom && state.ws && state.ws.readyState === WebSocket.OPEN) {
      state.ws.send(JSON.stringify({ type: 'leaveRoom' }));
    }
    state.currentRoom = null;
    syncScreenVisibility();
    renderAllAvatars();
  }

  function showBanner(title, sub) {
    if ($('banner-title')) $('banner-title').textContent = title || '';
    if ($('banner-sub')) $('banner-sub').textContent = sub || '';
  }

  function updateBattleHud() {
    if ($('ui-mode-badge')) $('ui-mode-badge').textContent = `Round ${state.round} / ${state.selectedRounds}`;
    if ($('ui-bounces')) $('ui-bounces').textContent = String(state.bounces);
    if ($('ui-score')) $('ui-score').textContent = `${state.scoreMe} - ${state.scoreRival}`;
    if ($('ui-match-wins')) $('ui-match-wins').textContent = String(state.player.matchWins);

    const dashReady = state.dashCharges > 0;
    const dashPct = dashReady
      ? (state.dashCharges / 2) * 100
      : Math.max(0, Math.min(100, (1 - state.dashCooldownTimer / 10) * 100));
    if ($('ui-dash-txt')) {
      $('ui-dash-txt').textContent = dashReady ? `${state.dashCharges}X Pronto!` : `${state.dashCooldownTimer.toFixed(1)}s`;
    }
    if ($('dash-fill')) $('dash-fill').style.width = `${dashPct}%`;
    if ($('dash-cooldown-label')) {
      $('dash-cooldown-label').textContent = dashReady ? `${state.dashCharges}X DASH` : `${state.dashCooldownTimer.toFixed(1)}s`;
    }
    const dashBtn = $('btn-dash');
    if (dashBtn) {
      dashBtn.classList.toggle('special-ready', dashReady);
      dashBtn.classList.toggle('on-cooldown', !dashReady);
    }

    const jumpReady = state.jumpCharges > 0;
    const jumpPct = jumpReady
      ? (state.jumpCharges / 2) * 100
      : Math.max(0, Math.min(100, (1 - state.jumpCooldownTimer / 15) * 100));
    if ($('ui-jump-txt')) {
      $('ui-jump-txt').textContent = jumpReady ? `${state.jumpCharges}X Pronto!` : `${state.jumpCooldownTimer.toFixed(1)}s`;
    }
    if ($('jump-special-fill')) $('jump-special-fill').style.width = `${jumpPct}%`;
    if ($('jump-cooldown-label')) {
      $('jump-cooldown-label').textContent = jumpReady ? `${state.jumpCharges}X PULO` : `${state.jumpCooldownTimer.toFixed(1)}s`;
    }
    const jumpBtn = $('btn-jump');
    if (jumpBtn) {
      jumpBtn.classList.toggle('special-ready', jumpReady);
      jumpBtn.classList.toggle('on-cooldown', !jumpReady);
    }

    if ($('ui-rival-name')) {
      $('ui-rival-name').textContent = state.rivalEntity ? state.rivalEntity.name : 'Aguardando';
    }
  }

  function triggerJump() {
    if (state.mode !== 'match') return;
    const me = state.meEntity;

    if (me.grounded) {
      me.vy = -520;
      me.grounded = false;
      playTone(460, 0.07, 'sine', 0.06);
      return;
    }

    if (state.jumpCharges > 0) {
      state.jumpCharges -= 1;
      if (state.jumpCooldownTimer <= 0) state.jumpCooldownTimer = 15;
      me.vy = -560;
      spawnBurst(me.x + me.w / 2, me.y + me.h, '#67e8f9', 8);
      playTone(680, 0.09, 'triangle', 0.07);

      if (state.rivalEntity && state.ws && state.ws.readyState === WebSocket.OPEN) {
        const dx = (state.rivalEntity.x || 0) - me.x;
        const dy = (state.rivalEntity.y || 0) - me.y;
        if (Math.hypot(dx, dy) < 95) {
          state.ws.send(
            JSON.stringify({
              type: 'doubleJumpHit',
              targetId: state.rivalEntity.id,
              kbX: dx >= 0 ? 260 : -260,
              kbY: -360,
              isDouble: true
            })
          );
        }
      }
    }
  }

  function triggerDash() {
    if (state.mode !== 'match') return;
    if (state.dashCharges <= 0) return;

    state.dashCharges -= 1;
    if (state.dashCooldownTimer <= 0) state.dashCooldownTimer = 10;
    state.dashActiveTimer = 0.22;

    const me = state.meEntity;
    me.vx = me.facing * 720;
    me.vy = Math.min(me.vy, -80);
    spawnBurst(me.x + me.w / 2, me.y + me.h / 2, '#fbbf24', 10);
    playTone(790, 0.09, 'sawtooth', 0.06);

    if (state.rivalEntity && state.ws && state.ws.readyState === WebSocket.OPEN) {
      const dx = (state.rivalEntity.x || 0) - me.x;
      const dy = (state.rivalEntity.y || 0) - me.y;
      if (Math.hypot(dx, dy) < 95) {
        state.ws.send(
          JSON.stringify({
            type: 'dashHit',
            targetId: state.rivalEntity.id,
            kbX: me.facing * 420,
            kbY: -280,
            isDouble: false
          })
        );
      }
    }
  }

  function handleIncomingKnockback(msg) {
    if (state.mode !== 'match') return;
    if (msg.targetId && state.mySocketId && msg.targetId !== state.mySocketId) return;
    const me = state.meEntity;
    me.vx = Number(msg.kbX) || 0;
    me.vy = Number(msg.kbY) || -280;
    me.grounded = false;
    me.knockbackTimer = 0.25;
    spawnBurst(me.x + me.w / 2, me.y + me.h / 2, '#f87171', 10);
    playTone(210, 0.12, 'sawtooth', 0.08);
  }

  function handlePeersMessage(peers) {
    const rival = peers.find(p => p.id !== state.mySocketId) || null;
    if (!rival) {
      state.rivalEntity = null;
      renderAllAvatars();
      updateBattleHud();
      return;
    }

    const prev = state.rivalEntity;
    state.rivalEntity = {
      id: rival.id,
      name: rival.name || 'Rival',
      skinId: rival.skinId || 'sakura_rat',
      hasConicalHat: rival.hasConicalHat !== undefined ? Boolean(rival.hasConicalHat) : true,
      x: Number(rival.x) || 520,
      y: Number(rival.y) || 470,
      vx: Number(rival.vx) || 0,
      vy: Number(rival.vy) || 0,
      facing: rival.facing === -1 ? -1 : 1
    };

    if (!prev || prev.skinId !== state.rivalEntity.skinId || prev.hasConicalHat !== state.rivalEntity.hasConicalHat) {
      renderAllAvatars();
    }
    updateBattleHud();
  }

  function spawnBurst(x, y, color, count = 8) {
    for (let i = 0; i < count; i += 1) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const spd = 70 + Math.random() * 140;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        life: 0.45,
        maxLife: 0.45,
        color
      });
    }
  }

  function finishRound(wonByMe) {
    if (wonByMe) {
      state.scoreMe += 1;
      playTone(880, 0.16, 'triangle', 0.08);
    } else {
      state.scoreRival += 1;
      playTone(260, 0.16, 'sawtooth', 0.07);
    }

    const neededWins = Math.ceil(state.selectedRounds / 2);
    if (state.scoreMe >= neededWins || state.scoreRival >= neededWins || state.round >= state.selectedRounds) {
      const matchWon = state.scoreMe > state.scoreRival;
      if (matchWon) {
        state.player.matchWins += 1;
        persistProgress();
      }
      showBanner(
        matchWon ? 'Vitória na Partida!' : 'Fim da Partida',
        `Placar final: ${state.scoreMe} - ${state.scoreRival}`
      );
      setTimeout(() => {
        returnToLobbyFromMatch();
      }, 2200);
      return;
    }

    state.round += 1;
    resetRoundPositions();
    updateBattleHud();
    showBanner(
      wonByMe ? `Ponto seu! • Round ${state.round}` : `Ponto do rival • Round ${state.round}`,
      `Placar: ${state.scoreMe} - ${state.scoreRival}`
    );
  }

  function updatePhysics(dt) {
    if (state.dashCooldownTimer > 0) {
      state.dashCooldownTimer = Math.max(0, state.dashCooldownTimer - dt);
      if (state.dashCooldownTimer === 0 && state.dashCharges < 2) {
        state.dashCharges = 2;
      }
    }

    if (state.jumpCooldownTimer > 0) {
      state.jumpCooldownTimer = Math.max(0, state.jumpCooldownTimer - dt);
      if (state.jumpCooldownTimer === 0 && state.jumpCharges < 2) {
        state.jumpCharges = 2;
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 320 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    if (state.mode !== 'match') return;

    const mapObj = MAPS[state.selectedMapIdx] || MAPS[0];
    const me = state.meEntity;
    if (me.dropThroughTimer > 0) me.dropThroughTimer = Math.max(0, me.dropThroughTimer - dt);
    if (me.knockbackTimer > 0) me.knockbackTimer = Math.max(0, me.knockbackTimer - dt);

    const moveLeft = Boolean(state.keys['ArrowLeft'] || state.keys['KeyA'] || state.touch.left);
    const moveRight = Boolean(state.keys['ArrowRight'] || state.keys['KeyD'] || state.touch.right);
    const moveDown = Boolean(state.keys['ArrowDown'] || state.keys['KeyS']);

    if (moveDown && me.grounded) {
      me.dropThroughTimer = 0.22;
      me.grounded = false;
    }

    if (state.dashActiveTimer > 0) {
      state.dashActiveTimer = Math.max(0, state.dashActiveTimer - dt);
    } else if (me.knockbackTimer <= 0) {
      const dir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
      const targetVx = dir * 290;
      me.vx += (targetVx - me.vx) * Math.min(1, dt * 14);
      if (dir !== 0) me.facing = dir;
    }

    const prevY = me.y;
    const prevBottom = prevY + me.h;
    me.vy += 1280 * (mapObj.gravityMult || 1) * dt;
    me.x += me.vx * dt;
    me.y += me.vy * dt;
    me.grounded = false;

    if (me.x < 10) {
      me.x = 10;
      if (me.vx < -180) {
        me.vx = -me.vx * 0.65;
        state.bounces += 1;
      } else {
        me.vx = 0;
      }
    } else if (me.x + me.w > 990) {
      me.x = 990 - me.w;
      if (me.vx > 180) {
        me.vx = -me.vx * 0.65;
        state.bounces += 1;
      } else {
        me.vx = 0;
      }
    }

    const currBottom = me.y + me.h;
    for (const plat of mapObj.platforms) {
      const withinX = me.x + me.w > plat.x && me.x < plat.x + plat.w;
      if (!withinX) continue;

      if (plat.oneWay) {
        if (me.dropThroughTimer <= 0 && me.vy >= 0 && prevBottom <= plat.y + 8 && currBottom >= plat.y) {
          me.y = plat.y - me.h;
          me.vy = 0;
          me.grounded = true;
        }
      } else if (me.vy >= 0 && prevBottom <= plat.y + 12 && currBottom >= plat.y) {
        me.y = plat.y - me.h;
        me.vy = 0;
        me.grounded = true;
      }
    }

    if (me.y > 640) {
      finishRound(false);
    }
  }

  function renderCanvas() {
    const canvas = $('gameCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const targetW = 1000;
    const targetH = 600;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const mapObj = MAPS[state.selectedMapIdx] || MAPS[0];
    const grad = ctx.createLinearGradient(0, 0, 0, targetH);
    grad.addColorStop(0, mapObj.bgTop || '#071b26');
    grad.addColorStop(1, mapObj.bgBottom || '#0f3d3e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, targetW, targetH);

    for (const plat of mapObj.platforms) {
      ctx.fillStyle = plat.oneWay ? mapObj.oneWayFill : mapObj.platformFill;
      ctx.strokeStyle = plat.oneWay ? mapObj.oneWayStroke : mapObj.platformStroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 6);
      ctx.fill();
      ctx.stroke();
    }

    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (state.mode === 'match') {
      if (state.rivalEntity) {
        drawWorldCharacter(ctx, state.rivalEntity, state.rivalEntity.skinId, state.rivalEntity.hasConicalHat, state.rivalEntity.name);
      }
      drawWorldCharacter(ctx, state.meEntity, state.player.skinId, state.player.hasConicalHat, state.player.displayName);
    }
  }

  function drawWorldCharacter(ctx, ent, skinId, hasConicalHat, label) {
    const tmp = document.createElement('canvas');
    tmp.width = 72;
    tmp.height = 72;
    drawRatCharacter(tmp.getContext('2d'), 72, 72, {
      skinId,
      hasConicalHat,
      facing: ent.facing || 1
    });
    ctx.drawImage(tmp, ent.x - 18, ent.y - 24, 72, 72);

    if (label) {
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillText(label, ent.x + (ent.w || 36) / 2 + 1, ent.y - 25);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(label, ent.x + (ent.w || 36) / 2, ent.y - 26);
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - state.lastFrameTime) / 1000));
    state.lastFrameTime = now;

    updatePhysics(dt);
    renderCanvas();
    updateBattleHud();

    if (state.wsConnected && state.ws && state.ws.readyState === WebSocket.OPEN && state.authenticated) {
      if (now - state.lastStateSendTime >= 65) {
        state.lastStateSendTime = now;
        state.ws.send(
          JSON.stringify({
            type: 'state',
            x: Math.round(state.meEntity.x),
            y: Math.round(state.meEntity.y),
            vx: Math.round(state.meEntity.vx),
            vy: Math.round(state.meEntity.vy),
            facing: state.meEntity.facing,
            mode: state.mode,
            hasConicalHat: Boolean(state.player.hasConicalHat)
          })
        );
      }
    }

    requestAnimationFrame(loop);
  }

  function buildHudActionButtons() {
    const group = $('hud-buttons');
    if (!group) return;
    group.innerHTML = '';

    const exitBtn = document.createElement('button');
    exitBtn.type = 'button';
    exitBtn.className = 'ui-btn danger';
    exitBtn.textContent = 'Sair da Luta';
    exitBtn.addEventListener('click', returnToLobbyFromMatch);
    group.appendChild(exitBtn);
  }

  function bindEvents() {
    const tabLogin = $('tab-auth-login');
    const tabRegister = $('tab-auth-register');
    const submitBtn = $('btn-play-start');

    if (tabLogin) {
      tabLogin.addEventListener('click', () => {
        state.authMode = 'login';
        tabLogin.classList.add('active');
        if (tabRegister) tabRegister.classList.remove('active');
        if (submitBtn) submitBtn.textContent = 'Entrar no Jogo';
        setAuthFeedback('');
      });
    }

    if (tabRegister) {
      tabRegister.addEventListener('click', () => {
        state.authMode = 'register';
        tabRegister.classList.add('active');
        if (tabLogin) tabLogin.classList.remove('active');
        if (submitBtn) submitBtn.textContent = 'Criar Conta e Entrar';
        setAuthFeedback('');
      });
    }

    const startForm = $('start-form');
    if (startForm) startForm.addEventListener('submit', handleAuthSubmit);

    const lobbyNameInput = $('lobby-name-input');
    if (lobbyNameInput) {
      lobbyNameInput.addEventListener('change', () => {
        const clean = lobbyNameInput.value.trim().slice(0, 16) || 'Jogador';
        state.player.displayName = clean;
        localStorage.setItem(STORAGE_KEYS.player, JSON.stringify(state.player));
        renderAllAvatars();
        sendHelloToServer();
      });
    }

    const soundBtn = $('lobby-toggle-sound');
    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        state.soundEnabled = !state.soundEnabled;
        localStorage.setItem(STORAGE_KEYS.sound, String(state.soundEnabled));
        renderAllAvatars();
      });
    }

    const logoutBtn = $('btn-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        clearSessionAndLogout('');
      });
    }

    const forceLandBtn = $('btn-force-landscape');
    if (forceLandBtn) {
      forceLandBtn.addEventListener('click', () => {
        localStorage.setItem(STORAGE_KEYS.forceLandscape, '1');
        updateRotateOverlay();
      });
    }

    if ($('btn-open-ranking-lobby')) {
      $('btn-open-ranking-lobby').addEventListener('click', () => {
        renderRankingList();
        openModal('ranking-modal-backdrop');
      });
    }
    if ($('btn-refresh-ranking')) {
      $('btn-refresh-ranking').addEventListener('click', renderRankingList);
    }
    if ($('btn-close-ranking')) {
      $('btn-close-ranking').addEventListener('click', () => closeModal('ranking-modal-backdrop'));
    }

    if ($('btn-open-skin-shop')) {
      $('btn-open-skin-shop').addEventListener('click', () => {
        if (typeof window.openEldashSkinShop === 'function') {
          window.openEldashSkinShop();
        } else {
          openModal('skin-shop-modal-backdrop');
        }
      });
    }
    if ($('btn-close-skin-shop')) {
      $('btn-close-skin-shop').addEventListener('click', () => closeModal('skin-shop-modal-backdrop'));
    }

    if ($('btn-open-rooms-modal')) {
      $('btn-open-rooms-modal').addEventListener('click', () => {
        renderRoomsAndPlayers();
        openModal('rooms-modal-backdrop');
      });
    }
    if ($('btn-close-rooms-modal')) {
      $('btn-close-rooms-modal').addEventListener('click', () => closeModal('rooms-modal-backdrop'));
    }

    if ($('tab-create-room')) {
      $('tab-create-room').addEventListener('click', () => {
        $('tab-create-room').classList.add('active');
        if ($('tab-find-room')) $('tab-find-room').classList.remove('active');
        renderRoomsAndPlayers();
      });
    }
    if ($('tab-find-room')) {
      $('tab-find-room').addEventListener('click', () => {
        $('tab-find-room').classList.add('active');
        if ($('tab-create-room')) $('tab-create-room').classList.remove('active');
        renderRoomsAndPlayers();
      });
    }

    if ($('btn-start-room-fight')) {
      $('btn-start-room-fight').addEventListener('click', () => {
        if (!state.wsConnected || !state.ws || state.ws.readyState !== WebSocket.OPEN) {
          appendChatMessage('Sistema', 'Sem conexão com o servidor para criar sala.');
          return;
        }
        const mapObj = MAPS[state.selectedMapIdx] || MAPS[0];
        state.ws.send(
          JSON.stringify({
            type: 'createRoom',
            title: `Sala de ${state.player.displayName} (${mapObj.name})`,
            mapIdx: state.selectedMapIdx,
            rounds: state.selectedRounds
          })
        );
      });
    }

    if ($('btn-leave-staging-room')) {
      $('btn-leave-staging-room').addEventListener('click', () => {
        if (state.ws && state.ws.readyState === WebSocket.OPEN) {
          state.ws.send(JSON.stringify({ type: 'leaveRoom' }));
        }
        state.currentRoom = null;
        renderRoomsAndPlayers();
      });
    }

    if ($('btn-start-staging-match')) {
      $('btn-start-staging-match').addEventListener('click', () => {
        if (state.ws && state.ws.readyState === WebSocket.OPEN) {
          state.ws.send(JSON.stringify({ type: 'startRoomMatch' }));
        }
      });
    }

    if ($('btn-refresh-rooms')) {
      $('btn-refresh-rooms').addEventListener('click', renderRoomsAndPlayers);
    }
    if ($('room-search-input')) {
      $('room-search-input').addEventListener('input', renderRoomsAndPlayers);
    }

    if ($('btn-accept-invite')) {
      $('btn-accept-invite').addEventListener('click', () => {
        const inv = state.pendingInvite;
        hideInviteToast();
        if (inv && inv.roomId && state.ws && state.ws.readyState === WebSocket.OPEN) {
          state.ws.send(JSON.stringify({ type: 'joinRoom', roomId: inv.roomId }));
          openModal('rooms-modal-backdrop');
        }
      });
    }
    if ($('btn-decline-invite')) {
      $('btn-decline-invite').addEventListener('click', hideInviteToast);
    }

    const chatForm = $('chat-form');
    const chatInput = $('chat-input');
    if (chatForm && chatInput) {
      chatForm.addEventListener('submit', e => {
        e.preventDefault();
        const text = chatInput.value.trim();
        if (!text) return;
        chatInput.value = '';
        if (state.wsConnected && state.ws && state.ws.readyState === WebSocket.OPEN) {
          state.ws.send(JSON.stringify({ type: 'chat', text }));
        } else {
          appendChatMessage(state.player.displayName, text);
        }
      });
    }

    const toggleChatBtn = $('btn-toggle-chat');
    if (toggleChatBtn) {
      toggleChatBtn.addEventListener('click', () => {
        state.chatCollapsed = !state.chatCollapsed;
        const msgs = $('chat-messages');
        const form = $('chat-form');
        if (msgs) msgs.style.display = state.chatCollapsed ? 'none' : 'block';
        if (form) form.style.display = state.chatCollapsed ? 'none' : 'flex';
        toggleChatBtn.textContent = state.chatCollapsed ? '+' : '—';
      });
    }

    const bindTouchHold = (id, keyName) => {
      const btn = $(id);
      if (!btn) return;
      const down = e => {
        e.preventDefault();
        state.touch[keyName] = true;
      };
      const up = e => {
        e.preventDefault();
        state.touch[keyName] = false;
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('pointerleave', up);
    };
    bindTouchHold('btn-left', 'left');
    bindTouchHold('btn-right', 'right');

    if ($('btn-jump')) {
      $('btn-jump').addEventListener('pointerdown', e => {
        e.preventDefault();
        triggerJump();
      });
    }
    if ($('btn-dash')) {
      $('btn-dash').addEventListener('pointerdown', e => {
        e.preventDefault();
        triggerDash();
      });
    }

    window.addEventListener('keydown', e => {
      state.keys[e.code] = true;
      if (state.mode === 'match') {
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          triggerJump();
        } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK') {
          e.preventDefault();
          triggerDash();
        }
      }
    });

    window.addEventListener('keyup', e => {
      state.keys[e.code] = false;
    });

    window.addEventListener('resize', () => {
      updateRotateOverlay();
      syncScreenVisibility();
    });

    window.EldashGame = {
      getState: () => state,
      getSkins: getSkinsCatalog,
      findSkinById,
      drawRatCharacter,
      equipSkin,
      unlockAndEquipSkin,
      setConicalHat,
      renderAllAvatars
    };
  }

  async function restoreSessionIfPossible() {
    if (!state.token) return;
    try {
      const data = await apiRequest('/api/me');
      if (data && data.player) {
        applyAuthenticatedPlayer(data.player, state.token);
      }
    } catch (_) {
      clearSessionAndLogout('');
    }
  }

  bindEvents();
  buildHudActionButtons();
  renderCreateRoomOptions();
  renderAllAvatars();
  syncScreenVisibility();
  connectWebSocket();
  restoreSessionIfPossible();
  requestAnimationFrame(loop);
})();
