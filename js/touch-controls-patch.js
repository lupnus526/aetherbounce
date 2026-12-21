(function () {
  const leftBtn = document.getElementById('btn-left');
  const rightBtn = document.getElementById('btn-right');
  const dashBtn = document.getElementById('btn-dash');
  const jumpBtn = document.getElementById('btn-jump');

  function setKeyState(code, key, pressed) {
    const type = pressed ? 'keydown' : 'keyup';
    const ev = new KeyboardEvent(type, {
      code,
      key,
      bubbles: true,
      cancelable: true
    });
    window.dispatchEvent(ev);
    document.dispatchEvent(ev);
  }

  function bindHoldButton(btn, code, key, flagName) {
    if (!btn) return;
    let active = false;

    const press = (e) => {
      e.preventDefault();
      if (active) return;
      active = true;
      btn.classList.add('is-pressed');
      if (flagName && typeof window[flagName] === 'boolean') window[flagName] = true;
      if (typeof btn.setPointerCapture === 'function' && e.pointerId !== undefined) {
        try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      }
      setKeyState(code, key, true);
    };

    const release = (e) => {
      if (e) e.preventDefault();
      if (!active) return;
      active = false;
      btn.classList.remove('is-pressed');
      if (flagName && typeof window[flagName] === 'boolean') window[flagName] = false;
      setKeyState(code, key, false);
    };

    btn.addEventListener('pointerdown', press, { passive: false });
    btn.addEventListener('pointerup', release, { passive: false });
    btn.addEventListener('pointercancel', release, { passive: false });
    btn.addEventListener('lostpointercapture', release);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function bindActionButton(btn, code, key, fnCandidates) {
    if (!btn) return;
    let lastTrigger = 0;

    const trigger = (e) => {
      e.preventDefault();
      const now = performance.now();
      if (now - lastTrigger < 90) return;
      lastTrigger = now;

      btn.classList.add('is-pressed');
      setTimeout(() => btn.classList.remove('is-pressed'), 120);

      for (const name of fnCandidates) {
        if (typeof window[name] === 'function') {
          try {
            window[name]();
            return;
          } catch (_) {}
        }
      }

      setKeyState(code, key, true);
      setTimeout(() => setKeyState(code, key, false), 60);
    };

    btn.addEventListener('pointerdown', trigger, { passive: false });
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  bindHoldButton(leftBtn, 'ArrowLeft', 'ArrowLeft', 'touchLeftHeld');
  bindHoldButton(rightBtn, 'ArrowRight', 'ArrowRight', 'touchRightHeld');
  bindActionButton(dashBtn, 'ShiftLeft', 'Shift', ['triggerDash', 'performDash', 'doDash']);
  bindActionButton(jumpBtn, 'Space', ' ', ['triggerJump', 'performJump', 'doJump']);
})();