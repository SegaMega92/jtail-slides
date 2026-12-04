// Earlier editions stored text edits by position. Keep the draft and move
// edits for unchanged fields before the presentation restores the expanded guide.
(() => {
  const key = 'jtail-slides-visual-guide:' + location.pathname;
  try {
    const original = localStorage.getItem(key);
    if (!original) return;
    const saved = JSON.parse(original);
    const legacy = Array.isArray(saved);
    const fields = legacy ? saved : saved?.fields;
    if (!Array.isArray(fields)) return;
    const current = [...document.querySelectorAll('[data-edit]')];
    const migrated = current.map(() => null);
    // Each triple describes a run of identical fields in the old and new editions.
    const editions = {
      98: {key: '12-slides', runs: [[0, 0, 2], [6, 5, 1], [14, 37, 1], [16, 40, 1], [20, 51, 12], [62, 102, 12], [74, 132, 24]]},
      134: {key: '17-slides', runs: [[0, 0, 10], [10, 12, 81], [98, 102, 12], [110, 132, 24]]}
    };
    const edition = editions[fields.length];
    if (!edition) return;
    for (const [oldStart, newStart, length] of edition.runs) {
      for (let offset = 0; offset < length; offset++) {
        const value = fields[oldStart + offset];
        const index = newStart + offset;
        if (typeof value === 'string' && (!legacy || value !== current[index].textContent)) {
          migrated[index] = value;
        }
      }
    }
    localStorage.setItem(key + ':' + edition.key, original);
    localStorage.setItem(key, JSON.stringify({version: 2, fields: migrated}));
  } catch { /* The guide also works with browser storage disabled. */ }
})();

/* === One dispatch, one delivery, one counter update === */
(() => {
  const slide = document.querySelector('.slide.motion');
  const route = slide.querySelector('#guide-route');
  const dot = slide.querySelector('#guide-dot');
  const count = slide.querySelector('#guide-count');
  const indicator = slide.querySelector('#net-indicator');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const length = route.getTotalLength();
  const clamp = value => Math.max(0, Math.min(1, value));
  let frame = 0;
  let timer = 0;
  let playingAllowed = false;
  let printing = false;

  function still() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    dot.setAttribute('opacity', '0');
    indicator.setAttribute('opacity', '0');
    count.removeAttribute('transform');
    count.removeAttribute('opacity');
    count.textContent = '37';
  }

  // Restore the starting figure behind a brief fade after the result has been held.
  function resetForLoop() {
    const start = performance.now();
    function fade(now) {
      const progress = clamp((now - start) / 360);
      count.setAttribute('opacity', String(Math.abs(1 - progress * 2)));
      if (progress >= .5) count.textContent = '24';
      if (progress < 1) frame = requestAnimationFrame(fade);
      else play();
    }
    frame = requestAnimationFrame(fade);
  }

  function play() {
    if (!playingAllowed) return;
    count.setAttribute('opacity', '1');
    count.textContent = '24';
    const start = performance.now();
    function draw(now) {
      const travel = clamp((now - start - 470) / 940);
      const arrival = clamp((now - start - 1410) / 430);
      if (travel > 0 && travel < 1) {
        const eased = travel * travel * (3 - 2 * travel);
        const point = route.getPointAtLength(length * eased);
        dot.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ')');
        dot.setAttribute('opacity', '1');
      } else {
        dot.setAttribute('opacity', '0');
      }
      if (travel === 1) {
        indicator.setAttribute('opacity', String(1 - arrival));
        // A single damped rebound in the display's own plane marks contact.
        const displacement = 3.6 * Math.sin(2 * Math.PI * arrival) * (1 - arrival) ** 2;
        count.setAttribute('transform', 'translate(0 ' + displacement + ')');
        count.textContent = String(24 + Math.round(13 * (1 - (1 - arrival) ** 2)));
      }
      if (arrival < 1) frame = requestAnimationFrame(draw);
      else timer = setTimeout(resetForLoop, 1850);
    }
    frame = requestAnimationFrame(draw);
  }

  function sync() {
    const allowed = slide.classList.contains('active') && !document.hidden && !printing &&
      !reduced.matches && !document.documentElement.classList.contains('launch-static');
    if (allowed === playingAllowed) return;
    playingAllowed = allowed;
    if (allowed) play();
    else still();
  }

  document.addEventListener('slidechange', sync);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  addEventListener('beforeprint', () => { printing = true; sync(); });
  addEventListener('afterprint', () => { printing = false; sync(); });
})();

// Build the enlarged specimen only while it is open, keeping exports and print clean.
document.addEventListener('click', event => {
  const trigger = event.target.closest('.atlas-zoom');
  if (!trigger) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'atlas-lightbox';
  dialog.setAttribute('aria-label', trigger.getAttribute('aria-label'));
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Закрыть';
  close.addEventListener('click', () => dialog.close());
  dialog.append(close, trigger.querySelector('svg').cloneNode(true));
  dialog.addEventListener('keydown', e => e.stopPropagation());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('wheel', e => e.stopPropagation(), {passive: true});
  dialog.addEventListener('touchstart', e => e.stopPropagation(), {passive: true});
  dialog.addEventListener('touchend', e => e.stopPropagation(), {passive: true});
  dialog.addEventListener('close', () => { dialog.remove(); trigger.focus(); }, {once: true});
  document.body.append(dialog);
  dialog.showModal();
});
