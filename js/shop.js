/* ================= LOJA & INVENTÁRIO ELDASH (V2) ================= */
(function () {
  const STYLE_ID = 'eldash-shop-v2-style';
  const MODAL_ID = 'skin-shop-modal-backdrop';
  const OPEN_BTN_ID = 'btn-open-skin-shop';

  const SHOP_PACKS = [
    {
      id: 'pack_starter_cyan',
      name: 'Pacote Inicial Ciano',
      category: 'packs',
      price: 200,
      unlocked: false,
      grants: {
        skinId: 'color_cyan',
        accessoryId: 'kawaii_hat'
      }
    }
  ];

  const shopState = {
    category: 'skins',         // 'skins' | 'accessories' | 'effects' | 'packs'
    mode: 'shop',              // 'shop' | 'inventory'
    filter: 'unowned',         // 'unowned' | 'owned'
    previewId: null,
    previewHat: null,
    spinAngle: 0,
    spinTimer: null,
    rafId: null,
    syncing: false,
    bound: false
  };

  function injectShopStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${MODAL_ID}.eldash-shop-open {
        display: flex !important;
        align-items: center;
        justify-content: center;
        background: rgba(2, 6, 18, 0.78);
        backdrop-filter: blur(8px);
        z-index: 99999 !important;
        pointer-events: auto !important;
      }
      .eldash-shop-card {
        width: min(940px, 95vw);
        max-height: 88vh;
        display: flex;
        flex-direction: column;
        background: linear-gradient(160deg, rgba(11, 23, 46, 0.96), rgba(6, 13, 28, 0.98));
        border: 1px solid rgba(56, 189, 248, 0.35);
        box-shadow: 0 24px 70px rgba(0, 0, 0, 0.65), 0 0 28px rgba(56, 189, 248, 0.14);
        border-radius: 18px;
        overflow: hidden;
        color: #f8fafc;
      }
      .eldash-shop-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        padding: 14px 18px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.18);
        background: rgba(15, 23, 42, 0.65);
      }
      .eldash-shop-title {
        font-size: 16px;
        font-weight: 800;
        letter-spacing: 0.04em;
        color: #fde047;
      }
      .eldash-shop-sub {
        font-size: 12px;
        color: #94a3b8;
      }
      .eldash-shop-toolbar {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        padding: 12px 18px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.14);
      }
      .eldash-shop-tabs, .eldash-shop-filters {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .eldash-chip-btn {
        border: 1px solid rgba(125, 211, 252, 0.25);
        background: rgba(15, 28, 52, 0.85);
        color: #cbd5e1;
        padding: 6px 12px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        transition: 0.15s ease;
      }
      .eldash-chip-btn:hover {
        border-color: rgba(56, 189, 248, 0.65);
        color: #fff;
      }
      .eldash-chip-btn.active {
        background: linear-gradient(135deg, #0284c7, #38bdf8);
        border-color: #7dd3fc;
        color: #04101f;
      }
      .eldash-shop-body {
        display: grid;
        grid-template-columns: 270px 1fr;
        gap: 16px;
        padding: 16px 18px;
        overflow-y: auto;
      }
      @media (max-width: 760px) {
        .eldash-shop-body { grid-template-columns: 1fr; }
      }
      .eldash-stage-panel {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        padding: 14px;
        border-radius: 14px;
        background: radial-gradient(circle at 50% 35%, rgba(56, 189, 248, 0.18), rgba(7, 15, 31, 0.92));
        border: 1px solid rgba(125, 211, 252, 0.25);
      }
      .eldash-stage-canvas {
        width: 180px;
        height: 170px;
        border-radius: 12px;
        background: rgba(3, 10, 24, 0.65);
        border: 1px solid rgba(253, 224, 71, 0.25);
        image-rendering: pixelated;
      }
      .eldash-stage-name {
        font-size: 15px;
        font-weight: 800;
        color: #f8fafc;
        text-align: center;
      }
      .eldash-stage-meta {
        font-size: 11px;
        color: #94a3b8;
        text-align: center;
      }
      .eldash-stage-actions {
        display: flex;
        gap: 8px;
        width: 100%;
      }
      .eldash-catalog-panel {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 14px;
        border-radius: 14px;
        background: rgba(9, 19, 38, 0.75);
        border: 1px solid rgba(148, 163, 184, 0.18);
        min-width: 0;
      }
      .eldash-catalog-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 12px;
        font-weight: 800;
        color: #7dd3fc;
        text-transform: uppercase;
      }
      .eldash-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
        gap: 12px;
      }
      .eldash-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 10px;
        padding: 12px;
        border-radius: 12px;
        background: rgba(15, 29, 56, 0.85);
        border: 1px solid rgba(148, 163, 184, 0.22);
        cursor: pointer;
        min-width: 0;
        overflow: hidden;
        transition: transform 0.12s ease, border-color 0.12s ease, box-shadow 0.12s ease;
      }
      .eldash-card:hover {
        transform: translateY(-2px);
        border-color: rgba(56, 189, 248, 0.65);
      }
      .eldash-card.previewing {
        border-color: #38bdf8;
        box-shadow: 0 0 0 1px rgba(56, 189, 248, 0.55), 0 0 18px rgba(56, 189, 248, 0.22);
      }
      .eldash-card.equipped {
        border-color: #fde047;
        box-shadow: 0 0 0 1px rgba(253, 224, 71, 0.45);
      }
      .eldash-card-top {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }
      .eldash-card-info {
        min-width: 0;
        flex: 1;
      }
      .eldash-card-canvas {
        width: 76px;
        height: 76px;
        border-radius: 12px;
        background: rgba(4, 10, 24, 0.88);
        border: 1px solid rgba(125, 211, 252, 0.25);
        flex-shrink: 0;
        image-rendering: pixelated;
      }
      .eldash-card-name {
        font-size: 13px;
        font-weight: 700;
        color: #f8fafc;
        line-height: 1.25;
        overflow-wrap: anywhere;
      }
      .eldash-card-tag {
        font-size: 11px;
        color: #94a3b8;
        margin-top: 2px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .eldash-badge-owned {
        font-size: 11px;
        text-align: center;
        padding: 6px 8px;
        border-radius: 8px;
        background: rgba(34, 197, 94, 0.14);
        border: 1px solid rgba(74, 222, 128, 0.35);
        color: #86efac;
        font-weight: 700;
      }
      #${OPEN_BTN_ID}.eldash-lobby-shop-btn {
        width: 100%;
        margin-top: 8px;
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid rgba(253, 224, 71, 0.55);
        background: linear-gradient(135deg, rgba(250, 204, 21, 0.2), rgba(56, 189, 248, 0.18));
        color: #fef08a;
        font-weight: 800;
        font-size: 12px;
        letter-spacing: 0.04em;
        cursor: pointer;
        position: relative;
        z-index: 60;
      }
      #${OPEN_BTN_ID}.eldash-lobby-shop-btn:hover {
        filter: brightness(1.12);
      }
    `;
    document.head.appendChild(style);
  }

  function getCoins() {
    if (typeof playerCoins === 'number' && !Number.isNaN(playerCoins)) return Math.max(0, Math.floor(playerCoins));
    return 0;
  }

  function setCoins(value) {
    if (typeof playerCoins !== 'undefined') {
      playerCoins = Math.max(0, Math.floor(value));
    }
  }

  function getSkins() {
    return typeof SKINS !== 'undefined' && Array.isArray(SKINS) ? SKINS : [];
  }

  function getAccessories() {
    return typeof SHOP_ACCESSORIES !== 'undefined' && Array.isArray(SHOP_ACCESSORIES) ? SHOP_ACCESSORIES : [];
  }

  function getEffects() {
    return typeof SHOP_EFFECTS !== 'undefined' && Array.isArray(SHOP_EFFECTS) ? SHOP_EFFECTS : [];
  }

  function getAllItems() {
    const base = typeof DEFAULT_BASE_MODEL !== 'undefined' && DEFAULT_BASE_MODEL ? [DEFAULT_BASE_MODEL] : [];
    return [...base, ...getSkins(), ...getAccessories(), ...getEffects(), ...SHOP_PACKS];
  }

  function findItem(id) {
    if (!id) return null;
    return getAllItems().find(item => String(item.id) === String(id)) || null;
  }

  function getItemsForCategory(cat) {
    if (cat === 'skins') return getSkins();
    if (cat === 'accessories') return getAccessories();
    if (cat === 'effects') return getEffects();
    if (cat === 'packs') return SHOP_PACKS;
    return [];
  }

  function getActiveAccountKey() {
    const input = document.getElementById('lobby-name-input') || document.getElementById('start-name-input');
    const raw = (input && input.value ? input.value : (typeof playerDisplayName !== 'undefined' ? playerDisplayName : 'default'))
      .trim()
      .toLowerCase();
    return `eldash_shop_save_${raw || 'default'}`;
  }

  function applySavedState(saved) {
    if (!saved || typeof saved !== 'object') return;
    if (Array.isArray(saved.unlockedIds)) {
      const set = new Set(saved.unlockedIds.map(String));
      getAllItems().forEach(item => {
        if (set.has(String(item.id))) item.unlocked = true;
      });
    }
    if (typeof saved.coins === 'number' && !Number.isNaN(saved.coins)) setCoins(saved.coins);
    else if (typeof saved.playerCoins === 'number' && !Number.isNaN(saved.playerCoins)) setCoins(saved.playerCoins);

    const skinId = saved.currentSkinId || saved.current_skin_id;
    if (skinId && typeof currentSkin !== 'undefined') {
      const found = findItem(skinId);
      if (found && found.unlocked) {
        currentSkin = found;
        if (!shopState.previewId) shopState.previewId = found.id;
      }
    }

    const hatVal = typeof saved.hasKawaiiHat === 'boolean'
      ? saved.hasKawaiiHat
      : (typeof saved.has_kawaii_hat === 'boolean' ? saved.has_kawaii_hat : null);
    if (hatVal !== null && typeof hasKawaiiHat !== 'undefined') {
      hasKawaiiHat = hatVal;
      if (typeof hasConicalHat !== 'undefined') hasConicalHat = hatVal;
    }

    const effectId = 'currentEffectId' in saved ? saved.currentEffectId : saved.current_effect_id;
    if (effectId !== undefined && typeof currentEffectId !== 'undefined') {
      currentEffectId = effectId || null;
    }
  }

  function saveLocalBackup() {
    try {
      const unlockedIds = getAllItems().filter(i => i.unlocked).map(i => i.id);
      localStorage.setItem(getActiveAccountKey(), JSON.stringify({
        coins: getCoins(),
        unlockedIds,
        currentSkinId: typeof currentSkin !== 'undefined' && currentSkin ? currentSkin.id : 'base_model',
        hasKawaiiHat: typeof hasKawaiiHat !== 'undefined' ? Boolean(hasKawaiiHat) : false,
        currentEffectId: typeof currentEffectId !== 'undefined' ? currentEffectId : null,
        updatedAt: Date.now()
      }));
    } catch (e) {}
  }

  function loadLocalBackup() {
    try {
      const raw = localStorage.getItem(getActiveAccountKey());
      if (raw) applySavedState(JSON.parse(raw));
    } catch (e) {}
  }

  async function syncServer(payload) {
    saveLocalBackup();
    if (typeof savePlayerProgress === 'function') {
      try { savePlayerProgress(false); } catch (e) {}
    }
    if (typeof API_BASE === 'undefined' || typeof AUTH_TOKEN_KEY === 'undefined' || shopState.syncing) return;
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token || !payload) return;

    shopState.syncing = true;
    try {
      const res = await fetch(`${API_BASE}/api/shop/purchase`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ...payload,
          coins: getCoins(),
          playerCoins: getCoins(),
          unlockedIds: getAllItems().filter(i => i.unlocked).map(i => i.id),
          currentSkinId: typeof currentSkin !== 'undefined' && currentSkin ? currentSkin.id : 'base_model',
          hasKawaiiHat: typeof hasKawaiiHat !== 'undefined' ? Boolean(hasKawaiiHat) : false,
          currentEffectId: typeof currentEffectId !== 'undefined' ? currentEffectId : null
        })
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data && typeof data === 'object') {
          applySavedState(data.player || data.user || data);
          saveLocalBackup();
          if (typeof renderLobbySkins === 'function') renderLobbySkins();
          renderShop();
        }
      }
    } catch (e) {}
    finally { shopState.syncing = false; }
  }

  function isEquipped(item) {
    if (!item || !item.unlocked) return false;
    if (item.category === 'skins' && typeof currentSkin !== 'undefined' && currentSkin) return currentSkin.id === item.id;
    if (item.category === 'accessories' && item.id === 'kawaii_hat') return typeof hasKawaiiHat !== 'undefined' && Boolean(hasKawaiiHat);
    if (item.category === 'effects' && typeof currentEffectId !== 'undefined') return currentEffectId === item.id;
    return false;
  }

  function getPreviewSkin() {
    return (
      findItem(shopState.previewId) ||
      (typeof currentSkin !== 'undefined' && currentSkin) ||
      (typeof DEFAULT_BASE_MODEL !== 'undefined' && DEFAULT_BASE_MODEL) ||
      { id: 'base_model', name: 'Modelo Base', body: '#38bdf8', ear: '#bae6fd' }
    );
  }

  function getPreviewHat() {
    if (typeof shopState.previewHat === 'boolean') return shopState.previewHat;
    return typeof hasKawaiiHat !== 'undefined' ? Boolean(hasKawaiiHat) : false;
  }

  function ensureDom() {
    injectShopStyles();

    const dock = document.querySelector('#lobby-showcase-ui .lobby-left-dock');
    let openBtn = document.getElementById(OPEN_BTN_ID);
    if (dock && !openBtn) {
      openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.id = OPEN_BTN_ID;
      openBtn.className = 'eldash-lobby-shop-btn';
      openBtn.textContent = 'Loja de Skins';
      const grid = dock.querySelector('.lobby-skin-grid');
      if (grid && grid.parentNode === dock) grid.insertAdjacentElement('afterend', openBtn);
      else dock.appendChild(openBtn);
    }

    if (!document.getElementById(MODAL_ID)) {
      const backdrop = document.createElement('div');
      backdrop.id = MODAL_ID;
      backdrop.className = 'modal-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.setAttribute('aria-label', 'Loja de Skins');
      backdrop.style.display = 'none';

      backdrop.innerHTML = `
        <div class="eldash-shop-card">
          <div class="eldash-shop-header">
            <div>
              <div class="eldash-shop-title">LOJA DE SKINS</div>
              <div class="eldash-shop-sub">Clique em uma skin para testar no provador</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="stat-chip" id="shop-coins-balance">0 moedas</span>
              <button type="button" class="ui-btn" id="btn-close-skin-shop">✕</button>
            </div>
          </div>

          <div class="eldash-shop-toolbar">
            <div class="eldash-shop-tabs">
              <button type="button" class="eldash-chip-btn active" data-shop-cat="skins">Skins</button>
              <button type="button" class="eldash-chip-btn" data-shop-cat="accessories">Acessórios</button>
              <button type="button" class="eldash-chip-btn" data-shop-cat="effects">Efeitos</button>
              <button type="button" class="eldash-chip-btn" data-shop-cat="packs">Pacotes</button>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <div class="eldash-shop-filters" id="shop-ownership-menu">
                <button type="button" class="eldash-chip-btn active" data-shop-filter="unowned">Não comprados</button>
                <button type="button" class="eldash-chip-btn" data-shop-filter="owned">Já comprados</button>
              </div>
              <button type="button" class="ui-btn" id="tab-shop-mine">Inventário</button>
            </div>
          </div>

          <div class="eldash-shop-body">
            <aside class="eldash-stage-panel">
              <canvas id="shop-preview-avatar" class="eldash-stage-canvas" width="220" height="210"></canvas>
              <div class="eldash-stage-name" id="shop-active-skin-title">Modelo Base</div>
              <div class="eldash-stage-meta" id="shop-hat-status-caption">Kawaii Hat: Desequipado</div>
              <div class="eldash-stage-actions">
                <button type="button" class="ui-btn" style="flex:1;" id="btn-rotate-preview">Girar 360°</button>
                <button type="button" class="ui-btn primary" style="flex:1;" id="btn-equip-preview">Equipar</button>
              </div>
            </aside>

            <section class="eldash-catalog-panel">
              <div class="eldash-catalog-head">
                <span id="shop-grid-section-title">CATÁLOGO • SKINS</span>
                <span style="color:#fde047;" id="shop-my-skins-count">0 ITENS</span>
              </div>
              <div class="eldash-grid" id="shop-skins-grid"></div>
            </section>
          </div>
        </div>
      `;

      document.body.appendChild(backdrop);
    }

    bindEventsOnce();
  }

  function bindEventsOnce() {
    if (shopState.bound) return;
    shopState.bound = true;

    document.addEventListener('click', ev => {
      const openBtn = ev.target && ev.target.closest ? ev.target.closest(`#${OPEN_BTN_ID}`) : null;
      if (openBtn) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        openShop();
        return;
      }

      const backdrop = document.getElementById(MODAL_ID);
      if (!backdrop || !backdrop.contains(ev.target)) return;

      if (ev.target === backdrop || ev.target.closest('#btn-close-skin-shop')) {
        ev.preventDefault();
        closeShop();
        return;
      }

      const catBtn = ev.target.closest('[data-shop-cat]');
      if (catBtn) {
        ev.preventDefault();
        shopState.category = catBtn.getAttribute('data-shop-cat');
        renderShop();
        return;
      }

      const filterBtn = ev.target.closest('[data-shop-filter]');
      if (filterBtn) {
        ev.preventDefault();
        shopState.mode = 'shop';
        shopState.filter = filterBtn.getAttribute('data-shop-filter') === 'owned' ? 'owned' : 'unowned';
        renderShop();
        return;
      }

      const mineBtn = ev.target.closest('#tab-shop-mine');
      if (mineBtn) {
        ev.preventDefault();
        shopState.mode = shopState.mode === 'inventory' ? 'shop' : 'inventory';
        renderShop();
        return;
      }

      if (ev.target.closest('#btn-rotate-preview')) {
        ev.preventDefault();
        rotatePreview360();
        return;
      }

      if (ev.target.closest('#btn-equip-preview')) {
        ev.preventDefault();
        const preview = getPreviewSkin();
        if (preview && preview.id) equipItem(preview.id);
        return;
      }

      const buyBtn = ev.target.closest('[data-shop-buy]');
      if (buyBtn) {
        ev.preventDefault();
        ev.stopPropagation();
        buyItem(buyBtn.getAttribute('data-shop-buy'));
        return;
      }

      const equipBtn = ev.target.closest('[data-shop-equip]');
      if (equipBtn) {
        ev.preventDefault();
        ev.stopPropagation();
        equipItem(equipBtn.getAttribute('data-shop-equip'));
        return;
      }

      const card = ev.target.closest('[data-shop-preview]');
      if (card) {
        ev.preventDefault();
        selectPreview(card.getAttribute('data-shop-preview'));
      }
    }, true);

    const lobby = document.getElementById('lobby-showcase-ui');
    if (lobby && !lobby.__shopObs) {
      lobby.__shopObs = new MutationObserver(() => {
        if (!document.getElementById(OPEN_BTN_ID)) ensureDom();
      });
      lobby.__shopObs.observe(lobby, { childList: true, subtree: true });
    }
  }

  function selectPreview(id) {
    const item = findItem(id);
    if (!item) return;

    if (item.category === 'skins') {
      shopState.previewId = item.id;
    } else if (item.id === 'kawaii_hat') {
      shopState.previewHat = !getPreviewHat();
    } else if (item.category === 'packs' && item.grants) {
      if (item.grants.skinId) shopState.previewId = item.grants.skinId;
      if (item.grants.accessoryId === 'kawaii_hat') shopState.previewHat = true;
    }

    try { window.previewSkin = item; } catch (e) {}
    shopState.spinAngle = 0;
    drawPreview();
    highlightCards();
  }

  function highlightCards() {
    const grid = document.getElementById('shop-skins-grid');
    if (!grid) return;
    const preview = getPreviewSkin();
    grid.querySelectorAll('.eldash-card').forEach(card => {
      const id = card.getAttribute('data-shop-preview');
      const item = findItem(id);
      card.classList.toggle('previewing', Boolean(preview && preview.id === id));
      card.classList.toggle('equipped', Boolean(item && isEquipped(item)));
    });
  }

  async function buyItem(id) {
    const item = findItem(id);
    if (!item || item.unlocked) return;
    const cost = typeof item.price === 'number' && item.price > 0 ? item.price : 0;
    if (getCoins() < cost) return;

    setCoins(getCoins() - cost);
    item.unlocked = true;

    if (item.category === 'packs' && item.grants) {
      const s = item.grants.skinId && findItem(item.grants.skinId);
      const a = item.grants.accessoryId && findItem(item.grants.accessoryId);
      if (s) s.unlocked = true;
      if (a) a.unlocked = true;
    }

    if (item.category === 'skins') shopState.previewId = item.id;
    if (typeof renderLobbySkins === 'function') renderLobbySkins();
    renderShop();
    await syncServer({ itemId: item.id, coins: getCoins() });
  }

  async function equipItem(id) {
    const item = findItem(id);
    if (!item || !item.unlocked) return;

    if (item.category === 'skins') {
      if (typeof currentSkin !== 'undefined') currentSkin = item;
      shopState.previewId = item.id;
    } else if (item.id === 'kawaii_hat') {
      const next = !(typeof hasKawaiiHat !== 'undefined' && hasKawaiiHat);
      if (typeof hasKawaiiHat !== 'undefined') hasKawaiiHat = next;
      if (typeof hasConicalHat !== 'undefined') hasConicalHat = next;
      shopState.previewHat = next;
    } else if (item.category === 'effects' && typeof currentEffectId !== 'undefined') {
      currentEffectId = currentEffectId === item.id ? null : item.id;
    }

    if (typeof renderLobbySkins === 'function') renderLobbySkins();
    renderShop();
    await syncServer({ equippedId: item.id, coins: getCoins() });
  }

  function drawCardSprite(canvas, item, idx) {
    const c = canvas.getContext('2d');
    if (!c || !item) return;
    const t = performance.now() * 0.001;
    const bob = Math.sin(t * 2.6 + idx) * 1.2;
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.save();
    c.translate(canvas.width * 0.5, canvas.height * 0.63 + bob);

    if (typeof drawCharacterSprite === 'function' && item.category === 'skins') {
      c.scale(0.95, 0.95);
      drawCharacterSprite(c, item, { facing: 1, strokeColor: '#ffffff', lineWidth: 1.8, showTail: false, kawaiiHat: false });
    } else {
      c.fillStyle = item.body || (item.category === 'accessories' ? '#f472b6' : '#fde047');
      c.strokeStyle = '#ffffff';
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(-18, -18, 36, 36, 9);
      c.fill();
      c.stroke();
    }
    c.restore();
  }

  function drawPreview() {
    const canvas = document.getElementById('shop-preview-avatar');
    if (!canvas) return;
    const c = canvas.getContext('2d');
    if (!c) return;

    const skin = getPreviewSkin();
    const hat = getPreviewHat();
    const t = performance.now() * 0.001;

    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.save();
    c.strokeStyle = 'rgba(125, 211, 252, 0.35)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(canvas.width * 0.5, canvas.height * 0.82, 54, 11, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();

    const bob = Math.sin(t * 3.1) * 3.5;
    const scaleX = Math.max(0.3, Math.abs(Math.cos(shopState.spinAngle)));
    const facing = Math.cos(shopState.spinAngle) >= 0 ? 1 : -1;

    c.save();
    c.translate(canvas.width * 0.5, canvas.height * 0.62 + bob);
    c.scale(scaleX * 2.25, 2.25);

    if (typeof drawCharacterSprite === 'function') {
      drawCharacterSprite(c, skin, {
        earLift: Math.sin(t * 4) * 1.1,
        facing,
        strokeColor: '#ffffff',
        lineWidth: 2,
        showTail: true,
        tailWave: Math.sin(t * 5.2) * 2,
        kawaiiHat: hat
      });
    } else {
      c.fillStyle = skin.body || '#38bdf8';
      c.beginPath();
      c.arc(0, 0, 16, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    const titleEl = document.getElementById('shop-active-skin-title');
    const subEl = document.getElementById('shop-hat-status-caption');
    const equipBtn = document.getElementById('btn-equip-preview');

    if (titleEl) titleEl.textContent = (skin && skin.name) || 'Personagem';
    if (subEl) subEl.textContent = `Kawaii Hat: ${hat ? 'Equipado' : 'Desequipado'} • ${skin && skin.unlocked ? 'Possui' : 'Loja'}`;
    if (equipBtn) {
      const canEquip = Boolean(skin && skin.unlocked);
      equipBtn.style.display = canEquip ? '' : 'none';
      equipBtn.textContent = isEquipped(skin) ? 'Equipado' : 'Equipar';
      equipBtn.disabled = isEquipped(skin);
    }
  }

  function loop() {
    const backdrop = document.getElementById(MODAL_ID);
    if (!backdrop || !backdrop.classList.contains('eldash-shop-open')) {
      shopState.rafId = null;
      return;
    }
    drawPreview();
    const grid = document.getElementById('shop-skins-grid');
    if (grid) {
      grid.querySelectorAll('canvas[data-shop-item-id]').forEach((canvas, idx) => {
        const item = findItem(canvas.getAttribute('data-shop-item-id'));
        if (item) drawCardSprite(canvas, item, idx);
      });
    }
    shopState.rafId = requestAnimationFrame(loop);
  }

  function renderShop() {
    ensureDom();

    const coinsEl = document.getElementById('shop-coins-balance');
    if (coinsEl) coinsEl.textContent = `${getCoins()} moedas`;

    document.querySelectorAll('[data-shop-cat]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-shop-cat') === shopState.category);
    });
    document.querySelectorAll('[data-shop-filter]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-shop-filter') === shopState.filter);
    });

    const filterMenu = document.getElementById('shop-ownership-menu');
    if (filterMenu) filterMenu.style.display = shopState.mode === 'shop' ? 'flex' : 'none';

    const mineBtn = document.getElementById('tab-shop-mine');
    if (mineBtn) mineBtn.textContent = shopState.mode === 'inventory' ? 'Voltar à Loja' : 'Inventário';

    const ownedTotal = getAllItems().filter(i => i.unlocked).length;
    const countEl = document.getElementById('shop-my-skins-count');
    if (countEl) countEl.textContent = `${ownedTotal} ITENS`;

    const titleEl = document.getElementById('shop-grid-section-title');
    if (titleEl) {
      titleEl.textContent = shopState.mode === 'inventory'
        ? `MEU INVENTÁRIO • ${shopState.category.toUpperCase()}`
        : `${shopState.filter === 'owned' ? 'JÁ COMPRADOS' : 'NÃO COMPRADOS'} • ${shopState.category.toUpperCase()}`;
    }

    let items = getItemsForCategory(shopState.category);
    if (shopState.mode === 'inventory' || shopState.filter === 'owned') items = items.filter(i => Boolean(i.unlocked));
    else items = items.filter(i => !Boolean(i.unlocked));

    const grid = document.getElementById('shop-skins-grid');
    if (!grid) return;

    if (!items.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;padding:20px;text-align:center;color:#94a3b8;font-size:13px;">Nenhum item nesta aba.</div>`;
      drawPreview();
      return;
    }

    const preview = getPreviewSkin();
    grid.innerHTML = items.map(item => {
      const owned = Boolean(item.unlocked);
      const equipped = isEquipped(item);
      const isPrev = Boolean(preview && preview.id === item.id);
      const price = typeof item.price === 'number' && item.price > 0 ? `${item.price} moedas` : 'Grátis';

      let action = '';
      if (shopState.mode === 'inventory') {
        action = `<button type="button" class="ui-btn ${equipped ? '' : 'primary'}" data-shop-equip="${item.id}" ${equipped ? 'disabled' : ''}>${equipped ? 'Equipado' : 'Equipar'}</button>`;
      } else if (owned) {
        action = `<div class="eldash-badge-owned">Já possui</div>`;
      } else {
        action = `<button type="button" class="ui-btn primary" data-shop-buy="${item.id}">Comprar (${price})</button>`;
      }

      return `
        <div class="eldash-card ${equipped ? 'equipped' : ''} ${isPrev ? 'previewing' : ''}" data-shop-preview="${item.id}">
          <div class="eldash-card-top">
            <canvas width="96" height="96" data-shop-item-id="${item.id}" class="eldash-card-canvas"></canvas>
            <div class="eldash-card-info">
              <div class="eldash-card-name">${item.name}</div>
              <div class="eldash-card-tag">${owned ? 'No inventário' : price}</div>
            </div>
          </div>
          ${action}
        </div>
      `;
    }).join('');

    grid.querySelectorAll('canvas[data-shop-item-id]').forEach((canvas, idx) => {
      const item = findItem(canvas.getAttribute('data-shop-item-id'));
      if (item) drawCardSprite(canvas, item, idx);
    });

    drawPreview();
  }

  function rotatePreview360() {
    if (shopState.spinTimer) clearInterval(shopState.spinTimer);
    let step = 0;
    const steps = 20;
    shopState.spinTimer = setInterval(() => {
      step++;
      shopState.spinAngle += (Math.PI * 2) / steps;
      drawPreview();
      if (step >= steps) {
        clearInterval(shopState.spinTimer);
        shopState.spinTimer = null;
        shopState.spinAngle = 0;
        drawPreview();
      }
    }, 24);
  }

  function openShop() {
    ensureDom();
    loadLocalBackup();
    const backdrop = document.getElementById(MODAL_ID);
    if (!backdrop) return;

    shopState.mode = 'shop';
    shopState.previewId = (typeof currentSkin !== 'undefined' && currentSkin && currentSkin.id) || getPreviewSkin().id;
    shopState.previewHat = typeof hasKawaiiHat !== 'undefined' ? Boolean(hasKawaiiHat) : false;

    renderShop();
    backdrop.classList.add('open', 'eldash-shop-open');
    if (!shopState.rafId) shopState.rafId = requestAnimationFrame(loop);
  }

  function closeShop() {
    if (shopState.rafId) {
      cancelAnimationFrame(shopState.rafId);
      shopState.rafId = null;
    }
    if (shopState.spinTimer) {
      clearInterval(shopState.spinTimer);
      shopState.spinTimer = null;
    }
    const backdrop = document.getElementById(MODAL_ID);
    if (backdrop) backdrop.classList.remove('open', 'eldash-shop-open');
    shopState.mode = 'shop';
  }

  window.openSkinShopModal = openShop;
  window.closeSkinShopModal = closeShop;
  window.renderSkinShopModal = renderShop;
  window.rotateShopPreview360 = rotatePreview360;
  window.equipSkinFromShop = equipItem;
  window.setShopCategoryTab = cat => { shopState.category = cat; renderShop(); };
  window.setShopSectionTab = sec => { shopState.mode = sec === 'mine' ? 'inventory' : 'shop'; renderShop(); };
  window.setShopOwnershipFilter = f => { shopState.mode = 'shop'; shopState.filter = f === 'owned' ? 'owned' : 'unowned'; renderShop(); };

  loadLocalBackup();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureDom);
  else ensureDom();
})();
