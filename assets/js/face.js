/* =====================================================================
   ZEED — 3D pinscreen face (after the fojcik recording).
   Every pixel of the face is a small 3D pin pushed toward the viewer by
   the image brightness, lit from one side. The head turns toward the
   cursor (pins morph between poses), pins burst around the cursor, the
   whole frame sits behind a curved CRT lens with a VHS tracking band.
   Three.js arrives from the inline module in index.html (window.__ZEED_THREE).
   Source: head-turn atlas in portrait-data.js (3x3 poses, alpha = subject).
   ===================================================================== */
(function () {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let api = { ready: false, start() { this._wantStart = true; } };
  window.ZEEDFace = api;

  function boot() {
    const lib = window.__ZEED_THREE;
    if (!lib || !window.ZEED_PORTRAIT_ATLAS) return;
    try { build(lib); } catch (e) { console.warn('[face]', e); window.dispatchEvent(new Event('zeed:face-ready')); }
  }
  if (window.__ZEED_THREE) boot(); else window.addEventListener('zeed:three', boot, { once: true });

  function build({ THREE, EffectComposer, RenderPass, UnrealBloomPass, ShaderPass }) {
    const canvas = document.getElementById('face');
    const isMobile = innerWidth <= 768;
    const COLS = isMobile ? 52 : 72, ROWS = Math.round(COLS * 1.25);
    const FACE_H = 11, FACE_W = FACE_H * 0.8;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!renderer.capabilities.isWebGL2) throw new Error('WebGL2 required');
    // cap the drawing buffer on big screens so the GPU never drops the context
    const pickDpr = () => { let d = Math.min(devicePixelRatio || 1, isMobile ? 1 : 1.5); const px = innerWidth * innerHeight; if (px * d * d > 2.2e6) d = Math.max(0.6, Math.sqrt(2.2e6 / px)); return d; };
    let dpr = pickDpr();
    renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false);
    renderer.setClearColor(0x000000, 1);
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, innerWidth / innerHeight, 0.1, 200);
    const CAM_Z = isMobile ? 30 : 23;
    camera.position.set(0, 0.2, CAM_Z);

    /* ---------- textures ---------- */
    const atlas = new THREE.TextureLoader().load(window.ZEED_PORTRAIT_ATLAS, () => { api.ready = true; window.dispatchEvent(new Event('zeed:face-ready')); if (api._wantStart) api.start(); });
    atlas.colorSpace = THREE.NoColorSpace; atlas.generateMipmaps = false; atlas.minFilter = THREE.LinearFilter;
    const trail = document.createElement('canvas'); trail.width = 128; trail.height = 160;
    const tctx = trail.getContext('2d'); tctx.fillStyle = '#000'; tctx.fillRect(0, 0, 128, 160);
    const trailTex = new THREE.CanvasTexture(trail); trailTex.generateMipmaps = false; trailTex.minFilter = THREE.LinearFilter;

    /* ---------- pins: one instanced box per pixel, shaped on the GPU ---------- */
    const cell = FACE_H / ROWS;
    const box = new THREE.BoxGeometry(cell * 0.78, cell * 0.78, 1); box.translate(0, 0, 0.5);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = box.index; geo.attributes.position = box.attributes.position; geo.attributes.normal = box.attributes.normal;
    const N = COLS * ROWS, aCell = new Float32Array(N * 2), aRnd = new Float32Array(N);
    for (let y = 0, k = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++, k++) { aCell[k * 2] = (x + 0.5) / COLS; aCell[k * 2 + 1] = (y + 0.5) / ROWS; aRnd[k] = Math.random(); }
    geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(aCell, 2));
    geo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(aRnd, 1));
    geo.instanceCount = N;
    const U = {
      uFace: { value: atlas }, uTrail: { value: trailTex },
      uOffA: { value: new THREE.Vector2(0, 2 / 3) }, uOffB: { value: new THREE.Vector2(0, 2 / 3) },
      uFlipA: { value: 0 }, uFlipB: { value: 0 }, uMix: { value: 0 }, uScale: { value: 1 / 3 },
      uIntro: { value: reduced ? 0 : 1 }, uTime: { value: 0 }, uDepth: { value: 1.7 },
      uSize: { value: new THREE.Vector2(FACE_W, FACE_H) },
      uLight: { value: new THREE.Vector3(0.95, 0.35, 0.42).normalize() }, uCam: { value: camera.position }
    };
    const pinMat = new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: /* glsl */`
        attribute vec2 aCell; attribute float aRnd;
        uniform sampler2D uFace, uTrail; uniform vec2 uOffA, uOffB, uSize;
        uniform float uFlipA, uFlipB, uMix, uScale, uIntro, uTime, uDepth;
        varying vec3 vN; varying vec3 vCol; varying vec3 vW; varying float vVis; varying float vFront;
        vec4 cellTex(vec2 i, vec2 off, float fl){ if (fl > 0.5) i.x = 1.0 - i.x; i = clamp(i, 0.004, 0.996); return texture2D(uFace, off + i * uScale); }
        void main(){
          vec4 c = mix(cellTex(aCell, uOffA, uFlipA), cellTex(aCell, uOffB, uFlipB), uMix);
          float L = dot(c.rgb, vec3(0.299, 0.587, 0.114));
          float tr = texture2D(uTrail, aCell).r;
          float wave = smoothstep(aCell.y - 0.18, aCell.y, (1.0 - uIntro) * 1.25);    // pins rise bottom -> top
          float vis = step(0.14, c.a) * step(0.001, wave);
          float h = (0.06 + pow(L, 1.05) * 1.0) * uDepth * wave + tr * (0.5 + aRnd * 1.1) * uDepth;
          vec3 p = position; p.z *= max(h, 0.001); p.xy *= vis;
          vec2 dir = normalize(vec2(aRnd - 0.5, fract(aRnd * 13.7) - 0.5) + 1e-4);
          vec3 base = vec3((aCell.x - 0.5) * uSize.x, (aCell.y - 0.5) * uSize.y, 0.0);
          base.xy += dir * tr * tr * (0.35 + aRnd * 0.9);                            // pins burst around the cursor
          base.z += tr * tr * 1.4 * aRnd;
          vec4 w = modelMatrix * vec4(base + p, 1.0);
          vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vVis = vis; vFront = step(0.5, normal.z);
          float lt = pow(L, 1.35) * 1.1;
          vec3 tone = vec3(lt) * vec3(0.7, 0.9, 1.0);                                // cool, near-monochrome
          vec3 iri = mix(vec3(0.35, 0.77, 0.95), mix(vec3(0.93, 0.11, 0.52), vec3(0.55, 0.5, 1.0), 0.5), aRnd);
          float edge = 1.0 - smoothstep(0.0, 0.08, abs(aCell.y - (1.0 - uIntro) * 1.25 + 0.04));
          vCol = mix(tone, iri * (0.8 + L), smoothstep(0.15, 0.7, tr)) + vec3(0.36, 0.78, 0.95) * edge * 0.9 * step(0.02, uIntro);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uLight, uCam;
        varying vec3 vN; varying vec3 vCol; varying vec3 vW; varying float vVis; varying float vFront;
        void main(){
          if (vVis < 0.5) discard;
          vec3 n = normalize(vN), l = normalize(uLight), v = normalize(uCam - vW);
          float diff = max(dot(n, l), 0.0);
          float spec = pow(max(dot(n, normalize(l + v)), 0.0), 36.0);
          vec3 col = vCol * (0.07 + diff * 1.35 + vFront * 0.12) + vec3(0.75, 0.92, 1.0) * spec * 0.55 * (0.25 + vCol.g);
          gl_FragColor = vec4(col, 1.0);
        }`
    });
    const pins = new THREE.Mesh(geo, pinMat); pins.frustumCulled = false;
    pins.position.y = isMobile ? 1.8 : -0.4;
    scene.add(pins);

    /* ---------- grid wall behind (the CRT lens curves it) ---------- */
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */`
        varying vec2 vP; uniform float uTime;
        void main(){
          vec2 g = abs(fract(vP / vec2(1.05, 1.45)) - 0.5);
          float line = 1.0 - smoothstep(0.0, 0.035, min(g.x * 1.05, g.y * 1.45));
          float fall = smoothstep(26.0, 6.0, length(vP * vec2(0.8, 1.0)));
          gl_FragColor = vec4(vec3(0.62, 0.68, 0.72) * line * 0.5 * fall, 1.0);
        }`
    }));
    wall.position.z = -3.5; scene.add(wall);

    /* ---------- post: bloom + CRT lens, VHS tracking band, RGB split, scanlines ---------- */
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: isMobile ? 0 : 4 });
    const composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.38, 0.5, 0.55);
    composer.addPass(bloom);
    const crt = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(size.x, size.y) }, uBend: { value: 0 }, uPower: { value: 0 }, uGlitch: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */`
        uniform sampler2D tDiffuse; uniform float uTime, uBend, uPower, uGlitch; uniform vec2 uRes; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){
          vec2 c = vUv - 0.5; float asp = uRes.x / uRes.y; vec2 cc = c * vec2(asp, 1.0);
          c /= mix(1.0, 0.7, uBend);
          c *= 1.0 + (0.12 + uBend * 0.45) * dot(cc, cc);                         // CRT lens
          float sy = mix(0.002, 0.5, smoothstep(0.3, 1.0, uPower)), sx = mix(0.0, 0.5, smoothstep(0.0, 0.3, uPower));
          if (abs(c.x) > sx || abs(c.y) > sy) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
          vec2 uv = c + 0.5;
          float band = fract(uTime * 0.06);                                         // VHS tracking band drifting down
          float inB = smoothstep(0.06, 0.0, abs(1.0 - uv.y - band));
          float row = floor(uv.y * uRes.y / 2.0);
          uv.x += (h(vec2(row, floor(uTime * 24.0))) - 0.5) * 0.035 * inB + sin(uv.y * 90.0 + uTime * 6.0) * 0.004 * inB;
          float gl = h(vec2(floor(vUv.y * 80.0), floor(uTime * 30.0)));
          uv.x += step(0.66, gl) * (gl - 0.83) * 0.05 * uGlitch;
          float ca = 0.0018 + 0.004 * inB + 0.006 * uGlitch;
          vec3 col = vec3(texture2D(tDiffuse, uv + vec2(ca, 0.0)).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - vec2(ca, 0.0)).b);
          col += inB * 0.05 * h(uv * uRes + uTime);
          float streak = step(0.9982, h(vec2(floor(uv.y * uRes.y / 2.0), floor(uTime * 12.0)))) * step(0.45, h(vec2(floor(uv.x * 14.0), row + floor(uTime * 12.0))));
          col += vec3(0.85) * streak * 0.4;
          col *= 0.9 + 0.1 * sin(uv.y * uRes.y * 1.5708);                          // scanlines
          col *= smoothstep(1.05, 0.38, length(cc * vec2(0.75, 1.0)));             // vignette
          col += (h(vUv * uRes + fract(uTime) * 91.0) - 0.5) * 0.04;               // grain
          col += vec3(0.85, 0.95, 1.0) * (1.0 - smoothstep(0.0, 0.45, uPower)) * 1.8;
          gl_FragColor = vec4(col, 1.0);
        }`
    });
    composer.addPass(crt);
    composer.setPixelRatio(dpr); composer.setSize(innerWidth, innerHeight);

    /* ---------- head-turn poses (atlas cell, gaze x/y, mirrored) ---------- */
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
    const off = (i) => new THREE.Vector2((i % 3) / 3, 1 - (Math.floor(i / 3) + 1) / 3);

    const pointer = { x: innerWidth / 2, y: innerHeight / 2, moved: -99, mouse: false };
    addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; if (e.pointerType === 'mouse') { pointer.moved = performance.now(); pointer.mouse = true; } }, { passive: true });
    const st = { power: reduced ? 1 : 0, intro: reduced ? 0 : 1, cur: 0, mixT: 1, glitch: 0, look: { x: 0, y: 0 }, last: null, par: { x: 0, y: 0 } };
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), tmp = new THREE.Vector3();

    function resize() {
      camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
      dpr = pickDpr(); renderer.setPixelRatio(dpr); composer.setPixelRatio(dpr);
      renderer.setSize(innerWidth, innerHeight, false); composer.setSize(innerWidth, innerHeight);
      const s = renderer.getDrawingBufferSize(new THREE.Vector2()); crt.uniforms.uRes.value.set(s.x, s.y);
    }
    let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 150); });
    canvas.addEventListener('webglcontextrestored', () => { resize(); trailTex.needsUpdate = true; });

    const scrollY = () => (window.ZEED && window.ZEED.scroll ? window.ZEED.scroll.y : window.scrollY);
    const clock = new THREE.Clock();
    let raf = 0, shown = true, time = 0;
    function frame() {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, clock.getDelta()); time += dt;
      const y = scrollY(), vh = innerHeight, out = Math.min(1, Math.max(0, y / (vh * 0.9)));
      const on = out < 1;
      if (on !== shown) { shown = on; canvas.style.visibility = on ? 'visible' : 'hidden'; }
      if (!on || !api.ready || api.paused) return;
      const now = performance.now();

      // gaze from the cursor (idle: slow look-around)
      tmp.set(0, pins.position.y + FACE_H * 0.12, 0).project(camera);
      const fcx = (tmp.x * 0.5 + 0.5) * innerWidth, fcy = (-tmp.y * 0.5 + 0.5) * innerHeight;
      let gx, gy;
      if (pointer.mouse && now - pointer.moved < 3500) { gx = (pointer.x - fcx) / (innerWidth * 0.24); gy = (fcy - pointer.y) / (innerHeight * 0.3); }
      else { gx = Math.sin(time * 0.33) * 0.95; gy = Math.sin(time * 0.5 + 1) * 0.55; }
      gx = Math.max(-1, Math.min(1, gx)); gy = Math.max(-0.8, Math.min(1, gy));
      const k = 1 - Math.exp(-dt * 7); st.look.x += (gx - st.look.x) * k; st.look.y += (gy - st.look.y) * k;
      if (!reduced) {
        let best = st.cur, bd = Infinity;
        POSES.forEach((q, n) => { const d = (q.x - st.look.x) ** 2 + (q.y - st.look.y) ** 2 * 1.2; if (d < bd) { bd = d; best = n; } });
        const cd = (POSES[st.cur].x - st.look.x) ** 2 + (POSES[st.cur].y - st.look.y) ** 2 * 1.2;
        if (best !== st.cur && bd < cd - 0.03 && st.mixT >= 1) {
          U.uOffA.value.copy(off(POSES[st.cur].i)); U.uFlipA.value = POSES[st.cur].f || 0;
          U.uOffB.value.copy(off(POSES[best].i)); U.uFlipB.value = POSES[best].f || 0;
          st.cur = best; st.mixT = 0; st.glitch = Math.min(1, st.glitch + 0.5);
        }
      }
      // the whole pin block turns in 3D toward the cursor (continuous, between the pose swaps)
      const kr = 1 - Math.exp(-dt * 5);
      pins.rotation.y += ((reduced ? 0 : st.look.x * 0.45) - pins.rotation.y) * kr;
      pins.rotation.x += ((reduced ? 0 : -st.look.y * 0.2) - pins.rotation.x) * kr;
      if (st.mixT < 1) st.mixT = Math.min(1, st.mixT + dt / 0.22);
      U.uMix.value = st.mixT * st.mixT * (3 - 2 * st.mixT);
      st.glitch *= Math.exp(-dt * 6);

      // cursor -> face-space trail (pins burst where it passes)
      tctx.globalCompositeOperation = 'source-over';
      tctx.fillStyle = `rgba(0,0,0,${(1 - Math.exp(-dt * 2.6)).toFixed(3)})`; tctx.fillRect(0, 0, 128, 160);
      if (pointer.mouse && now - pointer.moved < 80 && !reduced) {
        ndc.set(pointer.x / innerWidth * 2 - 1, -(pointer.y / innerHeight) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        if (ray.ray.intersectPlane(plane, hit)) {
          const u = hit.x / FACE_W + 0.5, v = (hit.y - pins.position.y) / FACE_H + 0.5;
          const tx = u * 128, ty = (1 - v) * 160;
          const mv = st.last ? Math.hypot(tx - st.last[0], ty - st.last[1]) : 0; st.last = [tx, ty];
          if (mv > 0.2) {
            const r = 9 + Math.min(mv * 1.4, 12);
            const g = tctx.createRadialGradient(tx, ty, 0, tx, ty, r);
            g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
            tctx.globalCompositeOperation = 'lighter'; tctx.fillStyle = g; tctx.fillRect(tx - r, ty - r, r * 2, r * 2);
          }
        }
      }
      trailTex.needsUpdate = true;

      // camera: gentle parallax, dolly back as the page scrolls
      const px = pointer.mouse ? (pointer.x / innerWidth - 0.5) : 0, py = pointer.mouse ? (pointer.y / innerHeight - 0.5) : 0;
      st.par.x += (px - st.par.x) * (1 - Math.exp(-dt * 2.5)); st.par.y += (py - st.par.y) * (1 - Math.exp(-dt * 2.5));
      camera.position.set(st.par.x * (reduced ? 0 : 1.6), 0.2 - st.par.y * (reduced ? 0 : 0.9), CAM_Z + out * 10);
      camera.lookAt(0, 0.2 - out * 1.5, 0);
      U.uTime.value = time;
      crt.uniforms.uTime.value = reduced ? 0 : time;
      crt.uniforms.uBend.value = reduced ? 0 : Math.min(1, out * 1.3);
      crt.uniforms.uPower.value = st.power * (1 - Math.max(0, (out - 0.6) / 0.4));
      crt.uniforms.uGlitch.value = reduced ? 0 : st.glitch;
      U.uIntro.value = st.intro;
      composer.render(dt);
    }
    raf = requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else { clock.getDelta(); raf = requestAnimationFrame(frame); } });

    api.start = function () {
      if (!api.ready) { api._wantStart = true; return; }
      api._wantStart = false;
      if (reduced || !window.gsap) { st.power = 1; st.intro = 0; return; }
      window.gsap.to(st, { power: 1, duration: 0.9, delay: 0.05, ease: 'power3.inOut' });
      window.gsap.to(st, { intro: 0, duration: 1.6, delay: 0.3, ease: 'power2.inOut' });
    };
    if (api._wantStart) api.start();
    renderer.compile(scene, camera);
  }
})();
