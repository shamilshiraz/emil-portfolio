import "./contactSheet.js";
import React, { useEffect, useRef } from "react";

// Nav from the new HTML design: braille-dot mark on the left, links on the right.
// Sticks to the top and uses mix-blend-mode: difference, so it turns black on light
// backgrounds and white on dark ones automatically.
export default function SiteHeader() {
  const navRef = useRef(null);

  // hide the nav while scrolling down, bring it back as soon as you scroll up
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    let lastY = window.scrollY, raf = 0;
    const update = () => {
      raf = 0;
      if (nav.getBoundingClientRect().top > 1) { nav.classList.remove("pnav--hidden", "pnav--off"); lastY = window.scrollY; return; } { const mf = document.querySelector(".manifesto--read"); if (mf) { const r = mf.getBoundingClientRect(), mid = window.innerHeight * 0.5; if (r.top < mid && r.bottom > mid) { nav.classList.remove("pnav--hidden", "pnav--off"); lastY = window.scrollY; return; } } }   // not at the top yet: always visible
      const y = window.scrollY, dy = y - lastY;
      if (Math.abs(dy) < 6) return;              // ignore tiny jitters
      if (dy > 0 && y > 80) nav.classList.add("pnav--hidden");
      else if (dy < 0) nav.classList.remove("pnav--hidden");
      lastY = y;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener("scroll", onScroll, { passive: true });
    update();

    // the About and Notes pages are overlays that scroll on their own; give their navs the same behaviour
    const lastOf = new WeakMap();
    const onPanelScroll = (e) => {
      const box = e.target;
      if (!box || box === document || !box.querySelector) return;
      const pnav = box.querySelector(".ab-nav, .nt-nav");
      if (!pnav) return;
      const y = box.scrollTop, prev = lastOf.has(box) ? lastOf.get(box) : y, dy = y - prev;
      if (Math.abs(dy) < 6) return;
      if (dy > 0 && y > 80) pnav.classList.add("pnav--hidden");
      else if (dy < 0) pnav.classList.remove("pnav--hidden");
      lastOf.set(box, y);
    };
    document.addEventListener("scroll", onPanelScroll, { capture: true, passive: true });

    // "Experiments" in the About / Notes navs: close the overlay, then scroll to the section
    const onXp = (e) => {
      const a = e.target.closest && e.target.closest("a[data-xp-link]");
      if (!a) return;
      e.preventDefault(); e.stopPropagation();
      const home = document.querySelector("[data-ab-go=\"home\"], [data-nt-go=\"home\"]");
      const panel = a.closest(".ab-nav") ? document.querySelector("[data-ab-go=\"home\"]") : document.querySelector("[data-nt-go=\"home\"]");
      (panel || home) && (panel || home).click();
      setTimeout(() => { const x = document.getElementById("experiments"); if (x) x.scrollIntoView({ behavior: "smooth" }); }, 700);
    };
    document.addEventListener("click", onXp, true);

    // hide this nav while an overlay (About, Notes, contact) is open on top of the home page
    const main = nav.closest("main");
    const sync = () => nav.classList.toggle("pnav--away", !!(main && main.inert) || /(^|\s)(ab|nt)-open/.test(document.documentElement.className));
    const mo = new MutationObserver(sync);
    if (main) mo.observe(main, { attributes: true, attributeFilter: ["inert"] });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      mo.disconnect();
      document.removeEventListener("scroll", onPanelScroll, { capture: true });
      document.removeEventListener("click", onXp, true);
    };
  }, []);

  return (
    <>
      <style>{`
        .pnav {
          position: sticky;
          top: 0;
          z-index: 1000;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px 24px;
          padding-top: clamp(22px, 3.1vw, 44px);
          padding-bottom: clamp(12px, 1.6vw, 22px);
          padding-left: max(clamp(20px, 8vw, 48px), env(safe-area-inset-left, 0px));
          padding-right: max(clamp(20px, 8vw, 48px), env(safe-area-inset-right, 0px));
          font-family: "EB Garamond", Georgia, "Times New Roman", serif;
          font-size: clamp(13px, 1.5vw, 17px);
          color: #fff;
          mix-blend-mode: difference;
          pointer-events: none;
          transition: transform .75s cubic-bezier(.4, 0, .2, 1), opacity .4s ease;
        }
        .pnav.pnav--off { opacity: 0; }
        .pnav.pnav--off a { pointer-events: none; }
        .pnav.pnav--away { visibility: hidden; }
        .pnav.pnav--hidden {
          transform: translateY(-110%);
        }
        /* About and Notes pages: same font, size and hide-on-scroll as the home nav */
        .ab-nav, .nt-nav {
          font-family: "EB Garamond", Georgia, "Times New Roman", serif;
          font-size: clamp(13px, 1.5vw, 17px);
          transition: transform .75s cubic-bezier(.4, 0, .2, 1);
        }
        /* same logo size, side spacing and no underline on the current page, like the home nav */
        .ab-nav, .nt-nav { padding-left: clamp(16px, 3.3vw, 48px); padding-right: clamp(16px, 3.3vw, 48px); }
        .ab-brand, .nt-brand { font-size: inherit; }
        .ab-nav, .nt-nav { color: #000; mix-blend-mode: normal; background: transparent !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; box-shadow: none !important; border-bottom: 0 !important; }
        .ab-brand svg, .nt-brand svg { display: block; height: 1.45em; width: auto; transform: translateY(.14em); }
        .ab-nav nav a[aria-current]:not(:hover), .nt-nav nav a[aria-current]:not(:hover) { text-decoration: none; }
        .ab-nav.pnav--hidden, .nt-nav.pnav--hidden {
          transform: translateY(-110%);
        }
        .pnav a {
          color: inherit;
          text-decoration: none;
          pointer-events: auto;
        }
        .pnav a:hover {
          text-decoration: underline;
          text-underline-offset: 4px;
        }
        .pnav a:focus-visible {
          outline: 2px solid #fff;
          outline-offset: 4px;
        }
        .pnav-brand {
          display: inline-flex;
          align-items: center;
        }
        .pnav-brand svg {
          display: block;
          height: 1.45em;
          width: auto;
          transform: translateY(.14em);
        }
        .pnav-links {
          display: flex;
          gap: clamp(18px, 4.3vw, 60px);
        }
      `}</style>

      <header className="pnav" ref={navRef}>
        <a href="#top" className="pnav-brand" aria-label="Emil Hassan, home">
          <svg viewBox="0 0 16.3 10.3" aria-hidden="true" focusable="false" fill="currentColor">
            <circle cx="1.15" cy="1.15" r="1.15" />
            <circle cx="5.15" cy="5.15" r="1.15" />
            <circle cx="11.15" cy="1.15" r="1.15" />
            <circle cx="11.15" cy="5.15" r="1.15" />
            <circle cx="15.15" cy="5.15" r="1.15" />
          </svg>
        </a>

        <nav className="pnav-links" aria-label="Main">
          <a href="#about">About</a>
          <a href="#works">Works</a>
          <a href="#notes">Notes</a>
          <a data-contact="" href="#contact">Contact</a>
        </nav>
      </header>
    </>
  );
}
