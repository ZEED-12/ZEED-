/* =====================================================================
   ZEED — the pin wall.
   One WebGL object for the whole page: a wall of ~15 000 square pins, each
   pushed out of the surface by the brightness of the picture it is told to
   show, lit from one side, bent by a CRT lens. The page never cuts away from
   it — the wall REBUILDS itself: first into the face, then the Z mark, then
   each project (Tadwir's film plays inside the pins), then back into the mark.
   Cursor: pins lean toward it and burst where it passes.

   API   ZEEDWall.scene({ id, kind, ... })   kind: face | mark | dim | img | video | text
         ZEEDWall.start()  ZEEDWall.hide(bool)  ZEEDWall.paused
   three.js arrives lazily from index.html (window.__ZEED_THREE).
   ===================================================================== */
(function () {
  'use strict';
  const root = document.documentElement;
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const reducedNow = () => mq.matches || root.classList.contains('a11y-motion');

  const api = { ready: false, paused: false, hidden: false, failed: false, _want: false, _pending: null,
    start() { this._want = true; }, scene(s) { this._pending = s; }, hide(v) { this.hidden = !!v; } };
  window.ZEEDWall = window.ZEEDFace = api;

  function boot() {
    const lib = window.__ZEED_THREE;
    if (!lib) return;
    try { build(lib, false); } catch (e) { console.warn('[wall]', e); api.failed = true; window.dispatchEvent(new Event('zeed:wall-failed')); window.dispatchEvent(new Event('zeed:face-ready')); }
  }
  if (window.__ZEED_THREE) boot(); else window.addEventListener('zeed:three', boot, { once: true });

  function build(lib, resume) {
    const { THREE, EffectComposer, RenderPass, UnrealBloomPass, ShaderPass } = lib;
    const offs = []; const on = (t, e, f, o) => { t.addEventListener(e, f, o); offs.push(() => t.removeEventListener(e, f, o)); };
    const canvas = document.getElementById('face');
    const isMobile = innerWidth <= 768;
    const DBG = new URLSearchParams(location.search);
    const FOV = 28, CAM_Z = 40, OVER = 1.08;
    const viewH = 2 * Math.tan(FOV * Math.PI / 360) * CAM_Z;           // visible height at the wall
    let dprScale = api._lost >= 2 ? 0.7 : 1;
    const pickDpr = () => { let d = Math.min(devicePixelRatio || 1, isMobile ? 1 : 1.5) * dprScale; const px = innerWidth * innerHeight; if (px * d * d > 2.2e6) d = Math.max(0.55, Math.sqrt(2.2e6 / px)); return d; };

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!renderer.capabilities.isWebGL2) throw new Error('WebGL2 required');
    let dpr = pickDpr();
    renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false);
    renderer.setClearColor(0x000000, 1);
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 0.1, 200);
    camera.position.set(0, 0, CAM_Z);

    /* ---------------------------------------------------------------- uniforms + pin material */
    const U = {
      uA: { value: null }, uB: { value: null }, uTrail: { value: null }, uMorph: { value: 0 },
      uIntro: { value: (resume || reducedNow()) ? 0 : 1 }, uTime: { value: 0 }, uDepth: { value: 15 }, uCell: { value: 1 },
      uSize: { value: new THREE.Vector2(1, 1) }, uShear: { value: new THREE.Vector2(0, 0) },
      uLight: { value: new THREE.Vector3(0.95, 0.35, 0.42).normalize() }, uCam: { value: camera.position }
    };
    const pinMat = new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: /* glsl */`
        attribute vec2 aCell; attribute float aRnd;
        uniform sampler2D uA, uB, uTrail; uniform vec2 uSize, uShear;
        uniform float uMorph, uIntro, uTime, uDepth, uCell;
        varying vec3 vN; varying vec3 vCol; varying vec3 vW; varying float vFront;
        void main(){
          // every pin changes picture at its own moment: a digital dissolve, with a hop
          float k = clamp(uMorph * 1.7 - aRnd * 0.7, 0.0, 1.0);
          float s = smoothstep(0.0, 1.0, k);
          vec3 c = mix(texture2D(uA, aCell).rgb, texture2D(uB, aCell).rgb, s);
          float L = dot(c, vec3(0.299, 0.587, 0.114));
          float tr = texture2D(uTrail, aCell).r;
          float wave = smoothstep(aCell.y - 0.18, aCell.y, (1.0 - uIntro) * 1.25);      // intro: pins rise bottom -> top
          float hop = sin(s * 3.14159) * (0.35 + aRnd * 1.1) * step(0.001, uMorph);
          float h = ((0.05 + pow(L, 1.1)) * uDepth * wave + tr * (0.5 + aRnd * 1.1) * uDepth * 0.5 + hop * 6.0) * uCell;
          vec3 p = position; p.z *= max(h, 0.001);
          p.xy += uShear * p.z;                                                           // pins lean toward the cursor
          vec2 dir = normalize(vec2(aRnd - 0.5, fract(aRnd * 13.7) - 0.5) + 1e-4);
          vec3 base = vec3((aCell.x - 0.5) * uSize.x, (aCell.y - 0.5) * uSize.y, 0.0);
          base.xy += dir * tr * tr * (2.9 + aRnd * 7.4) * uCell;                          // pins burst around the cursor
          base.z += tr * tr * 11.0 * aRnd * uCell;
          vec4 w = modelMatrix * vec4(base + p, 1.0);
          vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vFront = step(0.5, normal.z);
          vec3 iri = mix(vec3(0.35, 0.77, 0.95), mix(vec3(0.93, 0.11, 0.52), vec3(0.55, 0.5, 1.0), 0.5), aRnd);
          float edge = 1.0 - smoothstep(0.0, 0.08, abs(aCell.y - (1.0 - uIntro) * 1.25 + 0.04));
          vCol = mix(c * 1.5, iri * (0.8 + L), smoothstep(0.15, 0.7, tr)) + vec3(0.035, 0.05, 0.065) + vec3(0.36, 0.78, 0.95) * edge * 0.9 * step(0.02, uIntro);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uLight, uCam;
        varying vec3 vN; varying vec3 vCol; varying vec3 vW; varying float vFront;
        void main(){
          vec3 n = normalize(vN), l = normalize(uLight), v = normalize(uCam - vW);
          float diff = max(dot(n, l), 0.0);
          float spec = pow(max(dot(n, normalize(l + v)), 0.0), 36.0);
          vec3 col = vCol * (0.07 + diff * 1.35 + vFront * 0.12) + vec3(0.75, 0.92, 1.0) * spec * 0.5 * (0.2 + vCol.g);
          gl_FragColor = vec4(col, 1.0);
        }`
    });

    /* ---------------------------------------------------------------- post: bloom + CRT lens */
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    // light on purpose: the pins cover the whole screen, so no MSAA and a half-resolution bloom keep integrated GPUs stable
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 0 });
    const composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.42, 0.5, 0.5);
    if (!DBG.has('nobloom') && !(api._lost >= 2)) composer.addPass(bloomPass);
    const crt = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(size.x, size.y) }, uPower: { value: 0 }, uGlitch: { value: 0 }, uFx: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */`
        uniform sampler2D tDiffuse; uniform float uTime, uPower, uGlitch, uFx; uniform vec2 uRes; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){
          vec2 c = vUv - 0.5; float asp = uRes.x / uRes.y; vec2 cc = c * vec2(asp, 1.0);
          c *= 1.0 + 0.1 * dot(cc, cc);                                              // CRT lens
          float sy = mix(0.002, 0.5, smoothstep(0.3, 1.0, uPower)), sx = mix(0.0, 0.5, smoothstep(0.0, 0.3, uPower));
          if (abs(c.x) > sx || abs(c.y) > sy) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
          vec2 uv = c + 0.5;
          float band = fract(uTime * 0.06);                                          // VHS tracking band drifting down
          float inB = smoothstep(0.06, 0.0, abs(1.0 - uv.y - band)) * uFx;
          float row = floor(uv.y * uRes.y / 2.0);
          uv.x += (h(vec2(row, floor(uTime * 24.0))) - 0.5) * 0.035 * inB + sin(uv.y * 90.0 + uTime * 6.0) * 0.004 * inB;
          float gl = h(vec2(floor(vUv.y * 80.0), floor(uTime * 30.0)));
          uv.x += step(0.66, gl) * (gl - 0.83) * 0.05 * uGlitch;
          float ca = (0.0014 + 0.004 * inB + 0.006 * uGlitch) * mix(0.6, 1.0, uFx);
          vec3 col = vec3(texture2D(tDiffuse, uv + vec2(ca, 0.0)).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - vec2(ca, 0.0)).b);
          col += inB * 0.05 * h(uv * uRes + uTime);
          col *= 0.92 + 0.08 * sin(uv.y * uRes.y * 1.5708);                          // scanlines
          col *= smoothstep(1.12, 0.42, length(cc * vec2(0.75, 1.0)));               // vignette
          col += (h(vUv * uRes + fract(uTime) * 91.0) - 0.5) * 0.035;                // grain
          col += vec3(0.85, 0.95, 1.0) * (1.0 - smoothstep(0.0, 0.45, uPower)) * 1.8; // power-on flash
          gl_FragColor = vec4(col, 1.0);
        }`
    });
    composer.addPass(crt);
    composer.setPixelRatio(dpr); composer.setSize(innerWidth, innerHeight);

    /* ---------------------------------------------------------------- the wall grid (rebuilt when the window's shape changes) */
    let COLS = 0, ROWS = 0, CW = 0, CH = 0, WALL_W = 1, WALL_H = 1, cell = 1, asp0 = 0, mesh = null, geo = null;
    let A = null, B = null, trail = null, tctx = null, trailTex = null;
    const mkLayer = () => {
      const c = document.createElement('canvas'); c.width = CW; c.height = CH;
      const ctx = c.getContext('2d', { willReadFrequently: true });      // CPU raster: the per-frame upload is a plain pixel copy
      const tex = new THREE.CanvasTexture(c); tex.generateMipmaps = false; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.colorSpace = THREE.NoColorSpace;
      return { c, ctx, tex };
    };
    function setup() {
      asp0 = innerWidth / innerHeight;
      ROWS = DBG.has('few') ? 46 : (isMobile ? 100 : 84);
      WALL_H = viewH * OVER; WALL_W = WALL_H * asp0; cell = WALL_H / ROWS;
      COLS = Math.max(20, Math.round(WALL_W / cell));
      CW = COLS * 2; CH = ROWS * 2;
      if (mesh) { scene.remove(mesh); geo.dispose(); A.tex.dispose(); B.tex.dispose(); trailTex.dispose(); }
      const box = new THREE.BoxGeometry(cell * 0.8, cell * 0.8, 1); box.translate(0, 0, 0.5);
      geo = new THREE.InstancedBufferGeometry();
      geo.index = box.index; geo.attributes.position = box.attributes.position; geo.attributes.normal = box.attributes.normal;
      const N = COLS * ROWS, aCell = new Float32Array(N * 2), aRnd = new Float32Array(N);
      for (let y = 0, k = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++, k++) { aCell[k * 2] = (x + 0.5) / COLS; aCell[k * 2 + 1] = (y + 0.5) / ROWS; aRnd[k] = Math.random(); }
      geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(aCell, 2));
      geo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(aRnd, 1));
      geo.instanceCount = N;
      mesh = new THREE.Mesh(geo, pinMat); mesh.frustumCulled = false; scene.add(mesh);
      A = mkLayer(); B = mkLayer(); U.uA.value = A.tex; U.uB.value = B.tex;
      trail = document.createElement('canvas'); trail.width = COLS; trail.height = ROWS;
      tctx = trail.getContext('2d', { willReadFrequently: true }); tctx.fillStyle = '#000'; tctx.fillRect(0, 0, COLS, ROWS);
      trailTex = new THREE.CanvasTexture(trail); trailTex.generateMipmaps = false; trailTex.minFilter = THREE.LinearFilter; U.uTrail.value = trailTex;
      U.uSize.value.set(WALL_W, WALL_H); U.uCell.value = cell; U.uDepth.value = 15;
      S.last = null;
      paint(A, S.cur); if (S.morphing) paint(B, S.next);
    }

    /* ---------------------------------------------------------------- pictures the wall can show */
    const COL = { c: [0.353, 0.773, 0.945], m: [0.929, 0.110, 0.518] };
    const rgb = (a, k = 1) => `rgb(${Math.round(Math.min(1, a[0] * k) * 255)},${Math.round(Math.min(1, a[1] * k) * 255)},${Math.round(Math.min(1, a[2] * k) * 255)})`;
    const tmp = document.createElement('canvas'), tx = tmp.getContext('2d', { willReadFrequently: true });
    const IMG = {};
    function getImg(src, cb) {
      let e = IMG[src];
      if (!e) { e = IMG[src] = { img: new Image(), ok: false, cbs: [] }; e.img.onload = () => { e.ok = true; e.cbs.splice(0).forEach((f) => f()); }; e.img.src = src; }
      if (e.ok) return e.img;
      if (cb) e.cbs.push(cb);
      return null;
    }
    let vid = null;
    function getVideo(src) {
      if (!vid) {
        vid = document.createElement('video'); vid.muted = true; vid.loop = true; vid.playsInline = true; vid.preload = 'auto'; vid.setAttribute('playsinline', '');
        vid.src = vid.canPlayType('video/webm') ? src + '.webm' : src + '.mp4';
      }
      return vid;
    }
    const videoReady = () => vid && vid.readyState >= 2 && vid.videoWidth > 0;
    const isLive = (s) => !!s && (s.kind === 'face' || (s.kind === 'video' && videoReady()));

    // the portrait atlas, graded to a cool near-monochrome once
    let atlasC = null;
    const atlasImg = new Image();
    atlasImg.onload = () => {
      const c = document.createElement('canvas'); c.width = atlasImg.naturalWidth; c.height = atlasImg.naturalHeight;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(atlasImg, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
      for (let i = 0; i < p.length; i += 4) { let l = (0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]) / 255; l = Math.min(1, Math.pow(l, 1.25) * 1.15); p[i] = l * 184; p[i + 1] = l * 230; p[i + 2] = l * 255; }
      x.putImageData(d, 0, 0); atlasC = c;
      api.ready = true; repaintAll();
      window.dispatchEvent(new Event('zeed:face-ready')); if (api._want) api.start();
    };
    atlasImg.src = window.ZEED_PORTRAIT_ATLAS;

    const POSES = [
      { i: 0, x: 0, y: 0 },
      { i: 1, x: -0.45, y: 0.1 }, { i: 1, x: 0.45, y: 0.1, f: 1 },
      { i: 2, x: -0.35, y: 0.4 }, { i: 2, x: 0.35, y: 0.4, f: 1 },
      { i: 3, x: -0.6, y: 0.9 }, { i: 3, x: 0.6, y: 0.9, f: 1 },
      { i: 4, x: -0.9, y: 0.55 }, { i: 8, x: 0.85, y: 0.6 },
      { i: 5, x: 0.9, y: 0.32 }, { i: 5, x: -0.95, y: 0.3, f: 1 },
      { i: 6, x: 1.0, y: 0.15 }, { i: 6, x: -1.0, y: 0.12, f: 1 },
      { i: 7, x: 0.75, y: -0.55 }, { i: 7, x: -0.75, y: -0.55, f: 1 }
    ];
    const face = { prev: 0, cur: 0, mixT: 1, look: { x: 0, y: 0 }, rect: { cx: 0, top: 0, fw: 1, fh: 1 } };
    const isTall = () => CW / CH < 0.85;
    const isRtl = () => root.dir === 'rtl';        // Arabic: the page text sits on the right, so the wall mirrors

    function drawFace(ctx) {
      if (!atlasC) return;
      const tall = isTall(); let fw, fh, cx, top;
      if (tall) { fw = CW * 1.1; fh = fw / 0.8; cx = CW * 0.5; top = CH * 0.03; } else { fh = CH * 1.0; fw = fh * 0.8; cx = CW * (isRtl() ? 0.36 : 0.64); top = CH * 0.02; }
      face.rect = { cx, top, fw, fh };
      const cellDraw = (pose, a) => { const sx = (pose.i % 3) * 480, sy = Math.floor(pose.i / 3) * 600; ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, 0); if (pose.f) ctx.scale(-1, 1); ctx.drawImage(atlasC, sx, sy, 480, 600, -fw / 2, top, fw, fh); ctx.restore(); };
      if (face.mixT < 1) cellDraw(POSES[face.prev], 1);
      cellDraw(POSES[face.cur], face.mixT < 1 ? face.mixT : 1);
    }
    // the Z mark: two ribbons, cyan and magenta, with soft bevelled edges and a bright rim
    const MARK_C = [[0, -1], [0.537, -0.69], [-0.74, -0.36], [0.15, -0.3], [-0.866, 0.4], [-0.866, -0.5]];
    const MARK_M = [[0, 1], [-0.537, 0.69], [0.74, 0.36], [-0.15, 0.3], [0.866, -0.4], [0.866, 0.5]];
    function drawMark(ctx, spec) {
      const tall = isTall();
      const g = spec.gain != null ? spec.gain : 1;
      const bx = spec.cx != null ? spec.cx : 0.7, cx = (tall ? 0.5 : (isRtl() ? 1 - bx : bx)) * CW;
      const cy = (tall ? (spec.cyTall != null ? spec.cyTall : 0.33) : (spec.cy != null ? spec.cy : 0.5)) * CH;
      const R = tall ? CW * 0.4 * (spec.size ? spec.size / 0.4 : 1) : CH * (spec.size || 0.4);
      const poly = (P) => { ctx.beginPath(); P.forEach(([x, y], i) => { const X = cx + x * R, Y = cy + y * R; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); };
      ctx.save();
      ctx.lineJoin = 'round';
      const ribbon = (P, c, k) => {                              // a soft bevel from layered strokes: no canvas filters (they stall some GPUs)
        [[7, 0.28], [5, 0.5], [3, 0.78]].forEach(([w, a]) => { ctx.lineWidth = w; ctx.strokeStyle = rgb(c, a * k); poly(P); ctx.stroke(); });
        ctx.fillStyle = rgb(c, k); poly(P); ctx.fill();
      };
      ribbon(MARK_C, COL.c, g); ribbon(MARK_M, COL.m, 1.15 * g);
      ctx.lineWidth = 2; ctx.strokeStyle = `rgba(255,255,255,${(0.5 * g).toFixed(2)})`;
      poly(MARK_C); ctx.stroke(); poly(MARK_M); ctx.stroke();
      ctx.restore();
    }
    function drawDim(ctx) {                                   // a quiet wall: a few pins rest slightly raised
      let s = 1234567; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
      for (let i = 0; i < CW * CH * 0.018; i++) { const v = 0.1 + rnd() * 0.16; ctx.fillStyle = rgb(COL.c, v); ctx.fillRect(Math.floor(rnd() * CW), Math.floor(rnd() * CH), 2, 2); }
    }
    function area(narrow) {                                         // where a project's picture sits on the wall
      if (isTall()) return { x0: CW * 0.05, x1: CW * 0.95, y0: CH * 0.09, y1: CH * 0.5 };
      const w0 = narrow ? 0.64 : 0.45;
      return isRtl() ? { x0: CW * 0.025, x1: CW * (1 - w0), y0: CH * 0.13, y1: CH * 0.87 } : { x0: CW * w0, x1: CW * 0.975, y0: CH * 0.13, y1: CH * 0.87 };
    }
    function drawMedia(ctx, src, sw, sh, spec) {
      const a = area(spec.narrow), aw = a.x1 - a.x0, ah = a.y1 - a.y0, k = Math.min(aw / sw, ah / sh), g = spec.gain != null ? spec.gain : 1;
      const rw = Math.max(8, Math.round(sw * k)), rh = Math.max(8, Math.round(sh * k));
      const rx = Math.round(isTall() ? a.x0 + (aw - rw) / 2 : (isRtl() ? a.x0 : a.x1 - rw)), ry = Math.round(a.y0 + (ah - rh) / 2);
      tmp.width = rw; tmp.height = rh; tx.drawImage(src, 0, 0, rw, rh);
      const d = tx.getImageData(0, 0, rw, rh), p = d.data, col = COL[spec.tint === 'm' ? 'm' : 'c'];
      for (let i = 0; i < p.length; i += 4) {                 // duotone: brightness -> colour, highlights lean white
        let l = (0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]) / 255; l = Math.pow(Math.min(1, Math.max(0, (l - 0.03) * 1.3)), 0.92);
        const hi = l * l * l * 0.28;
        p[i] = Math.min(255, (col[0] * l + hi) * 255 * g); p[i + 1] = Math.min(255, (col[1] * l + hi) * 255 * g); p[i + 2] = Math.min(255, (col[2] * l + hi) * 255 * g); p[i + 3] = 255;
      }
      tx.putImageData(d, 0, 0); ctx.drawImage(tmp, rx, ry);
      ctx.strokeStyle = rgb(col, 1.1); ctx.lineWidth = 2; ctx.strokeRect(rx - 4, ry - 4, rw + 8, rh + 8);           // the figure frame
      ctx.fillStyle = '#fff'; [[rx - 4, ry - 4], [rx + rw + 4, ry - 4], [rx - 4, ry + rh + 4], [rx + rw + 4, ry + rh + 4]].forEach(([x, y]) => ctx.fillRect(x - 3, y - 3, 6, 6));   // selection handles
    }
    function drawText(ctx, spec) {                            // words as relief
      const a = area(), aw = a.x1 - a.x0, ah = a.y1 - a.y0, words = spec.words || [], rtl = root.dir === 'rtl';
      let fs = ah / words.length * 0.86;
      const f = () => `900 ${Math.round(fs)}px Satoshi, Alexandria, "IBM Plex Sans Arabic", sans-serif`;
      ctx.font = f(); while (fs > 8 && Math.max(...words.map((w) => ctx.measureText(w).width)) > aw * 0.94) { fs *= 0.93; ctx.font = f(); }
      ctx.textBaseline = 'middle'; ctx.textAlign = rtl ? 'right' : 'left';
      const x = rtl ? a.x1 - aw * 0.03 : a.x0 + aw * 0.03, step = ah / words.length;
      words.forEach((w, i) => { ctx.shadowColor = rgb(COL.c); ctx.shadowBlur = 3; ctx.fillStyle = rgb(COL[i === words.length - 1 ? 'm' : 'c'], i === words.length - 1 ? 1.1 : 1); ctx.fillText(w, x, a.y0 + step * (i + 0.5)); });
      ctx.shadowBlur = 0;
    }

    function paint(L, spec) {
      const ctx = L.ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, CW, CH);
      if (spec) {
        if (spec.kind === 'face') drawFace(ctx);
        else if (spec.kind === 'mark') drawMark(ctx, spec);
        else if (spec.kind === 'dim') drawDim(ctx);
        else if (spec.kind === 'text') drawText(ctx, spec);
        else if (spec.kind === 'img') { const im = getImg(spec.src, () => repaintSpec(spec)); if (im) drawMedia(ctx, im, im.naturalWidth, im.naturalHeight, spec); }
        else if (spec.kind === 'video') { const v = getVideo(spec.src); if (videoReady()) drawMedia(ctx, v, v.videoWidth, v.videoHeight, spec); }
      }
      L.tex.needsUpdate = true;
    }
    function repaintSpec(spec) { if (S.cur === spec) paint(A, spec); if (S.next === spec) paint(B, spec); kick = performance.now(); }
    function repaintAll() { if (!A) return; paint(A, S.cur); if (S.morphing) paint(B, S.next); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(repaintAll);

    /* ---------------------------------------------------------------- scene changes: the wall rebuilds itself */
    const S = { cur: null, next: null, m: 1, morphing: false, target: null, last: null };
    let started = !!resume, kick = 0;
    function finishMorph() {
      const t = A; A = B; B = t; U.uA.value = A.tex; U.uB.value = B.tex;
      S.cur = S.next; S.next = null; S.morphing = false; S.m = 1; U.uMorph.value = 0;
      if (!(S.cur && S.cur.kind === 'video') && vid) vid.pause();
    }
    function request(spec) {
      if (S.target === spec.id) return;
      S.target = spec.id; kick = performance.now();
      if (S.morphing) finishMorph();
      if (S.cur && S.cur.id === spec.id) return;
      if (spec.kind === 'video') { const v = getVideo(spec.src); v.play().catch(() => {}); }
      if (!S.cur) { S.cur = spec; paint(A, spec); return; }
      S.next = spec; paint(B, spec); S.morphing = true; S.m = 0; U.uMorph.value = 0.0001;
      if (reducedNow() || !started) finishMorph();
    }
    api.refresh = () => { repaintAll(); kick = performance.now(); };
    api.scene = (s) => { if (typeof s === 'string') s = { id: s, kind: s }; if (!A) { api._pending = s; return; } request(s); };

    /* ---------------------------------------------------------------- pointer, gaze, camera */
    const pointer = { x: innerWidth / 2, y: innerHeight / 2, moved: -99, mouse: false };
    on(window, 'pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.moved = performance.now(); pointer.mouse = true; }, { passive: true });
    const st = { power: (resume || reducedNow()) ? 1 : 0, intro: (resume || reducedNow()) ? 0 : 1, glitch: 0, par: { x: 0, y: 0 }, shear: { x: 0, y: 0 }, fx: 1 };
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();

    function resize(force) {
      const na = innerWidth / innerHeight;
      if (force || Math.abs(na - asp0) > (isMobile ? 0.1 : 0.02)) setup();
      camera.aspect = na; camera.updateProjectionMatrix();
      dpr = pickDpr(); renderer.setPixelRatio(dpr); composer.setPixelRatio(dpr);
      renderer.setSize(innerWidth, innerHeight, false); composer.setSize(innerWidth, innerHeight);
      const s = renderer.getDrawingBufferSize(new THREE.Vector2()); crt.uniforms.uRes.value.set(s.x, s.y);
      kick = performance.now();
    }
    let rz = 0; on(window, 'resize', () => { clearTimeout(rz); rz = setTimeout(() => resize(false), 200); });
    // if the GPU drops the context, do not trust the driver's restore: rebuild the whole stack and resume the same scene.
    // After a second loss the wall renders lighter (no bloom, lower resolution).
    let rebuilding = false;
    on(canvas, 'webglcontextlost', () => { api._lost = (api._lost || 0) + 1; }, false);
    on(canvas, 'webglcontextrestored', () => {
      if (rebuilding) return; rebuilding = true;
      const keep = S.morphing ? S.next : S.cur, wasStarted = started;
      setTimeout(() => { api._teardown(); const old = document.getElementById('face'), fresh = old.cloneNode(false); old.replaceWith(fresh); api._pending = keep; api._want = wasStarted; try { build(lib, true); } catch (e) { console.warn('[wall] rebuild failed', e); api.failed = true; window.dispatchEvent(new Event('zeed:wall-failed')); } }, 250);
    });
    setup();
    const clock = new THREE.Clock();
    let raf = 0, time = 0, ema = 0.016, slow = 0;
    const toScreen = (u, v) => [innerWidth * (0.5 + (u - 0.5) / OVER), innerHeight * (0.5 + (v - 0.5) / OVER)];

    function frame() {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, clock.getDelta()); time += dt;
      if (api.hidden || document.hidden) return;
      const now = performance.now(), calm = api.paused || reducedNow();
      if (api.paused && !S.morphing && now - kick > 2500) return;          // "pause the 3D" — only redraw when something changes

      // adaptive quality: a slow GPU renders at a lower resolution instead of stuttering
      ema += (dt - ema) * 0.04;
      if (ema > 0.036 && now > 6000) { slow += dt; if (slow > 2 && dprScale > 0.56) { dprScale *= 0.82; slow = 0; ema = 0.016; resize(false); } } else slow = 0;

      // the face looks at the cursor (idle: slowly looks around)
      const faceOn = (S.cur && S.cur.kind === 'face') || (S.morphing && S.next && S.next.kind === 'face');
      if (faceOn && !calm) {
        const fr = face.rect, [fcx, fcy] = toScreen(fr.cx / CW, (fr.top + fr.fh * 0.34) / CH);
        let gx, gy;
        if (pointer.mouse && now - pointer.moved < 3500) { gx = (pointer.x - fcx) / (innerWidth * 0.24); gy = (fcy - pointer.y) / (innerHeight * 0.3); }
        else { gx = Math.sin(time * 0.33) * 0.95; gy = Math.sin(time * 0.5 + 1) * 0.55; }
        gx = Math.max(-1, Math.min(1, gx)); gy = Math.max(-0.8, Math.min(1, gy));
        const k = 1 - Math.exp(-dt * 7); face.look.x += (gx - face.look.x) * k; face.look.y += (gy - face.look.y) * k;
        let best = face.cur, bd = Infinity;
        POSES.forEach((q, n) => { const d = (q.x - face.look.x) ** 2 + (q.y - face.look.y) ** 2 * 1.2; if (d < bd) { bd = d; best = n; } });
        const cd = (POSES[face.cur].x - face.look.x) ** 2 + (POSES[face.cur].y - face.look.y) ** 2 * 1.2;
        if (best !== face.cur && bd < cd - 0.03 && face.mixT >= 1) { face.prev = face.cur; face.cur = best; face.mixT = 0; st.glitch = Math.min(1, st.glitch + 0.5); }
      }
      if (face.mixT < 1) face.mixT = Math.min(1, face.mixT + dt / 0.22);
      st.glitch *= Math.exp(-dt * 6);

      // morph between pictures
      if (S.morphing) { S.m = Math.min(1, S.m + dt / 1.15); U.uMorph.value = S.m; if (S.m >= 1) finishMorph(); }
      if (isLive(S.cur) && (S.cur.kind !== 'face' || faceOn)) paint(A, S.cur);
      if (S.morphing && isLive(S.next)) paint(B, S.next);

      // cursor -> wall space trail (pins burst where it passes)
      if (!api.paused) {
        tctx.globalCompositeOperation = 'source-over';
        tctx.fillStyle = `rgba(0,0,0,${(1 - Math.exp(-dt * 2.6)).toFixed(3)})`; tctx.fillRect(0, 0, COLS, ROWS);
        if (pointer.mouse && now - pointer.moved < 80 && !calm) {
          ndc.set(pointer.x / innerWidth * 2 - 1, -(pointer.y / innerHeight) * 2 + 1);
          ray.setFromCamera(ndc, camera);
          if (ray.ray.intersectPlane(plane, hit)) {
            const u = hit.x / WALL_W + 0.5, v = hit.y / WALL_H + 0.5, tx2 = u * COLS, ty2 = (1 - v) * ROWS;
            const mv = S.last ? Math.hypot(tx2 - S.last[0], ty2 - S.last[1]) : 0; S.last = [tx2, ty2];
            if (mv > 0.2) {
              const r = 4 + Math.min(mv * 0.8, 7), g = tctx.createRadialGradient(tx2, ty2, 0, tx2, ty2, r);
              g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
              tctx.globalCompositeOperation = 'lighter'; tctx.fillStyle = g; tctx.fillRect(tx2 - r, ty2 - r, r * 2, r * 2);
            }
          }
        }
        trailTex.needsUpdate = true;
      }

      // pins lean toward the cursor; the camera drifts a little
      const px = pointer.mouse ? (pointer.x / innerWidth - 0.5) : 0, py = pointer.mouse ? (pointer.y / innerHeight - 0.5) : 0;
      const kp = 1 - Math.exp(-dt * 2.5);
      st.par.x += (px - st.par.x) * kp; st.par.y += (py - st.par.y) * kp;
      st.shear.x += ((calm ? 0 : px * 0.7) - st.shear.x) * (1 - Math.exp(-dt * 4)); st.shear.y += ((calm ? 0 : -py * 0.7) - st.shear.y) * (1 - Math.exp(-dt * 4));
      U.uShear.value.set(st.shear.x, st.shear.y);
      camera.position.set(calm ? 0 : st.par.x * 2.4, calm ? 0 : -st.par.y * 1.4, CAM_Z);
      camera.lookAt(0, 0, 0);

      st.fx += (((faceOn ? 1 : 0.35)) - st.fx) * (1 - Math.exp(-dt * 3));
      U.uTime.value = time; U.uIntro.value = st.intro;
      crt.uniforms.uTime.value = calm ? 0 : time; crt.uniforms.uPower.value = st.power; crt.uniforms.uGlitch.value = calm ? 0 : st.glitch; crt.uniforms.uFx.value = calm ? 0 : st.fx;
      composer.render(dt);
    }
    raf = requestAnimationFrame(frame);
    on(document, 'visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else { clock.getDelta(); raf = requestAnimationFrame(frame); } });

    api._teardown = () => {
      cancelAnimationFrame(raf); offs.forEach((f) => f());
      try { geo.dispose(); A.tex.dispose(); B.tex.dispose(); trailTex.dispose(); pinMat.dispose(); composer.dispose && composer.dispose(); renderer.dispose(); } catch (e) { /* the old context is gone */ }
    };
    api._dbg = () => ({ power: st.power, intro: st.intro, fx: st.fx, bloom: bloomPass.enabled, morph: U.uMorph.value, cols: COLS, rows: ROWS, err: renderer.getContext().getError(), lost: renderer.getContext().isContextLost() });
    api.start = function () {
      started = true; kick = performance.now();
      if (reducedNow() || !window.gsap) { st.power = 1; st.intro = 0; return; }
      window.gsap.to(st, { power: 1, duration: 0.9, delay: 0.05, ease: 'power3.inOut' });
      window.gsap.to(st, { intro: 0, duration: 1.8, delay: 0.3, ease: 'power2.inOut' });
    };
    if (api._pending) { const p = api._pending; api._pending = null; request(p); }
    if (api._want) api.start();
    renderer.compile(scene, camera);
  }
})();
