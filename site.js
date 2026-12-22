/* Ahmed Saad · portfolio v6 · interactions. No dependencies. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const html = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const desk = matchMedia('(min-width: 981px)');

  /* ---------- pointer state ---------- */
  const ptr = { x: innerWidth * 0.7, y: innerHeight * 0.4, live: false };
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { ptr.x = e.clientX; ptr.y = e.clientY; ptr.live = true; } }, { passive: true });

  /* ---------- studio light (WebGL, falls back to the CSS gradient) ---------- */
  const RED = [1, 0.231, 0.322];
  const light = { x: 0.72, y: 0.42, ax: 0.72, ay: 0.42, col: RED.slice(), tint: null, inFlat: false };
  const cv = $('#light');
  let gl = null, uni = {};
  const FRAG = `precision mediump float;
uniform vec2 r;uniform float t;uniform vec2 m;uniform float s;uniform vec3 c;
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
  float beam=pow(max(0.,1.-abs(dot(normalize(p-lp+1e-4),vec2(.42,-.91)))),22.)*exp(-d*1.3)*.16;
  float lum=glow+.55*g2+beam;
  vec3 base=vec3(.071,.035,.047);
  vec3 col=base+c*lum*.4+vec3(.4,.04,.09)*g2*.16;
  float cell=r.y/96.;
  vec2 g=fract(gl_FragCoord.xy/cell)-.5;
  float rad=clamp(lum,0.,1.)*.46;
  float dotm=smoothstep(rad,rad-.09,length(g));
  col+=c*dotm*lum*.2;
  col*=1.-.42*dot(p,p);
  col+=(h(gl_FragCoord.xy+t)-.5)*.03;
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
    for (const k of ['r', 't', 'm', 's', 'c']) uni[k] = gl.getUniformLocation(pr, k);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; });
    sizeGL();
  }
  function sizeGL() {
    if (!gl) return;
    const k = Math.min(devicePixelRatio || 1, 1.5) * 0.6;
    cv.width = Math.max(2, Math.round(innerWidth * k));
    cv.height = Math.max(2, Math.round(innerHeight * k));
    gl.viewport(0, 0, cv.width, cv.height);
  }
  function drawGL(t) {
    if (!gl) return;
    gl.uniform2f(uni.r, cv.width, cv.height);
    gl.uniform1f(uni.t, t);
    gl.uniform2f(uni.m, light.x, 1 - light.y);
    gl.uniform1f(uni.s, scrollY / Math.max(1, innerHeight));
    gl.uniform3f(uni.c, light.col[0], light.col[1], light.col[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---------- scroll scenes ---------- */
  const bar = $('#bar');
  const cmp = $('#cmp');
  const flat = $('#flat');
  const beats = $$('.beat', flat), rail = $$('.rail li', flat), hots = $$('.hot', cmp);
  const cuts = [0.12, 0.27, 0.44, 0.57, 0.69, 0.81];
  let curBeat = -1;
  function flatFn(p) {
    const w = seg(p, 0.10, 0.62);
    cmp.style.setProperty('--w', w.toFixed(4));
    cmp.classList.toggle('wiping', w > 0.002 && w < 0.998);
    cmp.classList.toggle('some', w > 0.1);
    cmp.classList.toggle('done', w >= 0.998);
    let b = 0;
    while (b < cuts.length && p >= cuts[b]) b++;
    if (b !== curBeat) {
      curBeat = b;
      beats.forEach((e, i) => e.classList.toggle('on', i === b));
      rail.forEach((e, i) => e.classList.toggle('on', i === b));
    }
    hots.forEach(hEl => hEl.classList.toggle('on', b >= +hEl.dataset.b && w * 100 >= parseFloat(hEl.style.getPropertyValue('--y')) + 5));
  }
  const proc = $('#process'), track = $('#track');
  function procFn(p) {
    if (!desk.matches) { track.style.transform = ''; return; }
    const max = Math.max(0, track.scrollWidth - innerWidth);
    track.style.transform = `translate3d(${(-max * seg(p, 0.05, 0.95)).toFixed(1)}px,0,0)`;
    proc.style.setProperty('--p', seg(p, 0.05, 0.95).toFixed(4));
  }
  const scenes = [[flat, flatFn], [proc, procFn]];
  const lightSecs = $$('[data-light]');
  const dockLinks = $$('#dock a');
  let activeSec = null;
  function onScroll() {
    const vh = innerHeight;
    const max = html.scrollHeight - vh;
    bar.style.transform = `scaleX(${max > 0 ? clamp(scrollY / max) : 0})`;
    for (const [el, fn] of scenes) {
      const r = el.getBoundingClientRect();
      const total = r.height - vh;
      fn(total > 0 ? clamp(-r.top / total) : 0);
    }
    let cur = null;
    for (const s of lightSecs) { const r = s.getBoundingClientRect(); if (r.top <= vh * 0.5 && r.bottom > vh * 0.5) { cur = s; break; } }
    if (cur && cur !== activeSec) {
      activeSec = cur;
      const [ax, ay] = cur.dataset.light.split(',').map(Number);
      light.ax = ax; light.ay = ay; light.inFlat = cur === flat;
      dockLinks.forEach(a => a.classList.toggle('on', a.dataset.s === cur.id));
    }
  }
  let ticking = false;
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; onScroll(); if (reduced) drawGL(0); }); } }, { passive: true });
  addEventListener('resize', () => { sizeGL(); onScroll(); if (reduced) drawGL(0); });

  /* ---------- kelvin + hold-to-compare ---------- */
  const kel = $('#kelvin'), kout = $('#kout');
  function setK(K) {
    let c = 'transparent', b = 1, s = 1;
    light.tint = null;
    if (K < 3000) { const a = (3000 - K) / 300 * 0.24; c = `rgba(255,140,40,${a.toFixed(3)})`; light.tint = [1, 0.5, 0.2]; }
    else if (K > 3000) {
      const t = (K - 3000) / 3500;
      c = `rgba(150,195,255,${(t * 0.6).toFixed(3)})`; b = 1 + t * 0.1; s = 1 - t * 0.35;
      light.tint = [1 - 0.45 * t, 0.231 + 0.55 * t, 0.322 + 0.68 * t];
    }
    cmp.style.setProperty('--kc', c);
    cmp.style.setProperty('--kb', b.toFixed(3));
    cmp.style.setProperty('--ks', s.toFixed(3));
    kout.textContent = `${K} K · ${K < 3300 ? 'warm' : K < 4600 ? 'neutral' : 'cool'}`;
  }
  kel.addEventListener('input', () => setK(+kel.value));
  const hold = $('#hold');
  const holdOn = e => { e.preventDefault(); cmp.classList.add('hold'); };
  const holdOff = () => cmp.classList.remove('hold');
  hold.addEventListener('pointerdown', holdOn);
  ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(ev => hold.addEventListener(ev, holdOff));
  hold.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') holdOn(e); });
  hold.addEventListener('keyup', holdOff);

  /* ---------- main loop: light, hero name, cursor ---------- */
  const nameEl = $('#name'), cursor = $('#cursor');
  const cur = { x: ptr.x, y: ptr.y };
  let t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000;
    let tx = light.ax, ty = light.ay;
    if (ptr.live) { tx = tx * 0.45 + (ptr.x / innerWidth) * 0.55; ty = ty * 0.45 + (ptr.y / innerHeight) * 0.55; }
    else { tx += 0.08 * Math.sin(t * 0.4); ty += 0.06 * Math.cos(t * 0.31); }
    light.x += (tx - light.x) * 0.045; light.y += (ty - light.y) * 0.045;
    const goal = light.inFlat && light.tint ? light.tint : RED;
    for (let i = 0; i < 3; i++) light.col[i] += (goal[i] - light.col[i]) * 0.05;
    drawGL(t);
    const nr = nameEl.getBoundingClientRect();
    if (nr.bottom > 0 && nr.top < innerHeight) {
      const lx = ptr.live ? ptr.x - nr.left : nr.width * (0.5 + 0.44 * Math.sin(t * 0.55));
      const ly = ptr.live ? ptr.y - nr.top : nr.height * (0.5 + 0.3 * Math.sin(t * 0.9));
      nameEl.style.setProperty('--lx', lx.toFixed(1) + 'px');
      nameEl.style.setProperty('--ly', ly.toFixed(1) + 'px');
      nameEl.style.setProperty('--lr', Math.max(220, nr.width * 0.42).toFixed(0) + 'px');
    }
    if (canHover && ptr.live) {
      cur.x += (ptr.x - cur.x) * 0.22; cur.y += (ptr.y - cur.y) * 0.22;
      cursor.style.transform = `translate3d(${cur.x.toFixed(1)}px,${cur.y.toFixed(1)}px,0)`;
      cursor.classList.add('on');
    }
    if (!document.hidden) requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !reduced) requestAnimationFrame(frame); });

  /* ---------- hover craft: cursor, tilt, magnets, docks ---------- */
  if (canHover) {
    document.addEventListener('pointerover', e => cursor.classList.toggle('big', !!e.target.closest('a,button,input,[data-tilt]')));
    if (!reduced) {
      $$('[data-tilt]').forEach(el => {
        el.addEventListener('pointermove', e => {
          const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          el.style.setProperty('--rx', ((0.5 - y) * 9).toFixed(2) + 'deg');
          el.style.setProperty('--ry', ((x - 0.5) * 11).toFixed(2) + 'deg');
          el.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
          el.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
        });
        el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
      });
      $$('[data-mag]').forEach(el => {
        el.addEventListener('pointermove', e => {
          const r = el.getBoundingClientRect();
          el.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1)}px,${((e.clientY - r.top - r.height / 2) * 0.32).toFixed(1)}px)`;
        });
        el.addEventListener('pointerleave', () => { el.style.transform = ''; });
      });
      const magnify = (box, sel, maxK, range) => {
        const items = $$(sel, box);
        box.addEventListener('pointermove', e => items.forEach(it => {
          const r = it.getBoundingClientRect(), d = Math.abs(e.clientX - (r.left + r.width / 2));
          it.style.setProperty('--k', (1 + (maxK - 1) * Math.max(0, 1 - d / range) ** 2).toFixed(3));
        }));
        box.addEventListener('pointerleave', () => items.forEach(it => it.style.removeProperty('--k')));
      };
      magnify($('#dock'), 'a', 1.55, 130);
      if (desk.matches) magnify($('#appdock'), 'li', 1.5, 150);
    }
  }

  /* ---------- reveals, counters, tracker, videos ---------- */
  function startReveals() {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('[data-r]').forEach(el => io.observe(el));
  }
  const countTo = (el, to, ms) => {
    if (reduced) { el.textContent = to; return; }
    const s = performance.now();
    const step = n => { const k = clamp((n - s) / ms); el.textContent = Math.round(to * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const once = (el, fn) => { const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); fn(); } }, { threshold: 0.4 }); io.observe(el); };
  const tracker = $('#tracker');
  once(tracker, () => { tracker.classList.add('go'); countTo($('#trpct'), 58, 1600); });
  $$('[data-count]').forEach(el => once(el, () => countTo(el, +el.dataset.count, 1100)));
  const qv = $('#qvid');
  new IntersectionObserver(es => { if (es[0].isIntersecting) { qv.play().catch(() => {}); } else { qv.pause(); } }, { threshold: 0.35 }).observe(qv);

  /* ---------- film: three small parts stitched on play ---------- */
  const film = $('#film'), filmBtn = $('#filmbtn');
  let filmBusy = false;
  filmBtn.addEventListener('click', async () => {
    if (filmBusy) return;
    filmBusy = true; filmBtn.classList.add('loading');
    try {
      const v = document.createElement('video');
      v.controls = true; v.playsInline = true; v.poster = 'film-cover.webp';
      if (film.dataset.src) v.src = film.dataset.src;
      else {
        const names = Array.from({ length: +film.dataset.parts || 3 }, (_, i) => `film.part0${i}`);
        const parts = await Promise.all(names.map(u => fetch(u).then(r => { if (!r.ok) throw new Error('film ' + r.status); return r.arrayBuffer(); })));
        v.src = URL.createObjectURL(new Blob(parts, { type: 'video/mp4' }));
      }
      film.replaceChildren(v);
      v.play().catch(() => {});
    } catch (err) {
      filmBusy = false; filmBtn.classList.remove('loading');
      filmBtn.querySelector('.film-meta').lastChild.textContent = ' The film could not load here. Watch it on LinkedIn.';
      filmBtn.addEventListener('click', () => open('https://www.linkedin.com/in/eng-ahmedsaad/recent-activity/all/', '_blank', 'noopener'), { once: true });
    }
  });

  /* ---------- lights on ---------- */
  initGL();
  setK(+kel.value);
  onScroll();
  let litDone = false;
  const lit = () => { if (litDone) return; litDone = true; html.classList.add('lit'); startReveals(); };
  if (reduced) { lit(); drawGL(0); }
  else {
    requestAnimationFrame(frame);
    addEventListener('load', () => setTimeout(lit, 950));
    setTimeout(lit, 2800);
  }
})();
