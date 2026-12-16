(() => {
  const mouse = window.matchMedia('(hover: hover) and (pointer: fine)');
  const forcedColors = window.matchMedia('(forced-colors: active)');
  const dot = document.createElement('div');
  dot.className = 'boes-cursor';
  dot.setAttribute('aria-hidden', 'true');
  dot.hidden = true;
  document.body.append(dot);
  function hide() {
    dot.hidden = true;
    document.documentElement.classList.remove('boes-cursor-active');
  }
  document.addEventListener('pointermove', event => {
    if (!mouse.matches || forcedColors.matches || event.pointerType !== 'mouse' ||
        event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) {
      hide();
      return;
    }
    // A project dialog occupies the browser's top layer. Keep the dot there too.
    const surface = event.target.closest('dialog[open]') || document.body;
    if (dot.parentElement !== surface) surface.append(dot);
    dot.style.left = event.clientX + 'px';
    dot.style.top = event.clientY + 'px';
    dot.hidden = false;
    document.documentElement.classList.add('boes-cursor-active');
  }, { passive: true });
  document.addEventListener('pointerout', event => { if (!event.relatedTarget) hide(); });
  document.addEventListener('pointerdown', event => { if (event.pointerType !== 'mouse') hide(); }, { passive: true });
  document.addEventListener('keydown', hide);
  document.addEventListener('visibilitychange', hide);
  document.addEventListener('close', hide, true);
  window.addEventListener('blur', hide);
  mouse.addEventListener('change', hide);
  forcedColors.addEventListener('change', hide);
})();
