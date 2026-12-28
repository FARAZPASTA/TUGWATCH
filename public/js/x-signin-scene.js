/* ═══════════════════════════════════════════════════════════════════════
   🌊 Sign-in scene (9.99.59) — desktop only, loaded on demand by
   03-99zzy-signin-scene.js; phones never download this file.
   Night dock (dark theme) / sunlit water (light theme): twin azimuth Kort
   thrusters seen from astern. Adapted from the "Night Dock Azimuth Kort 3D"
   page: own login bar, theme button, pulsing dot and blur removed; fewer
   particles; 30 frames a second; follows TugWatch's theme; pauses when the
   tab is hidden; stops and removes itself once signed in; a still picture
   only when the computer is set to reduce motion.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__twScene) return; window.__twScene = 1; window.__twSceneLast = 0;
  /* Firefox draws canvas far slower than Safari/Chrome (no GPU help on Mac): lighter settings there */
  var FF = /firefox/i.test(navigator.userAgent) || window.__twSceneFF === 1;
  if (FF) window.__twSceneLite = 1;
  /* Firefox on Mac can't draw this live smoothly (no graphics-chip help for canvas) —
     it plays a 10-second recording of the same scene instead; video is decoded on the
     graphics chip, so it is smooth and almost free. Dark / light follow the theme. */
  if (FF && !window.__twSceneRecDt) {
    var vh = document.getElementById('login-screen'); if (!vh) { window.__twScene = 0; return; }
    var dark = function () { return document.documentElement.getAttribute('data-theme') === 'dark'; };
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var v = document.createElement('video'); v.id = 'tw-scene'; v.setAttribute('aria-hidden', 'true');
    v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = !still; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:left center;display:block;z-index:0;pointer-events:none';
    var cur = '';
    var pick = function () { var t = dark() ? 'dark' : 'light'; if (t === cur) return; cur = t; v.poster = 'media/signin-' + t + '.jpg'; v.innerHTML = '<source src="media/signin-' + t + '.mp4" type="video/mp4"><source src="media/signin-' + t + '.webm" type="video/webm">'; v.load(); if (!still) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } };
    pick(); vh.insertBefore(v, vh.firstChild); vh.classList.add('tw-scene-on');
    var shownV = function () { var cs = getComputedStyle(vh); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; };
    var vis = function () { if (still) return; if (document.hidden) v.pause(); else { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } };
    document.addEventListener('visibilitychange', vis);
    var tick = setInterval(function () {
      if (!shownV()) { clearInterval(tick); document.removeEventListener('visibilitychange', vis); v.pause(); v.innerHTML = ''; try { v.load(); } catch (e) {} if (v.parentNode) v.parentNode.removeChild(v); vh.classList.remove('tw-scene-on'); vh.style.removeProperty('background'); window.__twScene = 0; return; }
      pick();
    }, 700);
    /* safety net: if the video has not started within 4 s (blocked, or failed to load), show the scene as a still picture */
    var still2 = function (why) { window.__twSceneErr = why; vh.style.setProperty('background', '#02060d url(media/signin-' + (dark() ? 'dark' : 'light') + '.jpg) left center / cover no-repeat', 'important'); v.style.display = 'none'; };
    v.addEventListener('error', function () { still2('video error'); }, true);
    setTimeout(function () { if (!still && (v.readyState < 2 || v.currentTime < 0.05)) { var pr = v.play(); if (pr && pr.catch) pr.catch(function (e) { still2('play blocked: ' + (e && e.name)); }); setTimeout(function () { if (v.currentTime < 0.05) still2('did not start'); }, 1500); } }, 4000);
    window.__twSceneStop = function () { clearInterval(tick); if (v.parentNode) v.parentNode.removeChild(v); vh.classList.remove('tw-scene-on'); vh.style.removeProperty('background'); window.__twScene = 0; };
    return;
  }

    // =========================================================================
    // COLOR INTERPOLATION & DUAL PALETTES (Dark Night Dock <-> Light Daylight)
    // =========================================================================
    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    function lerpRgb(c1, c2, t, alpha = null) {
      const r = Math.round(lerp(c1[0], c2[0], t));
      const g = Math.round(lerp(c1[1], c2[1], t));
      const b = Math.round(lerp(c1[2], c2[2], t));
      if (alpha === null) return `rgb(${r},${g},${b})`;
      return `rgba(${r},${g},${b},${alpha})`;
    }

    const PALETTES = {
      dark: {
        bgTop: '#02060d',
        bgMid: '#03111c',
        bgDeep: '#041720',
        bgBot: '#062028',
        floodCore: 'rgba(218, 248, 255, 0.44)',
        floodMid: 'rgba(64, 192, 238, 0.16)',
        floodEdge: 'rgba(12, 86, 120, 0.0)',
        godRay: 'rgba(196, 242, 255, 0.075)',
        sunRay: 'rgba(200, 246, 255, 0.0)',
        lensCore: 'rgba(248, 253, 255, 0.99)',
        fixtureBody: '#1e293b',
        fixtureRim: '#64748b',
        fogColor: 'rgba(3, 18, 26, 0.46)',
        hullUpper: '#0b1e2f',
        hullWetSheen: 'rgba(148, 212, 242, 0.22)',
        waterlinePatina: 'rgba(12, 28, 22, 0.36)',
        patina: 'rgba(34, 10, 8, 0.34)',
        oxideLight: '#8c3427',
        oxideMain: '#7a2b20',
        oxideMid: '#612017',
        oxideDark: '#4a1610',
        oxideShadow: '#240a07',
        oxideEdge: 'rgba(235, 182, 168, 0.48)',
        linerHi: '#b4c6d8',
        linerMid: '#4e6274',
        linerLow: '#111d28',
        innerAbyss: '#040b12',
        innerRim: 'rgba(210, 238, 255, 0.58)',
        bronzeGlint: 'rgba(201, 160, 89, 0.22)',
        bronzeSpec: '#fff2cc',
        bronzeHi: '#e2c078',
        bronzeGold: '#c49848',
        bronzeMid: '#8c6830',
        bronzeDark: '#5e461f',
        bronzeLow: '#2e200b',
        vortexSpec: 'rgba(224, 248, 255, 0.50)',
        anodeFill: '#cbd5e1',
        anodeStroke: '#475569',
        weldSeam: 'rgba(20, 6, 4, 0.84)',
        weldBead: 'rgba(164, 82, 70, 0.34)',
        plumeCore: 'rgba(228, 248, 255, 0.46)',
        plumeMid: 'rgba(72, 194, 232, 0.24)',
        plumeEdge: 'rgba(14, 122, 174, 0.06)',
        streak: 'rgba(224, 246, 255, 0.40)',
        foamSpec: 'rgba(236, 250, 255, 0.55)',
        siltEmerald: 'rgba(16, 98, 84, 0.32)',
        siltOlive: 'rgba(64, 96, 56, 0.24)',
        siltAmber: 'rgba(154, 108, 42, 0.22)',
        siltDark: 'rgba(14, 26, 28, 0.36)',
        particulate: 'rgba(194, 228, 246, 0.22)',
        particulateLit: 'rgba(238, 252, 255, 0.86)',
        bokehColor: 'rgba(176, 232, 248, 0.22)',
        caustic: 'rgba(196, 240, 255, 0.36)',
        causticFine: 'rgba(224, 248, 255, 0.44)',
        sealSheen: 'rgba(186, 232, 253, 0.52)',
        lightAmbient: 0.20,
        specBoost: 1.05
      },
      light: {
        bgTop: '#1e7a8c',
        bgMid: '#186a7c',
        bgDeep: '#145c6e',
        bgBot: '#0b3d4c',
        floodCore: 'rgba(218, 248, 255, 0.0)',
        floodMid: 'rgba(64, 192, 238, 0.0)',
        floodEdge: 'rgba(12, 86, 120, 0.0)',
        godRay: 'rgba(196, 242, 255, 0.0)',
        sunRay: 'rgba(224, 250, 255, 0.14)',
        lensCore: 'rgba(248, 253, 255, 0.0)',
        fixtureBody: '#334155',
        fixtureRim: '#94a3b8',
        fogColor: 'rgba(11, 61, 76, 0.32)',
        hullUpper: '#1d495e',
        hullWetSheen: 'rgba(224, 248, 255, 0.28)',
        waterlinePatina: 'rgba(20, 48, 44, 0.24)',
        patina: 'rgba(54, 18, 14, 0.24)',
        oxideLight: '#a64436',
        oxideMain: '#8c3529',
        oxideMid: '#72281e',
        oxideDark: '#581c14',
        oxideShadow: '#320e09',
        oxideEdge: 'rgba(255, 224, 212, 0.52)',
        linerHi: '#d4e2ee',
        linerMid: '#6d8498',
        linerLow: '#243848',
        innerAbyss: '#0c2736',
        innerRim: 'rgba(232, 248, 255, 0.62)',
        bronzeGlint: 'rgba(224, 184, 108, 0.24)',
        bronzeSpec: '#fff6d8',
        bronzeHi: '#e8c982',
        bronzeGold: '#cfa454',
        bronzeMid: '#9a7438',
        bronzeDark: '#6c5024',
        bronzeLow: '#3a2910',
        vortexSpec: 'rgba(238, 252, 255, 0.58)',
        anodeFill: '#e2e8f0',
        anodeStroke: '#475569',
        weldSeam: 'rgba(28, 9, 7, 0.62)',
        weldBead: 'rgba(208, 130, 118, 0.32)',
        plumeCore: 'rgba(240, 252, 255, 0.58)',
        plumeMid: 'rgba(132, 218, 238, 0.28)',
        plumeEdge: 'rgba(30, 122, 140, 0.06)',
        streak: 'rgba(240, 252, 255, 0.52)',
        foamSpec: 'rgba(245, 253, 255, 0.62)',
        siltEmerald: 'rgba(32, 128, 118, 0.26)',
        siltOlive: 'rgba(92, 132, 88, 0.22)',
        siltAmber: 'rgba(182, 144, 84, 0.18)',
        siltDark: 'rgba(18, 62, 72, 0.22)',
        particulate: 'rgba(218, 246, 252, 0.28)',
        particulateLit: 'rgba(218, 246, 252, 0.28)',
        bokehColor: 'rgba(220, 250, 255, 0.24)',
        caustic: 'rgba(228, 250, 255, 0.50)',
        causticFine: 'rgba(242, 253, 255, 0.58)',
        sealSheen: 'rgba(224, 246, 255, 0.56)',
        lightAmbient: 0.44,
        specBoost: 0.68
      }
    };

    function getDynamicPalette(lightMix) {
      if (lightMix <= 0.004) return PALETTES.dark;
      if (lightMix >= 0.996) return PALETTES.light;
      return {
        ...PALETTES.dark,
        bgTop: lerpRgb([2, 6, 13], [30, 122, 140], lightMix),
        bgMid: lerpRgb([3, 17, 28], [24, 106, 124], lightMix),
        bgDeep: lerpRgb([4, 23, 32], [20, 92, 110], lightMix),
        bgBot: lerpRgb([6, 32, 40], [11, 61, 76], lightMix),
        fogColor: lerpRgb([3, 18, 26], [11, 61, 76], lightMix, lerp(0.46, 0.32, lightMix)),
        hullUpper: lerpRgb([11, 30, 47], [29, 73, 94], lightMix),
        oxideLight: lerpRgb([140, 52, 39], [166, 68, 54], lightMix),
        oxideMain: lerpRgb([122, 43, 32], [140, 53, 41], lightMix),
        oxideMid: lerpRgb([97, 32, 23], [114, 40, 30], lightMix),
        oxideDark: lerpRgb([74, 22, 16], [88, 28, 20], lightMix),
        oxideShadow: lerpRgb([36, 10, 7], [50, 14, 9], lightMix),
        linerHi: lerpRgb([180, 198, 216], [212, 226, 238], lightMix),
        linerMid: lerpRgb([78, 98, 116], [109, 132, 152], lightMix),
        linerLow: lerpRgb([17, 29, 40], [36, 56, 72], lightMix),
        innerAbyss: lerpRgb([4, 11, 18], [12, 39, 54], lightMix),
        siltEmerald: lerpRgb([16, 98, 84], [32, 128, 118], lightMix, lerp(0.32, 0.26, lightMix)),
        siltOlive: lerpRgb([64, 96, 56], [92, 132, 88], lightMix, lerp(0.24, 0.22, lightMix)),
        siltAmber: lerpRgb([154, 108, 42], [182, 144, 84], lightMix, lerp(0.22, 0.18, lightMix)),
        siltDark: lerpRgb([14, 26, 28], [18, 62, 72], lightMix, lerp(0.36, 0.22, lightMix)),
        caustic: lerpRgb([196, 240, 255], [228, 250, 255], lightMix, lerp(0.36, 0.50, lightMix)),
        lightAmbient: lerp(0.20, 0.44, lightMix),
        specBoost: lerp(1.05, 0.68, lightMix)
      };
    }

    // =========================================================================
    // GLOBAL STATE, CANVAS SETUP & PROCEDURAL STEEL MICRO-TEXTURE
    // =========================================================================
    const host = document.getElementById('login-screen'); if (!host) return;
    const canvas = document.createElement('canvas'); canvas.id = 'tw-scene'; canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;z-index:0;pointer-events:none';
    host.insertBefore(canvas, host.firstChild);
    const ctx = canvas.getContext('2d', { alpha: false });

    let W = window.innerWidth;
    let H = window.innerHeight;
    let DPR = FF ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    let time = 0;

    let currentTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    let floodlightPower = currentTheme === 'dark' ? 1.0 : 0.0; // 1.0 = Night Dock LEDs ON, 0.0 = Sunlit Daylight LEDs OFF
    let C = PALETTES.dark;

    const pointer = { nx: 0, ny: 0, snx: 0, sny: 0 };

    let steelPattern = null;
    let particulates = [];
    let siltClouds = [];
    let shearStreaks = [];
    let foamBubbles = [];
    let bokehSpecks = [];

    function buildSteelMicroTexture() {
      const pCanvas = document.createElement('canvas');
      pCanvas.width = 96;
      pCanvas.height = 96;
      const pCtx = pCanvas.getContext('2d');
      for (let i = 0; i < 420; i++) {
        const px = Math.random() * 96;
        const py = Math.random() * 96;
        const len = 3 + Math.random() * 14;
        const dark = Math.random() > 0.45;
        pCtx.fillStyle = dark ? 'rgba(0, 0, 0, 0.065)' : 'rgba(255, 220, 200, 0.045)';
        pCtx.fillRect(px, py, len, 1);
      }
      for (let i = 0; i < 160; i++) {
        pCtx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        pCtx.fillRect(Math.random() * 96, Math.random() * 96, 1.5, 1.5);
      }
      steelPattern = ctx.createPattern(pCanvas, 'repeat');
    }

    function initParticles() {
      particulates = [];
      for (let i = 0; i < 120; i++) {
        particulates.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 0.4 + Math.random() * 1.15,
          vx: (Math.random() - 0.5) * 0.20,
          vy: 0.06 + Math.random() * 0.26,
          a: 0.14 + Math.random() * 0.36,
          twinkle: Math.random() * Math.PI * 2
        });
      }

      siltClouds = [];
      for (let i = 0; i < 20; i++) {
        siltClouds.push({
          ox: (Math.random() - 0.5) * 700,
          oy: 92 + Math.random() * 200,
          r: 82 + Math.random() * 118,
          speed: 0.20 + Math.random() * 0.34,
          phase: Math.random() * Math.PI * 2,
          tone: i % 4
        });
      }

      shearStreaks = [];
      for (let i = 0; i < 100; i++) {
        shearStreaks.push({
          t: Math.random(),
          lane: (Math.random() - 0.5) * 2,
          nozzle: i % 2,
          speed: 0.52 + Math.random() * 0.78,
          len: 14 + Math.random() * 40,
          a: 0.14 + Math.random() * 0.34,
          w: 0.55 + Math.random() * 1.0
        });
      }

      foamBubbles = [];
      for (let i = 0; i < 70; i++) {
        foamBubbles.push({
          t: Math.random(),
          lane: (Math.random() - 0.5) * 1.85,
          nozzle: i % 2,
          speed: 0.45 + Math.random() * 0.65,
          r: 0.7 + Math.random() * 1.6,
          a: 0.18 + Math.random() * 0.36,
          phase: Math.random() * Math.PI * 2
        });
      }

      bokehSpecks = [];
      for (let i = 0; i < 12; i++) {
        bokehSpecks.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 8 + Math.random() * 16,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.18,
          a: 0.10 + Math.random() * 0.18,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      DPR = FF ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(W * DPR);
      canvas.height = Math.floor(H * DPR);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      if (!steelPattern) buildSteelMicroTexture();
      initParticles();
      if (FF) { particulates = particulates.slice(0, 50); siltClouds = siltClouds.slice(0, 10); shearStreaks = shearStreaks.slice(0, 50); foamBubbles = foamBubbles.slice(0, 36); bokehSpecks = bokehSpecks.slice(0, 6); }
    }

    var onResize = function () { resize(); }; window.addEventListener('resize', onResize);
    var onMove = (e) => { pointer.nx = (e.clientX / W) * 2 - 1; pointer.ny = (e.clientY / H) * 2 - 1; };
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mouseleave', () => {
      pointer.nx = 0;
      pointer.ny = 0;
    });

    // =========================================================================
    // TRUE 3D SOFTWARE-RASTERIZED 4-BLADE KAPLAN PROPELLER (14x10 Smooth Mesh)
    // =========================================================================
    const RADIAL_SEGS = FF ? 8 : 14;
    const CHORD_SEGS = FF ? 6 : 10;

    function buildKaplanBladeGrid(hand) {
      const verts = [];
      for (let i = 0; i <= RADIAL_SEGS; i++) {
        const v = i / RADIAL_SEGS; // 0 = root, 1 = outer tip
        const r = 0.24 + 0.74 * v; // ~2% clearance inside Kort nozzle liner
        const chord = 0.22 + 0.77 * Math.pow(v, 0.54) * (1 - 0.045 * Math.pow(v, 3));
        const skew = hand * (0.145 * Math.sin(v * Math.PI * 0.86) + 0.075 * v * v);
        const pitch = hand * (1.04 - 0.55 * v);
        const cosP = Math.cos(pitch);
        const sinP = Math.sin(pitch);

        const row = [];
        for (let j = 0; j <= CHORD_SEGS; j++) {
          const u = j / CHORD_SEGS; // 0 = leading edge, 1 = trailing edge
          const localX = (u - 0.5) * chord + skew;
          const thicknessEnv = Math.sin(u * Math.PI) * (0.042 + 0.032 * (1 - v));
          const camber = Math.sin(u * Math.PI) * 0.058 * (1 - 0.32 * v) + thicknessEnv * 0.45;
          const x = localX * cosP - camber * sinP;
          const z = localX * sinP + camber * cosP;
          const y = r - (v > 0.90 ? 0.038 * Math.pow(u - 0.5, 2) * 4 : 0);
          row.push({ x, y, z, u, v });
        }
        verts.push(row);
      }
      return verts;
    }

    const bladeGridPort = buildKaplanBladeGrid(1);
    const bladeGridStbd = buildKaplanBladeGrid(-1);

    function drawSoftware3DKaplanPropeller(cx, cy, rInner, yawAng, spinAngle, hand, s) {
      const grid = hand > 0 ? bladeGridPort : bladeGridStbd;
      const cosY = Math.cos(yawAng);
      const sinY = Math.sin(yawAng);
      const focal = 4.6;
      const lightMix = 1.0 - floodlightPower;

      // Key light: overhead cool-cyan submerged LED floodlight
      const lLen = Math.hypot(0.18, -0.78, 0.60);
      const lx = 0.18 / lLen, ly = -0.78 / lLen, lz = 0.60 / lLen;
      const hx = lx, hy = ly, hz = lz + 1.0;
      const hLen = Math.hypot(hx, hy, hz);
      const Hx = hx / hLen, Hy = hy / hLen, Hz = hz / hLen;

      // Bounce fill light: warm-amber scatter rising from harbor silt wash
      const bLen = Math.hypot(-0.22, 0.85, 0.46);
      const bx = -0.22 / bLen, by = 0.85 / bLen, bz = 0.46 / bLen;

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, rInner * Math.max(0.76, Math.abs(cosY)) * 0.985, rInner * 0.985, 0, 0, Math.PI * 2);
      ctx.clip();

      // Delicate low-opacity tip-arc motion blur streaks (keeps blades razor-sharp)
      for (let b = 0; b < 4; b++) {
        const tipAng = spinAngle + (b / 4) * Math.PI * 2 - Math.PI * 0.5;
        ctx.beginPath();
        ctx.ellipse(
          cx, cy,
          rInner * 0.96 * Math.max(0.76, Math.abs(cosY)), rInner * 0.96, 0,
          tipAng - 0.26 * hand, tipAng + 0.04 * hand, hand < 0
        );
        ctx.strokeStyle = 'rgba(228, 195, 123, 0.08)';
        ctx.lineWidth = Math.max(1.8, 3.6 * s);
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(
          cx, cy,
          rInner * 0.92 * Math.max(0.76, Math.abs(cosY)), rInner * 0.92, 0,
          tipAng - 0.18 * hand, tipAng + 0.03 * hand, hand < 0
        );
        ctx.strokeStyle = 'rgba(255, 245, 214, 0.05)';
        ctx.lineWidth = Math.max(1.0, 2.0 * s);
        ctx.stroke();
      }

      // Transform all 4 blades' 14x10 quad meshes by live spinAngle & yawAng
      const quads = [];
      for (let b = 0; b < 4; b++) {
        const bAng = spinAngle + (b / 4) * Math.PI * 2;
        const cosS = Math.cos(bAng);
        const sinS = Math.sin(bAng);

        const tVerts = new Array(RADIAL_SEGS + 1);
        for (let i = 0; i <= RADIAL_SEGS; i++) {
          const row = new Array(CHORD_SEGS + 1);
          for (let j = 0; j <= CHORD_SEGS; j++) {
            const p = grid[i][j];
            const sx = p.x * cosS - p.y * sinS;
            const sy = p.x * sinS + p.y * cosS;
            const sz = p.z;
            const wx = sx * cosY + sz * sinY;
            const wy = sy;
            const wz = -sx * sinY + sz * cosY;
            const persp = focal / (focal - wz);
            row[j] = {
              wx, wy, wz,
              px: cx + wx * rInner * persp,
              py: cy + wy * rInner * persp
            };
          }
          tVerts[i] = row;
        }

        // Smooth averaged vertex normals to eliminate faceting
        const vNorms = new Array(RADIAL_SEGS + 1);
        for (let i = 0; i <= RADIAL_SEGS; i++) {
          vNorms[i] = new Array(CHORD_SEGS + 1);
          for (let j = 0; j <= CHORD_SEGS; j++) {
            const pL = tVerts[i][Math.max(0, j - 1)];
            const pR = tVerts[i][Math.min(CHORD_SEGS, j + 1)];
            const pD = tVerts[Math.max(0, i - 1)][j];
            const pU = tVerts[Math.min(RADIAL_SEGS, i + 1)][j];
            const ux = pR.wx - pL.wx, uy = pR.wy - pL.wy, uz = pR.wz - pL.wz;
            const vx = pU.wx - pD.wx, vy = pU.wy - pD.wy, vz = pU.wz - pD.wz;
            let nx = uy * vz - uz * vy;
            let ny = uz * vx - ux * vz;
            let nz = ux * vy - uy * vx;
            const nLen = Math.hypot(nx, ny, nz) || 1;
            nx /= nLen; ny /= nLen; nz /= nLen;
            if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
            vNorms[i][j] = { nx, ny, nz };
          }
        }

        for (let i = 0; i < RADIAL_SEGS; i++) {
          for (let j = 0; j < CHORD_SEGS; j++) {
            const p0 = tVerts[i][j];
            const p1 = tVerts[i][j + 1];
            const p2 = tVerts[i + 1][j + 1];
            const p3 = tVerts[i + 1][j];

            const n0 = vNorms[i][j], n1 = vNorms[i][j + 1], n2 = vNorms[i + 1][j + 1], n3 = vNorms[i + 1][j];
            let nx = (n0.nx + n1.nx + n2.nx + n3.nx) * 0.25;
            let ny = (n0.ny + n1.ny + n2.ny + n3.ny) * 0.25;
            let nz = (n0.nz + n1.nz + n2.nz + n3.nz) * 0.25;
            const nLen = Math.hypot(nx, ny, nz) || 1;
            nx /= nLen; ny /= nLen; nz /= nLen;

            const diffKey = Math.max(0, nx * lx + ny * ly + nz * lz);
            const specKey = Math.pow(Math.max(0, nx * Hx + ny * Hy + nz * Hz), 24) * C.specBoost;
            const diffBounce = Math.max(0, nx * bx + ny * by + nz * bz) * 0.32;
            const rim = Math.pow(1 - Math.abs(nz), 2.4) * 0.30;
            const keyWeight = 0.28 + 0.72 * floodlightPower;
            const sunFill = Math.max(0, -ny * 0.85 + nz * 0.52) * 0.36 * lightMix;
            const specWeight = 0.35 + 0.65 * floodlightPower;
            const shade = Math.min(1.42, Math.max(0.14, C.lightAmbient + diffKey * 0.78 * keyWeight + sunFill + rim * (0.62 + 0.38 * floodlightPower)));

            const rCol = Math.min(255, Math.round(lerp(150, 174, lightMix) * shade + diffBounce * lerp(118, 132, lightMix) + specKey * 136 * specWeight));
            const gCol = Math.min(255, Math.round(lerp(112, 132, lightMix) * shade + diffBounce * lerp(74, 94, lightMix) + specKey * 132 * specWeight));
            const bCol = Math.min(255, Math.round(lerp(54, 68, lightMix) * shade + diffBounce * lerp(24, 38, lightMix) + specKey * lerp(114, 90, lightMix) * specWeight));

            quads.push({
              z: (p0.wz + p1.wz + p2.wz + p3.wz) * 0.25,
              p0, p1, p2, p3,
              fill: `rgb(${rCol},${gCol},${bCol})`,
              isLead: j === 0,
              isTip: i === RADIAL_SEGS - 1
            });
          }
        }
      }

      // Painter's algorithm depth sort
      quads.sort((a, b) => a.z - b.z);

      for (let q = 0; q < quads.length; q++) {
        const kd = quads[q];
        ctx.fillStyle = kd.fill;
        ctx.strokeStyle = kd.fill;
        ctx.lineWidth = 0.6; // Eliminates sub-pixel hairline seams
        ctx.beginPath();
        ctx.moveTo(kd.p0.px, kd.p0.py);
        ctx.lineTo(kd.p1.px, kd.p1.py);
        ctx.lineTo(kd.p2.px, kd.p2.py);
        ctx.lineTo(kd.p3.px, kd.p3.py);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (kd.isLead) {
          ctx.strokeStyle = 'rgba(255, 248, 224, 0.72)';
          ctx.lineWidth = Math.max(0.95, 1.4 * s);
          ctx.beginPath();
          ctx.moveTo(kd.p0.px, kd.p0.py);
          ctx.lineTo(kd.p3.px, kd.p3.py);
          ctx.stroke();
        }
        if (kd.isTip) {
          ctx.strokeStyle = 'rgba(255, 244, 212, 0.46)';
          ctx.lineWidth = Math.max(0.8, 1.1 * s);
          ctx.beginPath();
          ctx.moveTo(kd.p3.px, kd.p3.py);
          ctx.lineTo(kd.p2.px, kd.p2.py);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Chunky Tapered Conical Cast-Bronze Hub Fairing Cap & Rotating 8-Bolt Stainless Hex Ring
      const scaleX = Math.max(0.76, Math.abs(cosY));
      const hubRx = rInner * 0.25 * scaleX;
      const hubRy = rInner * 0.25;

      ctx.fillStyle = 'rgba(10, 6, 2, 0.72)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, hubRx * 1.13, hubRy * 1.13, 0, 0, Math.PI * 2);
      ctx.fill();

      const hg = ctx.createRadialGradient(cx - hubRx * 0.28, cy - hubRy * 0.32, 1, cx, cy, hubRy * 1.24);
      hg.addColorStop(0, C.bronzeSpec);
      hg.addColorStop(0.32, C.bronzeHi);
      hg.addColorStop(0.66, C.bronzeGold);
      hg.addColorStop(0.88, C.bronzeDark);
      hg.addColorStop(1, C.bronzeLow);
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, hubRx, hubRy, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = C.bronzeLow;
      ctx.lineWidth = Math.max(0.9, 1.2 * s);
      ctx.beginPath();
      ctx.ellipse(cx, cy, hubRx * 0.78, hubRy * 0.78, 0, 0, Math.PI * 2);
      ctx.stroke();

      for (let k = 0; k < 8; k++) {
        const ka = spinAngle + (k / 8) * Math.PI * 2;
        const bx = cx + Math.cos(ka) * hubRx * 0.64;
        const by = cy + Math.sin(ka) * hubRy * 0.64;
        ctx.fillStyle = C.linerHi;
        ctx.strokeStyle = C.bronzeLow;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(0.9, 1.25 * s), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      drawCausticRipple(cx, cy - rInner * 0.14, rInner * scaleX * 0.58, 9 * s, spinAngle * 0.12, 0.24);
    }

    // =========================================================================
    // SUBSEA & MARINE HARDWARE RENDERING HELPERS
    // =========================================================================
    function drawCausticRipple(x, y, w, h, phase, strength) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = strength;
      const sx = x + Math.sin(time * 0.92 + phase) * w * 0.28;

      const g = ctx.createRadialGradient(sx, y, 2, sx, y, w);
      g.addColorStop(0, C.caustic);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(sx, y, w, h, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = C.caustic;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      for (let i = -3; i <= 3; i++) {
        const lx = sx + (i / 3) * w * 0.72;
        const ly = y + Math.sin(time * 1.45 + phase + i * 1.1) * h * 0.55;
        if (i === -3) ctx.moveTo(lx, ly);
        else ctx.quadraticCurveTo(lx - w * 0.1, y - Math.cos(time * 1.2 + i) * h * 0.45, lx, ly);
      }
      ctx.stroke();

      ctx.strokeStyle = C.causticFine;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      for (let i = -3; i <= 3; i++) {
        const lx = sx - Math.sin(time * 0.65 + phase) * w * 0.16 + (i / 3) * w * 0.64;
        const ly = y - Math.cos(time * 1.7 + phase - i * 1.3) * h * 0.48;
        if (i === -3) ctx.moveTo(lx, ly);
        else ctx.quadraticCurveTo(lx + w * 0.08, y + Math.sin(time * 1.3 + i) * h * 0.42, lx, ly);
      }
      ctx.stroke();
      ctx.restore();
    }

    function drawZincAnode(x, y, w, h, angle = 0) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = C.anodeFill;
      ctx.strokeStyle = C.anodeStroke;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.roundRect(-w * 0.5, -h * 0.5, w, h, Math.max(0.5, h * 0.25));
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = C.weldSeam;
      ctx.beginPath();
      ctx.arc(-w * 0.30, 0, Math.max(0.75, h * 0.18), 0, Math.PI * 2);
      ctx.arc(w * 0.30, 0, Math.max(0.75, h * 0.18), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawSternTransom(cx, topEdgeY, spanX, s) {
      const hg = ctx.createLinearGradient(0, topEdgeY - 210 * s, 0, topEdgeY + 46 * s);
      hg.addColorStop(0, C.hullUpper);
      hg.addColorStop(0.28, C.oxideDark);
      hg.addColorStop(0.66, C.oxideMain);
      hg.addColorStop(1, C.oxideShadow);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - spanX * 1.26, topEdgeY - 250 * s);
      ctx.lineTo(cx + spanX * 1.26, topEdgeY - 250 * s);
      ctx.lineTo(cx + spanX, topEdgeY - 6 * s);
      ctx.quadraticCurveTo(cx + spanX * 0.46, topEdgeY + 42 * s, cx, topEdgeY + 22 * s);
      ctx.quadraticCurveTo(cx - spanX * 0.46, topEdgeY + 42 * s, cx - spanX, topEdgeY - 6 * s);
      ctx.closePath();
      ctx.fillStyle = hg;
      ctx.fill();

      ctx.clip();
      if (steelPattern) {
        ctx.fillStyle = steelPattern;
        ctx.fillRect(cx - spanX * 1.3, topEdgeY - 250 * s, spanX * 2.6, 300 * s);
      }
      const wlG = ctx.createLinearGradient(0, topEdgeY - 125 * s, 0, topEdgeY - 72 * s);
      wlG.addColorStop(0, C.waterlinePatina);
      wlG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = wlG;
      ctx.fillRect(cx - spanX * 1.3, topEdgeY - 125 * s, spanX * 2.6, 56 * s);
      ctx.restore();

      const skegG = ctx.createLinearGradient(cx - 18 * s, 0, cx + 18 * s, 0);
      skegG.addColorStop(0, C.oxideShadow);
      skegG.addColorStop(0.45, C.oxideMid);
      skegG.addColorStop(0.6, C.oxideLight);
      skegG.addColorStop(1, C.oxideShadow);
      ctx.fillStyle = skegG;
      ctx.beginPath();
      ctx.moveTo(cx - 17 * s, topEdgeY + 12 * s);
      ctx.lineTo(cx + 17 * s, topEdgeY + 12 * s);
      ctx.lineTo(cx + 7 * s, topEdgeY + 124 * s);
      ctx.quadraticCurveTo(cx, topEdgeY + 136 * s, cx - 7 * s, topEdgeY + 124 * s);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = C.patina;
      [
        { x: -0.62, y: -22, rx: 48, ry: 14 },
        { x: 0.12,  y: -14, rx: 66, ry: 12 },
        { x: 0.58,  y: -26, rx: 54, ry: 16 }
      ].forEach((pt) => {
        ctx.beginPath();
        ctx.ellipse(cx + spanX * pt.x, topEdgeY + pt.y * s, pt.rx * s, pt.ry * s, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.strokeStyle = C.weldSeam;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx - spanX * 0.94, topEdgeY - 42 * s);
      ctx.lineTo(cx + spanX * 0.94, topEdgeY - 42 * s);
      ctx.moveTo(cx - spanX * 0.62, topEdgeY - 138 * s);
      ctx.lineTo(cx - spanX * 0.62, topEdgeY + 4 * s);
      ctx.moveTo(cx - spanX * 0.36, topEdgeY - 138 * s);
      ctx.lineTo(cx - spanX * 0.36, topEdgeY + 14 * s);
      ctx.moveTo(cx + spanX * 0.36, topEdgeY - 138 * s);
      ctx.lineTo(cx + spanX * 0.36, topEdgeY + 14 * s);
      ctx.moveTo(cx + spanX * 0.62, topEdgeY - 138 * s);
      ctx.lineTo(cx + spanX * 0.62, topEdgeY + 4 * s);
      ctx.stroke();

      ctx.strokeStyle = C.weldBead;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(cx - spanX * 0.94, topEdgeY - 40.5 * s);
      ctx.lineTo(cx + spanX * 0.94, topEdgeY - 40.5 * s);
      ctx.stroke();

      drawZincAnode(cx - spanX * 0.58, topEdgeY - 22 * s, 26 * s, 6 * s);
      drawZincAnode(cx - spanX * 0.18, topEdgeY - 16 * s, 22 * s, 5.5 * s);
      drawZincAnode(cx + spanX * 0.18, topEdgeY - 16 * s, 22 * s, 5.5 * s);
      drawZincAnode(cx + spanX * 0.58, topEdgeY - 22 * s, 26 * s, 6 * s);
      drawZincAnode(cx, topEdgeY + 62 * s, 9 * s, 18 * s);

      ctx.strokeStyle = C.hullWetSheen;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - spanX * 0.9, topEdgeY + 2 * s);
      ctx.quadraticCurveTo(cx, topEdgeY + 28 * s, cx + spanX * 0.9, topEdgeY + 2 * s);
      ctx.stroke();

      drawCausticRipple(cx, topEdgeY - 18 * s, spanX * 0.65, 16 * s, 0.25, 0.48);
    }

    function drawPlume(ox, oy, ang, widthR, length, power, nozzleIdx, s) {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(ang);
      if (currentTheme === 'dark') ctx.globalCompositeOperation = 'lighter';

      [
        { spread: 1.24, len: 1.0,  col: C.plumeEdge },
        { spread: 0.92, len: 0.88, col: C.plumeMid  },
        { spread: 0.58, len: 0.72, col: C.plumeCore }
      ].forEach((l) => {
        const lenL = length * l.len;
        const g = ctx.createLinearGradient(0, 0, lenL, 0);
        g.addColorStop(0, l.col);
        g.addColorStop(0.5, C.plumeEdge);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, -widthR * l.spread * 0.78);
        ctx.quadraticCurveTo(lenL * 0.45, -widthR * l.spread * 0.62, lenL, -widthR * l.spread * 1.15);
        ctx.lineTo(lenL, widthR * l.spread * 1.15);
        ctx.quadraticCurveTo(lenL * 0.45, widthR * l.spread * 0.62, 0, widthR * l.spread * 0.78);
        ctx.closePath();
        ctx.fill();
      });

      ctx.lineCap = 'round';
      for (let i = 0; i < shearStreaks.length; i++) {
        const st = shearStreaks[i];
        if (st.nozzle !== nozzleIdx) continue;
        const x = st.t * length;
        const env = 0.86 - 0.12 * Math.sin(st.t * Math.PI) + st.t * 0.34;
        const y = st.lane * widthR * env + Math.sin(st.t * 8 - time * 4 + i) * 4.5 * s;
        const fade = Math.sin(st.t * Math.PI);
        ctx.strokeStyle = C.streak;
        ctx.globalAlpha = st.a * fade * Math.min(1, power);
        ctx.lineWidth = st.w;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + st.len * s * (0.6 + power * 0.4), y);
        ctx.stroke();
      }

      for (let i = 0; i < foamBubbles.length; i++) {
        const fb = foamBubbles[i];
        if (fb.nozzle !== nozzleIdx) continue;
        const x = fb.t * length * 1.06;
        const env = 0.78 + fb.t * 0.42;
        const y = fb.lane * widthR * env + Math.sin(time * 3.8 + fb.phase + fb.t * 6) * 5 * s;
        const fade = Math.sin(fb.t * Math.PI);
        ctx.fillStyle = C.foamSpec;
        ctx.globalAlpha = fb.a * fade * Math.min(1, power * 0.9);
        ctx.beginPath();
        ctx.arc(x, y, fb.r * s * (0.85 + fb.t * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    function drawAzimuthKort19A(px, py, rOuter, rimEdge, yawAng, spinAngle, idx, hand, s) {
      const cosY = Math.cos(yawAng);
      const sinY = Math.sin(yawAng);
      const scaleX = Math.max(0.76, Math.abs(cosY));
      const rx = rOuter * scaleX;
      const ry = rOuter;
      const ir = rOuter - rimEdge;
      const irx = ir * scaleX;

      const axialLength = 74 * s;
      const backX = px - sinY * axialLength;
      const backScale = 0.94;
      const brx = rx * backScale;
      const bry = ry * backScale;

      // Plume drawn strictly behind the nozzle barrel
      drawPlume(px, py + rOuter * 0.14, Math.PI * 0.5 + yawAng * 0.86, ir * 0.90, 290 * s, 1.25, idx, s);

      // Steering trunk & bolted stainless flange ring
      const trunkW = 38 * s;
      const trunkG = ctx.createLinearGradient(px - trunkW * 0.5, 0, px + trunkW * 0.5, 0);
      trunkG.addColorStop(0, C.oxideShadow);
      trunkG.addColorStop(0.35, C.oxideMid);
      trunkG.addColorStop(0.55, C.oxideLight);
      trunkG.addColorStop(1, C.oxideShadow);
      ctx.fillStyle = trunkG;
      ctx.fillRect(px - trunkW * 0.5, py - rOuter - 28 * s, trunkW, 31 * s);

      const flG = ctx.createLinearGradient(px - trunkW * 0.68, 0, px + trunkW * 0.68, 0);
      flG.addColorStop(0, C.linerLow);
      flG.addColorStop(0.35, C.linerHi);
      flG.addColorStop(0.55, C.linerMid);
      flG.addColorStop(1, C.linerLow);
      ctx.fillStyle = flG;
      ctx.strokeStyle = C.linerHi;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(px - trunkW * 0.68, py - rOuter - 22 * s, trunkW * 1.36, 9.5 * s, 2.5 * s);
      ctx.fill();
      ctx.stroke();

      for (let fb = -3; fb <= 3; fb++) {
        const bx = px + fb * trunkW * 0.19;
        const by = py - rOuter - 17.2 * s;
        ctx.fillStyle = C.weldSeam;
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(0.85, 1.15 * s), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.linerHi;
        ctx.beginPath();
        ctx.arc(bx, by - 0.35 * s, Math.max(0.45, 0.55 * s), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = C.sealSheen;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(px - trunkW * 0.56, py - rOuter - 11.5 * s);
      ctx.lineTo(px + trunkW * 0.56, py - rOuter - 11.5 * s);
      ctx.stroke();

      // Smooth tapered 19A-profile cylindrical outer steel barrel
      const barrelG = ctx.createLinearGradient(px, py - ry, px, py + ry);
      barrelG.addColorStop(0, C.oxideLight);
      barrelG.addColorStop(0.28, C.oxideMain);
      barrelG.addColorStop(0.72, C.oxideDark);
      barrelG.addColorStop(1, C.oxideShadow);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(px, py - ry);
      ctx.lineTo(backX, py - bry);
      ctx.ellipse(backX, py, brx, bry, 0, -Math.PI / 2, Math.PI / 2, sinY >= 0);
      ctx.lineTo(px, py + ry);
      ctx.ellipse(px, py, rx, ry, 0, Math.PI / 2, -Math.PI / 2, sinY < 0);
      ctx.closePath();
      ctx.fillStyle = barrelG;
      ctx.fill();

      if (steelPattern) {
        ctx.clip();
        ctx.fillStyle = steelPattern;
        ctx.fillRect(Math.min(px, backX) - rx - 8, py - ry - 8, Math.abs(px - backX) + rx * 2 + 16, ry * 2 + 16);
      }
      ctx.restore();

      ctx.strokeStyle = C.oxideEdge;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(backX, py, brx, bry, 0, 0, Math.PI * 2);
      ctx.stroke();

      const sideSign = sinY >= 0 ? -1 : 1;
      ctx.strokeStyle = C.weldSeam;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(px + sideSign * rx * 0.98, py - ry * 0.08);
      ctx.lineTo(backX + sideSign * brx * 0.98, py - bry * 0.08);
      ctx.stroke();

      // 3D cylindrical-projected sacrificial zinc anodes with backface culling
      const nozzleAnodes = [
        { theta: -0.58, z: 0.42 },
        { theta: -0.14, z: 0.48 },
        { theta:  0.32, z: 0.48 },
        { theta:  0.78, z: 0.44 },
        { theta: Math.PI - 0.78, z: 0.44 },
        { theta: Math.PI - 0.32, z: 0.48 },
        { theta: Math.PI + 0.14, z: 0.48 },
        { theta: Math.PI + 0.58, z: 0.42 }
      ];
      for (let i = 0; i < nozzleAnodes.length; i++) {
        const an = nozzleAnodes[i];
        const t = an.z;
        const ringScale = 1 - t * (1 - backScale);
        const rLocal = rOuter * ringScale;
        const cxRing = px - sinY * axialLength * t;
        const nx = Math.cos(an.theta);
        const ny = Math.sin(an.theta);
        const normalZ = -nx * sinY;
        if (normalZ <= 0.06) continue;
        const ax = cxRing + nx * rLocal * scaleX;
        const ay = py + ny * rLocal;
        const tangentAngle = Math.atan2(nx, -ny * scaleX);
        const depthForeshorten = Math.max(0.28, Math.abs(normalZ));
        drawZincAnode(ax, ay, 15 * s * depthForeshorten, 4.8 * s * ringScale, tangentAngle);
      }

      // Brushed stainless-steel inner wear liner tunnel
      const linerG = ctx.createRadialGradient(px - irx * 0.20, py - ir * 0.24, 6, px, py, ir);
      linerG.addColorStop(0, C.linerMid);
      linerG.addColorStop(0.55, C.innerAbyss);
      linerG.addColorStop(1, C.linerLow);
      ctx.fillStyle = linerG;
      ctx.beginPath();
      ctx.ellipse(px, py, irx, ir, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glintG = ctx.createRadialGradient(px, py, ir * 0.55, px, py, ir);
      glintG.addColorStop(0, 'rgba(0,0,0,0)');
      glintG.addColorStop(1, C.bronzeGlint);
      ctx.fillStyle = glintG;
      ctx.beginPath();
      ctx.ellipse(px, py, irx, ir, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // TRUE 3D SOFTWARE-RASTERIZED 14x10 4-BLADE KAPLAN PROPELLER
      drawSoftware3DKaplanPropeller(px, py, ir, yawAng, spinAngle, hand, s);

      // Dual helical micro-bubble cavitation tip-vortex ribbons
      ctx.save();
      if (currentTheme === 'dark') ctx.globalCompositeOperation = 'lighter';
      for (let b = 0; b < 4; b++) {
        const baseA = spinAngle + (b / 4) * Math.PI * 2 - Math.PI * 0.5;
        [-0.36, 0.32].forEach((offset, cIdx) => {
          const startA = baseA + offset;
          ctx.beginPath();
          for (let k = 0; k <= 16; k++) {
            const t = k / 16;
            const vr = ir * (0.96 - t * 0.14);
            const va = startA - t * 0.62 * hand;
            const vx = px + Math.cos(va) * vr * scaleX;
            const vy = py + Math.sin(va) * vr;
            if (k === 0) ctx.moveTo(vx, vy);
            else ctx.lineTo(vx, vy);
          }
          ctx.strokeStyle = C.vortexSpec;
          ctx.globalAlpha = cIdx === 0 ? 0.36 : 0.18;
          ctx.lineWidth = Math.max(0.7, (cIdx === 0 ? 1.1 : 0.75) * s);
          ctx.stroke();
        });
      }
      ctx.restore();

      // Streamlined vertical thruster strut & conical torpedo gearbox pod
      const strutW = 12 * s * scaleX;
      ctx.fillStyle = C.oxideDark;
      ctx.strokeStyle = C.oxideEdge;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.roundRect(px - strutW * 0.5, py - ry + 2 * s, strutW, ry * 1.96, 3.5 * s);
      ctx.fill();
      ctx.stroke();

      const podG = ctx.createRadialGradient(px - 4 * s, py - 4 * s, 2, px, py, 18 * s);
      podG.addColorStop(0, C.oxideLight);
      podG.addColorStop(0.55, C.oxideMain);
      podG.addColorStop(1, C.oxideShadow);
      ctx.fillStyle = podG;
      ctx.beginPath();
      ctx.ellipse(px, py, 14 * s * scaleX, 14 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = C.oxideEdge;
      ctx.lineWidth = 0.95;
      ctx.stroke();

      // Sharp, thin beveled front steel rim (NOT a tyre)
      ctx.strokeStyle = C.oxideMain;
      ctx.lineWidth = rimEdge * 1.15;
      ctx.beginPath();
      ctx.ellipse(px, py, rOuter * scaleX - rimEdge * 0.5, rOuter - rimEdge * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = C.innerRim;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(px, py, irx, ir, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = C.oxideEdge;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      drawCausticRipple(px, py - ry + rimEdge * 0.5, rx * 0.60, 7 * s, idx * 1.9, 0.52);
    }

    function drawSternFloodlight(lx, ly, cy, rOuter, s) {
      // Waterproof LED fixture housing mounted beneath the transom overhang
      ctx.fillStyle = C.fixtureBody;
      ctx.strokeStyle = C.fixtureRim;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.roundRect(lx - 13 * s, ly - 5 * s, 26 * s, 10 * s, 3.5 * s);
      ctx.fill();
      ctx.stroke();

      // Dark unlit glass lens bezel when floodlights are OFF (Light Mode)
      if (floodlightPower < 0.99) {
        ctx.save();
        const unlitG = ctx.createRadialGradient(lx, ly + 1 * s, 1, lx, ly + 1 * s, 9 * s);
        unlitG.addColorStop(0, '#334155');
        unlitG.addColorStop(0.65, '#1e293b');
        unlitG.addColorStop(1, '#0f172a');
        ctx.fillStyle = unlitG;
        ctx.beginPath();
        ctx.roundRect(lx - 9.5 * s, ly - 2.5 * s, 19 * s, 5.5 * s, 2 * s);
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 0.75;
        ctx.stroke();
        ctx.restore();
      }

      if (floodlightPower <= 0.01) return;

      ctx.save();
      ctx.globalAlpha = floodlightPower;
      if (currentTheme === 'dark') ctx.globalCompositeOperation = 'lighter';
      const beam = ctx.createRadialGradient(lx, ly + 4 * s, 4, lx, cy + 62 * s, rOuter * 2.95);
      beam.addColorStop(0, C.floodCore);
      beam.addColorStop(0.45, C.floodMid);
      beam.addColorStop(1, C.floodEdge);
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(lx - 10 * s, ly + 4 * s);
      ctx.lineTo(lx + 10 * s, ly + 4 * s);
      ctx.lineTo(lx + 172 * s, cy + 305 * s);
      ctx.lineTo(lx - 172 * s, cy + 305 * s);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = C.godRay;
      for (let r = -2; r <= 2; r++) {
        const drift = Math.sin(time * 0.7 + r * 1.4) * 14 * s;
        ctx.beginPath();
        ctx.moveTo(lx + r * 2.5 * s, ly + 4 * s);
        ctx.lineTo(lx + r * 2.5 * s + 3.5 * s, ly + 4 * s);
        ctx.lineTo(lx + r * 44 * s + drift + 22 * s, cy + 295 * s);
        ctx.lineTo(lx + r * 44 * s + drift - 12 * s, cy + 295 * s);
        ctx.closePath();
        ctx.fill();
      }

      const lens = ctx.createRadialGradient(lx, ly + 4 * s, 1, lx, ly + 4 * s, 14.5 * s);
      lens.addColorStop(0, C.lensCore);
      lens.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = lens;
      ctx.beginPath();
      ctx.arc(lx, ly + 4 * s, 14.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // =========================================================================
    // TRY/CATCH-SAFE 60FPS ANIMATION LOOP (STRICT LAYER ORDER)
    // =========================================================================
    function render() {
      try {
        /* real time, not frames: same speed in Firefox, Safari and Chrome whatever the frame rate */
        var nowT = performance.now(), dt = window.__twSceneRecDt ? window.__twSceneRecDt : Math.min(0.25, Math.max(0.001, (nowT - (window.__twSceneLast || nowT - 33)) / 1000)); window.__twSceneLast = nowT;
        var k = dt * 60;   /* the original page assumed 60 frames a second */
        /* slow computer (under ~14 frames a second for 2 s)? drop half the particles once */
        if (time > 4) window.__twSceneAvg = (window.__twSceneAvg || dt) * 0.9 + dt * 0.1;   /* judge only after the app has finished starting */
        if (!window.__twSceneLite && time > 7 && window.__twSceneAvg > 0.07) {
          window.__twSceneLite = 1;
          particulates = particulates.slice(0, 50); siltClouds = siltClouds.slice(0, 10); shearStreaks = shearStreaks.slice(0, 50); foamBubbles = foamBubbles.slice(0, 36); bokehSpecks = bokehSpecks.slice(0, 6);
        }
        time += dt; window.__twSceneT = time;
        currentTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        var ease = 1 - Math.pow(0.95, k);
        pointer.snx += (pointer.nx - pointer.snx) * ease;
        pointer.sny += (pointer.ny - pointer.sny) * ease;

        const targetFloodlight = currentTheme === 'dark' ? 1.0 : 0.0;
        floodlightPower += (targetFloodlight - floodlightPower) * (1 - Math.pow(0.88, k));
        if (Math.abs(targetFloodlight - floodlightPower) < 0.005) {
          floodlightPower = targetFloodlight;
        }
        const lightMix = 1.0 - floodlightPower;
        C = getDynamicPalette(lightMix);

        for (let i = 0; i < shearStreaks.length; i++) {
          shearStreaks[i].t += shearStreaks[i].speed * 0.013 * k * 1.4;
          if (shearStreaks[i].t > 1) {
            shearStreaks[i].t = 0;
            shearStreaks[i].lane = (Math.random() - 0.5) * 2;
          }
        }
        for (let i = 0; i < foamBubbles.length; i++) {
          foamBubbles[i].t += foamBubbles[i].speed * 0.014 * k * 1.4;
          if (foamBubbles[i].t > 1) {
            foamBubbles[i].t = 0;
            foamBubbles[i].lane = (Math.random() - 0.5) * 1.85;
          }
        }

        // LAYER 1: Deep background water gradient
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, C.bgTop);
        bg.addColorStop(0.36, C.bgMid);
        bg.addColorStop(0.72, C.bgDeep);
        bg.addColorStop(1, C.bgBot);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // LAYER 2: Sunlit shallow-water caustic rays (Light Mode)
        if (lightMix > 0.01) {
          ctx.save();
          ctx.globalAlpha = lightMix;
          ctx.globalCompositeOperation = 'lighter';
          for (let r = 0; r < 7; r++) {
            const baseX = (r / 6) * W + Math.sin(time * 0.35 + r * 1.7) * 48;
            const spreadTop = 26 + (r % 3) * 18;
            const spreadBot = 120 + (r % 2) * 65;
            const rayG = ctx.createLinearGradient(baseX, 0, baseX + 55, H * 0.88);
            rayG.addColorStop(0, C.sunRay);
            rayG.addColorStop(0.65, 'rgba(200, 246, 255, 0.04)');
            rayG.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = rayG;
            ctx.beginPath();
            ctx.moveTo(baseX - spreadTop, 0);
            ctx.lineTo(baseX + spreadTop, 0);
            ctx.lineTo(baseX + 70 + spreadBot, H * 0.90);
            ctx.lineTo(baseX + 70 - spreadBot * 0.55, H * 0.90);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        const wide = W >= 1200;   /* card sits on the right → tug shifts left so both thrusters show */
        const s = Math.min(W / 820, (H - 120) / 490) * (wide ? 0.9 : 1);
        const cx = W * (wide ? 0.37 : 0.5) + pointer.snx * -14 * s;
        const cy = H * 0.44 + pointer.sny * -8 * s;
        const sep = 156 * s;
        const rOuter = 94 * s;
        const rimEdge = 7 * s;

        // Synchronized ±32° yaw angle + gentle mouse/touch steering influence
        const yawAng = Math.max(-0.56, Math.min(0.56, Math.sin(time * 0.62) * 0.42 + pointer.snx * 0.28));

        // LAYER 3: Billowing emerald-olive-amber harbor silt clouds behind/below nozzles
        for (let i = 0; i < siltClouds.length; i++) {
          const sc = siltClouds[i];
          const dx = Math.sin(time * sc.speed + sc.phase) * 64 * s + Math.sin(yawAng) * sc.oy * 0.72 * s;
          const dy = Math.cos(time * sc.speed * 0.8 + sc.phase) * 20 * s;
          const sx = cx + sc.ox * s + dx;
          const sy = cy + sc.oy * s + dy;
          const rad = sc.r * s;
          const g = ctx.createRadialGradient(sx, sy, rad * 0.1, sx, sy, rad);
          const siltColor = sc.tone === 0 ? C.siltEmerald : (sc.tone === 1 ? C.siltOlive : (sc.tone === 2 ? C.siltAmber : C.siltDark));
          g.addColorStop(0, siltColor);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(sx, sy, rad * 1.48, rad * 0.84, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // LAYER 4: Stern transom, floodlights, twin 19A Kort nozzles & 14x10 3D propellers
        drawSternTransom(cx, cy - rOuter - 18 * s, 315 * s, s);
        drawSternFloodlight(cx - sep * 0.56, cy - rOuter - 28 * s, cy, rOuter, s);
        drawSternFloodlight(cx + sep * 0.56, cy - rOuter - 28 * s, cy, rOuter, s);

        [-sep, sep].forEach((ox, idx) => {
          const hand = idx === 0 ? 1 : -1;
          drawAzimuthKort19A(cx + ox, cy, rOuter, rimEdge, yawAng, hand * time * 6.671, idx, hand, s);   /* ~60 rpm look (was 4.2); 6.671 makes a 10.125 s clip loop on whole quarter-turns */
        });

        // LAYER 5: Minimal subtle foreground micro-particulates & gentle bokeh
        for (let i = 0; i < particulates.length; i++) {
          const p = particulates[i];
          p.x += (p.vx + pointer.snx * 0.12) * k;
          p.y += p.vy * k;
          if (p.x < -6) p.x = W + 6;
          if (p.x > W + 6) p.x = -6;
          if (p.y > H + 6) { p.y = -6; p.x = Math.random() * W; }

          const inLeft = Math.abs(p.x - (cx - sep * 0.56)) < 135 * s && p.y > cy - rOuter - 28 * s;
          const inRight = Math.abs(p.x - (cx + sep * 0.56)) < 135 * s && p.y > cy - rOuter - 28 * s;
          const isLit = (inLeft || inRight) && floodlightPower > 0.05;
          const shimmer = 0.82 + 0.18 * Math.sin(time * 2.4 + p.twinkle);

          ctx.fillStyle = isLit ? C.particulateLit : C.particulate;
          const baseAlpha = lerp(p.a * 0.42, Math.min(0.32, p.a * 0.58), lightMix);
          ctx.globalAlpha = (isLit ? Math.min(0.46, p.a * (0.55 + 0.45 * floodlightPower)) : baseAlpha) * shimmer;
          ctx.beginPath();
          ctx.arc(p.x, p.y, isLit ? p.r * (0.95 + 0.12 * floodlightPower) : p.r * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }

        for (let i = 0; i < bokehSpecks.length; i++) {
          const bk = bokehSpecks[i];
          bk.x += (bk.vx + pointer.snx * 0.24) * k;
          bk.y += bk.vy * k;
          if (bk.x < -20) bk.x = W + 20;
          if (bk.x > W + 20) bk.x = -20;
          if (bk.y < -20) bk.y = H + 20;
          if (bk.y > H + 20) bk.y = -20;

          const bgRad = ctx.createRadialGradient(bk.x, bk.y, 0, bk.x, bk.y, bk.r);
          bgRad.addColorStop(0, C.bokehColor);
          bgRad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = bk.a * 0.42 * (0.75 + 0.25 * Math.sin(time * 1.2 + bk.phase));
          ctx.fillStyle = bgRad;
          ctx.beginPath();
          ctx.arc(bk.x, bk.y, bk.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        const fog = ctx.createLinearGradient(0, H * 0.68, 0, H);
        fog.addColorStop(0, 'rgba(0,0,0,0)');
        fog.addColorStop(1, C.fogColor);
        ctx.fillStyle = fog;
        ctx.fillRect(0, H * 0.68, W, H * 0.32);
      } catch (err) {
        console.error('Render loop error:', err);
      }
      schedule();
    }


    var timer = null, alive = true, still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function shown() { var cs = getComputedStyle(host); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; }
    function stop() {
      alive = false; clearTimeout(timer); window.removeEventListener('resize', onResize); window.removeEventListener('mousemove', onMove);
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas); host.classList.remove('tw-scene-on'); window.__twScene = 0;
    }
    function schedule() {
      if (!alive) return;
      if (window.__twSceneRecDt) return;   /* recording the Firefox video: frames are stepped by hand */
      if (!shown()) return stop();
      if (still) return;
      timer = setTimeout(function () { if (document.hidden) return schedule(); requestAnimationFrame(render); }, document.hidden ? 1000 : (FF ? 42 : 33));
    }
    window.__twSceneStop = stop; window.__twSceneFrame = function () { render(); };
    host.classList.add('tw-scene-on');
    resize();
    requestAnimationFrame(render);
})();
