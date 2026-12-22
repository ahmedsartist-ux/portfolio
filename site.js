/* Ahmed Saad · portfolio v7 · interactions. No dependencies. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const html = document.documentElement;
  const body = document.body;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const desk = matchMedia('(min-width: 981px)');

  /* ---------- input state ---------- */
  const ptr = { x: innerWidth * 0.76, y: innerHeight * 0.4, live: false };
  let lastInput = performance.now();
  let looping = false;
  const wake = () => { lastInput = performance.now(); if (!looping && !reduced && !document.hidden) { looping = true; requestAnimationFrame(frame); } };
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { ptr.x = e.clientX; ptr.y = e.clientY; ptr.live = true; } wake(); }, { passive: true });
  ['touchstart', 'keydown', 'wheel'].forEach(ev => addEventListener(ev, wake, { passive: true }));

  /* ---------- the studio light (WebGL; the CSS gradient on <body> is the fallback) ---------- */
  const RED = [1, 0.231, 0.322];
  const light = { x: 0.76, y: 0.4, ax: 0.76, ay: 0.4, col: RED.slice(), tint: null, glow: 1, k: 0, inWork: false, inContact: false };
  const cv = $('#light');
  let gl = null;
  const uni = {};
  const FRAG = `precision mediump float;
uniform vec2 r;uniform float t;uniform vec2 m;uniform float s;uniform vec3 c;uniform float k;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,v=0.;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*r)/r.y;
  vec2 lp=(m-.5)*vec2(r.x/r.y,1.);
  float asp=min(1.,r.x/r.y);
  float d=length(p-lp)*mix(2.1,1.,asp);
  float smoke=fbm(p*1.7+vec2(t*.035,-t*.022)+s*1.3);
  float glow=exp(-d*2.5)*(.5+.85*smoke);
  vec2 q=vec2(-.62*r.x/r.y,-.46)+.06*vec2(sin(t*.11),cos(t*.09));
  float g2=exp(-length(p-q)*2.1*mix(1.8,1.,asp))*(.3+.55*fbm(p*2.2-t*.02));
  float lum=(glow+.5*g2)*k;
  vec3 base=vec3(.071,.035,.047);
  vec3 col=base+c*lum*.4+vec3(.4,.04,.09)*g2*.14*k;
  float cell=r.y/96.;
  vec2 g=fract(gl_FragCoord.xy/cell)-.5;
  float rad=clamp(lum,0.,1.)*.44;
  col+=c*smoothstep(rad,rad-.09,length(g))*lum*.1;
  col*=1.-.42*dot(p,p);
  col+=(h(gl_FragCoord.xy+t)-.5)*.022;
  gl_FragColor=vec4(col,1.);
}`;
  function initGL() {
    try { gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); } catch (e) { gl = null; }
    if (!gl) { cv.remove(); return; }
    const mk = (type, src) => { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); return sh; };
    const pr = gl.createProgram();
    gl.attachShader(pr, mk(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { gl = null; cv.remove(); return; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (const name of ['r', 't', 'm', 's', 'c', 'k']) uni[name] = gl.getUniformLocation(pr, name);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; });
    sizeGL();
  }
  function sizeGL() {
    if (!gl) return;
    const scale = Math.min(devicePixelRatio || 1, 1.5) * 0.6;
    cv.width = Math.max(2, Math.round(innerWidth * scale));
    cv.height = Math.max(2, Math.round(innerHeight * scale));
    gl.viewport(0, 0, cv.width, cv.height);
  }
  function drawGL(t) {
    if (!gl) return;
    gl.uniform2f(uni.r, cv.width, cv.height);
    gl.uniform1f(uni.t, t);
    gl.uniform2f(uni.m, light.x, 1 - light.y);
    gl.uniform1f(uni.s, scrollY / Math.max(1, innerHeight));
    gl.uniform3f(uni.c, light.col[0], light.col[1], light.col[2]);
    gl.uniform1f(uni.k, light.k);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---------- 2 · work: before / after ---------- */
  const cmp = $('#cmp'), pinwrap = $('#pinwrap'), stateEl = $('#cmpstate');
  const beats = $$('#beats .beat'), rail = $$('.rail i'), toggleBtns = $$('#toggle button');
  let pinned = false, curBeat = -1, isAfter = null, curW = 0, autoDone = false, wipeAnim = 0;
  function setW(w) {
    curW = w;
    cmp.style.setProperty('--w', w.toFixed(4));
    cmp.classList.toggle('wiping', w > 0.004 && w < 0.996);
    const after = w > 0.5;
    if (after !== isAfter) {
      isAfter = after;
      stateEl.textContent = after ? 'After' : 'Before';
      toggleBtns.forEach(b => b.setAttribute('aria-pressed', String((b.dataset.v === '1') === after)));
    }
    cmp.classList.toggle('dim-on', pinned ? curBeat === 1 && w > 0.27 : w > 0.996);
  }
  function setBeat(b) {
    if (b === curBeat) return;
    curBeat = b;
    beats.forEach((el, i) => el.classList.toggle('on', i === b));
    rail.forEach((el, i) => el.classList.toggle('on', i <= b));
  }
  function workFn(p) {
    setBeat(p < 0.18 ? 0 : p < 0.44 ? 1 : p < 0.72 ? 2 : 3);
    setW(seg(p, 0.14, 0.52));
  }
  function wipeTo(target, ms) {
    cancelAnimationFrame(wipeAnim);
    if (reduced) { setW(target); return; }
    const from = curW, start = performance.now();
    const step = now => {
      const u = clamp((now - start) / ms);
      const e = u < 0.5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2;
      setW(from + (target - from) * e);
      if (u < 1) wipeAnim = requestAnimationFrame(step);
    };
    wipeAnim = requestAnimationFrame(step);
  }
  function setPinned(on) {
    pinned = on;
    html.classList.toggle('pinwork', on);
    curBeat = -1;
    if (on) { cancelAnimationFrame(wipeAnim); onScroll(); }
    else { beats.forEach(el => el.classList.remove('on')); setW(autoDone || reduced ? 1 : 0); }
  }
  toggleBtns.forEach(b => b.addEventListener('click', () => { autoDone = true; wipeTo(+b.dataset.v, 420); }));
  new IntersectionObserver((es, io) => {
    if (!es[0].isIntersecting || pinned) return;
    io.disconnect();
    if (!autoDone) { autoDone = true; wipeTo(1, 1400); }
  }, { threshold: 0.6 }).observe($('.cmp-frame'));

  const kel = $('#kelvin'), kout = $('#kout');
  function setK(K) {
    let c = 'transparent', b = 1, s = 1;
    light.tint = null;
    if (K < 3000) { c = `rgba(255,140,40,${((3000 - K) / 300 * 0.24).toFixed(3)})`; light.tint = [1, 0.5, 0.2]; }
    else if (K > 3000) {
      const u = (K - 3000) / 3500;
      c = `rgba(150,195,255,${(u * 0.6).toFixed(3)})`; b = 1 + u * 0.1; s = 1 - u * 0.35;
      light.tint = [1 - 0.45 * u, 0.231 + 0.55 * u, 0.322 + 0.68 * u];
    }
    cmp.style.setProperty('--kc', c);
    cmp.style.setProperty('--kb', b.toFixed(3));
    cmp.style.setProperty('--ks', s.toFixed(3));
    kout.textContent = `${K} K · ${K < 3300 ? 'warm' : K < 4600 ? 'neutral' : 'cool'}`;
  }
  kel.addEventListener('input', () => { setK(+kel.value); wake(); });
  const hold = $('#hold');
  const holdOn = e => { e.preventDefault(); cmp.classList.add('hold'); };
  const holdOff = () => cmp.classList.remove('hold');
  hold.addEventListener('pointerdown', holdOn);
  ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(ev => hold.addEventListener(ev, holdOff));
  hold.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') holdOn(e); });
  hold.addEventListener('keyup', holdOff);
  hold.addEventListener('contextmenu', e => e.preventDefault());

  /* ---------- scroll: bar, dock, light anchors, the pinned scene, the phone action bar ---------- */
  const secs = $$('main > section');
  const dock = $('#dock'), dockLinks = $$('#dock a');
  const actionbar = $('#actionbar'), barcta = $('#barcta'), heroCta = $('#herocta'), topCta = $('#topcta');
  const offers = $$('#offers .offer');
  const waInView = new Set();
  const waHref = { gen: heroCta.href, space: $('.work-end .btn').href, tool: offers[1].querySelector('.btn').href };
  let activeSec = null, lastY = scrollY, sheetOpen = false;
  function litOffer(el) { offers.forEach(o => o.classList.toggle('lit', o === el)); }
  function onScroll() {
    const vh = innerHeight, y = scrollY;
    html.classList.toggle('scrolled', y > 24);
    if (y > lastY + 6 && y > vh * 0.6) dock.classList.add('away');
    else if (y < lastY - 6 || y < vh * 0.3) dock.classList.remove('away');
    lastY = y;
    if (pinned) {
      const r = pinwrap.getBoundingClientRect(), total = r.height - vh;
      workFn(total > 0 ? clamp(-r.top / total) : 0);
    }
    let cur = secs[0];
    for (const s of secs) { if (s.getBoundingClientRect().top <= vh * 0.5) cur = s; }
    if (cur !== activeSec) {
      activeSec = cur;
      const [ax, ay] = cur.dataset.light.split(',').map(Number);
      light.ax = ax; light.ay = ay; light.glow = +cur.dataset.glow;
      light.inWork = cur.id === 'work'; light.inContact = cur.id === 'contact';
      dockLinks.forEach(a => { const on = a.dataset.s === cur.id; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      barcta.href = cur.id === 'work' || cur.id === 'method' ? waHref.space : cur.id === 'software' ? waHref.tool : waHref.gen;
    }
    if (!canHover && activeSec.id === 'services') {
      let best = offers[0], bestD = Infinity;
      for (const o of offers) { const r = o.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - vh / 2); if (d < bestD) { bestD = d; best = o; } }
      litOffer(best);
    }
    syncBars();
  }
  function syncBars() {
    topCta.classList.toggle('quiet', waInView.size > 0);
    const pastHero = heroCta.getBoundingClientRect().bottom < 0;
    actionbar.classList.toggle('show', pastHero && waInView.size === 0 && !sheetOpen && !body.classList.contains('cinema'));
  }
  const waIO = new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) waInView.add(e.target); else waInView.delete(e.target); });
    syncBars();
  }, { threshold: 0.6, rootMargin: '-68px 0px 0px 0px' });
  $$('[data-wa]').forEach(el => waIO.observe(el));
  let ticking = false;
  addEventListener('scroll', () => {
    wake();
    if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; onScroll(); if (reduced) drawStill(); }); }
  }, { passive: true });
  addEventListener('resize', () => { sizeGL(); onScroll(); if (reduced) drawStill(); });
  const syncPin = () => setPinned(desk.matches && !reduced);
  desk.addEventListener('change', syncPin);

  /* ---------- main loop: the light follows, the name catches it ---------- */
  const nameEl = $('#name');
  const t0 = performance.now();
  let intro = reduced ? 1 : 0, skip = false;
  function drawStill() {
    light.x = light.ax; light.y = light.ay; light.k = light.glow;
    drawGL(0);
  }
  function frame(now) {
    if (document.hidden) { looping = false; return; }
    const dark = body.classList.contains('cinema');
    const idle = now - lastInput > 4000 && intro >= 1 && !light.inContact;
    if (idle || dark) {
      if (dark) { light.k += (0 - light.k) * 0.12; drawGL((now - t0) / 1000); if (light.k > 0.01) { requestAnimationFrame(frame); return; } }
      looping = false; return;
    }
    requestAnimationFrame(frame);
    if (!canHover) { skip = !skip; if (skip) return; }
    const t = (now - t0) / 1000;
    if (intro < 1) intro = clamp((now - t0 - 120) / 700);
    let tx = light.ax, ty = light.ay;
    if (ptr.live) { tx = tx * 0.45 + (ptr.x / innerWidth) * 0.55; ty = ty * 0.45 + (ptr.y / innerHeight) * 0.55; }
    else { tx += 0.07 * Math.sin(t * 0.4); ty += 0.05 * Math.cos(t * 0.31); }
    const ease = canHover ? 0.045 : 0.09;
    light.x += (tx - light.x) * ease; light.y += (ty - light.y) * ease;
    const breath = light.inContact ? 1 + 0.05 * Math.sin(t * 0.9) : 1;
    const eased = 1 - (1 - intro) ** 3;
    light.k += (light.glow * breath * eased - light.k) * (intro < 1 ? 0.3 : 0.05);
    const goal = light.inWork && light.tint ? light.tint : RED;
    for (let i = 0; i < 3; i++) light.col[i] += (goal[i] - light.col[i]) * 0.05;
    drawGL(t);
    if (canHover && ptr.live) {
      const nr = nameEl.getBoundingClientRect();
      if (nr.bottom > 0 && nr.top < innerHeight) {
        nameEl.style.setProperty('--lx', (ptr.x - nr.left).toFixed(0) + 'px');
        nameEl.style.setProperty('--ly', (ptr.y - nr.top).toFixed(0) + 'px');
        nameEl.style.setProperty('--lr', Math.max(240, nr.width * 0.5).toFixed(0) + 'px');
      }
    }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

  /* ---------- small helpers ---------- */
  const once = (el, fn, threshold = 0.4) => { const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); fn(); } }, { threshold }); io.observe(el); };
  const countTo = (el, to, ms) => {
    if (reduced) return;
    const start = performance.now();
    const step = now => { const u = clamp((now - start) / ms); el.textContent = Math.round(to * (1 - (1 - u) ** 3)); if (u < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };

  /* ---------- 3 · method ---------- */
  const tracker = $('#tracker');
  once(tracker, () => { tracker.classList.add('go'); countTo($('#trpct'), 58, 1600); });
  if (desk.matches) $$('.steps details').forEach(d => { d.open = true; });

  /* ---------- 4 · software: app tabs ---------- */
  const tabs = $$('#apps [role=tab]'), panels = $$('#apps .app');
  function pickApp(i, focus) {
    tabs.forEach((tab, n) => { const on = n === i; tab.setAttribute('aria-selected', String(on)); tab.tabIndex = on ? 0 : -1; panels[n].hidden = !on; });
    if (focus) { tabs[i].focus(); tabs[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced ? 'auto' : 'smooth' }); }
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => pickApp(i, false));
    tab.addEventListener('keydown', e => {
      const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (move) { e.preventDefault(); pickApp((i + move + tabs.length) % tabs.length, true); }
      else if (e.key === 'Home') { e.preventDefault(); pickApp(0, true); }
      else if (e.key === 'End') { e.preventDefault(); pickApp(tabs.length - 1, true); }
    });
  });
  pickApp(0, false);
  $$('[data-count]').forEach(el => once(el, () => countTo(el, +el.dataset.count, 1100)));

  /* ---------- 4 · software: the recording and its timer ---------- */
  const qv = $('#qvid'), qtimer = $('#qtimer'), qtoggle = $('#qtoggle');
  let qUserPaused = reduced, qRaf = 0;
  // The recording runs at x2 while the app reads the page, then at x1; this maps clip time to the real seconds.
  const realSeconds = tc => tc < 0.15 ? 0 : tc < 3.6 ? (tc - 0.15) * 2 : tc < 7.4 ? 6.9 + (tc - 3.6) : 10.7;
  const qTick = () => { qtimer.textContent = realSeconds(qv.currentTime).toFixed(1) + ' s'; if (!qv.paused) qRaf = requestAnimationFrame(qTick); };
  const qSync = () => {
    const playing = !qv.paused;
    qtoggle.setAttribute('aria-label', playing ? 'Pause the recording' : 'Play the recording');
    qtoggle.querySelector('use').setAttribute('href', playing ? '#i-pause' : '#i-play');
    cancelAnimationFrame(qRaf);
    qTick();
  };
  qv.addEventListener('play', qSync);
  qv.addEventListener('pause', qSync);
  qtoggle.addEventListener('click', () => { if (qv.paused) { qUserPaused = false; qv.play().catch(() => {}); } else { qUserPaused = true; qv.pause(); } });
  new IntersectionObserver(es => {
    if (es[0].isIntersecting) { if (!qUserPaused) qv.play().catch(() => {}); } else qv.pause();
  }, { threshold: 0.35 }).observe(qv);
  qSync();

  /* ---------- 4 · software: the film (three small parts joined on play), lights down ---------- */
  const film = $('#film'), filmFrame = $('#filmframe'), filmBtn = $('#filmbtn'), filmState = $('#filmstate'), dim = $('#dim');
  let filmVideo = null, filmBusy = false;
  const cinema = on => { body.classList.toggle('cinema', on); syncBars(); if (!on) wake(); else if (!looping && !reduced) { looping = true; requestAnimationFrame(frame); } };
  async function loadFilm() {
    if (film.dataset.src) return film.dataset.src;
    const count = +film.dataset.parts || 3;
    const got = new Array(count).fill(0), sizes = new Array(count).fill(0);
    const parts = await Promise.all(Array.from({ length: count }, async (_, i) => {
      const res = await fetch(`film.part0${i}`);
      if (!res.ok) throw new Error('film ' + res.status);
      sizes[i] = +res.headers.get('content-length') || 3500000;
      if (!res.body) return res.arrayBuffer();
      const reader = res.body.getReader(), chunks = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value); got[i] += value.length;
        const pct = Math.round(100 * got.reduce((a, b) => a + b, 0) / (sizes.reduce((a, b) => a + b, 0) || 1));
        filmState.textContent = `Loading the film · ${Math.min(99, pct)}%`;
      }
      return new Blob(chunks);
    }));
    return URL.createObjectURL(new Blob(parts, { type: 'video/mp4' }));
  }
  filmBtn.addEventListener('click', async () => {
    if (filmBusy) return;
    filmBusy = true; filmState.textContent = 'Loading the film';
    try {
      const v = document.createElement('video');
      v.controls = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('aria-label', 'Break the Loop, a 79-second film of the four engineering apps');
      v.src = await loadFilm();
      v.addEventListener('play', () => cinema(true));
      v.addEventListener('pause', () => cinema(false));
      v.addEventListener('ended', () => cinema(false));
      filmFrame.replaceChildren(v);
      filmVideo = v;
      v.play().catch(() => {});
      v.focus({ preventScroll: true });
    } catch (err) {
      filmBusy = false;
      filmState.textContent = 'The film could not load. Tap to try again.';
    }
  });
  dim.addEventListener('click', () => { if (filmVideo) filmVideo.pause(); });

  /* ---------- 5 · services: the light picks the offer ---------- */
  offers.forEach(o => {
    if (canHover) {
      o.addEventListener('pointerenter', () => litOffer(o));
      o.addEventListener('pointermove', e => {
        const r = o.getBoundingClientRect();
        o.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
        o.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
      });
    }
    o.addEventListener('focusin', () => litOffer(o));
  });

  /* ---------- chrome: phone menu, copy, dock ---------- */
  const menuBtn = $('#menubtn'), sheet = $('#sheet');
  function setSheet(open) {
    sheetOpen = open;
    sheet.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Close' : 'Menu';
    html.style.overflow = open ? 'hidden' : '';
    syncBars();
  }
  menuBtn.addEventListener('click', () => setSheet(sheet.hidden));
  sheet.addEventListener('click', e => { if (e.target.closest('a')) setSheet(false); });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (sheetOpen) { setSheet(false); menuBtn.focus(); }
    if (filmVideo && body.classList.contains('cinema')) filmVideo.pause();
  });
  desk.addEventListener('change', () => { if (desk.matches && sheetOpen) setSheet(false); });

  const copyBtn = $('#copy');
  copyBtn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copyBtn.dataset.copy); copyBtn.textContent = 'Copied'; }
    catch (err) { const range = document.createRange(); range.selectNodeContents($('#mail')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range); copyBtn.textContent = 'Selected'; }
    setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1600);
  });

  if (canHover && !reduced) {
    dock.addEventListener('pointermove', e => dockLinks.forEach(a => {
      const r = a.getBoundingClientRect(), d = Math.abs(e.clientX - (r.left + r.width / 2));
      a.style.setProperty('--k', (1 + 0.3 * Math.max(0, 1 - d / 120) ** 2).toFixed(3));
    }));
    dock.addEventListener('pointerleave', () => dockLinks.forEach(a => a.style.removeProperty('--k')));
    addEventListener('pointermove', e => { if (e.clientY > innerHeight - 110) dock.classList.remove('away'); }, { passive: true });
  }

  /* ---------- once the page has loaded, fetch the pictures further down so no plate is ever empty ---------- */
  addEventListener('load', () => $$('img[loading=lazy]').forEach(img => { img.loading = 'eager'; }));

  /* ---------- lights on ---------- */
  initGL();
  setK(+kel.value);
  setW(0);
  syncPin();
  onScroll();
  if (reduced) { if (!pinned) setW(1); drawStill(); }
  else wake();
})();
