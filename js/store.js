(function () {
  const SHOP_ITEM_META = {
    cyan_rat: { category: 'skins', price: 0, accent: '#38bdf8' },
    sakura_rat: { category: 'skins', price: 1, accent: '#f472b6' },
    amber_rat: { category: 'skins', price: 2, accent: '#fbbf24' },
    mint_rat: { category: 'skins', price: 3, accent: '#34d399' },
    violet_rat: { category: 'skins', price: 4, accent: '#c084fc' },
    crimson_rat: { category: 'skins', price: 6, accent: '#f87171' },
    conical_hat_acc: { category: 'accessories', price: 0, accent: '#f59e0b' },
    trail_spark_eff: { category: 'effects', price: 2, accent: '#fde047' },
    trail_sakura_eff: { category: 'effects', price: 3, accent: '#fbcfe8' }
  };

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
      id: 'cyan_rat', name: 'Aether Ciano',
      body: '#38bdf8', ear: '#bae6fd', hat: '#f59e0b', hatShade: '#d97706'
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

  function ensurePreviewState() {
    const catalog = getSkinCatalog();
    const base = getCurrentSkinObj();
    if (!window.previewSkin || !catalog.some(s => s.id === window.previewSkin.id)) {
      window.previewSkin = { ...base };
    }
    return window.previewSkin;
  }

  function getOwnedSkinIds() {
    try {
      if (typeof player !== 'undefined' && player && Array.isArray(player.ownedSkins)) {
        return new Set(player.ownedSkins);
      }
    } catch (e) {}
    return new Set(getSkinCatalog().map(s => s.id));
  }

  function getHatEquippedState() {
    try {
      if (typeof hasConicalHat !== 'undefined') return Boolean(hasConicalHat);
    } catch (e) {}
    return true;
  }

  function setHatEquippedState(value) {
    try {
      if (typeof hasConicalHat !== 'undefined') hasConicalHat = Boolean(value);
      if (typeof syncHatVisuals === 'function') syncHatVisuals();
      if (typeof savePlayerProgress === 'function') savePlayerProgress(false);
      if (typeof renderLobbySkins === 'function') renderLobbySkins();
    } catch (e) {
      console.warn('Não foi possível atualizar o chapéu:', e);
    }
  }

  function paintCardBackdrop(canvas, skinObj, index) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width || 180, h = canvas.height || 120;
    const accent = (SHOP_ITEM_META[skinObj.id] || {}).accent || skinObj.body || '#38bdf8';
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.globalAlpha = .16;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(w * (.25 + (index % 3) * .22), h * .35, Math.max(w, h) * .38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = skinObj.ear || '#bae6fd';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, h * (.72 + (index % 2) * .08));
    ctx.quadraticCurveTo(w * .5, h * .45, w, h * .78);
    ctx.stroke();
    ctx.restore();
  }

  function drawShopFittingStage() {
    const canvas = document.getElementById('shop-preview-avatar');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const skin = ensurePreviewState();
    const hatOn = getHatEquippedState();
    const t = performance.now() * .001;
    const w = canvas.width, h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    ctx.save();
    ctx.strokeStyle = 'rgba(125,211,252,.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(w * .5, h * .78, w * .28, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const bob = Math.sin(t * 3.2) * 3;
    const scaleX = Math.max(.28, Math.abs(Math.cos(previewSpinAngle)));
    ctx.save();
    ctx.translate(w * .5, h * .56 + bob);
    ctx.scale(scaleX * 1.65, 1.65);
    try {
      if (typeof drawCharacterSprite === 'function') {
        drawCharacterSprite(ctx, skin, {
          earLift: Math.sin(t * 4) * 1.2,
          bambooSway: Math.sin(t * 3.5) * .6,
          facing: Math.cos(previewSpinAngle) >= 0 ? 1 : -1,
          strokeColor: '#fff', lineWidth: 2, showTail: true,
          tailWave: Math.sin(t * 5.5) * 2.2, conicalHat: hatOn
        });
      } else {
        ctx.fillStyle = skin.body || '#38bdf8';
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      }
    } catch (e) {
      ctx.fillStyle = skin.body || '#38bdf8';
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    const title = document.getElementById('shop-active-skin-title');
    const subtitle = document.getElementById('shop-hat-status-caption');
    const equipBtn = document.getElementById('btn-equip-preview');
    const active = getCurrentSkinObj();
    const owned = getOwnedSkinIds();
    if (title) title.textContent = skin.name || 'Personagem';
    if (subtitle) subtitle.textContent = `Conical Hat: ${hatOn ? 'Equipado' : 'Desequipado'}`;
    if (equipBtn) {
      const equipped = active && active.id === skin.id;
      const isOwned = owned.has(skin.id);
      const price = (SHOP_ITEM_META[skin.id] || {}).price || 0;
      equipBtn.textContent = equipped ? 'Equipado' : (isOwned ? 'Equipar' : `Desbloquear (${price} vitórias)`);
      equipBtn.disabled = Boolean(equipped);
    }
  }

  window.drawShopFittingStage = drawShopFittingStage;

  window.rotateShopPreview360 = function () {
    if (previewSpinTimer) clearInterval(previewSpinTimer);
    let steps = 0;
    const total = 24;
    previewSpinTimer = setInterval(() => {
      steps++;
      previewSpinAngle += Math.PI * 2 / total;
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
    drawShopFittingStage();
    renderSkinShopModal();
  };

  window.equipSkinFromShop = function (id) {
    const found = getSkinCatalog().find(s => s.id === id);
    if (!found) return;
    const owned = getOwnedSkinIds();
    const meta = SHOP_ITEM_META[id] || { price: 0 };
    if (!owned.has(id)) {
      const wins = (typeof player !== 'undefined' && player) ? Number(player.matchWins) || 0 : 0;
      if (wins < meta.price) {
        if (typeof showBanner === 'function') showBanner('VITÓRIAS INSUFICIENTES', `Você precisa de ${meta.price} vitória(s) para desbloquear ${found.name}.`, 1600);
        return;
      }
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
    const catalog = getSkinCatalog();
    const owned = getOwnedSkinIds();
    const active = getCurrentSkinObj();
    const preview = ensurePreviewState();

    ['skins', 'accessories', 'effects'].forEach(cat => {
      const el = document.getElementById(`cat-tab-${cat}`);
      if (el) el.classList.toggle('active', activeShopTab === cat);
    });
    const shopTab = document.getElementById('tab-shop-catalog');
    const mineTab = document.getElementById('tab-shop-mine');
    if (shopTab) shopTab.classList.toggle('active', activeShopSection === 'shop');
    if (mineTab) mineTab.classList.toggle('active', activeShopSection === 'mine');

    const hatOn = getHatEquippedState();
    const hatBtn = document.getElementById('btn-toggle-conical-hat');
    const hatBadge = document.getElementById('shop-hat-badge');
    if (hatBtn) {
      hatBtn.textContent = hatOn ? 'Desequipar' : 'Equipar';
      hatBtn.classList.toggle('equipped', hatOn);
      hatBtn.onclick = () => {
        setHatEquippedState(!getHatEquippedState());
        drawShopFittingStage();
        renderSkinShopModal();
      };
    }
    if (hatBadge) hatBadge.textContent = hatOn ? 'Ativo' : 'Inativo';

    let items = activeShopTab === 'skins' ? catalog : [];
    if (activeShopSection === 'mine') items = items.filter(item => owned.has(item.id));
    const title = document.getElementById('shop-grid-section-title');
    const count = document.getElementById('shop-my-skins-count');
    if (title) title.textContent = activeShopTab === 'skins'
      ? (activeShopSection === 'mine' ? 'Minhas Skins' : 'Catálogo de Skins')
      : (activeShopTab === 'accessories' ? 'Acessórios' : 'Efeitos');
    if (count) count.textContent = `${owned.size}/${catalog.length} Skins`;

    if (!items.length) {
      grid.innerHTML = `<div class="shop-empty-state">${activeShopTab === 'skins' ? 'Você ainda não possui skins nesta lista.' : 'Novos itens desta categoria serão adicionados em uma próxima atualização.'}</div>`;
      drawShopFittingStage();
      return;
    }

    grid.innerHTML = items.map((skin) => {
      const equipped = active && active.id === skin.id;
      const isPreview = preview && preview.id === skin.id;
      const isOwned = owned.has(skin.id);
      const price = (SHOP_ITEM_META[skin.id] || {}).price || 0;
      const label = isOwned ? (equipped ? 'EQUIPADA' : 'OBTIDA') : (price === 0 ? 'GRÁTIS' : `${price} VITÓRIA${price > 1 ? 'S' : ''}`);
      return `<div class="shop-skin-item ${equipped ? 'equipped' : ''} ${isPreview ? 'previewing' : ''}" data-shop-skin="${skin.id}">
        <canvas class="shop-card-bg-canvas" width="180" height="120"></canvas>
        <div class="shop-skin-top"><span class="shop-skin-price">${label}</span></div>
        <canvas class="shop-skin-avatar" data-skin-id="${skin.id}" width="96" height="96"></canvas>
        <div class="shop-skin-name">${String(skin.name || 'Skin').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}</div>
        <button type="button" class="shop-skin-action-btn ${equipped ? 'equipped' : 'equip'}" data-equip-skin="${skin.id}" ${equipped ? 'disabled' : ''}>${equipped ? 'Equipado' : (isOwned ? 'Equipar' : 'Desbloquear')}</button>
      </div>`;
    }).join('');

    grid.querySelectorAll('.shop-skin-item').forEach(card => {
      const id = card.getAttribute('data-shop-skin');
      card.addEventListener('click', () => window.previewSkinInShop(id));
      const bg = card.querySelector('.shop-card-bg-canvas');
      const skin = catalog.find(item => item.id === id);
      paintCardBackdrop(bg, skin, catalog.indexOf(skin));
    });
    grid.querySelectorAll('[data-equip-skin]').forEach(button => {
      button.addEventListener('click', event => {
        event.stopPropagation();
        window.equipSkinFromShop(button.getAttribute('data-equip-skin'));
      });
    });
    grid.querySelectorAll('.shop-skin-avatar').forEach(canvas => {
      const skin = catalog.find(item => item.id === canvas.dataset.skinId);
      try {
        if (typeof drawAvatarPortrait === 'function') drawAvatarPortrait(canvas, skin, hatOn);
        else {
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = skin.body || '#38bdf8';
          ctx.beginPath(); ctx.arc(48, 48, 28, 0, Math.PI * 2); ctx.fill();
        }
      } catch (e) {}
    });
    drawShopFittingStage();
  }

  window.renderSkinShopModal = renderSkinShopModal;

  window.openSkinShopModal = function () {
    const backdrop = document.getElementById('skin-shop-modal-backdrop');
    if (!backdrop) return;
    ensurePreviewState();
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
      window.equipSkinFromShop(skin.id);
    });
    if (rotateBtn) rotateBtn.addEventListener('click', window.rotateShopPreview360);
    if (backdrop) {
      window.setInterval(() => {
        if (backdrop.classList.contains('open')) drawShopFittingStage();
      }, 50);
    }
  });
})();