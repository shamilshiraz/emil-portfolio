import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { createWorks } from '../engine/createWorks.js';
import { pad, inkFor } from '../engine/utils.js';
import './SelectedWorks.css';
import ProjectView from './ProjectView.jsx';

/*
 * The wavy-cloth carousel (← → arrows, drag, keyboard) + the project detail view.
 *
 * Split of responsibilities (see engine/createWorks.js for the details):
 *   - React renders all markup and the detail-panel TEXT (title, summary, year/role/scope, link).
 *   - The engine drives the three.js canvas, carousel movement, pointer input and the photo gallery,
 *     and toggles the `on` / `nav` classes on #panel (those classes drive the CSS fades).
 *
 * `projects` — see src/data/projects.js
 */
export default function SelectedWorks({ projects }) {
  const el = useRef({});          // DOM nodes handed to the engine
  const engine = useRef(null);
  const [shown, setShown] = useState(0); // which project's text is in the detail panel
  const [pv, setPv] = useState(-1); // project page that is open (-1 = none)
  const d = projects[shown] ?? projects[0];

  useEffect(() => {
    const r = el.current;
    engine.current = createWorks({
      els: {
        stage: r.stage, works: r.works,
        contact: document.getElementById('contact') || document.querySelector('footer'),
        canvas: r.canvas, nowebgl: r.nowebgl, dot: r.dot, tip: r.tip,
        count: r.count, hint: r.hint, prog: r.prog, panel: r.panel,
        gallery: r.gallery, grid: r.grid,
      },
      projects,
      hooks: {
        // flushSync so the new text is in the DOM before the engine starts fading it in
        onContent: (i) => flushSync(() => setShown(i)),
        onOpen: (i) => setPv(i),
      },
    });
    return () => { engine.current?.destroy(); engine.current = null; };
  }, [projects]);

  // the page turns black while Selected Works is on screen
  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;
    const check = () => {
      raf = 0;
      const t = document.querySelector(".sw-title"), w = el.current.works;
      if (!t || !w) return;
      const a = t.getBoundingClientRect(), b = w.getBoundingClientRect(), vh = window.innerHeight;
      const wr = document.getElementById("works").getBoundingClientRect(), kin = Math.min(1, Math.max(0, (vh * 0.6 - wr.top) / (vh * 0.6))), kout = Math.min(1, Math.max(0, (document.querySelector(".xsec") ? document.querySelector(".xsec").getBoundingClientRect().top : wr.bottom) / (vh * 0.05))), k0 = Math.min(kin, kout), k = k0 * k0 * (3 - 2 * k0); root.classList.remove("sw-dark"); root.style.setProperty("--swk", k.toFixed(3)); root.classList.toggle("sw-on", k > 0.001);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); root.classList.remove("sw-dark"); };
  }, []);

  const ref = (name) => (node) => { el.current[name] = node; };

  return (
    <>

      <section id="works" ref={ref('works')}>
        <div id="stage" ref={ref('stage')}>
          <canvas id="gl" ref={ref('canvas')} />
          <h2 className="statement sw-title sw-title--pinned">Selected works</h2>
          <div className="ui mono" id="nav">Scroll &middot; drag &middot; click</div>
          <div className="ui mono" id="count" ref={ref('count')}>{projects[0]?.name}</div>
          <div className="ui mono" id="hint" ref={ref('hint')}>Click on it to view fully</div>
          <div id="prog" ref={ref('prog')} />
          <a className="ui sw-all" href="#all-works">View all <span aria-hidden="true">&rarr;</span></a>

          {/* className is owned by the engine (adds/removes "on" and "nav"); keep it static here */}
          <aside id="panel" aria-live="polite" ref={ref('panel')}>
            <section id="pd" style={{ '--bg': d.accent, '--ink': inkFor(d.accent) }}>
              <div className="top">
                <div className="num">{pad(shown + 1)} / {pad(projects.length)}  —  Selected works</div>
              </div>
              <div className="main">
                <div className="head">
                  <h2>{d.name}</h2>
                  <span className="yr">( {d.year} )</span>
                </div>
                <p className="desc">{d.a}</p>
                <div className="blk">
                  <h3 className="lbl">Scope</h3>
                  <p>{d.scope}</p>
                </div>
                <div className="pair">
                  <div className="c1">
                    {d.collaborators?.length > 0 && (
                      <div className="blk">
                        <h3 className="lbl">Collaborators</h3>
                        {d.collaborators.map((c) => <p key={c}>{c}</p>)}
                      </div>
                    )}
                  </div>
                  <div className="c2">
                    <div className="blk">
                      <h3 className="lbl">Service</h3>
                      <p>{d.service}</p>
                    </div>
                    <div className="blk">
                      <h3 className="lbl">Client</h3>
                      <p>{d.client}</p>
                    </div>
                    {d.link && (
                      <div className="blk">
                        <h3 className="lbl">Link</h3>
                        <p><a href={d.link} target="_blank" rel="noopener noreferrer">Visit project ↗</a></p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="bot">
                <button className="btn" id="close" onClick={() => engine.current?.close()}>Back</button>
                <div className="pn">
                  <button className="btn" id="prev" onClick={() => engine.current?.go(-1)}>&larr; Prev</button>
                  <button className="btn" id="next" onClick={() => engine.current?.go(1)}>Next &rarr;</button>
                </div>
              </div>
            </section>
            <section id="gal" aria-label="Project photos" ref={ref('gallery')}>
              {/* tiles are built by the engine (endless looping columns) */}
              <div id="grid" ref={ref('grid')} />
            </section>
          </aside>

          <div id="nowebgl" ref={ref('nowebgl')}>WebGL is not available in this browser.</div>
        </div> 
      </section>

      {pv >= 0 && <ProjectView project={projects[pv]} onClose={() => setPv(-1)} onNext={() => setPv((pv + 1) % projects.length)} />}
      <div id="dot" ref={ref('dot')} />
      <div id="tip" ref={ref('tip')} />
    </>
  );
}
