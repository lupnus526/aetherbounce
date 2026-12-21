(function () {
  const leftBtn = document.getElementById('btn-left');
  const rightBtn = document.getElementById('btn-right');
  const dashBtn = document.getElementById('btn-dash');
  const jumpBtn = document.getElementById('btn-jump');

  const activeHolds = new Map();

  function dispatchKey(type, opts) {
    const ev = new KeyboardEvent(type, {
      key: opts.key,
      code: opts.code,
      keyCode: opts.keyCode,
      which: opts.keyCode,
      bubbles: true,
      cancelable: true
    });
    try { Object.defineProperty(ev, 'keyCode', { get: () => opts.keyCode }); } catch (_) {}
    try { Object.defineProperty(ev, 'which', { get: () => opts.keyCode }); } catch (_) {}
    window.dispatchEvent(ev);
    document.dispatchEvent(ev);
  }

  function callFirstGlobal(names) {
    for (const name of names) {
      if (typeof window[name] === 'function') {
        try {
          window[name]();
          return true;
        } catch (_) {}
      }
    }
    return false;
  }

  function setInputFlags(keys, value) {
    const containers = [window.keys, window.input, window.inputState, window.heldKeys].filter(Boolean);
    for (const obj of containers) {
      for (const k of keys) {
        if (k in obj) obj[k] = value;
      }
    }
  }

  function holdStart(id, spec, btn, pointerId) {
    if (activeHolds.get(id)) return;
    activeHolds.set(id, true);
    if (btn) {
      btn.classList.add('is-pressed');
      if (pointerId !== undefined && typeof btn.setPointerCapture === 'function') {
        try { btn.setPointerCapture(pointerId); } catch (_) {}
      }
    }
    setInputFlags(spec.flags, true);
    dispatchKey('keydown', spec);
  }

  function holdEnd(id, spec, btn) {
    if (!activeHolds.get(id)) return;
    activeHolds.set(id, false);
    if (btn) btn.classList.remove('is-pressed');
    setInputFlags(spec.flags, false);
    dispatchKey('keyup', spec);
  }

  function bindHold(btn, id, spec) {
    if (!btn) return;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      holdStart(id, spec, btn, e.pointerId);
    }, { passive: false });

    const release = (e) => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      holdEnd(id, spec, btn);
    };
    btn.addEventListener('pointerup', release, { passive: false });
    btn.addEventListener('pointercancel', release, { passive: false });
    btn.addEventListener('lostpointercapture', release);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function bindPulse(btn, id, spec, fnNames) {
    if (!btn) return;
    let lastAt = 0;

    const fire = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const now = performance.now();
      if (now - lastAt < 75) return;
      lastAt = now;

      btn.classList.add('is-pressed');
      setTimeout(() => btn.classList.remove('is-pressed'), 120);

      setInputFlags(spec.flags, true);
      const called = callFirstGlobal(fnNames);
      dispatchKey('keydown', spec);

      setTimeout(() => {
        setInputFlags(spec.flags, false);
        dispatchKey('keyup', spec);
      }, called ? 30 : 85);
    };

    btn.addEventListener('pointerdown', fire, { passive: false });
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  bindHold(leftBtn, 'left', { code: 'ArrowLeft', key: 'ArrowLeft', keyCode: 37, flags: ['ArrowLeft', 'left', 'a', 'A'] });
  bindHold(rightBtn, 'right', { code: 'ArrowRight', key: 'ArrowRight', keyCode: 39, flags: ['ArrowRight', 'right', 'd', 'D'] });

  bindPulse(
    dashBtn,
    'dash',
    { code: 'ShiftLeft', key: 'Shift', keyCode: 16, flags: ['ShiftLeft', 'Shift', 'dash'] },
    ['triggerDash', 'performDash', 'doDash', 'startDash', 'useDash', 'triggerDoubleDash']
  );

  bindPulse(
    jumpBtn,
    'jump',
    { code: 'Space', key: ' ', keyCode: 32, flags: ['Space', ' ', 'jump', 'ArrowUp', 'w', 'W'] },
    ['triggerJump', 'performJump', 'doJump', 'tryJump', 'triggerDoubleJump', 'doDoubleJump']
  );

  window.__eldashTouchDebug = {
    inspectGlobals() {
      return Object.keys(window).filter((k) => /jump|dash|input|key|player/i.test(k));
    }
  };
})();
