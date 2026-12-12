/* Orbital Observatory — main app */
(() => {
  'use strict';
  const { BODIES, HALLEY, RATES, MOMENTS, QUIZ } = window.OO_DATA;
  const O = window.Orbits;
  const TAU = Math.PI * 2, D2R = Math.PI / 180;
  const AU_KM = 149597870.7, C_KM_S = 299792.458;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const byId = Object.fromEntries(BODIES.map(b => [b.id, b]));
  const PLANETS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const JD_MIN = O.dateToJD(Date.UTC(1800, 0, 1)), JD_MAX = O.dateToJD(Date.UTC(2062, 11, 31, 23));

  /* ------------------------------------------------------------- state */
  const S = {
    jd: O.dateToJD(Date.now()), rateIdx: reduceMotion ? 1 : 3, dir: 1, paused: false,
    sel: 'earth', follow: false, flyT: 0, scale: 'artistic',
    orbits: true, labels: true, trails: true, belts: true, light: true,
    cx: 0, cy: 0, half: 300, zFit: 60, jumped: true, tour: false, snapping: false, tab: 'overview'
  };
  const V = { x: 0, y: 0, zoom: 40, tx: 0, ty: 0, tzoom: 60, yaw: 0, tilt: 1.1, ttilt: 0.72 };
  const audio = new window.Soundscape();

  const canvas = $('#sky'), ctx = canvas.getContext('2d');
  let W = 0, H = 0, DPR = 1;

  /* ------------------------------------------------------------- i18n (English / Dari) */
  const FA = window.I18N_FA, LANG_KEY = 'oo-lang';
  let lang = 'en';
  const T = (k, en) => (lang === 'fa' && FA.ui[k] !== undefined) ? FA.ui[k] : en;
  const nd = s => lang === 'fa' ? String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]) : String(s);
  const bname = b => lang === 'fa' ? FA.bodies[b.id].name : b.name;
  const bf = (b, k) => (lang === 'fa' && FA.bodies[b.id][k] !== undefined) ? FA.bodies[b.id][k] : b[k];
  const moonName = n => (lang === 'fa' && FA.moons[n]) || n;
  const F = px => `${px}px ${lang === 'fa' ? '"Vazirmatn", "Noto Sans Arabic", Tahoma, sans-serif' : '"DM Mono", monospace'}`;
  /** Gregorian -> Solar Hijri (Afghan calendar: Hamal, Saur, ...) */
  function g2j(gy, gm, gd) {
    const gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    const gy2 = gm > 2 ? gy + 1 : gy;
    let days = 355666 + 365 * gy + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + gdm[gm - 1];
    let jy = -1595 + 33 * Math.floor(days / 12053); days %= 12053;
    jy += 4 * Math.floor(days / 1461); days %= 1461;
    if (days > 365) { jy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
    const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
    const jd = days < 186 ? 1 + days % 31 : 1 + (days - 186) % 30;
    return [jy, jm, jd];
  }

  /* ------------------------------------------------------------- helpers */
  const fmt = (n, d = 2) => {
    const s = Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    return lang === 'fa' ? nd(s).replace(/,/g, '٬').replace(/\./g, '٫') : s;
  };
  const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const pad = n => String(n).padStart(2, '0');
  function dateParts(jd) { const d = new Date(O.jdToMs(jd)); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), H: d.getUTCHours(), M: d.getUTCMinutes(), S: d.getUTCSeconds() }; }
  function fmtDate(jd, secs) {
    const p = dateParts(jd), tm = `${pad(p.H)}:${pad(p.M)}${secs ? ':' + pad(p.S) : ''}`;
    if (lang === 'fa') { const [jy, jm, jdd] = g2j(p.y, p.m + 1, p.d); return nd(`${jdd} ${FA.jmonths[jm - 1]} ${jy} · ${tm}`); }
    return `${p.d} ${MON[p.m]} ${p.y} · ${tm}`;
  }
  function fmtDay(jd) {
    const p = dateParts(jd);
    if (lang === 'fa') { const [jy, jm, jdd] = g2j(p.y, p.m + 1, p.d); return nd(`${jdd} ${FA.jmonths[jm - 1]} ${jy}`); }
    return `${p.d} ${MON[p.m].charAt(0) + MON[p.m].slice(1).toLowerCase()} ${p.y}`;
  }
  function gDate(jd) { const p = dateParts(jd); return nd(`${p.d} ${FA.gmonths[p.m]} ${p.y}`); }
  function isoDay(jd) { const p = dateParts(jd); return `${String(p.y).padStart(4, '0')}-${pad(p.m + 1)}-${pad(p.d)}`; }
  function fmtLight(sec) {
    const U = lang === 'fa' ? ['ثانیه', 'دقیقه', 'ساعت'] : ['s', 'min', 'h'];
    if (sec < 90) return `${fmt(sec, 1)} ${U[0]}`;
    if (sec < 5400) return `${nd(Math.floor(sec / 60))} ${U[1]} ${nd(Math.round(sec % 60))} ${U[0]}`;
    return `${nd(Math.floor(sec / 3600))} ${U[2]} ${nd(Math.round((sec % 3600) / 60))} ${U[1]}`;
  }
  function fmtYears(days) { return days < 800 ? `${fmt(days, 1)} days` : `${fmt(days / 365.25636, 2)} years`; }
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 2600);
  }
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const hash = str => [...str].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

  /* ------------------------------------------------------------- positions */
  const hEl = { a: HALLEY.a, e: HALLEY.e, I: HALLEY.I * D2R, w: (HALLEY.omega + HALLEY.Omega) * D2R, O: HALLEY.Omega * D2R };
  const hN = 0.9856076686 / Math.pow(HALLEY.a, 1.5) * D2R;
  const SUNPOS = { x: 0, y: 0, z: 0, r: 0, a: 0, e: 0, M: 0, lon: 0 };
  function bodyPos(id, jd) {
    if (id === 'sun') return SUNPOS;
    if (id === 'halley') return O.positionFromElements(hEl, hN * (jd - HALLEY.T));
    return O.position(id, jd);
  }
  const pathCache = {};
  function orbitPts(id) {
    if (id === 'halley') return pathCache.halley || (pathCache.halley = O.pathFromElements(hEl, 360));
    const c = pathCache[id];
    if (c && Math.abs(c.jd - S.jd) < 25) return c.pts;
    const pts = O.orbitPath(id, S.jd, id === 'mercury' || id === 'pluto' ? 220 : 160);
    pathCache[id] = { jd: S.jd, pts }; return pts;
  }
  const periodOf = id => id === 'halley' ? O.periodDays(HALLEY.a) : O.periodDays(O.EL[id][0]);

  /* ------------------------------------------------------------- projection */
  let ox = 0, oy = 0, od = 0, owx = 0, owy = 0;
  const gmap = r => Math.pow(r, 0.42) + 0.9 * (1 - Math.exp(-4 * r));
  function proj(x, y, z) {
    let k = 1;
    if (S.scale === 'artistic') { const r = Math.sqrt(x * x + y * y + z * z); if (r > 1e-9) k = gmap(r) / r; }
    x *= k; y *= k; z *= k * 1.2;
    const cyw = Math.cos(V.yaw), syw = Math.sin(V.yaw);
    const x1 = x * cyw - y * syw, y1 = x * syw + y * cyw;
    const ct = Math.cos(V.tilt), st = Math.sin(V.tilt);
    const y2 = y1 * ct - z * st; od = y1 * st + z * ct;
    owx = x1; owy = y2;
    ox = S.cx + (x1 - V.x) * V.zoom; oy = S.cy - (y2 - V.y) * V.zoom;
  }
  const fitRadius = () => S.scale === 'artistic' ? gmap(44) : 38;
  const zoomLimits = () => [S.zFit * 0.35, S.zFit * (S.scale === 'artistic' ? 70 : 4000)];

  function layout() {
    W = innerWidth; H = innerHeight; DPR = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    const mobile = W <= 800, r = e => e.getBoundingClientRect();
    document.documentElement.style.setProperty('--dock', Math.ceil(r($('.dock')).height) + 'px');
    const top = r($('.topbar')), list = r($('#bodyList')), info = r($('#info')), dock = r($('.dock'));
    const infoOpen = !$('#info').hidden;
    let L, R, T, B;
    if (mobile) { L = 0; R = W; T = list.bottom + 4; B = (infoOpen ? info.top : dock.top) - 4; }
    else { L = list.right + 8; R = infoOpen ? info.left - 8 : W - 8; T = top.bottom; B = dock.top - 6; }
    const oldHalf = S.half;
    S.cx = (L + R) / 2; S.cy = (T + B) / 2;
    S.half = Math.max(110, Math.min(R - L, B - T) / 2);
    const oldFit = S.zFit;
    S.zFit = S.half * 0.94 / fitRadius();
    if (oldFit && oldHalf) { V.tzoom *= S.zFit / oldFit; V.zoom *= S.zFit / oldFit; }
    buildStars();
  }

  function fitView() {
    S.follow = false; V.tx = 0; V.ty = 0; V.tzoom = S.zFit;
  }

  function flyTo(id) {
    S.sel = id; S.flyT = 1.4;
    if (id === 'sun') { S.follow = false; V.tx = 0; V.ty = 0; V.tzoom = S.zFit * (S.scale === 'artistic' ? 2.6 : 30); return; }
    S.follow = true;
    const p = bodyPos(id, S.jd);
    const rr = S.scale === 'artistic' ? gmap(Math.max(p.r, 0.3)) : Math.max(p.r, 0.3);
    const [lo, hi] = zoomLimits();
    V.tzoom = clamp(S.half * 0.82 / rr, lo, hi);
  }

  /* ------------------------------------------------------------- stars */
  let starPattern = null; const twinkle = [];
  function buildStars() {
    const t = document.createElement('canvas'); t.width = 1200; t.height = 800;
    const g = t.getContext('2d'), R = rng(42);
    for (let i = 0; i < 720; i++) {
      const x = R() * 1200, y = R() * 800, m = R();
      const rad = m > 0.985 ? 1.5 : m > 0.9 ? 1 : 0.6;
      g.fillStyle = `rgba(${R() > 0.6 ? '185,205,255' : '255,255,255'},${0.25 + R() * 0.7})`;
      g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
    }
    starPattern = ctx.createPattern(t, 'repeat');
    twinkle.length = 0;
    for (let i = 0; i < 60; i++) twinkle.push({ x: R() * 1200, y: R() * 800, p: R() * TAU, s: 0.6 + R() * 1.6 });
  }

  /* ------------------------------------------------------------- planet textures */
  const SZ = 192, tex = {};
  function blob(g, cx, cy, rad, R) {
    g.beginPath();
    const n = 11;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU, rr = rad * (0.62 + R() * 0.55);
      const px = cx + Math.cos(a) * rr * 1.3, py = cy + Math.sin(a) * rr * 0.9;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath(); g.fill();
  }
  function bands(g, pal, R, minH, maxH, alpha) {
    let y = 0;
    while (y < SZ) {
      const h = minH + R() * (maxH - minH);
      g.fillStyle = pal[Math.floor(R() * pal.length)]; g.globalAlpha = alpha * (0.6 + R() * 0.4);
      g.fillRect(0, y, SZ * 2, h + 1); y += h;
    }
    g.globalAlpha = 1;
  }
  function swirls(g, pal, n, R, alpha) {
    for (let i = 0; i < n; i++) {
      const x = R() * SZ, y = R() * SZ, w = 14 + R() * 46, h = 1.5 + R() * 4;
      g.fillStyle = pal[Math.floor(R() * pal.length)]; g.globalAlpha = alpha * (0.4 + R() * 0.6);
      for (const dx of [0, SZ]) { g.beginPath(); g.ellipse(x + dx, y, w, h, 0, 0, TAU); g.fill(); }
    }
    g.globalAlpha = 1;
  }
  function makeTexture(id) {
    const c = document.createElement('canvas'); c.width = SZ * 2; c.height = SZ;
    const g = c.getContext('2d'), R = rng(hash(id));
    const grad = (a, b) => { const q = g.createLinearGradient(0, 0, 0, SZ); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
    const both = fn => { fn(0); fn(SZ); };
    switch (id) {
      case 'sun': {
        g.fillStyle = '#ffb53c'; g.fillRect(0, 0, SZ * 2, SZ);
        for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,${200 + R() * 55 | 0},${90 + R() * 90 | 0},${0.12 + R() * 0.25})`; const x = R() * SZ, y = R() * SZ, r = 2 + R() * 5; both(dx => { g.beginPath(); g.arc(x + dx, y, r, 0, TAU); g.fill(); }); }
        for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(120,40,0,0.55)'; const x = R() * SZ, y = SZ * (0.3 + R() * 0.4); both(dx => { g.beginPath(); g.arc(x + dx, y, 2 + R() * 3, 0, TAU); g.fill(); }); }
        break;
      }
      case 'mercury':
        g.fillStyle = '#8c8883'; g.fillRect(0, 0, SZ * 2, SZ);
        for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${R() > 0.5 ? '200,196,188' : '50,50,56'},${0.1 + R() * 0.2})`; both(dx => g.fillRect(R() * SZ + dx, R() * SZ, 2 + R() * 6, 2 + R() * 4)); }
        for (let i = 0; i < 38; i++) { const x = R() * SZ, y = R() * SZ, r = 3 + R() * 11; both(dx => { g.fillStyle = 'rgba(55,55,60,0.35)'; g.beginPath(); g.arc(x + dx, y, r, 0, TAU); g.fill(); g.strokeStyle = 'rgba(220,215,205,0.35)'; g.lineWidth = 1; g.beginPath(); g.arc(x + dx - 1, y - 1, r, 3.6, 5.6); g.stroke(); }); }
        break;
      case 'venus':
        g.fillStyle = grad('#ecd29a', '#cfa468'); g.fillRect(0, 0, SZ * 2, SZ);
        bands(g, ['#f5e2b2', '#d9b274', '#e8c98c'], R, 6, 18, 0.55);
        swirls(g, ['#fff0c8', '#bd8f55', '#f0d49a'], 60, R, 0.4);
        break;
      case 'earth': {
        g.fillStyle = grad('#2a74c4', '#1b4f93'); g.fillRect(0, 0, SZ * 2, SZ);
        for (let k = 0; k < 6; k++) {
          const cx = R() * SZ, cy = SZ * (0.25 + R() * 0.5);
          for (let j = 0; j < 8; j++) {
            const x = cx + (R() - 0.5) * 55, y = cy + (R() - 0.5) * 38, rad = 7 + R() * 15;
            g.fillStyle = R() > 0.25 ? '#4c9a50' : '#9a8f55';
            both(dx => { const sv = R; blob(g, x + dx, y, rad, rng(Math.floor(x * 10 + y))); });
          }
        }
        g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(0, 0, SZ * 2, 11); g.fillRect(0, SZ - 12, SZ * 2, 12);
        swirls(g, ['#ffffff'], 55, R, 0.55);
        break;
      }
      case 'mars':
        g.fillStyle = grad('#c1623f', '#a2492f'); g.fillRect(0, 0, SZ * 2, SZ);
        for (let i = 0; i < 26; i++) { g.fillStyle = R() > 0.4 ? 'rgba(90,38,28,0.5)' : 'rgba(230,150,100,0.35)'; const x = R() * SZ, y = R() * SZ * 0.8 + 14, rad = 6 + R() * 15; both(dx => blob(g, x + dx, y, rad, rng(Math.floor(x * 7 + y)))); }
        g.fillStyle = 'rgba(255,250,245,0.9)'; g.fillRect(0, 0, SZ * 2, 8); g.fillRect(0, SZ - 8, SZ * 2, 8);
        break;
      case 'jupiter':
        g.fillStyle = '#d6b48b'; g.fillRect(0, 0, SZ * 2, SZ);
        bands(g, ['#c08b66', '#ecd9b8', '#a8664b', '#f1e3c6', '#b98462', '#8f5740'], R, 7, 16, 0.9);
        swirls(g, ['#f6ecd4', '#8a4f3a', '#d9b88f'], 90, R, 0.45);
        both(dx => { g.fillStyle = '#d98f6c'; g.beginPath(); g.ellipse(SZ * 0.4 + dx, SZ * 0.64, 21, 11, 0, 0, TAU); g.fill(); g.fillStyle = '#b4503a'; g.beginPath(); g.ellipse(SZ * 0.4 + dx, SZ * 0.64, 15, 7, 0, 0, TAU); g.fill(); });
        break;
      case 'saturn':
        g.fillStyle = '#e1cc9f'; g.fillRect(0, 0, SZ * 2, SZ);
        bands(g, ['#d4bb8a', '#ecdab0', '#c3a876', '#e8d4a6'], R, 8, 20, 0.7);
        swirls(g, ['#f4e6c4', '#b49a6a'], 36, R, 0.3);
        break;
      case 'uranus':
        g.fillStyle = grad('#a6eef2', '#6bc2d0'); g.fillRect(0, 0, SZ * 2, SZ);
        bands(g, ['#b8f5f6', '#8dd8e0'], R, 14, 30, 0.25);
        break;
      case 'neptune':
        g.fillStyle = grad('#4a74ee', '#2a46b8'); g.fillRect(0, 0, SZ * 2, SZ);
        bands(g, ['#5b86ff', '#3358d0', '#6b92ff'], R, 10, 24, 0.45);
        swirls(g, ['#e8f0ff'], 22, R, 0.5);
        both(dx => { g.fillStyle = 'rgba(20,35,120,0.75)'; g.beginPath(); g.ellipse(SZ * 0.42 + dx, SZ * 0.45, 17, 9, 0, 0, TAU); g.fill(); });
        break;
      case 'pluto':
        g.fillStyle = '#b79579'; g.fillRect(0, 0, SZ * 2, SZ);
        for (let i = 0; i < 22; i++) { g.fillStyle = R() > 0.5 ? 'rgba(110,75,58,0.5)' : 'rgba(215,190,165,0.4)'; const x = R() * SZ, y = R() * SZ, rad = 8 + R() * 18; both(dx => blob(g, x + dx, y, rad, rng(Math.floor(x * 5 + y)))); }
        both(dx => { g.fillStyle = '#f0e2d0'; g.beginPath(); g.arc(SZ * 0.46 + dx - 14, SZ * 0.5, 17, 0, TAU); g.arc(SZ * 0.46 + dx + 14, SZ * 0.5, 17, 0, TAU); g.fill(); g.beginPath(); g.moveTo(SZ * 0.46 + dx - 30, SZ * 0.55); g.lineTo(SZ * 0.46 + dx + 30, SZ * 0.55); g.lineTo(SZ * 0.46 + dx, SZ * 0.82); g.closePath(); g.fill(); });
        break;
      default:
        g.fillStyle = '#9aa0ac'; g.fillRect(0, 0, SZ * 2, SZ);
    }
    return c;
  }
  const spinOf = def => { const rot = def.rotHours || 24; return Math.sign(rot) * Math.max(0.004, Math.min(0.08, 0.012 * 24 / Math.abs(rot))); };

  /** textured sphere with a terminator facing away from the Sun (angle a, screen space) */
  function sphere(c, id, x, y, r, a, lit = true, time = 0) {
    const t = tex[id] || (tex[id] = makeTexture(id));
    const off = (((time * spinOf(byId[id]) + hash(id) / 1e9) % 1) + 1) % 1 * SZ;
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
    c.drawImage(t, off, 0, SZ, SZ, x - r, y - r, r * 2, r * 2);
    if (lit) {
      const lx = x + Math.cos(a) * r * 0.5, ly = y + Math.sin(a) * r * 0.5;
      const g = c.createRadialGradient(lx, ly, r * 0.1, lx, ly, r * 1.65);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(2,4,14,0.04)'); g.addColorStop(0.78, 'rgba(2,4,14,0.58)'); g.addColorStop(1, 'rgba(2,4,14,0.94)');
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    } else {
      const g = c.createRadialGradient(x, y, r * 0.55, x, y, r);
      g.addColorStop(0, 'rgba(120,30,0,0)'); g.addColorStop(1, 'rgba(120,30,0,0.55)');
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    c.restore();
  }
  const SAT_BANDS = [[1.24, 1.5, 'rgba(150,130,100,0.35)'], [1.55, 1.93, 'rgba(226,210,170,0.85)'], [2.06, 2.34, 'rgba(190,172,136,0.7)']];
  function rings(c, x, y, r, part) {
    c.save(); c.translate(x, y); c.rotate(-0.32); c.scale(1, 0.34 + 0.12 * Math.cos(V.tilt));
    for (const [a, b, col] of SAT_BANDS) {
      c.beginPath(); c.arc(0, 0, (a + b) / 2 * r, part === 'back' ? Math.PI : 0, part === 'back' ? TAU : Math.PI);
      c.lineWidth = (b - a) * r; c.strokeStyle = col; c.stroke();
    }
    c.restore();
  }

  /* ------------------------------------------------------------- particles */
  const rnd = rng(2026);
  const N_AST = 2200, N_KBO = 1500, N_TRO = 280;
  const ast = [], kbo = [], tro = [];
  for (let i = 0; i < N_AST; i++) {
    const a = 2.1 + Math.pow(rnd(), 0.9) * 1.25 + (rnd() < 0.08 ? 0.5 : 0);
    ast.push({ a, e: rnd() * 0.22, M: rnd() * TAU, w: rnd() * TAU, inc: (rnd() - 0.5) * 0.45, n: 0.01720209895 / Math.pow(a, 1.5) });
  }
  for (let i = 0; i < N_KBO; i++) {
    const a = rnd() < 0.3 ? 39.3 + rnd() * 0.8 : 41.5 + rnd() * 7.5;
    kbo.push({ a, e: rnd() * 0.18, M: rnd() * TAU, w: rnd() * TAU, inc: (rnd() - 0.5) * 0.5, n: 0.01720209895 / Math.pow(a, 1.5) });
  }
  for (let i = 0; i < N_TRO; i++) {
    const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
    tro.push({ side: i % 2 ? 1 : -1, dr: gauss() * 0.35, da: gauss() * 0.2, dz: gauss() * 0.25 });
  }
  function drawCloud(list, jd, color) {
    const dj = jd - O.J2000; ctx.fillStyle = color;
    const s = Math.max(1, DPR > 1 ? 1.2 : 1.1);
    for (let i = 0; i < list.length; i++) {
      const p = list[i], M = p.M + p.n * dj;
      const E = M + p.e * Math.sin(M) + 0.5 * p.e * p.e * Math.sin(2 * M);
      const xp = p.a * (Math.cos(E) - p.e), yp = p.a * Math.sqrt(1 - p.e * p.e) * Math.sin(E);
      const cw = Math.cos(p.w), sw = Math.sin(p.w);
      const x = xp * cw - yp * sw, y = xp * sw + yp * cw;
      const z = Math.sin(p.inc) * (x * 0.6 + y * 0.8) * 0.5 + p.inc * 0.15;
      proj(x, y, z);
      if (ox < -4 || oy < -4 || ox > W + 4 || oy > H + 4) continue;
      ctx.fillRect(ox, oy, s, s);
    }
  }
  function drawTrojans(jpos) {
    ctx.fillStyle = 'rgba(222,184,140,0.75)';
    for (const t of tro) {
      const ang = jpos.lon + t.side * (Math.PI / 3) + t.da, r = jpos.r + t.dr;
      proj(Math.cos(ang) * r, Math.sin(ang) * r, t.dz);
      ctx.fillRect(ox, oy, 1.3, 1.3);
    }
  }

  /* ------------------------------------------------------------- frame */
  let hits = [], hover = null, T0 = performance.now(), lastLon = {};
  const sizeFactor = () => clamp(Math.pow(V.zoom / S.zFit, 0.3), 0.9, 3.4);
  const effRate = () => (S.paused || S.rateIdx === 0) ? 0 : RATES[S.rateIdx].d * S.dir;

  function moonPhase(jd) {
    const syn = 29.530588, age = (((jd - 2451550.1) % syn) + syn) % syn;
    const i = age < 1.85 ? 0 : age < 5.54 ? 1 : age < 9.22 ? 2 : age < 12.91 ? 3 : age < 16.61 ? 4 : age < 20.3 ? 5 : age < 24 ? 6 : age < 27.7 ? 7 : 0;
    const en = ['New Moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full Moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
    return { age, name: lang === 'fa' ? FA.phases[i] : en[i], illum: (1 - Math.cos(TAU * age / syn)) / 2 };
  }

  function render(now) {
    const time = (now - T0) / 1000;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    // background
    ctx.fillStyle = '#03050c'; ctx.fillRect(0, 0, W, H);
    let g = ctx.createRadialGradient(W * 0.5, H * 0.4, 0, W * 0.5, H * 0.4, Math.max(W, H) * 0.75);
    g.addColorStop(0, '#0e1630'); g.addColorStop(0.55, '#070b19'); g.addColorStop(1, '#03040a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const px = (-V.x * V.zoom * 0.015 - V.yaw * 90) % 1200, py = (V.y * V.zoom * 0.015 + V.tilt * 40) % 800;
    ctx.save(); ctx.translate(px, py); ctx.fillStyle = starPattern; ctx.fillRect(-px - 1200, -py - 800, W + 2400, H + 1600); ctx.restore();
    for (const s of twinkle) { const a = 0.35 + 0.65 * Math.abs(Math.sin(time * s.s + s.p)); ctx.fillStyle = `rgba(210,225,255,${a * 0.8})`; ctx.fillRect(((s.x + px) % W + W) % W, ((s.y + py) % H + H) % H, 1.6, 1.6); }

    // positions
    const pos = {};
    for (const b of BODIES) pos[b.id] = bodyPos(b.id, S.jd);

    // camera
    if (S.follow && S.sel !== 'sun') {
      const p = pos[S.sel]; proj(p.x, p.y, p.z); V.tx = owx; V.ty = owy;
      if (S.flyT <= 0) { V.x = V.tx; V.y = V.ty; }
    }
    const ease = 1 - Math.exp(-frameDt * 5.5);
    if (!(S.follow && S.flyT <= 0)) { V.x += (V.tx - V.x) * ease; V.y += (V.ty - V.y) * ease; }
    V.zoom = Math.exp(Math.log(V.zoom) + (Math.log(V.tzoom) - Math.log(V.zoom)) * ease);
    V.tilt += (V.ttilt - V.tilt) * (1 - Math.exp(-frameDt * 4));
    if (S.flyT > 0) S.flyT -= frameDt;

    const f = sizeFactor();
    ctx.lineJoin = 'round';

    // orbits
    if (S.orbits) {
      const ids = [...PLANETS, 'pluto', 'halley'];
      for (const id of ids) {
        const pts = orbitPts(id), isSel = id === S.sel;
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) { proj(pts[i][0], pts[i][1], pts[i][2]); i ? ctx.lineTo(ox, oy) : ctx.moveTo(ox, oy); }
        ctx.lineWidth = isSel ? 1.6 : 1;
        ctx.strokeStyle = isSel ? 'rgba(160,190,255,0.75)' : id === 'halley' ? 'rgba(130,220,255,0.22)' : id === 'pluto' ? 'rgba(200,170,140,0.2)' : 'rgba(141,163,211,0.2)';
        ctx.stroke();
      }
    }
    // belts
    if (S.belts) {
      drawCloud(ast, S.jd, 'rgba(190,172,146,0.62)');
      drawCloud(kbo, S.jd, 'rgba(140,170,225,0.42)');
      drawTrojans(pos.jupiter);
    }

    // build draw list
    const list = [];
    for (const b of BODIES) {
      const p = pos[b.id]; proj(p.x, p.y, p.z);
      const sel = b.id === S.sel;
      let size = b.size * f * (b.id === 'sun' ? 1 : 1);
      if (sel && b.id !== 'sun') size = Math.max(size * 1.3, 11);
      list.push({ b, p, x: ox, y: oy, d: od, size, sel });
    }
    const sunS = list[0];
    list.sort((a, c) => c.d - a.d);

    // trails
    if (S.trails) {
      for (const it of list) {
        if (it.b.id === 'sun') continue;
        const id = it.b.id, P = periodOf(id), N = 26, span = id === 'halley' ? Math.min(P * 0.04, 1400) : P * 0.32;
        let prev = null;
        for (let k = 0; k <= N; k++) {
          const q = bodyPos(id, S.jd - (k / N) * span); proj(q.x, q.y, q.z);
          if (prev) {
            ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(ox, oy);
            ctx.strokeStyle = it.b.accent + Math.round(clamp((1 - k / N) * 0.62, 0, 1) * 255).toString(16).padStart(2, '0');
            ctx.lineWidth = 1.5 * (1 - k / N) + 0.4; ctx.stroke();
          }
          prev = [ox, oy];
        }
      }
    }

    // light path from Earth
    const selDef = byId[S.sel];
    if (S.light && S.sel !== 'earth') {
      const e = list.find(i => i.b.id === 'earth'), s = list.find(i => i.b.id === S.sel);
      if (e && s) {
        ctx.save(); ctx.setLineDash([3, 6]); ctx.strokeStyle = 'rgba(255,224,150,0.5)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(s.x, s.y); ctx.stroke(); ctx.setLineDash([]);
        const t = (time % 3.5) / 3.5, lx = e.x + (s.x - e.x) * t, ly = e.y + (s.y - e.y) * t;
        ctx.globalCompositeOperation = 'lighter';
        const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, 9); lg.addColorStop(0, 'rgba(255,240,190,0.95)'); lg.addColorStop(1, 'rgba(255,200,100,0)');
        ctx.fillStyle = lg; ctx.fillRect(lx - 9, ly - 9, 18, 18); ctx.restore();
        const ps = pos[S.sel], pe = pos.earth, dd = Math.hypot(ps.x - pe.x, ps.y - pe.y, ps.z - pe.z) * AU_KM / C_KM_S;
        ctx.font = F(10); ctx.fillStyle = 'rgba(255,224,160,0.85)'; ctx.textAlign = 'center';
        ctx.fillText(T('light', 'light') + ' ' + fmtLight(dd), (e.x + s.x) / 2, (e.y + s.y) / 2 - 7); ctx.textAlign = 'left';
      }
    }

    hits = [];
    for (const it of list) {
      const { b, p, x, y, size } = it;
      if (b.id === 'sun') { drawSun(x, y, size, time); hits.push({ id: 'sun', x, y, r: size + 6 }); continue; }
      const a = Math.atan2(sunS.y - y, sunS.x - x);
      if (b.comet) drawComet(it, a, f); else {
        if (b.atmo) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const ag = ctx.createRadialGradient(x, y, size * 0.9, x, y, size * 1.5);
          ag.addColorStop(0, b.atmo); ag.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(x, y, size * 1.5, 0, TAU); ctx.fill(); ctx.restore();
        }
        if (b.rings) rings(ctx, x, y, size, 'back');
        sphere(ctx, b.id, x, y, size, a, true, time);
        if (b.rings) rings(ctx, x, y, size, 'front');
      }
      drawMoons(it, time);
      if (it.sel) drawReticle(x, y, size * (b.rings ? 2.4 : 1) + 9, time);
      hits.push({ id: b.id, x, y, r: Math.max(size * (b.rings ? 1.8 : 1), 9) + 4 });
    }
    // labels
    if (S.labels) {
      ctx.font = F(10); ctx.textBaseline = 'middle';
      for (const it of list) {
        const { b, x, y, size } = it;
        if (x < -40 || x > W + 40 || y < -20 || y > H + 20) continue;
        const txt = lang === 'fa' ? bname(b) : b.id === 'sun' ? 'SUN' : b.id === 'halley' ? 'HALLEY' : b.name.toUpperCase();
        ctx.fillStyle = it.sel ? '#ffffff' : 'rgba(170,184,216,0.85)';
        ctx.shadowColor = '#02040a'; ctx.shadowBlur = 5;
        ctx.fillText(txt, x + size * (b.rings ? 2.3 : 1) + 7, y + 1);
        ctx.shadowBlur = 0;
      }
    }
    if (S.snapping) {
      ctx.font = F(12); ctx.fillStyle = 'rgba(200,215,255,0.85)';
      ctx.fillText(T('brandPlain', 'ORBITAL / OBSERVATORY') + ' · ' + fmtDate(S.jd, false) + ' UTC', 20, H - 20);
    }
    return pos;
  }

  function drawSun(x, y, size, time) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const pulse = 1 + 0.04 * Math.sin(time * 1.3);
    for (const [rad, a0, col] of [[size * 7.5, 0.1, '255,150,60'], [size * 3.6, 0.22, '255,170,70'], [size * 1.9, 0.45, '255,205,110']]) {
      const g = ctx.createRadialGradient(x, y, size * 0.6, x, y, rad * pulse);
      g.addColorStop(0, `rgba(${col},${a0})`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad * pulse, 0, TAU); ctx.fill();
    }
    ctx.restore();
    sphere(ctx, 'sun', x, y, size, 0, false, time);
    if (S.sel === 'sun') drawReticle(x, y, size + 12, time);
  }
  function drawReticle(x, y, r, time) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(time * 0.5);
    ctx.strokeStyle = 'rgba(180,205,255,0.9)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, 0, r, i * Math.PI / 2 + 0.15, i * Math.PI / 2 + 0.85); ctx.stroke(); }
    ctx.restore();
  }
  function drawComet(it, a, f) {
    const { p, x, y, size } = it;
    const near = clamp(1.6 / Math.pow(Math.max(p.r, 0.3), 1.3), 0, 1.6);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (near > 0.05) {
      const L = Math.min(260, 150 * near * f * 1.3) , ca = Math.cos(a + Math.PI), sa = Math.sin(a + Math.PI);
      const tip = [x + ca * L, y + sa * L];
      const gi = ctx.createLinearGradient(x, y, tip[0], tip[1]); gi.addColorStop(0, 'rgba(140,225,255,0.65)'); gi.addColorStop(1, 'rgba(140,225,255,0)');
      ctx.fillStyle = gi; ctx.beginPath(); ctx.moveTo(x - sa * 2.2, y + ca * 2.2); ctx.lineTo(tip[0], tip[1]); ctx.lineTo(x + sa * 2.2, y - ca * 2.2); ctx.closePath(); ctx.fill();
      const dust = [x + ca * L * 0.9 - sa * L * 0.22, y + sa * L * 0.9 + ca * L * 0.22];
      const gd = ctx.createLinearGradient(x, y, dust[0], dust[1]); gd.addColorStop(0, 'rgba(255,235,190,0.5)'); gd.addColorStop(1, 'rgba(255,235,190,0)');
      ctx.fillStyle = gd; ctx.beginPath(); ctx.moveTo(x - sa * 3.5, y + ca * 3.5); ctx.quadraticCurveTo(x + ca * L * 0.55 - sa * L * 0.02, y + sa * L * 0.55 + ca * L * 0.02, dust[0], dust[1]); ctx.lineTo(x + sa * 3.5, y - ca * 3.5); ctx.closePath(); ctx.fill();
    }
    const cg = ctx.createRadialGradient(x, y, 0, x, y, size * 3.2);
    cg.addColorStop(0, 'rgba(230,248,255,0.95)'); cg.addColorStop(0.3, 'rgba(150,225,255,0.45)'); cg.addColorStop(1, 'rgba(100,180,255,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(x, y, size * 3.2, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawMoons(it, time) {
    const { b, x, y, size, sel } = it, list = b.moonsList;
    if (!list || !list.length || !(sel || size > 12)) return;
    const squash = 0.25 + 0.75 * Math.cos(V.tilt), fast = Math.abs(effRate()) > 60;
    ctx.save();
    list.forEach((m, i) => {
      const rad = size * (b.rings ? 2.6 : 1.9) + (m.px !== undefined ? m.px * 100 : 0) + i * Math.max(7, size * 0.55);
      ctx.beginPath(); ctx.ellipse(x, y, rad, rad * squash, 0, 0, TAU);
      ctx.strokeStyle = 'rgba(160,185,235,0.16)'; ctx.lineWidth = 1; ctx.stroke();
      if (fast) return;
      const ang = TAU * ((S.jd - O.J2000) / m.period) + m.phase * TAU;
      const mx = x + Math.cos(ang) * rad, my = y + Math.sin(ang) * rad * squash;
      ctx.fillStyle = '#d9e2f5'; ctx.beginPath(); ctx.arc(mx, my, b.id === 'earth' ? 2.6 : 2, 0, TAU); ctx.fill();
      if (sel && S.labels) { ctx.font = F(9); ctx.fillStyle = 'rgba(180,196,230,0.8)'; ctx.fillText(moonName(m.name), mx + 5, my - 4); }
    });
    ctx.restore();
  }

  /* ------------------------------------------------------------- UI: body list */
  const ORB = {
    sun: 'radial-gradient(circle at 35% 30%,#fff3b0,#ffac45 50%,#f76c24)',
    mercury: 'radial-gradient(circle at 30% 25%,#ddd8ce,#8a8988 60%,#343640)',
    venus: 'radial-gradient(circle at 30% 25%,#fff0c0,#d1a26b 55%,#79503a)',
    earth: 'radial-gradient(circle at 30% 25%,#d6faff,#3385c5 45%,#12436f)',
    mars: 'radial-gradient(circle at 30% 25%,#ffd0a3,#c65d3c 55%,#6e302b)',
    jupiter: 'repeating-linear-gradient(0deg,#bd8663 0 3px,#ead0ad 3px 5px,#a65e45 5px 7px)',
    saturn: 'repeating-linear-gradient(0deg,#d8c39b 0 3px,#b49a70 3px 5px,#e8d5ac 5px 8px)',
    uranus: 'radial-gradient(circle at 30% 25%,#e0ffff,#7bc7d3 52%,#397b91)',
    neptune: 'radial-gradient(circle at 30% 25%,#a7c5ff,#416ce0 48%,#1d2c7e)',
    pluto: 'radial-gradient(circle at 30% 25%,#f0e2d0,#b79579 55%,#6e5240)',
    halley: 'radial-gradient(circle at 30% 30%,#fff,#8fe3ff 45%,#2a6e96)'
  };
  const listEl = $('#bodyList');
  function buildList() {
    listEl.innerHTML = '';
    BODIES.forEach(b => {
      const el = document.createElement('button');
      el.className = 'bl-item'; el.dataset.id = b.id;
      el.innerHTML = `<span class="bl-orb ${b.rings ? 'ring' : ''}" style="background:${ORB[b.id]}"></span><span class="bl-name">${lang === 'fa' ? bname(b) : b.name.replace("'s Comet", '')}</span><span class="bl-meta"></span>`;
      el.addEventListener('click', () => select(b.id));
      listEl.appendChild(el);
    });
    $$('.bl-item').forEach(e => e.classList.toggle('sel', e.dataset.id === S.sel));
  }

  /* ------------------------------------------------------------- UI: selection + info */
  function indexText(b) {
    const n = PLANETS.indexOf(b.id);
    if (n >= 0) return lang === 'fa' ? `سیارهٔ ${nd(n + 1)} از ${nd(8)}` : `PLANET 0${n + 1} / 08`;
    if (lang === 'fa') return FA.ui['idx_' + b.id];
    return b.id === 'sun' ? 'THE STAR AT OUR CENTER' : b.id === 'pluto' ? 'DWARF PLANET · KUIPER BELT' : 'COMET · PERIOD ≈ 76 YEARS';
  }
  function select(id, opts = {}) {
    if (!byId[id]) return;
    if (!opts.fromTour && S.tour) stopTour();
    const changed = S.sel !== id;
    S.sel = id; flyTo(id);
    if ($('#info').hidden) { $('#info').hidden = false; layout(); flyTo(id); }
    if (opts.silent) { renderInfo(); return; }
    renderInfo();
    if (audio.on) { audio.pluck(id); audio.setBody(byId[id]); if (changed) audio.sweep(true); }
  }
  function renderInfo() {
    const b = byId[S.sel], fa = lang === 'fa';
    $$('.bl-item').forEach(e => e.classList.toggle('sel', e.dataset.id === b.id));
    $('#iIndex').textContent = indexText(b); $('#iName').textContent = bname(b); $('#iType').textContent = bf(b, 'type');
    $('#iType').style.color = b.accent;
    $('#iDesc').textContent = bf(b, 'desc'); $('#iWow').textContent = ' ' + bf(b, 'wow');
    const a = b.id === 'sun' ? 0 : b.id === 'halley' ? HALLEY.a : O.EL[b.id][0];
    const AU = T('au', 'AU'), KM = T('km', 'km'), XE = fa ? ' ' + FA.ui.xearth : '× Earth';
    const massTxt = b.massEarth ? `${fmt(b.massEarth, b.massEarth >= 1 ? (b.massEarth > 100 ? 0 : 1) : 4)}${XE}` : (fa ? FA.ui.mass_halley : '≈ 2.2×10¹⁴ kg');
    const gravTxt = b.gravity ? `${fmt(b.gravity, 2)} ${fa ? FA.ui.ms2 : 'm/s²'} · ${fmt(b.gravity / 9.81, 2)}${fa ? ' ' + FA.ui.xearth : '× Earth'}` : T('none', '≈ none');
    const facts = [
      [T('f_year', 'Year length'), bf(b, 'year')], [T('f_dist', 'Mean distance'), b.id === 'sun' ? T('center', 'Center') : `${fmt(a, a < 10 ? 2 : 1)} ${AU}`],
      [T('f_diam', 'Diameter'), `${fmt(b.diameterKm, 0)} ${KM}`], [T('f_day', 'Day length'), bf(b, 'day')],
      [T('f_moons', 'Moons'), bf(b, 'moons')], [T('f_temp', 'Temperature'), bf(b, 'temp')],
      [T('f_grav', 'Surface gravity'), gravTxt], [T('f_mass', 'Mass'), massTxt],
      [T('f_tilt', 'Axial tilt'), bf(b, 'tilt')], [T('f_atmo', 'Atmosphere'), bf(b, 'atmosphere')]
    ];
    $('#iFacts').innerHTML = facts.map(([k, v]) => `<div class="fact"><span>${k}</span><strong>${v}</strong></div>`).join('');
    const dl = Math.log10(Math.max(b.diameterKm, 1)) / Math.log10(1392700) * 100;
    const gl = Math.min(100, (b.gravity || 0) / 28 * 100);
    const dist = a ? Math.log10(1 + a) / Math.log10(45) * 100 : 0;
    $('#iBars').innerHTML = [[T('b_size', 'Size (log scale)'), dl, `${fmt(b.diameterKm, 0)} ${KM}`], [T('b_grav', 'Gravity (Sun = 274)'), gl, `${fmt(b.gravity || 0, 2)} ${fa ? FA.ui.ms2 : 'm/s²'}`], [T('b_dist', 'Distance from Sun (log)'), dist, b.id === 'sun' ? nd('0') : `${fmt(a, 2)} ${AU}`]]
      .map(([k, w, v]) => `<div class="bar"><div class="bar-top"><span>${k}</span><span>${v}</span></div><div class="track"><div class="fill" style="width:${clamp(w, 1, 100)}%"></div></div></div>`).join('');
    updateTab(true);
  }

  /* live + you tabs */
  function liveData() {
    const b = byId[S.sel], pe = bodyPos('earth', S.jd), p = bodyPos(b.id, S.jd), fa = lang === 'fa';
    const out = [], AU = T('au', 'AU'), MKM = fa ? FA.ui.l_mkm : 'M km', KMS = fa ? FA.ui.l_kms : 'km/s';
    const dE = Math.hypot(p.x - pe.x, p.y - pe.y, p.z - pe.z);
    const box = (k, v, sub, wide) => out.push(`<div class="lv${wide ? ' wide' : ''}"><span>${k}</span><strong>${v}${sub ? ` <small>${sub}</small>` : ''}</strong></div>`);
    if (b.id === 'sun') {
      box(T('l_distEarth', 'Distance from Earth'), `${fmt(pe.r, 4)} ${AU}`, `${fmt(pe.r * AU_KM / 1e6, 2)} ${MKM}`);
      box(T('l_sunLight', 'Sunlight travel time'), fmtLight(pe.r * AU_KM / C_KM_S));
      box(T('l_earthSpeed', 'Earth orbital speed'), `${fmt(O.speedAt(pe.a, pe.r), 2)} ${KMS}`);
      box(T('l_season', 'Season'), pe.r < 0.9999 ? T('l_near', 'Earth nearer the Sun') : T('l_far', 'Earth farther from the Sun'));
      return { html: out.join(''), note: T('note_sun', 'The Sun is not exactly still: it wobbles around the system’s center of mass, mostly because of Jupiter and Saturn.') };
    }
    const sp = O.speedAt(p.a, p.r), per = p.a * (1 - p.e), aph = p.a * (1 + p.e);
    box(T('l_distSun', 'Distance from Sun'), `${fmt(p.r, 3)} ${AU}`, `${fmt(p.r * AU_KM / 1e6, 1)} ${MKM}`);
    box(T('l_light', 'Sunlight takes'), fmtLight(p.r * AU_KM / C_KM_S));
    box(T('l_speed', 'Orbital speed'), `${fmt(sp, 2)} ${KMS}`, `${fmt(sp * 3600, 0)} ${fa ? FA.ui.l_kmh : 'km/h'}`);
    if (b.id !== 'earth') { box(T('l_distEarth', 'Distance from Earth'), `${fmt(dE, 3)} ${AU}`, `${fmt(dE * AU_KM / 1e6, 1)} ${MKM}`); box(T('l_signal', 'Radio signal delay'), fmtLight(dE * AU_KM / C_KM_S), T('l_oneway', 'one way')); }
    else { const m = moonPhase(S.jd); box(T('l_phase', 'Moon phase'), m.name, fa ? `${nd(Math.round(m.illum * 100))}٪ ${FA.ui.l_lit}` : `${Math.round(m.illum * 100)}% lit`); box(T('l_age', 'Moon age'), `${fmt(m.age, 1)} ${T('l_days', 'days')}`); }
    box(T('l_lon', 'Ecliptic longitude'), `${fmt((p.lon / D2R + 360) % 360, 1)}°`);
    box(T('l_peri', 'Perihelion / aphelion'), `${fmt(per, 2)} / ${fmt(aph, 2)} ${AU}`);
    const prog = ((p.M % TAU) + TAU) % TAU / TAU, P = periodOf(b.id);
    const next = S.jd + (1 - prog) * P;
    out.push(`<div class="lv wide"><span>${T('l_prog', 'Position on orbit (0% = closest to Sun)')}</span><strong>${nd(Math.round(prog * 100))}${fa ? '٪' : '%'} <small>· ${T('l_next', 'next perihelion')} ${fmtDay(next)}</small></strong><div class="progress"><i style="left:${prog * 100}%"></i></div></div>`);
    const notes = { mars: 'Earth and Mars are closest around opposition, roughly every 26 months, when Earth overtakes Mars on the inside track.', venus: 'Venus is always within about 47° of the Sun in our sky, which is why it is only ever a morning or evening star.', mercury: 'Mercury’s orbit is the most eccentric of the planets: its speed and distance from the Sun change visibly in a single lap.', jupiter: 'The small dots that lead and trail Jupiter on its orbit are Trojan asteroids, trapped at its L4 and L5 points.', earth: 'Earth is closest to the Sun in early January, during Northern Hemisphere winter.', pluto: 'Pluto’s orbit is tilted 17° and crosses Neptune’s path, but the two never come close thanks to a 3:2 resonance.', halley: 'Halley speeds past the Sun at over 50 km/s near perihelion and creeps along beyond Neptune at under 1 km/s.' };
    const note = fa ? (FA.ui['note_' + b.id] || FA.ui.note_default) : (notes[b.id] || 'Positions are computed from the model for the date shown, measured between body centers.');
    return { html: out.join(''), note };
  }
  const BIRTH_KEY = 'oo-birth', WT_KEY = 'oo-weight', AGE_KEY = 'oo-age';
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } } };
  function youData() {
    const bi = $('#birthInput').value, wt = parseFloat($('#weightInput').value), ageIn = parseFloat($('#ageInput').value), fa = lang === 'fa';
    const out = $('#youOut'), b = byId[S.sel];
    const hasAge = ageIn >= 0 && isFinite(ageIn) && $('#ageInput').value !== '';
    if (!bi && !hasAge && !(wt > 0)) { out.innerHTML = `<div class="live-note">${T('y_start', 'Add a birthday or your age above to get started.')}</div>`; return; }
    let bj;
    if (bi) { const [y, m, d] = bi.split('-').map(Number); bj = O.dateToJD(Date.UTC(y, m - 1, d, 12)); }
    else if (hasAge) bj = O.dateToJD(Date.now()) - ageIn * 365.25636;   // age is measured from today, then shifted with the simulated date
    else bj = S.jd - 1;
    const days = S.jd - bj, haveB = (!!bi || hasAge) && days > 0, bodies = [...PLANETS, 'pluto'];
    const notBorn = (!!bi || hasAge) && days <= 0;
    const kg = T('y_kg', 'kg');
    let html = '';
    if (b.id !== 'sun' && b.id !== 'halley') {
      const P = periodOf(b.id);
      let hero = '';
      if (haveB) {
        const age = days / P, nm = bname(b);
        hero += fa ? `<b>${fmt(age, age < 10 ? 2 : 1)}</b> ${FA.ui.y_old} ${nm}` : `<b>${fmt(age, age < 10 ? 2 : 1)}</b> years old on ${nm}`;
        hero += fa ? `<div>${FA.ui.y_next}: <strong>${fmtDay(bj + Math.ceil(age) * P)}</strong> (${nd(Math.ceil(age))} ${FA.ui.y_turning}).</div>` : `<div>Your next birthday there: <strong>${fmtDay(bj + Math.ceil(age) * P)}</strong> (turning ${Math.ceil(age)}).</div>`;
      }
      if (notBorn) hero += `<div>${T('y_notborn', 'You are not born yet on the date shown. Move time forward to see your age.')}</div>`;
      if (wt > 0) hero += fa ? `<div>${FA.ui.y_weigh} <strong>${fmt(wt * b.gravity / 9.81, 1)} ${kg}</strong> (${fmt(b.gravity / 9.81, 2)} ${FA.ui.y_g}).</div>` : `<div>You would weigh <strong>${fmt(wt * b.gravity / 9.81, 1)} kg</strong> there (${fmt(b.gravity / 9.81, 2)}× Earth gravity).</div>`;
      html += `<div class="you-hero">${hero}</div>`;
    } else if (b.id === 'sun' && wt > 0) html += fa ? `<div class="you-hero"><div>${FA.ui.y_sun} <strong>${fmt(wt * 274 / 9.81, 0)} ${kg}</strong></div></div>` : `<div class="you-hero"><div>On the Sun's surface you would weigh <strong>${fmt(wt * 274 / 9.81, 0)} kg</strong>, if you could stand there.</div></div>`;
    html += `<table class="you-table"><tr><th>${T('y_world', 'WORLD')}</th><th>${T('y_agecol', 'AGE')}</th><th>${T('y_wcol', 'WEIGHT')}</th></tr>` + bodies.map(id => {
      const P = periodOf(id), g = byId[id].gravity;
      return `<tr data-id="${id}" class="${id === S.sel ? 'sel' : ''}"><td>${bname(byId[id])}</td><td>${haveB ? fmt(days / P, days / P < 10 ? 2 : 1) : '—'}</td><td>${wt > 0 ? fmt(wt * g / 9.81, 1) + ' ' + kg : '—'}</td></tr>`;
    }).join('') + '</table>';
    out.innerHTML = html;
    $$('.you-table tr[data-id]').forEach(tr => tr.addEventListener('click', () => select(tr.dataset.id)));
  }
  function updateTab(force) {
    if (S.tab === 'live') { const d = liveData(); $('#liveGrid').innerHTML = d.html; $('#liveNote').textContent = d.note; }
    else if (S.tab === 'you' && force) youData();
    else if (S.tab === 'you') youData();
  }
  function setTab(t) {
    S.tab = t;
    $$('.tab').forEach(e => { const on = e.dataset.tab === t; e.classList.toggle('active', on); e.setAttribute('aria-selected', on); });
    $$('.tabpane').forEach(p => (p.hidden = p.id !== 'tab-' + t));
    updateTab(true);
  }
  $$('.tab').forEach(e => e.addEventListener('click', () => { setTab(e.dataset.tab); if (audio.on) audio.tick(); }));
  $('#birthInput').value = store.get(BIRTH_KEY) || ''; $('#weightInput').value = store.get(WT_KEY) || ''; $('#ageInput').value = store.get(AGE_KEY) || '';
  $('#birthInput').addEventListener('input', e => { store.set(BIRTH_KEY, e.target.value); youData(); });
  $('#weightInput').addEventListener('input', e => { store.set(WT_KEY, e.target.value); youData(); });
  $('#ageInput').addEventListener('input', e => { store.set(AGE_KEY, e.target.value); youData(); });
  $('#lightToggle').addEventListener('change', e => (S.light = e.target.checked));
  function toggleInfo(force) {
    const el = $('#info'), c = el.classList.toggle('collapsed', force);
    $('#infoClose').textContent = c ? '+' : '×'; setTimeout(layout, 40);
  }
  $('#infoClose').addEventListener('click', e => { e.stopPropagation(); toggleInfo(); });
  $('.info-head').addEventListener('click', () => { if (innerWidth <= 800) toggleInfo(); });
  $('#speakBtn').addEventListener('click', () => {
    if (!('speechSynthesis' in window)) return toast(T('t_nospeech', 'Speech is not supported in this browser'));
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; }
    const b = byId[S.sel], u = new SpeechSynthesisUtterance(`${bname(b)}. ${bf(b, 'desc')} ${bf(b, 'wow')}`); u.rate = 0.96; u.lang = lang === 'fa' ? 'fa-IR' : 'en-US'; speechSynthesis.speak(u);
  });

  /* mini orb in panel header */
  const orbCanvas = $('#infoOrb'), oc = orbCanvas.getContext('2d');
  function drawInfoOrb(time) {
    oc.clearRect(0, 0, 120, 120);
    const id = S.sel, r = 40;
    if (id === 'halley') { const g = oc.createRadialGradient(60, 60, 0, 60, 60, 38); g.addColorStop(0, '#fff'); g.addColorStop(0.3, 'rgba(150,225,255,.7)'); g.addColorStop(1, 'rgba(100,180,255,0)'); oc.fillStyle = g; oc.fillRect(0, 0, 120, 120); return; }
    if (id === 'sun') { const g = oc.createRadialGradient(60, 60, 30, 60, 60, 58); g.addColorStop(0, 'rgba(255,170,70,.5)'); g.addColorStop(1, 'rgba(255,150,60,0)'); oc.fillStyle = g; oc.fillRect(0, 0, 120, 120); sphere(oc, 'sun', 60, 60, 34, 0, false, time); return; }
    const rr = byId[id].rings ? 24 : r;
    if (byId[id].rings) rings(oc, 60, 60, rr, 'back');
    sphere(oc, id, 60, 60, rr, -2.4, true, time);
    if (byId[id].rings) rings(oc, 60, 60, rr, 'front');
  }

  /* ------------------------------------------------------------- UI: time + view controls */
  function setRateIdx(i, quiet) {
    S.rateIdx = clamp(i, 0, RATES.length - 1); $('#rateRange').value = S.rateIdx;
    if (S.rateIdx > 0) S.paused = false;
    updateTimeUI(); if (!quiet && audio.on) audio.tick(i > 0);
  }
  const rateLabel = i => lang === 'fa' ? FA.rates[i] : RATES[i].label;
  function updateTimeUI() {
    const stopped = S.paused || S.rateIdx === 0, rl = rateLabel(S.rateIdx);
    $('#rateLabel').textContent = stopped ? (S.rateIdx === 0 ? rl : T('paused', 'Paused') + ' · ' + rl) : (S.dir < 0 ? '◂ ' : '') + rl;
    $('#playBtn').textContent = stopped ? '▶' : 'Ⅱ'; $('#playBtn').setAttribute('aria-label', stopped ? T('play', 'Play') : T('pause', 'Pause'));
    $('#revBtn').setAttribute('aria-pressed', S.dir < 0);
    const pct = S.rateIdx / (RATES.length - 1) * 100;
    $('#rateRange').style.background = `linear-gradient(to right,#9ab6ff ${pct}%,#26314c ${pct}%)`;
  }
  $('#rateRange').addEventListener('input', e => setRateIdx(+e.target.value));
  $('#playBtn').addEventListener('click', () => { if (S.rateIdx === 0) setRateIdx(3, true); else S.paused = !S.paused; updateTimeUI(); if (audio.on) audio.tick(!S.paused); });
  $('#revBtn').addEventListener('click', () => { S.dir *= -1; if (S.paused || S.rateIdx === 0) { S.paused = false; if (S.rateIdx === 0) S.rateIdx = 3; } updateTimeUI(); $('#rateRange').value = S.rateIdx; if (audio.on) audio.sweep(false); });
  function setJD(jd, quiet) { const up = jd > S.jd; S.jd = clamp(jd, JD_MIN, JD_MAX); S.jumped = true; for (const k in pathCache) delete pathCache[k]; if (!quiet && audio.on) audio.sweep(up); }
  $('#stepBack').addEventListener('click', () => setJD(S.jd - 1)); $('#stepFwd').addEventListener('click', () => setJD(S.jd + 1));
  $('#nowBtn').addEventListener('click', () => { setJD(O.dateToJD(Date.now())); if (S.rateIdx > 1) setRateIdx(1); toast(T('t_now', 'Back to now: real time')); });
  $('#dateInput').addEventListener('change', e => {
    if (!e.target.value) return; const [y, m, d] = e.target.value.split('-').map(Number); setJD(O.dateToJD(Date.UTC(y, m - 1, d, 12)));
  });
  const ms = $('#momentSelect');
  const momText = i => lang === 'fa' ? FA.moments[i] : MOMENTS[i];
  function buildMoments() {
    ms.innerHTML = '';
    const first = document.createElement('option'); first.value = ''; first.textContent = T('moments', 'Moments in time…'); ms.appendChild(first);
    MOMENTS.forEach((m, i) => { const o = document.createElement('option'); o.value = i; o.textContent = `${nd(m.date.slice(0, 4))} · ${momText(i).label}`; ms.appendChild(o); });
  }
  ms.addEventListener('change', () => {
    if (ms.value === '') return;
    const i = +ms.value, m = MOMENTS[i]; ms.value = '';
    const [y, mo, d] = m.date.split('-').map(Number); setJD(O.dateToJD(Date.UTC(y, mo - 1, d, 12)));
    if (S.rateIdx > 3) setRateIdx(3, true); S.paused = true; updateTimeUI();
    select(m.body); toast(`${momText(i).label}: ${momText(i).note}`);
  });

  function setChip(id, on) { const e = $(id); e.classList.toggle('active', on); e.setAttribute('aria-pressed', on); }
  $('#tOrbits').addEventListener('click', () => { S.orbits = !S.orbits; setChip('#tOrbits', S.orbits); });
  $('#tLabels').addEventListener('click', () => { S.labels = !S.labels; setChip('#tLabels', S.labels); });
  $('#tTrails').addEventListener('click', () => { S.trails = !S.trails; setChip('#tTrails', S.trails); });
  $('#tBelts').addEventListener('click', () => { S.belts = !S.belts; setChip('#tBelts', S.belts); });
  $('#tTilt').addEventListener('click', toggleTilt);
  function toggleTilt() { V.ttilt = V.ttilt > 0.1 ? 0 : 0.72; $('#tTilt').classList.toggle('active', V.ttilt > 0.1); if (audio.on) audio.tick(V.ttilt > 0); }
  $('#tScale').addEventListener('click', toggleScale);
  const scaleLabel = () => S.scale === 'artistic' ? T('scaleA', 'Scale: Artistic') : T('scaleT', 'Scale: True');
  function toggleScale() {
    S.scale = S.scale === 'artistic' ? 'true' : 'artistic';
    $('#tScale').textContent = scaleLabel(); $('#tScale').classList.toggle('active', S.scale === 'artistic');
    S.zFit = S.half * 0.94 / fitRadius(); V.x = V.tx = V.y = V.ty = 0;
    if (S.sel && S.follow) flyTo(S.sel); else { fitView(); V.zoom = V.tzoom; }
    toast(S.scale === 'true' ? T('t_true', 'True scale: real distances. Zoom in to find the inner planets.') : T('t_art', 'Artistic scale: distances compressed to fit.'));
    if (audio.on) audio.sweep(S.scale === 'true');
  }
  $('#zoomIn').addEventListener('click', () => zoomBy(1.5)); $('#zoomOut').addEventListener('click', () => zoomBy(1 / 1.5));
  function zoomBy(k) { const [lo, hi] = zoomLimits(); V.tzoom = clamp(V.tzoom * k, lo, hi); }
  $('#fitBtn').addEventListener('click', () => { if (S.tour) stopTour(); fitView(); if (audio.on) audio.sweep(false); });
  $('#helpBtn').addEventListener('click', () => ($('#helpModal').hidden = false));

  /* sound */
  async function setSound(on) {
    if (on) { const ok = await audio.enable(); if (!ok) return toast(T('t_noaudio', 'Audio is not supported in this browser')); audio.setBody(byId[S.sel]); }
    else audio.disable();
    $('#soundBtn').setAttribute('aria-pressed', on); $('#soundBtn').textContent = on ? '♪' : '♪̸';
    $('#soundBtn').classList.toggle('on', on);
  }
  $('#soundBtn').addEventListener('click', () => setSound(!audio.on));
  $('#volRange').addEventListener('input', e => audio.setVolume(+e.target.value));

  /* splash */
  function enter(withSound) {
    $('#splash').classList.add('gone'); setTimeout(() => ($('#splash').hidden = true), 800);
    if (withSound) setSound(true).then(() => audio.on && audio.pluck('earth'));
    V.ttilt = 0.72; layout(); fitView();
    if (!reduceMotion) { V.zoom = S.zFit * 0.5; V.tilt = 1.15; }
  }
  $('#enterSound').addEventListener('click', () => enter(true));
  $('#enterSilent').addEventListener('click', () => enter(false));

  /* share + snapshot */
  $('#shareBtn').addEventListener('click', async () => {
    const h = `#b=${S.sel}&d=${isoDay(S.jd)}T${pad(dateParts(S.jd).H)}&r=${S.rateIdx}&s=${S.scale === 'true' ? 't' : 'a'}&t=${V.ttilt > 0.1 ? 1 : 0}&l=${lang}`;
    const url = location.href.split('#')[0] + h;
    try { history.replaceState(null, '', h); await navigator.clipboard.writeText(url); toast(T('t_link', 'Link to this view copied')); } catch (e) { toast(T('t_linkbar', 'Link ready in the address bar')); }
  });
  $('#shotBtn').addEventListener('click', () => {
    S.snapping = true; render(performance.now()); S.snapping = false;
    canvas.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `orbital-observatory-${isoDay(S.jd)}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(T('t_snap', 'Snapshot saved')); });
  });

  /* tour */
  const TOUR = ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'halley'];
  let tourI = 0, tourTimer = 0;
  function tourStep() {
    if (!S.tour) return;
    const id = TOUR[tourI % TOUR.length]; tourI++;
    select(id, { fromTour: true });
    S.tourId = id; $('#tourText').innerHTML = `<strong>${bname(byId[id])}</strong> — ${bf(byId[id], 'wow')}`;
    tourTimer = setTimeout(tourStep, 11000);
  }
  function startTour() {
    S.tour = true; tourI = 0; $('#tourCard').hidden = false; $('#tourBtn').setAttribute('aria-pressed', true); $('#tourBtn').classList.add('on');
    if (S.scale !== 'artistic') toggleScale(); S.paused = false; if (S.rateIdx < 3) setRateIdx(3, true); updateTimeUI(); tourStep();
  }
  function stopTour() { S.tour = false; clearTimeout(tourTimer); $('#tourCard').hidden = true; $('#tourBtn').setAttribute('aria-pressed', false); $('#tourBtn').classList.remove('on'); }
  $('#tourBtn').addEventListener('click', () => (S.tour ? stopTour() : startTour()));
  $('#tourStop').addEventListener('click', stopTour);

  /* quiz */
  let qi = 0, qScore = 0, qOrder = [];
  function startQuiz() {
    qi = 0; qScore = 0; qOrder = QUIZ.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, 8);
    $('#quizModal').hidden = false; renderQ();
  }
  function renderQ() {
    const body = $('#quizBody'), fa = lang === 'fa';
    if (qi >= qOrder.length) {
      const pct = qScore / qOrder.length;
      const msg = fa ? (pct === 1 ? FA.ui.q_m1 : pct >= 0.7 ? FA.ui.q_m2 : pct >= 0.4 ? FA.ui.q_m3 : FA.ui.q_m4)
        : (pct === 1 ? 'Flawless. Mission control is impressed.' : pct >= 0.7 ? 'Strong orbit. Almost a perfect trajectory.' : pct >= 0.4 ? 'Decent course. Explore a few more worlds and try again.' : 'Time for a guided tour. Press the ▶ button at the top.');
      $('#quizKicker').textContent = T('q_result', 'RESULT');
      body.innerHTML = `<div class="q-score">${nd(qScore)} / ${nd(qOrder.length)}</div><p>${msg}</p><button class="btn primary wide" id="qAgain">${T('q_again', 'Play again')}</button>`;
      $('#qAgain').addEventListener('click', startQuiz); return;
    }
    const base = QUIZ[qOrder[qi]], q = fa ? Object.assign({}, base, FA.quiz[qOrder[qi]]) : base;
    $('#quizKicker').textContent = fa ? `${FA.ui.q_q} ${nd(qi + 1)} ${FA.ui.q_of} ${nd(qOrder.length)}` : `QUESTION ${qi + 1} / ${qOrder.length}`;
    body.innerHTML = `<div class="q-progress"><i style="width:${qi / qOrder.length * 100}%"></i></div><p style="color:#e6eeff;font-size:15px;line-height:1.7;margin:0">${q.q}</p>` + q.o.map((o, i) => `<button class="q-opt" data-i="${i}">${o}</button>`).join('') + '<div class="q-exp" id="qExp"></div>';
    $$('.q-opt').forEach(btn => btn.addEventListener('click', () => {
      const i = +btn.dataset.i, ok = i === base.a;
      $$('.q-opt').forEach(x => { x.disabled = true; if (+x.dataset.i === base.a) x.classList.add('right'); });
      if (!ok) btn.classList.add('wrong'); else qScore++;
      audio.on && (ok ? audio.good() : audio.bad());
      $('#qExp').innerHTML = `<strong>${ok ? T('q_right', 'Correct.') : T('q_wrong', 'Not quite.')}</strong> ${q.e}<br><button class="btn small" id="qNext" style="margin-top:12px">${qi + 1 >= qOrder.length ? T('q_see', 'See result') : T('q_next', 'Next question')}</button>`;
      $('#qNext').addEventListener('click', () => { qi++; renderQ(); }); $('#qNext').focus();
    }));
  }
  $('#quizBtn').addEventListener('click', startQuiz);
  $$('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('.modal-backdrop').hidden = true));
  $$('.modal-backdrop').forEach(m => m.addEventListener('click', e => { if (e.target === m) m.hidden = true; }));

  /* ------------------------------------------------------------- input */
  const ptrs = new Map(); let drag = null, pinch = null;
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) drag = { sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, rot: e.button === 2 || e.shiftKey };
    else if (ptrs.size === 2) { drag = null; const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: V.tzoom }; }
  });
  canvas.addEventListener('pointermove', e => {
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], [lo, hi] = zoomLimits();
      V.tzoom = clamp(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, lo, hi); return;
    }
    if (drag) {
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 4) { drag.moved = true; canvas.classList.add('dragging'); if (!drag.rot && S.tour) stopTour(); }
      if (drag.moved) {
        const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
        if (drag.rot) { V.yaw += dx * 0.006; V.ttilt = V.tilt = clamp(V.tilt + dy * 0.005, 0, 1.35); $('#tTilt').classList.toggle('active', V.ttilt > 0.1); }
        else { S.follow = false; V.x -= dx / V.zoom; V.y += dy / V.zoom; V.tx = V.x; V.ty = V.y; }
      }
      drag.lx = e.clientX; drag.ly = e.clientY; return;
    }
    if (e.pointerType === 'mouse') {
      let h = null; for (const t of hits) if (Math.hypot(e.clientX - t.x, e.clientY - t.y) <= t.r) { h = t; break; }
      hover = h; canvas.classList.toggle('hot', !!h);
      const tip = $('#tooltip');
      if (h) { const p = bodyPos(h.id, S.jd); tip.hidden = false; tip.textContent = bname(byId[h.id]) + (h.id === 'sun' ? '' : ` · ${fmt(p.r, 2)} ${T('auShort', 'AU')}`); tip.style.left = e.clientX + 'px'; tip.style.top = e.clientY + 'px'; } else tip.hidden = true;
    }
  });
  const endPtr = e => {
    ptrs.delete(e.pointerId);
    if (drag && !drag.moved && ptrs.size === 0) {
      let best = null, bd = 1e9;
      for (const t of hits) { const d = Math.hypot(e.clientX - t.x, e.clientY - t.y); if (d <= t.r && d < bd) { best = t; bd = d; } }
      if (best) select(best.id);
    }
    if (ptrs.size < 2) pinch = null; if (ptrs.size === 0) { drag = null; canvas.classList.remove('dragging'); }
  };
  canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('pointerleave', () => { $('#tooltip').hidden = true; });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const [lo, hi] = zoomLimits(), k = Math.exp(-e.deltaY * (e.deltaMode ? 0.03 : 0.0012));
    const z0 = V.tzoom, z1 = clamp(z0 * k, lo, hi);
    if (!S.follow) { const mx = e.clientX - S.cx, my = e.clientY - S.cy; V.tx = V.x = V.x + mx / z0 - mx / z1; V.ty = V.y = V.y - my / z0 + my / z1; }
    V.tzoom = z1;
  }, { passive: false });

  addEventListener('keydown', e => {
    if (e.target.matches('input,select,textarea') && e.key !== 'Escape') return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'escape') { $$('.modal-backdrop').forEach(m => (m.hidden = true)); return; }
    if (!$('#splash').hidden && (k === 'enter')) { enter(true); return; }
    if (k === ' ') { e.preventDefault(); $('#playBtn').click(); }
    else if (k === 'arrowright') { e.preventDefault(); setRateIdx(S.rateIdx + 1); }
    else if (k === 'arrowleft') { e.preventDefault(); setRateIdx(S.rateIdx - 1); }
    else if (k === 'r') $('#revBtn').click();
    else if (k === 'n') $('#nowBtn').click();
    else if (k >= '1' && k <= '8') select(PLANETS[+k - 1]);
    else if (k === '9') select('pluto');
    else if (k === 's') select('sun'); else if (k === 'h') select('halley');
    else if (k === '0') $('#fitBtn').click();
    else if (k === '+' || k === '=') zoomBy(1.5); else if (k === '-') zoomBy(1 / 1.5);
    else if (k === 't') toggleTilt(); else if (k === 'd') toggleScale();
    else if (k === 'o') $('#tOrbits').click(); else if (k === 'l') $('#tLabels').click();
    else if (k === 'm') setSound(!audio.on);
    else if (k === '?' || k === '/') $('#helpModal').hidden = false;
  });
  addEventListener('resize', layout);

  /* ------------------------------------------------------------- hud tick */
  function updateHud(pos) {
    $('#dateText').textContent = fmtDate(S.jd, S.rateIdx <= 2);
    const di = $('#dateInput'), iso = isoDay(S.jd); if (document.activeElement !== di && di.value !== iso) di.value = iso;
    $('#liveDot').classList.toggle('live', Math.abs(S.jd - O.dateToJD(Date.now())) < 0.0012);
    const live = Math.abs(S.jd - O.dateToJD(Date.now())) < 0.0012, limit = S.jd <= JD_MIN + 1 || S.jd >= JD_MAX - 1;
    $('#dateSub').textContent = lang === 'fa' ? `${gDate(S.jd)} · ${live ? 'زنده' : limit ? 'مرز مدل' : 'UTC'}` : (live ? 'LIVE · UTC' : limit ? 'MODEL LIMIT · UTC' : 'UTC · MODEL');
    $$('.bl-item').forEach(el => { const id = el.dataset.id; el.lastElementChild.textContent = id === 'sun' ? T('star', 'STAR') : `${fmt(pos[id].r, 2)} ${T('auShort', 'AU')}`; });
    if (S.tab === 'live' && !$('#info').hidden) updateTab(false);
    else if (S.tab === 'you' && !$('#info').hidden && !(document.activeElement && document.activeElement.matches('#info input'))) youData();
    audio.setRate(Math.abs(effRate()));
  }

  /* ------------------------------------------------------------- main loop */
  let last = performance.now(), frameDt = 0.016, hudT = 0;
  function frame(now) {
    frameDt = Math.min(0.05, (now - last) / 1000); last = now;
    const rate = effRate();
    if (rate) {
      S.jd += rate * frameDt;
      if (S.jd > JD_MAX || S.jd < JD_MIN) { S.jd = clamp(S.jd, JD_MIN, JD_MAX); S.paused = true; updateTimeUI(); toast(T('t_limit', 'Reached the limit of the model (1800–2062)')); }
    }
    const pos = render(now);
    // orbit chimes: a planet rings when it crosses ecliptic longitude 0
    if (audio.on) {
      for (const id of [...PLANETS, 'pluto']) {
        const lon = pos[id].lon, pl = lastLon[id];
        if (pl !== undefined && !S.jumped && ((pl < 0 && lon >= 0 && lon - pl < 1) || (pl > 0 && lon <= 0 && pl - lon < 1))) audio.chime(id, id === S.sel ? 1.4 : 0.8);
        lastLon[id] = lon;
      }
    } else for (const id of PLANETS) lastLon[id] = pos[id].lon;
    S.jumped = false;
    hudT += frameDt;
    if (hudT > 0.16) { hudT = 0; updateHud(pos); }
    if (!$('#info').hidden) drawInfoOrb((now - T0) / 1000);
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------- language */
  function applyStatic() {
    const fa = lang === 'fa';
    $$('[data-i]').forEach(el => { if (el.dataset.en === undefined) el.dataset.en = el.textContent; const v = fa ? FA.ui[el.dataset.i] : undefined; el.textContent = v !== undefined ? v : el.dataset.en; });
    $$('[data-ih]').forEach(el => { if (el.dataset.en === undefined) el.dataset.en = el.innerHTML; const v = fa ? FA.ui[el.dataset.ih] : undefined; el.innerHTML = v !== undefined ? v : el.dataset.en; });
    $$('[data-i-title]').forEach(el => {
      if (el.dataset.enTitle === undefined) el.dataset.enTitle = el.title;
      const v = fa ? FA.ui[el.dataset.iTitle] : undefined; el.title = v !== undefined ? v : el.dataset.enTitle;
      if (el.hasAttribute('aria-label') && el.id !== 'playBtn') el.setAttribute('aria-label', el.title);
    });
  }
  function setLang(l, quiet) {
    lang = l === 'fa' ? 'fa' : 'en'; store.set(LANG_KEY, lang);
    const fa = lang === 'fa', root = document.documentElement;
    root.lang = fa ? 'fa-AF' : 'en'; root.dir = fa ? 'rtl' : 'ltr';
    document.title = fa ? FA.ui.docTitle : 'Orbital Observatory — Live Solar System';
    applyStatic(); buildList(); buildMoments();
    $('#langBtn').textContent = fa ? 'EN' : 'دری'; $('#langSplash').textContent = fa ? 'EN' : 'دری';
    $('#tScale').textContent = scaleLabel();
    updateTimeUI(); renderInfo();
    if (S.tour && S.tourId) $('#tourText').innerHTML = `<strong>${bname(byId[S.tourId])}</strong> — ${bf(byId[S.tourId], 'wow')}`;
    if (!$('#quizModal').hidden) renderQ();
    hudT = 1; layout();
    if (!quiet && audio.on) audio.tick(fa);
  }
  $('#langBtn').addEventListener('click', () => setLang(lang === 'fa' ? 'en' : 'fa'));
  $('#langSplash').addEventListener('click', () => setLang(lang === 'fa' ? 'en' : 'fa'));

  /* ------------------------------------------------------------- init */
  function init() {
    for (const b of BODIES) tex[b.id] = makeTexture(b.id);
    layout();
    // restore a shared view
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get('d')) { const m = h.get('d').match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}))?/); if (m) S.jd = clamp(O.dateToJD(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 12))), JD_MIN, JD_MAX); }
    if (h.get('r') !== null && !isNaN(+h.get('r'))) { S.rateIdx = clamp(+h.get('r'), 0, RATES.length - 1); }
    if (h.get('s') === 't') { S.scale = 'true'; $('#tScale').classList.remove('active'); S.zFit = S.half * 0.94 / fitRadius(); }
    if (h.get('t') === '0') { V.ttilt = 0; $('#tTilt').classList.remove('active'); }
    else $('#tTilt').classList.add('active');
    if (byId[h.get('b')]) S.sel = h.get('b');
    $('#rateRange').value = S.rateIdx; updateTimeUI();
    V.tzoom = V.zoom = S.zFit; V.tilt = V.ttilt;
    const savedLang = h.get('l') || store.get(LANG_KEY) || ((navigator.language || '').toLowerCase().startsWith('fa') ? 'fa' : 'en');
    setLang(savedLang, true);
    renderInfo(); $('#info').hidden = false;
    if (innerWidth <= 800) toggleInfo(true);
    layout(); fitView(); V.zoom = V.tzoom;
    $('#soundBtn').textContent = '♪̸';
    requestAnimationFrame(frame);
    window.__OO = { S, V, select, setJD, bodyPos, audio, setLang };
  }
  init();
})();
