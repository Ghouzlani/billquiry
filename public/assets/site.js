/* BillQuiry LLC — motion & interaction */
(function () {
  'use strict';
  window.__bq = true;

  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (!hasGsap) root.classList.remove('anim');

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------------- smooth scroll ---------------- */
  var lenis = null;
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);
  if (hasGsap && window.SplitText) gsap.registerPlugin(SplitText);
  if (!reduce && window.Lenis && hasGsap) {
    lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------------- header ---------------- */
  var header = $('#header');
  var contactEl = document.getElementById('contact');
  var lastY = 0;
  function onScroll(y) {
    header.classList.toggle('is-scrolled', y > 12);
    var menuOpen = root.classList.contains('menu-open');
    if (!menuOpen) header.classList.toggle('is-hidden', y > lastY && y > 480);
    lastY = y;
    setActive(y);
    if (contactEl) header.classList.toggle('is-dark', contactEl.getBoundingClientRect().top <= header.offsetHeight / 2);
  }
  if (lenis) lenis.on('scroll', function (e) { onScroll(e.scroll); });
  else addEventListener('scroll', function () { onScroll(scrollY); }, { passive: true });

  /* active nav link */
  var navLinks = $$('.nav a');
  var navTargets = navLinks.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  function setActive() {
    var mid = innerHeight * 0.45, current = -1;
    navTargets.forEach(function (el, i) {
      if (!el) return;
      var r = el.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid * 0.2) current = i;
    });
    // studio sits inside companies: prefer the later match in document order
    navLinks.forEach(function (a, i) { a.classList.toggle('is-active', i === current); });
  }

  /* ---------------- anchors ---------------- */
  function stickyTop(i) { return (parseFloat(getComputedStyle(root).getPropertyValue('--header')) || 76) + 24 + i * 18; }
  function targetY(el) {
    if (el.id === 'top') return 0;
    if (el.classList.contains('venture') && el.style.position === 'sticky') {
      var list = el.parentElement, y = list.getBoundingClientRect().top + scrollY, idx = 0;
      var gap = parseFloat(getComputedStyle(list).rowGap) || 0;
      for (var c = list.firstElementChild; c && c !== el; c = c.nextElementSibling) { y += c.offsetHeight + gap; idx++; }
      return y - stickyTop(idx);
    }
    return el.getBoundingClientRect().top + scrollY - (el.classList.contains('section') || el.id === 'contact' ? 0 : 90);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    var el = id ? document.getElementById(id) : null;
    if (!el) return;
    e.preventDefault();
    if (a.dataset.topic) { var sel = $('#f-topic'); if (sel) sel.value = a.dataset.topic; }
    closeMenu();
    var y = targetY(el);
    if (lenis) lenis.scrollTo(y, { duration: 1.4 });
    else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    if (id === 'main') el.setAttribute('tabindex', '-1'), el.focus({ preventScroll: true });
    history.replaceState(null, '', id === 'top' ? location.pathname : '#' + id);
  });

  /* ---------------- mobile menu ---------------- */
  var menuBtn = $('#menu-btn'), menu = $('#mobile-menu');
  function openMenu() {
    root.classList.add('menu-open'); header.classList.remove('is-hidden');
    menuBtn.setAttribute('aria-expanded', 'true'); menuBtn.firstChild.nodeValue = 'Close ';
    if (lenis) lenis.stop(); else document.body.style.overflow = 'hidden';
    var first = $('a', menu); if (first) setTimeout(function () { first.focus(); }, 200);
  }
  function closeMenu() {
    if (!root.classList.contains('menu-open')) return;
    root.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.firstChild.nodeValue = 'Menu ';
    if (lenis) lenis.start(); else document.body.style.overflow = '';
  }
  menuBtn.addEventListener('click', function () { root.classList.contains('menu-open') ? closeMenu() : openMenu(); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('menu-open')) { closeMenu(); menuBtn.focus(); } });
  matchMedia('(min-width: 961px)').addEventListener('change', function (m) { if (m.matches) closeMenu(); });

  /* ---------------- hero deck ---------------- */
  var cards = $$('.deck-card');
  var tabs = $$('.hero__index button');
  var names = ['Study BFA', 'The Teacher', 'BillQuiry Studio'];
  var deckName = $('#deck-name'), deckBar = $('#deck-bar');
  var order = [0, 1, 2], timer = null, paused = false, inView = true;

  function slot(k) { return { yPercent: -k * 7.5, scale: 1 - k * 0.065, zIndex: 10 - k, opacity: k === 2 ? 0.7 : 1 }; }
  function paintTabs(front) {
    tabs.forEach(function (t, i) { var on = i === front; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
    deckName.textContent = names[front];
    cards.forEach(function (c, i) { c.setAttribute('aria-hidden', i === front ? 'false' : 'true'); });
  }
  function layout(instant) {
    order.forEach(function (ci, k) {
      var s = slot(k);
      if (!hasGsap || instant) {
        if (hasGsap) gsap.set(cards[ci], s);
        else { cards[ci].style.transform = 'translateY(' + s.yPercent + '%) scale(' + s.scale + ')'; cards[ci].style.zIndex = s.zIndex; cards[ci].style.opacity = s.opacity; }
      } else {
        gsap.to(cards[ci], Object.assign({ duration: 1, ease: 'expo.out', overwrite: 'auto' }, s));
      }
    });
  }
  function show(i, user) {
    if (order[0] === i) return;
    var prev = order[0];
    var rest = [0, 1, 2].filter(function (x) { return x !== i; });
    // keep cyclic feel: the previous front goes to the back
    order = [i].concat(rest.filter(function (x) { return x !== prev; }), rest.indexOf(prev) > -1 ? [prev] : []);
    paintTabs(i);
    if (hasGsap && !reduce) {
      gsap.timeline()
        .to(cards[prev], { yPercent: 14, opacity: 0, scale: 0.96, duration: 0.45, ease: 'power2.in', overwrite: 'auto' })
        .set(cards[prev], Object.assign({}, slot(2), { opacity: 0, yPercent: slot(2).yPercent - 6 }))
        .add(function () { layout(false); }, 0.18)
        .to(cards[prev], { opacity: slot(2).opacity, yPercent: slot(2).yPercent, duration: 0.8, ease: 'expo.out' }, 0.5);
    } else layout(true);
    if (user) restartTimer();
  }
  function restartTimer() {
    if (!hasGsap || reduce) return;
    if (timer) timer.kill();
    timer = gsap.fromTo(deckBar, { scaleX: 0 }, { scaleX: 1, duration: 5.5, ease: 'none', paused: paused || !inView, onComplete: function () { show(order[1]); restartTimer(); } });
  }
  function setPaused(p) { paused = p; if (timer) (paused || !inView) ? timer.pause() : timer.play(); }
  tabs.forEach(function (t) {
    t.addEventListener('click', function () { show(+t.dataset.show, true); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return; e.preventDefault();
      var n = (tabs.indexOf(t) + d + tabs.length) % tabs.length; tabs[n].focus(); show(n, true);
    });
  });
  var deck = $('#deck');
  [deck, $('.hero__index')].forEach(function (el) {
    el.addEventListener('mouseenter', function () { setPaused(true); });
    el.addEventListener('mouseleave', function () { setPaused(false); });
    el.addEventListener('focusin', function () { setPaused(true); });
    el.addEventListener('focusout', function () { setPaused(false); });
  });
  document.addEventListener('visibilitychange', function () { inView = !document.hidden; setPaused(paused); });
  paintTabs(0);
  layout(true);

  /* ---------------- contact form ---------------- */
  var form = $('#contact-form'), status = $('#form-status');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(form), name = (d.get('name') || '').trim(), email = (d.get('email') || '').trim(), msg = (d.get('message') || '').trim();
    if (!name || !email || !msg || !/^\S+@\S+\.\S+$/.test(email)) {
      status.textContent = 'Please add your name, a valid email and a short message.';
      (!name ? $('#f-name') : !/^\S+@\S+\.\S+$/.test(email) ? $('#f-email') : $('#f-msg')).focus();
      return;
    }
    var subject = 'BillQuiry: ' + d.get('topic');
    var body = ['Name: ' + name, 'Email: ' + email, 'Topic: ' + d.get('topic'), '', msg].join('\n');
    status.textContent = 'Your email app is opening with the message ready. Press send there to reach us.';
    location.href = 'mailto:admin@billquiry.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  });

  if (!hasGsap) return;

  /* ---------------- motion ---------------- */
  var fontsReady = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(function (r) { setTimeout(r, 1500); })]);

  fontsReady.then(function () {
    var title = $('#hero-title');

    if (reduce) {
      root.classList.remove('anim');
      return;
    }

    /* hero intro */
    gsap.set(title, { visibility: 'visible' });
    var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from(header, { yPercent: -100, opacity: 0, duration: 1.1 }, 0);
    if (window.SplitText) {
      var split = SplitText.create(title, { type: 'lines', mask: 'lines', linesClass: 'line' });
      tl.from(split.lines, { yPercent: 115, duration: 1.35, stagger: 0.11 }, 0.15);
    } else tl.from(title, { opacity: 0, y: 30, duration: 1.2 }, 0.15);
    var intro = $$('[data-intro]').filter(function (el) { return el.id !== 'deck'; });
    tl.to(intro, { opacity: 1, duration: 1.1, stagger: 0.09 }, 0.55)
      .from(intro, { y: 22, duration: 1.2, stagger: 0.09 }, 0.55);
    gsap.set(deck, { opacity: 1 });
    tl.from(cards.slice().reverse(), { yPercent: 40, opacity: 0, rotate: function (i) { return [-4, 3, -2][i]; }, duration: 1.5, stagger: 0.14 }, 0.35)
      .from('.deck__caption', { opacity: 0, y: 12, duration: 1 }, 1.1)
      .add(function () { layout(false); restartTimer(); }, 1.4);

    ScrollTrigger.create({ trigger: deck, start: 'top bottom', end: 'bottom top', onToggle: function (s) { inView = s.isActive && !document.hidden; setPaused(paused); } });

    /* subtle hero depth on scroll */
    gsap.to('.deck__stage', { yPercent: -6, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    /* generic reveals */
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 90%', once: true,
      onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08, overwrite: true }); }
    });

    /* counters */
    $$('[data-count]').forEach(function (el) {
      var end = +el.dataset.count, o = { v: 0 };
      el.textContent = '0';
      ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: function () {
        gsap.to(o, { v: end, duration: end > 20 ? 1.8 : 1.2, ease: 'power3.out', onUpdate: function () { el.textContent = Math.round(o.v); } });
      } });
    });

    /* ventures: stacked cards on large screens, parallax everywhere */
    var ventures = $$('.venture');
    var mm = gsap.matchMedia();
    mm.add('(min-width: 1181px) and (min-height: 760px)', function () {
      ventures.forEach(function (v, i) {
        v.style.position = 'sticky';
        v.style.top = stickyTop(i) + 'px';
        var next = ventures[i + 1];
        if (!next) return;
        var shade = $('.venture__shade', v);
        var st = { trigger: next, start: 'top bottom', end: 'top ' + stickyTop(i + 1) + 'px', scrub: true };
        gsap.to(v, { scale: 0.94, ease: 'none', scrollTrigger: st });
        gsap.to(shade, { opacity: 0.28, ease: 'none', scrollTrigger: st });
      });
      return function () { ventures.forEach(function (v) { v.style.position = ''; v.style.top = ''; }); };
    });
    ventures.forEach(function (v) {
      var body = $('.venture__body', v), media = $('.venture__media', v);
      gsap.from(body.children, { opacity: 0, y: 30, duration: 1.2, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: v, start: 'top 78%', once: true } });
      gsap.from($$('.browser, .phone', media), { opacity: 0, y: 60, duration: 1.4, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: v, start: 'top 80%', once: true } });
      var phone = $('.phone', media);
      if (phone) gsap.fromTo(phone, { y: 40 }, { y: -30, ease: 'none', scrollTrigger: { trigger: v, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    /* manifesto: words light up as you read */
    var man = $('#manifesto');
    if (window.SplitText && man) {
      var ws = SplitText.create(man, { type: 'words', wordsClass: 'w' });
      gsap.fromTo(ws.words, { opacity: 0.16 }, { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: man, start: 'top 78%', end: 'bottom 52%', scrub: 0.6 } });
    }

    /* founder portrait monogram drift */
    gsap.fromTo('.portrait__mono', { yPercent: 18 }, { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.portrait', start: 'top bottom', end: 'bottom top', scrub: true } });

    /* footer wordmark */
    var word = $('#footer-word');
    if (window.SplitText && word) {
      var ch = SplitText.create(word, { type: 'chars', mask: 'chars' });
      gsap.from(ch.chars, { yPercent: 105, duration: 1.4, ease: 'expo.out', stagger: 0.045, scrollTrigger: { trigger: word, start: 'top 98%', once: true } });
    }

    /* magnetic primary buttons (pointer devices only) */
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      $$('.btn--primary:not(.btn--sm), .btn--light').forEach(function (b) {
        var xTo = gsap.quickTo(b, 'x', { duration: 0.6, ease: 'power3' }), yTo = gsap.quickTo(b, 'y', { duration: 0.6, ease: 'power3' });
        b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.18); yTo((e.clientY - r.top - r.height / 2) * 0.3); });
        b.addEventListener('pointerleave', function () { xTo(0); yTo(0); });
      });
    }

    ScrollTrigger.refresh();
    if (location.hash) {
      var t = document.getElementById(location.hash.slice(1));
      if (t) setTimeout(function () { var y = targetY(t); lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y); }, 60);
    }
  });
})();
