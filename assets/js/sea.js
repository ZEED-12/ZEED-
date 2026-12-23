/* =====================================================================
   ZEED — the sea.
   A live ocean the visitor sails across by scrolling. The idea comes from
   Boomah Engine, whose showcase is a boat that floats: here the boat is lifted
   by the same wave function that draws the water, and every project stands in
   the sea as a landmark.

   The canvas is transparent above the horizon. The sky is the page background,
   and the giant name stands between the two, so the sea and the statue cover it.

   main.js drives it:  ZEEDSea.state.t   position along the route (0 .. 7, fractional)
                       ZEEDSea.state.gate / .swell / .side / .hover / .calm / .paused
   ===================================================================== */
window.ZEED_BUILD_SEA = function (THREE) {
  'use strict';
  const canvas = document.getElementById('sea');
  const FILE = location.protocol === 'file:';                    // textures from disk are blocked by the browser there
  const GAP = 260;                                               // metres between two landmarks
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const damp = (a, b, r, dt) => lerp(a, b, 1 - Math.exp(-r * dt));

  const state = { t: 0, gate: 1, swell: 1, side: 1, hover: -1, calm: false, paused: false, sky: [0x5a / 255, 0xc5 / 255, 0xf1 / 255], px: 0, py: 0, moved: -1e9, horizon: 0.64 };

  /* ------------------------------------------------------------ renderer */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!renderer.capabilities.isWebGL2) throw new Error('WebGL2 required');
  renderer.setClearColor(0x000000, 0);
  let quality = 1;
  const pickDpr = () => { const px = innerWidth * innerHeight, cap = 1.9e6 * quality; return Math.min(devicePixelRatio || 1, 1.75, Math.max(0.6, Math.sqrt(cap / px))); };
  const portrait = () => innerWidth / innerHeight < 0.8;

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(38, 1, 0.3, 900);
  const mirror = new THREE.PerspectiveCamera(38, 1, 0.3, 900);
  const C = { cyan: new THREE.Color('#5AC5F1'), magenta: new THREE.Color('#ED1C84'), white: new THREE.Color('#ffffff'), black: new THREE.Color('#050608') };

  const hemi = new THREE.HemisphereLight(0xffffff, 0x0a0c10, 1.5); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(-40, 60, 50); scene.add(key);
  const rim = new THREE.DirectionalLight(0xed1c84, 3.2); rim.position.set(50, 18, -60); scene.add(rim);

  /* ------------------------------------------------------------ waves: one function, in JS and in GLSL */
  const WAVES = [[0.25, 1.0, 46, 0.9, 0.62], [-0.72, 0.8, 31, 0.6, 0.8], [0.95, 0.35, 19, 0.34, 1.05], [-0.3, 1.0, 12.5, 0.2, 1.35], [0.6, 0.85, 7.7, 0.11, 1.8], [-0.95, 0.4, 4.9, 0.06, 2.3]]
    .map(([x, z, L, a, w]) => { const n = Math.hypot(x, z), k = 2 * Math.PI / L; return { kx: x / n * k, kz: z / n * k, L, a, w }; });
  function waveAt(x, z, time, amp, out) {
    let h = 0, dx = 0, dz = 0;
    for (const w of WAVES) { const p = w.kx * x + w.kz * z + w.w * time, e = Math.exp(Math.sin(p) - 1) * w.a, d = e * Math.cos(p); h += e - 0.4658 * w.a; dx += d * w.kx; dz += d * w.kz; }
    out.h = h * amp; out.dx = dx * amp; out.dz = dz * amp; return out;
  }
  const f = (n) => { const s = n.toFixed(5); return s; };
  const GLSL_WAVES = `vec3 sea(vec2 p, float time, float amp, float dist){ vec3 r = vec3(0.0); float ph, e, d, k;
    ${WAVES.map((w) => `ph = dot(p, vec2(${f(w.kx)}, ${f(w.kz)})) + ${f(w.w)} * time; k = 1.0 - smoothstep(${f(w.L * 7)}, ${f(w.L * 18)}, dist); e = exp(sin(ph) - 1.0) * ${f(w.a)} * k; d = e * cos(ph); r += vec3(e - ${f(0.4658 * w.a)} * k, d * ${f(w.kx)}, d * ${f(w.kz)});`).join('\n')}
    return r * amp; }`;

  /* ------------------------------------------------------------ water */
  function rippleTexture() {                                     // tileable gradient noise, stored as a slope map
    const n = 256, h = new Float32Array(n * n);
    for (let o = 0; o < 26; o++) { const ax = Math.round((Math.random() * 2 - 1) * (4 + o)), ay = Math.round((Math.random() * 2 - 1) * (4 + o)), ph = Math.random() * 6.28, a = 1 / (2.5 + Math.hypot(ax, ay)); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] += Math.sin((ax * x + ay * y) / n * 6.28318 + ph) * a; }
    const d = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, r = y * n + (x + 1) % n, u = ((y + 1) % n) * n + x; d[i * 4] = clamp(128 + (h[r] - h[i]) * 420, 0, 255); d[i * 4 + 1] = clamp(128 + (h[u] - h[i]) * 420, 0, 255); d[i * 4 + 2] = clamp(128 + h[i] * 60, 0, 255); d[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType });
  const W = {
    uTime: { value: 0 }, uAmp: { value: 0.5 }, uCenter: { value: new THREE.Vector2() }, uEye: { value: new THREE.Vector3() }, uRefl: { value: rt.texture }, uRipple: { value: rippleTexture() },
    uSky: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 0.2, -1) }, uSunK: { value: 1 }, uGrid: { value: 0 }, uQuiet: { value: new THREE.Vector2(1, 0) }, uShade: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
    uBoat: { value: new THREE.Vector2() }, uBoatDir: { value: new THREE.Vector2(0, -1) }, uWake: { value: 0 }, uDrops: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0, 0, -99)) }
  };
  const ring = (() => {                                          // polar grid: dense near the eye, sparse at the horizon
    const R = 150, S = 168, pos = new Float32Array((R + 1) * (S + 1) * 3), idx = [];
    for (let j = 0, k = 0; j <= R; j++) { const r = j === 0 ? 0 : 0.9 * Math.pow(820 / 0.9, j / R); for (let i = 0; i <= S; i++, k += 3) { const a = i / S * Math.PI * 2; pos[k] = Math.cos(a) * r; pos[k + 2] = Math.sin(a) * r; } }
    for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i, b = a + S + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); return g;
  })();
  const water = new THREE.Mesh(ring, new THREE.ShaderMaterial({
    uniforms: W, side: THREE.DoubleSide,
    vertexShader: `uniform float uTime, uAmp; uniform vec2 uCenter; varying vec3 vP; varying float vD; ${GLSL_WAVES}
      void main(){ vec2 p = position.xz + uCenter; vD = length(position.xz); vec3 s = sea(p, uTime, uAmp, vD); vP = vec3(p.x, s.x, p.y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: `uniform float uTime, uAmp, uGrid, uWake, uSunK; uniform vec2 uQuiet; uniform float uShade; uniform vec3 uEye, uSky, uSun, uSunDir; uniform vec2 uRes, uBoat, uBoatDir; uniform sampler2D uRefl, uRipple; uniform vec3 uDrops[4];
      varying vec3 vP; varying float vD; ${GLSL_WAVES}
      float line(float x, float w){ float a = fwidth(x); float g = abs(fract(x - 0.5) - 0.5); return 1.0 - smoothstep(w, w + a * 1.2, g); }
      void main(){
        vec3 s = sea(vP.xz, uTime, uAmp, vD);
        float near = 1.0 - smoothstep(20.0, 260.0, vD);
        vec4 r1 = texture2D(uRipple, vP.xz * 0.043 + vec2(uTime * 0.011, uTime * 0.017)), r2 = texture2D(uRipple, vP.zx * 0.11 - vec2(uTime * 0.021, uTime * 0.013));
        vec2 rp = ((r1.xy - 0.5) * 0.5 + (r2.xy - 0.5) * 0.34) * (0.3 + 0.7 * near);
        float drops = 0.0;                                       // rings where the visitor touched the water
        for (int i = 0; i < 4; i++) { float age = uTime - uDrops[i].z; vec2 q = vP.xz - uDrops[i].xy; float d = length(q); float w = (d - age * 5.5); float g = exp(-w * w * 0.9) * exp(-age * 1.1) * step(0.0, age); rp += q / max(d, 0.1) * g * cos(w * 2.6) * 0.9; drops += g; }
        vec3 n = normalize(vec3(-s.y - rp.x, 1.0, -s.z - rp.y));
        vec3 v = normalize(uEye - vP);
        float nv = max(dot(n, v), 0.0);
        float fr = 0.02 + 0.92 * pow(1.0 - nv, 5.4);
        vec2 uv = gl_FragCoord.xy / uRes; uv.y = 1.0 - uv.y;
        vec4 refl = texture2D(uRefl, clamp(uv + vec2(n.x * 0.16, -n.z * 0.1), 0.002, 0.998));
        float solid = clamp(refl.a, 0.0, 1.0); vec3 above = mix(uSky * 0.66, refl.rgb, solid);
        vec3 deep = vec3(0.0022, 0.0028, 0.0038) + uSky * 0.012;
        vec3 col = mix(deep, above, min(fr, 0.86));
        vec3 rv = reflect(-v, n);
        col += uSun * uSunK * (pow(max(dot(rv, uSunDir), 0.0), 240.0) * 2.2 + pow(max(dot(rv, uSunDir), 0.0), 26.0) * 0.16);
        // foam on steep crests, and the wake the boat leaves
        float grain = r1.z * 0.6 + r2.z * 0.5;
        float crest = smoothstep(0.95, 2.1, s.x) * smoothstep(0.46, 0.72, grain) * smoothstep(0.9, 1.8, uAmp);
        vec2 q = vP.xz - uBoat; float al = dot(q, -uBoatDir), si = abs(dot(q, vec2(-uBoatDir.y, uBoatDir.x)));
        float wd = 1.0 + max(al, 0.0) * 0.13;
        float wake = smoothstep(-2.2, 1.0, al) * exp(-max(al, 0.0) / 30.0) * (1.0 - smoothstep(wd * 0.35, wd * 1.1, si)) * smoothstep(0.32, 0.66, grain + 0.18 * exp(-max(al, 0.0) / 8.0));
        float arm = smoothstep(0.0, 3.0, al) * exp(-max(al, 0.0) / 34.0) * (1.0 - smoothstep(0.1, 0.55 + al * 0.03, abs(si - 0.8 - al * 0.32))) * smoothstep(0.4, 0.7, grain);
        float foam = clamp(crest * 0.7 + (wake * 1.15 + arm * 0.7) * uWake + drops * 0.22, 0.0, 1.0);
        col = mix(col, vec3(0.93, 0.97, 1.0), foam * 0.9);
        // the engine's editor view: the same surface, shown as its grid
        float g = max(line(vP.x * 0.5, 0.012), line(vP.z * 0.5, 0.012)) * (1.0 - smoothstep(30.0, 150.0, vD));
        vec2 sc = gl_FragCoord.xy / uRes - 0.5; g *= mix(0.1, 1.0, smoothstep(-0.16, 0.12, dot(sc, uQuiet)));
        vec3 cy = vec3(0.102, 0.558, 0.879);
        col = mix(col, mix(col * 0.35, cy * (0.75 + s.x * 0.35), g), uGrid);
        col = mix(col, uSky, smoothstep(200.0, 800.0, vD) * 0.3);
        // calmer, darker water under the words
        col *= mix(1.0, mix(0.09, 1.0, smoothstep(uQuiet.y > 0.5 ? 0.37 : 0.02, uQuiet.y > 0.5 ? 0.57 : 0.52, gl_FragCoord.y / uRes.y)), uShade);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`
  }));
  water.frustumCulled = false; scene.add(water);

  /* ------------------------------------------------------------ helpers for building things */
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.02, ...o });
  const flat = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
  const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (parent) parent.add(o); return o; };
  const M = { white: mat('#f4f6f8'), black: mat('#0b0d11', { roughness: 0.3 }), dark: mat('#1a1e26'), grey: mat('#a9b2bd'), cyan: flat('#5AC5F1'), magenta: flat('#ED1C84') };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  function roundRect(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
  const slab = (shape, depth, bevel = 0.3) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 14 }); g.translate(0, 0, -depth / 2); return g; };
  const loader = new THREE.TextureLoader();
  const picture = (src) => { if (FILE) return null; const t = loader.load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const landmarks = [];
  // y0: how deep it hides, range: how early it rises before its stop
  function landmark(i, height, z, fn) { const g = new THREE.Group(); g.position.z = -i * GAP + z; g.visible = false; scene.add(g); const l = { i, height, g, up: 0, tick: null, z }; l.tick = fn(g, l) || null; landmarks.push(l); return l; }

  /* ------------------------------------------------------------ the boat (a small RIB, like the one in the engine) */
  const boat = new THREE.Group(); scene.add(boat);
  const boatBody = new THREE.Group(); boat.add(boatBody);
  {
    const curve = new THREE.CatmullRomCurve3([[-1.05, 0.5, 2.9], [-1.15, 0.5, 1], [-1.1, 0.55, -1], [-0.72, 0.72, -2.5], [0, 0.9, -3.35], [0.72, 0.72, -2.5], [1.1, 0.55, -1], [1.15, 0.5, 1], [1.05, 0.5, 2.9]].map((p) => new THREE.Vector3(...p)));
    mesh(new THREE.TubeGeometry(curve, 70, 0.36, 14), M.white, 0, 0, 0, boatBody);
    [[-1.05, 2.9], [1.05, 2.9]].forEach(([x, z]) => mesh(new THREE.SphereGeometry(0.36, 14, 10), M.white, x, 0.5, z, boatBody));
    const hull = new THREE.Shape([[-1, 2.7], [-1.02, -0.6], [-0.6, -2.4], [0, -3.1], [0.6, -2.4], [1.02, -0.6], [1, 2.7]].map(([x, y]) => new THREE.Vector2(x, y)));
    const hg = new THREE.ExtrudeGeometry(hull, { depth: 0.55, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.1, bevelSegments: 2 }); hg.rotateX(Math.PI / 2); mesh(hg, M.black, 0, 0.42, 0, boatBody);
    mesh(box(0.86, 0.85, 0.62), M.white, 0, 0.85, 0.1, boatBody);
    const glass = mesh(box(0.8, 0.46, 0.05), mat('#0b0d11', { roughness: 0.1 }), 0, 1.45, -0.16, boatBody); glass.rotation.x = -0.35;
    mesh(box(0.8, 0.42, 0.5), M.black, 0, 0.62, 1.35, boatBody);
    mesh(box(0.5, 0.75, 0.55), M.black, 0, 1.0, 3.0, boatBody); mesh(box(0.52, 0.12, 0.57), M.magenta, 0, 1.16, 3.0, boatBody);
    // someone at the wheel: white shirt, black hair
    const me = new THREE.Group(); me.position.set(0, 0.45, 0.78); boatBody.add(me);
    mesh(new THREE.CapsuleGeometry(0.15, 0.55, 4, 10), M.black, 0, 0.42, 0, me); mesh(new THREE.CapsuleGeometry(0.23, 0.42, 4, 12), M.white, 0, 1.1, 0, me);
    mesh(new THREE.SphereGeometry(0.17, 16, 12), mat('#8c6a55'), 0, 1.62, 0, me); mesh(new THREE.SphereGeometry(0.185, 16, 10, 0, 6.3, 0, 1.75), M.black, 0, 1.655, 0.015, me);
    [-1, 1].forEach((s) => { const arm = mesh(new THREE.CapsuleGeometry(0.07, 0.42, 4, 8), M.white, s * 0.25, 1.12, -0.22, me); arm.rotation.x = 1.0; });
    const pole = mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.7, 6), M.white, 0.62, 1.6, 2.6, boatBody);
    const flagG = new THREE.PlaneGeometry(1.0, 0.55, 10, 1); flagG.translate(0.5, 0, 0);
    const flag = mesh(flagG, flat('#ED1C84', { side: THREE.DoubleSide }), 0.64, 2.15, 2.6, boatBody); flag.rotation.y = -Math.PI / 2; pole.userData.flag = flag;
    boat.userData.flag = flag; boat.userData.flagBase = flagG.attributes.position.array.slice();
  }
  // the "selected object" look of the engine's editor
  const gizmo = new THREE.Group(); boat.add(gizmo); gizmo.visible = false;
  {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(box(3.4, 2.6, 7.4)), new THREE.LineBasicMaterial({ color: '#ffffff' })); e.position.set(0, 1.2, -0.1); gizmo.add(e);
    [['#ED1C84', [0, 0, -Math.PI / 2], [1.7, 0, 0]], ['#ffffff', [0, 0, 0], [0, 1.7, 0]], ['#5AC5F1', [Math.PI / 2, 0, 0], [0, 0, 1.7]]].forEach(([c, r, p]) => { const a = new THREE.Group(); a.rotation.set(...r); a.position.set(0, 2.8, 0); mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), flat(c), 0, 1.3, 0, a); mesh(new THREE.ConeGeometry(0.2, 0.6, 12), flat(c), 0, 2.8, 0, a); gizmo.add(a); });
  }

  /* ------------------------------------------------------------ suns: one flat disc per stop */
  const sun = mesh(new THREE.CircleGeometry(1, 96), flat('#ED1C84', { transparent: true }), 0, 0, 0, scene);

  /* ------------------------------------------------------------ the statue: a head made of pins, looking at the visitor */
  const HEAD = { h: 47, w: 37.6 };
  const headU = { uFace: { value: null }, uOffA: { value: new THREE.Vector2(0, 2 / 3) }, uOffB: { value: new THREE.Vector2(0, 2 / 3) }, uFlipA: { value: 0 }, uFlipB: { value: 0 }, uMix: { value: 1 }, uSize: { value: new THREE.Vector2(HEAD.w, HEAD.h) }, uTime: { value: 0 }, uMouse: { value: new THREE.Vector3(9, 9, 0) }, uRim: { value: new THREE.Color('#ED1C84') }, uFill: { value: new THREE.Color('#5AC5F1') }, uClip: { value: 0 } };
  const POSES = [{ i: 0, x: 0, y: 0 }, { i: 1, x: -0.4, y: 0.15 }, { i: 1, x: 0.4, y: 0.15, f: 1 }, { i: 3, x: -0.55, y: 0.9 }, { i: 3, x: 0.55, y: 0.9, f: 1 }, { i: 5, x: 0.95, y: 0.2 }, { i: 5, x: -0.95, y: 0.2, f: 1 }, { i: 7, x: 0.6, y: -0.6 }, { i: 7, x: -0.6, y: -0.6, f: 1 }];
  const pose = { cur: 0, m: 1, x: 0, y: 0 };
  const offOf = (i, v) => v.set((i % 3) / 3, 1 - (Math.floor(i / 3) + 1) / 3);
  let head = null;
  {
    const COLS = innerWidth < 768 ? 60 : 84, ROWS = Math.round(COLS * 1.25), cell = HEAD.w / COLS, b = box(cell * 0.86, cell * 0.86, 1); b.translate(0, 0, 0.5);
    const g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.normal = b.attributes.normal;
    const N = COLS * ROWS, a = new Float32Array(N * 3); for (let y = 0, k = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { a[k++] = (x + 0.5) / COLS; a[k++] = (y + 0.5) / ROWS; a[k++] = Math.random(); }
    g.setAttribute('aCell', new THREE.InstancedBufferAttribute(a, 3)); g.instanceCount = N;
    head = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: headU,
      vertexShader: `attribute vec3 aCell; uniform sampler2D uFace; uniform vec2 uOffA, uOffB, uSize; uniform float uFlipA, uFlipB, uMix, uTime; uniform vec3 uMouse; varying vec3 vN, vW; varying float vL, vVis, vHot;
        vec4 tx(vec2 i, vec2 o, float fl){ if (fl > 0.5) i.x = 1.0 - i.x; return texture2D(uFace, o + clamp(i, 0.004, 0.996) / 3.0); }
        void main(){
          float k = smoothstep(0.0, 1.0, clamp(uMix * 1.6 - aCell.z * 0.6, 0.0, 1.0));
          vec4 c = mix(tx(aCell.xy, uOffA, uFlipA), tx(aCell.xy, uOffB, uFlipB), k);
          float L = dot(c.rgb, vec3(0.299, 0.587, 0.114)); vL = L; vVis = step(0.4, c.a);
          vec2 d = (aCell.xy - uMouse.xy) * vec2(0.8, 1.0); float hot = exp(-dot(d, d) * 130.0) * uMouse.z; vHot = hot;
          float hop = sin(k * 3.14159) * step(0.001, 1.0 - uMix);
          vec2 q = (aCell.xy - vec2(0.5, 0.52)) * vec2(1.5, 1.05); float dome = sqrt(max(0.0, 1.0 - dot(q, q)));
          float h = (0.5 + L * 5.2 + dome * 5.0 + hop * 1.6 + hot * (2.0 + aCell.z * 7.0)) * vVis;
          vec3 p = position; p.xy *= vVis; p.z *= max(h, 0.001);
          vec4 w = modelMatrix * vec4((aCell.xy - 0.5) * uSize + p.xy, p.z, 1.0);
          vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uRim, uFill; uniform float uClip; varying vec3 vN, vW; varying float vL, vVis, vHot;
        void main(){ if (vVis < 0.5 || (uClip > 0.5 && vW.y < 0.0)) discard; vec3 n = normalize(vN);
          float t = smoothstep(0.03, 0.78, vL); t = pow(t, 1.25);
          vec3 base = vec3(t) * 0.98 + 0.006;
          float front = max(n.z, 0.0), side = 1.0 - front;
          vec3 col = base * (front * 0.98 + side * 0.16) + uRim * max(n.x, 0.0) * (0.12 + t * 0.75) + uFill * max(-n.x, 0.0) * (0.06 + t * 0.4);
          col = mix(col, mix(uFill, uRim, step(0.5, fract(vW.x * 1.7 + vW.y * 2.3))), clamp(vHot, 0.0, 1.0) * 0.85);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }` }));
    head.frustumCulled = false; head.visible = false; scene.add(head);
    const at = loader.load(window.ZEED_PORTRAIT_ATLAS, () => { headU.uFace.value = at; api.faceReady = true; });
    at.colorSpace = THREE.NoColorSpace; at.generateMipmaps = false; at.minFilter = THREE.LinearFilter;
  }

  /* ------------------------------------------------------------ 1: Tadwir — the kiosk as a tower, old phones drifting to it */
  let film = null;
  landmark(1, 34, -50, (g) => {
    const k = new THREE.Group(); g.add(k); k.position.y = 13;
    mesh(slab(roundRect(13, 30, 1.1), 10, 0.35), M.white, 0, 0, 0, k);
    mesh(slab(roundRect(8.6, 25, 0.6), 0.4, 0.08), M.black, 6.95, 0, 0, k).rotation.y = Math.PI / 2;
    const z = 5.45;
    mesh(slab(roundRect(11.2, 7.2, 0.7), 0.5, 0.12), M.black, 0, 9.6, z, k);
    const scr = new THREE.MeshBasicMaterial({ color: '#0d2430' });
    if (!FILE) {
      film = document.createElement('video'); Object.assign(film, { muted: true, loop: true, playsInline: true, preload: 'auto' }); film.setAttribute('playsinline', '');
      film.src = 'assets/work/tadwir' + (film.canPlayType('video/mp4; codecs="avc1.42E01E"') ? '.mp4' : '.webm');
      film.addEventListener('loadeddata', () => { const vt = new THREE.VideoTexture(film); vt.colorSpace = THREE.SRGBColorSpace; scr.map = vt; scr.color.set('#ffffff'); scr.needsUpdate = true; }, { once: true });
    }
    mesh(new THREE.PlaneGeometry(10.4, 5.85), scr, 0, 9.6, z + 0.42, k);
    // the octagonal mouth that takes the phone in
    const oct = (r) => { const s = new THREE.Shape(); const c = r * 0.62; [[-c, r], [c, r], [r, c], [r, -c], [c, -r], [-c, -r], [-r, -c], [-r, c]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; };
    mesh(slab(oct(4.3), 0.5, 0.15), M.black, -0.9, -0.2, z, k);
    mesh(new THREE.ShapeGeometry(oct(3.5)), flat('#06222f'), -0.9, -0.2, z + 0.45, k);
    const strips = [[-0.9, 2.5, 4.4, 0.28, 0], [-0.9, -2.9, 4.4, 0.28, 0], [-3.7, -0.2, 0.28, 3.4, 0], [1.9, -0.2, 0.28, 3.4, 0]].map(([x, y, w, h]) => mesh(new THREE.PlaneGeometry(w, h), flat('#5AC5F1'), x, y, z + 0.5, k));
    const scan = mesh(new THREE.PlaneGeometry(5.2, 0.16), flat('#ED1C84'), -0.9, 0, z + 0.52, k);
    mesh(slab(roundRect(1.5, 6.4, 0.3), 0.3, 0.08), M.black, 4.9, -0.2, z, k);
    [1.9, 0.4, -1.1, -2.6].forEach((y) => mesh(new THREE.CircleGeometry(0.34, 20), M.grey, 4.9, y, z + 0.28, k));
    mesh(slab(roundRect(6, 4.2, 0.4), 0.4, 0.1), M.black, -1.6, -8.4, z, k); mesh(box(4.4, 0.4, 0.3), M.grey, -1.6, -7.3, z + 0.4, k);
    // phones
    const N = 26, pg = slab(roundRect(1.15, 2.3, 0.2), 0.14, 0.03), phones = new THREE.InstancedMesh(pg, M.black, N), glass = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.0, 2.06), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N);
    phones.frustumCulled = glass.frustumCulled = false; g.add(phones, glass);
    const P = Array.from({ length: N }, (_, i) => { const a = -0.25 + i / N * (Math.PI + 0.5), r = 11 + (i * 7.3 % 27); return { x: Math.cos(a) * r, z: 7 + Math.sin(a) * r * 0.78, s: 0.8 + (i * 0.37 % 0.6), r: i * 2.4 }; });
    const tints = ['#5AC5F1', '#1c2630', '#1c2630', '#ED1C84', '#1c2630']; P.forEach((p, i) => glass.setColorAt(i, new THREE.Color(tints[i % 5])));
    const o = new THREE.Object3D(), o2 = new THREE.Object3D(), wv = {}, mouth = new THREE.Vector3();
    return (time, amp, l) => {
      k.rotation.y = -0.34 * state.side; scan.position.y = -0.2 + Math.sin(time * 1.7) * 2.2; strips.forEach((s) => s.material.color.set('#5AC5F1').multiplyScalar(0.8 + 0.2 * Math.sin(time * 3)));
      const flyer = Math.floor(time / 3.2) % N, fk = clamp((time / 3.2) % 1 * 1.35);
      mouth.set(-0.9, -0.2, z + 0.6); k.localToWorld(mouth); g.worldToLocal(mouth);
      P.forEach((p, i) => {
        waveAt(p.x, p.z + g.position.z, time, amp, wv);
        o.position.set(p.x, wv.h + 0.5 - g.position.y - (1 - l.up) * 4, p.z); o.rotation.set(-0.62 + wv.dz * 1.1 + Math.sin(time * 0.9 + i) * 0.08, Math.sin(p.r + time * 0.12) * 0.55, Math.sin(p.r * 2.1) * 0.5 - wv.dx); o.scale.setScalar(p.s * 1.35);
        if (i === flyer && l.up > 0.9) { const e = smooth(0, 1, fk), y0 = o.position.y; o.position.lerp(mouth, e); o.position.y = lerp(y0, mouth.y, e) + Math.sin(e * Math.PI) * 5; o.rotation.x = lerp(o.rotation.x, 0, e); o.rotation.z = lerp(o.rotation.z % 6.283, 0, e); o.scale.multiplyScalar(fk > 0.96 ? 0.001 : 1); }
        o.updateMatrix(); phones.setMatrixAt(i, o.matrix); o2.position.set(0, 0, 0.115); o2.updateMatrix(); glass.setMatrixAt(i, o2.matrix.premultiply(o.matrix));
      });
      phones.instanceMatrix.needsUpdate = glass.instanceMatrix.needsUpdate = true;
    };
  });

  /* ------------------------------------------------------------ 3: Boomah — its own letter, floating like a buoy */
  landmark(3, 36, -58, (g) => {
    const P = (a) => a.map(([x, y]) => new THREE.Vector2(x * 30, y * 30));
    const outer = [[-0.411, 0.449], [-0.473, 0.364], [-0.489, 0.289], [-0.489, -0.325], [-0.447, -0.433], [-0.371, -0.485], [-0.329, -0.495], [0.335, -0.498], [0.412, -0.484], [0.466, -0.436], [0.488, -0.336], [0.484, -0.182], [0.465, -0.11], [0.412, -0.056], [0.316, -0.02], [0.232, -0.018], [0.027, -0.03], [-0.045, -0.02], [-0.075, 0.002], [-0.014, 0.036], [0.078, 0.048], [0.152, 0.048], [0.281, 0.036], [0.394, 0.049], [0.45, 0.093], [0.46, 0.133], [0.458, 0.264], [0.439, 0.336], [0.389, 0.408], [0.283, 0.474], [0.14, 0.5], [-0.289, 0.5], [-0.358, 0.482]];
    const s = new THREE.Shape(new THREE.CatmullRomCurve3(P(outer).map((p) => new THREE.Vector3(p.x, p.y, 0)), true, 'catmullrom', 0.5).getPoints(220).map((p) => new THREE.Vector2(p.x, p.y))); [[-0.002, -0.179], [-0.006, 0.188]].forEach(([x, y]) => { const h = new THREE.Path(); h.absellipse(x * 30, y * 30, 2.15, 2.35, 0, Math.PI * 2, true); s.holes.push(h); });
    const b = mesh(slab(s, 7, 0.55), mat('#0b0d11', { roughness: 0.22 }), 0, 13.2, 0, g), wv = {};
    return (time, amp) => { waveAt(0, g.position.z, time * 0.8, amp, wv); b.position.y = 13.2 + wv.h * 0.7; b.rotation.set(wv.dz * 0.3, -0.3 + Math.sin(time * 0.25) * 0.12 + state.px * 0.18, -wv.dx * 0.35 + Math.sin(time * 0.6) * 0.02); };
  });

  /* ------------------------------------------------------------ 4: SD Image Station — the generated pictures stand like sails */
  landmark(4, 24, -40, (g) => {
    const list = [['falls', 0, -14, 19, 0.0], ['falcon', -15.5, -2, 14, 0.42], ['portrait', 15, -4, 15, -0.4], ['resort', -27, -20, 13, 0.5], ['falcon2', 28, -22, 14, -0.5]].map(([n, x, z, s, r], i) => {
      const f2 = new THREE.Group(); f2.position.set(x, 0, z); f2.rotation.y = r; g.add(f2); mesh(box(s + 0.9, s + 0.9, 0.55), M.white, 0, s / 2 + 1.1, 0, f2); mesh(box(0.5, 14, 0.4), M.black, 0, -5, -0.1, f2);
      const t = picture(`assets/work/sd-${n}.webp`); mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial(t ? { map: t } : { color: '#5AC5F1' }), 0, s / 2 + 1.1, 0.3, f2); return { f2, i, x, z, r };
    });
    const wv = {};
    return (time, amp, l) => { const tall = portrait(); g.position.x = tall ? 0 : (state.side < 0 ? -7 : 11); g.scale.setScalar(tall ? 0.7 : 0.84); return list.forEach((q) => { waveAt(q.x, q.z + g.position.z, time, amp, wv); const u = smooth(q.i * 0.12, 0.5 + q.i * 0.12, l.up); q.f2.position.y = wv.h * 0.6 - (1 - u) * 24; q.f2.rotation.z = -wv.dx * 0.22; q.f2.rotation.x = wv.dz * 0.16; q.f2.rotation.y = q.r + state.px * 0.06; if (q.i === 3) q.f2.visible = state.side < 0 || tall; if (q.i === 4) q.f2.visible = state.side > 0 || tall; }); };
  });

  /* ------------------------------------------------------------ 5: more builds — a lantern for each, and Jarvis' rings above them */
  landmark(5, 34, -58, (g) => {
    const rings = [[12.4, 0.16, 6.283, 0.05, '#5AC5F1'], [11, 0.5, 1.9, -0.35, '#5AC5F1'], [11, 0.5, 1.5, -0.35, '#ED1C84'], [9.2, 0.22, 4.9, 0.28, '#5AC5F1'], [7.4, 0.7, 2.6, -0.5, '#5AC5F1'], [5.6, 0.14, 6.283, 0.2, '#ffffff'], [3.6, 0.4, 5.2, 0.7, '#5AC5F1']].map(([r, w, a, sp, c], i) => { const m = mesh(new THREE.TorusGeometry(r, w, 8, 120, a), flat(c), 0, 15, 0, g); m.userData = { sp, o: i === 2 ? 3.1 : i }; return m; });
    const core = mesh(new THREE.SphereGeometry(1.7, 28, 20), flat('#ffffff'), 0, 15, 0, g);
    const lamps = Array.from({ length: 7 }, (_, i) => { const q = new THREE.Group(); const a = (i - 3) / 3; q.position.set(a * 21, 0, 25 - Math.abs(a) * 9); g.add(q); mesh(new THREE.CylinderGeometry(0.75, 1.05, 0.9, 18), M.black, 0, 0.3, 0, q); mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.7, 8), M.grey, 0, 1.5, 0, q); const lm = mesh(new THREE.SphereGeometry(0.62, 20, 14), flat('#5AC5F1'), 0, 2.8, 0, q); return { q, lm, k: 0, x: q.position.x, z: q.position.z }; });
    const wv = {}, a = new THREE.Color('#5AC5F1'), b = new THREE.Color('#ED1C84');
    return (time, amp) => {
      rings.forEach((r) => { r.rotation.z = r.userData.o + time * r.userData.sp; r.rotation.y = state.px * 0.35; r.rotation.x = -state.py * 0.2; }); core.scale.setScalar(1 + Math.sin(time * 2.2) * 0.06 + (state.swell - 1) * 0.5);
      lamps.forEach((l, i) => { waveAt(l.x, l.z + g.position.z, time, amp, wv); l.q.position.x = l.x * (portrait() ? 0.8 : 0.72) + (portrait() ? 0 : 5 * state.side); l.q.position.y = wv.h; l.q.rotation.set(wv.dz * 0.7, 0, -wv.dx * 0.7); l.k = lerp(l.k, state.hover === i ? 1 : 0, 0.14); l.lm.material.color.copy(a).lerp(b, l.k); l.lm.scale.setScalar(1 + l.k * 1.5); l.lm.position.y = 2.8 + l.k * 2.2; });
    };
  });

  /* ------------------------------------------------------------ 7: the mark — two folded ribbons */
  landmark(7, 44, -64, (g) => {
    const S2 = 17, sh = (p) => new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x * S2, -y * S2)));
    const z = new THREE.Group(); z.position.y = 17.5; g.add(z);
    const cy = [[0, -1], [0.537, -0.69], [-0.74, -0.36], [0.15, -0.3], [-0.866, 0.4], [-0.866, -0.5]], mg = cy.map(([x, y]) => [-x, -y]);
    const mk = (p, c, d) => mesh(slab(sh(p), 4.4, 0.18), [flat(c), flat(d)], 0, 0, 0, z); mk(cy, '#5AC5F1', '#2b7fa3'); mk(mg, '#ED1C84', '#8d0d4c');
    const wv = {};
    return (time, amp) => { waveAt(0, g.position.z, time * 0.7, amp, wv); z.position.y = 17.5 + wv.h * 0.8; z.rotation.y = Math.sin(time * 0.35) * 0.42 + state.px * 0.3; z.rotation.x = -state.py * 0.1; };
  });

  /* ------------------------------------------------------------ the route: camera, boat, sun and weather at every stop */
  const V = (...a) => new THREE.Vector3(...a);
  const STOPS = [
    { cam: V(0, 4.3, 0), at: V(0, 13, -92), boat: [6.4, -27, -0.5], amp: 0.5, shift: 0, sun: [0, 21, -175, 41], sunC: '#ED1C84', rim: '#ED1C84', grid: 0 },
    { cam: V(-4, 3.8, 15), at: V(0, 13.6, -50), boat: [-9, -25, -0.5], amp: 0.42, shift: 1, sun: [70, 30, -230, 24], sunC: '#ED1C84', rim: '#ED1C84', grid: 0 },
    { cam: V(-9, 6.6, -2), at: V(0, 2.4, -19), boat: [0, -19, -0.7], amp: 2.1, shift: 0.85, sun: [0, -60, -230, 10], sunC: '#5AC5F1', rim: '#5AC5F1', grid: 1 },
    { cam: V(2, 4.2, 2), at: V(0, 12.4, -58), boat: [-9, -28, 0.5], amp: 0.55, shift: 1, sun: [6, 17, -190, 46], sunC: '#ED1C84', rim: '#5AC5F1', grid: 0 },
    { cam: V(0, 4.4, 8), at: V(0, 9.6, -48), boat: [-4, -25, 0.4], amp: 0.5, shift: 0.95, sun: [0, 20, -220, 58], sunC: '#ffffff', rim: '#ffffff', grid: 0 },
    { cam: V(0, 4.6, 4), at: V(0, 11, -58), boat: [8, -26, -0.3], amp: 0.34, shift: 0.95, sun: [0, -60, -230, 10], sunC: '#5AC5F1', rim: '#5AC5F1', grid: 0 },
    { cam: V(0, 4.3, 0), at: V(0, 13, -96), boat: [8, -28, 0.5], amp: 0.4, shift: 0.95, sun: [0, 20, -190, 40], sunC: '#ffffff', rim: '#ED1C84', grid: 0 },
    { cam: V(0, 3.8, 6), at: V(0, 14.5, -64), boat: [-8, -28, 0.35], amp: 0.6, shift: 1, sun: [0, -60, -230, 10], sunC: '#ED1C84', rim: '#ED1C84', grid: 0 }
  ];
  STOPS.forEach((s) => { s.sunCol = new THREE.Color(s.sunC); s.rimCol = new THREE.Color(s.rim); });
  // the visitor lingers at a stop, then crosses
  const travel = (t) => { const i = Math.floor(t), k = clamp((t - i - 0.2) / 0.6); return i + k * k * k * (k * (k * 6 - 15) + 10); };

  const cur = { cam: V(0, 26, 40), at: V(0, 8, -90), boat: V(0, 0, -17), yaw: 0, speed: 0, amp: 0.5, shift: 0, roll: 0, pitch: 0, steer: 0, init: false };
  const tmpA = V(), tmpB = V(), wv = {}, bv = {}, ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), sea0 = new THREE.Plane(V(0, 1, 0), 0), hit = V();
  const clipPlane = [new THREE.Plane(V(0, 1, 0), 0.02)];

  function layout(cam2, flip) {                                  // slide the picture sideways (wide) or up (tall) to leave room for the words
    cam2.updateProjectionMatrix();
    const e = cam2.projectionMatrix.elements, tall = portrait(), x = tall ? 0 : 0.36 * cur.shift * state.side, y = tall ? 0.44 * cur.shift : 0;
    e[8] -= x; e[9] -= flip ? -y : y; cam2.projectionMatrixInverse.copy(cam2.projectionMatrix).invert();
  }
  function resize() {
    renderer.setPixelRatio(pickDpr()); renderer.setSize(innerWidth, innerHeight, false);
    const s = renderer.getDrawingBufferSize(new THREE.Vector2()); W.uRes.value.copy(s); rt.setSize(Math.max(2, Math.round(s.x * 0.5)), Math.max(2, Math.round(s.y * 0.5)));
    cam.aspect = mirror.aspect = innerWidth / innerHeight; cam.fov = mirror.fov = portrait() ? 58 : 38;
  }
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { resize(); dirty = 3; }, 120); }); resize();

  let dirty = 3, time = 0, last = 0, ema = 0.016, slow = 0, drop = 0, first = true;
  function dropAt(cx, cy) {                                      // touch the water, or poke the statue
    ndc.set(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2); ray.setFromCamera(ndc, cam);
    if (ray.ray.intersectPlane(sea0, hit) && hit.distanceTo(cam.position) < 170) { W.uDrops.value[drop++ % 4].set(hit.x, hit.z, time); return true; } return false;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const raw = Math.min(0.1, (now - last) / 1000 || 0.016), dt = Math.min(0.05, raw); last = now;
    if (document.hidden) return;
    if (state.paused && dirty <= 0) return; dirty--;
    ema += (raw - ema) * 0.03; if (ema > 0.034 && now > 7000) { slow += raw; if (slow > 2.2 && quality > 0.42) { quality *= 0.7; slow = 0; ema = 0.016; resize(); } } else slow = 0;
    time += dt * (state.calm ? 0.25 : 1);

    /* where are we? */
    const tt = clamp(state.t, 0, 7), T = state.calm ? Math.round(tt) : travel(tt), i = Math.min(6, Math.floor(T)), k = T - i, a = STOPS[i], b = STOPS[i + 1];
    const Tb = state.calm ? T : travel(clamp(tt + 0.045, 0, 7)), ib = Math.min(6, Math.floor(Tb)), kb = Tb - ib;     // the boat leaves first
    tmpA.lerpVectors(a.cam, b.cam, k); tmpA.z -= T * GAP; tmpB.lerpVectors(a.at, b.at, k); tmpB.z -= T * GAP;
    const mid = Math.sin(k * Math.PI); tmpA.y += mid * 3.2; tmpB.y -= mid * 5;
    if (state.gate > 0) { tmpA.y += state.gate * 8; tmpA.z += state.gate * 30; tmpB.y -= state.gate * 1.5; }
    const mx = state.calm ? 0 : state.px, my = state.calm ? 0 : state.py;
    tmpA.x += mx * 2.6; tmpA.y += Math.max(-1.2, -my * 1.3);
    const r = first ? 1e3 : 7;
    cur.cam.set(damp(cur.cam.x, tmpA.x, r, dt), damp(cur.cam.y, tmpA.y, r, dt), damp(cur.cam.z, tmpA.z, first ? 1e3 : 16, dt)); cur.at.set(damp(cur.at.x, tmpB.x, r, dt), damp(cur.at.y, tmpB.y, r, dt), damp(cur.at.z, tmpB.z, first ? 1e3 : 16, dt));
    cur.shift = damp(cur.shift, lerp(a.shift, b.shift, smooth(0.3, 0.7, k)), first ? 1e3 : 6, dt);
    const amp = lerp(a.amp, b.amp, k) * (1 + (state.swell - 1) * 0.55) + mid * 0.18; cur.amp = damp(cur.amp, amp, first ? 1e3 : 3, dt);

    /* the boat floats: height and tilt come from the wave function */
    const ba = STOPS[ib], bb = STOPS[ib + 1], bx = lerp(ba.boat[0], bb.boat[0], kb) * state.side + Math.sin(kb * Math.PI * 2) * 5 + mx * 2.4, bz = lerp(ba.boat[1], bb.boat[1], kb) - Tb * GAP - state.gate * 26;
    const vx = (bx - cur.boat.x) / dt, vz = (bz - cur.boat.z) / dt, sp = first ? 0 : Math.hypot(vx, vz); cur.speed = damp(cur.speed, Math.min(sp, 90), 5, dt);
    const rest = -lerp(ba.boat[2], bb.boat[2], kb) * state.side, go = smooth(2, 14, cur.speed), course = vz > 0.5 ? rest : Math.atan2(-vx, Math.max(-vz, 1)) * 0.8;
    const py = cur.yaw; cur.yaw = damp(cur.yaw, lerp(rest, course, go), 3, dt); cur.steer = damp(cur.steer, clamp((cur.yaw - py) / dt, -1.4, 1.4), 4, dt);
    cur.boat.set(bx, 0, bz); waveAt(bx, bz, time, cur.amp, bv); const fx = -Math.sin(cur.yaw), fz = -Math.cos(cur.yaw);
    cur.pitch = damp(cur.pitch, Math.atan(bv.dx * fx + bv.dz * fz) + go * 0.13, 5, dt); cur.roll = damp(cur.roll, Math.atan(bv.dx * -fz + bv.dz * fx) + cur.steer * 0.22, 5, dt);
    boat.position.set(bx, damp(boat.position.y, bv.h + 0.02 + go * 0.2, first ? 1e3 : 9, dt), bz); boat.rotation.set(0, cur.yaw, 0); boatBody.rotation.set(cur.pitch, 0, cur.roll, 'XYZ');
    { const fl = boat.userData.flag.geometry.attributes.position, bs = boat.userData.flagBase; for (let n = 0; n < fl.count; n++) fl.array[n * 3 + 2] = Math.sin(bs[n * 3] * 5 - time * (5 + go * 9)) * 0.12 * bs[n * 3]; fl.needsUpdate = true; }

    /* weather */
    const grid = lerp(a.grid, b.grid, smooth(0.35, 0.8, k)); W.uGrid.value = grid; gizmo.visible = grid > 0.5; gizmo.rotation.copy(boatBody.rotation);
    W.uSky.value.setRGB(...state.sky, THREE.SRGBColorSpace); hemi.color.copy(W.uSky.value).lerp(C.white, 0.55);
    rim.color.copy(a.rimCol).lerp(b.rimCol, k); rim.position.set(50 * state.side, 18, cur.cam.z - 150); rim.target.position.set(0, 8, cur.cam.z - 50); rim.target.updateMatrixWorld(); key.position.set(-40 * state.side, 60, cur.cam.z + 40); key.target.position.set(0, 0, cur.cam.z - 50); key.target.updateMatrixWorld();
    const s0 = k < 0.5 ? a : b, sk = Math.abs(k - 0.5) * 2, su = s0.sun; sun.position.set(su[0] * state.side, lerp(-su[3] * 1.1, su[1], smooth(0.05, 0.75, sk)), su[2] - T * GAP); sun.scale.setScalar(su[3]); sun.material.color.copy(s0.sunCol); sun.visible = sun.position.y > -su[3];
    W.uSun.value.copy(s0.sunCol); W.uSunK.value = su[1] < 0 ? 0 : smooth(0.1, 0.8, sk); W.uSunDir.value.copy(sun.position).sub(cur.cam).normalize();

    /* landmarks rise ahead of us and dive behind us */
    for (const l of landmarks) {
      const d = T - l.i, up = d < 0 ? smooth(-0.62, -0.1, d) : 1 - smooth(0.012, 0.15, d); l.up = up; l.g.visible = up > 0.002;
      if (l.g.visible) { if (l.i === 3 || l.i === 7) l.g.scale.setScalar(portrait() ? 0.78 : 1); l.g.position.y = l.i === 4 ? 0 : (up - 1) * l.height; if (l.tick) l.tick(time, cur.amp, l); }
    }
    if (film) { const on = Math.abs(T - 1) < 0.7 && !state.paused; if (on && film.paused) film.play().catch(() => {}); else if (!on && !film.paused) film.pause(); }

    /* the statue */
    const second = T > 3, hd = second ? T - 6 : T, hu = second ? (hd < 0 ? smooth(-0.55, -0.08, hd) : 1 - smooth(0.012, 0.16, hd)) : (1 - smooth(0.02, 0.17, hd)) * (1 - smooth(0.25, 1, state.gate) * 0.72);
    head.visible = hu > 0.002 && !!headU.uFace.value;
    if (head.visible) {
      const hz = -92 - (second ? 6 * GAP : 0); head.position.set(0, HEAD.h * 0.5 - 9.5 - (1 - hu) * 46 + Math.sin(time * 0.5) * 0.35, hz);
      ndc.set(state.px, -state.py); ray.setFromCamera(ndc, cam); const u = (hz + 6 - ray.ray.origin.z) / ray.ray.direction.z, mxw = ray.ray.origin.x + ray.ray.direction.x * u, myw = ray.ray.origin.y + ray.ray.direction.y * u;
      const live = !state.calm && now - state.moved < 5000; let gx, gy; if (live) { gx = clamp(mxw / 30, -1, 1); gy = clamp((myw - 20) / 20, -0.8, 1); } else { gx = Math.sin(time * 0.31) * 0.9; gy = Math.sin(time * 0.47 + 1) * 0.35; }
      pose.x = damp(pose.x, gx, 6, dt); pose.y = damp(pose.y, gy, 6, dt);
      if (pose.m >= 1 && !state.calm) { let bi = 0, bd = 9; POSES.forEach((q, n) => { const d = (q.x - pose.x) ** 2 + ((q.y - pose.y) ** 2) * 1.1 - (n === pose.cur ? 0.05 : 0); if (d < bd) { bd = d; bi = n; } }); if (bi !== pose.cur) { offOf(POSES[pose.cur].i, headU.uOffA.value); headU.uFlipA.value = POSES[pose.cur].f || 0; offOf(POSES[bi].i, headU.uOffB.value); headU.uFlipB.value = POSES[bi].f || 0; pose.cur = bi; pose.m = 0; } }
      pose.m = Math.min(1, pose.m + dt / 0.42); headU.uMix.value = pose.m;
      head.rotation.set(-pose.y * 0.07, Math.atan2(cur.cam.x, 92) + pose.x * 0.24, 0);
      headU.uMouse.value.set(mxw / HEAD.w + 0.5, (myw - head.position.y) / HEAD.h + 0.5, damp(headU.uMouse.value.z, live && now - state.moved < 900 ? 1 : 0, 4, dt)); headU.uTime.value = time; headU.uRim.value.copy(rim.color);
    }

    /* camera never goes under a wave */
    waveAt(cur.cam.x, cur.cam.z, time, cur.amp, wv); cam.position.copy(cur.cam); cam.position.y = Math.max(cur.cam.y + wv.h * 0.35, wv.h + 1.7);
    cam.lookAt(cur.at.x, cur.at.y + (grid > 0 ? bv.h * 0.4 * grid : 0), cur.at.z); if (!state.calm) cam.rotateZ(-mx * 0.012 + cur.steer * 0.02); layout(cam, false); cam.updateMatrixWorld();
    { const p = Math.asin(clamp(tmpA.set(0, 0, -1).applyQuaternion(cam.quaternion).y, -1, 1)), y = -Math.tan(p) / Math.tan(cam.fov * Math.PI / 360) + (portrait() ? 0.44 * cur.shift : 0); state.horizon = 0.5 - y * 0.5; }
    W.uShade.value = portrait() ? 1 - state.gate * 0.4 : 0.42 * (1 - smooth(0.1, 0.6, T)); W.uQuiet.value.set(portrait() ? 0 : state.side, portrait() ? 1 : 0); W.uTime.value = time; W.uAmp.value = cur.amp; W.uCenter.value.set(cam.position.x, cam.position.z); W.uEye.value.copy(cam.position); W.uBoat.value.set(bx - fx * 1.5, bz - fz * 1.5); W.uBoatDir.value.set(fx, fz); W.uWake.value = clamp(0.08 + cur.speed / 26);

    /* reflection: the same scene from below the surface, at half size */
    mirror.position.set(cam.position.x, -cam.position.y, cam.position.z); tmpB.set(0, 0, -1).applyQuaternion(cam.quaternion).add(cam.position); tmpB.y *= -1; mirror.lookAt(tmpB); layout(mirror, true); mirror.updateMatrixWorld();
    water.visible = false; headU.uClip.value = 1; renderer.clippingPlanes = clipPlane; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, mirror);
    water.visible = true; headU.uClip.value = 0; renderer.clippingPlanes = []; renderer.setRenderTarget(null); renderer.render(scene, cam);
    if (first) { first = false; api.ready = true; dispatchEvent(new Event('zeed:sea')); }
  }

  const api = { ready: false, faceReady: false, state, dropAt, travel, redraw() { dirty = 40; }, info: () => ({ T: travel(state.t), quality, fps: Math.round(1 / ema), calls: renderer.info.render.calls, tris: renderer.info.render.triangles }) };
  canvas.addEventListener('webglcontextrestored', () => { resize(); dirty = 5; });
  requestAnimationFrame(frame);
  return api;
};
