/*!
 * NH Unified Chamber Icon Engine — master renderer (v3.0.0)
 *
 *   window.NHIconEngine.renderIcon(ctx, size, opts)
 *
 * Draws any NH Portal / Tool / Core Area / Tier / Kit icon into the square (0,0)-(size,size)
 * of a 2D canvas context. Honours the current transform of `ctx`.
 *
 * opts
 *   t            number in [0,1)   position in the seamless 6 s loop (default 0)
 *   mode         'default' | 'dark' | 'light-dark-mark' | 'dark-dark-mark' | 'clear' | 'tinted'
 *                | 'bg-only' | 'bg-dark-only' | 'fg-only' | 'fg-dark-only'
 *                | 'adaptive-bg' | 'adaptive-fg' | 'monochrome' | 'maskable'   (default 'default')
 *   emblem       string            key from EMBLEM_DEFS (default 'nh')
 *   atmosphere   string            key from ATMOSPHERES (default 'prismatic-master'; null = neutral v2 smoke)
 *   checklist    boolean           compose emblem in upper hero zone + sculpted 2-row checklist (default false)
 *   clipSquircle boolean           clip to the iOS continuous-corner shape (default false)
 *   ss           1 | 2 | 4         internal supersampling factor (default 1)
 *   tint         css colour        tint for mode 'tinted' (default '#8FC2FF')
 *   particles    number            star density multiplier (default 1, 0 = none)
 *   spin         integer           drift cycles of the stars per loop (default 1, 0 = still)
 *   chamberScale number            half-width of the glass chamber as a fraction of size
 *
 * v3.0.0 (Apple Identity + HIG Unified Chamber Family):
 *   - Preserves pixel-exact v2.0.0/v2.1.0 flagship NH Portal master icon (prismatic Saturn rim + smoked glass).
 *   - Adds 25 zero-collision optical chamber atmospheres (12 active Tools + 8 Core Areas + 4 Tiers + Master).
 *   - Master NH Portal exclusively owns the prismatic rainbow Saturn rim; each Tool, Area & Tier carries
 *     its own luminous hue-matched optical Saturn rim + subtle micro-stars + matching dark-plate spill.
 *   - Adds complete sculpted closed-contour 240x240 emblems for every Wave 1 Tool, Core Area & Tier
 *     (plus all 14 NH Studio kit emblems), all shaded through the exact machined satin-silver bevel pipeline.
 */
(function (root) {
  'use strict';

  var TAU = Math.PI * 2;
  var LOOP_SECONDS = 6;

  // Nick Haasmann's official NH monogram (fitted to official 2000 px PNGs).
  var NH_W = 289.09, NH_H = 303.03;
  var NH_PATH =
    'M4.1,105.96H24.9A4.1,4.1 0 0 1 29,110.06V195.62A4.1,4.1 0 0 1 24.9,199.72H4.1A4.1,4.1 0 0 1 0,195.62V110.06A4.1,4.1 0 0 1 4.1,105.96Z' +
    'M56.1,53.59H80.42A4.1,4.1 0 0 1 84.45,56.9L104.08,156.61V4.1A4.1,4.1 0 0 1 108.18,0H128.98A4.1,4.1 0 0 1 133.08,4.1V298.93A4.1,4.1 0 0 1 128.98,303.03H108.18A4.1,4.1 0 0 1 104.08,298.93V298.51L85.02,185.7L81,166.1V247.05A4.1,4.1 0 0 1 76.9,251.15H56.1A4.1,4.1 0 0 1 52,247.05V57.69A4.1,4.1 0 0 1 56.1,53.59Z' +
    'M160.2,0H181A4.1,4.1 0 0 1 185.1,4.1V162.24L208.1,121.76V57.69A4.1,4.1 0 0 1 212.2,53.59H233A4.1,4.1 0 0 1 237.1,57.69V247.05A4.1,4.1 0 0 1 233,251.15H212.2A4.1,4.1 0 0 1 208.1,247.05V168.5L185.1,209.02V298.93A4.1,4.1 0 0 1 181,303.03H160.2A4.1,4.1 0 0 1 156.1,298.93V4.1A4.1,4.1 0 0 1 160.2,0Z' +
    'M264.19,105.96H284.99A4.1,4.1 0 0 1 289.09,110.06V195.62A4.1,4.1 0 0 1 284.99,199.72H264.19A4.1,4.1 0 0 1 260.09,195.62V110.06A4.1,4.1 0 0 1 264.19,105.96Z';
  var NH_REACH = 156.0;

  // iOS continuous-corner icon shape on a 1024 grid.
  var IOS_SQUIRCLE =
    'M350.2,0L673.8,0C774.7,0 825.1,0 879.3,17.2C938.6,38.7 985.3,85.4 1006.8,144.7C1024,198.9 1024,249.3 1024,350.2' +
    'L1024,673.8C1024,774.7 1024,825.1 1006.8,879.3C985.3,938.6 938.6,985.3 879.3,1006.8C825.1,1024 774.7,1024 673.8,1024' +
    'L350.2,1024C249.3,1024 198.9,1024 144.7,1006.8C85.4,985.3 38.7,938.6 17.2,879.3C0,825.1 0,774.7 0,673.8' +
    'L0,350.2C0,249.3 0,198.9 17.2,144.7C38.7,85.4 85.4,38.7 144.7,17.2C198.9,0 249.3,0 350.2,0Z';

  /* ------------------------------------------------------------------ */
  /* mode table                                                          */
  /* ------------------------------------------------------------------ */
  var CHAMBER = 0.372;
  var MODES = {
    'default':         { tile: 'light', ch: CHAMBER, bars: true,  bg: true,  look: 'smoke',     mark: 'light', halo: 'soft' },
    'dark':            { tile: 'dark',  ch: CHAMBER, bars: true,  bg: true,  look: 'smokeDark', mark: 'light', halo: 'soft' },
    'light-dark-mark': { tile: 'light', ch: CHAMBER, bars: true,  bg: true,  look: 'platinum',  mark: 'dark',  halo: 'soft' },
    'dark-dark-mark':  { tile: 'dark',  ch: CHAMBER, bars: true,  bg: true,  look: 'graphite',  mark: 'dark',  halo: 'crisp' },
    'clear':           { tile: 'light', ch: CHAMBER, bars: true,  bg: true,  look: 'smoke',     mark: 'light', halo: 'soft', post: 'clear' },
    'tinted':          { tile: 'dark',  ch: CHAMBER, bars: true,  bg: true,  look: 'smokeDark', mark: 'light', halo: 'soft', post: 'tinted' },
    'bg-only':         { tile: 'light', ch: CHAMBER, bars: false, bg: true,  look: 'smoke' },
    'bg-dark-only':    { tile: 'dark',  ch: CHAMBER, bars: false, bg: true,  look: 'smokeDark' },
    'fg-only':         { tile: 'light', ch: CHAMBER, bars: true,  bg: false, mark: 'light', halo: 'soft' },
    'fg-dark-only':    { tile: 'light', ch: CHAMBER, bars: true,  bg: false, mark: 'dark',  halo: 'crisp' },
    'adaptive-bg':     { tile: 'light', ch: 0.226,   bars: false, bg: true,  look: 'smoke' },
    'adaptive-fg':     { tile: 'light', ch: 0.226,   bars: true,  bg: false, mark: 'light', halo: 'soft' },
    'monochrome':      { tile: 'none',  ch: 0.272,   bars: false, bg: false, flat: true },
    'maskable':        { tile: 'light', ch: 0.292,   bars: true,  bg: true,  look: 'smoke',     mark: 'light', halo: 'soft' }
  };
  var MARK_REACH = 0.716;

  /* ------------------------------------------------------------------ */
  /* helpers                                                             */
  /* ------------------------------------------------------------------ */
  function makeCanvas(w, h) {
    var c;
    if (typeof document !== 'undefined' && document.createElement) {
      c = document.createElement('canvas');
      c.width = w; c.height = h;
    } else {
      c = new OffscreenCanvas(w, h);
    }
    return c;
  }
  function ctx2d(c, opts) { return c.getContext('2d', opts || undefined); }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(a, b, v) { var q = clamp01((v - a) / (b - a)); return q * q * (3 - 2 * q); }
  function hash2(i, j) {
    var n = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    n ^= n >>> 16;
    return (n & 1023) / 1023;
  }
  function parseColor(css) {
    var m = /^#([0-9a-f]{6})$/i.exec(css || '');
    if (!m) return [143, 194, 255];
    var n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function hex01(hex) {
    var c = parseColor(hex);
    return [c[0] / 255, c[1] / 255, c[2] / 255];
  }
  function hexRgbStr(hex) {
    var c = parseColor(hex);
    return c[0] + ',' + c[1] + ',' + c[2];
  }
  var _nhPath = null;
  function nhPath() { return _nhPath || (_nhPath = new Path2D(NH_PATH)); }

  /* ------------------------------------------------------------------ */
  /* sculpted vector path primitives (240x240 grid, closed contours)     */
  /* ------------------------------------------------------------------ */
  function f2(n) { return n.toFixed(2); }

  function circlePath(cx, cy, r) {
    return 'M' + f2(cx + r) + ',' + f2(cy) +
      'A' + f2(r) + ',' + f2(r) + ' 0 1 0 ' + f2(cx - r) + ',' + f2(cy) +
      'A' + f2(r) + ',' + f2(r) + ' 0 1 0 ' + f2(cx + r) + ',' + f2(cy) + 'Z';
  }
  function ringPath(cx, cy, rOut, rIn) {
    return circlePath(cx, cy, rOut) + circlePath(cx, cy, rIn);
  }
  function rrectPath(x, y, w, h, rx) {
    var r = Math.min(rx, w / 2, h / 2);
    return 'M' + f2(x + r) + ',' + f2(y) +
      'H' + f2(x + w - r) + 'A' + f2(r) + ',' + f2(r) + ' 0 0 1 ' + f2(x + w) + ',' + f2(y + r) +
      'V' + f2(y + h - r) + 'A' + f2(r) + ',' + f2(r) + ' 0 0 1 ' + f2(x + w - r) + ',' + f2(y + h) +
      'H' + f2(x + r) + 'A' + f2(r) + ',' + f2(r) + ' 0 0 1 ' + f2(x) + ',' + f2(y + h - r) +
      'V' + f2(y + r) + 'A' + f2(r) + ',' + f2(r) + ' 0 0 1 ' + f2(x + r) + ',' + f2(y) + 'Z';
  }
  function capsulePath(x1, y1, x2, y2, halfW) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 0.01) return circlePath(x1, y1, halfW);
    var nx = (-dy / len) * halfW, ny = (dx / len) * halfW;
    return 'M' + f2(x1 + nx) + ',' + f2(y1 + ny) +
      'L' + f2(x2 + nx) + ',' + f2(y2 + ny) +
      'A' + f2(halfW) + ',' + f2(halfW) + ' 0 0 0 ' + f2(x2 - nx) + ',' + f2(y2 - ny) +
      'L' + f2(x1 - nx) + ',' + f2(y1 - ny) +
      'A' + f2(halfW) + ',' + f2(halfW) + ' 0 0 0 ' + f2(x1 + nx) + ',' + f2(y1 + ny) + 'Z';
  }
  function pillRay(cx, cy, r1, r2, halfW, ang) {
    var ca = Math.cos(ang), sa = Math.sin(ang);
    return capsulePath(cx + ca * r1, cy + sa * r1, cx + ca * r2, cy + sa * r2, halfW);
  }
  // Trimmed bond capsule between two spheres so subpaths never overlap in evenodd innerEdge shading.
  function bondPath(x1, y1, r1, x2, y2, r2, halfW, gap) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy);
    var g = gap == null ? 6 : gap;
    var s1 = (r1 + g) / len, s2 = (r2 + g) / len;
    if (s1 + s2 >= 0.92) return '';
    return capsulePath(x1 + dx * s1, y1 + dy * s1, x2 - dx * s2, y2 - dy * s2, halfW);
  }
  // Precision Apple slider track split cleanly around a circular knob (zero overlap).
  function sliderRowPath(xStart, xEnd, y, knobX, knobR, trackHalfW) {
    var gap = 5, d = circlePath(knobX, y, knobR);
    if (knobX - knobR - gap > xStart + trackHalfW) d += capsulePath(xStart, y, knobX - knobR - gap, y, trackHalfW);
    if (knobX + knobR + gap < xEnd - trackHalfW) d += capsulePath(knobX + knobR + gap, y, xEnd, y, trackHalfW);
    return d;
  }
  // Rounded-cap circular arc band from angle a1 to a2 (radians, clockwise in canvas coords).
  function arcBandPath(cx, cy, rMid, halfW, a1, a2) {
    var rO = rMid + halfW, rI = rMid - halfW;
    var large = Math.abs(a2 - a1) > Math.PI ? 1 : 0;
    var ox1 = cx + Math.cos(a1) * rO, oy1 = cy + Math.sin(a1) * rO;
    var ox2 = cx + Math.cos(a2) * rO, oy2 = cy + Math.sin(a2) * rO;
    var ix2 = cx + Math.cos(a2) * rI, iy2 = cy + Math.sin(a2) * rI;
    var ix1 = cx + Math.cos(a1) * rI, iy1 = cy + Math.sin(a1) * rI;
    return 'M' + f2(ox1) + ',' + f2(oy1) +
      'A' + f2(rO) + ',' + f2(rO) + ' 0 ' + large + ' 1 ' + f2(ox2) + ',' + f2(oy2) +
      'A' + f2(halfW) + ',' + f2(halfW) + ' 0 0 1 ' + f2(ix2) + ',' + f2(iy2) +
      'A' + f2(rI) + ',' + f2(rI) + ' 0 ' + large + ' 0 ' + f2(ix1) + ',' + f2(iy1) +
      'A' + f2(halfW) + ',' + f2(halfW) + ' 0 0 1 ' + f2(ox1) + ',' + f2(oy1) + 'Z';
  }
  function buildStar(cx, cy, ptsCount, rOut, rIn) {
    var pts = [];
    for (var i = 0; i < ptsCount * 2; i++) {
      var r = i % 2 === 0 ? rOut : rIn;
      var a = (i * Math.PI) / ptsCount - Math.PI / 2;
      pts.push((i === 0 ? 'M' : 'L') + f2(cx + Math.cos(a) * r) + ',' + f2(cy + Math.sin(a) * r));
    }
    return pts.join('') + 'Z';
  }
  function buildStar4(cx, cy, rOut, rIn) { return buildStar(cx, cy, 4, rOut, rIn); }
  function buildStar5(cx, cy, rOut, rIn) { return buildStar(cx, cy, 5, rOut, rIn); }

  function buildSunPath() {
    var d = circlePath(120, 120, 46);
    for (var i = 0; i < 8; i++) d += pillRay(120, 120, 64, 96, 10.5, (i * Math.PI) / 4);
    return d;
  }
  function buildVirusPath() {
    var d = circlePath(120, 120, 44);
    for (var i = 0; i < 6; i++) {
      var a = (i * Math.PI) / 3 - Math.PI / 6;
      d += pillRay(120, 120, 42, 82, 7.5, a);
      d += circlePath(120 + Math.cos(a) * 90, 120 + Math.sin(a) * 90, 14);
    }
    return d;
  }

  // Sculpted 3D emblems (240x240 grid, bold disjoint closed contours — zero unwanted evenodd overlaps).
  var EMBLEM_DEFS = {
    nh: { path: NH_PATH, w: NH_W, h: NH_H, reach: NH_REACH, fillRule: 'nonzero' },

    /* ---- 12 ACTIVE NH TOOLS ---- */
    // 1. NH Score: sculpted precision arc gauge + floating indicator orb + clean dial pointer
    score: {
      path:
        arcBandPath(120, 140, 76, 12, Math.PI * 0.94, Math.PI * 1.62) +
        arcBandPath(120, 140, 76, 7.5, Math.PI * 1.94, Math.PI * 2.06) +
        circlePath(120 + Math.cos(Math.PI * 1.78) * 76, 140 + Math.sin(Math.PI * 1.78) * 76, 17) +
        // Single unified sculpted pointer (teardrop dial needle from center pivot)
        'M108,134A15,15 0 1 0 132,146L156,102L108,134Z',
      w: 240, h: 240, reach: 124, fillRule: 'nonzero'
    },
    // 2. NH Vitamin D: Helios sun core + 8 precision rays
    'vitamin-d': { path: buildSunPath(), w: 240, h: 240, reach: 122, fillRule: 'nonzero' },
    // 3. NH Lichttakt: horizon bar + circadian arc split cleanly around rising sun orb
    lichttakt: {
      path:
        capsulePath(30, 178, 210, 178, 8.5) +
        arcBandPath(120, 160, 72, 9, Math.PI * 1.06, Math.PI * 1.24) +
        arcBandPath(120, 160, 72, 9, Math.PI * 1.58, Math.PI * 1.94) +
        circlePath(120 + Math.cos(Math.PI * 1.41) * 72, 160 + Math.sin(Math.PI * 1.41) * 72, 22),
      w: 240, h: 240, reach: 124, fillRule: 'nonzero'
    },
    // 3b. NH Lichtschutz: sculpted Mac display bezel framing a nocturnal crescent moon + stand bar
    lichtschutz: {
      path:
        rrectPath(28, 44, 184, 124, 22) +
        rrectPath(46, 62, 148, 88, 10) +
        'M138,125A27,27 0 1 1 113,86A21,21 0 0 0 138,125Z' +
        capsulePath(82, 194, 158, 194, 8),
      w: 240, h: 240, reach: 126, fillRule: 'evenodd'
    },
    // 4. NH Blood Age: sculpted arterial blood drop with carved inner specular crescent
    blutalter: {
      path:
        'M120,24C120,24 52,100 52,148A68,68 0 0 0 188,148C188,100 120,24 120,24Z' +
        'M88,146A32,32 0 0 0 122,182C106,184 86,168 88,146Z',
      w: 240, h: 240, reach: 122, fillRule: 'evenodd'
    },
    // 5. NH Blutbild (Digital Twin): sculpted lab drop + 3 Apple-precision split slider rows
    blutbild: {
      path:
        'M66,42C66,42 22,98 22,134A44,44 0 0 0 110,134C110,98 66,42 66,42Z' +
        sliderRowPath(130, 214, 74, 184, 14, 6) +
        sliderRowPath(130, 214, 122, 158, 14, 6) +
        sliderRowPath(130, 214, 170, 192, 14, 6),
      w: 240, h: 240, reach: 126, fillRule: 'nonzero'
    },
    // 6. NH NSDR: serene circular medallion + play core flanked by calm deep-rest wave pills
    nsdr: {
      path:
        ringPath(120, 120, 72, 56) +
        'M105,94L150,120L105,146Z' +
        capsulePath(18, 120, 32, 120, 7.5) +
        capsulePath(208, 120, 222, 120, 7.5),
      w: 240, h: 240, reach: 126, fillRule: 'evenodd'
    },
    // 7. NH Seufzer: 3 sculpted concentric breath rings (double inhale -> long exhale)
    seufzer: {
      path:
        ringPath(120, 120, 92, 78) +
        ringPath(120, 120, 62, 48) +
        circlePath(120, 120, 28),
      w: 240, h: 240, reach: 124, fillRule: 'evenodd'
    },
    // 8. NH Nap: sculpted crescent moon + twin 4-point stars
    nap: {
      path: 'M158,154A78,78 0 1 1 86,42A62,62 0 0 0 158,154Z' + buildStar4(168, 66, 22, 7.5) + buildStar4(194, 112, 13, 4.5),
      w: 240, h: 240, reach: 124, fillRule: 'nonzero'
    },
    // 9. NH Training Blueprint: sculpted architectural barbell (clean disjoint machined pieces)
    training: {
      path:
        rrectPath(38, 76, 36, 88, 11) +
        rrectPath(14, 96, 18, 48, 8) +
        rrectPath(166, 76, 36, 88, 11) +
        rrectPath(208, 96, 18, 48, 8) +
        rrectPath(82, 109, 76, 22, 7),
      w: 240, h: 240, reach: 126, fillRule: 'nonzero'
    },
    // 10. NH Vector: precision target bullseye + unified diagonal vector arrow (zero overlap)
    vector: {
      path:
        arcBandPath(104, 138, 68, 10, Math.PI * 0.04, Math.PI * 1.46) +
        circlePath(104, 138, 22) +
        // Unified arrow shaft + machined arrowhead starting cleanly outside bullseye
        'M126,104L164,66L146,56L200,42L186,96L176,78L138,116Z',
      w: 240, h: 240, reach: 126, fillRule: 'nonzero'
    },
    // 11. NH Wirkstoff-Lexikon: sculpted 4-atom molecular lattice (clean trimmed bonds, zero overlap)
    lexikon: {
      path:
        bondPath(76, 156, 25, 146, 86, 30, 6.5, 5) +
        bondPath(146, 86, 30, 178, 172, 21, 6.5, 5) +
        bondPath(64, 68, 17, 146, 86, 30, 5.5, 5) +
        bondPath(76, 156, 25, 178, 172, 21, 5.5, 5) +
        circlePath(76, 156, 25) +
        circlePath(146, 86, 30) +
        circlePath(178, 172, 21) +
        circlePath(64, 68, 17),
      w: 240, h: 240, reach: 124, fillRule: 'nonzero'
    },
    // 12. NH Home Score: architectural sanctuary house with carved threshold
    'home-score': {
      path:
        'M120,32L208,104C213,108 213,116 208,121C203,126 196,126 190,121L186,118V196A14,14 0 0 1 172,210H68A14,14 0 0 1 54,196V118L50,121C44,126 37,126 32,121C27,116 27,108 32,104L120,32Z' +
        'M100,142A20,20 0 0 1 140,142V210H100V142Z',
      w: 240, h: 240, reach: 124, fillRule: 'evenodd'
    },

    /* ---- 8 CORE PORTAL AREAS ---- */
    // 13. Data Room: 4-quadrant precision telemetry matrix (2 solid, 2 framed)
    'data-room': {
      path:
        rrectPath(38, 38, 72, 72, 18) +
        rrectPath(130, 38, 72, 72, 18) + rrectPath(148, 56, 36, 36, 8) +
        rrectPath(38, 130, 72, 72, 18) + rrectPath(56, 148, 36, 36, 8) +
        rrectPath(130, 130, 72, 72, 18),
      w: 240, h: 240, reach: 124, fillRule: 'evenodd'
    },
    // 14. Kurs (The Upgrade Protocol): bold circular protocol play emblem
    kurs: {
      path:
        ringPath(120, 120, 88, 70) +
        'M98,84C98,79 104,76 108,79L164,114C168,117 168,123 164,126L108,161C104,164 98,161 98,156V84Z',
      w: 240, h: 240, reach: 124, fillRule: 'evenodd'
    },
    // 15. NH Library: 3 upright volumes + 1 leaning volume on a solid architectural shelf
    library: {
      path:
        capsulePath(30, 196, 210, 196, 8) +
        rrectPath(42, 64, 28, 114, 6) +
        rrectPath(78, 42, 30, 136, 6) +
        rrectPath(116, 74, 26, 104, 6) +
        'M152,60L178,53L204,172L178,179Z',
      w: 240, h: 240, reach: 124, fillRule: 'nonzero'
    },
    // 16. NH Vault: machined safe housing + rotary dial + 4 disjoint locking pins
    vault: {
      path:
        rrectPath(36, 36, 168, 168, 32) + rrectPath(56, 56, 128, 128, 18) +
        ringPath(120, 120, 42, 26) +
        circlePath(120, 120, 13) +
        capsulePath(120, 62, 120, 71, 4.5) +
        capsulePath(120, 169, 120, 178, 4.5) +
        capsulePath(62, 120, 71, 120, 4.5) +
        capsulePath(169, 120, 178, 120, 4.5),
      w: 240, h: 240, reach: 124, fillRule: 'evenodd'
    },
    // 17. NH Kits: field protocol carry case with carved precision checkmark (zero overlap)
    kits: {
      path:
        rrectPath(34, 74, 172, 124, 24) +
        'M88,66V54A16,16 0 0 1 104,38H136A16,16 0 0 1 152,54V66H136V54H104V66H88Z' +
        'M78,136L92,122L110,140L150,100L164,114L110,168L78,136Z',
      w: 240, h: 240, reach: 124, fillRule: 'evenodd'
    },
    // 18. NH Dojo: sculpted Obi martial belt (clean disjoint machined segments)
    dojo: {
      path:
        rrectPath(22, 82, 62, 34, 10) +
        rrectPath(156, 82, 62, 34, 10) +
        rrectPath(92, 68, 56, 62, 12) +
        'M94,138L116,138L92,206L66,198L94,138Z' +
        'M124,138L146,138L174,198L148,206L124,138Z',
      w: 240, h: 240, reach: 126, fillRule: 'nonzero'
    },
    // 19. Live-Calls: sculpted studio condenser microphone + cradle + stand (disjoint machined parts)
    calls: {
      path:
        rrectPath(88, 28, 64, 98, 32) +
        arcBandPath(120, 96, 52, 9, Math.PI * 0.04, Math.PI * 0.96) +
        capsulePath(120, 166, 120, 188, 8.5) +
        capsulePath(78, 206, 162, 206, 8.5),
      w: 240, h: 240, reach: 124, fillRule: 'nonzero'
    },
    // 20. Community: interlocking Inner Circle dialogue bubbles (zero overlap)
    community: {
      path:
        'M42,50H148A22,22 0 0 1 170,72V128A22,22 0 0 1 148,150H92L56,182V150H42A22,22 0 0 1 20,128V72A22,22 0 0 1 42,50Z' +
        'M184,96H198A22,22 0 0 1 220,118V166A22,22 0 0 1 198,188H186V214L154,188H116A20,20 0 0 1 98,168V164H152A32,32 0 0 0 184,132V96Z',
      w: 240, h: 240, reach: 126, fillRule: 'nonzero'
    },

    /* ---- 4 MEMBERSHIP TIERS & MASTERMIND ---- */
    // 21. Silver: concentric machined sterling crest
    silver: {
      path:
        ringPath(120, 120, 88, 70) +
        ringPath(120, 120, 52, 36) +
        circlePath(120, 120, 18),
      w: 240, h: 240, reach: 124, fillRule: 'evenodd'
    },
    // 22. Gold: 24K medallion ring + 5-point star core
    gold: {
      path:
        ringPath(120, 120, 88, 70) +
        buildStar5(120, 122, 50, 21),
      w: 240, h: 240, reach: 124, fillRule: 'evenodd'
    },
    // 23. Diamond / VIP: sculpted faceted ice diamond
    diamond: {
      path:
        'M68,46H172L212,102L120,206L28,102L68,46Z' +
        'M82,68L62,96H178L158,68H82Z',
      w: 240, h: 240, reach: 124, fillRule: 'evenodd'
    },
    // 24. Mastermind / Dubai: iconic architectural spire + horizon base (clean disjoint pieces)
    mastermind: {
      path:
        capsulePath(120, 26, 120, 56, 4.5) +
        'M111,68H129L138,182H102L111,68Z' +
        'M78,124H94L96,182H70L78,124Z' +
        'M146,132H162L170,182H144L146,132Z' +
        capsulePath(36, 200, 204, 200, 8),
      w: 240, h: 240, reach: 124, fillRule: 'nonzero'
    },

    /* ---- 14 EXISTING NH KITS EMBLEMS (preserved for NH Studio Notion Covers) ---- */
    sleep: {
      path: 'M158,154A78,78 0 1 1 86,42A62,62 0 0 0 158,154Z' + buildStar4(168, 66, 22, 7.5) + buildStar4(194, 112, 13, 4.5),
      w: 240, h: 240, reach: 124, fillRule: 'nonzero'
    },
    jetlag: {
      path: 'M198,42C206,50 202,66 188,80L154,114L174,196L156,214L126,144L90,178L94,204L80,218L66,184L32,170L46,156L72,160L106,124L36,94L54,76L136,96L170,62C184,48 190,34 198,42Z',
      w: 240, h: 240, reach: 126, fillRule: 'nonzero'
    },
    'fat-loss': {
      path: 'M126,22C136,56 178,78 184,126C190,174 158,214 120,214C82,214 54,182 56,140C58,108 78,86 90,68C94,86 102,94 108,94C102,68 112,42 126,22Z' +
            'M122,118C110,136 96,150 98,168C100,184 110,192 122,192C136,192 146,180 146,164C146,146 134,132 122,118Z',
      w: 240, h: 240, reach: 122, fillRule: 'evenodd'
    },
    preworkout: {
      path: 'M138,24L52,134H112L96,216L188,104H126L138,24Z',
      w: 240, h: 240, reach: 122, fillRule: 'nonzero'
    },
    alcohol: {
      path: 'M42,46H198C202,46 204,52 200,56L131,134V188H166C172,188 176,193 176,199C176,205 172,210 166,210H74C68,210 64,205 64,199C64,193 68,188 74,188H109V134L40,56C36,52 38,46 42,46Z' +
            'M74,68L120,118L166,68H74Z',
      w: 240, h: 240, reach: 124, fillRule: 'evenodd'
    },
    verstopfung: {
      path: 'M46,66C46,56 54,48 64,48H146C178,48 198,68 198,94C198,120 178,138 146,138H94C80,138 72,146 72,156C72,166 80,174 94,174H158L146,162C141,157 141,149 146,144C151,139 159,139 164,144L198,178C203,183 203,191 198,196L164,226C159,231 151,231 146,226C141,221 141,213 146,208L158,198H94C62,198 42,180 42,154C42,128 62,110 94,110H146C160,110 168,103 168,93C168,83 160,76 146,76H64C54,76 46,72 46,66Z',
      w: 240, h: 240, reach: 128, fillRule: 'nonzero'
    },
    durchfall: {
      path: 'M102,32C102,32 42,102 42,146A60,60 0 0 0 162,146C162,102 102,32 102,32Z' +
            'M176,40H194V66H220V84H194V110H176V84H150V66H176V40Z',
      w: 240, h: 240, reach: 126, fillRule: 'nonzero'
    },
    parodontitis: {
      path: 'M82,34C54,34 38,56 38,84C38,112 50,132 56,158C62,184 66,214 84,214C100,214 102,164 120,164C138,164 140,214 156,214C174,214 178,184 184,158C190,132 202,112 202,84C202,56 186,34 158,34C140,34 132,46 120,46C108,46 100,34 82,34Z',
      w: 240, h: 240, reach: 124, fillRule: 'nonzero'
    },
    immunity: {
      path: 'M120,26L196,56V112C196,162 164,198 120,218C76,198 44,162 44,112V56L120,26Z' +
            'M108,82H132V106H156V130H132V154H108V130H84V106H108V82Z',
      w: 240, h: 240, reach: 124, fillRule: 'evenodd'
    },
    stress: {
      path: 'M24,112H64L84,56C88,46 102,46 106,56L134,148L152,92C156,82 170,82 174,92L184,112H216C222,112 226,116 226,122C226,128 222,132 216,132H176C171,132 167,129 165,125L162,118L142,182C138,192 124,192 120,182L94,94L78,125C76,129 72,132 67,132H24C18,132 14,128 14,122C14,116 18,112 24,112Z',
      w: 240, h: 240, reach: 126, fillRule: 'nonzero'
    },
    sun: { path: buildSunPath(), w: 240, h: 240, reach: 122, fillRule: 'nonzero' },
    'core-stack': {
      path: 'M120,34L204,76L120,118L36,76L120,34Z' +
            'M36,118L58,107L120,138L182,107L204,118L120,160L36,118Z' +
            'M36,160L58,149L120,180L182,149L204,160L120,202L36,160Z',
      w: 240, h: 240, reach: 124, fillRule: 'nonzero'
    },
    darm: {
      path: 'M54,48H154C182,48 200,66 200,90C200,114 182,132 154,132H88C76,132 68,139 68,148C68,157 76,164 88,164H158C184,164 200,180 200,200C200,210 192,218 182,218H106C96,218 88,210 88,200C88,190 96,182 106,182H158C166,182 172,190 172,190H88C60,190 40,172 40,148C40,124 60,106 88,106H154C166,106 172,99 172,90C172,81 166,74 154,74H54C44,74 38,68 38,61C38,54 44,48 54,48Z',
      w: 240, h: 240, reach: 126, fillRule: 'nonzero'
    },
    covid: { path: buildVirusPath(), w: 240, h: 240, reach: 124, fillRule: 'nonzero' }
  };
  EMBLEM_DEFS.dubai = EMBLEM_DEFS.mastermind;
  EMBLEM_DEFS.vip = EMBLEM_DEFS.diamond;

  var CHECKLIST_ROWS_PATH =
    'M47,167L55,175C57,177 60,177 62,175L76,160C78,158 78,154 75,152C73,150 69,150 67,153L58,163L54,159C52,157 48,157 46,159C44,161 45,165 47,167Z' +
    'M96,159H186A8,8 0 0 1 186,175H96A8,8 0 0 1 96,159Z' +
    'M47,201L55,209C57,211 60,211 62,209L76,194C78,192 78,188 75,186C73,184 69,184 67,187L58,197L54,193C52,191 48,191 46,193C44,195 45,199 47,201Z' +
    'M96,193H158A8,8 0 0 1 158,209H96A8,8 0 0 1 96,193Z';

  var _emblemCache = {};
  function getEmblem(name, checklist) {
    var key = name && EMBLEM_DEFS[name] ? name : 'nh';
    var ck = key + (checklist ? '|cl' : '');
    if (!_emblemCache[ck]) {
      var def = EMBLEM_DEFS[key];
      if (!checklist) {
        _emblemCache[ck] = { key: key, path2d: key === 'nh' ? nhPath() : new Path2D(def.path), w: def.w, h: def.h, reach: def.reach, fillRule: def.fillRule || 'nonzero' };
      } else {
        var p = new Path2D();
        var src = key === 'nh' ? nhPath() : new Path2D(def.path);
        var norm = 240 / Math.max(def.w, def.h);
        var sc = 0.58 * norm;
        var tx = 120 - (def.w * sc) / 2;
        var ty = 78 - (def.h * sc) / 2;
        p.addPath(src, new DOMMatrix([sc, 0, 0, sc, tx, ty]));
        p.addPath(new Path2D(CHECKLIST_ROWS_PATH));
        _emblemCache[ck] = { key: ck, path2d: p, w: 240, h: 240, reach: 126, fillRule: def.fillRule || 'nonzero' };
      }
    }
    return _emblemCache[ck];
  }

  /* ------------------------------------------------------------------ */
  /* 25 zero-collision optical chamber atmospheres                       */
  /* ------------------------------------------------------------------ */
  // Each atmosphere defines:
  //   top       deep upper chamber colour (stars twinkle here)
  //   mid       optional mid-chamber transition colour (e.g. dawn mauve)
  //   sil       luminous lower glass glow (catches the curved chamber floor)
  //   floorGlow optional [hex, strength] radial pulse rising from the floor
  //   rim       [outerHex, midHex, innerHex] optical Saturn rim ramp (prismatic if omitted)
  //   pow       fade power (default 1.55)
  function mkAtmos(top, sil, rimA, rimB, rimC, extra) {
    var o = {
      top: hex01(top),
      sil: hex01(sil),
      mid: extra && extra.mid ? hex01(extra.mid) : null,
      floorGlow: extra && extra.floorGlow ? [hex01(extra.floorGlow[0]), extra.floorGlow[1]] : null,
      pow: (extra && extra.pow) || 1.55,
      stars: (extra && extra.stars) || 0.85,
      rimRamp: [hex01(rimA), hex01(rimB), hex01(rimC)],
      spillUL: hexRgbStr(rimA),
      spillLR: hexRgbStr(rimB),
      prismatic: false
    };
    return o;
  }

  var ATMOSPHERES = {
    // Master Flagship — exact v2.0.0 smoked obsidian-to-silver + rainbow Saturn rim
    'prismatic-master': { prismatic: true },

    // 12 Active NH Tools (zero collisions)
    ember:           mkAtmos('#381103', '#FF8E24', '#FFD282', '#FF8822', '#E04808', { mid: '#B83F08', pow: 1.45, stars: 0.78 }),
    crimson:         mkAtmos('#1E0504', '#C82E18', '#FF9870', '#E84220', '#8C1608', { mid: '#6E140A', pow: 1.52, stars: 0.96 }),
    honey:           mkAtmos('#321A04', '#F5B842', '#FFF0A8', '#F2B238', '#C46E0C', { mid: '#A85E0A', pow: 1.48, stars: 0.75 }),
    dawn:            mkAtmos('#16265E', '#F0A46C', '#FFD4A8', '#E28688', '#7892E8', { mid: '#8E5A8A', pow: 1.32, stars: 0.90 }),
    blood:           mkAtmos('#220308', '#C61A30', '#FF8090', '#D81E38', '#8A0B1C', { mid: '#6E0A17', pow: 1.50, stars: 0.92 }),
    steel:           mkAtmos('#101319', '#4A5464', '#D8E2F0', '#E03448', '#8494AA', { floorGlow: ['#D82036', 0.56], pow: 1.65, stars: 1.00 }),
    plum:            mkAtmos('#1B0718', '#963A72', '#F2A0D4', '#C44E98', '#6E1E54', { mid: '#4D183D', pow: 1.52, stars: 0.95 }),
    mist:            mkAtmos('#2E3058', '#A8ACE0', '#ECEEFF', '#B2B6EA', '#787CB8', { mid: '#686A9E', pow: 1.35, stars: 0.80 }),
    midnight:        mkAtmos('#05091D', '#2845A8', '#A4C2FF', '#5882F5', '#223E98', { mid: '#12205A', pow: 1.62, stars: 1.15 }),
    iris:            mkAtmos('#14103C', '#726AE0', '#C6C0FF', '#847AF2', '#4B42B4', { mid: '#3B348E', pow: 1.50, stars: 0.95 }),
    sky:             mkAtmos('#0C3262', '#64B8EE', '#C4ECFF', '#58B4F0', '#247AC8', { mid: '#2B7CC4', pow: 1.38, stars: 0.78 }),
    lagoon:          mkAtmos('#041E28', '#1BA0AE', '#8AF0F2', '#26BAC6', '#0E6E7C', { mid: '#0B5466', pow: 1.48, stars: 0.90 }),
    moss:            mkAtmos('#071B14', '#247A5E', '#8EE6C4', '#34A880', '#165842', { mid: '#124232', pow: 1.52, stars: 0.92 }),

    // 8 Core Portal Areas (distinct mineral & studio hues — zero overlap with tools)
    'obsidian-slate': mkAtmos('#0B0E14', '#4A5568', '#D2DDEA', '#8FA0B8', '#4A5668', { mid: '#222834', pow: 1.60, stars: 1.05 }),
    'pine-jade':      mkAtmos('#08211E', '#369C88', '#98F2DE', '#40BFA8', '#1C6E60', { mid: '#175A50', pow: 1.48, stars: 0.88 }),
    cognac:           mkAtmos('#261107', '#B46C3E', '#F2BF94', '#CC7E4A', '#7A3D1C', { mid: '#663419', pow: 1.48, stars: 0.85 }),
    titanium:         mkAtmos('#1A1E24', '#8692A2', '#E8EEF6', '#A8B4C6', '#5E6876', { mid: '#48505C', pow: 1.50, stars: 0.95 }),
    terracotta:       mkAtmos('#34120E', '#D46858', '#FFB0A2', '#E07260', '#96362B', { mid: '#88342A', pow: 1.46, stars: 0.84 }),
    'onyx-gold':      mkAtmos('#0D0C0A', '#3B362C', '#F8DF98', '#D8B256', '#8E6E24', { floorGlow: ['#D8B256', 0.48], pow: 1.68, stars: 1.05 }),
    'cobalt-studio':  mkAtmos('#0A1742', '#3468DA', '#9EC0FF', '#4882F5', '#1C429E', { mid: '#1C3D94', pow: 1.50, stars: 0.92 }),
    'blush-rose':     mkAtmos('#30141B', '#CA7888', '#FFC2CE', '#DC8698', '#8E4254', { mid: '#7E3C4C', pow: 1.45, stars: 0.84 }),

    // 4 Membership Tiers & Mastermind (precious metals & gems)
    sterling:         mkAtmos('#2E343E', '#CFD8E4', '#FFFFFF', '#DCE4F0', '#8C96A6', { mid: '#7C8696', pow: 1.38, stars: 0.85 }),
    champagne:        mkAtmos('#362506', '#ECC86C', '#FFF0B8', '#E8BC52', '#A6781C', { mid: '#9A721E', pow: 1.42, stars: 0.85 }),
    'ice-diamond':    mkAtmos('#121C2C', '#B8D4F6', '#F2FAFF', '#9EC8FF', '#4E72A6', { mid: '#486694', pow: 1.40, stars: 1.05 }),
    'desert-gold':    mkAtmos('#080A0F', '#2E3442', '#F5D68E', '#CCA44C', '#785E24', { floorGlow: ['#D6AE5A', 0.54], pow: 1.66, stars: 1.12 })
  };

  /* ------------------------------------------------------------------ */
  /* chamber geometry: exact iOS continuous-corner parallel erosion      */
  /* ------------------------------------------------------------------ */
  var OUT_HALF = 0.5 / CHAMBER;
  var UNIT = 512 / OUT_HALF;
  var INSET = 512 - UNIT;

  var _geom = null;
  function geom() {
    if (_geom) return _geom;
    var segs = [], cur = [0, 0], re = /([MLCZ])([^MLCZ]*)/g, mt;
    while ((mt = re.exec(IOS_SQUIRCLE))) {
      var nums = (mt[2].match(/-?[\d.]+/g) || []).map(Number);
      if (mt[1] === 'L') segs.push([cur[0], cur[1], nums[0], nums[1]]);
      if (mt[1] === 'C') segs.push([cur[0], cur[1]].concat(nums));
      if (nums.length) cur = [nums[nums.length - 2], nums[nums.length - 1]];
    }
    var c1 = segs[5], c2 = segs[6];
    if (!c1 || c1.length !== 8 || c1[0] !== 1024 || c1[1] <= 512) throw new Error('NHIconEngine: unexpected IOS_SQUIRCLE');
    function bez(c, t, o) {
      var u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
      o.push([a * c[0] + b * c[2] + d * c[4] + e * c[6] - 512, a * c[1] + b * c[3] + d * c[5] + e * c[7] - 512]);
    }
    var oct = [[512, 0]], i, k, q;
    var N1 = 112, N2 = 56;
    for (i = 0; i <= N1; i++) bez(c1, i / N1, oct);
    for (i = 1; i <= N2; i++) bez(c2, 0.5 * i / N2, oct);
    var m = oct.length - 1;
    var dg = (oct[m][0] + oct[m][1]) / 2; oct[m] = [dg, dg];
    var quad = oct.slice(0, m + 1);
    for (i = m - 1; i >= 1; i--) quad.push([oct[i][1], oct[i][0]]);
    var X = [], Y = [];
    for (q = 0; q < 4; q++) {
      for (i = 0; i < quad.length; i++) {
        var px = quad[i][0], py = quad[i][1], tmp;
        for (k = 0; k < q; k++) { tmp = px; px = -py; py = tmp; }
        X.push(px); Y.push(py);
      }
    }
    var n = X.length;
    var DX = new Float64Array(n), DY = new Float64Array(n), LEN = new Float64Array(n);
    for (i = 0; i < n; i++) {
      var j = (i + 1) % n, ex = X[j] - X[i], ey = Y[j] - Y[i], l = Math.sqrt(ex * ex + ey * ey);
      DX[i] = ex / l; DY[i] = ey / l; LEN[i] = l;
    }
    var VNX = new Float64Array(n), VNY = new Float64Array(n), pass, w;
    for (i = 0; i < n; i++) { k = (i + n - 1) % n; VNX[i] = DY[i] + DY[k]; VNY[i] = -DX[i] - DX[k]; }
    for (pass = 0; pass < 3; pass++) {
      var ax = new Float64Array(n), ay = new Float64Array(n);
      for (i = 0; i < n; i++) for (w = -4; w <= 4; w++) { k = (i + w + n) % n; ax[i] += VNX[k]; ay[i] += VNY[k]; }
      VNX = ax; VNY = ay;
    }
    for (i = 0; i < n; i++) { l = Math.sqrt(VNX[i] * VNX[i] + VNY[i] * VNY[i]); VNX[i] /= l; VNY[i] /= l; }

    _geom = { n: n, m: m, X: X, Y: Y, DX: DX, DY: DY, LEN: LEN, VNX: VNX, VNY: VNY };
    var base = erode(_geom, INSET);
    var CS = new Float64Array(n), T0 = new Float64Array(n), T1 = new Float64Array(n), run = 0, s = 0;
    for (i = 0; i < n; i++) {
      if (s < base.k.length && base.k[s] === i) {
        CS[i] = run; T0[i] = base.t0[s]; T1[i] = base.t1[s]; run += base.t1[s] - base.t0[s]; s++;
      } else { CS[i] = run; T0[i] = 0; T1[i] = 0; }
    }
    _geom.CS = CS; _geom.T0 = T0; _geom.T1 = T1; _geom.L = run;
    var reach = (dg - INSET * Math.SQRT1_2) * Math.SQRT2 / UNIT;
    _geom.pow = 1 / (0.5 - Math.log(reach) / Math.LN2);
    _geom.reach = reach;
    return _geom;
  }

  function erode(G, dist) {
    var n = G.n, X = G.X, Y = G.Y, DX = G.DX, DY = G.DY, LEN = G.LEN;
    var sk = [0], st0 = [0], st1 = [0], j, a, top, c, wx, wy, ta, tj;
    for (j = 1; j < n; j++) {
      for (;;) {
        top = sk.length - 1; a = sk[top];
        c = DX[a] * DY[j] - DY[a] * DX[j];
        if (Math.abs(c) < 1e-12) { ta = LEN[a]; tj = 0; }
        else {
          wx = (X[j] - dist * DY[j]) - (X[a] - dist * DY[a]);
          wy = (Y[j] + dist * DX[j]) - (Y[a] + dist * DX[a]);
          ta = (wx * DY[j] - wy * DX[j]) / c;
          tj = (wx * DY[a] - wy * DX[a]) / c;
        }
        if (ta <= st0[top] && top > 0) { sk.pop(); st0.pop(); st1.pop(); continue; }
        st1[top] = ta; sk.push(j); st0.push(tj); st1.push(0);
        break;
      }
    }
    st1[sk.length - 1] = LEN[sk[sk.length - 1]];
    return { k: sk, t0: st0, t1: st1 };
  }

  var _contours = {};
  function contour(off) {
    var key = off.toFixed(4);
    if (_contours[key]) return _contours[key];
    var G = geom(), e = erode(G, INSET - off * UNIT), cnt = e.k.length;
    var x = new Float64Array(cnt + 1), y = new Float64Array(cnt + 1), th = new Float64Array(cnt + 1);
    var dist = INSET - off * UNIT, i, k, t, tc;
    for (i = 0; i < cnt; i++) {
      k = e.k[i]; t = e.t0[i];
      x[i] = (G.X[k] - dist * G.DY[k] + t * G.DX[k]) / UNIT;
      y[i] = (G.Y[k] + dist * G.DX[k] + t * G.DY[k]) / UNIT;
      tc = t < G.T0[k] ? G.T0[k] : t > G.T1[k] ? G.T1[k] : t;
      th[i] = TAU * (G.CS[k] + tc - G.T0[k]) / G.L;
    }
    x[cnt] = x[0]; y[cnt] = y[0]; th[cnt] = TAU;
    return (_contours[key] = { n: cnt, x: x, y: y, th: th });
  }

  function chamberPath(cx, cy, R, off) {
    var c = contour(off || 0), p = new Path2D(), i;
    p.moveTo(cx + c.x[0] * R, cy + c.y[0] * R);
    for (i = 1; i < c.n; i++) p.lineTo(cx + c.x[i] * R, cy + c.y[i] * R);
    p.closePath();
    return p;
  }

  function chamberRun(cx, cy, R, off, thA, thB) {
    var c = contour(off), p = new Path2D(), steps = 56, s, th, lo, hi, mid, f;
    for (s = 0; s <= steps; s++) {
      th = thA + (thB - thA) * s / steps;
      th = th - Math.floor(th / TAU) * TAU;
      lo = 0; hi = c.n;
      while (hi - lo > 1) { mid = (lo + hi) >> 1; if (c.th[mid] <= th) lo = mid; else hi = mid; }
      f = c.th[hi] > c.th[lo] ? (th - c.th[lo]) / (c.th[hi] - c.th[lo]) : 0;
      var px = cx + (c.x[lo] + (c.x[hi] - c.x[lo]) * f) * R, py = cy + (c.y[lo] + (c.y[hi] - c.y[lo]) * f) * R;
      if (s === 0) p.moveTo(px, py); else p.lineTo(px, py);
    }
    return p;
  }

  function sampleOct(ax, ay, out) {
    var G = geom(), px = ax * UNIT, py = ay * UNIT;
    if (py <= G.Y[1] || ax < 0.55) { out.r = ax; out.a = py; out.nx = 1; out.ny = 0; return; }
    var X = G.X, Y = G.Y, DX = G.DX, DY = G.DY, LEN = G.LEN, m = G.m;
    var best = 1e30, bk = 1, bt = 0, k, wx, wy, t, ex, ey, d2;
    for (k = 1; k < m; k++) {
      wx = px - X[k]; wy = py - Y[k];
      t = wx * DX[k] + wy * DY[k];
      if (t < 0) t = 0; else if (t > LEN[k]) t = LEN[k];
      ex = wx - t * DX[k]; ey = wy - t * DY[k];
      d2 = ex * ex + ey * ey;
      if (d2 < best) { best = d2; bk = k; bt = t; }
    }
    out.r = 1 - (Math.sqrt(best) - INSET) / UNIT;
    var tc = bt < G.T0[bk] ? G.T0[bk] : bt > G.T1[bk] ? G.T1[bk] : bt;
    out.a = G.CS[bk] + tc - G.T0[bk];
    var f = bt / LEN[bk];
    out.nx = G.VNX[bk] + (G.VNX[bk + 1] - G.VNX[bk]) * f;
    out.ny = G.VNY[bk] + (G.VNY[bk + 1] - G.VNY[bk]) * f;
  }
  var _smp = { r: 0, a: 0, nx: 0, ny: 0 };
  function chamberR(x, y) {
    var ax = x < 0 ? -x : x, ay = y < 0 ? -y : y;
    if (ay > ax) sampleOct(ay, ax, _smp); else sampleOct(ax, ay, _smp);
    return _smp.r;
  }

  var _fields = [];
  function chamberField(D) {
    var i, j;
    for (i = 0; i < _fields.length; i++) if (_fields[i].D === D) return _fields[i];
    var G = geom(), h = D / 2, inv = 1 / h, pw = G.pow, ipw = 1 / pw, toTh = TAU / G.L;
    var F = {
      D: D, h: h,
      r: new Float32Array(h * h), th: new Float32Array(h * h),
      nx: new Int8Array(h * h), ny: new Int8Array(h * h), sh: new Float32Array(h * h)
    };
    var o = _smp, q = 0, x, y, rs, z;
    for (j = 0; j < h; j++) {
      y = (j + 0.5) * inv;
      for (i = 0; i < h; i++, q++) {
        x = (i + 0.5) * inv;
        if (y > x) {
          sampleOct(y, x, o);
          F.th[q] = Math.PI / 2 - o.a * toTh; F.nx[q] = Math.round(o.ny * 127); F.ny[q] = Math.round(o.nx * 127);
        } else {
          sampleOct(x, y, o);
          F.th[q] = o.a * toTh; F.nx[q] = Math.round(o.nx * 127); F.ny[q] = Math.round(o.ny * 127);
        }
        F.r[q] = o.r;
        rs = Math.pow(Math.pow(x, pw) + Math.pow(y, pw), ipw);
        z = rs < 1 ? Math.sqrt(1 - rs * rs) : 0;
        F.sh[q] = 0.84 + 0.16 * z;
      }
    }
    _fields.unshift(F);
    if (_fields.length > 6) _fields.pop();
    return F;
  }

  /* ------------------------------------------------------------------ */
  /* Saturn rim — prismatic for Master, optical hue ramp for Tools/Areas */
  /* ------------------------------------------------------------------ */
  var RIM_BASE = -0.75 * Math.PI;
  var RIM_GAIN = 1.22;
  function rimParams(ph) {
    var axis = RIM_BASE + ph;
    return {
      rot: ph,
      aUL: axis, aLR: axis + Math.PI,
      sig: 0.485 * (1 + 0.05 * Math.sin(ph + 2.1)),
      kUL: 0.92 + 0.08 * Math.sin(ph),
      kLR: 0.92 - 0.08 * Math.sin(ph)
    };
  }
  function wrapPi(a) { a = a % TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; }

  var SPEC = [
    [0.00, 1.00, 0.34, 0.46],
    [0.17, 1.00, 0.58, 0.24],
    [0.34, 1.00, 0.86, 0.40],
    [0.50, 0.58, 0.96, 0.70],
    [0.66, 0.30, 0.86, 1.00],
    [0.83, 0.30, 0.50, 1.00],
    [1.00, 0.66, 0.40, 1.00]
  ];
  function spectral(h, out) {
    h = h < 0 ? 0 : h > 1 ? 1 : h;
    var i = 1;
    while (i < 6 && SPEC[i][0] < h) i++;
    var a = SPEC[i - 1], b = SPEC[i], q = (h - a[0]) / (b[0] - a[0]);
    out[0] = a[1] + (b[1] - a[1]) * q;
    out[1] = a[2] + (b[2] - a[2]) * q;
    out[2] = a[3] + (b[3] - a[3]) * q;
  }
  function tintedRim(h, ramp, out) {
    h = h < 0 ? 0 : h > 1 ? 1 : h;
    var a, b, q;
    if (h < 0.5) { a = ramp[0]; b = ramp[1]; q = h * 2; }
    else { a = ramp[1]; b = ramp[2]; q = (h - 0.5) * 2; }
    out[0] = a[0] + (b[0] - a[0]) * q;
    out[1] = a[1] + (b[1] - a[1]) * q;
    out[2] = a[2] + (b[2] - a[2]) * q;
  }

  /* ------------------------------------------------------------------ */
  /* chamber shader (per pixel)                                          */
  /* ------------------------------------------------------------------ */
  var SEAM = 0.955;
  var BLOOM = 0.068;
  var BOW = 0.07;

  var LOOKS = {
    smoke:     { top: [0.044, 0.048, 0.066], sil: [0.955, 0.968, 0.992], pow: 2,    well: 0.15, gain: 1.00, bezel: 1.00, mix: 0,    stars: 1.00, sky: 0.050, occ: 0.20 },
    smokeDark: { top: [0.034, 0.038, 0.054], sil: [0.880, 0.896, 0.934], pow: 2,    well: 0.15, gain: 1.10, bezel: 0.94, mix: 0,    stars: 1.10, sky: 0.050, occ: 0.20 },
    platinum:  { top: [0.660, 0.682, 0.730], sil: [0.985, 0.990, 1.000], pow: 1.15, well: 0,    gain: 1.00, bezel: 1.00, mix: 0.60, stars: 1.35, sky: 0.105, occ: 0.30 },
    graphite:  { top: [0.150, 0.160, 0.188], sil: [0.850, 0.868, 0.910], pow: 1.7,  well: 0,    gain: 1.10, bezel: 0.94, mix: 0.12, stars: 1.10, sky: 0.060, occ: 0.20 }
  };

  function renderChamber(D, ph, look, atmos, isDarkTile) {
    var cv = makeCanvas(D, D);
    var cx = ctx2d(cv);
    var img = cx.createImageData(D, D);
    var px = img.data;
    var F = chamberField(D), h = F.h, fr = F.r, fth = F.th, fnx = F.nx, fny = F.ny, fsh = F.sh;
    var R = D / 2, inv = 1 / R;
    var rp = rimParams(ph);
    var sig2 = rp.sig * rp.sig;
    var custom = atmos && !atmos.prismatic;
    var gain = look.gain * RIM_GAIN, mixK = custom ? 0.22 : look.mix, well = custom ? 0.10 : look.well;
    var fadePow = custom ? atmos.pow : look.pow;
    var skyK = custom ? 0.068 : look.sky, occK = look.occ;
    var col = [0, 0, 0];

    var dim = (custom && isDarkTile) ? 0.90 : 1.0;
    var topR = (custom ? atmos.top[0] : look.top[0]) * dim;
    var topG = (custom ? atmos.top[1] : look.top[1]) * dim;
    var topB = (custom ? atmos.top[2] : look.top[2]) * dim;
    var silR = (custom ? atmos.sil[0] : look.sil[0]) * dim;
    var silG = (custom ? atmos.sil[1] : look.sil[1]) * dim;
    var silB = (custom ? atmos.sil[2] : look.sil[2]) * dim;
    var mid = custom ? atmos.mid : null;
    var midR = mid ? mid[0] * dim : 0, midG = mid ? mid[1] * dim : 0, midB = mid ? mid[2] * dim : 0;
    var fg = custom ? atmos.floorGlow : null;
    var fgR = fg ? fg[0][0] : 0, fgG = fg ? fg[0][1] : 0, fgB = fg ? fg[0][2] : 0, fgK = fg ? fg[1] : 0;
    var rimRamp = custom ? atmos.rimRamp : null;

    for (var j = 0; j < D; j++) {
      var y = (j + 0.5 - R) * inv;
      var row = j * D * 4;
      var low = j >= h, qrow = (low ? j - h : h - 1 - j) * h;
      for (var i = 0; i < D; i++) {
        var right = i >= h, q = qrow + (right ? i - h : h - 1 - i);
        var r = fr[q];
        var cov = (1 - r) * R + 0.5;
        if (cov <= 0) continue;
        if (cov > 1) cov = 1;
        var x = (i + 0.5 - R) * inv;

        /* --- body: seamless vertical glass fade --------------------- */
        var s = (y + BOW * x * x + 1) * 0.5; s = s < 0 ? 0 : s > 1 ? 1 : s;
        var g = fadePow === 2 ? s * s : Math.pow(s, fadePow);
        if (well > 0) {
          var cxk = x / 0.72, cyk = (y - 0.25) / 0.52;
          g *= 1 - well * Math.exp(-(cxk * cxk + cyk * cyk));
        }
        var shade = fsh[q];
        var cr, cg, cb;
        if (mid) {
          if (g < 0.5) {
            var q1 = g * 2;
            cr = (topR + (midR - topR) * q1) * shade;
            cg = (topG + (midG - topG) * q1) * shade;
            cb = (topB + (midB - topB) * q1) * shade;
          } else {
            var q2 = (g - 0.5) * 2;
            cr = (midR + (silR - midR) * q2) * shade;
            cg = (midG + (silG - midG) * q2) * shade;
            cb = (midB + (silB - midB) * q2) * shade;
          }
        } else {
          cr = (topR + (silR - topR) * g) * shade;
          cg = (topG + (silG - topG) * g) * shade;
          cb = (topB + (silB - topB) * g) * shade;
        }
        // Optional radial floor glow (e.g. crimson for steel/Blutbild, gold for onyx-gold/Dojo)
        if (fg) {
          var fx = x / 0.85, fy = (y - 0.98) / 0.58;
          var fl = Math.exp(-(fx * fx + fy * fy)) * fgK;
          cr = 1 - (1 - cr) * (1 - fgR * fl);
          cg = 1 - (1 - cg) * (1 - fgG * fl);
          cb = 1 - (1 - cb) * (1 - fgB * fl);
        }
        // Soft dome sky reflection, top-left
        var sky = Math.exp(-(((x + 0.30) * (x + 0.30)) / 0.20 + ((y + 0.58) * (y + 0.58)) / 0.07)) * skyK;
        cr += sky; cg += sky; cb += sky * 1.12;

        if (r > 0.88) {
          var lightDir = -((right ? fnx[q] : -fnx[q]) * 0.42 + (low ? fny[q] : -fny[q]) * 0.90) / 127;
          var lt = lightDir > 0 ? lightDir : 0, lu = lightDir < 0 ? -lightDir : 0;
          var occ = 1 - occK * smooth(0.885, SEAM, r);
          cr *= occ; cg *= occ; cb *= occ;
          var gl = (r - 0.937) / 0.0058;
          var hi = Math.exp(-gl * gl) * (0.05 + 0.22 * lt + 0.07 * lu);
          cr += (1 - cr) * hi; cg += (1 - cg) * hi; cb += (1 - cb) * hi;

          /* --- silver bezel ----------------------------------------- */
          var tr = 0, ridge = 0;
          if (r > SEAM - 0.006) {
            tr = (r - SEAM) / (1 - SEAM); tr = tr < 0 ? 0 : tr > 1 ? 1 : tr;
            ridge = Math.sin(Math.PI * tr);
            var Lr = (0.60 + 0.30 * lt + 0.14 * lu) * (0.76 + 0.24 * ridge);
            var sl = (tr - 0.34) / 0.13;
            Lr += Math.exp(-sl * sl) * (0.06 + 0.20 * lt);
            Lr *= look.bezel;
            var km = smooth(SEAM - 0.004, SEAM + 0.004, r);
            cr += (Lr * 0.975 - cr) * km; cg += (Lr * 0.988 - cg) * km; cb += (Lr * 1.020 - cb) * km;
          }

          /* --- Saturn arcs: prismatic (Master) or hue-matched (Tool) - */
          if (r > SEAM - BLOOM) {
            var ang = fth[q];
            if (!right) ang = Math.PI - ang;
            if (!low) ang = -ang;
            var dU = wrapPi(ang - rp.aUL), dL = wrapPi(ang - rp.aLR);
            var eU = Math.exp(-(dU * dU) / sig2) * rp.kUL;
            var eL = Math.exp(-(dL * dL) / sig2) * rp.kLR;
            var env = eU + eL;
            if (env > 0.004) {
              var da = (eU * dU + eL * dL) / (env * rp.sig);
              var bias = (eL - eU) / env * 0.06;
              var la = ang - rp.rot;
              var shim = 1 + 0.11 * Math.sin(7 * la - 2 * ph) + 0.05 * Math.sin(13 * la + 3 * ph);
              var sr = (1 - r) / (1 - SEAM + BLOOM);
              var hh = 0.06 + 0.80 * sr + 0.30 * da + bias + 0.04 * Math.sin(2 * la + ph);
              if (rimRamp) tintedRim(hh, rimRamp, col);
              else spectral(hh, col);
              if (r >= SEAM) {
                var k = env * 0.92 * RIM_GAIN * shim * smooth(SEAM - 0.002, SEAM + 0.006, r); if (k > 1) k = 1;
                var lum = 0.89 + 0.30 * ridge;
                var ir = col[0] * lum, ig = col[1] * lum, ib = col[2] * lum;
                cr += ((ir > 1 ? 1 : ir) - cr) * k;
                cg += ((ig > 1 ? 1 : ig) - cg) * k;
                cb += ((ib > 1 ? 1 : ib) - cb) * k;
              } else {
                var qq = 1 - (SEAM - r) / BLOOM; qq = qq < 0 ? 0 : qq > 1 ? 1 : qq;
                var add = env * shim * gain * 0.62 * qq * qq * Math.sqrt(qq);
                if (add > 0) {
                  cr = 1 - (1 - cr) * (1 - col[0] * add);
                  cg = 1 - (1 - cg) * (1 - col[1] * add);
                  cb = 1 - (1 - cb) * (1 - col[2] * add);
                  if (mixK > 0) {
                    var mk = add * mixK; if (mk > 1) mk = 1;
                    cr += (col[0] - cr) * mk; cg += (col[1] - cg) * mk; cb += (col[2] - cb) * mk;
                  }
                }
              }
            }
          }

          if (r > SEAM - 0.012) {
            var sm = (r - SEAM) / 0.0036;
            var seam = 1 - 0.50 * Math.exp(-sm * sm);
            var lip = 1 - 0.30 * smooth(0.86, 1.0, tr);
            cr *= seam * lip; cg *= seam * lip; cb *= seam * lip;
          }
        }

        var n = (hash2(i, j) + hash2(i + 7919, j + 104729) - 1) * (1.1 + 0.9 * g) / 255;
        var o = row + i * 4;
        px[o]     = (clamp01(cr + n) * 255 + 0.5) | 0;
        px[o + 1] = (clamp01(cg + n) * 255 + 0.5) | 0;
        px[o + 2] = (clamp01(cb + n) * 255 + 0.5) | 0;
        px[o + 3] = (cov * 255 + 0.5) | 0;
      }
    }
    cx.putImageData(img, 0, 0);
    return cv;
  }

  /* ------------------------------------------------------------------ */
  /* tile (static, cached)                                               */
  /* ------------------------------------------------------------------ */
  var _noise = null;
  function noiseTile() {
    if (_noise) return _noise;
    var c = makeCanvas(256, 256), x = ctx2d(c), im = x.createImageData(256, 256), rnd = mulberry32(90210);
    for (var i = 0; i < 256 * 256; i++) {
      var v = rnd() < 0.5 ? 0 : 255;
      im.data[i * 4] = v; im.data[i * 4 + 1] = v; im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = (rnd() * 255) | 0;
    }
    x.putImageData(im, 0, 0);
    return (_noise = c);
  }

  var _tileCache = {};
  function tileLayer(S, kind, cxp, cyp, R) {
    var key = [S, kind, cxp, cyp, R].join('|');
    if (_tileCache[key]) return _tileCache[key];
    var keys = Object.keys(_tileCache);
    if (keys.length > 6) delete _tileCache[keys[0]];
    var c = makeCanvas(S, S), x = ctx2d(c);
    var dark = kind === 'dark';
    var g;

    g = x.createLinearGradient(0, 0, 0, S);
    if (dark) { g.addColorStop(0, '#191B21'); g.addColorStop(0.55, '#101116'); g.addColorStop(1, '#08090C'); }
    else { g.addColorStop(0, '#FAFBFD'); g.addColorStop(1, '#EFF2F6'); }
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    g = x.createRadialGradient(S * 0.24, S * 0.10, 0, S * 0.24, S * 0.10, S * 0.95);
    if (dark) { g.addColorStop(0, 'rgba(120,132,160,0.16)'); g.addColorStop(0.5, 'rgba(120,132,160,0.04)'); g.addColorStop(1, 'rgba(120,132,160,0)'); }
    else { g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.55, 'rgba(255,255,255,0.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    g = x.createRadialGradient(S * 0.86, S * 1.02, 0, S * 0.86, S * 1.02, S * 0.85);
    if (dark) { g.addColorStop(0, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); }
    else { g.addColorStop(0, 'rgba(206,214,226,0.42)'); g.addColorStop(1, 'rgba(206,214,226,0)'); }
    x.fillStyle = g; x.fillRect(0, 0, S, S);

    var LIP = 0.030;
    var Rw = R * (1 + LIP);
    var wall = chamberPath(cxp, cyp, R, LIP);
    softShape(x, S, chamberPath(cxp, cyp, R, -0.015), 0, R * 0.085, R * 0.16, dark ? 'rgba(0,0,0,0.60)' : 'rgba(96,108,130,0.30)');
    softShape(x, S, chamberPath(cxp, cyp, R, 0.010), 0, R * 0.030, R * 0.05, dark ? 'rgba(0,0,0,0.55)' : 'rgba(84,96,118,0.22)');
    if (dark) softShape(x, S, chamberPath(cxp, cyp, R, 0.020), 0, -R * 0.01, R * 0.20, 'rgba(150,170,215,0.13)');

    g = x.createLinearGradient(0, cyp - Rw, 0, cyp + Rw);
    if (dark) {
      g.addColorStop(0, '#020203'); g.addColorStop(0.45, '#0B0C10'); g.addColorStop(0.8, '#23262E'); g.addColorStop(1, '#3A3F4B');
    } else {
      g.addColorStop(0, '#BCC3CE'); g.addColorStop(0.38, '#D5DAE2'); g.addColorStop(0.72, '#F3F5F8'); g.addColorStop(1, '#FFFFFF');
    }
    x.fillStyle = g; x.fill(wall);
    x.lineWidth = Math.max(1, R * 0.0036);
    x.lineJoin = 'round';
    g = x.createLinearGradient(0, cyp - Rw, 0, cyp + Rw);
    if (dark) { g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(0.6, 'rgba(90,98,116,0.25)'); g.addColorStop(1, 'rgba(150,160,184,0.55)'); }
    else { g.addColorStop(0, 'rgba(120,130,148,0.50)'); g.addColorStop(0.5, 'rgba(160,170,186,0.16)'); g.addColorStop(1, 'rgba(255,255,255,1)'); }
    x.strokeStyle = g; x.stroke(wall);
    x.save();
    x.clip(wall);
    softShape(x, S, chamberPath(cxp, cyp, R, -0.002), 0, 0, R * 0.011, dark ? 'rgba(0,0,0,0.85)' : 'rgba(40,46,60,0.55)');
    x.restore();

    x.globalAlpha = dark ? 0.016 : 0.010;
    x.fillStyle = x.createPattern(noiseTile(), 'repeat');
    x.fillRect(0, 0, S, S);
    x.globalAlpha = 1;
    return (_tileCache[key] = c);
  }

  function softShape(x, S, path, dx, dy, blur, color) {
    x.save();
    var far = S * 3;
    x.shadowColor = color; x.shadowBlur = blur * 2; x.shadowOffsetX = far + dx; x.shadowOffsetY = dy;
    x.fillStyle = '#000';
    x.translate(-far, 0);
    x.fill(path);
    x.restore();
  }
  function softStroke(x, S, path, width, blur, color) {
    x.save();
    var far = S * 3;
    x.shadowColor = color; x.shadowBlur = blur * 2; x.shadowOffsetX = far; x.shadowOffsetY = 0;
    x.strokeStyle = '#000'; x.lineWidth = width; x.lineCap = 'round'; x.lineJoin = 'round';
    x.translate(-far, 0);
    x.stroke(path);
    x.restore();
  }
  function rimSpill(x, S, cxp, cyp, R, th, sig, rgb, alpha) {
    var spans = [1.30, 0.85, 0.42], i;
    for (i = 0; i < spans.length; i++) {
      softStroke(x, S, chamberRun(cxp, cyp, R, 0.030, th - spans[i] * sig, th + spans[i] * sig),
        R * 0.050, R * 0.115, 'rgba(' + rgb + ',' + (alpha / spans.length).toFixed(3) + ')');
    }
  }

  /* ------------------------------------------------------------------ */
  /* stars                                                               */
  /* ------------------------------------------------------------------ */
  var _pCache = {};
  function particleSet(density) {
    var key = String(density);
    if (_pCache[key]) return _pCache[key];
    var rnd = mulberry32(0x4E48 * 7919 + 17);
    var stars = [], n = Math.round(180 * density), i;
    for (i = 0; i < n; i++) {
      var v = rnd();
      stars.push({
        x: (rnd() * 2 - 1) * 0.94, y: -0.30 - 0.66 * rnd(), z: (rnd() * 2 - 1) * 0.92,
        size: 0.0017 * (0.55 + 0.95 * rnd() * rnd() + (rnd() < 0.05 ? 0.9 : 0)),
        a: 0.90 * (0.40 + 0.60 * rnd()),
        tint: v < 0.62 ? 0 : v < 0.83 ? 1 : 2,
        tw: 1 + ((rnd() * 3) | 0), tp: rnd() * TAU,
        amp: 0.6 + 0.8 * rnd(), dp: (rnd() - 0.5) * 0.9
      });
    }
    return (_pCache[key] = stars);
  }
  var TINTS = ['255,255,255', '214,232,255', '255,236,206'];

  function drawParticles(x, cxp, cyp, R, ph, density, spin, starGain) {
    var stars = particleSet(density);
    x.save();
    x.clip(chamberPath(cxp, cyp, R, -0.070));
    for (var i = 0; i < stars.length; i++) {
      var p = stars[i];
      var a = ph * spin + p.dp;
      var px = p.x + p.z * 0.11 * p.amp * Math.sin(a);
      var py = p.y - p.z * 0.045 * p.amp * Math.cos(a);
      var persp = 1 / (1 - 0.10 * p.z);
      var mask = smooth(-0.34, -0.50, py) * smooth(0.925, 0.84, chamberR(px, py));
      if (mask <= 0) continue;
      var depth = p.z * 0.5 + 0.5;
      var tw = 0.70 + 0.30 * Math.sin(ph * p.tw + p.tp);
      var al = p.a * (0.30 + 0.70 * depth) * tw * mask * starGain;
      var rad = p.size * R * (0.75 + 0.45 * depth) * persp;
      dot(x, cxp + px * R, cyp + py * R, rad, al, TINTS[p.tint]);
    }
    x.restore();
  }
  function dot(x, px, py, rad, al, rgb) {
    if (al <= 0.004) return;
    if (al > 1) al = 1;
    var rr = rad < 0.35 ? 0.35 : rad;
    if (rad < 0.35) al *= (rad / 0.35) * (rad / 0.35);
    if (rad > 0.9 && al > 0.30) {
      x.fillStyle = 'rgba(' + rgb + ',' + (al * 0.16).toFixed(3) + ')';
      x.beginPath(); x.arc(px, py, rr * 2.6, 0, TAU); x.fill();
    }
    x.fillStyle = 'rgba(' + rgb + ',' + al.toFixed(3) + ')';
    x.beginPath(); x.arc(px, py, rr, 0, TAU); x.fill();
  }

  /* ------------------------------------------------------------------ */
  /* NH bars / sculpted emblems                                          */
  /* ------------------------------------------------------------------ */
  function markGeom(cxp, cyp, R, reach, emb) {
    var k = (R * reach) / emb.reach;
    return { k: k, mx: cxp - emb.w * k / 2, my: cyp - emb.h * k / 2, emb: emb };
  }
  function markTransform(x, g) { x.translate(g.mx, g.my); x.scale(g.k, g.k); }

  function markShadow(x, S, g, color, blur, ox, oy) {
    x.save();
    var far = S * 3;
    x.shadowColor = color; x.shadowBlur = blur * 2; x.shadowOffsetX = far + ox; x.shadowOffsetY = oy;
    x.translate(-far, 0);
    markTransform(x, g);
    x.fillStyle = '#000';
    x.fill(g.emb.path2d, g.emb.fillRule);
    x.restore();
  }
  function innerEdge(x, S, g, color, blur, ox, oy) {
    x.save();
    markTransform(x, g);
    x.clip(g.emb.path2d, g.emb.fillRule);
    x.setTransform(1, 0, 0, 1, 0, 0);
    var far = S * 3;
    x.shadowColor = color; x.shadowBlur = blur * 2; x.shadowOffsetX = far + ox; x.shadowOffsetY = oy;
    var inv = new Path2D();
    inv.rect(-far - S, -S, S * 3, S * 3);
    var m = new DOMMatrix([g.k, 0, 0, g.k, g.mx - far, g.my]);
    inv.addPath(g.emb.path2d, m);
    x.fillStyle = '#000';
    x.fill(inv, 'evenodd');
    x.restore();
  }

  var MARKS = {
    light: {
      fill: [0.00, '#FAFBFD', 0.12, '#EEF1F5', 0.50, '#D8DDE5', 0.84, '#BFC6D1', 1.00, '#AEB6C4'],
      halo: {
        soft: [['rgba(255,255,255,0.30)', 9], ['rgba(255,255,255,0.85)', 3.4], ['rgba(255,255,255,0.95)', 1.7]]
      },
      seat: 'rgba(14,18,30,0.34)',
      sheen: [0.30, 0.08],
      rim: 'rgba(255,255,255,0.46)',
      edges: [
        ['rgba(255,255,255,0.55)', 5.0, 4.6, 0],
        ['rgba(22,28,44,0.16)', 5.0, -4.6, 0],
        ['rgba(20,26,42,0.42)', 3.2, 0, -3.4],
        ['rgba(20,26,42,0.22)', 1.6, -1.6, 0],
        ['rgba(255,255,255,0.95)', 1.0, 1.5, 0],
        ['rgba(255,255,255,1)', 1.3, 0, 3.0],
        ['rgba(255,255,255,1)', 0.6, 0, 1.6]
      ]
    },
    dark: {
      fill: [0.00, '#3B404B', 0.10, '#2A2E37', 0.46, '#191B21', 0.84, '#0E0F13', 1.00, '#090A0D'],
      halo: {
        soft: [['rgba(255,255,255,0.55)', 5], ['rgba(255,255,255,0.95)', 1.6]],
        crisp: [['rgba(214,228,255,0.30)', 11], ['rgba(255,255,255,0.80)', 3.4], ['rgba(255,255,255,1)', 1.5]]
      },
      line: { crisp: ['rgba(246,249,255,0.96)', 1.35] },
      seat: null,
      sheen: [0.085, 0.025],
      rim: 'rgba(214,224,246,0.16)',
      edges: [
        ['rgba(196,208,236,0.20)', 5.0, 4.6, 0],
        ['rgba(0,0,0,0.34)', 5.0, -4.6, 0],
        ['rgba(0,0,0,0.60)', 3.2, 0, -3.4],
        ['rgba(0,0,0,0.34)', 1.6, -1.6, 0],
        ['rgba(214,224,246,0.42)', 1.0, 1.5, 0],
        ['rgba(255,255,255,0.62)', 1.3, 0, 3.0],
        ['rgba(255,255,255,0.70)', 0.6, 0, 1.6]
      ]
    }
  };

  function drawBars(x, S, cxp, cyp, R, ph, o) {
    var st = MARKS[o.mark] || MARKS.light;
    var emb = getEmblem(o.emblem, !!o.checklist);
    var g = markGeom(cxp, cyp, R, o.reach, emb);
    var k = g.k, u = R / (1024 * CHAMBER);
    var top = g.my, bot = g.my + emb.h * k, left = g.mx, right = g.mx + emb.w * k;
    var gr, i, e;

    if (o.shadow) {
      x.save();
      x.clip(chamberPath(cxp, cyp, R, -0.050));
      markShadow(x, S, g, o.dark ? 'rgba(0,0,0,0.50)' : 'rgba(8,10,18,0.30)', 28 * u, 0, 20 * u);
      markShadow(x, S, g, o.dark ? 'rgba(0,0,0,0.55)' : 'rgba(8,10,18,0.40)', 9 * u, 0, 8 * u);
      x.restore();
    }

    var halo = st.halo[o.halo] || st.halo.soft;
    for (i = 0; i < halo.length; i++) markShadow(x, S, g, halo[i][0], halo[i][1] * u, 0, 0);
    var line = st.line && st.line[o.halo];
    if (line) {
      x.save(); markTransform(x, g);
      x.lineJoin = 'round';
      x.strokeStyle = line[0]; x.lineWidth = (2 * line[1] * u) / k; x.stroke(emb.path2d);
      x.restore();
    }

    if (st.seat) {
      x.save(); markTransform(x, g);
      x.lineJoin = 'round';
      x.strokeStyle = st.seat; x.lineWidth = (2.0 * u) / k; x.stroke(emb.path2d);
      x.restore();
    }

    x.save();
    markTransform(x, g);
    x.clip(emb.path2d, emb.fillRule);
    x.setTransform(1, 0, 0, 1, 0, 0);

    gr = x.createLinearGradient(0, top, 0, bot);
    for (i = 0; i < st.fill.length; i += 2) gr.addColorStop(st.fill[i], st.fill[i + 1]);
    x.fillStyle = gr; x.fillRect(left - 2, top - 2, right - left + 4, bot - top + 4);

    var sweep = cxp + Math.sin(ph) * R * 0.46 - R * 0.10;
    x.save();
    x.translate(sweep, cyp); x.rotate(-0.36);
    gr = x.createLinearGradient(-R * 0.24, 0, R * 0.24, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.5, 'rgba(255,255,255,' + (st.sheen[0] + st.sheen[1] * Math.cos(ph)).toFixed(3) + ')');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(-R * 0.24, -R * 1.2, R * 0.48, R * 2.4);
    x.restore();
    x.restore();

    x.save(); markTransform(x, g); x.clip(emb.path2d, emb.fillRule);
    x.lineJoin = 'round';
    x.strokeStyle = st.rim; x.lineWidth = (4.4 * u) / k; x.stroke(emb.path2d);
    x.restore();
    for (i = 0; i < st.edges.length; i++) {
      e = st.edges[i];
      innerEdge(x, S, g, e[0], e[1] * u, e[2] * u, e[3] * u);
    }
  }

  /* ------------------------------------------------------------------ */
  /* post looks                                                          */
  /* ------------------------------------------------------------------ */
  function postLook(x, S, kind, tint) {
    var im = x.getImageData(0, 0, S, S), p = im.data, n = p.length, i, L;
    if (kind === 'tinted') {
      var tc = parseColor(tint);
      for (i = 0; i < n; i += 4) {
        L = (0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2]) / 255;
        L = Math.pow(L, 0.92);
        p[i] = L * tc[0] + L * L * (255 - tc[0]) * 0.30;
        p[i + 1] = L * tc[1] + L * L * (255 - tc[1]) * 0.30;
        p[i + 2] = L * tc[2] + L * L * (255 - tc[2]) * 0.30;
      }
    } else {
      for (i = 0; i < n; i += 4) {
        L = (0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2]) / 255;
        L = 0.50 + 0.50 * L;
        L = L * L * (3 - 2 * L) * 0.55 + L * 0.45;
        p[i] = L * 247; p[i + 1] = L * 250; p[i + 2] = L * 255;
      }
    }
    x.putImageData(im, 0, 0);
    if (kind === 'clear') {
      var g = x.createLinearGradient(0, 0, 0, S);
      g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.22, 'rgba(255,255,255,0.06)');
      g.addColorStop(0.80, 'rgba(120,134,160,0.00)'); g.addColorStop(1, 'rgba(120,134,160,0.20)');
      x.fillStyle = g; x.fillRect(0, 0, S, S);
    }
  }

  /* ------------------------------------------------------------------ */
  /* compose                                                             */
  /* ------------------------------------------------------------------ */
  function compose(S, o) {
    var M = o.M;
    var c = makeCanvas(S, S);
    var x = ctx2d(c, { willReadFrequently: !!M.post });
    var cxp = S / 2, cyp = S / 2;
    var R = S * o.ch;
    var ph = TAU * o.t;
    var dark = M.tile === 'dark';
    var atmos = (o.atmosphere && ATMOSPHERES[o.atmosphere]) || null;

    if (o.clip) {
      x.save(); x.scale(S / 1024, S / 1024); x.clip(new Path2D(IOS_SQUIRCLE)); x.setTransform(1, 0, 0, 1, 0, 0);
    }

    if (M.flat) {
      var embFlat = getEmblem(o.emblem, !!o.checklist);
      var gm = markGeom(cxp, cyp, R, 0.80, embFlat);
      x.save(); markTransform(x, gm); x.fillStyle = '#FFFFFF'; x.fill(embFlat.path2d, embFlat.fillRule); x.restore();
    } else {
      if (M.bg) {
        x.drawImage(tileLayer(S, M.tile, cxp, cyp, R), 0, 0);
        if (dark) {
          var rp = rimParams(ph);
          var spUL = (atmos && !atmos.prismatic) ? atmos.spillUL : '255,170,112';
          var spLR = (atmos && !atmos.prismatic) ? atmos.spillLR : '104,160,255';
          rimSpill(x, S, cxp, cyp, R, rp.aUL, rp.sig, spUL, 0.30 * RIM_GAIN * rp.kUL);
          rimSpill(x, S, cxp, cyp, R, rp.aLR, rp.sig, spLR, 0.33 * RIM_GAIN * rp.kLR);
        }
        var D = Math.max(8, 2 * Math.ceil(R));
        var look = LOOKS[M.look] || LOOKS.smoke;
        var chamber = renderChamber(D, ph, look, atmos, dark);
        x.drawImage(chamber, cxp - R, cyp - R, R * 2, R * 2);
        var starGain = (atmos && !atmos.prismatic) ? atmos.stars : look.stars;
        if (o.particles > 0) drawParticles(x, cxp, cyp, R, ph, o.particles, o.spin, starGain);
      }
      if (M.bars) {
        drawBars(x, S, cxp, cyp, R, ph, { reach: MARK_REACH, shadow: M.bg, dark: dark, mark: M.mark, halo: M.halo, emblem: o.emblem, checklist: !!o.checklist });
      }
      if (M.post) postLook(x, S, M.post, o.tint);
    }
    if (o.clip) x.restore();
    return c;
  }

  function halve(c) {
    var h = makeCanvas(c.width / 2, c.height / 2), x = ctx2d(h);
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(c, 0, 0, h.width, h.height);
    return h;
  }

  function renderIcon(ctx, size, opts) {
    opts = opts || {};
    var mode = opts.mode || 'default';
    var M = MODES[mode];
    if (!M) throw new Error('NHIconEngine: unknown mode "' + mode + '"');
    var t = +opts.t || 0;
    t = t - Math.floor(t);
    var ss = opts.ss === 2 || opts.ss === 4 ? opts.ss : 1;
    var spin = Math.round(opts.spin == null ? 1 : opts.spin);
    var o = {
      M: M, t: t, clip: !!opts.clipSquircle,
      ch: opts.chamberScale > 0 ? +opts.chamberScale : opts.orbScale > 0 ? +opts.orbScale : M.ch,
      particles: opts.particles == null ? 1 : Math.max(0, +opts.particles),
      spin: spin, tint: opts.tint || '#8FC2FF',
      emblem: opts.emblem || 'nh',
      atmosphere: opts.atmosphere || null,
      checklist: !!opts.checklist
    };
    var S = Math.round(size * ss);
    var c = compose(S, o);
    while (c.width > size && c.width % 2 === 0 && c.width / 2 >= size) c = halve(c);
    ctx.save();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(c, 0, 0, size, size);
    ctx.restore();
    return ctx;
  }

  root.NHIconEngine = {
    renderIcon: renderIcon,
    modes: Object.keys(MODES),
    emblems: Object.keys(EMBLEM_DEFS),
    atmospheres: Object.keys(ATMOSPHERES),
    getEmblem: getEmblem,
    LOOP_SECONDS: LOOP_SECONDS,
    NH_PATH: NH_PATH,
    NH_W: NH_W,
    NH_H: NH_H,
    IOS_SQUIRCLE: IOS_SQUIRCLE,
    CHAMBER: CHAMBER,
    chamberPath: chamberPath,
    version: '3.0.0'
  };
})(typeof window !== 'undefined' ? window : globalThis);
