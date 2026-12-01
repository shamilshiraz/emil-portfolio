import React, { useEffect, useRef, useState } from 'react';
import '../styles/manifesto-read.css';

const LINE_1 = 'I connect dots that';
const LINE_2 = 'weren’t meant to meet.';
// [brackets] = the underlined words that take over the screen on hover
const BODY =
  'I do my best work bringing order to chaos connecting [ideas], turning loose thoughts into something tangible, building brands with a [point of view], or creating experiences that make people [feel] something.';

// What fills the screen when each word is hovered.
// Placeholder photos from Unsplash. Swap for your own: put files in public/hover/ and use e.g. /hover/ideas.jpg (videos: .mp4 / .webm).
// Until a file exists, the background colour is shown instead.
const MEDIA = {
  'ideas':         { src: 'https://images.unsplash.com/photo-1761318120543-2ad58b4dc1df?w=1920&q=80&auto=format&fit=crop',         bg: '#111111' },
  'point of view': { src: 'https://images.unsplash.com/photo-1517920366573-9d35a519b7c2?w=1920&q=80&auto=format&fit=crop', bg: '#C70119' },
  'feel':          { src: 'https://images.unsplash.com/photo-1578946956849-3b335519f039?w=1920&q=80&auto=format&fit=crop',          bg: '#E8A317' },
};

const isVideo = (src) => /\.(mp4|webm|mov)$/i.test(src);

const words = (text) =>
  text.split(' ').map((w, i) => (
    <React.Fragment key={i}>
      <span className="rw">{w}</span>{' '}
    </React.Fragment>
  ));

export default function Manifesto() {
  const ref = useRef(null);
  const dotsRef = useRef(null);
  const [active, setActive] = useState(null);
  const canHover = typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;

  const bodyWords = (text) =>
    text.match(/\[[^\]]+\]\S*|\S+/g).map((tok, i) => {
      const m = tok.match(/^\[([^\]]+)\](.*)$/);
      return (
        <React.Fragment key={i}>
          <span className="rw">
            {m ? (
              <>
                <span
                  className={'about-intro-highlight' + (active === m[1] ? ' is-active' : '')}
                  onMouseEnter={canHover ? () => setActive(m[1]) : undefined}
                  onMouseLeave={canHover ? () => setActive(null) : undefined}
                >
                  {m[1]}
                </span>
                {m[2]}
              </>
            ) : tok}
          </span>{' '}
        </React.Fragment>
      );
    });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const wa = [...el.querySelectorAll('.mf-a .rw')];
    const wb = [...el.querySelectorAll('.mf-b .rw')];
    const body = el.querySelector('.mf-b');

    const clamp = (v) => Math.max(0, Math.min(1, v));
    const ease = (t) => t * t * (3 - 2 * t);
    const wordP = (q, i, n, k) => ease(clamp((q * (n + k) - i) / k));

    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = total > 0 ? clamp(-r.top / total) : 0;   // 0 → 1 while pinned

      const out = clamp((p - 0.05) / 0.35);              // first line fades out
      const inn = clamp((p - 0.45) / 0.45);              // second text lights up

      el.dataset.out = out.toFixed(3); if (window.innerWidth < 640) { const hh = el.querySelector("h1.mf-a"); if (hh) hh.style.opacity = String(1 - out); }   // the headline dots drift apart as you scroll (see the dots effect below)
      body.style.visibility = p < 0.42 ? 'hidden' : 'visible';
      wb.forEach((s, i) => { s.style.opacity = (0.12 + 0.88 * wordP(inn, i, wb.length, 4)).toFixed(3); });
      el.querySelectorAll(".mf-b .about-intro-highlight").forEach((h) => { const ok = parseFloat(h.parentElement.style.opacity) >= 0.95; h.dataset.ready = ok ? "1" : "0"; if (!ok && h.classList.contains("is-active")) setActive(null); });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // the headline is drawn as dots that scatter away from the cursor and spring back
  useEffect(() => {
    const el = ref.current, cv = dotsRef.current;
    if (!el || !cv) return;
    const ctx = cv.getContext('2d');
    const h1 = el.querySelector('.mf-a');
    const spans = [...el.querySelectorAll('.mf-a .rw')];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const RED = '#C70119', R = 90, STEP = (window.innerWidth < 640 ? 2 : 3), SIZE = (window.innerWidth < 640 ? 1.25 : 2);
    let W = 0, H = 0, dpr = 1, pts = [], raf = 0, vis = false, rt = 0;
    const ptr = { x: -9999, y: -9999 };

    // turn every word into dots, remembering which word each dot belongs to
    const sample = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.ceil(W)); off.height = Math.max(1, Math.ceil(H));
      const o = off.getContext('2d', { willReadFrequently: true });
      const cs = getComputedStyle(h1);
      o.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      if ('letterSpacing' in o) o.letterSpacing = cs.letterSpacing;
      o.textBaseline = 'middle';
      o.fillStyle = '#000';
      pts = [];
      spans.forEach((s, wi) => {
        const b = s.getBoundingClientRect();
        const x0 = Math.max(0, Math.floor(b.left - r.left - 6)), y0 = Math.max(0, Math.floor(b.top - r.top - 6));
        const w = Math.min(off.width - x0, Math.ceil(b.width + 12)), h = Math.min(off.height - y0, Math.ceil(b.height + 12));
        if (w <= 0 || h <= 0) return;
        o.clearRect(0, 0, off.width, off.height);
        o.fillText(s.textContent, b.left - r.left, b.top - r.top + b.height / 2);
        const d = o.getImageData(x0, y0, w, h).data;
        for (let y = 0; y < h; y += STEP) for (let x = 0; x < w; x += STEP) {
          if (d[(y * w + x) * 4 + 3] > 128) pts.push({ ox: x0 + x, oy: y0 + y, x: x0 + x, y: y0 + y, vx: 0, vy: 0, w: wi, a: Math.random() * 6.283, s: 0.3 + Math.random() });
        }
      });
    };

    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!vis) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const alphas = spans.map((s) => parseFloat(s.style.opacity || '1'));
      const out = parseFloat(el.dataset.out || "0"), e = out * out * (3 - 2 * out), spread = Math.max(W, H) * 0.6;
      if (e >= 0.999 || alphas.every((a) => a < 0.01)) return;
      const fg = document.documentElement.classList.contains('sw-dark') ? '#fff' : '#111';
      const paths = new Map();
      for (const p of pts) {
        if (alphas[p.w] < 0.01) continue;
        if (!reduce) {
          const dx = p.x - ptr.x, dy = p.y - ptr.y, d = Math.hypot(dx, dy) || 1;
          if (d < R) { const f = (1 - d / R) * 4.5; p.vx += (dx / d) * f; p.vy += (dy / d) * f; }
          p.vx += (p.ox - p.x) * 0.06; p.vy += (p.oy - p.y) * 0.06;
          p.vx *= 0.82; p.vy *= 0.82; p.x += p.vx; p.y += p.vy;
        }
        const key = p.w * 2 + (Math.abs(p.x - p.ox) + Math.abs(p.y - p.oy) > 6 ? 1 : 0);
        let path = paths.get(key);
        if (!path) { path = new Path2D(); paths.set(key, path); }
        path.rect(p.x + Math.cos(p.a) * p.s * e * spread - SIZE / 2, p.y + Math.sin(p.a) * p.s * e * spread - SIZE / 2, SIZE, SIZE);
      }
      paths.forEach((path, key) => {
        ctx.globalAlpha = alphas[key >> 1] * (1 - e);
        ctx.fillStyle = key & 1 ? RED : fg;   // dots that are flying are red
        ctx.fill(path);
      });
      ctx.globalAlpha = 1;
    };

    const onMove = (e) => { const r = cv.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; };
    const onLeave = () => { ptr.x = ptr.y = -9999; };
    const onResize = () => { clearTimeout(rt); rt = setTimeout(sample, 150); };
    const io = new IntersectionObserver((es) => { vis = es[0].isIntersecting; });

    sample();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sample);
    io.observe(el);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('resize', onResize);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); clearTimeout(rt); io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <section
      ref={ref}
      className={'manifesto manifesto--read' + (active ? ' is-hover' : '')}
      aria-labelledby="manifesto-title"
    >
      <div className="mf-stage">
        <div className="mf-media" aria-hidden="true">
          {Object.entries(MEDIA).map(([key, m]) => (
            <div key={key} className={'mf-m' + (active === key ? ' on' : '')} style={{ background: m.bg }}>
              {isVideo(m.src) ? (
                <video src={m.src} muted loop playsInline autoPlay preload="auto"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }} />
              ) : (
                <img src={m.src} alt=""
                  onError={(e) => { e.currentTarget.style.display = 'none'; }} />
              )}
            </div>
          ))}
        </div>
        <canvas className="mf-dots" ref={dotsRef} aria-hidden="true" />
        <h1 id="manifesto-title" className="mf-a">
          {words(LINE_1)}<br className="manifesto-break" />{words(LINE_2)}
        </h1>
        <p className="mf-b about-intro-text">{bodyWords(BODY)}</p>
      </div>
    </section>
  );
}
