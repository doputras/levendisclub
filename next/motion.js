/* Levendis Club, motion for all screens.
   mount(rootElement) returns { setPaused, toggle }.
   Only transforms, opacity and one small canvas are animated. Nothing here creates page content. */
var VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

/* Each large dot splits into four smaller ones, spreading out from the focus point, until the photo is left. */
var FRAG = [
  '#version 300 es',
  'precision highp float;',
  'uniform sampler2D t,t2;uniform vec2 R,F,S,O,V;uniform float cell,P,G,T,D,K,Z,I,Y,W;uniform vec3 ink,gnd,sec;out vec4 o;',
  'const float s2=.70710678;',
  'float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}',
  'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
  'vec2 rot(vec2 p){return vec2(s2*(p.x+p.y),s2*(p.y-p.x));}',
  'vec2 inv(vec2 p){return vec2(s2*(p.x-p.y),s2*(p.x+p.y));}',
  'float tone(vec2 p,float c){',
  '  float l=W>0.?textureLod(t2,p*S+O,max(log2(c*W*.7),0.)).r:textureLod(t,p*S+O,max(log2(c*K*.7),0.)).r;',
  '  l=pow(clamp((l-V.x)/(V.y-V.x),0.,1.),Z);',
  '  float b=sin(p.x/R.y*3.1+T*.55)*sin(p.y/R.y*2.3-T*.41+1.3);',
  '  l*=1.+D*b;return clamp(mix(l,1.-l,I),0.,1.);}',
  'float plate(vec2 q,vec2 id,float c,float grow,float n){',
  '  vec2 ctr=F+inv(id*c);float v=tone(ctr,c);',
  '  float g=clamp(G*2.1-length(ctr-F)/length(R)*1.5-.25*h(id),0.,1.);g=g*g*(3.-2.*g);',
  '  float r=sqrt(v)*Y*g*grow;float d=length(q/c-id)+n*min(.05,1.6/c);float aa=.75/c;',
  '  return (1.-smoothstep(r-aa,r+aa,d))*step(.05,r);}',
  'void main(){',
  '  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);vec2 q=rot(p-F);float n=vn(p*.42)+.5*vn(p*1.1)-.75;',
  '  float c=cell,L=0.,k=0.;vec2 id;float diag=length(R);',
  '  for(int i=0;i<5;i++){',
  '    id=floor(q/c)+.5;vec2 ctr=F+inv(id*c);',
  '    float dd=length(ctr-F)/diag;L=P*7.8-dd*(5.6-P*2.2)-.55*h(id+float(i)*7.);',
  '    k=float(i);if(L<k+1.||i==4)break;c*=.5;}',
  '  vec3 photo=vec3(texture(t,p*S+O).r);',
  '  if(k>3.5){o=vec4(photo,1.);return;}',
  '  float grow=mix(.72,1.,clamp((L-k)*4.,0.,1.));if(k<.5)grow=1.;',
  '  float under=plate(q-rot(vec2(.13,.10)*c),floor((q-rot(vec2(.13,.10)*c))/c)+.5,c,grow,n);',
  '  float top=plate(q,id,c,grow,n);',
  '  vec3 col=mix(gnd,sec,under);col=mix(col,ink,top);',
  '  if(k>2.5)col=mix(col,photo,smoothstep(.35,1.,L-k));',
  '  o=vec4(col,1.);}'
].join('\n');

function Press() { /* one shared WebGL context per page */
  var cv = document.createElement('canvas');
  var gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  var u = {}; ['t', 'R', 'F', 'S', 'O', 'V', 'cell', 'P', 'G', 'T', 'D', 'K', 'Z', 'I', 'Y', 'W', 't2', 'ink', 'gnd', 'sec'].forEach(function (n) { u[n] = gl.getUniformLocation(pr, n); });
  return {
    texture: function (bmp) {
      var x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return x;
    },
    drop: function (x) { gl.deleteTexture(x); },
    print: function (f) {
      if (cv.width < f.w || cv.height < f.h) { cv.width = Math.max(cv.width, f.w); cv.height = Math.max(cv.height, f.h); }
      gl.viewport(0, cv.height - f.h, f.w, f.h);
      gl.viewport(0, 0, f.w, f.h);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, f.plate || f.tex); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, f.tex);
      gl.uniform1i(u.t, 0); gl.uniform1i(u.t2, 1); gl.uniform1f(u.W, f.plate ? f.pk : 0);
      gl.uniform2f(u.R, f.w, f.h); gl.uniform2f(u.F, f.fx, f.fy); gl.uniform2f(u.S, f.sx, f.sy); gl.uniform2f(u.O, f.ox, f.oy);
      gl.uniform2f(u.V, f.lo, f.hi); gl.uniform1f(u.cell, f.cell); gl.uniform1f(u.P, f.p); gl.uniform1f(u.G, f.g); gl.uniform1f(u.T, f.t);
      gl.uniform1f(u.D, f.drift); gl.uniform1f(u.K, f.k); gl.uniform1f(u.Z, f.gamma); gl.uniform1f(u.I, f.invert); gl.uniform1f(u.Y, f.dot);
      gl.uniform3fv(u.ink, f.ink); gl.uniform3fv(u.gnd, f.gnd); gl.uniform3fv(u.sec, f.sec);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      f.ctx.drawImage(cv, 0, cv.height - f.h, f.w, f.h, 0, 0, f.w, f.h);
    },
    close: function () { var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
  };
}

function rgb(v) { /* any CSS colour to 0..1, through a canvas so variables can hold any format */
  var c = rgb.c || (rgb.c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }));
  c.canvas.width = c.canvas.height = 1; c.fillStyle = '#000'; c.fillStyle = v.trim(); c.fillRect(0, 0, 1, 1);
  var d = c.getImageData(0, 0, 1, 1).data; return [d[0] / 255, d[1] / 255, d[2] / 255];
}
function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
function ease(x) { return 1 - Math.pow(1 - clamp(x), 3); }

function run(root, opts) {
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var still = !!opts.reduced || mq.matches;
  var paused = still, dead = false, raf = 0, press = null, last = 0, slow = 0, quality = 1;
  var offs = [], prints = [], tracks = [], t0 = performance.now(), clock = 0;
  var $ = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  function on(el, ev, fn, o) { el.addEventListener(ev, fn, o); offs.push(function () { el.removeEventListener(ev, fn, o); }); }

  var weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  function dpr() { return Math.min(window.devicePixelRatio || 1, weak ? 1.25 : 1.75) * quality; }

  function pick(el) { var a = Array.prototype.slice.call(el.querySelectorAll('img')); return a.filter(function (i) { return getComputedStyle(i).display !== 'none'; })[0] || a[0]; }

  /* ---- halftone prints ---- */
  function setup(el) {
    var num = function (k, d) { var v = parseFloat(el.getAttribute('data-ht-' + k)); return isNaN(v) ? d : v; };
    var f = (el.getAttribute('data-ht-focus') || '.5 .5').split(' ').map(Number);
    var h = {
      el: el, img: pick(el), cv: el.querySelector('canvas'), focus: f, cell: num('cell', 24), lo: num('lo', .03), hi: num('hi', .5),
      gamma: num('gamma', .8), drift: num('drift', 0), rest: num('rest', .45), from: num('from', 0), pace: num('pace', 2.4), dot: num('dot', .56), invert: num('invert', 0),
      mode: el.getAttribute('data-ht') || 'scroll', p: 0, target: 0, g: still ? 1 : 0, born: 0, seen: false, dirty: true, src: '', tex: null
    };
    h.p = h.target = still ? h.rest : h.from;
    h.ctx = h.cv && h.cv.getContext('2d', { alpha: false });
    if (!h.img || !h.ctx) return;
    prints.push(h);
    Array.prototype.forEach.call(el.querySelectorAll('img'), function (i) { on(i, 'load', function () { if (i === h.img) load(h); }); });
    if (h.img.complete && h.img.naturalWidth) load(h);
  }
  function load(h) {
    var src = h.img.currentSrc || h.img.src;
    if (!src || src === h.src || dead) return;
    h.src = src;
    var photo = function () { if (!dead) h.el.setAttribute('data-set', ''); };
    setTimeout(photo, 2500);
    var get = function (u) { return fetch(u).then(function (r) { return r.blob(); }).then(function (b) { return createImageBitmap(b); }); };
    var wide = window.matchMedia('(min-width: 900px)').matches, extra = h.el.getAttribute(wide ? 'data-ht-plate-wide' : 'data-ht-plate') || h.el.getAttribute('data-ht-plate');
    Promise.all([get(src), extra ? get(extra).catch(function () { return null; }) : null]).then(function (two) {
      var bmp = two[0], pl = two[1];
      if (dead || src !== h.src) return;
      if (!press) press = Press();
      if (!press) { photo(); root.setAttribute('data-no-print', ''); return; }                 /* no WebGL2: the photo underneath simply stays visible */
      if (h.tex) press.drop(h.tex); if (h.plate) press.drop(h.plate);
      h.plate = null; if (pl) { h.plate = press.texture(pl); h.pw = pl.width; if (pl.close) pl.close(); }
      h.tex = press.texture(bmp); h.iw = bmp.width; h.ih = bmp.height; if (bmp.close) bmp.close();
      colours(h); size(h); h.dirty = true; if (!h.born) h.born = performance.now(); el_ready(h); wake();
    }).catch(photo);
  }
  function el_ready(h) { h.el.dispatchEvent(new Event('printed')); } /* tells the page that a new picture is on the press */
  function colours(h) {
    var s = getComputedStyle(h.el), v = function (n, d) { return rgb(s.getPropertyValue(n) || d); };
    h.ink = v('--print-dot', '#fff'); h.gnd = v('--print-ground', '#000'); h.sec = v('--print-second', '#555');
  }
  function size(h) {
    var w = h.el.clientWidth, H = h.el.clientHeight, d = dpr(); if (!w || !H || !h.iw) return;
    var nw = Math.round(w * d), nh = Math.round(H * d);
    h.w = nw; h.h = nh; if (h.cv.width !== h.w || h.cv.height !== h.h) { h.cv.width = h.w; h.cv.height = h.h; }
    var pos = getComputedStyle(h.img).objectPosition.split(' ').map(function (x) { return parseFloat(x) / 100; });
    var s = Math.max(h.w / h.iw, h.h / h.ih), dw = h.iw * s, dh = h.ih * s, x = (h.w - dw) * pos[0], y = (h.h - dh) * pos[1];
    h.sx = 1 / dw; h.sy = 1 / dh; h.ox = -x / dw; h.oy = -y / dh; h.k = 1 / s; h.pk = h.plate ? h.pw / dw : 0; h.fx = x + dw * h.focus[0]; h.fy = y + dh * h.focus[1]; h.px = h.cell * d;
    h.dirty = true;
  }
  function print(h, now, dt) {
    if (!h.tex || !h.w) return;
    if (h.g < 1) { h.g = h.mode === 'enter' && !h.seen ? 0 : ease((now - h.born) / 1500); h.dirty = true; }
    var live = h.drift && !paused && h.p < .8;
    if (h.mode !== 'scroll' || h.toggled) { var d = h.target - h.p; if (Math.abs(d) > .002) { h.p += still ? d : d * (1 - Math.exp(-h.pace * dt)) + Math.sign(d) * .09 * dt; if (Math.sign(h.target - h.p) !== Math.sign(d)) h.p = h.target; h.dirty = true; } }
    if (!h.dirty && !live) return;
    h.dirty = false;
    var done = h.p >= .995;
    h.cv.style.opacity = done ? '0' : '1';
    if (done) return;
    press.print({ w: h.w, h: h.h, tex: h.tex, plate: h.plate, pk: h.pk, fx: h.fx, fy: h.fy, sx: h.sx, sy: h.sy, ox: h.ox, oy: h.oy, lo: h.lo, hi: h.hi, cell: h.px, p: h.p, g: h.g, t: clock, drift: h.drift, k: h.k, gamma: h.gamma, invert: h.invert, dot: h.dot, ink: h.ink, gnd: h.gnd, sec: h.sec, ctx: h.ctx });
    if (!h.shown) { h.shown = true; h.cv.setAttribute('data-on', ''); h.el.setAttribute('data-set', ''); }
  }

  /* ---- pinned scenes: progress is written to --p on the track, CSS does the rest ---- */
  function measure() {
    var vh = window.innerHeight;
    tracks.forEach(function (t) {
      var r = t.el.getBoundingClientRect(), run = r.height - vh, p = run > 40 ? clamp(-r.top / run) : 0;
      t.near = r.top < vh * 1.2 && r.bottom > -vh * .2;
      if (still) p = 0;
      if (Math.abs(p - t.p) > .0004) {
        t.p = p; t.el.style.setProperty('--p', p.toFixed(4)); if (p < .01 || p > .99) t.prints.forEach(function (h) { h.toggled = false; });
        if (!t.prints.some(function (h) { return h.toggled; })) t.el.toggleAttribute('data-open', p > .62);
        t.prints.forEach(function (h) { if (!h.toggled && !still) { h.p = h.target = h.from + (1 - h.from) * (function (x) { return x * x * (3 - 2 * x); })(clamp((p - .04) / .72)); h.dirty = true; } });
      }
    });
  }

  function frame(now) {
    raf = 0; if (dead) return;
    var dt = now - last; last = now;
    if (dt < 100) { if (!paused) clock += dt / 1000; slow = slow * .94 + dt * .06; if (slow > 27 && quality > .6 && now - t0 > 4000) { quality *= .8; slow = 16; prints.forEach(size); } }
    var busy = false;
    prints.forEach(function (h) {
      if (!h.near || !h.tex) return;
      if (h.drift && !paused && h.p < .8 && h.g >= 1 && Math.abs(h.target - h.p) < .002) { h.skip = !h.skip; busy = true; if (h.skip && !h.dirty) return; } /* the slow drift runs at half rate */
      print(h, now, Math.min(dt, 60) / 1000);
      if (h.g < 1 && (h.mode !== 'enter' || h.seen)) busy = true;
      if ((h.mode !== 'scroll' || h.toggled) && Math.abs(h.target - h.p) > .002) busy = true;
    });
    if (busy) wake();
  }
  function wake() { if (!raf && !dead) { raf = requestAnimationFrame(frame); } }

  /* ---- reveals ---- */
  function lines(el) { /* paragraph rises line by line; a copy is animated, the real text never moves */
    var stage = el.parentNode.querySelector('[data-lines-stage]'), node = el.firstChild;
    if (!stage || !node || node.nodeType !== 3) { el.setAttribute('data-in', ''); return; }
    var text = node.data, r = document.createRange(), rows = [], top = null, from = 0, i, re = /\S+\s*/g, m;
    while ((m = re.exec(text))) { r.setStart(node, m.index); r.setEnd(node, m.index + m[0].trimEnd().length); var y = Math.round(r.getBoundingClientRect().top); if (top === null) top = y; else if (Math.abs(y - top) > 4) { rows.push(text.slice(from, m.index)); from = m.index; top = y; } }
    rows.push(text.slice(from));
    for (i = 0; i < rows.length; i++) { var a = document.createElement('span'), b = document.createElement('span'); a.className = 'lc-row'; b.textContent = rows[i].trim(); b.style.animationDelay = i * 85 + 'ms'; a.appendChild(b); stage.appendChild(a); }
    el.style.opacity = '0'; stage.style.visibility = 'visible';
    setTimeout(function () { el.style.opacity = ''; el.setAttribute('data-in', ''); stage.style.visibility = ''; while (stage.firstChild) stage.removeChild(stage.firstChild); }, rows.length * 85 + 1000);
  }

  /* ---- start ---- */
  root.setAttribute('data-motion', still ? 'still' : 'full');
  $('[data-ht]').forEach(setup);
  $('[data-track]').forEach(function (el) { tracks.push({ el: el, p: -1, prints: prints.filter(function (h) { return el.contains(h.el) && h.mode === 'scroll'; }) }); });

  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      prints.forEach(function (h) { if (h.el === e.target) { h.near = e.isIntersecting; if (h.near) { h.dirty = true; wake(); } } });
    });
  }, { rootMargin: '20% 0px' });
  prints.forEach(function (h) { io.observe(h.el); });
  offs.push(function () { io.disconnect(); });

  var seen = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return; seen.unobserve(e.target);
      var el = e.target;
      prints.forEach(function (h) { if (h.el === el && h.mode === 'enter') { h.seen = true; if (!still) { h.born = performance.now(); setTimeout(function () { if (!h.toggled) { h.target = 1; h.dirty = true; el.parentNode.setAttribute('data-open', ''); wake(); } }, 1300); } wake(); } });
      if (el.hasAttribute('data-lines')) lines(el); else el.setAttribute('data-in', '');
    });
  }, { threshold: .25 });
  if (still) $('[data-lines],[data-rise],[data-fade]').forEach(function (el) { el.setAttribute('data-in', ''); });
  else { root.setAttribute('data-ready', ''); $('[data-lines],[data-fade]').forEach(function (el) { seen.observe(el); });
    /* a masked heading cannot see itself arrive, so its neighbour is watched instead */
    var rises = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; rises.unobserve(e.target); var r = e.target.parentNode.querySelector('[data-rise]') || e.target.querySelector('[data-rise]'); if (r) r.setAttribute('data-in', ''); }); }, { rootMargin: '0px 0px -8% 0px' });
    $('[data-rise]').forEach(function (el) { if (el.previousElementSibling) rises.observe(el.previousElementSibling); else if (el.nextElementSibling) rises.observe(el.nextElementSibling); else rises.observe(el.parentNode); });
    offs.push(function () { rises.disconnect(); }); }
  prints.forEach(function (h) { if (h.mode === 'enter') seen.observe(h.el); });
  offs.push(function () { seen.disconnect(); });

  /* header: steps aside while scrolling down, takes the tone of the section behind it */
  var bar = root.querySelector('[data-bar]'), y0 = window.scrollY, secs = $('[data-tone]');
  function header() {
    if (!bar) return;
    var y = window.scrollY, tone = null;
    if (Math.abs(y - y0) > 6) { bar.toggleAttribute('data-away', y > y0 && y > 120); y0 = y; }
    bar.toggleAttribute('data-over', y > 80);
    secs.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= 30 && r.bottom > 30) tone = s.getAttribute('data-tone'); });
    if (tone && bar.getAttribute('data-on') !== tone) bar.setAttribute('data-on', tone);
  }
  var buy = root.querySelector('[data-buy]'), dock = root.querySelector('[data-dock]');
  function docked() { if (!buy || !dock) return; var r = buy.getBoundingClientRect(); dock.toggleAttribute('data-show', r.bottom < 0 || r.top > window.innerHeight - 8); }

  var tick = 0;
  function onScroll() { if (tick) return; tick = requestAnimationFrame(function () { tick = 0; if (dead) return; measure(); header(); docked(); wake(); }); }
  on(window, 'scroll', onScroll, { passive: true });
  var ro = new ResizeObserver(function () { prints.forEach(function (h) { var i = pick(h.el); if (i !== h.img) { h.img = i; load(h); } else size(h); }); onScroll(); });
  prints.forEach(function (h) { ro.observe(h.el); }); offs.push(function () { ro.disconnect(); });
  on(document, 'visibilitychange', function () { last = performance.now(); if (!document.hidden) wake(); });
  measure(); header(); docked(); wake();
  var land = setTimeout(function () { root.setAttribute('data-landed', ''); }, still ? 0 : 2100); offs.push(function () { clearTimeout(land); });

  return {
    setPaused: function (v) { paused = v || still; root.toggleAttribute('data-paused', paused); wake(); },
    /* swaps one picture between print and photo; returns true when the photo is showing */
    toggle: function (el) { var h = prints.filter(function (x) { return x.el === el; })[0]; if (!h) return true; h.toggled = true; h.target = h.target > .7 ? 0 : 1; h.dirty = true; h.near = true; var tr = el.closest('[data-track]') || el.parentNode; tr.toggleAttribute('data-open', h.target === 1); wake(); return h.target === 1; },
    /* moves one picture to a given point between the coarsest dots (0) and the photo (1) */
    set: function (el, v) { var h = prints.filter(function (x) { return x.el === el; })[0]; if (h && h.target !== v) { h.from = h.target = v; h.dirty = true; wake(); } },
    still: still,
    destroy: function () {
      dead = true; cancelAnimationFrame(raf); offs.forEach(function (f) { f(); }); if (press) press.close();
      ['data-ready', 'data-landed', 'data-paused'].forEach(function (a) { root.removeAttribute(a); });
      $('[data-in]').forEach(function (e) { e.removeAttribute('data-in'); });
      $('[data-open]').forEach(function (e) { e.removeAttribute('data-open'); });
      tracks.forEach(function (t) { t.el.style.removeProperty('--p'); });
      prints.forEach(function (h) { h.el.removeAttribute('data-set'); h.cv.removeAttribute('data-on'); h.cv.style.opacity = ''; });
      if (bar) { bar.removeAttribute('data-away'); bar.removeAttribute('data-over'); }
    }
  };
}

function mount(root, opts) {
  opts = opts || {};
  var live = run(root, opts), paused = false;
  /* the visitor can switch reduced motion on or off while the page is open */
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', function () { live.destroy(); live = run(root, opts); if (paused) live.setPaused(true); });
  return {
    setPaused: function (v) { paused = v; live.setPaused(v); },
    toggle: function (el) { return live.toggle(el); },
    set: function (el, v) { live.set(el, v); },
    destroy: function () { live.destroy(); }
  };
}
export { mount };
