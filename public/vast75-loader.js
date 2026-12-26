/*! VAST75 Site Loader v1.0 | © 2026 VAST75. All rights reserved. */
(() => {
  if (window.VAST75Loader) return;
  const d = document.currentScript?.dataset || {};
  const MIN = d.min === undefined ? 700 : +d.min || 0;
  const MAX = +d.max || 8000; // never trap visitors behind the overlay

  const CSS = `
  :host{all:initial;position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;
    --bg:#060912;--ink:#F4F7FF;--a:#2F7BFF;--b:#2EF2C2;--spark:#FFB020;background:var(--bg);transition:opacity .35s ease}
  :host([data-theme=light]){--bg:#F7F8FC;--ink:#0B1020;--a:#1A5CE6;--b:#078A72;--spark:#D97700}
  svg{display:block;overflow:visible}
  .box{display:grid;justify-items:center;gap:28px}
  .mark{width:clamp(96px,28vw,128px)}
  .word{width:clamp(180px,56vw,248px);fill:var(--ink)}
  .orbit{transform-origin:60px 60px;animation:spin 1.6s cubic-bezier(.6,.15,.35,.85) infinite}
  .v{animation:rise .5s cubic-bezier(.2,.8,.2,1) both}
  .word path{animation:rise .45s cubic-bezier(.2,.8,.2,1) both}
  .close{fill:none;stroke:url(#g);stroke-width:8;stroke-dasharray:100;stroke-dashoffset:100;opacity:0;transition:stroke-dashoffset .35s ease}
  .spark{fill:var(--spark);transition:opacity .2s}
  :host(.done) .orbit{animation-play-state:paused}
  :host(.done) .close{stroke-dashoffset:0;opacity:1}
  :host(.done) .spark{opacity:0}
  :host(.out){opacity:0;pointer-events:none}
  .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
  @keyframes spin{to{transform:rotate(360deg)}}
  @keyframes rise{from{opacity:0;transform:translateY(8px)}}
  @keyframes pulse{50%{opacity:.35}}
  @media (prefers-reduced-motion:reduce){
    .orbit,.v,.word path{animation:none}
    .spark{animation:pulse 1.6s ease-in-out infinite}
    .close{transition:none}
  }`;

  const word = [
    [0, 'M0 0H9L18 27 27 0H36L22.5 40H13.5Z'],                                  // V
    [40, 'M0 40 13.5 0H22.5L36 40H27L18 13 9 40Z'],                             // A
    [82, 'M6 0H28V8H8V16H22L28 22V34L22 40H0V32H20V24H6L0 18V6Z'],              // S
    [115, 'M0 0H30V8H19V40H11V8H0Z'],                                           // T
    [158, 'M0 0H28V7L15 40H6L18.5 8H0Z'],                                       // 7
    [192, 'M0 0H27V8H8V16H22L28 22V34L22 40H0V32H20V24H0Z']                     // 5
  ].map(([x, p], i) => `<g transform="translate(${x})"><path style="animation-delay:${120 + i * 55}ms" d="${p}"/></g>`).join('');

  const HTML = `<div class="box" aria-hidden="true">
  <svg class="mark" viewBox="0 0 120 120">
    <defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="6" y1="114" x2="114" y2="6">
      <stop style="stop-color:var(--a)"/><stop offset="1" style="stop-color:var(--b)"/></linearGradient></defs>
    <g class="orbit">
      <path fill="url(#g)" d="M114 60A54 54 0 1 1 60 6V14A46 46 0 1 0 106 60Z"/>
      <path class="close" pathLength="100" d="M60 10A50 50 0 0 1 110 60"/>
      <circle class="spark" cx="95.36" cy="24.64" r="7"/>
    </g>
    <path class="v" fill="url(#g)" d="M34 38H47L60 67 73 38H86L66 84H54Z"/>
  </svg>
  <svg class="word" viewBox="0 0 220 40">${word}</svg>
</div><span class="sr">Đang tải VAST75…</span>`;

  let host, since, timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const remove = () => { host?.remove(); host = null; };

  function show() {
    clear(); remove();
    host = document.createElement('div');
    host.id = 'vast75-loader';
    host.setAttribute('role', 'status');
    const theme = d.theme === 'auto'
      ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
      : d.theme || 'dark';
    host.dataset.theme = theme;
    host.attachShadow({ mode: 'open' }).innerHTML = `<style>${CSS}</style>${HTML}`;
    document.documentElement.appendChild(host);
    since = performance.now();
    later(hide, MAX);
  }

  function hide() {
    if (!host) return;
    clear();
    later(() => {
      host.classList.add('done');                   // 75% ring closes to 100%
      later(() => host.classList.add('out'), 380);
      later(remove, 750);
    }, Math.max(0, MIN - (performance.now() - since)));
  }

  window.VAST75Loader = { show, hide };
  show();
  if (d.manual === undefined) {
    document.readyState === 'complete' ? hide() : addEventListener('load', hide, { once: true });
  }
})();
