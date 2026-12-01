// Contact sheet: clicking any [data-contact] link (the nav's Contact, "Say hello" on About)
// dims the page and slides a white sheet up from the bottom on the right. The sheet scrolls
// on its own and ends with a small gap at the bottom, the same as the gap on its right edge.
// Close, Esc, or a click on the dimmed area slides it back down.
// It replaces the old "Say hello" panel (clicks are caught before the old panel sees them).

const EMAIL = 'haznemil@gmail.com';
const SOCIALS = [
  ['LinkedIn', '#'],   // put the real links here
  ['Instagram', '#'],
  ['Behance', '#'],
];

const CSS = `
.cs { position: fixed; inset: 0; z-index: 5000; --cs-gap: clamp(8px, 1vw, 16px); }
.cs-dim { position: absolute; inset: 0; background: rgba(0, 0, 0, .55); opacity: 0; transition: opacity .6s ease; }
.cs.is-open .cs-dim { opacity: 1; }
.cs.is-closing .cs-dim { opacity: 0; transition: opacity .5s ease .1s; }
.cs-scroll { position: absolute; inset: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; }
.cs-scroll::-webkit-scrollbar { display: none; }
.cs-panel {
  position: relative; margin: 34vh var(--cs-gap) var(--cs-gap) 42vw;
  background: #fff; color: #000; padding: clamp(24px, 3.2vw, 56px);
  font-family: "EB Garamond", Garamond, Georgia, serif;
  -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;
  transform: translateY(110vh); transition: transform 1s cubic-bezier(.19, 1, .22, 1);
}
.cs.is-open .cs-panel { transform: none; }
.cs.is-closing .cs-panel { transform: translateY(110vh); transition: transform .6s cubic-bezier(.7, 0, .84, 0); }
.cs-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; }
.cs-name { margin: 0; font-weight: 400; font-size: clamp(40px, 5.2vw, 88px); line-height: .95; letter-spacing: -.01em; }
.cs-close { background: none; border: 0; padding: 4px 0; font: inherit; font-size: clamp(14px, 1.2vw, 18px); color: inherit; cursor: pointer; }
.cs-close:focus { outline: none; }
.cs-close:hover, .cs-close:focus-visible { text-decoration: underline; }
.cs-body { display: grid; grid-template-columns: minmax(120px, 26%) 1fr; column-gap: 3vw; margin-top: clamp(120px, 24vh, 280px); }
.cs-role { font-size: clamp(13px, 1.15vw, 17px); line-height: 1.15; margin: .35em 0 0; }
.cs-intro { font-size: clamp(20px, 1.9vw, 30px); line-height: 1.12; max-width: 18em; margin: 0; }
.cs-label { display: block; font-size: clamp(13px, 1.15vw, 17px); margin: 0 0 .5em; }
.cs-mail { margin-top: clamp(80px, 14vh, 170px); }
.cs-mail a { font-size: clamp(22px, 2.1vw, 34px); font-weight: 600; color: #000; text-decoration: underline; text-underline-offset: .12em; text-decoration-thickness: 1.5px; }
.cs-form { margin-top: clamp(80px, 14vh, 170px); }
.cs-field { display: block; margin: 0 0 clamp(16px, 2vh, 26px); }
.cs-input {
  display: block; width: 100%; padding: 0 0 2px; margin: 0; border: 0; border-bottom: 1px solid transparent;
  outline: 0; background: transparent; font: inherit; font-size: clamp(24px, 2.3vw, 38px); font-weight: 600;
  line-height: 1.15; color: #000; resize: none; overflow: hidden;
}
.cs-input::placeholder { color: #8a8a8a; opacity: 1; }
.cs-input:focus { border-bottom-color: #000; }
.cs-send { background: none; border: 0; padding: 0; margin-top: .5em; font: inherit; font-size: clamp(24px, 2.3vw, 38px); font-weight: 600; color: #000; text-decoration: underline; text-underline-offset: .12em; text-decoration-thickness: 1.5px; cursor: pointer; }
.cs-note { min-height: 1.2em; margin: .8em 0 0; font-size: clamp(13px, 1.15vw, 17px); color: #C70119; }
.cs-socials { text-align: right; margin-top: clamp(100px, 16vh, 200px); }
.cs-socials a { display: block; font-size: clamp(24px, 2.3vw, 38px); font-weight: 600; line-height: 1.2; color: #8a8a8a; text-decoration: none; transition: color .2s ease; }
.cs-socials a:hover, .cs-socials a:focus-visible { color: #000; }
@media (max-width: 760px) {
  .cs-panel { margin: 18vh 8px 8px 8px; }
  .cs-body { grid-template-columns: 1fr; row-gap: 18px; margin-top: 80px; }
}
@media (prefers-reduced-motion: reduce) {
  .cs-panel, .cs.is-closing .cs-panel, .cs-dim { transition-duration: .01s; }
}
`;

let root = null, lastFocus = null;

function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function injectStyle() {
  if (document.getElementById('cs-style')) return;
  const st = document.createElement('style');
  st.id = 'cs-style';
  st.textContent = CSS;
  document.head.appendChild(st);
}

function markup() {
  const socials = SOCIALS.map(([n, u]) => '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(n) + '</a>').join('');
  return '' +
    '<div class="cs-dim"></div>' +
    '<div class="cs-scroll">' +
      '<div class="cs-panel" role="dialog" aria-modal="true" aria-labelledby="cs-title">' +
        '<div class="cs-head"><h2 class="cs-name" id="cs-title">EmilHassan</h2><button class="cs-close" type="button">Close</button></div>' +
        '<div class="cs-body">' +
          '<p class="cs-role">Creative direction &amp;<br>Strategy</p>' +
          '<div>' +
            '<p class="cs-intro">I’m always interested in hearing about new projects, so please feel free to reach out below if you’d like to collaborate.</p>' +
            '<div class="cs-mail"><span class="cs-label">(Mail to)</span><a href="mailto:' + EMAIL + '">' + EMAIL + '</a></div>' +
            '<form class="cs-form" novalidate>' +
              '<label class="cs-field"><span class="cs-label">(Full Name)*</span><input class="cs-input" name="name" type="text" placeholder="Enter name" autocomplete="name" required></label>' +
              '<label class="cs-field"><span class="cs-label">(Full Email)*</span><input class="cs-input" name="email" type="email" placeholder="Enter email" autocomplete="email" required></label>' +
              '<label class="cs-field"><span class="cs-label">(Project Details)*</span><textarea class="cs-input" name="details" rows="1" placeholder="Enter details" required></textarea></label>' +
              '<button class="cs-send" type="submit">Send Message</button>' +
              '<p class="cs-note" aria-live="polite"></p>' +
            '</form>' +
          '</div>' +
        '</div>' +
        '<div class="cs-socials"><span class="cs-label">(Socials)</span>' + socials + '</div>' +
      '</div>' +
    '</div>';
}

function open() {
  if (root) return;
  injectStyle();
  lastFocus = document.activeElement;
  root = document.createElement('div');
  root.className = 'cs';
  root.innerHTML = markup();
  document.body.appendChild(root);

  const scroller = root.querySelector('.cs-scroll');
  const panel = root.querySelector('.cs-panel');
  const form = root.querySelector('.cs-form');
  const note = root.querySelector('.cs-note');
  const area = root.querySelector('textarea');

  root.querySelector('.cs-close').addEventListener('click', close);
  scroller.addEventListener('click', (e) => { if (!panel.contains(e.target)) close(); }); // click on the dimmed area
  area.addEventListener('input', () => { area.style.height = 'auto'; area.style.height = area.scrollHeight + 'px'; });
  form.addEventListener('input', () => { note.textContent = ''; });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.name.value.trim(), email = form.email.value.trim(), details = form.details.value.trim();
    if (!name || !email || !details) { note.textContent = 'Fill in your name, email and project details first.'; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { note.textContent = 'That email doesn’t look right. Check it and try again.'; return; }
    const subject = 'New project from ' + name;
    const body = details + '\n\n' + name + '\n' + email;
    window.location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  });

  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!root) return;
    root.classList.add('is-open');
    root.querySelector('.cs-close').focus({ preventScroll: true });
  }));
}

function close() {
  if (!root) return;
  const r = root;
  root = null;
  r.classList.remove('is-open');
  r.classList.add('is-closing');
  setTimeout(() => r.remove(), 750);
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}

if (typeof window !== 'undefined' && !window.__contactSheet) {
  window.__contactSheet = 1;
  // stop the old panel opening by itself when the page loads with #contact in the address
  if (location.hash === '#contact') history.replaceState(null, '', location.pathname + location.search);
  // catch Contact / Say hello clicks before the old panel does
  window.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('[data-contact]');
    if (!a) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    open();
  }, true);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root) close(); });
}

// logo = back to the very top of the home page
if (typeof window !== "undefined" && !window.__logoTop) {
  window.__logoTop = 1;
  const toTop = () => { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} window.scrollTo(0, 0); };
  window.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest("a, button");
    if (!t) return;
    if (t.closest(".pnav") && t.querySelector("svg")) { e.preventDefault(); toTop(); return; }
    if (t.matches(".ab-brand, .nt-brand")) { [80, 450, 900].forEach((ms) => setTimeout(toTop, ms)); }
  }, true);
}
