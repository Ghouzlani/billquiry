/* Billquiry · shared behaviour for every page. No libraries. */
(function () {
  'use strict';
  window.__bq = true;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var ease = function (p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement, body = document.body;
  var onFrame = [];

  /* ---------- navigation ---------- */
  var nav = $('.nav'), burger = $('.burger'), sheet = $('.sheet'), lastY = scrollY;
  function menu(open) {
    body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    $('main').inert = open; $('.foot').inert = open;
    if (open) { nav.classList.remove('is-off'); $('a', sheet).focus(); }
  }
  burger.addEventListener('click', function () { menu(!body.classList.contains('menu-open')); });
  sheet.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && body.classList.contains('menu-open')) { menu(false); burger.focus(); } });
  matchMedia('(min-width:901px)').addEventListener('change', function (e) { if (e.matches) menu(false); });
  nav.addEventListener('focusin', function () { nav.classList.remove('is-off'); });
  onFrame.push(function (y) {
    nav.classList.toggle('is-on', y > 24);
    if (Math.abs(y - lastY) > 6) { nav.classList.toggle('is-off', y > lastY && y > 700 && !body.classList.contains('menu-open')); lastY = y; }
  });

  /* ---------- reveals and drifting light ---------- */
  var seen = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in-view'); seen.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -9% 0px', threshold: .05 });
  $$('[data-r],.foot__w').forEach(function (el) { seen.observe(el); });
  var glow = $('.glow');
  var tint = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { var c = e.target.dataset.g.split(','); glow.style.setProperty('--g1', c[0]); glow.style.setProperty('--g2', c[1]); } });
  }, { rootMargin: '-48% 0px -48% 0px' });
  $$('[data-g]').forEach(function (el) { tint.observe(el); });

  /* ---------- gentle parallax inside the service cards ---------- */
  if (!still) $$('.door__v').forEach(function (v) {
    onFrame.push(function (y, h) {
      var r = v.getBoundingClientRect(); if (r.bottom < -100 || r.top > h + 100) return;
      var p = (r.top + r.height / 2 - h / 2) / h;
      v.style.setProperty('--py', (p * -46).toFixed(1) + 'px'); v.style.setProperty('--py2', (p * 80).toFixed(1) + 'px');
    });
  });

  /* ---------- the path ---------- */
  var path = $('.path');
  if (path) {
    var stops = $$('li', path);
    onFrame.push(function (y, h) {
      var r = path.getBoundingClientRect(), p = still ? 1 : clamp((h * .82 - r.top) / (h * .5 + r.height * .35), 0, 1);
      path.style.setProperty('--p', p.toFixed(4));
      stops.forEach(function (li, i) { li.classList.toggle('is-on', p >= (i * 2 + .9) / 8); });
    });
  }

  /* ---------- 3D planet: a small video carrying its own transparency ---------- */
  var planetFile = null; /* loaded whole, because Safari will not stream from a host without partial downloads */
  function planet(box) {
    var cv = document.createElement('canvas'), gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true });
    if (!gl) return null;
    cv.width = cv.height = 640; gl.viewport(0, 0, 640, 640);
    var v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'auto';
    planetFile = planetFile || fetch('assets/film/planet-alpha.mp4').then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (b) { return URL.createObjectURL(b); });
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 u;uniform sampler2D t;void main(){float y=clamp(u.y,.003,.997)*.5;vec3 c=texture2D(t,vec2(u.x,y)).rgb;float a=texture2D(t,vec2(u.x,y+.5)).g;a=clamp((a-.02)/.96,0.,1.);gl_FragColor=vec4(min(c,vec3(a)),a);}'));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var l = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k[0], k[1]); });
    box.appendChild(cv);
    var on = false, rate = 1, begin = function () { if (v.src) v.play().then(function () { v.playbackRate = rate; }).catch(function () {}); };
    planetFile.then(function (u) { v.src = u; if (on) begin(); }).catch(function () {});
    function draw() {
      if (!on) return;
      if (v.readyState >= 2 && !v.paused) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        box.classList.add('is-live');
      }
      requestAnimationFrame(draw);
    }
    new IntersectionObserver(function (es) {
      var now = es[es.length - 1].isIntersecting; if (now === on) return; on = now;
      if (on) { begin(); draw(); } else v.pause();
    }, { rootMargin: '80px' }).observe(box);
    return { rate: function (r) { rate = r; v.playbackRate = r; } };
  }
  var planets = new Map();
  if (!still) $$('.planet').forEach(function (b) { planets.set(b, planet(b)); });

  /* ---------- home: drag between a portfolio and a platform ---------- */
  var split = $('.split');
  if (split) {
    var rng = $('input', split), ta = $('.split__t--a', split), tb = $('.split__t--b', split), x = 50, goal = 50, touched = false, t0 = 0, shown = false;
    var put = function (v) { split.style.setProperty('--x', v.toFixed(2) + '%'); ta.style.opacity = v < 24 ? 0 : 1; tb.style.opacity = v > 76 ? 0 : 1; };
    var tick = function (t) {
      if (!shown) return;
      if (!touched && !still) { if (!t0) t0 = t; goal = 50 + 17 * Math.sin((t - t0) / 1900); }
      x += (goal - x) * (touched ? .24 : .1); put(x);
      requestAnimationFrame(tick);
    };
    rng.addEventListener('input', function () { touched = true; goal = +rng.value; if (still) { x = goal; put(x); } });
    if (!still) new IntersectionObserver(function (es) { var s = es[es.length - 1].isIntersecting; if (s && !shown) { shown = true; requestAnimationFrame(tick); } else shown = s; }).observe(split);
  }

  /* ---------- paper becomes website ---------- */
  var scrub = $('.scrub');
  if (scrub && !still) {
    var cv = $('canvas', scrub), ctx = cv.getContext('2d'), txt = $('.scrub__t', scrub), end = $('.scrub__e', scrub), fall = $('.scrub__c>img', scrub);
    var N = +scrub.dataset.n, small = matchMedia('(max-width:900px)'), dir = 'assets/seq/' + scrub.dataset.seq + (small.matches ? '-m' : '') + '/';
    var shift = +scrub.dataset.shift, size = +scrub.dataset.size, fr = [], shownF = -1, cur = 0;
    cv.width = small.matches ? 820 : 1500; cv.height = Math.round(cv.width * 1010 / 1740);
    fall.style.display = 'none';
    var load = function (i) {
      if (fr[i]) return; var im = fr[i] = new Image();
      im.onload = function () { im.ok = true; if (Math.abs(i - Math.round(cur * (N - 1))) < 9) shownF = -1; };
      im.src = dir + ('0' + i).slice(-2) + '.webp';
    };
    load(0); [71, 48, 36, 24, 12, 60].forEach(load);
    var rest = function () { for (var i = 0; i < N; i++) load(i); };
    if (document.readyState === 'complete') rest(); else addEventListener('load', rest);
    var paint = function () {
      var want = Math.round(cur * (N - 1)), i = -1;
      for (var d = 0; d < N; d++) { if (fr[want - d] && fr[want - d].ok) { i = want - d; break; } if (fr[want + d] && fr[want + d].ok) { i = want + d; break; } }
      if (i < 0 || i === shownF) return; shownF = i;
      ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(fr[i], 0, 0, cv.width, cv.height);
    };
    /* on small screens the paper starts just below the buttons, whatever their height */
    var drop = 0, fit = function () { drop = small.matches ? txt.offsetTop + txt.offsetHeight + 20 + cv.offsetHeight * .4 - cv.parentNode.parentNode.offsetHeight / 2 : 0; };
    fit(); addEventListener('resize', fit); if (document.fonts) document.fonts.ready.then(fit);
    var target = 0, live = false;
    var place = function () {
      var p = cur, m = small.matches, out = clamp(p / .24, 0, 1), go = ease(clamp((p - .04) / .5, 0, 1));
      txt.style.opacity = 1 - out; txt.style.visibility = out >= 1 ? 'hidden' : ''; txt.style.translate = '0 ' + (-70 * out) + 'px';
      cv.style.transform = m
        ? 'translate(-50%,calc(-50% + ' + (drop * (1 - go)).toFixed(1) + 'px)) scale(' + (.80 - .23 * go).toFixed(3) + ')'
        : 'translate(calc(-50% + ' + (shift * (1 - go)).toFixed(2) + 'vw),-50%) scale(' + (size + (.94 - size) * go).toFixed(3) + ')';
      end.style.opacity = clamp((p - .88) / .1, 0, 1);
      paint();
    };
    var step = function () {
      cur += (target - cur) * .16; if (Math.abs(target - cur) < .0004) cur = target;
      place(); if (live) requestAnimationFrame(step);
    };
    onFrame.push(function (y, h) { target = clamp(-scrub.getBoundingClientRect().top / (scrub.offsetHeight - h) / .92, 0, 1); });
    new IntersectionObserver(function (es) { var s = es[es.length - 1].isIntersecting; if (s && !live) { live = true; step(); } else live = s; }).observe(scrub);
  }

  /* ---------- the film ---------- */
  var film = $('.film');
  if (film) {
    var box = $('.film__f', film), vid = $('video', film), btn = $('.film__p', film), msg = $('.film__m', film), chaps = $$('.chap button', film);
    var src = 'assets/film/' + film.dataset.film + (innerWidth * Math.min(devicePixelRatio || 1, 2) > 1000 ? '-1080' : '-720') + '.mp4', ready = null, started = false;
    /* Seeking, and Safari in general, needs a host that serves parts of a file. If this one does not, the film is loaded whole. */
    var probe = function () {
      if (!ready) ready = fetch(src, { headers: { Range: 'bytes=0-1' } }).then(function (r) {
        if (r.body) r.body.cancel(); return r.status === 206;
      }).catch(function () { return true; });
      return ready;
    };
    var whole = function () {
      msg.hidden = false; msg.textContent = 'Loading film';
      return fetch(src).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        var all = +r.headers.get('content-length'), got = 0, parts = [], rd = r.body.getReader();
        return rd.read().then(function next(c) {
          if (c.done) return new Blob(parts, { type: 'video/mp4' });
          parts.push(c.value); got += c.value.length; if (all) msg.textContent = 'Loading film ' + Math.min(100, Math.round(got / all * 100)) + '%';
          return rd.read().then(next);
        });
      }).then(function (b) { msg.hidden = true; return URL.createObjectURL(b); });
    };
    var start = function (at) {
      if (started) { if (at != null) vid.currentTime = at; vid.play().catch(function () {}); return; }
      started = true; btn.hidden = true; vid.controls = true; vid.focus({ preventScroll: true });
      vid.play().catch(function () {}); /* Safari only allows sound if playing is asked for during the tap itself */
      probe().then(function (parts) { return parts ? src : whole(); }).then(function (u) {
        vid.src = u; if (at) vid.addEventListener('loadedmetadata', function () { vid.currentTime = at; }, { once: true });
        $('.film__f>img', film).hidden = true;
        return vid.play().catch(function () {});
      }).catch(function () { msg.hidden = false; msg.textContent = 'The film could not load. Please refresh the page.'; });
    };
    new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { probe(); o.disconnect(); } }, { rootMargin: '500px' }).observe(box);
    btn.addEventListener('click', function () { start(null); });
    chaps.forEach(function (c) { c.addEventListener('click', function () { start(+c.dataset.t); box.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); }); });
    vid.addEventListener('timeupdate', function () {
      var now = -1; chaps.forEach(function (c, i) { if (vid.currentTime >= +c.dataset.t - .05) now = i; });
      chaps.forEach(function (c, i) { c.classList.toggle('is-on', i === now); });
    });
    $$('[data-play]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); box.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); start(null); }); });
  }

  /* ---------- tabs ---------- */
  $$('[role=tablist]').forEach(function (list) {
    var tabs = $$('[role=tab]', list);
    var pick = function (t, focus) {
      tabs.forEach(function (o) { var on = o === t; o.setAttribute('aria-selected', on); o.tabIndex = on ? 0 : -1; document.getElementById(o.getAttribute('aria-controls')).hidden = !on; });
      if (t.dataset.g) { var c = t.dataset.g.split(','); glow.style.setProperty('--g1', c[0]); glow.style.setProperty('--g2', c[1]); }
      if (focus) t.focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(t); });
      t.addEventListener('keydown', function (e) {
        var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key], n = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : d ? (i + d + tabs.length) % tabs.length : -1;
        if (n >= 0) { e.preventDefault(); pick(tabs[n], true); }
      });
    });
  });

  /* ---------- home: small working samples ---------- */
  var slots = $('#slots');
  if (slots) slots.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    $$('button', slots).forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
    $('#slot-say').textContent = 'Booked for ' + b.textContent;
  });
  var langs = $('#langs');
  if (langs) {
    var L = {
      fr: ['Des maisons bien faites.', 'Architecture et rénovation, du premier plan à la remise des clés.', 'Nous contacter'],
      en: ['Homes, properly built.', 'Architecture and renovation, from first plan to handing over the keys.', 'Contact us'],
      ar: ['بيوت مبنية بإتقان.', 'هندسة معمارية وترميم، من أول مخطط إلى تسليم المفاتيح.', 'اتصل بنا']
    };
    langs.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var k = b.dataset.l, d = $('#lang-d');
      $$('button', langs).forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
      d.lang = k; d.dir = k === 'ar' ? 'rtl' : 'ltr';
      $('.mini__h', d).textContent = L[k][0]; $('.mini__p', d).textContent = L[k][1]; $('.mini__b', d).textContent = L[k][2];
    });
  }

  /* ---------- education: try a lesson ---------- */
  var app = $('.app');
  if (app) {
    var steps = $$('.step', app), marks = $$('.app__r li', app), at = 0;
    var go = function (i, quiet) {
      at = i; steps.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
      marks.forEach(function (m, k) { m.classList.toggle('is-on', k === i); m.classList.toggle('is-ok', k < i); if (k === i) m.setAttribute('aria-current', 'step'); else m.removeAttribute('aria-current'); });
      if (!quiet) { var h = $('h3', steps[i]); h.tabIndex = -1; h.focus({ preventScroll: true }); if (app.getBoundingClientRect().top < 0) app.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }); }
      if (i === 3) confetti();
    };
    $$('[data-go]', app).forEach(function (b) { b.addEventListener('click', function () { if (+b.dataset.go === 0) reset(); go(+b.dataset.go); }); });
    var speed = $('#speed'), pl = planets.get($('.step--1 .planet', app));
    var setSpeed = function () { speed.style.setProperty('--v', (speed.value - speed.min) / (speed.max - speed.min) * 100 + '%'); $('#speed-o').textContent = (+speed.value).toFixed(1) + '×'; if (pl) pl.rate(+speed.value); };
    speed.addEventListener('input', setSpeed); setSpeed();
    var opts = $$('.ops button', app), say = $('#quiz-say'), nextQ = $('#quiz-next');
    opts.forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.ok) { opts.forEach(function (o) { o.disabled = true; }); b.classList.add('ok'); say.textContent = 'Correct. The Moon is always falling, and always missing.'; nextQ.hidden = false; }
        else { b.classList.add('no'); b.disabled = true; say.textContent = b.dataset.hint; }
      });
    });
    var card = $('.flip button', app);
    card.addEventListener('click', function () { var on = card.getAttribute('aria-pressed') !== 'true'; card.setAttribute('aria-pressed', on); $('#card-say').textContent = on ? 'Perigee: the point of an orbit closest to Earth.' : ''; });
    var reset = function () { opts.forEach(function (o) { o.disabled = false; o.className = ''; }); say.textContent = ''; nextQ.hidden = true; card.setAttribute('aria-pressed', false); $('#card-say').textContent = ''; };
    var confetti = function () {
      if (still) return;
      var c = $('.cf', app), r = c.getBoundingClientRect(), g = c.getContext('2d'), col = ['#ffd25a', '#3ddc97', '#38b6ff', '#fff', '#ff7a4a'], P = [], t0 = performance.now();
      c.width = r.width; c.height = r.height;
      for (var i = 0; i < 120; i++) { var a = -Math.PI / 2 + (Math.random() - .5) * 2.1, s = 420 + Math.random() * 620; P.push({ a: Math.cos(a) * s, b: Math.sin(a) * s, r: Math.random() * 6, v: (Math.random() - .5) * 14, w: 7 + Math.random() * 8, c: col[i % 5] }); }
      requestAnimationFrame(function f(t) {
        var s = Math.max(0, (t - t0) / 1000); g.clearRect(0, 0, c.width, c.height); if (s > 3.2) return;
        P.forEach(function (p) { var k = (1 - Math.exp(-1.5 * s)) / 1.5; g.save(); g.globalAlpha = clamp(3.2 - s, 0, 1); g.translate(c.width / 2 + p.a * k, c.height * .5 + p.b * k + 230 * s * s); g.rotate(p.r + p.v * s); g.scale(1, Math.cos(p.v * s * 1.3)); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.w / 3.2, p.w, p.w / 1.6); g.restore(); });
        requestAnimationFrame(f);
      });
    };
    go(0, true);
  }

  /* ---------- contact form: opens the visitor's own email app ---------- */
  var form = $('.form');
  if (form) {
    var TO = 'admin@billquiry.com', done = $('.done', form), text = '';
    var check = function (el) {
      var v = el.value.trim(), bad = !v ? el.dataset.need : (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) ? 'Please check this email address.' : '';
      var er = document.getElementById(el.id + '-e'); er.textContent = bad; er.hidden = !bad;
      if (bad) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', er.id); } else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
      return !bad;
    };
    var need = $$('[data-need]', form);
    need.forEach(function (el) { el.addEventListener('input', function () { if (el.hasAttribute('aria-invalid')) check(el); }); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = need.filter(function (el) { return !check(el); }); if (bad.length) { bad[0].focus(); return; }
      var d = new FormData(form), lines = [], keys = [];
      d.forEach(function (v, k) { if (keys.indexOf(k) < 0) keys.push(k); });
      keys.forEach(function (k) { var v = d.getAll(k).map(function (s) { return s.trim(); }).filter(Boolean).join(', '); if (v && k !== 'Message') lines.push(k + ': ' + v); });
      var m = (d.get('Message') || '').trim(); if (m) lines.push('', m);
      text = lines.join('\n'); done.hidden = false; done.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
      location.href = 'mailto:' + TO + '?subject=' + encodeURIComponent(form.dataset.subject + ' · ' + d.get('Name').trim()) + '&body=' + encodeURIComponent(text.replace(/\r?\n/g, '\r\n'));
    });
    $('[data-copy]', form).addEventListener('click', function (e) {
      var b = e.currentTarget; navigator.clipboard.writeText(text).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy message'; }, 2200); }).catch(function () { b.textContent = 'Copying is blocked by this browser'; });
    });
  }

  /* ---------- one scroll loop for everything ---------- */
  var queued = false;
  function run() { queued = false; var y = scrollY, h = innerHeight; onFrame.forEach(function (f) { f(y, h); }); }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(run); } }
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); run();
  $$('.year').forEach(function (y) { y.textContent = Math.max(2026, new Date().getFullYear()); });
})();
