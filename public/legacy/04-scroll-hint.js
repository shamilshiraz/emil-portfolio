/* scroll hint: whenever the visitor sits still at the top for 5s, show "Scroll ↓" under the words and ease the page
   down a little and back so the box between "Emil" and "Hassan" opens and closes (a bounce). It keeps repeating every
   5s of stillness. Scrolling, clicking, touching or a key press interrupts it; it comes back after 5s still at the top. */
(function () {
  var track = document.getElementById('track'), stage = document.getElementById('stage');
  if (!track || !stage) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var IDLE = 3000;                       // ms of stillness before the hint
  var timer = 0, raf = 0, pulsing = false, ready = false;
  var ease = function (t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };

  // the "Scroll ↓" label under the words
  var css = document.createElement('style');
  css.textContent =
    '.scroll-cue{position:absolute;left:50%;bottom:clamp(22px,4vh,44px);transform:translateX(-50%);z-index:5;' +
    'font:400 clamp(11px,1vw,13px)/1 var(--font-mono,ui-monospace,monospace);letter-spacing:.14em;text-transform:uppercase;' +
    'color:#000;opacity:0;transition:opacity .6s ease;pointer-events:none;white-space:nowrap}' +
    '.scroll-cue.on{opacity:.75}' +
    '.scroll-cue i{display:inline-block;font-style:normal;margin-left:.6em;animation:cueBob 1.4s ease-in-out infinite}' +
    '@keyframes cueBob{50%{transform:translateY(4px)}}' +
    '@media (prefers-reduced-motion: reduce){.scroll-cue i{animation:none}}';
  document.head.appendChild(css);
  var cue = document.createElement('div');
  cue.className = 'scroll-cue';
  cue.setAttribute('aria-hidden', 'true');
  cue.innerHTML = 'Scroll<i>↓</i>';
  stage.appendChild(cue);

  function atTop() { return scrollY <= 4; }
  function schedule() { clearTimeout(timer); if (ready) timer = setTimeout(idle, IDLE); }

  function idle() {
    if (!atTop()) { schedule(); return; }
    cue.classList.add('on');
    if (reduce) { schedule(); return; }
    pulse();
  }

  function pulse() {
    pulsing = true;
    var peak = (track.offsetHeight - stage.clientHeight) * .17, up = 1000, hold = 350, down = 1100, t0 = performance.now();
    (function step(now) {
      if (!pulsing) return;
      var t = now - t0, y;
      if (t < up) y = peak * ease(t / up);
      else if (t < up + hold) y = peak;
      else if (t < up + hold + down) y = peak * (1 - ease((t - up - hold) / down));
      else { scrollTo({ top: 0, behavior: 'instant' }); pulsing = false; schedule(); return; }
      scrollTo({ top: y, behavior: 'instant' });
      raf = requestAnimationFrame(step);
    })(t0);
  }

  // real input interrupts the bounce and restarts the 5s countdown
  function interrupt() {
    if (pulsing) { pulsing = false; cancelAnimationFrame(raf); }
    schedule();
  }
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (e) { addEventListener(e, interrupt, { passive: true }); });

  // the label goes away once the visitor scrolls down themselves
  addEventListener('scroll', function () {
    if (!pulsing && !atTop()) { cue.classList.remove('on'); schedule(); }
  }, { passive: true });

  document.addEventListener('loader:done', function () { ready = true; schedule(); });
})();
