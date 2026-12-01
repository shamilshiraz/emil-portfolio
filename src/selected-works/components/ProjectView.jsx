import { useEffect, useRef, useState } from 'react';
import { pad, inkFor } from '../engine/utils.js';
import './ProjectView.css';

/*
 * Project page from the new HTML design, opened by clicking a card in Selected Works.
 * Left: a strip of photos that drifts sideways on its own (wheel / drag to move it, click it to go back).
 * Right: a flat sheet in the project's accent colour with the details. A "Back" label follows the cursor
 * outside the sheet. Esc also goes back.
 *
 * Photos come from the project's `gallery` list in data/projects.js. Without a gallery the poster is
 * shown in the first slot and the others are plain tone placeholders.
 */

// slot sizes, in % of the strip height (same layout as the HTML file)
const SLOTS = [
  { w: 60.4, h: 34, y: 8,  g: 5 },
  { w: 49.8, h: 28, y: 46, g: 4 },
  { w: 42.7, h: 24, y: 12, g: 6 },
  { w: 53.3, h: 30, y: 52, g: 4 },
  { w: 67.6, h: 38, y: 6,  g: 5 },
  { w: 46.2, h: 26, y: 50, g: 4 },
  { w: 56.9, h: 32, y: 10, g: 5 },
  { w: 53.3, h: 30, y: 48, g: 8 },
];
const COPIES = 3; // the photo set is repeated so the strip can loop forever

export default function ProjectView({ project: p, onClose, onNext }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null), stageRef = useRef(null), trackRef = useRef(null), curRef = useRef(null);
  const closing = useRef(false);

  const imgs = p.gallery && p.gallery.length ? p.gallery.slice(0, 8) : [p.image, null, null, null];
  const code = (p.name.replace(/[^A-Za-z]/g, '').slice(0, 2) || 'PR').toUpperCase();

  const requestClose = () => {
    if (closing.current) return;
    closing.current = true;
    setOpen(false);
    setTimeout(onClose, 650);
  };
  const closeRef = useRef(requestClose);
  closeRef.current = requestClose;

  // open transition + lock the page underneath
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('spv-open');
    let r2 = 0;
    const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setOpen(true)); });
    const onKey = (e) => { if (e.key === 'Escape') closeRef.current(); };
    window.addEventListener('keydown', onKey); const block = (e) => { if (!(e.target.closest && e.target.closest('.spv-panel'))) e.preventDefault(); }; window.addEventListener('wheel', block, { passive: false });
    return () => {
      cancelAnimationFrame(r1); cancelAnimationFrame(r2);
      window.removeEventListener('keydown', onKey); window.removeEventListener('wheel', block);
      root.classList.remove('spv-open');
    };
  }, []);

  // the drifting photo strip and the "Back" cursor label
  useEffect(() => {
    const rootEl = rootRef.current, stage = stageRef.current, track = trackRef.current, cur = curRef.current;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const base = reduce ? 0 : 42; // px per second
    let W = 1, x = 0, vel = 0, drag = false, lastX = 0, lastT = 0, flick = 0, moved = 0, last = performance.now(), raf = 0;
    let mx = 0, my = 0, cx = 0, cy = 0, curInit = false;

    const measure = () => { W = (track.firstElementChild && track.firstElementChild.getBoundingClientRect().width) || 1; };
    measure();

    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!drag) { x += (base + vel) * dt; vel *= Math.exp(-dt * 2.6); }
      x = ((x % W) + W) % W;
      track.style.transform = 'translate3d(' + (-x).toFixed(2) + 'px,0,0)';
      if (!curInit) { cx = mx; cy = my; curInit = true; }
      cx += (mx - cx) * 0.28; cy += (my - cy) * 0.28;
      cur.style.transform = 'translate3d(' + (cx + 18).toFixed(1) + 'px,' + (cy + 20).toFixed(1) + 'px,0)';
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onWheel = (e) => {
      if (!matchMedia('(min-width: 821px)').matches) return;
      e.preventDefault();
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      vel = Math.max(-2400, Math.min(2400, vel + d * 3));
    };
    const onDown = (e) => {
      drag = true; lastX = e.clientX; lastT = performance.now(); flick = 0; vel = 0; moved = 0;
      stage.classList.add('dragging'); stage.setPointerCapture(e.pointerId); cur.classList.remove('show');
    };
    const onMove = (e) => {
      if (!drag) return;
      const now = performance.now(), dx = e.clientX - lastX, dt = Math.max(1, now - lastT);
      x -= dx; moved += Math.abs(dx); flick = flick * 0.6 + (-dx / dt * 1000) * 0.4; lastX = e.clientX; lastT = now;
    };
    const onUp = (e) => {
      if (!drag) return;
      drag = false; stage.classList.remove('dragging');
      if (e.type === 'pointerup' && moved < 6) { closeRef.current(); return; } // a click on the photos: back
      vel = Math.max(-2400, Math.min(2400, flick));
      if (e.pointerType === 'mouse') cur.classList.add('show');
    };
    const onRootMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY;
      const over = !e.target.closest('.spv-sheet') && !e.target.closest('.spv-touchback');
      cur.classList.toggle('show', over && !drag);
    };
    const onRootLeave = () => cur.classList.remove('show');

    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);
    rootEl.addEventListener('pointermove', onRootMove);
    rootEl.addEventListener('pointerleave', onRootLeave);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(raf);
      stage.removeEventListener('wheel', onWheel);
      stage.removeEventListener('pointerdown', onDown);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerup', onUp);
      stage.removeEventListener('pointercancel', onUp);
      rootEl.removeEventListener('pointermove', onRootMove);
      rootEl.removeEventListener('pointerleave', onRootLeave);
      window.removeEventListener('resize', measure);
    };
  }, [p]);

  return (
    <div
      ref={rootRef}
      className={'spv' + (open ? ' is-open' : '')}
      role="dialog"
      aria-modal="true"
      aria-label={p.name + ', project'}
      style={{ '--spv-bg': p.accent, '--spv-ink': inkFor(p.accent) }}
    >
      <button className="spv-touchback" type="button" onClick={requestClose}>Back</button>

      <div className="spv-grid">
        <section className="spv-stage" ref={stageRef} aria-label={p.name + ' project images'}>
          <div className="spv-track" ref={trackRef}>
            {Array.from({ length: COPIES }, (_, c) => (
              <div className="spv-set" key={c} aria-hidden={c > 0 ? 'true' : undefined}>
                {imgs.map((src, k) => {
                  const s = SLOTS[k % SLOTS.length];
                  return (
                    <figure className="spv-ph" key={k} style={{ '--w': s.w, '--h': s.h, '--y': s.y, '--g': s.g }}>
                      {src ? <img src={src} alt={c === 0 ? p.name + ' image ' + (k + 1) : ''} draggable="false" /> : null}
                      <figcaption className="spv-tag">{code}{pad(k + 1)}</figcaption>
                    </figure>
                  );
                })}
              </div>
            ))}
          </div>
        </section>

        <div className="spv-sheet">
          <article className="spv-panel">
            <header className="spv-head">
              <h2 className="spv-title">{p.name}</h2>
              <span className="spv-year">(&nbsp;{p.year}&nbsp;)</span>
            </header>

            <p className="spv-overview">{p.a}</p>

            <section className="spv-block spv-scope">
              <h3 className="spv-label">Scope</h3>
              <p>{p.scope}</p>
            </section>

            <div className="spv-cols">
              <div>
                {p.collaborators && p.collaborators.length > 0 && (
                  <section className="spv-block">
                    <h3 className="spv-label">Collaborators</h3>
                    <ul>{p.collaborators.map((c) => <li key={c}>{c}</li>)}</ul>
                  </section>
                )}
              </div>
              <div>
                <section className="spv-block"><h3 className="spv-label">Service</h3><p>{p.service}</p></section>
                <section className="spv-block"><h3 className="spv-label">Client</h3><p>{p.client}</p></section>
                {p.link && (
                  <section className="spv-block">
                    <h3 className="spv-label">Link</h3>
                    <p><a href={p.link} target="_blank" rel="noopener noreferrer">Visit project ↗</a></p>
                  </section>
                )}
              </div>
            </div>

            <footer className="spv-foot">
              <button className="spv-back" type="button" onClick={requestClose}>Back</button>
              {onNext && <button className="spv-back spv-next" type="button" onClick={onNext}>Next <span aria-hidden="true">&rarr;</span></button>}
            </footer>
          </article>
        </div>
      </div>

      <div className="spv-cursor" ref={curRef} aria-hidden="true">Back</div>
    </div>
  );
}
