/* ================= PATCH HUD PARTIDA: CHAT MINIMIZADO & BANNER ================= */
(function () {
  const PATCH_STYLE_ID = 'eldash-match-hud-patch-style';
  const CHAT_TAB_ID = 'eldash-chat-wall-tab';

  const state = {
    lastTick: performance.now(),
    bound: false,
    chatMinimized: true,
    autoMinimizedForMatch: false,
    cachedChatEl: null,
    cachedChatDisplay: ''
  };

  function injectStyles() {
    if (document.getElementById(PATCH_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = PATCH_STYLE_ID;
    style.textContent = `
      .match-map-banner,
      .arena-banner,
      .round-banner,
      #match-banner,
      #arena-title-banner,
      [data-match-banner="true"],
      .eldash-hidden-map-banner {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }

      /* Chat encostado na parede esquerda */
      .eldash-chat-docked {
        position: fixed !important;
        left: 0 !important;
        top: var(--eldash-chat-top, 232px) !important;
        bottom: auto !important;
        right: auto !important;
        width: min(310px, calc(100vw - 44px)) !important;
        max-height: 215px !important;
        border-top-left-radius: 0 !important;
        border-bottom-left-radius: 0 !important;
        z-index: 48 !important;
        transition: transform 0.18s ease, opacity 0.18s ease;
      }
      .eldash-chat-docked.is-minimized {
        display: none !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }

      #${CHAT_TAB_ID} {
        position: fixed;
        left: 0;
        top: calc(var(--eldash-chat-top, 232px) - 36px);
        display: none;
        align-items: center;
        gap: 6px;
        padding: 9px 11px 9px 9px;
        border-radius: 0 10px 10px 0;
        border: 1px solid rgba(56, 189, 248, 0.45);
        border-left: none;
        background: rgba(9, 20, 42, 0.92);
        color: #e2e8f0;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.03em;
        cursor: pointer;
        z-index: 60;
        box-shadow: 0 8px 20px rgba(2, 6, 23, 0.45);
      }
      body.in-match #${CHAT_TAB_ID} {
        display: inline-flex;
      }
      #${CHAT_TAB_ID}:hover {
        background: rgba(14, 33, 66, 0.98);
        color: #7dd3fc;
      }
    `;
    document.head.appendChild(style);
  }

  function removeLegacyPatchControls() {
    document.getElementById('eldash-match-touch-controls')?.remove();
  }

  function isMatchActive() {
    if (typeof gameMode !== 'undefined' && gameMode === 'match') return true;
    const lobby = document.getElementById('lobby-showcase-ui');
    const matchHud = document.querySelector('.match-hud, #match-hud, .hud-player-card');
    return Boolean(matchHud && (!lobby || getComputedStyle(lobby).display === 'none'));
  }

  function hideCenterMapBanner() {
    const nodes = document.querySelectorAll('div, section, header, aside');
    for (const el of nodes) {
      if (
        el.id === CHAT_TAB_ID ||
        el.id === 'touch-left' ||
        el.id === 'touch-right' ||
        el.closest('#touch-left, #touch-right') ||
        el.classList.contains('eldash-chat-docked')
      ) continue;

      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!text || text.length > 140) continue;

      const rect = el.getBoundingClientRect();
      const centerDist = Math.abs((rect.left + rect.width * 0.5) - window.innerWidth * 0.5);
      const isCenterBox =
        rect.width >= 150 &&
        rect.width <= window.innerWidth * 0.65 &&
        rect.height >= 36 &&
        rect.height <= 170 &&
        centerDist <= 180 &&
        rect.top >= 40 &&
        rect.top <= window.innerHeight * 0.55;

      const looksLikeMapCard =
        /rounds?/i.test(text) &&
        (/sala\s*[“"']?/i.test(text) || /round\s*\d+\s*\/\s*\d+/i.test(text) || /fenda da floresta/i.test(text));

      if (isCenterBox && looksLikeMapCard && !el.querySelector('canvas')) {
        el.classList.add('eldash-hidden-map-banner');
      }
    }
  }

  function findChatContainer() {
    if (state.cachedChatEl && state.cachedChatEl.isConnected) {
      return state.cachedChatEl;
    }

    const explicit = document.querySelector('#room-chat, #match-chat, .room-chat, .chat-panel, [data-chat-panel]');
    if (explicit) {
      state.cachedChatEl = explicit;
      return explicit;
    }

    const input = document.querySelector('input[placeholder*="Mensagem" i], textarea[placeholder*="Mensagem" i]');
    if (input) {
      let cur = input.parentElement;
      for (let i = 0; i < 6 && cur && cur !== document.body; i++) {
        const txt = cur.textContent || '';
        if (txt.includes('Chat da Sala') && (txt.includes('OK') || cur.querySelector('button'))) {
          state.cachedChatEl = cur;
          return cur;
        }
        cur = cur.parentElement;
      }
    }

    const boxes = document.querySelectorAll('aside, section, div');
    for (const el of boxes) {
      if (el.id === CHAT_TAB_ID) continue;
      const txt = (el.textContent || '').trim();
      if (txt.includes('Chat da Sala') && txt.includes('OK') && el.querySelector('input, textarea')) {
        state.cachedChatEl = el;
        return el;
      }
    }
    return null;
  }

  function findPlayerHudCard() {
    return document.querySelector('.player-hud, .hud-left, #player-hud, [data-player-hud]') || null;
  }

  function ensureChatWallTab() {
    if (document.getElementById(CHAT_TAB_ID)) return;
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.id = CHAT_TAB_ID;
    tab.title = 'Abrir/minimizar Chat da Sala';
    tab.textContent = '💬 Chat';
    tab.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      state.chatMinimized = !state.chatMinimized;
      state.cachedChatEl = null;
      syncChatDockState();
    });
    document.body.appendChild(tab);
  }

  function syncChatDockState() {
    const chat = findChatContainer();
    const tab = document.getElementById(CHAT_TAB_ID);
    const hud = findPlayerHudCard();

    let topPx = 232;
    if (hud) {
      const rect = hud.getBoundingClientRect();
      if (rect.height > 0) topPx = Math.round(rect.bottom + 44);
    }
    document.documentElement.style.setProperty('--eldash-chat-top', `${topPx}px`);

    if (!chat) return;
    chat.classList.add('eldash-chat-docked');

    if (state.chatMinimized) {
      if (!state.cachedChatDisplay) {
        const inlineDisplay = chat.style.display;
        state.cachedChatDisplay = (inlineDisplay && inlineDisplay !== 'none') ? inlineDisplay : '';
      }
      chat.classList.add('is-minimized');
      chat.style.setProperty('display', 'none', 'important');
    } else {
      chat.classList.remove('is-minimized');
      chat.style.removeProperty('display');
      if (state.cachedChatDisplay) {
        chat.style.display = state.cachedChatDisplay;
      }
      chat.style.setProperty('visibility', 'visible', 'important');
      chat.style.setProperty('opacity', '1', 'important');
      chat.style.setProperty('pointer-events', 'auto', 'important');
    }

    if (tab) {
      tab.textContent = state.chatMinimized ? '💬 Chat' : '✕ Fechar';
    }
  }

  function bindChatToggle() {
    if (state.bound) return;
    state.bound = true;

    document.addEventListener('click', (e) => {
      const chat = findChatContainer();
      if (!chat || state.chatMinimized) return;
      const btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (btn && chat.contains(btn) && (btn.textContent.trim() === '—' || btn.textContent.trim() === '-')) {
        state.chatMinimized = true;
        syncChatDockState();
      }
    });
  }

  function tick(now) {
    state.lastTick = now;
    removeLegacyPatchControls();

    const inMatch = isMatchActive();
    document.body.classList.toggle('in-match', inMatch);

    if (inMatch) {
      if (!state.autoMinimizedForMatch) {
        state.chatMinimized = true;
        state.autoMinimizedForMatch = true;
        state.cachedChatEl = null;
      }
      hideCenterMapBanner();
      syncChatDockState();
    } else {
      state.autoMinimizedForMatch = false;
      state.cachedChatEl = null;
    }

    requestAnimationFrame(tick);
  }

  function init() {
    injectStyles();
    removeLegacyPatchControls();
    ensureChatWallTab();
    bindChatToggle();
    hideCenterMapBanner();
    syncChatDockState();
    requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
