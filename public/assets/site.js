/* BillQuiry — motion & interaction */
(function () {
  'use strict';
  window.__bq = true;

  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var G = !!(window.gsap && window.ScrollTrigger);
  if (!G) root.classList.remove('anim');
  var motion = G && !reduce;

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  $('#year').textContent = new Date().getFullYear();

  if (G) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);
    if (window.Flip) gsap.registerPlugin(Flip);
    if (window.DrawSVGPlugin) gsap.registerPlugin(DrawSVGPlugin);
  }

  /* run something only while its element is on screen */
  function whileVisible(el, play, pause) {
    if (!G) return;
    ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onToggle: function (s) { s.isActive ? play() : pause(); } });
  }

  /* ================= smooth scroll ================= */
  var lenis = null;
  if (motion && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ================= header ================= */
  var header = $('#header'), processEl = $('#process'), lastY = 0;
  var navLinks = $$('.nav a');
  var navTargets = navLinks.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  function onScroll(y) {
    header.classList.toggle('is-scrolled', y > 12);
    if (!root.classList.contains('menu-open')) header.classList.toggle('is-hidden', y > lastY && y > 520);
    lastY = y;
    var hh = header.offsetHeight / 2, pr = processEl.getBoundingClientRect();
    header.classList.toggle('is-light', pr.top <= hh && pr.bottom >= hh);
    var mid = innerHeight * 0.45, cur = -1;
    navTargets.forEach(function (el, i) { var r = el.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid * 0.3) cur = i; });
    navLinks.forEach(function (a, i) { a.classList.toggle('is-active', i === cur); });
  }
  if (lenis) lenis.on('scroll', function (e) { onScroll(e.scroll); });
  else addEventListener('scroll', function () { onScroll(scrollY); }, { passive: true });
  onScroll(scrollY);

  /* ================= anchors ================= */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1), el = id && document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    closeMenu();
    var y = id === 'top' ? 0 : el.getBoundingClientRect().top + scrollY - (el.classList.contains('section') ? 0 : 96);
    if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    if (id === 'main') { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
    history.replaceState(null, '', id === 'top' ? location.pathname : '#' + id);
  });

  /* ================= mobile menu ================= */
  var menuBtn = $('#menu-btn'), menu = $('#mobile-menu');
  function openMenu() {
    root.classList.add('menu-open'); header.classList.remove('is-hidden');
    menuBtn.setAttribute('aria-expanded', 'true'); menuBtn.firstChild.nodeValue = 'Close ';
    lenis ? lenis.stop() : (document.body.style.overflow = 'hidden');
    setTimeout(function () { var f = $('a', menu); f && f.focus(); }, 200);
  }
  function closeMenu() {
    if (!root.classList.contains('menu-open')) return;
    root.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.firstChild.nodeValue = 'Menu ';
    lenis ? lenis.start() : (document.body.style.overflow = '');
  }
  menuBtn.addEventListener('click', function () { root.classList.contains('menu-open') ? closeMenu() : openMenu(); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('menu-open')) { closeMenu(); menuBtn.focus(); } });
  matchMedia('(min-width: 961px)').addEventListener('change', function (m) { if (m.matches) closeMenu(); });

  /* ================= hero builder ================= */
  var tabs = $$('.builder__tabs button');
  var scenes = ['#scene-landing', '#scene-learn', '#scene-folio', '#scene-app'].map(function (s) { return $(s); });
  var urls = ['yourbusiness.com', 'academy.yourschool.com', 'yourname.studio', 'app.yourcompany.com'];
  var url = $('#builder-url'), cur = 0, bTimer = null, bPaused = false, bVisible = true;
  function pieces(scene) { return $$('.s-nav, .s-hero > *, .s-feat, .s-side, .s-main > *, .s-quiz, .s-intro, .s-gallery i, .s-rail, .s-app-head, .s-kpi, .s-chart', scene); }
  function showScene(i, user) {
    if (i === cur) { if (user) restartBuilder(); return; }
    var from = scenes[cur], to = scenes[i];
    tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; });
    url.textContent = urls[i];
    cur = i;
    if (!motion) { from.hidden = true; to.hidden = false; return; }
    gsap.killTweensOf([from, to]);
    gsap.to(pieces(from), { opacity: 0, y: -10, duration: 0.3, ease: 'power2.in', stagger: 0.015, overwrite: true, onComplete: function () {
      from.hidden = true; gsap.set(pieces(from), { clearProps: 'opacity,transform' });
      to.hidden = false;
      gsap.fromTo(pieces(to), { opacity: 0, y: 18, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.8, ease: 'expo.out', stagger: 0.04, clearProps: 'transform' });
      playLife(i);
    } });
    if (user) restartBuilder();
  }
  /* each preview screen plays its own little story */
  var life = null;
  function playLife(i) {
    if (!motion) return;
    if (life) { life.kill(); life = null; }
    var sc = scenes[i], tl = gsap.timeline({ repeat: -1, repeatDelay: 0.4 });
    if (i === 0) {
      var cur0 = $('.s-cursor', sc), btn = $('.s-btns .pill', sc), toast = $('.s-toast', sc), feats = $$('.s-feat', sc), img = $('.s-img', sc);
      var pos = function () { var v = sc.getBoundingClientRect(), b = btn.getBoundingClientRect(); return { x: b.left - v.left + b.width * 0.6, y: b.top - v.top + b.height * 0.55 }; };
      tl.set(toast, { opacity: 0, y: 14, scale: 0.96 })
        .set(cur0, { left: '72%', top: '84%', opacity: 0, scale: 1 })
        .to(cur0, { opacity: 1, duration: 0.3 })
        .to(cur0, { left: function () { return pos().x + 'px'; }, top: function () { return pos().y + 'px'; }, duration: 1.1, ease: 'power3.inOut' })
        .to(btn, { scale: 0.93, duration: 0.12 })
        .to(btn, { scale: 1, duration: 0.4, ease: 'back.out(3)' })
        .to(toast, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: 'expo.out' }, '-=0.3')
        .to(img, { backgroundPosition: '20% 0%', duration: 1.6, ease: 'sine.inOut' }, '<')
        .to(feats, { y: -6, duration: 0.5, ease: 'power2.out', stagger: 0.12 }, '-=1')
        .to(feats, { y: 0, duration: 0.6, ease: 'power2.inOut', stagger: 0.12 })
        .to(cur0, { left: '86%', top: '30%', opacity: 0, duration: 0.9, ease: 'power2.in' }, '-=0.6')
        .to({}, { duration: 1.2 });
      tl.eventCallback('onRepeat', function () { tl.invalidate(); });
    } else if (i === 1) {
      var track = $('.s-track span', sc), now = $('.s-lesson.now, .s-lesson.just-done', sc), opts = $$('.s-opt', sc), ring = $$('.s-ring circle', sc)[1], label = $('.s-ring', sc).lastChild;
      var r = { v: 50 };
      tl.call(function () { now.classList.remove('done', 'just-done'); now.classList.add('now'); opts[1].classList.remove('ok'); label.nodeValue = '50% complete'; })
        .set(track, { width: '8%' }).set(ring, { attr: { 'stroke-dashoffset': 47.1 } })
        .to(track, { width: '100%', duration: 3.2, ease: 'none' })
        .to(opts[0], { backgroundColor: 'rgba(20,22,19,.05)', duration: 0.25, yoyo: true, repeat: 1 }, 0.9)
        .call(function () { opts[1].classList.add('ok'); }, null, 1.6)
        .call(function () { now.classList.remove('now'); now.classList.add('done', 'just-done'); }, null, 3.2)
        .to(ring, { attr: { 'stroke-dashoffset': 23.5 }, duration: 0.9, ease: 'power2.out' }, 3.2)
        .to(r, { v: 75, duration: 0.9, ease: 'power2.out', onUpdate: function () { label.nodeValue = Math.round(r.v) + '% complete'; } }, 3.2)
        .to({}, { duration: 1.4 });
      now.classList.add('just-done');
    } else if (i === 2) {
      var tiles = $$('.s-gallery i', sc), tags = $$('.s-tags span', sc);
      tl.to(tiles, { y: -8, duration: 0.9, ease: 'sine.inOut', stagger: { each: 0.12, yoyo: true, repeat: 1 } })
        .to(tiles, { scale: 1.03, duration: 0.5, ease: 'power2.out', stagger: { each: 0.1, from: 'random', yoyo: true, repeat: 1 } }, 0.4);
      tags.forEach(function (t, k) {
        tl.call(function () { tags.forEach(function (x, j) { x.style.background = j === k ? '#141613' : 'transparent'; x.style.color = j === k ? '#fff' : '#141613'; x.style.borderColor = j === k ? '#141613' : 'rgba(20,22,19,.16)'; }); }, null, k * 0.7);
      });
      tl.to({}, { duration: 0.6 });
    } else if (i === 3) {
      var paths = $$('.s-chart path', sc), kpis = $$('.s-kpi b', sc), btn3 = $('.s-app-head .pill', sc);
      var vals = kpis.map(function (b) { return b.dataset.v || (b.dataset.v = b.textContent); });
      tl.set(paths[0], { opacity: 0 })
        .fromTo(paths[1], { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.6, ease: 'power2.inOut' })
        .to(paths[0], { opacity: 1, duration: 0.8 }, 0.8);
      kpis.forEach(function (b, k) {
        var target = parseFloat(vals[k].replace(/,/g, '')), dec = /\./.test(vals[k]), o = { v: 0 };
        tl.fromTo(o, { v: 0 }, { v: target, duration: 1.4, ease: 'power3.out', onUpdate: function () { b.textContent = dec ? o.v.toFixed(1) : Math.round(o.v).toLocaleString('en-US'); } }, 0.1 + k * 0.12);
      });
      tl.to(btn3, { scale: 1.06, duration: 0.3, yoyo: true, repeat: 1, ease: 'power2.inOut' }, 2)
        .to({}, { duration: 2.2 });
      if (!window.DrawSVGPlugin) tl.set(paths[1], { clearProps: 'all' }, 0);
    }
    life = tl;
  }

  function restartBuilder() {
    if (!motion) return;
    if (bTimer) bTimer.kill();
    $$('.builder__tabs i').forEach(function (b) { gsap.set(b, { scaleX: 0 }); });
    var bar = $('i', tabs[cur]);
    bTimer = gsap.to(bar, { scaleX: 1, duration: 5.5, ease: 'none', paused: bPaused || !bVisible, onComplete: function () { gsap.set(bar, { scaleX: 0 }); showScene((cur + 1) % scenes.length); restartBuilder(); } });
  }
  function builderPause(p) { bPaused = p; if (bTimer) (bPaused || !bVisible) ? bTimer.pause() : bTimer.play(); }
  tabs.forEach(function (t, k) {
    t.tabIndex = k === 0 ? 0 : -1;
    t.addEventListener('click', function () { showScene(k, true); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
      e.preventDefault(); var n = (k + d + tabs.length) % tabs.length; tabs[n].focus(); showScene(n, true);
    });
  });
  var builder = $('#builder');
  // keep moving on its own; only hold still while a keyboard user is focused inside
  builder.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) builderPause(true); });
  builder.addEventListener('focusout', function () { builderPause(false); });

  /* ================= service demos ================= */
  /* 04: chart week / month */
  var ranges = {
    week: 'M0 118 L67 96 L133 104 L200 70 L267 78 L333 44 L400 30',
    month: 'M0 128 L67 110 L133 84 L200 92 L267 58 L333 62 L400 22'
  };
  var segApp = $$('#s-app .seg button'), appAuto = null, appRange = 'week';
  function setRange(r) {
    appRange = r;
    segApp.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.range === r ? 'true' : 'false'); });
    var line = ranges[r], area = line + ' L400 150 L0 150Z';
    $$('#s-app .d-kpi b').forEach(function (b) {
      if (motion) gsap.to(b, { opacity: 0, y: -6, duration: 0.2, onComplete: function () { b.textContent = b.dataset[r]; gsap.fromTo(b, { y: 8 }, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out' }); } });
      else b.textContent = b.dataset[r];
    });
    if (motion) { gsap.to('#chart-line', { attr: { d: line }, duration: 0.9, ease: 'expo.inOut' }); gsap.to('#chart-area', { attr: { d: area }, duration: 0.9, ease: 'expo.inOut' }); }
    else { $('#chart-line').setAttribute('d', line); $('#chart-area').setAttribute('d', area); }
  }
  segApp.forEach(function (b) { b.addEventListener('click', function () { if (appAuto) { appAuto.kill(); appAuto = null; } setRange(b.dataset.range); }); });

  /* 05: languages */
  var langs = {
    en: { dir: 'ltr', h: 'Welcome. Let’s work together.', p: 'Discover our services, meet the team and get in touch in a few clicks.', b: 'Contact us' },
    fr: { dir: 'ltr', h: 'Bienvenue. Travaillons ensemble.', p: 'Découvrez nos services, rencontrez l’équipe et contactez-nous en quelques clics.', b: 'Nous contacter' },
    ar: { dir: 'rtl', h: 'مرحبا بكم. لنعمل معا.', p: 'اكتشفوا خدماتنا وتعرفوا على فريقنا وتواصلوا معنا بنقرات قليلة.', b: 'اتصلوا بنا' }
  };
  var segLang = $$('#s-multi .seg button'), site = $('#multi-site'), langAuto = null, langCur = 'en';
  function setLang(l) {
    if (l === langCur) return; langCur = l;
    segLang.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.lang === l ? 'true' : 'false'); });
    var d = langs[l];
    function apply() { site.dir = d.dir; site.lang = l; $('#multi-h').textContent = d.h; $('#multi-p').textContent = d.p; $('#multi-b').textContent = d.b; }
    if (!motion) return apply();
    var kids = [$('#multi-h'), $('#multi-p'), $('#multi-b')];
    gsap.to(kids, { opacity: 0, y: -10, filter: 'blur(6px)', duration: 0.28, stagger: 0.04, ease: 'power2.in', onComplete: function () {
      apply();
      gsap.fromTo(kids, { opacity: 0, y: 14, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.7, stagger: 0.06, ease: 'expo.out', clearProps: 'filter' });
    } });
  }
  segLang.forEach(function (b) { b.addEventListener('click', function () { if (langAuto) { langAuto.kill(); langAuto = null; } setLang(b.dataset.lang); }); });

  /* 03: portfolio shuffle */
  var grid = $('#folio-grid'), folioAuto = null, folioFlip = null;
  function shuffle() {
    if (folioFlip) { folioFlip.progress(1).kill(); folioFlip = null; }
    var tiles = $$('i', grid);
    var state = motion && window.Flip ? Flip.getState(tiles) : null;
    var order = tiles.slice();
    do { order.sort(function () { return Math.random() - 0.5; }); } while (order[0] === tiles[0]);
    // the layout pattern stays fixed (tall first, wide fourth) so the grid is always full
    order.forEach(function (t, k) { t.classList.toggle('h2', k === 0); t.classList.toggle('w2', k === 3); grid.appendChild(t); });
    if (state) folioFlip = Flip.from(state, { duration: 0.9, ease: 'expo.inOut', stagger: 0.03, absolute: true, onComplete: function () { folioFlip = null; } });
  }
  $('#folio-shuffle').addEventListener('click', function () { if (folioAuto) { folioAuto.kill(); folioAuto = null; } shuffle(); });

  /* 06: included list (auto-advances on desktop, each step has its own colour) */
  var incItems = $$('.inc-item'), panes = $$('.inc-pane'), incBars = $$('.inc-prog'), incPreview = $('.inc-preview'), incCur = 0, incProg = null, incAutoOn = false;
  var incWide = matchMedia('(min-width: 1101px)');
  function incRun() {
    if (!G) return;
    if (incProg) { incProg.kill(); incProg = null; }
    gsap.to(incBars.filter(function (b, k) { return k !== incCur; }), { scaleX: 0, duration: 0.4, ease: 'power2.out', overwrite: true });
    if (!motion || !incAutoOn || !incWide.matches) { gsap.to(incBars[incCur], { scaleX: 0, duration: 0.3, overwrite: true }); return; }
    incProg = gsap.fromTo(incBars[incCur], { scaleX: 0 }, { scaleX: 1, duration: 5, ease: 'none', overwrite: true, onComplete: function () { setInc((incCur + 1) % incItems.length); } });
  }
  function setInc(i) {
    if (i === incCur) return;
    var prev = panes[incCur], next = panes[i];
    incItems.forEach(function (it, k) { it.classList.toggle('is-on', k === i); $('button', it).setAttribute('aria-expanded', k === i ? 'true' : 'false'); });
    incCur = i;
    incPreview.style.setProperty('--a', next.style.getPropertyValue('--a'));
    if (!motion) { prev.hidden = true; next.hidden = false; return; }
    incRun();
    gsap.to(prev, { opacity: 0, y: -16, duration: 0.3, ease: 'power2.in', onComplete: function () { prev.hidden = true; gsap.set(prev, { clearProps: 'all' }); } });
    next.hidden = false;
    gsap.fromTo(next, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, delay: 0.15, ease: 'expo.out' });
    if (window.DrawSVGPlugin) gsap.fromTo($$('.icon > *', next), { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.2, delay: 0.2, ease: 'power2.inOut', stagger: 0.08 });
    gsap.fromTo($('.big', next), { yPercent: 30, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1, delay: 0.2, ease: 'expo.out' });
    gsap.fromTo($('.orb', next), { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.1, delay: 0.15, ease: 'expo.out' });
    gsap.fromTo($$('.chips span', next), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, delay: 0.4, stagger: 0.07, ease: 'expo.out' });
    gsap.fromTo($('.t', incItems[i]), { x: 0 }, { x: 10, duration: 0.6, ease: 'expo.out', clearProps: 'x' });
  }
  incItems.forEach(function (it, k) {
    var b = $('button', it);
    b.addEventListener('click', function () { if (k === incCur) incRun(); else setInc(k); });
    if (finePointer) b.addEventListener('mouseenter', function () { if (incWide.matches) { if (k === incCur) return; setInc(k); } });
  });
  if (G && motion) whileVisible($('#inc-list'), function () { incAutoOn = true; incRun(); }, function () { incAutoOn = false; incRun(); });

  /* ================= FAQ accordion ================= */
  $$('.faq-list details').forEach(function (d) {
    var sum = $('summary', d), ans = $('.answer', d);
    sum.addEventListener('click', function (e) {
      if (!motion) return;
      e.preventDefault();
      if (d.open) {
        gsap.to(ans, { height: 0, opacity: 0, duration: 0.45, ease: 'power3.inOut', onComplete: function () { d.open = false; gsap.set(ans, { clearProps: 'all' }); } });
      } else {
        d.open = true;
        gsap.fromTo(ans, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: 0.6, ease: 'expo.out', clearProps: 'height' });
      }
    });
  });

  /* ================= contact form ================= */
  var form = $('#contact-form'), status = $('#form-status');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(form), name = (d.get('name') || '').trim(), email = (d.get('email') || '').trim(), msg = (d.get('message') || '').trim();
    var okMail = /^\S+@\S+\.\S+$/.test(email);
    if (!name || !okMail || !msg) {
      status.textContent = 'Please add your name, a valid email and a few lines about your project.';
      (!name ? $('#f-name') : !okMail ? $('#f-email') : $('#f-msg')).focus();
      return;
    }
    var type = d.get('type') || 'Project';
    var body = ['Name: ' + name, 'Email: ' + email, 'Project: ' + type, '', msg].join('\n');
    status.textContent = 'Your email app is opening with the message ready. Press send there to reach us.';
    location.href = 'mailto:admin@billquiry.com?subject=' + encodeURIComponent('New project: ' + type) + '&body=' + encodeURIComponent(body);
  });

  /* ================= pointer light ================= */
  if (finePointer && !reduce) {
    var hero = $('.hero');
    hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(); hero.style.setProperty('--mx', (e.clientX - r.left) + 'px'); hero.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
    $$('.card').forEach(function (c) {
      c.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(); c.style.setProperty('--x', (e.clientX - r.left) + 'px'); c.style.setProperty('--y', (e.clientY - r.top) + 'px'); });
    });
  }


  /* ================= hero: pictures that follow the mouse ================= */
  if (motion && finePointer) (function () {
    var heroEl = $('.hero'), layer = $('#hero-trail');
    var looks = [
      ['#F3F0E8', '#FBF8F1', '#141613', '#E07A55', 'land', 'Hello.'],
      ['#151B17', '#1E2721', '#EEEAE0', '#9CC9A8', 'chart', 'Revenue'],
      ['#E9E3F7', '#F7F4FD', '#1E1A2B', '#8E7CD6', 'grid', 'Works'],
      ['#2A1E14', '#3A2A1C', '#F3E6D0', '#D9A35E', 'land', 'Menu'],
      ['#DDEBFA', '#F2F7FD', '#12243A', '#3D7CC9', 'chart', 'Lesson 3'],
      ['#EBA382', '#F6CDB8', '#3B1D10', '#C2532C', 'land', 'Studio'],
      ['#CFE3D4', '#EEF6F0', '#14261A', '#3F8A5A', 'grid', 'Shop'],
      ['#E8A0B4', '#F8DCE4', '#3A1420', '#B8476A', 'land', 'Bonjour'],
      ['#1B2233', '#242D42', '#E8ECF6', '#9EC2EE', 'grid', 'Gallery']
    ];
    var cards = looks.map(function (l) {
      var el = document.createElement('div');
      el.className = 'tc';
      el.style.cssText = '--c1:' + l[0] + ';--c2:' + l[1] + ';--c3:' + l[2] + ';--c4:' + l[3] + ';color:' + l[2];
      var inner = '<span class="tc__h">' + l[5] + '</span><span class="tc__l" style="width:70%"></span><span class="tc__l" style="width:48%"></span>';
      if (l[4] === 'land') inner += '<span class="tc__btn"></span><span class="tc__img"></span>';
      if (l[4] === 'grid') inner += '<span class="tc__grid"><i></i><i></i><i></i><i></i><i></i><i></i></span>';
      if (l[4] === 'chart') inner += '<svg class="tc__chart" viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M0 34C12 30 18 22 30 24S48 12 60 14 80 4 100 6"/></svg>';
      el.innerHTML = '<div class="tc__bar"><i></i><i></i><i></i></div><div class="tc__body">' + inner + '</div>';
      layer.appendChild(el);
      return el;
    });
    var last = null, n = 0, z = 1;
    function spawn(x, y, dx, dy) {
      var el = cards[n++ % cards.length];
      gsap.killTweensOf(el);
      el.style.zIndex = ++z;
      var w = el.offsetWidth, h = el.offsetHeight, rot = gsap.utils.random(-9, 9);
      gsap.set(el, { x: x - w / 2, y: y - h / 2, rotation: rot - dx * 0.04, scale: 0.55, autoAlpha: 0 });
      gsap.timeline()
        .to(el, { autoAlpha: 1, scale: 1, x: '+=' + dx * 0.45, y: '+=' + dy * 0.45, rotation: rot, duration: 0.7, ease: 'expo.out' })
        .to(el, { autoAlpha: 0, scale: 0.82, y: '+=36', duration: 0.8, ease: 'power2.in' }, 0.75);
    }
    heroEl.addEventListener('pointermove', function (e) {
      if (e.target.closest('#builder')) { last = null; return; }
      var r = heroEl.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (!last) { last = { x: x, y: y }; return; }
      var dx = x - last.x, dy = y - last.y;
      if (Math.hypot(dx, dy) < 120) return;
      last = { x: x, y: y };
      spawn(x, y, dx, dy);
    });
    heroEl.addEventListener('pointerleave', function () { last = null; });
  })();

  if (!G) return;
  if (reduce) { root.classList.remove('anim'); return; }

  /* ================= motion ================= */
  var fontsReady = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(function (r) { setTimeout(r, 1500); })]);
  fontsReady.then(function () {
    /* hero intro */
    var title = $('#hero-title');
    gsap.set(title, { visibility: 'visible' });
    var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from(header, { yPercent: -100, opacity: 0, duration: 1.1 }, 0);
    if (window.SplitText) {
      var st = SplitText.create(title, { type: 'words', mask: 'words' });
      tl.from(st.words, { yPercent: 110, duration: 1.3, stagger: 0.06 }, 0.1);
    }
    if (window.DrawSVGPlugin) tl.from('#hero-underline', { drawSVG: '0%', duration: 1.2, ease: 'power3.inOut' }, 0.9);
    var intro = $$('[data-intro]');
    tl.to(intro, { opacity: 1, duration: 1.2, stagger: 0.1 }, 0.5)
      .from(intro, { y: 28, duration: 1.3, stagger: 0.1 }, 0.5)
      .add(function () { restartBuilder(); playLife(0); }, 1.2);

    /* builder tilts flat as you scroll */
    gsap.fromTo('#builder-frame', { rotateX: 16, scale: 0.94 }, { rotateX: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: '#builder', start: 'top 95%', end: 'top 25%', scrub: 0.6 } });
    gsap.to('.hero__glow', { yPercent: 30, opacity: 0.4, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    whileVisible($('#builder'), function () { bVisible = true; builderPause(bPaused); if (life) life.play(); }, function () { bVisible = false; builderPause(bPaused); if (life) life.pause(); });

    /* reveals */
    ScrollTrigger.batch('[data-reveal]', { start: 'top 90%', once: true, onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08, overwrite: true }); } });

    /* demo 01: the cursor books a call */
    var demo = $('#s-landing .card__demo'), cursor = $('#d-cursor'), go = $('#s-landing .go'), ripple = $('#s-landing .ripple'), toast = $('#d-toast');
    function goPos() { var d = demo.getBoundingClientRect(), b = go.getBoundingClientRect(); return { x: b.left - d.left + b.width * 0.55, y: b.top - d.top + b.height * 0.55 }; }
    var land = gsap.timeline({ repeat: -1, repeatDelay: 0.6, paused: true });
    land.set(cursor, { left: '78%', top: '86%', x: 0, y: 0 })
      .to(cursor, { left: function () { return goPos().x + 'px'; }, top: function () { return goPos().y + 'px'; }, duration: 1.3, ease: 'power3.inOut' })
      .to(go, { scale: 0.94, duration: 0.12, ease: 'power2.out' })
      .to(cursor, { scale: 0.85, duration: 0.12 }, '<')
      .fromTo(ripple, { scale: 0, opacity: 0.9 }, { scale: 9, opacity: 0, duration: 0.7, ease: 'power2.out' })
      .to([go, cursor], { scale: 1, duration: 0.3, ease: 'back.out(3)' }, '<')
      .to(toast, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out' }, '-=0.4')
      .to(cursor, { left: '82%', top: '40%', duration: 1, ease: 'power3.inOut' }, '+=0.2')
      .to(toast, { opacity: 0, y: 12, duration: 0.4, ease: 'power2.in' }, '+=1.1');
    land.eventCallback('onRepeat', function () { land.invalidate(); });
    whileVisible(demo, function () { land.play(); }, function () { land.pause(); });

    /* demo 02: lessons complete one by one */
    var lis = $$('#learn-list li'), pct = $('#learn-pct'), lbar = $('#learn-bar'), o = { v: 25 };
    var learn = gsap.timeline({ repeat: -1, repeatDelay: 1.2, paused: true });
    function step(k) {
      return function () {
        lis.forEach(function (li, j) { li.classList.toggle('done', j <= k); li.classList.toggle('now', j === k + 1); });
      };
    }
    learn.call(step(-1)).call(function () { pct.textContent = '0'; })
      .set(o, { v: 0 }).set(lbar, { width: '0%' })
      .to(o, { v: 0, duration: 0.6 });
    [0, 1, 2, 3].forEach(function (k) {
      learn.call(step(k), null, '+=0.5')
        .to(o, { v: (k + 1) * 25, duration: 0.8, ease: 'power2.out', onUpdate: function () { pct.textContent = Math.round(o.v); } }, '<')
        .to(lbar, { width: (k + 1) * 25 + '%', duration: 0.8, ease: 'power2.out' }, '<');
    });
    learn.to({}, { duration: 1.6 });
    whileVisible($('#s-learn .card__demo'), function () { learn.play(); }, function () { learn.pause(); });

    /* demo 03: portfolio reshuffles */
    folioAuto = gsap.delayedCall(3.2, function loop() { shuffle(); folioAuto && folioAuto.restart(true); }).pause();
    whileVisible($('#s-folio .card__demo'), function () { folioAuto && folioAuto.restart(true); }, function () { folioAuto && folioAuto.pause(); });

    /* demo 04: chart draws, then alternates */
    if (window.DrawSVGPlugin) gsap.from('#chart-line', { drawSVG: '0%', duration: 1.6, ease: 'power2.inOut', scrollTrigger: { trigger: '#s-app', start: 'top 75%', once: true } });
    gsap.from('#chart-area', { opacity: 0, duration: 1.2, delay: 0.6, scrollTrigger: { trigger: '#s-app', start: 'top 75%', once: true } });
    appAuto = gsap.delayedCall(4, function () { setRange(appRange === 'week' ? 'month' : 'week'); appAuto && appAuto.restart(true); }).pause();
    whileVisible($('#s-app .card__demo'), function () { appAuto && appAuto.restart(true); }, function () { appAuto && appAuto.pause(); });

    /* demo 05: languages cycle */
    var order = ['en', 'fr', 'ar'];
    langAuto = gsap.delayedCall(3.4, function () { setLang(order[(order.indexOf(langCur) + 1) % 3]); langAuto && langAuto.restart(true); }).pause();
    whileVisible($('#s-multi .card__demo'), function () { langAuto && langAuto.restart(true); }, function () { langAuto && langAuto.pause(); });

    /* included: draw first icon */
    if (window.DrawSVGPlugin) gsap.from($$('.icon > *', panes[0]), { drawSVG: '0%', duration: 1.4, ease: 'power2.inOut', stagger: 0.1, scrollTrigger: { trigger: '.inc-preview', start: 'top 80%', once: true } });

    /* process: words light up, line fills */
    if (window.SplitText) {
      var sw = SplitText.create('#statement', { type: 'words' });
      gsap.fromTo(sw.words, { opacity: 0.15 }, { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: '#statement', start: 'top 80%', end: 'bottom 50%', scrub: 0.6 } });
    }
    var steps = $$('.step');
    gsap.to('#steps-line', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '#steps', start: 'top 80%', end: 'bottom 60%', scrub: 0.5,
      onUpdate: function (s) { steps.forEach(function (st, i) { st.classList.toggle('is-on', s.progress >= i / steps.length + 0.02); }); } } });

    /* contact orbs drift */
    $$('.contact__orbs i').forEach(function (orb, i) {
      gsap.to(orb, { xPercent: [18, -14, 10][i], yPercent: [-12, 16, -18][i], duration: 9 + i * 2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    });

    /* footer wordmark */
    if (window.SplitText) {
      var ch = SplitText.create('#footer-word', { type: 'chars', mask: 'chars' });
      gsap.from(ch.chars, { yPercent: 105, duration: 1.4, ease: 'expo.out', stagger: 0.045, scrollTrigger: { trigger: '#footer-word', start: 'top 98%', once: true } });
    }

    /* magnetic buttons */
    if (finePointer) {
      $$('.hero__actions .btn, .faq__grid .btn').forEach(function (b) {
        var xTo = gsap.quickTo(b, 'x', { duration: 0.6, ease: 'power3' }), yTo = gsap.quickTo(b, 'y', { duration: 0.6, ease: 'power3' });
        b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.2); yTo((e.clientY - r.top - r.height / 2) * 0.3); });
        b.addEventListener('pointerleave', function () { xTo(0); yTo(0); });
      });
    }

    ScrollTrigger.refresh();
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(function () { var y = t.getBoundingClientRect().top + scrollY; lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y); }, 60); }
  });
})();
