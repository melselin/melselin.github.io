// The silent clips play while they are on the screen, unless the visitor prefers less motion or has paused them.
(() => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const seen = new IntersectionObserver((list) => {
    for (const { target: v, isIntersecting } of list) {
      if (isIntersecting) { if (!v.stopped) v.play().catch(() => {}); }
      else if (!v.paused) { v.away = true; v.pause(); }
    }
  }, { threshold: 0.5 });
  for (const v of document.querySelectorAll('video.loop')) {
    v.addEventListener('pause', () => { v.stopped = !v.away; v.away = false; });
    v.addEventListener('play', () => { v.stopped = false; });
    seen.observe(v);
  }
})();
