/* ===== interactive.js: additive layer for alexandermartin788.com ===== */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  /* ---------- Theme toggle ---------- */
  var stored = null;
  try { stored = localStorage.getItem('theme'); } catch (e) {}
  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  function setTheme(t) {
    root.setAttribute('data-theme', t);
    try { localStorage.setItem('theme', t); } catch (e) {}
    if (btn) { btn.textContent = t === 'dark' ? 'Light' : 'Dark'; btn.setAttribute('aria-label', 'Switch to ' + (t === 'dark' ? 'light' : 'dark') + ' theme'); }
  }
  var nav = document.querySelector('nav');
  var btn = document.createElement('button');
  btn.className = 'theme-toggle'; btn.type = 'button';
  if (nav) nav.appendChild(btn);
  btn.addEventListener('click', function () { setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); });
  setTheme(stored || (prefersDark ? 'dark' : 'light'));

  /* ---------- Scroll progress bar ---------- */
  var bar = document.createElement('div');
  bar.id = 'scroll-progress'; bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  function onScroll() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ')';
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll('section:not(.hero) > *, .project-card');
  revealEls.forEach(function (el) { el.classList.add('reveal'); });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else { revealEls.forEach(function (el) { el.classList.add('in'); }); }

  /* ---------- Active nav link ---------- */
  var links = document.querySelectorAll('nav a[href^="#"]');
  if ('IntersectionObserver' in window && links.length) {
    var navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.removeAttribute('aria-current'); if (a.getAttribute('href') === '#' + e.target.id) a.setAttribute('aria-current', 'true'); });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    document.querySelectorAll('section[id]').forEach(function (s) { navIO.observe(s); });
  }

  /* ---------- Project tags + filter chips (auto-detected from card text) ---------- */
  var cards = Array.prototype.slice.call(document.querySelectorAll('.project-card'));
  var rules = [
    ['Python', /python/i], ['MATLAB', /matlab/i], ['LaTeX', /latex/i],
    ['Theory', /number theory|group theory|set theory|measure theory|generating function|recurrence|cryptograph/i],
    ['Finance', /finance|trading|cointegration/i]
  ];
  var used = {};
  cards.forEach(function (card) {
    var text = card.textContent, tags = [];
    rules.forEach(function (r) { if (r[1].test(text)) { tags.push(r[0]); used[r[0]] = true; } });
    card.dataset.tags = tags.join('|');
    if (tags.length) {
      var ul = document.createElement('ul'); ul.className = 'tag-row'; ul.setAttribute('aria-label', 'Tags');
      tags.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
      var h3 = card.querySelector('h3'); if (h3) h3.after(ul);
    }
  });
  var grid = document.querySelector('.project-grid');
  if (grid && cards.length > 3) {
    var chips = document.createElement('div'); chips.className = 'chips'; chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Filter projects');
    ['All'].concat(rules.map(function (r) { return r[0]; }).filter(function (t) { return used[t]; })).forEach(function (t, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = t; b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      b.addEventListener('click', function () {
        chips.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
        cards.forEach(function (card) {
          var show = t === 'All' || (card.dataset.tags || '').split('|').indexOf(t) !== -1;
          card.classList.toggle('is-hidden', !show);
          if (show) card.classList.add('in');
        });
      });
      chips.appendChild(b);
    });
    grid.before(chips);
  }

  /* ---------- Background: Lotka-Volterra orbits (log-plane, conserved quantity) ---------- */
  var hero = document.querySelector('.hero');
  var canvas = document.createElement('canvas');
  canvas.id = 'bg-canvas'; canvas.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(canvas, document.body.firstChild);
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, S = 100, dpr = Math.min(window.devicePixelRatio || 1, 2);
  function resize() {
    W = window.innerWidth; H = window.innerHeight; S = Math.min(W, H) / 5.5;
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize(); window.addEventListener('resize', resize);

  // u = ln(prey), v = ln(predator): du/dt = 1 - e^v, dv/dt = e^u - 1
  function f(u, v) { return [1 - Math.exp(v), Math.exp(u) - 1]; }
  function rk4(p, h) {
    var a = f(p.u, p.v), b = f(p.u + h / 2 * a[0], p.v + h / 2 * a[1]),
        c = f(p.u + h / 2 * b[0], p.v + h / 2 * b[1]), d = f(p.u + h * c[0], p.v + h * c[1]);
    p.u += h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]);
    p.v += h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1]);
  }
  var TRAIL = 110, MAX = 36, parts = [];
  function toX(u) { return W * 0.62 + u * S; }
  function toY(v) { return H * 0.5 - v * S; }
  function spawn(px, py) {
    var u = (px - W * 0.62) / S, v = (H * 0.5 - py) / S;
    if (Math.abs(u) > 3.2 || Math.abs(v) > 3.2) return;
    parts.push({ u: u, v: v, trail: [] });
    if (parts.length > MAX) parts.shift();
  }
  for (var i = 0; i < 12; i++) {
    var r = 0.35 + i * 0.2, ang = i * 2.4;
    parts.push({ u: r * Math.cos(ang), v: r * Math.sin(ang), trail: [] });
  }
  function step(p) { for (var k = 0; k < 3; k++) rk4(p, 0.018); p.trail.push([toX(p.u), toY(p.v)]); if (p.trail.length > TRAIL) p.trail.shift(); }
  function accent() { return getComputedStyle(root).getPropertyValue('--accent').trim() || '#355b46'; }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';
    var col = accent();
    ctx.fillStyle = col; ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.arc(toX(0), toY(0), 3, 0, 6.283); ctx.fill();   // equilibrium (1,1)
    parts.forEach(function (p) {
      var t = p.trail; if (t.length < 2) return;
      ctx.strokeStyle = col; ctx.lineWidth = 1.4;
      for (var j = 1; j < t.length; j++) {
        ctx.globalAlpha = (j / t.length) * 0.35;
        ctx.beginPath(); ctx.moveTo(t[j - 1][0], t[j - 1][1]); ctx.lineTo(t[j][0], t[j][1]); ctx.stroke();
      }
      ctx.globalAlpha = 0.7; ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(t[t.length - 1][0], t[t.length - 1][1], 2.2, 0, 6.283); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  var running = true;
  function frame() {
    var fade = Math.max(0, 1 - window.scrollY / (window.innerHeight * 0.9));
    canvas.style.opacity = fade;
    if (fade > 0 && running) { parts.forEach(step); draw(); }
    requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', function () { running = !document.hidden; });
  var lastSpawn = 0;
  window.addEventListener('mousemove', function (e) {
    var now = performance.now();
    if (now - lastSpawn > 180 && window.scrollY < window.innerHeight * 0.6) { spawn(e.clientX, e.clientY); lastSpawn = now; }
  });
  window.addEventListener('click', function (e) {
    if (e.target.closest('a, button, input, nav, .project-card, .demo')) return;
    for (var n = 0; n < 3; n++) spawn(e.clientX + (Math.random() - .5) * 60, e.clientY + (Math.random() - .5) * 60);
  });
  if (reduced) {
    parts.forEach(function (p) { for (var k = 0; k < TRAIL; k++) step(p); });
    draw();
  } else { requestAnimationFrame(frame); }
  if (hero) {
    var hint = document.createElement('p'); hint.className = 'canvas-hint';
    hint.textContent = 'Background: Lotka–Volterra orbits. Move your cursor or click to start new ones.';
    hero.appendChild(hint);
  }

  /* ---------- RSA toy calculator ---------- */
  var demo = document.getElementById('rsa-demo');
  if (demo) {
    var $ = function (id) { return document.getElementById(id); };
    var big = function (s) { return /^\d+$/.test(String(s).trim()) ? BigInt(String(s).trim()) : null; };
    var isPrime = function (n) { if (n < 2n) return false; for (var i = 2n; i * i <= n; i++) if (n % i === 0n) return false; return true; };
    var modPow = function (b, e, m) { var r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = r * b % m; b = b * b % m; e >>= 1n; } return r; };
    var egcd = function (a, b) { if (b === 0n) return [a, 1n, 0n]; var t = egcd(b, a % b); return [t[0], t[2], t[1] - (a / b) * t[2]]; };
    var out = $('rsa-out'), err = $('rsa-err');
    var fail = function (msg) { err.textContent = msg; out.innerHTML = ''; };
    var row = function (k, v) { return '<span class="k">' + k + '</span> <span class="v">' + v + '</span>'; };
    var run = function () {
      var p = big($('rsa-p').value), q = big($('rsa-q').value), e = big($('rsa-e').value), m = big($('rsa-m').value);
      if ([p, q, e, m].some(function (x) { return x === null; })) return fail('Enter whole numbers in every box.');
      if (p > 1000000n || q > 1000000n) return fail('Keep p and q at or below 1,000,000 for this demo.');
      if (!isPrime(p) || !isPrime(q)) return fail('p and q must both be prime.');
      if (p === q) return fail('Choose two different primes.');
      var n = p * q, phi = (p - 1n) * (q - 1n);
      if (e <= 1n || e >= phi) return fail('e must satisfy 1 < e < ' + phi + '.');
      var g = egcd(e, phi);
      if (g[0] !== 1n) return fail('e must be coprime to (p-1)(q-1) = ' + phi + ' (gcd is ' + g[0] + ').');
      if (m >= n) return fail('The message must be smaller than n = ' + n + '.');
      var d = ((g[1] % phi) + phi) % phi, c = modPow(m, e, n), back = modPow(c, d, n);
      err.textContent = '';
      out.innerHTML = [
        row('n = p·q', n), row('φ(n) = (p−1)(q−1)', phi), row('private key d = e⁻¹ mod φ(n)', d),
        row('public key (n, e)', '(' + n + ', ' + e + ')'),
        row('ciphertext c = m^e mod n', c), row('decrypted c^d mod n', back + (back === m ? ' ✓ matches m' : ''))
      ].join('<br>');
    };
    ['rsa-p', 'rsa-q', 'rsa-e', 'rsa-m'].forEach(function (id) { $(id).addEventListener('input', run); });
    $('rsa-reset').addEventListener('click', function () {
      $('rsa-p').value = 5; $('rsa-q').value = 11; $('rsa-e').value = 3; $('rsa-m').value = 8; run();
    });
    run();
  }
})();
