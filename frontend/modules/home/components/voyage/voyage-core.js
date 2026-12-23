/**
 * Saarthi voyage core — framework-agnostic animated ocean + bulk carrier.
 * Extracted from voyage-engine.js by tools/build.js. No dependencies.
 *
 *   const voyage = createVoyage(canvasEl, { container: wrapperEl })
 *   voyage.setProgress(0.42)      // drive the voyage from state instead of scroll
 *   voyage.destroy()              // on unmount
 */

function createVoyage(canvas, options) {
  'use strict';
  options = options || {};
  if (!canvas) return null;
  var ctx = canvas.getContext('2d', { alpha: false });
  var REDUCE = options.reducedMotion !== undefined
    ? !!options.reducedMotion
    : window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var W = 0, H = 0, DPR = 1, HZ = 0, Q = 1, DPR_CAP = 1;   /* Q / DPR_CAP = adaptive quality */

  /* ---------------------------------------------------------------- utils */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
  function easeInOut(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  function rnd(i) { var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function parseCol(c) {
    if (typeof c !== 'string') return [255, 255, 255];
    if (c.charAt(0) === '#') {
      var h = c.slice(1);
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var n = parseInt(h, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    var m = c.match(/-?\d+(\.\d+)?/g);
    return m ? [+m[0], +m[1], +m[2]] : [255, 255, 255];
  }
  function mixC(a, b, t) {
    var A = parseCol(a), B = parseCol(b);
    return 'rgb(' + Math.round(lerp(A[0], B[0], t)) + ',' + Math.round(lerp(A[1], B[1], t)) + ',' + Math.round(lerp(A[2], B[2], t)) + ')';
  }
  function rgba(c, a) { var p = parseCol(c); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; }

  /* --------------------------------------------------- pre-rendered sprites
     Radial-gradient puffs and the star field are rasterised once, then blitted.
     Keeps per-frame gradient creation near zero.                            */
  function puffSprite(size, stops) {
    var c = document.createElement('canvas');
    c.width = c.height = size;
    var g = c.getContext('2d');
    var grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (var i = 0; i < stops.length; i++) grd.addColorStop(stops[i][0], stops[i][1]);
    g.fillStyle = grd; g.fillRect(0, 0, size, size);
    return c;
  }
  var PUFF = {
    white: puffSprite(128, [[0, 'rgba(255,255,255,.95)'], [0.45, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]),
    warm: puffSprite(128, [[0, 'rgba(255,228,196,.95)'], [0.45, 'rgba(255,206,150,.5)'], [1, 'rgba(255,206,150,0)']]),
    storm: puffSprite(128, [[0, 'rgba(146,163,178,.95)'], [0.45, 'rgba(120,138,154,.5)'], [1, 'rgba(120,138,154,0)']]),
    night: puffSprite(128, [[0, 'rgba(58,88,116,.95)'], [0.45, 'rgba(38,64,88,.5)'], [1, 'rgba(38,64,88,0)']]),
    smoke: puffSprite(96, [[0, 'rgba(120,132,142,.85)'], [0.55, 'rgba(96,108,118,.35)'], [1, 'rgba(96,108,118,0)']])
  };
  function cloudSprite() {
    if (S.night > 0.35) return PUFF.night;
    if (S.p > 0.56 && S.p < 0.86) return PUFF.storm;
    if (S.p > 0.26 && S.p < 0.68) return PUFF.warm;
    return PUFF.white;
  }

  var starLayer = null, starSpecs = [];
  function buildStarLayer() {
    if (starLayer === null) starLayer = document.createElement('canvas');
    starLayer.width = Math.max(1, Math.floor(W));
    starLayer.height = Math.max(1, Math.floor(HZ));
    var g = starLayer.getContext('2d');
    g.clearRect(0, 0, W, HZ);
    starSpecs.length = 0;
    var n = Math.round((W * HZ) / 7000 * Q);
    for (var i = 0; i < n; i++) {
      var x = rnd(i * 3.1) * W, y = rnd(i * 7.7) * HZ * 0.985;
      var r = 0.4 + rnd(i * 5.3) * 1.25;
      g.globalAlpha = 0.35 + rnd(i * 4.4) * 0.65;
      g.fillStyle = rnd(i * 6.1) > 0.82 ? '#dbeafe' : '#ffffff';
      g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
      if (r > 1.1) starSpecs.push({ x: x, y: y, r: r, tw: 0.7 + rnd(i * 2.9) * 2.2, ph: rnd(i * 9.1) * 6.28 });
    }
  }

  /* ------------------------------------------------------- palette stages */
  var KEYS = [
    { p: 0.00, zen: '#164a72', mid: '#68b0d4', hor: '#ffd8ac', sun: '#fff2d6', glow: '#ffab63',
      seaT: '#38879f', seaM: '#155a72', seaD: '#08293b', cloud: '#f4f9fd', star: 0.10, fog: 0.50, kontrast: 0.60 },
    { p: 0.14, zen: '#0f6ba6', mid: '#6cbde3', hor: '#dceffb', sun: '#fffdf0', glow: '#d6ecfa',
      seaT: '#2f9ac6', seaM: '#0e5877', seaD: '#063044', cloud: '#ffffff', star: 0.00, fog: 0.40, kontrast: 0.86 },
    { p: 0.34, zen: '#0b6fae', mid: '#83cbe8', hor: '#f0f9ff', sun: '#ffffff', glow: '#eaf7ff',
      seaT: '#3aa8d3', seaM: '#0f6486', seaD: '#07374e', cloud: '#ffffff', star: 0.00, fog: 0.26, kontrast: 1.00 },
    { p: 0.52, zen: '#2d6c94', mid: '#c99a67', hor: '#ffd190', sun: '#fff3d2', glow: '#ff9d4f',
      seaT: '#3f8095', seaM: '#124a60', seaD: '#062a3c', cloud: '#ffe7c9', star: 0.05, fog: 0.40, kontrast: 0.90 },
    { p: 0.68, zen: '#2a4155', mid: '#5f7688', hor: '#a3b6c4', sun: '#d3e2ec', glow: '#8aa3b5',
      seaT: '#2b5d74', seaM: '#0d3447', seaD: '#041c29', cloud: '#b6c6d3', star: 0.18, fog: 0.66, kontrast: 0.78 },
    { p: 0.86, zen: '#030f1d', mid: '#0a1e33', hor: '#153048', sun: '#e6eef7', glow: '#33526e',
      seaT: '#0d3a52', seaM: '#05202f', seaD: '#010a12', cloud: '#213749', star: 1.00, fog: 0.55, kontrast: 0.70 },
    { p: 1.00, zen: '#061726', mid: '#123049', hor: '#2d5370', sun: '#ffe6c4', glow: '#5d84a2',
      seaT: '#104058', seaM: '#062735', seaD: '#010c15', cloud: '#24455e', star: 0.85, fog: 0.50, kontrast: 0.72 }
  ];
  function paletteAt(p) {
    var i = 0;
    while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
    var a = KEYS[i], b = KEYS[i + 1], span = (b.p - a.p) || 1;
    var t = clamp((p - a.p) / span, 0, 1);
    return {
      zen: mixC(a.zen, b.zen, t), mid: mixC(a.mid, b.mid, t), hor: mixC(a.hor, b.hor, t),
      sun: mixC(a.sun, b.sun, t), glow: mixC(a.glow, b.glow, t),
      seaT: mixC(a.seaT, b.seaT, t), seaM: mixC(a.seaM, b.seaM, t), seaD: mixC(a.seaD, b.seaD, t),
      cloud: mixC(a.cloud, b.cloud, t),
      star: lerp(a.star, b.star, t), fog: lerp(a.fog, b.fog, t), kontrast: lerp(a.kontrast, b.kontrast, t)
    };
  }

  /* ----------------------------------------------------------- scene state */
  var S = { t: 0, dt: 0.016, p: 0, pRaw: 0, shipX: 0, k: 2.4, bandF: 0.24, sea: 0.3,
            mx: 0, my: 0, load: 22, night: 0, flash: 0, nextFlash: 6, bowFoam: 0 };
  var STATS = { renderMs: 0, samples: 0, fps: 0 };
  window.__voyageStats = STATS;
  var smoke = [];

  function metrics() {
    var el = options.container;
    if (el && el.clientWidth) return { w: el.clientWidth, h: el.clientHeight };
    return { w: window.innerWidth, h: window.innerHeight };
  }
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2) * DPR_CAP;
    var m = metrics();
    W = Math.max(1, m.w); H = Math.max(1, m.h);
    canvas.width = Math.floor(W * DPR); canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    HZ = H * (W < 780 ? 0.55 : 0.58);
    buildStarLayer();
    gcache = {};
    /* a canvas width/height assignment erases the bitmap; repaint in the same
       tick so no cleared (pale) frame is ever composited — kills the waterline
       flicker on open, on the auto-quality resize, and on route remounts */
    try { render(); } catch (e) {}
  }

  /* ------------------------------------------------------------ wave model */
  var LAYERS = [
    { f: 0.012, amp: 1.5, len: 300, spd: 0.60, a: 0.70, foam: 0.0 },
    { f: 0.075, amp: 3.4, len: 430, spd: 0.46, a: 0.86, foam: 0.7 },
    { f: 0.215, amp: 7.4, len: 580, spd: 0.34, a: 1.00, foam: 1.0 },
    { f: 0.420, amp: 12.0, len: 720, spd: 0.27, a: 1.00, foam: 1.0 },
    { f: 0.660, amp: 17.0, len: 880, spd: 0.21, a: 1.00, foam: 1.0 },
    { f: 1.000, amp: 25.0, len: 1120, spd: 0.15, a: 1.00, foam: 1.0 }
  ];
  function layerY(l) { return HZ + (H - HZ) * l.f; }
  function ampOf(l) { return l.amp * (0.55 + 1.05 * S.sea) * (0.6 + l.f); }
  function surfY(l, x, t) {
    var k = (Math.PI * 2) / l.len, ph = x * k + t * l.spd * 2.1;
    return layerY(l)
      - Math.sin(ph) * ampOf(l)
      - Math.sin(ph * 0.47 + t * 0.42) * ampOf(l) * 0.42
      - Math.sin(ph * 2.3 + t * 0.95) * ampOf(l) * 0.16;
  }
  function surfSlope(l, x, t) { return (surfY(l, x + 6, t) - surfY(l, x - 6, t)) / 12; }
  function shipLayer() {
    var pick = LAYERS[0];
    for (var i = 0; i < LAYERS.length; i++) { if (LAYERS[i].f <= S.bandF) pick = LAYERS[i]; }
    return pick;
  }

  /* ---------------------------------------------------------------- sky */
  function drawSky(pal) {
    var g = ctx.createLinearGradient(0, -H * 0.05, 0, HZ);
    g.addColorStop(0, pal.zen); g.addColorStop(0.58, pal.mid); g.addColorStop(1, pal.hor);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, HZ + 2);
    if (pal.star > 0.02) {
      ctx.globalAlpha = clamp(pal.star, 0, 1);
      ctx.drawImage(starLayer, 0, 0, W, HZ);
      for (var i = 0; i < starSpecs.length; i++) {
        var st = starSpecs[i];
        var a = pal.star * (0.25 + 0.75 * Math.abs(Math.sin(st.ph + S.t * st.tw * 0.5)));
        if (a < 0.08) continue;
        ctx.globalAlpha = a;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(st.x, st.y, st.r * 1.15, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  /* ------------------------------------------------------------ celestial */
  function bodies(p) {
    var sunH = Math.max(0.02, Math.sin(Math.PI * clamp((p + 0.10) / 0.80, 0, 1)));
    var moonH = Math.max(0.05, Math.sin(Math.PI * clamp((p - 0.70) / 0.62, 0, 1)));
    return {
      sunA: 1 - smoothstep(0.60, 0.70, p),
      moonA: smoothstep(0.64, 0.78, p),
      sunX: W * (0.78 - 0.30 * clamp(p / 0.7, 0, 1)),
      sunY: HZ - H * 0.30 * sunH,
      moonX: W * (0.26 + 0.52 * clamp((p - 0.7) / 0.3, 0, 1)),
      moonY: HZ - H * 0.26 * moonH
    };
  }
  function drawCelestial(pal, b) {
    var hb = ctx.createLinearGradient(0, HZ - H * 0.26, 0, HZ + 6);
    hb.addColorStop(0, 'rgba(255,255,255,0)');
    hb.addColorStop(1, pal.glow);
    ctx.globalAlpha = 0.34 * (0.35 + 0.9 * b.sunA);
    ctx.fillStyle = hb; ctx.fillRect(0, HZ - H * 0.26, W, H * 0.26 + 6);
    ctx.globalAlpha = 1;

    function disc(x, y, r, core, glow, glowA, ringA) {
      var g = ctx.createRadialGradient(x, y, 0, x, y, r * 7);
      g.addColorStop(0, rgba(glow, 0.9));
      g.addColorStop(0.18, rgba(glow, 0.45));
      g.addColorStop(1, rgba(glow, 0));
      ctx.globalAlpha = glowA; ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r * 7, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = core;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
      if (ringA > 0) {
        ctx.globalAlpha = ringA; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(x, y, r * 1.6, 0, 6.2832); ctx.stroke(); ctx.globalAlpha = 1;
      }
    }
    if (b.sunA > 0.01) {
      disc(b.sunX, b.sunY, H * 0.032, pal.sun, pal.glow, 0.5 * b.sunA, 0);
    }
    if (b.moonA > 0.01) {
      disc(b.moonX, b.moonY, H * 0.020, '#eef4fb', '#b4cde6', 0.36 * b.moonA, 0.16 * b.moonA);
      ctx.globalAlpha = b.moonA * 0.10; ctx.fillStyle = '#dbeafe';
      ctx.beginPath(); ctx.arc(b.moonX - 4, b.moonY - 3, H * 0.012, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  /* -------------------------------------------------------------- clouds */
  function drawClouds(pal) {
    var spr = cloudSprite();
    var n = W < 780 ? 6 : 9;
    for (var i = 0; i < n; i++) {
      var seed = i * 4.7;
      var speed = 5 + rnd(seed) * 14;
      var cx = ((rnd(seed + 1) * (W + 700) - 350) + S.t * speed + S.mx * 22);
      cx = (((cx % (W + 700)) + (W + 700)) % (W + 700)) - 350;
      var cy = HZ * (0.08 + rnd(seed + 2) * 0.62);
      var sc = 0.55 + rnd(seed + 3) * 1.6;
      var a = (0.30 + rnd(seed + 5) * 0.42) * (0.45 + 0.6 * pal.kontrast);
      for (var j = 0; j < 5; j++) {
        var ox = (rnd(seed + j * 3.3) - 0.5) * 240 * sc;
        var oy = (rnd(seed + j * 5.9) - 0.5) * 30 * sc - sc * 6;
        var r = (34 + rnd(seed + j * 2.1) * 52) * sc;
        ctx.globalAlpha = a * Math.max(0, 1 - Math.abs(ox) / (170 * sc));
        ctx.drawImage(spr, cx + ox - r, cy + oy - r, r * 2, r * 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------------------------------------------------------- port skyline */
  function drawPort(side, alpha, pal, t) {
    if (alpha <= 0.01) return;
    var dir = side === 'left' ? 1 : -1;
    var x0 = side === 'left' ? -40 : W + 40;
    var w = Math.min(W * 0.46, 640);
    ctx.save();
    ctx.translate(x0, HZ + 1.5);
    ctx.scale(dir * (w / 640), 1);
    ctx.globalAlpha = alpha;
    var ink = '#0b1b28';
    function gantry(gx, h) {
      ctx.fillStyle = ink;
      ctx.fillRect(gx, -h, 7, h);
      ctx.fillRect(gx + 46, -h, 6, h);
      ctx.fillRect(gx - 8, -h - 6, 74, 7);
      ctx.fillRect(gx - 34, -h - 20, 118, 6);
      ctx.fillRect(gx + 30, -h - 34, 10, 16);
      ctx.fillRect(gx - 30, -h - 20, 3, 22);
      ctx.fillRect(gx + 12, -h - 14, 5, 10);
      if (pal.star > 0.25) {
        ctx.fillStyle = 'rgba(255,206,120,' + (0.55 * alpha) + ')';
        ctx.fillRect(gx + 2, -h + 4, 4, 3); ctx.fillRect(gx + 48, -h + 12, 4, 3);
        ctx.fillRect(gx + 24, -h - 32, 5, 3);
      }
    }
    function shed(sx, sw, sh) {
      ctx.fillStyle = ink; ctx.fillRect(sx, -sh, sw, sh); ctx.fillRect(sx - 2, -sh - 3, sw + 4, 4);
    }
    function stack(sx, sw) {
      for (var r = 0; r < 3; r++) for (var c = 0; c < Math.floor(sw / 13); c++) {
        ctx.fillStyle = r % 2 ? 'rgba(11,27,40,.92)' : 'rgba(17,40,56,.96)';
        ctx.fillRect(sx + c * 13, -8 - r * 7, 12, 6.4);
      }
    }
    gantry(300, 54); gantry(220, 46); gantry(150, 40);
    shed(56, 62, 20); shed(16, 32, 15); stack(380, 120); stack(508, 92);
    for (var i = 0; i < 3; i++) { ctx.fillStyle = ink; ctx.fillRect(520 + i * 22, -34, 18, 34); ctx.fillRect(518 + i * 22, -38, 22, 5); }
    ctx.fillStyle = ink;
    ctx.beginPath(); ctx.moveTo(640, 0); ctx.lineTo(636, -30); ctx.lineTo(648, -30); ctx.lineTo(644, 0); ctx.closePath(); ctx.fill();
    ctx.fillRect(634, -34, 16, 5);
    if (pal.star > 0.3) {
      var sweep = t * 0.55;
      ctx.globalAlpha = alpha * 0.30 * pal.star;
      var gh = ctx.createLinearGradient(640, -32, 640 + Math.cos(sweep) * 200, -32 - Math.sin(sweep) * 90);
      gh.addColorStop(0, 'rgba(255,238,190,.95)'); gh.addColorStop(1, 'rgba(255,238,190,0)');
      ctx.fillStyle = gh;
      ctx.beginPath(); ctx.moveTo(642, -32);
      ctx.lineTo(642 + Math.cos(sweep) * 230, -32 - Math.sin(sweep) * 100);
      ctx.lineTo(642 + Math.cos(sweep + 0.13) * 230, -32 - Math.sin(sweep + 0.13) * 100);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(255,246,214,.95)'; ctx.fillRect(638.5, -33, 4, 3.4);
    }
    ctx.fillStyle = ink; ctx.fillRect(600, -78, 2.4, 78); ctx.fillRect(592, -60, 18, 2);
    if (pal.star > 0.25 && Math.sin(t * 2.2) > 0.2) {
      ctx.fillStyle = 'rgba(255,80,80,.95)';
      ctx.beginPath(); ctx.arc(601, -80, 2.6, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /* --------------------------------------------------------- far traffic */
  function drawFarShip(x, y, s, alpha, containers, t, flip) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 0.5 + x * 0.01) * 1.4);
    ctx.scale(flip ? -s : s, s);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#0d2130';
    ctx.beginPath();
    ctx.moveTo(-90, 0); ctx.lineTo(-90, 8); ctx.lineTo(84, 8);
    ctx.quadraticCurveTo(94, 8, 92, 0); ctx.lineTo(-88, 0); ctx.closePath(); ctx.fill();
    ctx.fillRect(62, -2.4, 18, 3);
    if (containers) {
      for (var c = 0; c < 6; c++) { ctx.fillStyle = c % 2 ? 'rgba(20,40,56,.95)' : 'rgba(28,52,70,.95)'; ctx.fillRect(-14 + c * 13, -3.6, 12, 4); }
    }
    ctx.fillStyle = '#0b1c29';
    ctx.fillRect(-84, -20, 30, 28);
    ctx.fillRect(-70, -30, 12, 10);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------- the water */
  var gcache = {};
  function seaGradient(l, pal, idx) {
    var key = idx + '|' + pal.seaT + pal.seaM + pal.seaD + '|' + Math.round(S.sea * 8) + '|' + Math.round(H);
    var hit = gcache[key];
    if (hit) return hit;
    var g = ctx.createLinearGradient(0, layerY(l) - 40, 0, H);
    var d = clamp(l.f * 1.25, 0, 1);
    g.addColorStop(0, mixC(pal.seaT, pal.seaM, clamp(l.f * 1.6, 0, 1) * 0.5));
    g.addColorStop(0.35, mixC(pal.seaM, pal.seaD, d * 0.6));
    g.addColorStop(1, mixC(pal.seaM, pal.seaD, clamp(d + 0.25, 0, 1)));
    if (Object.keys(gcache).length > 64) gcache = {};
    gcache[key] = g;
    return g;
  }
  var gcFrame = 0, hazeGrad = null, hazeKey = '';
  function drawLayer(l, pal, t, idx) {
    var step = W < 780 ? 40 : 30, x;
    ctx.beginPath();
    ctx.moveTo(-40, surfY(l, -40, t));
    for (x = -40 + step; x <= W + 40; x += step) ctx.lineTo(x, surfY(l, x, t));
    ctx.lineTo(W + 40, H + 20); ctx.lineTo(-40, H + 20); ctx.closePath();
    ctx.globalAlpha = l.a;
    ctx.fillStyle = seaGradient(l, pal, idx);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-40, surfY(l, -40, t) + 1);
    for (x = -40 + step; x <= W + 40; x += step) ctx.lineTo(x, surfY(l, x, t) + 1);
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.05 + 0.16 * pal.kontrast * (0.4 + l.f)) + ')';
    ctx.lineWidth = 1 + l.f * 1.4; ctx.stroke();
    ctx.globalAlpha = 1;

    if (l.foam <= 0 || pal.kontrast < 0.2) return;
    var n = Math.round(l.foam * (10 + l.f * 22) * Q);
    for (var i = 0; i < n; i++) {
      var fx = (((rnd(i * 3.7 + l.f * 100) * (W + 200)) + t * l.spd * 22) % (W + 200)) - 100;
      var sl = surfSlope(l, fx, t);
      if (sl > -0.02 && sl < 0.30) continue;
      var fy = surfY(l, fx, t);
      ctx.globalAlpha = l.foam * (0.18 + 0.5 * S.sea) * pal.kontrast * ((Math.sin(t * 1.6 + i) + 1) * 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(fx, fy + 1.5, 5 + rnd(i * 1.3) * 16 * (0.5 + l.f), 1 + l.f * 1.4, 0, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawSunPath(pal, b) {
    var src = b.sunA > b.moonA
      ? { x: b.sunX, a: b.sunA, c: '#fff3d2' }
      : { x: b.moonX, a: b.moonA, c: '#dfeaf7' };
    if (src.a < 0.05) return;
    var y0 = HZ + 4, len = (H - HZ) * 0.92, baseX = lerp(W * 0.5, src.x, 0.82);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 34; i++) {
      var f = i / 34;
      var y = y0 + f * len * (0.25 + 0.75 * f);
      var spread = 26 + f * 190;
      var a = src.a * 0.16 * (1 - f) * (0.45 + 0.55 * Math.sin(S.t * 2 + i * 1.6));
      if (a <= 0.005) continue;
      ctx.globalAlpha = a;
      ctx.fillStyle = src.c;
      ctx.beginPath();
      ctx.ellipse(baseX + Math.sin(S.t * 0.9 + i * 1.7) * spread * 0.55, y, spread, 2 + f * 3, 0, 0, 6.2832);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /* ----------------------------------------------------------- the vessel */
  var BOX_COLS = ['#b4530a', '#1d4ed8', '#15803d', '#0e7490', '#7f1d1d', '#a16207', '#334155'];
  function drawCargoShip(pal, k, bandY, xMid, slope) {
    var t = S.t;
    ctx.save();
    ctx.translate(xMid, bandY);

    ctx.save();
    ctx.globalAlpha = 0.20 * (1 - 0.45 * S.sea);
    ctx.fillStyle = '#04121d';
    ctx.beginPath();
    ctx.ellipse(0, 9, 92 * k * 0.5, 6 + 6 * S.sea, 0, 0, 6.2832);
    ctx.fill();
    ctx.restore();

    ctx.rotate(clamp(slope * 0.42, -0.07, 0.07));
    ctx.translate(0, -Math.sin(t * 1.15 + 1) * (1.6 + 4 * S.sea) - Math.sin(t * 0.53) * 1.2);
    ctx.scale(k * (1 + 0.012 * Math.sin(t * 0.47)), -k);   /* 1 unit = 1 metre, +y up */

    var hullDark = mixC('#122c3c', '#0a1a26', 1 - pal.kontrast * 0.7);
    var hullMid = mixC('#1b3f52', '#132a38', 1 - pal.kontrast * 0.5);
    var boot = mixC('#8f2b28', '#5c1f22', 1 - pal.kontrast * 0.4);
    var deck = mixC('#3a5c6e', '#26404f', 1 - pal.kontrast * 0.5);
    var steel = mixC('#5d7f92', '#2c4655', 1 - pal.kontrast * 0.55);

    /* hull */
    ctx.beginPath();
    ctx.moveTo(-90, 11.5); ctx.lineTo(82, 11.5);
    ctx.quadraticCurveTo(93.5, 11.5, 91.4, 5.5);
    ctx.quadraticCurveTo(90, 0.5, 89.6, -4.2);
    ctx.lineTo(-88, -4.2); ctx.quadraticCurveTo(-90, -4.2, -90, 11.5);
    ctx.closePath();
    ctx.fillStyle = hullDark; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = boot; ctx.fillRect(-95, -4.4, 200, 5.0);
    ctx.fillStyle = hullMid; ctx.fillRect(-95, 12.5, 200, 4.2);
    for (var i = 0; i < 5; i++) {
      ctx.globalAlpha = 0.05; ctx.fillStyle = i % 2 ? '#ffffff' : '#000000';
      ctx.fillRect(-95, 6 + i * 1.1, 200, 0.5);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.fillStyle = deck; ctx.fillRect(-90, 11.5, 172, 1.5);

    /* name + registry on the hull */
    ctx.save();
    ctx.scale(1, -1);
    ctx.textAlign = 'center';
    ctx.fillStyle = mixC('#e6f0f7', '#7d96a8', 1 - pal.kontrast);
    ctx.font = '700 5.6px ui-sans-serif, system-ui, sans-serif';
    if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '1.2px';
    ctx.fillText('SAARTHI', -18, -6.2);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = mixC('#dbeafe', '#6b8496', 1 - pal.kontrast);
    ctx.font = '400 2.5px ui-monospace, monospace';
    ctx.fillText('IMO 9 213 447  •  PARADIP', -18, -2.6);
    if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '0px';
    ctx.globalAlpha = 1;
    ctx.restore();

    /* bulwark rail */
    ctx.strokeStyle = mixC('#5b7d90', '#33505f', 1 - pal.kontrast * 0.6);
    ctx.lineWidth = 0.55;
    ctx.beginPath(); ctx.moveTo(-88, 13.4); ctx.lineTo(80, 13.4); ctx.stroke();
    if (k > 2.4) {
      ctx.lineWidth = 0.32; ctx.globalAlpha = 0.75;
      ctx.beginPath();
      for (var s = -86; s < 80; s += 7) { ctx.moveTo(s, 11.9); ctx.lineTo(s, 13.4); }
      ctx.stroke(); ctx.globalAlpha = 1;
    }

    /* hatch covers */
    for (var h = 0; h < 6; h++) {
      var hx = -44 + h * 15;
      var gh = ctx.createLinearGradient(0, 11.9, 0, 14.4);
      gh.addColorStop(0, mixC('#4d6f81', '#2b4553', 1 - pal.kontrast * 0.5));
      gh.addColorStop(1, mixC('#345368', '#1d3542', 1 - pal.kontrast * 0.5));
      ctx.fillStyle = gh;
      ctx.beginPath(); ctx.moveTo(hx, 11.9); ctx.lineTo(hx + 13.4, 11.9);
      ctx.lineTo(hx + 12.8, 14.3); ctx.lineTo(hx + 0.6, 14.3); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 0.3;
      ctx.beginPath(); ctx.moveTo(hx + 7, 11.9); ctx.lineTo(hx + 6.7, 14.3); ctx.stroke();
    }

    /* deck cranes */
    var craneX = [-50, -27, 52, 71];
    for (var c = 0; c < craneX.length; c++) {
      var cx = craneX[c], big = k > 2.5;
      ctx.fillStyle = steel;
      ctx.fillRect(cx, 14.2, 3.0, 3.4);
      ctx.fillRect(cx + 0.4, 17.6, 2.2, 7.4);
      ctx.save(); ctx.translate(cx + 1.5, 24.6); ctx.rotate(-0.62);
      ctx.fillRect(0, -0.9, 17, 1.9);
      if (big) ctx.fillRect(12, -1.6, 1.2, 1.4);
      ctx.restore();
      if (big) {
        ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 0.28;
        ctx.beginPath(); ctx.moveTo(cx + 14.5, 16.4); ctx.lineTo(cx + 14.5, 13.2); ctx.stroke();
      }
    }

    /* deck cargo — loaded out of Paradip, discharged into Vizag */
    for (var q = 0; q < 22; q++) {
      if (q >= S.load) continue;
      var row = q % 11, tier = Math.floor(q / 11);
      var bx = -44 + row * 9.4, by = 14.3 + tier * 2.9;
      ctx.fillStyle = mixC(BOX_COLS[(row * 3 + tier * 5) % BOX_COLS.length], '#0b1720', (1 - pal.kontrast) * 0.45);
      ctx.fillRect(bx, by, 9.0, 2.7);
      ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.fillRect(bx, by + 2.35, 9.0, 0.35);
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 0.18;
      ctx.beginPath(); ctx.moveTo(bx + 4.5, by); ctx.lineTo(bx + 4.5, by + 2.7); ctx.stroke();
    }

    /* accommodation block + funnel */
    var gAcc = ctx.createLinearGradient(0, 11.5, 0, 24.4);
    gAcc.addColorStop(0, mixC('#d8e6ee', '#233a48', 1 - pal.kontrast));
    gAcc.addColorStop(1, mixC('#eef6fb', '#2c4553', 1 - pal.kontrast));
    ctx.fillStyle = gAcc;
    ctx.fillRect(-86, 11.5, 34, 6.6);
    ctx.fillRect(-84.5, 18.1, 31, 3.6);
    ctx.fillRect(-83, 21.7, 27, 2.7);
    ctx.fillRect(-87.5, 24.4, 36, 0.9);
    ctx.fillStyle = mixC('#5f7f91', '#1d3341', 1 - pal.kontrast * 0.5);
    ctx.fillRect(-86, 11.5, 34, 0.8);
    var lit = S.night > 0.25;
    for (var wi = 0; wi < 8; wi++) {
      var on = lit && rnd(wi * 4.4) > 0.28;
      ctx.fillStyle = on ? 'rgba(255,214,140,.95)' : mixC('#1d3b4d', '#0d1e28', 1 - pal.kontrast * 0.4);
      ctx.fillRect(-81.5 + wi * 3.2, 18.6, 2.4, 1.5);
    }
    for (var wj = 0; wj < 6; wj++) {
      var on2 = lit && rnd(wj * 7.7) > 0.45;
      ctx.fillStyle = on2 ? 'rgba(255,214,140,.9)' : mixC('#20414f', '#101f2a', 1 - pal.kontrast * 0.4);
      ctx.fillRect(-80 + wj * 4.1, 22.5, 2.8, 1.3);
    }
    ctx.fillStyle = mixC('#1d3b4d', '#0f2431', 1 - pal.kontrast * 0.6);
    ctx.beginPath();
    ctx.moveTo(-74, 25.3); ctx.lineTo(-64.5, 25.3); ctx.lineTo(-66, 33.6); ctx.lineTo(-72.6, 33.6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = mixC('#0e7490', '#0a5364', 1 - pal.kontrast * 0.4);
    ctx.fillRect(-73.2, 28.6, 9.9, 2.6);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.fillRect(-70.6, 29.1, 1.6, 1.6);
    ctx.fillStyle = mixC('#25404f', '#14262f', 1 - pal.kontrast * 0.5);
    ctx.fillRect(-73.0, 33.4, 11.4, 1.0);
    ctx.fillStyle = 'rgba(20,30,38,.85)';
    ctx.beginPath(); ctx.ellipse(-67.6, 34.4, 1.9, 0.7, 0, 0, 6.2832); ctx.fill();

    /* mast, radar, nav lights */
    ctx.strokeStyle = mixC('#6d8ea0', '#2d4a59', 1 - pal.kontrast * 0.6);
    ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(-60, 25.3); ctx.lineTo(-60.6, 32.2); ctx.stroke();
    ctx.lineWidth = 0.42;
    ctx.beginPath(); ctx.moveTo(-64, 30.2); ctx.lineTo(-56, 30.2); ctx.stroke();
    var rw = 2.9 * Math.abs(Math.cos(t * 1.5));
    ctx.lineWidth = 0.55;
    ctx.beginPath(); ctx.moveTo(-60.6 - rw, 32.4); ctx.lineTo(-60.6 + rw, 32.4); ctx.stroke();
    if (k > 2.6) {
      ctx.lineWidth = 0.3;
      ctx.beginPath(); ctx.moveTo(-60.6, 32.2); ctx.lineTo(-60.6, 34.4); ctx.stroke();
    }

    if (S.night > 0.05) {
      var glow = function (gx, gy, r, col, a) {
        var g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
        g.addColorStop(0, rgba(col, 0.95)); g.addColorStop(1, rgba(col, 0));
        ctx.globalAlpha = a * S.night; ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(gx, gy, r, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
      };
      glow(-60.6, 34.6, 6.5, '#fff6d6', 0.75);
      glow(85.5, 12.8, 4.6, '#5aff8c', 0.70);
      glow(-89.5, 12.8, 4.6, '#ff5050', 0.70);
      glow(-88.6, 16.2, 4.4, '#fff0cd', 0.60);
      glow(-66, 19.4, 14, '#ffce8c', 0.30);
      glow(20, 15.2, 18, '#ffce8c', 0.26);
      ctx.fillStyle = 'rgba(255,226,170,' + (0.45 * S.night) + ')';
      ctx.fillRect(-84, 17.6, 30, 0.32);
      ctx.fillRect(-44, 13.5, 90, 0.28);
    }
    ctx.restore();
  }

  /* --------------------------------------------------- stern wake + smoke */
  function drawWake(pal, k, bandY, xMid) {
    var t = S.t;
    var sternX = xMid - 90 * k;
    var len = Math.min(W * 0.55, 520 + k * 40);
    var y = bandY + 3;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var a = 0.14 * (0.5 + 0.6 * S.sea);
    var g = ctx.createLinearGradient(sternX, y, sternX - len, y + 26);
    g.addColorStop(0, 'rgba(255,255,255,' + a + ')');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(sternX, y - 3);
    ctx.quadraticCurveTo(sternX - len * 0.4, y + 2, sternX - len, y + 20);
    ctx.lineTo(sternX - len, y + 34);
    ctx.quadraticCurveTo(sternX - len * 0.4, y + 14, sternX, y + 7);
    ctx.closePath(); ctx.fill();
    for (var i = 0; i < 30; i++) {
      var f = (rnd(i * 2.3) + t * 0.06) % 1;
      ctx.globalAlpha = (0.26 * (1 - f)) * (0.4 + 0.7 * S.sea) * pal.kontrast;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(sternX - f * len, y + 1 + f * 22 + Math.sin(t * 1.2 + i) * 1.2, 3 + rnd(i * 5.1) * 10, 0.8, 0, 0, 6.2832); ctx.fill();
    }
    for (var j = 0; j < 20; j++) {
      var ph = (t * (0.5 + rnd(j) * 0.7) + rnd(j * 3.3)) % 1;
      ctx.globalAlpha = (1 - ph) * 0.36 * (0.4 + S.sea);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(sternX - 3 - ph * 12, y + Math.sin(j * 2.1) * 3 + ph * 4, (2 + ph * 13) * 0.42, 0, 6.2832); ctx.fill();
    }
    /* bow wave */
    var bowX = xMid + 90 * k;
    ctx.globalAlpha = (0.22 + 0.4 * S.sea) * pal.kontrast;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(bowX - 6 * k, y + 1 + Math.sin(t * 1.3) * 1.4, 16 * k * 0.5, 2.4 + S.sea * 2.4, 0, 0, 6.2832);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  function emitSmoke(k, bandY, xMid) {
    var fx = xMid - 67.6 * k;
    var fy = bandY - 34.4 * k;
    var n = Math.max(1, Math.round((5.5 + 8 * S.sea) * S.dt * Q));
    for (var i = 0; i < n; i++) {
      if (smoke.length > 46) break;
      smoke.push({
        x: fx + (rnd(S.t * 13 + i) - 0.5) * 3 * k,
        y: fy,
        vx: (-0.22 - rnd(S.t * 7 + i) * 0.35 - S.sea * 0.2) * (0.7 + k * 0.16),
        vy: (-0.30 - rnd(S.t * 3 + i) * 0.35) * (0.7 + k * 0.16),
        r: 2 + k * 0.7, grow: 0.20 + rnd(S.t + i) * 0.22, life: 0, max: 3.6 + rnd(S.t * 5 + i) * 2.6
      });
    }
  }
  function drawSmoke(pal) {
    for (var i = smoke.length - 1; i >= 0; i--) {
      var s = smoke[i];
      s.x += s.vx; s.y += s.vy; s.r += s.grow * 0.35; s.life += S.dt; s.vy -= 0.0016;
      var f = s.life / s.max;
      if (f >= 1) { smoke.splice(i, 1); continue; }
      ctx.globalAlpha = (1 - f) * (1 - f) * 0.34 * (0.45 + pal.kontrast * 0.7);
      ctx.drawImage(PUFF.smoke, s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
    }
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------- birds and buoys */
  function drawGulls(pal) {
    var a = (1 - S.night) * 0.8 * pal.kontrast;
    if (a < 0.06) return;
    var n = W < 780 ? 3 : 5;
    for (var i = 0; i < n; i++) {
      var sp = 12 + rnd(i * 3.3) * 22;
      var gx = ((rnd(i * 7.1) * (W + 400) + S.t * sp) % (W + 400)) - 200;
      var gy = HZ - H * (0.20 + rnd(i * 5.5) * 0.22) + Math.sin(S.t * 0.7 + i) * 9;
      var s = 0.7 + rnd(i * 2.7) * 0.7;
      var fl = Math.sin(S.t * (5 + i * 0.7) + i) * 0.5 + 0.5;
      ctx.globalAlpha = a * 0.65;
      ctx.strokeStyle = mixC('#3c5566', '#dbeafe', S.night * 0.7);
      ctx.lineWidth = 1.1 * s;
      ctx.beginPath();
      ctx.moveTo(gx - 7 * s, gy + fl * 5 * s);
      ctx.quadraticCurveTo(gx - 3 * s, gy - 2 * s, gx, gy);
      ctx.quadraticCurveTo(gx + 3 * s, gy - 2 * s, gx + 7 * s, gy + fl * 5 * s);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function drawBuoys() {
    for (var i = 0; i < 4; i++) {
      var sp = 26 + rnd(i * 4.1) * 46;
      var x = W + 260 - ((S.t * sp + rnd(i * 9.3) * W * 2) % (W + 520));
      var f = 0.62 + rnd(i * 2.2) * 0.34;
      var y = HZ + (H - HZ) * f + Math.sin(S.t * 1.3 + i) * 4;
      var s = 0.5 + f * 1.5;
      var col = i % 2 ? '#c0392b' : '#1f8a5f';
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      ctx.rotate(Math.sin(S.t * 1.1 + x * 0.01) * 0.10);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(-9, 10); ctx.lineTo(9, 10); ctx.lineTo(6, -8); ctx.lineTo(-6, -8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-6, -8, 12, 2.2);
      ctx.fillStyle = '#22323d'; ctx.fillRect(-1.4, -18, 2.8, 10);
      if (S.night > 0.2 && Math.sin(S.t * 3 + x) > 0) {
        var g = ctx.createRadialGradient(0, -20, 0, 0, -20, 16);
        g.addColorStop(0, rgba(col, 0.9)); g.addColorStop(1, rgba(col, 0));
        ctx.globalAlpha = 0.7 * S.night; ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, -20, 16, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
  }

  /* -------------------------------------------------------------- weather */
  function drawRain() {
    var a = smoothstep(0.50, 0.64, S.p) * (1 - smoothstep(0.80, 0.90, S.p));
    if (a < 0.02) return;
    ctx.save();
    ctx.strokeStyle = '#e9f4fc';
    ctx.lineWidth = 1;
    var n = Math.round(170 * Q);
    for (var i = 0; i < n; i++) {
      var sp = 620 + rnd(i * 3.1) * 900;
      var x = ((rnd(i * 5.7) * (W + 400) + S.t * sp * 0.18) % (W + 400)) - 200;
      var y = ((rnd(i * 8.9) * H + S.t * sp) % (H + 200)) - 100;
      var len = 22 + rnd(i * 2.3) * 42;
      ctx.globalAlpha = a * (0.08 + rnd(i * 6.1) * 0.22);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - len * 0.34, y + len); ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  function drawSpray(pal) {
    if (S.sea < 0.4) return;
    var n = Math.round(50 * Q);
    for (var i = 0; i < n; i++) {
      var ph = (S.t * (0.25 + rnd(i) * 0.5) + rnd(i * 3.7)) % 1;
      var f = 0.30 + rnd(i * 5.3) * 0.68;
      var x = (rnd(i * 9.1) * W + S.t * 40 * (0.4 + f)) % W;
      var y = HZ + (H - HZ) * f - ph * 26 * S.sea;
      ctx.globalAlpha = (1 - ph) * 0.15 * S.sea * pal.kontrast;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x, y, 0.9 + rnd(i * 1.7) * 2.2, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawFlash() {
    if (S.flash <= 0) return;
    ctx.globalAlpha = S.flash * 0.45;
    ctx.fillStyle = '#eaf4ff';
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  /* --------------------------------------------------------------- render */
  function render() {
    var pal = paletteAt(S.p), b = bodies(S.p), t = S.t, i;

    drawSky(pal);
    drawClouds(pal);
    drawCelestial(pal, b);

    var hz;
    /* horizon haze ONLY while cargo is being worked — loading at the berth
       (p 0→0.14) and discharge on arrival (p 0.86→1). The open sea stays clear. */
    var cargoAct = clamp((1 - smoothstep(0.02, 0.14, S.p)) + smoothstep(0.86, 0.98, S.p), 0, 1);
    if (cargoAct > 0.01) {
      hz = ctx.createLinearGradient(0, HZ - 26, 0, HZ + 12);
      hz.addColorStop(0, 'rgba(255,255,255,0)');
      hz.addColorStop(0.55, 'rgba(255,255,255,' + (0.30 * pal.fog * cargoAct).toFixed(4) + ')');
      hz.addColorStop(1, 'rgba(255,255,255,' + (0.10 * pal.fog * cargoAct).toFixed(4) + ')');
      ctx.fillStyle = hz; ctx.fillRect(0, HZ - 26, W, 40);
    }

    drawPort('left', (1 - smoothstep(0.06, 0.26, S.p)) * 0.85, pal, t);
    drawPort('right', smoothstep(0.74, 0.94, S.p) * 0.9, pal, t);
    drawFarShip(W * 0.62 + Math.sin(t * 0.02) * W * 0.10, HZ - 2, 0.30, 0.40 * (1 - smoothstep(0.30, 0.50, S.p)), true, t, false);
    drawFarShip(W * 0.26, HZ - 1, 0.26, 0.34 * (1 - smoothstep(0.12, 0.34, S.p)), false, t, true);

    for (i = 0; i < LAYERS.length; i++) {
      if (LAYERS[i].f > S.bandF - 0.01) break;
      drawLayer(LAYERS[i], pal, t, i);
    }
    drawSunPath(pal, b);

    var sl = shipLayer();
    var slope = surfSlope(sl, S.shipX, t);
    var bandY = HZ + (H - HZ) * S.bandF;
    drawWake(pal, S.k, bandY, S.shipX);
    drawCargoShip(pal, S.k, bandY, S.shipX, slope);
    emitSmoke(S.k, bandY, S.shipX);
    drawSmoke(pal);

    for (; i < LAYERS.length; i++) drawLayer(LAYERS[i], pal, t, i);

    drawBuoys();
    drawGulls(pal);
    drawSpray(pal);
    drawRain();
    drawFlash();
  }

  /* ----------------------------------------------------------- main loop */
  var last = 0, frameAcc = 0, frameCount = 0, tuned = false, externalProgress = null, mountTime = Date.now();
  function scrollProgress() {
    /* priority: explicit setProgress() > options.getProgress() > options.scrollTarget > document */
    if (externalProgress !== null) return externalProgress;
    if (typeof options.getProgress === 'function') return clamp(options.getProgress(), 0, 1);
    var el = options.scrollTarget;
    if (el) {
      var emax = el.offsetHeight - window.innerHeight;
      if (emax <= 0) return 0;
      return clamp(((window.scrollY || 0) - el.offsetTop) / emax, 0, 1);
    }
    var de = document.documentElement;
    var max = de.scrollHeight - window.innerHeight;
    // Robust: if content not yet measured (dashboard->home navigation, scrollHeight small) or just mounted (<1.2s), force 0 to keep ship visible at hero
    if (max <= 10) return 0;
    if (Date.now() - mountTime < 1200 && de.scrollHeight < window.innerHeight * 1.5) return 0;
    var y = window.scrollY || de.scrollTop || 0;
    // If y is huge but max is tiny (preserved scroll from dashboard), clamp to 0 at top
    if (y > max && y < 500) return clamp(y / max, 0, 1);
    if (y > max && max < 500) return 0;
    return clamp(y / max, 0, 1);
  }
  function updateState(dt) {
    S.dt = dt;
    S.pRaw = scrollProgress();
    S.p = lerp(S.p, S.pRaw, REDUCE ? 1 : 1 - Math.pow(0.0012, dt));
    S.t = REDUCE ? 12 : S.t + dt;

    var p = S.p;
    var monsoon = Math.exp(-Math.pow((p - 0.68) / 0.16, 2));
    S.sea = lerp(0.18 + 0.92 * monsoon, 0.34, smoothstep(0.86, 1, p));
    S.night = smoothstep(0.72, 0.90, p);

    /* the vessel: cast off, hold station through the content sections, run south */
    S.shipX = trackPos(p) * W;
    var near = smoothstep(0.015, 0.30, p) * (1 - smoothstep(0.72, 0.97, p));
    var kMul = clamp(W / 1180, 0.42, 1);          /* narrower frame: smaller vessel */
    S.k = lerp(1.7, 3.0, near * near * (3 - 2 * near)) * kMul;
    S.bandF = lerp(0.19, 0.55, near);
    /* cargo: loading until sailing, fully loaded at sea, discharged on arrival */
    S.load = Math.round(22 * lerp(0.45, 1, smoothstep(0, 0.12, p)) * (1 - smoothstep(0.90, 1, p)));

    if (!REDUCE) {
      S.nextFlash -= dt;
      if (S.nextFlash <= 0 && p > 0.55 && p < 0.82) { S.flash = 0.75; S.nextFlash = 5 + Math.random() * 9; }
      S.flash = Math.max(0, S.flash - dt * 1.7);
    }
  }
  /* scroll → horizontal station, keyed so the ship is on screen through the
     middle of the page rather than sliding past during the first section */
  var TRACK = [[0.00, 0.32], [0.13, 0.38], [0.30, 0.44], [0.55, 0.52], [0.78, 0.80], [1.00, 1.28]];
  var TRACK_NARROW = [[0.00, 0.42], [0.13, 0.46], [0.30, 0.50], [0.55, 0.58], [0.78, 0.84], [1.00, 1.30]];
  function trackPos(p) {
    var T = W < 900 ? TRACK_NARROW : TRACK;
    for (var i = 0; i < T.length - 1; i++) {
      var a = T[i], b = T[i + 1];
      if (p <= b[0] || i === T.length - 2) {
        var t = clamp((p - a[0]) / ((b[0] - a[0]) || 1), 0, 1);
        return lerp(a[1], b[1], t * t * (3 - 2 * t));
      }
    }
    return T[T.length - 1][1];
  }

  function tune(dt) {
    frameAcc += dt; frameCount++;
    if (tuned || frameCount < 90 || W < 2 || H < 2) return;
    tuned = true;
    var avg = frameAcc / frameCount;
    if (avg > 0.022) {                     /* under ~45fps: trim procedural detail */
      Q = 0.5;
      if (avg > 0.030) {
        Q = 0.3;
        DPR_CAP = 0.75;                     /* still fill-rate bound: back off resolution */
        resize();
      }
    }
  }
  function frame(now) {
    // Pause when tab hidden or canvas not in DOM to save CPU - major perf fix
    if (document.hidden || !document.body.contains(canvas)) {
      rafId = requestAnimationFrame(frame);
      return;
    }
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    updateState(dt);
    var t0 = performance.now();
    render();
    STATS.renderMs += performance.now() - t0; STATS.samples++;
    STATS.fps = dt > 0 ? 1 / dt : 0;
    tune(dt);
    rafId = requestAnimationFrame(frame);
  }

  function onPointer(e) {
    var m = metrics();
    S.mx = (e.clientX / Math.max(1, m.w) - 0.5) * 2;
    S.my = (e.clientY / Math.max(1, m.h) - 0.5) * 2;
  }
  var rafId = 0, onScroll = null;
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', onPointer, { passive: true });
  resize();

  if (REDUCE) {
    updateState(1); render();
    onScroll = function () { updateState(1); render(); };
    window.addEventListener('scroll', onScroll, { passive: true });
  } else {
    rafId = requestAnimationFrame(frame);
  }

  /* public surface — enough to drive the scene from any framework */
  return {
    destroy: function () {
      if (rafId) cancelAnimationFrame(rafId);
      if (onScroll) window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      canvas.width = canvas.height = 0;
    },
    resize: resize,
    stats: STATS,
    state: S,
    /** drive the voyage from a prop/state value instead of page scroll */
    setProgress: function (v) { externalProgress = (v === null || v === undefined) ? null : clamp(v, 0, 1); },
    getProgress: function () { return S.p; },
    palette: function () { return paletteAt(S.p); }
  };
}

export { createVoyage };
export default createVoyage;
