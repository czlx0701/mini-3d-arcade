(() => {
  const root = document.documentElement;
  const viewport = window.visualViewport;
  const landscape = matchMedia('(orientation: landscape)');
  let pending, settle;
  function measure() {
    if (viewport && Math.abs(viewport.scale - 1) > 0.01) return;
    const height = Math.floor(Math.min(innerHeight, viewport?.height || innerHeight));
    if (height > 0) root.style.setProperty('--play-height', height + 'px');
  }
  function refresh() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(measure);
  }
  function rotate() {
    // Safari can restore the portrait scroll position after the first resize.
    const align = () => {
      measure();
      if (landscape.matches && (!viewport || Math.abs(viewport.scale - 1) < 0.01)) {
        window.scrollTo(0, 0);
      }
    };
    requestAnimationFrame(align);
    clearTimeout(settle);
    settle = setTimeout(align, 350);
  }
  landscape.addEventListener('change', rotate);
  window.addEventListener('resize', refresh);
  window.addEventListener('pageshow', refresh);
  viewport?.addEventListener('resize', refresh);
  document.addEventListener('contextmenu', event => {
    if ((event.pointerType === 'touch' || matchMedia('(pointer: coarse)').matches)
        && !event.target.closest('input,textarea,[contenteditable="true"]')) event.preventDefault();
  });
  measure();
})();
