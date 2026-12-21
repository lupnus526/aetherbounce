/* ================= LOJA SIMPLES E INVENTÁRIO (ELDASH) ================= */
(function () {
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

  let shopCategory = 'skins';
  let shopMode = 'shop'; // 'shop' | 'inventory'
  let shopOwnershipFilter = 'unowned'; // 'unowned' | 'owned'
  let previewSpinAngle = 0;
  let previewSpinTimer = null;
  let shopAnimFrameId = null;
  let isSyncingServer = false;

  function getActiveAccountKey() {
    const inputEl = document.getElementById('lobby-name-input') || document.getElementById('start-name-input');
    const raw = (
      inputEl && inputEl.value
        ? inputEl.value
        : (typeof playerDisplayName !== 'undefined' ? playerDisplayName : 'default')
    )
      .trim()
      .toLowerCase();
    return `eldash_shop_save_${raw || 'default'}`;
  }

  function applySavedShopState(saved) {
    if (!saved || typeof saved !== 'object') return;

    if (Array.isArray(saved.unlockedIds)) {
      const unlockedSet = new Set(saved.unlockedIds);
      getAllItems().forEach(item => {
        if (unlockedSet.has(item.id)) {
          item.unlocked = true;
        }
      });
    }

    if (typeof saved.coins === 'number' && !Number.isNaN(saved.coins)) {
      setCoins(saved.coins);
    } else if (typeof saved.playerCoins === 'number' && !Number.isNaN(saved.playerCoins)) {
      setCoins(saved.playerCoins);
    }

    const skinId = saved.currentSkinId || saved.current_skin_id;
    if (skinId && typeof currentSkin !== 'undefined') {
      const foundSkin = findItemById(skinId);
      if (foundSkin && foundSkin.unlocked) {
        currentSkin = foundSkin;
        setPreviewTarget(foundSkin);
      }
    }

    const hatVal =
      typeof saved.hasKawaiiHat === 'boolean'
        ? saved.hasKawaiiHat
        : typeof saved.has_kawaii_hat === 'boolean'
          ? saved.has_kawaii_hat
          : null;

    if (hatVal !== null && typeof hasKawaiiHat !== 'undefined') {
      hasKawaiiHat = hatVal;
      if (typeof hasConicalHat !== 'undefined') hasConicalHat = hatVal;
      setPreviewHatState(hatVal);
    }

    const effectId = 'currentEffectId' in saved ? saved.currentEffectId : saved.current_effect_id;
    if (effectId !== undefined && typeof currentEffectId !== 'undefined') {
      currentEffectId = effectId || null;
    }
  }

  function saveShopLocalBackup() {
    try {
      const unlockedIds = getAllItems()
        .filter(item => Boolean(item.unlocked))
        .map(item => item.id);

      const state = {
        coins: getCoins(),
        unlockedIds,
        currentSkinId: typeof currentSkin !== 'undefined' && currentSkin ? currentSkin.id : 'base_model',
        hasKawaiiHat: typeof hasKawaiiHat !== 'undefined' ? Boolean(hasKawaiiHat) : false,
        currentEffectId: typeof currentEffectId !== 'undefined' ? currentEffectId : null,
        updatedAt: Date.now()
      };

      localStorage.setItem(getActiveAccountKey(), JSON.stringify(state));
    } catch (e) {}
  }

  function loadShopLocalBackup() {
    try {
      const raw = localStorage.getItem(getActiveAccountKey());
      if (!raw) return;
      const saved = JSON.parse(raw);
      applySavedShopState(saved);
    } catch (e) {}
  }

  function ensureShopDom() {
    const dock = document.querySelector('#lobby-showcase-ui .lobby-left-dock');
    let openBtn = document.getElementById('btn-open-skin-shop');

    if (dock && !openBtn) {
      openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.id = 'btn-open-skin-shop';
      openBtn.className = 'btn-open-skin-shop';
      openBtn.textContent = 'Loja de Skins';
      openBtn.style.width = '100%';
      const skinGrid = dock.querySelector('.lobby-skin-grid');
      if (skinGrid && skinGrid.parentNode === dock) {
        skinGrid.insertAdjacentElement('afterend', openBtn);
      } else {
        dock.appendChild(openBtn);
      }
    }

    if (openBtn) {
      openBtn.style.position = 'relative';
      openBtn.style.zIndex = '60';
      openBtn.style.pointerEvents = 'auto';
      openBtn.style.display = 'block';
    }

    if (!document.getElementById('skin-shop-modal-backdrop')) {
      const backdrop = document.createElement('div');
      backdrop.id = 'skin-shop-modal-backdrop';
      backdrop.className = 'modal-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.setAttribute('aria-label', 'Loja de Skins');
      backdrop.style.display = 'none';

      backdrop.innerHTML = `
        <div class="modal-card shop-modal-card">
          <div class="modal-header">
            <div>
              <span class="modal-title">Loja de Skins</span>
              <div class="lobby-sub-tag">Personalize o seu personagem!</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="stat-chip" id="shop-coins-balance">0 moedas</span>
              <button type="button" class="ui-btn" id="btn-close-skin-shop">✕</button>
            </div>
          </div>

          <div class="shop-category-tabs" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="shop-cat-btn active" id="cat-tab-skins" data-shop-cat="skins">Skins</button>
              <button type="button" class="shop-cat-btn" id="cat-tab-accessories" data-shop-cat="accessories">Acessórios</button>
              <button type="button" class="shop-cat-btn" id="cat-tab-effects" data-shop-cat="effects">Efeitos</button>
              <button type="button" class="shop-cat-btn" id="cat-tab-packs" data-shop-cat="packs">Pacotes</button>
            </div>
            <button type="button" class="ui-btn" id="tab-shop-mine">Inventário</button>
          </div>

          <div id="shop-ownership-menu" style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;">
            <button type="button" class="ui-btn primary" id="filter-unowned-btn" data-shop-filter="unowned">Não comprados</button>
            <button type="button" class="ui-btn" id="filter-owned-btn" data-shop-filter="owned">Já comprados</button>
          </div>

          <div class="hub-scroll-body">
            <div class="shop-workspace-layout">
              <aside class="shop-fitting-room">
                <canvas id="shop-preview-avatar" class="shop-stage-canvas" width="240" height="230" style="width:170px;height:165px;"></canvas>
                <div class="shop-stage-title" id="shop-active-skin-title">Modelo Base</div>
                <div class="shop-stage-sub" id="shop-hat-status-caption">Kawaii Hat: Desequipado</div>
                <div class="shop-stage-actions">
                  <button type="button" class="ui-btn" style="flex:1;" id="btn-rotate-preview">Girar 360°</button>
                  <button type="button" class="ui-btn primary" style="flex:1;" id="btn-equip-preview">Equipar</button>
                </div>
              </aside>

              <div>
                <div class="shop-section-box">
                  <div class="shop-section-title">
                    <span id="shop-grid-section-title">CATÁLOGO • SKINS</span>
                    <span style="color:#fde047;" id="shop-my-skins-count">0 ITENS</span>
                  </div>
                  <div class="shop-skins-grid" id="shop-skins-grid"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(backdrop);

      backdrop.addEventListener('click', e => {
        if (e.target === backdrop) {
          closeShopModalNow();
          return;
        }

        const catBtn = e.target.closest('[data-shop-cat]');
        if (catBtn) {
          e.preventDefault();
          shopCategory = catBtn.getAttribute('data-shop-cat');
          renderShop();
          return;
        }

        const filterBtn = e.target.closest('[data-shop-filter]');
        if (filterBtn) {
          e.preventDefault();
          shopMode = 'shop';
          shopOwnershipFilter = filterBtn.getAttribute('data-shop-filter') === 'owned' ? 'owned' : 'unowned';
          renderShop();
          return;
        }

        const mineBtn = e.target.closest('#tab-shop-mine');
        if (mineBtn) {
          e.preventDefault();
          shopMode = shopMode === 'inventory' ? 'shop' : 'inventory';
          renderShop();
          return;
        }

        const rotateBtn = e.target.closest('#btn-rotate-preview');
        if (rotateBtn) {
          e.preventDefault();
          window.rotateShopPreview360();
          return;
        }

        const equipPreviewBtn = e.target.closest('#btn-equip-preview');
        if (equipPreviewBtn) {
          e.preventDefault();
          const target = getPreviewTarget();
          if (target && target.id) equipItemById(target.id);
          return;
        }

        const closeBtn = e.target.closest('#btn-close-skin-shop');
        if (closeBtn) {
          e.preventDefault();
          closeShopModalNow();
        }
      });
    }
  }

  function watchLobbyDockForShopButton() {
    const lobby = document.getElementById('lobby-showcase-ui');
    if (!lobby || lobby.__shopBtnObserver) return;

    const observer = new MutationObserver(() => {
      if (!document.getElementById('btn-open-skin-shop')) {
        ensureShopDom();
      }
    });

    observer.observe(lobby, { childList: true, subtree: true });
    lobby.__shopBtnObserver = observer;
  }

  function getCoins() {
    return typeof playerCoins === 'number' ? playerCoins : 0;
  }

  function setCoins(val) {
    if (typeof playerCoins !== 'undefined') {
      playerCoins = Math.max(0, Math.floor(val));
    }
  }

  function getSkinsList() {
    return typeof SKINS !== 'undefined' && Array.isArray(SKINS) ? SKINS : [];
  }

  function getAccessoriesList() {
    return typeof SHOP_ACCESSORIES !== 'undefined' && Array.isArray(SHOP_ACCESSORIES)
      ? SHOP_ACCESSORIES
      : [];
  }

  function getEffectsList() {
    return typeof SHOP_EFFECTS !== 'undefined' && Array.isArray(SHOP_EFFECTS)
      ? SHOP_EFFECTS
      : [];
  }

  function getAllItems() {
    const base = typeof DEFAULT_BASE_MODEL !== 'undefined' ? [DEFAULT_BASE_MODEL] : [];
    return [
      ...base,
      ...getSkinsList(),
      ...getAccessoriesList(),
      ...getEffectsList(),
      ...SHOP_PACKS
    ];
  }

  function findItemById(id) {
    return getAllItems().find(item => String(item.id) === String(id)) || null;
  }

  function getItemsByCategory(cat) {
    if (cat === 'skins') return getSkinsList();
    if (cat === 'accessories') return getAccessoriesList();
    if (cat === 'effects') return getEffectsList();
    if (cat === 'packs') return SHOP_PACKS;
    return [];
  }

  function isEquipped(item) {
    if (!item || !item.unlocked) return false;
    if (item.category === 'skins' && typeof currentSkin !== 'undefined' && currentSkin) {
      return currentSkin.id === item.id;
    }
    if (item.category === 'accessories' && item.id === 'kawaii_hat') {
      return typeof hasKawaiiHat !== 'undefined' && Boolean(hasKawaiiHat);
    }
    if (item.category === 'effects' && typeof currentEffectId !== 'undefined') {
      return currentEffectId === item.id;
    }
    return false;
  }

  function getPreviewTarget() {
    if (window.__eldashPreviewSkin) return window.__eldashPreviewSkin;
    if (typeof previewSkin !== 'undefined' && previewSkin) return previewSkin;
    if (typeof currentSkin !== 'undefined' && currentSkin) return currentSkin;
    return typeof DEFAULT_BASE_MODEL !== 'undefined'
      ? DEFAULT_BASE_MODEL
      : { id: 'base_model', name: 'Modelo Base', body: '#38bdf8', ear: '#bae6fd' };
  }

  function setPreviewTarget(skinObj) {
    if (!skinObj) return;
    window.__eldashPreviewSkin = skinObj;
    try {
      previewSkin = skinObj;
    } catch (e) {}
  }

  function getPreviewHatState() {
    if (typeof window.__eldashPreviewHat === 'boolean') return window.__eldashPreviewHat;
    if (typeof previewKawaiiHat !== 'undefined') return Boolean(previewKawaiiHat);
    return typeof hasKawaiiHat !== 'undefined' ? Boolean(hasKawaiiHat) : false;
  }

  function setPreviewHatState(val) {
    const b = Boolean(val);
    window.__eldashPreviewHat = b;
    try {
      previewKawaiiHat = b;
    } catch (e) {}
  }

  async function syncAccountWallet(payload) {
    saveShopLocalBackup();

    if (typeof savePlayerProgress === 'function') {
      try {
        savePlayerProgress(false);
      } catch (e) {}
    }

    if (typeof API_BASE !== 'undefined' && typeof AUTH_TOKEN_KEY !== 'undefined' && !isSyncingServer) {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      if (token && payload) {
        isSyncingServer = true;
        try {
          const fullPayload = {
            ...payload,
            coins: getCoins(),
            playerCoins: getCoins(),
            unlockedIds: getAllItems().filter(i => i.unlocked).map(i => i.id),
            currentSkinId: typeof currentSkin !== 'undefined' && currentSkin ? currentSkin.id : 'base_model',
            hasKawaiiHat: typeof hasKawaiiHat !== 'undefined' ? Boolean(hasKawaiiHat) : false,
            currentEffectId: typeof currentEffectId !== 'undefined' ? currentEffectId : null
          };

          const res = await fetch(`${API_BASE}/api/shop/purchase`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(fullPayload)
          });

          if (res.ok) {
            try {
              const data = await res.json();
              if (data && typeof data === 'object') {
                applySavedShopState(data.player || data.user || data);
                saveShopLocalBackup();
                if (typeof renderLobbySkins === 'function') renderLobbySkins();
                renderShop();
              }
            } catch (parseErr) {}
          }
        } catch (err) {
          console.warn('[shop.js] Falha de rede ao sincronizar com o servidor:', err);
        } finally {
          isSyncingServer = false;
        }
      }
    }
  }

  async function equipItemById(id) {
    const item = findItemById(id);
    if (!item || !item.unlocked) return;

    if (item.category === 'skins') {
      if (typeof currentSkin !== 'undefined') currentSkin = item;
      setPreviewTarget(item);
    } else if (item.id === 'kawaii_hat') {
      const nextVal = !(typeof hasKawaiiHat !== 'undefined' && hasKawaiiHat);
      if (typeof hasKawaiiHat !== 'undefined') hasKawaiiHat = nextVal;
      if (typeof hasConicalHat !== 'undefined') hasConicalHat = nextVal;
      setPreviewHatState(nextVal);
    } else if (item.category === 'effects') {
      if (typeof currentEffectId !== 'undefined') {
        currentEffectId = currentEffectId === item.id ? null : item.id;
      }
    }

    if (typeof renderLobbySkins === 'function') renderLobbySkins();
    renderShop();
    await syncAccountWallet({ equippedId: item.id, coins: getCoins() });
  }

  function drawKawaiiHatIcon(ctx, yOffset = 6) {
    const hatColor = (typeof HAT_CONFIG !== 'undefined' && HAT_CONFIG.color) || '#322a2a';
    ctx.save();
    ctx.translate(0, yOffset);

    if (typeof drawKawaiiHatShape === 'function') {
      drawKawaiiHatShape(ctx, 4, hatColor);
      ctx.restore();
      return;
    }

    ctx.fillStyle = hatColor;
    ctx.strokeStyle = '#07101f';
    ctx.lineWidth = 1.8;

    ctx.beginPath();
    ctx.roundRect(-14, -5, 28, 9.8, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawItemCardCanvas(canvas, item, idx = 0) {
    if (!canvas || !item) return;
    const ictx = canvas.getContext('2d');
    if (!ictx) return;

    const w = canvas.width;
    const h = canvas.height;
    const t = performance.now() * 0.001;
    const floatY = Math.sin(t * 2.8 + idx) * 1.1;

    ictx.clearRect(0, 0, w, h);
    ictx.save();
    ictx.translate(w * 0.5, h * 0.54 + floatY);

    if (item.category === 'accessories' || item.id === 'kawaii_hat') {
      ictx.scale(1.25, 1.25);
      drawKawaiiHatIcon(ictx, 3);
    } else if (item.category === 'skins') {
      ictx.fillStyle = item.body || '#38bdf8';
      ictx.strokeStyle = '#ffffff';
      ictx.lineWidth = 2;
      ictx.beginPath();
      ictx.roundRect(-13, -13, 26, 26, 8);
      ictx.fill();
      ictx.stroke();
    } else if (item.category === 'packs') {
      const grantedSkin = item.grants && item.grants.skinId ? findItemById(item.grants.skinId) : null;
      ictx.fillStyle = (grantedSkin && grantedSkin.body) || '#06b6d4';
      ictx.strokeStyle = '#fde047';
      ictx.lineWidth = 1.8;
      ictx.beginPath();
      ictx.roundRect(-11, -7, 22, 20, 6);
      ictx.fill();
      ictx.stroke();
      ictx.scale(0.88, 0.88);
      drawKawaiiHatIcon(ictx, -9.5);
    } else {
      ictx.fillStyle = '#fde047';
      ictx.beginPath();
      ictx.arc(0, 0, 10, 0, Math.PI * 2);
      ictx.fill();
    }

    ictx.restore();
  }

  function drawPreview() {
    const canvas = document.getElementById('shop-preview-avatar');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const skin = getPreviewTarget();
    const hat = getPreviewHatState();
    const t = performance.now() * 0.001;
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    const bob = Math.sin(t * 3.2) * 3.5;
    const scaleX = Math.max(0.32, Math.abs(Math.cos(previewSpinAngle)));
    const facing = Math.cos(previewSpinAngle) >= 0 ? 1 : -1;

    ctx.save();
    ctx.translate(w * 0.52, h * 0.60 + bob);
    ctx.scale(scaleX * 2.35, 2.35);

    if (typeof drawCharacterSprite === 'function') {
      drawCharacterSprite(ctx, skin, {
        earLift: Math.sin(t * 4) * 1.1,
        bambooSway: Math.sin(t * 3.5) * 0.5,
        facing,
        strokeColor: '#ffffff',
        lineWidth: 2,
        showTail: true,
        tailWave: Math.sin(t * 5.5) * 2.2,
        kawaiiHat: hat
      });
    } else {
      ctx.fillStyle = skin.body || '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      if (hat) drawKawaiiHatIcon(ctx, -12);
    }
    ctx.restore();

    const titleEl = document.getElementById('shop-active-skin-title');
    const subEl = document.getElementById('shop-hat-status-caption');
    const equipBtn = document.getElementById('btn-equip-preview');

    if (titleEl) titleEl.textContent = (skin && skin.name) || 'Personagem';
    if (subEl) subEl.textContent = `Kawaii Hat: ${hat ? 'Equipado' : 'Desequipado'}`;
    if (equipBtn) {
      const canEquip = shopMode === 'inventory' && skin && skin.unlocked;
      equipBtn.style.display = canEquip ? '' : 'none';
      equipBtn.textContent = isEquipped(skin) ? 'Equipado' : 'Equipar';
    }
  }

  function animateShopLoop() {
    const backdrop = document.getElementById('skin-shop-modal-backdrop');
    if (backdrop && backdrop.classList.contains('open')) {
      drawPreview();
      const grid = document.getElementById('shop-skins-grid');
      if (grid) {
        grid.querySelectorAll('canvas[data-shop-item-id]').forEach((c, i) => {
          const item = findItemById(c.getAttribute('data-shop-item-id'));
          if (item) drawItemCardCanvas(c, item, i);
        });
      }
      shopAnimFrameId = requestAnimationFrame(animateShopLoop);
    } else {
      shopAnimFrameId = null;
    }
  }

  function startShopLoop() {
    if (!shopAnimFrameId) {
      shopAnimFrameId = requestAnimationFrame(animateShopLoop);
    }
  }

  function stopShopLoop() {
    if (shopAnimFrameId) {
      cancelAnimationFrame(shopAnimFrameId);
      shopAnimFrameId = null;
    }
  }

  function syncOwnershipMenuUI() {
    const menuEl = document.getElementById('shop-ownership-menu');
    const unownedBtn = document.getElementById('filter-unowned-btn');
    const ownedBtn = document.getElementById('filter-owned-btn');
    const mineBtn = document.getElementById('tab-shop-mine');

    if (menuEl) menuEl.style.display = shopMode === 'shop' ? 'flex' : 'none';
    if (unownedBtn) unownedBtn.className = shopOwnershipFilter === 'unowned' ? 'ui-btn primary' : 'ui-btn';
    if (ownedBtn) ownedBtn.className = shopOwnershipFilter === 'owned' ? 'ui-btn primary' : 'ui-btn';
    if (mineBtn) {
      mineBtn.className = shopMode === 'inventory' ? 'ui-btn primary' : 'ui-btn';
      mineBtn.textContent = shopMode === 'inventory' ? 'Voltar à Loja' : 'Inventário';
    }
  }

  function renderShop() {
    ensureShopDom();
    syncOwnershipMenuUI();

    const grid = document.getElementById('shop-skins-grid');
    if (!grid) return;

    const coinsEl = document.getElementById('shop-coins-balance');
    if (coinsEl) coinsEl.textContent = `${getCoins()} moedas`;

    ['skins', 'accessories', 'effects', 'packs'].forEach(cat => {
      const tabBtn = document.getElementById(`cat-tab-${cat}`);
      if (tabBtn) tabBtn.classList.toggle('active', shopCategory === cat);
    });

    const sectionTitleEl = document.getElementById('shop-grid-section-title');
    const countEl = document.getElementById('shop-my-skins-count');
    const ownedTotal = getAllItems().filter(i => i.unlocked).length;

    if (sectionTitleEl) {
      if (shopMode === 'inventory') {
        sectionTitleEl.textContent = `MEU INVENTÁRIO • ${shopCategory.toUpperCase()}`;
      } else if (shopOwnershipFilter === 'owned') {
        sectionTitleEl.textContent = `JÁ COMPRADOS • ${shopCategory.toUpperCase()}`;
      } else {
        sectionTitleEl.textContent = `NÃO COMPRADOS • ${shopCategory.toUpperCase()}`;
      }
    }
    if (countEl) {
      countEl.textContent = `${ownedTotal} ITENS`;
    }

    let items = getItemsByCategory(shopCategory);
    if (shopMode === 'inventory' || shopOwnershipFilter === 'owned') {
      items = items.filter(i => Boolean(i.unlocked));
    } else {
      items = items.filter(i => !Boolean(i.unlocked));
    }

    if (!items.length) {
      let emptyText = 'Nenhum item disponível nesta categoria no momento.';
      if (shopMode === 'inventory') emptyText = 'Você ainda não tem itens desta categoria no inventário.';
      else if (shopOwnershipFilter === 'owned') emptyText = 'Você ainda não comprou itens desta categoria.';
      else emptyText = 'Você já possui todos os itens desta categoria!';

      grid.innerHTML = `<div style="grid-column:1/-1;padding:18px;text-align:center;opacity:0.75;font-size:12px;">${emptyText}</div>`;
      drawPreview();
      return;
    }

    const previewTarget = getPreviewTarget();

    grid.innerHTML = items.map(item => {
      const owned = Boolean(item.unlocked);
      const equipped = isEquipped(item);
      const previewing = Boolean(previewTarget && previewTarget.id === item.id);
      const price = typeof item.price === 'number' && item.price > 0 ? `${item.price} moedas` : 'Grátis';

      let actionHtml = '';
      if (shopMode === 'inventory') {
        actionHtml = `<button type="button" class="ui-btn ${equipped ? '' : 'primary'}" data-shop-equip="${item.id}">${equipped ? 'Equipado' : 'Equipar'}</button>`;
      } else if (owned) {
        actionHtml = `<span class="shop-skin-badge owned">Você já possui esse item</span>`;
      } else {
        actionHtml = `<button type="button" class="ui-btn primary" data-shop-buy="${item.id}">Comprar (${price})</button>`;
      }

      return `
        <div class="shop-skin-item ${equipped ? 'equipped' : ''} ${previewing ? 'previewing' : ''}" data-shop-preview="${item.id}">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
            <canvas width="52" height="52" data-shop-item-id="${item.id}" style="width:52px;height:52px;border-radius:8px;background:rgba(8,18,36,0.85);border:1px solid rgba(125,211,252,0.28);flex-shrink:0;"></canvas>
            <strong>${item.name}</strong>
          </div>
          ${actionHtml}
        </div>
      `;
    }).join('');

    grid.querySelectorAll('canvas[data-shop-item-id]').forEach((c, i) => {
      const item = findItemById(c.getAttribute('data-shop-item-id'));
      if (item) drawItemCardCanvas(c, item, i);
    });

    grid.querySelectorAll('[data-shop-preview]').forEach(el => {
      el.addEventListener('click', () => {
        const item = findItemById(el.getAttribute('data-shop-preview'));
        if (!item) return;
        if (item.category === 'skins') {
          setPreviewTarget(item);
        } else if (item.id === 'kawaii_hat') {
          setPreviewHatState(!getPreviewHatState());
        } else if (item.category === 'packs' && item.grants && item.grants.skinId) {
          const grantedSkin = findItemById(item.grants.skinId);
          if (grantedSkin) setPreviewTarget(grantedSkin);
          if (item.grants.accessoryId === 'kawaii_hat') setPreviewHatState(true);
        }
        previewSpinAngle = 0;
        renderShop();
      });
    });

    grid.querySelectorAll('[data-shop-buy]').forEach(btn => {
      btn.addEventListener('click', async ev => {
        ev.stopPropagation();
        const item = findItemById(btn.getAttribute('data-shop-buy'));
        if (!item || item.unlocked) return;

        const cost = typeof item.price === 'number' && item.price > 0 ? item.price : 0;
        if (getCoins() < cost) return;

        setCoins(getCoins() - cost);
        item.unlocked = true;

        if (item.category === 'packs' && item.grants) {
          if (item.grants.skinId) {
            const s = findItemById(item.grants.skinId);
            if (s) s.unlocked = true;
          }
          if (item.grants.accessoryId) {
            const a = findItemById(item.grants.accessoryId);
            if (a) a.unlocked = true;
          }
        }

        if (typeof renderLobbySkins === 'function') renderLobbySkins();
        renderShop();
        await syncAccountWallet({ itemId: item.id, coins: getCoins() });
      });
    });

    grid.querySelectorAll('[data-shop-equip]').forEach(btn => {
      btn.addEventListener('click', async ev => {
        ev.stopPropagation();
        await equipItemById(btn.getAttribute('data-shop-equip'));
      });
    });

    drawPreview();
  }

  function openShopModalNow() {
    ensureShopDom();
    watchLobbyDockForShopButton();
    loadShopLocalBackup();
    const backdrop = document.getElementById('skin-shop-modal-backdrop');
    if (!backdrop) return;

    shopMode = 'shop';
    setPreviewTarget(typeof currentSkin !== 'undefined' && currentSkin ? currentSkin : getPreviewTarget());
    setPreviewHatState(typeof hasKawaiiHat !== 'undefined' ? hasKawaiiHat : false);
    renderShop();

    backdrop.style.setProperty('display', 'flex', 'important');
    backdrop.style.setProperty('z-index', '99999', 'important');
    backdrop.style.setProperty('pointer-events', 'auto', 'important');
    backdrop.classList.add('open');

    const card = backdrop.querySelector('.modal-card');
    if (card) {
      card.style.setProperty('display', 'flex', 'important');
      card.style.setProperty('flex-direction', 'column', 'important');
      card.style.setProperty('opacity', '1', 'important');
      card.style.setProperty('visibility', 'visible', 'important');
      card.style.setProperty('pointer-events', 'auto', 'important');
    }

    startShopLoop();
  }

  function closeShopModalNow() {
    stopShopLoop();
    const backdrop = document.getElementById('skin-shop-modal-backdrop');
    if (backdrop) {
      backdrop.classList.remove('open');
      backdrop.style.setProperty('display', 'none', 'important');
    }
    shopMode = 'shop';
    if (previewSpinTimer) {
      clearInterval(previewSpinTimer);
      previewSpinTimer = null;
    }
  }

  function installShopGlobals() {
    window.setShopCategoryTab = function (cat) {
      shopCategory = cat;
      renderShop();
    };

    window.setShopSectionTab = function (section) {
      shopMode = section === 'mine' ? 'inventory' : 'shop';
      renderShop();
    };

    window.setShopOwnershipFilter = function (filter) {
      shopMode = 'shop';
      shopOwnershipFilter = filter === 'owned' ? 'owned' : 'unowned';
      renderShop();
    };

    window.rotateShopPreview360 = function () {
      if (previewSpinTimer) clearInterval(previewSpinTimer);
      let step = 0;
      const steps = 20;
      previewSpinTimer = setInterval(() => {
        step++;
        previewSpinAngle += (Math.PI * 2) / steps;
        drawPreview();
        if (step >= steps) {
          clearInterval(previewSpinTimer);
          previewSpinTimer = null;
          previewSpinAngle = 0;
          drawPreview();
        }
      }, 24);
    };

    window.equipSkinFromShop = function (id) {
      const targetId = id || (getPreviewTarget() && getPreviewTarget().id);
      if (targetId) equipItemById(targetId);
    };

    window.openSkinShopModal = openShopModalNow;
    window.closeSkinShopModal = closeShopModalNow;
    window.renderSkinShopModal = renderShop;
  }

  function handleShopTrigger(ev) {
    const btn = ev.target && ev.target.closest ? ev.target.closest('#btn-open-skin-shop') : null;
    if (!btn) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    installShopGlobals();
    openShopModalNow();
  }

  document.addEventListener('pointerdown', handleShopTrigger, true);
  document.addEventListener('click', handleShopTrigger, true);

  installShopGlobals();
  ensureShopDom();
  watchLobbyDockForShopButton();
  loadShopLocalBackup();

  document.addEventListener('DOMContentLoaded', () => {
    installShopGlobals();
    ensureShopDom();
    watchLobbyDockForShopButton();
    loadShopLocalBackup();
  });

  window.addEventListener('load', () => {
    installShopGlobals();
    ensureShopDom();
    watchLobbyDockForShopButton();
    loadShopLocalBackup();
    if (typeof renderLobbySkins === 'function') {
      try {
        renderLobbySkins();
      } catch (e) {}
    }
  });
})();
