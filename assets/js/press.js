/* =====================================================================
   ZEED — the press.
   The logo's colours are printing inks: cyan, magenta, black. So everything
   here arrives as a flat print made of ink dots, then swells into a solid 3D
   object, and is pressed flat again before the next one is laid down.

   One WebGL scene is drawn to a buffer; a second pass decides, dot by dot,
   whether you see the solid object or its print. The cursor is a loupe that
   always shows the other one.

   app.js drives it through ZEEDPress.state.
   ===================================================================== */
window.ZEED_BUILD_PRESS = function (THREE) {
  'use strict';
  const canvas = document.getElementById('gl');
  const FILE = location.protocol === 'file:';
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, damp = (a, b, r, dt) => lerp(a, b, 1 - Math.exp(-r * dt));
  const back = (x) => { const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

  const state = { i: 0, q: 0, p: new Array(9).fill(0), gate: 1, side: 1, px: 0, py: 0, moved: -1e9, touch: false, view: 'solid', waves: 0.45, item: 0, loud: 0, calm: false, paused: false, readout: null, front: 0 };
  // which object each chapter shows
  const OWNER = ['head', 'kiosk', 'kiosk', 'sea', 'letter', 'cards', 'things', 'plates', 'mark'];

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  if (!renderer.capabilities.isWebGL2) throw new Error('WebGL2 required');
  renderer.setClearColor(0x000000, 0);
  let quality = 1;
  const pickDpr = () => Math.min(devicePixelRatio || 1, 1.75, Math.max(0.6, Math.sqrt(1.9e6 * quality / (innerWidth * innerHeight))));
  const portrait = () => innerWidth / innerHeight < 0.8;

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 400); cam.position.z = 80;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x46505c, 1.7); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 2.7); key.position.set(-30, 40, 60); scene.add(key);
  const rim = new THREE.DirectionalLight(0xed1c84, 3.4); rim.position.set(50, 6, -14); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0x5ac5f1, 2.2); rim2.position.set(-50, -10, -10); scene.add(rim2);

  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.02, ...o });
  const flat = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
  const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (parent) parent.add(o); return o; };
  const M = { white: mat('#f4f6f8'), black: mat('#0b0d11', { roughness: 0.3 }), dark: mat('#1a1e26'), grey: mat('#a9b2bd'), cyan: flat('#5AC5F1'), magenta: flat('#ED1C84') };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  function roundRect(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
  const slab = (shape, depth, bevel = 0.3) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 14 }); g.translate(0, 0, -depth / 2); return g; };
  const loader = new THREE.TextureLoader();
  const picture = (src) => { if (FILE) return null; const t = loader.load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

  const O = {}, tick = {}; for (const n of new Set(OWNER)) { O[n] = new THREE.Group(); O[n].visible = false; scene.add(O[n]); }
  const col = (c) => new THREE.Color(c);

  /* ============================================================ the head */
  const HEAD = { h: 47, w: 37.6 };
  const headU = { uFace: { value: null }, uOffA: { value: new THREE.Vector2(0, 2 / 3) }, uOffB: { value: new THREE.Vector2(0, 2 / 3) }, uFlipA: { value: 0 }, uFlipB: { value: 0 }, uMix: { value: 1 }, uSize: { value: new THREE.Vector2(HEAD.w, HEAD.h) }, uTime: { value: 0 }, uMouse: { value: new THREE.Vector3(9, 9, 0) }, uRim: { value: new THREE.Color('#ED1C84') }, uFill: { value: new THREE.Color('#5AC5F1') }, uClip: { value: 0 }, uDeep: { value: 0 } };
  const POSES = [{ i: 0, x: 0, y: 0 }, { i: 1, x: -0.4, y: 0.15 }, { i: 1, x: 0.4, y: 0.15, f: 1 }, { i: 3, x: -0.55, y: 0.9 }, { i: 3, x: 0.55, y: 0.9, f: 1 }, { i: 5, x: 0.95, y: 0.2 }, { i: 5, x: -0.95, y: 0.2, f: 1 }, { i: 7, x: 0.6, y: -0.6 }, { i: 7, x: -0.6, y: -0.6, f: 1 }];
  const pose = { cur: 0, m: 1, x: 0, y: 0 };
  const offOf = (i, v) => v.set((i % 3) / 3, 1 - (Math.floor(i / 3) + 1) / 3);
  let head = null;
  {
    const COLS = innerWidth < 768 ? 60 : 84, ROWS = Math.round(COLS * 1.25), cell = HEAD.w / COLS, b = box(cell * 0.965, cell * 0.965, 1); b.translate(0, 0, 0.5);
    const g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.normal = b.attributes.normal;
    const N = COLS * ROWS, a = new Float32Array(N * 3); for (let y = 0, k = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { a[k++] = (x + 0.5) / COLS; a[k++] = (y + 0.5) / ROWS; a[k++] = Math.random(); }
    g.setAttribute('aCell', new THREE.InstancedBufferAttribute(a, 3)); g.instanceCount = N;
    head = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: headU,
      vertexShader: `attribute vec3 aCell; uniform sampler2D uFace; uniform vec2 uOffA, uOffB, uSize; uniform float uFlipA, uFlipB, uMix, uTime; uniform vec3 uMouse; uniform float uDeep; varying vec3 vN, vW; varying float vL, vVis, vHot;
        vec4 tx(vec2 i, vec2 o, float fl){ if (fl > 0.5) i.x = 1.0 - i.x; return texture2D(uFace, o + clamp(i, 0.004, 0.996) / 3.0); }
        void main(){
          float k = smoothstep(0.0, 1.0, clamp(uMix * 1.6 - aCell.z * 0.6, 0.0, 1.0));
          vec4 c = mix(tx(aCell.xy, uOffA, uFlipA), tx(aCell.xy, uOffB, uFlipB), k);
          float L = dot(c.rgb, vec3(0.299, 0.587, 0.114)); vL = L; vVis = step(0.4, c.a);
          vec2 d = (aCell.xy - uMouse.xy) * vec2(0.8, 1.0); float hot = exp(-dot(d, d) * 130.0) * uMouse.z; vHot = hot;
          float hop = sin(k * 3.14159) * step(0.001, 1.0 - uMix);
          vec2 q = (aCell.xy - vec2(0.5, 0.52)) * vec2(1.5, 1.05); float dome = sqrt(max(0.0, 1.0 - dot(q, q)));
          float h = (0.5 + L * 5.2 + dome * 5.0 + hop * 1.6 + hot * (2.0 + aCell.z * 7.0)) * vVis * mix(0.03, 1.0, uDeep);
          vec3 p = position; p.xy *= vVis; p.z *= max(h, 0.001);
          vec4 w = modelMatrix * vec4((aCell.xy - 0.5) * uSize + p.xy, p.z, 1.0);
          vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uRim, uFill; uniform float uClip; varying vec3 vN, vW; varying float vL, vVis, vHot;
        void main(){ if (vVis < 0.5 ) discard; vec3 n = normalize(vN);
          float t = smoothstep(0.03, 0.78, vL); t = pow(t, 1.25);
          vec3 base = vec3(t) * 0.98 + 0.006;
          float front = max(n.z, 0.0), side = 1.0 - front;
          vec3 col = base * (front * 0.98 + side * 0.16) + uRim * max(n.x, 0.0) * (0.12 + t * 0.75) + uFill * max(-n.x, 0.0) * (0.06 + t * 0.4);
          col = mix(col, mix(uFill, uRim, step(0.5, fract(vW.x * 1.7 + vW.y * 2.3))), clamp(vHot, 0.0, 1.0) * 0.85);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }` }));
    head.frustumCulled = false; O.head.add(head);
    const at = loader.load(window.ZEED_PORTRAIT_ATLAS, () => { headU.uFace.value = at; api.faceReady = true; });
    at.colorSpace = THREE.NoColorSpace; at.generateMipmaps = false; at.minFilter = THREE.LinearFilter;
  }


  tick.head = (t, dt, a) => {
    const g = O.head, deep = Math.min(1 - smooth(0.25, 1, state.gate), smooth(0.35, 1, a)), out = state.p[0];
    headU.uDeep.value = back(clamp(deep)); const tall = portrait(), s = tall ? 0.6 : 0.86 + out * 0.2; g.scale.set(s, s, s); head.position.set(0, tall ? -4.5 : HEAD.h / 2 - 20.2 / s, -4); gaze(dt, head, s); head.rotation.set(-pose.y * 0.08 * deep, pose.x * 0.3 * deep + out * 0.5 * state.side, 0);
  };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), pl = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  function gaze(dt, m, s) {
    const now = performance.now(), live = !state.calm && now - state.moved < 5000; ndc.set(state.px, -state.py); ray.setFromCamera(ndc, cam); ray.ray.intersectPlane(pl, hit); const x = hit.x / s, y = hit.y / s; let gx, gy;
    if (live) { gx = clamp(x / 26, -1, 1); gy = clamp((y - m.position.y - 5) / 18, -0.8, 1); } else { gx = Math.sin(time * 0.31) * 0.9; gy = Math.sin(time * 0.47 + 1) * 0.35; }
    pose.x = damp(pose.x, gx, 6, dt); pose.y = damp(pose.y, gy, 6, dt);
    if (pose.m >= 1 && !state.calm) { let bi = 0, bd = 9; POSES.forEach((q, n) => { const d = (q.x - pose.x) ** 2 + ((q.y - pose.y) ** 2) * 1.1 - (n === pose.cur ? 0.05 : 0); if (d < bd) { bd = d; bi = n; } }); if (bi !== pose.cur) { offOf(POSES[pose.cur].i, headU.uOffA.value); headU.uFlipA.value = POSES[pose.cur].f || 0; offOf(POSES[bi].i, headU.uOffB.value); headU.uFlipB.value = POSES[bi].f || 0; pose.cur = bi; pose.m = 0; } }
    pose.m = Math.min(1, pose.m + dt / 0.42); headU.uMix.value = pose.m; headU.uMouse.value.set(x / HEAD.w + 0.5, (y - m.position.y) / HEAD.h + 0.5, 0);
  }

  /* ============================================================ the kiosk: drawing -> wire -> print -> machine */
  let film = null;
  {
    const g = O.kiosk;
    const k = new THREE.Group();  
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

    g.add(k); const solid = k.children.slice();
    // the drawing: every edge of the machine as one line, drawn on in order from the bottom up
    const seg = []; k.updateMatrixWorld(true);
    solid.forEach((m) => { const e = new THREE.EdgesGeometry(m.geometry, 24), a = e.attributes.position, v = new THREE.Vector3(); for (let n = 0; n < a.count; n += 2) { const s = []; for (let j = 0; j < 2; j++) { v.fromBufferAttribute(a, n + j).applyMatrix4(m.matrix); s.push(v.x, v.y, v.z); } seg.push(s); } });
    seg.sort((a, b) => (a[1] + a[4]) - (b[1] + b[4])); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(seg.flat()), 3)); const lm = new THREE.LineBasicMaterial({ color: '#050608' }), lines = new THREE.Group(); [[0, 0], [0.09, 0.05], [-0.07, 0.09]].forEach(([x, y]) => { const l = new THREE.LineSegments(lg, lm); l.position.set(x, y, 0); lines.add(l); }); k.add(lines);
    const wires = new THREE.Group(); [[13, 30, 10, 0, 0, 0], [11.2, 7.2, 0.6, 0, 9.6, 5.5], [8.6, 8.6, 5, -0.9, -0.2, 3.4], [6, 4.2, 4, -1.6, -8.4, 3.6]].forEach(([w, h, d, x, y, z2]) => { const bg = new THREE.BoxGeometry(w, h, d, Math.ceil(w / 1.3), Math.ceil(h / 1.3), Math.ceil(d / 1.3)); mesh(bg, flat('#050608', { wireframe: true }), x, y, z2, wires); }); k.add(wires);
    // old phones: a ribbon that winds around the machine and feeds into it
    const N = 34, pg = slab(roundRect(1.5, 3.05, 0.26), 0.2, 0.04), phones = new THREE.InstancedMesh(pg, M.black, N), glass = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.32, 2.78), new THREE.MeshBasicMaterial(), N); phones.frustumCulled = glass.frustumCulled = false; g.add(phones, glass);
    for (let n = 0; n < N; n++) glass.setColorAt(n, col(['#ffffff', '#ED1C84', '#0f1a22', '#ffffff', '#0f1a22'][n % 5]));
    const o = new THREE.Object3D(), o2 = new THREE.Object3D(); let flow = 0;
    tick.kiosk = (t, dt, a) => {
      const p1 = state.p[1], c2 = state.i > 1 || (state.i === 1 && state.q > 0), beat = c2 ? 3 : Math.min(3, Math.floor(p1 * 4)), f = c2 ? 1 : p1 * 4 - beat, tall = portrait();
      solid.forEach((m) => { m.visible = beat >= 2; }); lines.visible = beat === 0; wires.visible = beat === 1; lg.setDrawRange(0, Math.floor(seg.length * smooth(0, 0.62, f)) * 2);
      const spin = beat === 0 ? 0 : beat === 1 ? -0.55 + f * 1.1 : beat === 2 ? 0.5 - f * 0.5 : -0.42;
      k.rotation.y = damp(k.rotation.y, (spin + (beat === 3 ? Math.sin(t * 0.4) * 0.12 + state.px * 0.25 : state.px * 0.12)) * state.side, 7, dt); k.rotation.x = damp(k.rotation.x, beat === 0 ? 0 : 0.06 + state.py * 0.08, 6, dt);
      const s = (tall ? 0.72 : 0.98); g.scale.set(s, s, s); scan.position.y = -0.2 + Math.sin(t * 1.7) * 2.2;
      const on = c2 ? smooth(0, 0.4, state.i === 1 ? state.q : 1) : 0; phones.visible = glass.visible = on > 0.01; flow += dt * (0.35 + state.p[2] * 0.2);
      if (on > 0.01) { for (let n = 0; n < N; n++) { const u = ((n / N + flow * 0.05 + state.p[2] * 0.35) % 1 + 1) % 1, an = u * Math.PI * 4.6 + 0.6, r = lerp(20, 7.5, smooth(0.55, 1, u)) * (tall ? 0.75 : 1), end = smooth(0.94, 1, u); o.position.set(Math.cos(an) * r, lerp(-17, 7, u) + Math.sin(an * 2 + t) * 0.8, Math.sin(an) * r * 0.9); o.position.lerp(hit.set(-0.9 * state.side, -0.2, 6), end); o.rotation.set(0.25, -an + Math.PI / 2 + Math.sin(t + n) * 0.2, 0.32); o.scale.setScalar(on * (1 - smooth(0.985, 1, u)) * smooth(0, 0.05, u)); o.updateMatrix(); phones.setMatrixAt(n, o.matrix); o2.position.set(0, 0, 0.16); o2.updateMatrix(); glass.setMatrixAt(n, o2.matrix.premultiply(o.matrix)); } phones.instanceMatrix.needsUpdate = glass.instanceMatrix.needsUpdate = true; }
      state.beat = beat; if (film) { if (beat >= 2 && a > 0.1 && !state.paused) { if (film.paused) film.play().catch(() => {}); } else if (!film.paused) film.pause(); }
      return beat === 2 ? 1 : 0;
    };
  }

  /* ============================================================ the engine: a block cut out of the sea, with its boat */
  const WV = [[0.3, 1, 15, 1.5, 1.1], [-0.8, 0.7, 9.5, 0.85, 1.5], [1, 0.25, 6, 0.42, 2.1], [-0.5, 1, 3.7, 0.17, 2.9]].map(([x, z, L, a, w]) => { const n = Math.hypot(x, z), k = Math.PI * 2 / L; return { x: x / n * k, z: z / n * k, a, w }; });
  const waveAt = (x, z, t, amp) => { let h = 0, dx = 0, dz = 0; for (const w of WV) { const p = w.x * x + w.z * z + w.w * t, e = Math.exp(Math.sin(p) - 1) * w.a, d = e * Math.cos(p); h += e - 0.4658 * w.a; dx += d * w.x; dz += d * w.z; } return [h * amp, dx * amp, dz * amp]; };
  {
    const g = O.sea, HALF = 14, DEEP = 9, n = 90, pos = [], fl = [], nr = [], idx = [], q = (a, b, c, d) => idx.push(a, b, c, b, d, c);
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { pos.push((i / n * 2 - 1) * HALF, 0, (j / n * 2 - 1) * HALF); fl.push(1); nr.push(0, 1, 0); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; q(a, a + n + 1, a + 1, a + n + 2); }
    [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([nx, nz]) => { for (let i = 0; i <= n; i++) { const u = (i / n * 2 - 1) * HALF, x = nx ? nx * HALF : u, z = nz ? nz * HALF : u; for (let r = 0; r <= 8; r++) { pos.push(x, -r / 8 * DEEP, z); fl.push(r === 0 ? 1 : 1 - r / 8); nr.push(nx, 0, nz); } } const b = pos.length / 3 - (n + 1) * 9; for (let i = 0; i < n; i++) for (let r = 0; r < 8; r++) { const a = b + i * 9 + r; if (nz === 1 || nx === -1) q(a, a + 1, a + 9, a + 10); else q(a, a + 9, a + 1, a + 10); } });
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute('aTop', new THREE.Float32BufferAttribute(fl, 1)); wg.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); wg.setIndex(idx);
    const U = { uT: { value: 0 }, uA: { value: 0.5 }, uWire: { value: 0 } }, ff = (v) => v.toFixed(5);
    const vs = `attribute float aTop; uniform float uT, uA; varying vec3 vP, vN2, vW; varying float vTop, vH; void main(){ vec3 p = position; float h = 0.0, dx = 0.0, dz = 0.0, ph, e, d; ${WV.map((w) => `ph = ${ff(w.x)} * p.x + ${ff(w.z)} * p.z + ${ff(w.w)} * uT; e = exp(sin(ph) - 1.0) * ${ff(w.a)}; d = e * cos(ph); h += e - ${ff(0.4658 * w.a)}; dx += d * ${ff(w.x)}; dz += d * ${ff(w.z)};`).join('')} vH = h * uA; p.y += vH * aTop; vTop = normal.y; vP = p; vN2 = normalize(mat3(modelMatrix) * (normal.y > 0.5 ? normalize(vec3(-dx * uA, 1.0, -dz * uA)) : normal)); vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
    const solid = new THREE.Mesh(wg, new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: `uniform float uT, uA; varying vec3 vP, vN2, vW; varying float vTop, vH; void main(){ vec3 n = normalize(vN2), v = normalize(cameraPosition - vW), l = normalize(vec3(-0.4, 0.75, 0.55)); vec3 cy = vec3(0.102, 0.558, 0.879), dk = vec3(0.004, 0.03, 0.06), c;
        if (vTop > 0.5) { float df = max(dot(n, l), 0.0); float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0); c = mix(dk, cy, 0.18 + 0.55 * df + 0.35 * smoothstep(-0.8, 1.6, vH)) + vec3(0.85, 0.95, 1.0) * (pow(max(dot(reflect(-l, n), v), 0.0), 60.0) * 0.9 + fr * 0.4); c = mix(c, vec3(1.0), smoothstep(1.0, 1.9, vH + 0.25 * sin(vP.x * 5.0 + uT) * sin(vP.z * 6.0 - uT))); }
        else { float dp = clamp(-vP.y / 9.0, 0.0, 1.0); c = mix(cy * 0.95, dk, pow(dp, 0.55)) * (0.72 + 0.28 * n.z); c += vec3(0.8, 0.95, 1.0) * smoothstep(0.22, 0.0, vH - vP.y) * 0.75; c += vec3(0.847, 0.012, 0.23) * smoothstep(0.86, 1.0, dp) * 0.7; }
        gl_FragColor = vec4(c, 1.0); }`, side: THREE.DoubleSide }));
    const wire = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2, 34, 34).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, wireframe: true, vertexShader: vs.replace('attribute float aTop;', 'const float aTop = 1.0;'), fragmentShader: 'varying float vH; void main(){ gl_FragColor = vec4(mix(vec3(0.102, 0.558, 0.879), vec3(1.0), smoothstep(0.2, 1.8, vH)), 1.0); }' }));
    const cage = new THREE.LineSegments(new THREE.EdgesGeometry(box(HALF * 2, DEEP, HALF * 2)), new THREE.LineBasicMaterial({ color: '#5AC5F1' })); cage.position.y = -DEEP / 2; g.add(solid, wire, cage);
    const boat = new THREE.Group(); g.add(boat);
  const boatBody = new THREE.Group(); 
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

    boat.add(boatBody); boat.scale.setScalar(1.75);
  const gizmo = new THREE.Group(); boat.add(gizmo); gizmo.visible = false;
  {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(box(3.4, 2.6, 7.4)), new THREE.LineBasicMaterial({ color: '#ffffff' })); e.position.set(0, 1.2, -0.1); gizmo.add(e);
    [['#ED1C84', [0, 0, -Math.PI / 2], [1.7, 0, 0]], ['#ffffff', [0, 0, 0], [0, 1.7, 0]], ['#5AC5F1', [Math.PI / 2, 0, 0], [0, 0, 1.7]]].forEach(([c, r, p]) => { const a = new THREE.Group(); a.rotation.set(...r); a.position.set(0, 2.8, 0); mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), flat(c), 0, 1.3, 0, a); mesh(new THREE.ConeGeometry(0.2, 0.6, 12), flat(c), 0, 2.8, 0, a); gizmo.add(a); });
  }


    let turn = -0.6, yaw = 0, amp = 0.4;
    tick.sea = (t, dt, a) => {
      const w = state.view === 'wire', tall = portrait(); solid.visible = !w; wire.visible = cage.visible = gizmo.visible = w; amp = damp(amp, lerp(0.12, 1.55, state.waves) * (1 + state.loud * 0.4), 3, dt); U.uT.value = t; U.uA.value = amp;
      turn += dt * 0.09; g.rotation.set(0.42 + state.py * 0.12, (turn * 0 - 0.65 + state.p[3] * 1.5 + state.px * 0.35) * state.side, 0); const s = tall ? 0.62 : 0.86; g.scale.set(s, s, s);
      const bx = Math.sin(t * 0.22) * 4.5, bz = Math.cos(t * 0.17) * 4, vx = Math.cos(t * 0.22) * 0.99, vz = -Math.sin(t * 0.17) * 0.68, h = waveAt(bx, bz, t, amp); yaw = Math.atan2(-vx, -vz); const fx = -Math.sin(yaw), fz = -Math.cos(yaw), pt = Math.atan(h[1] * fx + h[2] * fz), rl = Math.atan(h[1] * -fz + h[2] * fx);
      boat.position.set(bx, h[0] - 0.25, bz); boat.rotation.y = yaw; boatBody.rotation.set(pt, 0, rl); gizmo.rotation.copy(boatBody.rotation); const fp = boat.userData.flag.geometry.attributes.position, bs = boat.userData.flagBase; for (let m = 0; m < fp.count; m++) fp.array[m * 3 + 2] = Math.sin(bs[m * 3] * 5 - t * 7) * 0.12 * bs[m * 3]; fp.needsUpdate = true;
      state.readout = [h[0], pt * 57.3, rl * 57.3]; return state.view === 'print' ? 1 : 0;
    };
  }

  /* ============================================================ Boomah: a flat letter that turns out to be a stack */
  {
    const g = O.letter;
    const P = (a) => a.map(([x, y]) => new THREE.Vector2(x * 30, y * 30));
    const outer = [[-0.411, 0.449], [-0.473, 0.364], [-0.489, 0.289], [-0.489, -0.325], [-0.447, -0.433], [-0.371, -0.485], [-0.329, -0.495], [0.335, -0.498], [0.412, -0.484], [0.466, -0.436], [0.488, -0.336], [0.484, -0.182], [0.465, -0.11], [0.412, -0.056], [0.316, -0.02], [0.232, -0.018], [0.027, -0.03], [-0.045, -0.02], [-0.075, 0.002], [-0.014, 0.036], [0.078, 0.048], [0.152, 0.048], [0.281, 0.036], [0.394, 0.049], [0.45, 0.093], [0.46, 0.133], [0.458, 0.264], [0.439, 0.336], [0.389, 0.408], [0.283, 0.474], [0.14, 0.5], [-0.289, 0.5], [-0.358, 0.482]];
    const s = new THREE.Shape(new THREE.CatmullRomCurve3(P(outer).map((p) => new THREE.Vector3(p.x, p.y, 0)), true, 'catmullrom', 0.5).getPoints(220).map((p) => new THREE.Vector2(p.x, p.y))); [[-0.002, -0.179], [-0.006, 0.188]].forEach(([x, y]) => { const h = new THREE.Path(); h.absellipse(x * 30, y * 30, 2.15, 2.35, 0, Math.PI * 2, true); s.holes.push(h); });

    const N = 9, inks = ['#050608', '#5AC5F1', '#050608', '#ED1C84', '#ffffff', '#5AC5F1', '#050608', '#ED1C84', '#050608'], sg = slab(s, 0.72, 0.14), sl = inks.map((c, i) => mesh(sg, i === 0 || i === N - 1 ? mat(c, { roughness: 0.25 }) : mat(c, { roughness: 0.5 }), 0, 0, 0, g));
    tick.letter = (t, dt, a) => { const p = state.p[4], open = smooth(0.1, 0.42, p) * (1 - smooth(0.78, 1, p) * 0.75), tall = portrait(), sc = tall ? 0.68 : 0.92; g.scale.set(sc, sc, sc); g.rotation.y = (-(smooth(0.06, 0.5, p) * 0.95 - smooth(0.6, 1, p) * 1.5) + state.px * 0.2) * state.side; g.rotation.x = smooth(0.06, 0.4, p) * 0.16 + state.py * 0.1; sl.forEach((m, i) => { const c = i - (N - 1) / 2; m.position.z = -c * lerp(0.95, 3.7, open); m.position.x = Math.sin(t * 1.1 + i * 0.7) * 0.35 * open; m.position.y = Math.cos(t * 0.9 + i * 0.7) * 0.35 * open; m.rotation.z = Math.sin(p * 5 + i * 0.35) * 0.09 * open; }); return 0; };
  }

  /* ============================================================ SD Image Station: noise that develops into pictures */
  {
    const g = O.cards, names = ['falcon', 'falls', 'portrait', 'falcon2', 'resort'], N = 5, S2 = 20, blank = new THREE.DataTexture(new Uint8Array([90, 197, 241, 255]), 1, 1); blank.needsUpdate = true;
    const cg = new THREE.PlaneGeometry(S2, S2, 24, 1), bgx = slab(roundRect(S2 + 1.1, S2 + 1.1, 0.5), 0.35, 0.05);
    const cards = names.map((n) => { const q = new THREE.Group(), u = { uM: { value: picture(`assets/work/sd-${n}.webp`) || blank }, uD: { value: 0 }, uT: { value: 0 } }; g.add(q); mesh(bgx, M.white, 0, 0, -0.32, q); mesh(cg, new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform sampler2D uM; uniform float uD, uT; varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){ float n = floor(mix(9.0, 150.0, uD * uD)); vec2 c = floor(vU * n), q = (c + 0.5) / n; vec3 im = texture2D(uM, uD > 0.985 ? vU : q).rgb; float r = h(c + floor(uT * 9.0)); vec3 ns = r < 0.34 ? vec3(0.102, 0.558, 0.879) : r < 0.62 ? vec3(0.847, 0.012, 0.23) : r < 0.82 ? vec3(0.002) : vec3(1.0); gl_FragColor = vec4(mix(ns, im, smoothstep(h(c * 1.7) * 0.75, h(c * 1.7) * 0.75 + 0.22, uD * 1.02)), 1.0); }` }), 0, 0, 0.02, q); return { q, u, d: 0 }; });
    tick.cards = (t, dt, a) => {
      const p = state.p[5], tall = portrait(), sc = tall ? 0.72 : 0.9, pos = p * (N - 0.35) - 0.1; g.scale.set(sc, sc, sc); g.rotation.set(state.py * 0.08, state.px * 0.14, 0); state.front = clamp(Math.round(pos), 0, N - 1);
      cards.forEach((c, i) => { const e = i - pos, ae = Math.abs(e), sg = Math.sign(e), k = smooth(0, 1, Math.min(1, ae)); c.q.position.set((e < 0 ? k * 9 : e * 7.5 + k * 9) * state.side, e < 0 ? -e * 44 : Math.sin(t * 0.7 + i) * 0.5 - k * 1.2, e < 0 ? k * 6 : -ae * 11); c.q.rotation.set(Math.sin(t * 0.6 + i) * 0.04, (e < 0 ? 1 : -1) * k * 0.62 * state.side, (e < 0 ? 0.3 : -0.12) * k * state.side); c.d = damp(c.d, ae < 0.62 ? 1 : (e < 0 ? 1 : 0.12), ae < 0.62 ? 1.7 : 3, dt); c.u.uD.value = c.d; c.u.uT.value = t; c.q.visible = e > -1.6; }); return 0;
    };
  }

  /* ============================================================ more builds: one small object each */
  {
    const g = O.things, th = Array.from({ length: 7 }, () => { const q = new THREE.Group(); g.add(q); return q; }), an = [];
    { const q = th[0], r = [[11.5, 0.2, 6.283, 0.1, '#5AC5F1'], [10, 0.6, 2.2, -0.5, '#ED1C84'], [10, 0.6, 1.6, -0.5, '#ffffff'], [8, 0.35, 4.9, 0.4, '#5AC5F1'], [5.8, 0.9, 2.8, -0.7, '#5AC5F1'], [3.6, 0.3, 5.4, 0.9, '#ffffff']].map(([R, w, l, sp, c], i) => { const m = mesh(new THREE.TorusGeometry(R, w, 10, 100, l), flat(c), 0, 0, i * 0.7, q); m.userData = { sp, o: i * 1.7 }; return m; }), core = mesh(new THREE.SphereGeometry(1.8, 28, 20), flat('#ffffff'), 0, 0, 3, q); an[0] = (t) => { r.forEach((m) => { m.rotation.z = m.userData.o + t * m.userData.sp; }); core.scale.setScalar(1 + Math.sin(t * 3) * 0.1); }; }
    { const b = Array.from({ length: 13 }, (_, i) => mesh(slab(roundRect(1.15, 2, 0.5), 1.2, 0.12), i % 4 === 1 ? mat('#ED1C84') : i % 3 === 0 ? M.white : mat('#5AC5F1'), (i - 6) * 1.75, 0, 0, th[1])); an[1] = (t) => b.forEach((m, i) => { m.scale.y = 1 + (0.5 + 0.5 * Math.sin(t * 3.1 + i * 0.9) * Math.cos(t * 1.7 + i * 0.5)) * 8 * (1 - Math.abs(i - 6) / 9); }); }
    { const tor = mesh(new THREE.TorusGeometry(8.5, 0.55, 14, 90), M.white, 0, 0, 0, th[2]), n = Array.from({ length: 5 }, (_, i) => mesh(new THREE.SphereGeometry(i === 0 ? 2.3 : 1.7, 30, 20), mat(['#ED1C84', '#5AC5F1', '#ffffff', '#5AC5F1', '#ffffff'][i]), 0, 0, 0, th[2])); an[2] = (t) => { tor.rotation.z = t * 0.2; n.forEach((m, i) => { const a = -t * 0.5 + i / 5 * Math.PI * 2; m.position.set(Math.cos(a) * 8.5, Math.sin(a) * 8.5, 0); }); }; }
    { const l = Array.from({ length: 6 }, (_, i) => mesh(slab(roundRect(13, 13, 2), 0.9, 0.18), mat(['#ffffff', '#5AC5F1', '#1b222b', '#ffffff', '#ED1C84', '#1b222b'][i]), 0, 0, 0, th[3])); l.forEach((m) => { m.rotation.x = -Math.PI / 2; }); th[3].userData.tilt = 0.5; an[3] = (t) => l.forEach((m, i) => { m.position.y = (i - 2.5) * (2.6 + Math.sin(t * 0.9) * 0.7); m.rotation.z = Math.sin(t * 0.5 + i * 0.4) * 0.35; }); }
    { const s = roundRect(17, 11.5, 3); mesh(slab(s, 2.4, 0.4), mat('#5AC5F1'), 0, 1.5, 0, th[4]); const tl = new THREE.Shape([[-4, -3.8], [1, -3.8], [-5.5, -9]].map(([x, y]) => new THREE.Vector2(x, y))); mesh(slab(tl, 2.4, 0.4), mat('#5AC5F1'), 0, 0, 0, th[4]); const d = [-4, 0, 4].map((x) => mesh(new THREE.SphereGeometry(1.35, 26, 18), M.white, x, 1.5, 1.8, th[4])); an[4] = (t) => d.forEach((m, i) => { m.position.y = 1.5 + Math.max(0, Math.sin(t * 4 - i * 0.8)) * 1.6; }); }
    { const q = th[5], blk = (x, y, w, h, c, z = 0, d = 2.4) => mesh(box(w * 1.35 - 0.08, h * 1.35 - 0.08, d), mat(c), x * 1.35, y * 1.35, z, q); blk(0, 0, 12, 8, '#f4f6f8'); blk(-4.5, 5.5, 3, 3, '#f4f6f8'); blk(4.5, 5.5, 3, 3, '#f4f6f8'); blk(-4.5, 5, 1, 2, '#ED1C84', 0.2); blk(4.5, 5, 1, 2, '#ED1C84', 0.2); const e1 = blk(-3, 0.8, 1.6, 2.4, '#050608', 0.25), e2 = blk(3, 0.8, 1.6, 2.4, '#050608', 0.25); blk(0, -0.9, 1.4, 0.9, '#ED1C84', 0.4); blk(-1, -2.1, 1, 0.6, '#050608', 0.25); blk(1, -2.1, 1, 0.6, '#050608', 0.25); an[5] = (t) => { const b = t % 3.2 < 0.13 ? 0.12 : 1; e1.scale.y = e2.scale.y = b; }; }
    { const q = th[6]; mesh(slab(roundRect(20, 14, 0.8), 0.7, 0.08), mat('#0d2a38'), 0, 0, 0, q); mesh(slab(roundRect(6, 6, 0.3), 0.9, 0.08), M.black, 0, 0, 0.8, q); const pts = []; [[-9, 5, -3, 2], [-9, 3, -3, 1], [-9, -5, -3, -2], [9, 5, 3, 2], [9, 1.5, 3, 0.6], [9, -5, 3, -2], [-2, 6.4, -1, 3], [2, 6.4, 1, 3], [-2, -6.4, -1, -3], [2, -6.4, 1, -3]].forEach(([a, b, c, d]) => { const h = Math.abs(a) > 5; const mx = h ? c * 1.8 : a, my = h ? b : d * 1.5; pts.push([a, b, mx, my], [mx, my, h ? c * 1.35 : c, d], [h ? c * 1.35 : c, d, c, d]); mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.5, 18).rotateX(Math.PI / 2), mat('#ED1C84'), a, b, 0.5, q); }); pts.forEach(([a, b, c, d]) => { const L = Math.hypot(c - a, d - b) + 0.18, m = mesh(box(L, 0.2, 0.12), flat('#5AC5F1'), (a + c) / 2, (b + d) / 2, 0.48, q); m.rotation.z = Math.atan2(d - b, c - a); }); [[-6.5, 0], [6.3, -2]].forEach(([x, y]) => mesh(new THREE.CylinderGeometry(1, 1, 2, 24).rotateX(Math.PI / 2), M.white, x, y, 1.2, q)); an[6] = () => {}; }
    let shown = 0, k = 1; tick.things = (t, dt, a) => { if (shown !== state.item) { k -= dt * 6; if (k <= 0) { shown = state.item; k = 0; } } else k = Math.min(1, k + dt * 3.2); const tall = portrait(), s = (tall ? 0.66 : 0.95); g.scale.set(s, s, s); th.forEach((q, i) => { q.visible = i === shown; if (q.visible) { an[i](t); const f = shown !== state.item ? k : back(k); q.scale.set(0.6 + 0.4 * f, 0.6 + 0.4 * f, Math.max(0.02, f)); q.rotation.set((q.userData.tilt || 0.1) + state.py * 0.25, (Math.sin(t * 0.5) * 0.3 + state.px * 0.45 + (1 - k) * 2.4) * state.side, 0); } }); return k < 0.75 ? 1 : 0; };
  }

  /* ============================================================ about: a portrait split into its three printing plates */
  {
    const g = O.plates, pu = { uFace: headU.uFace }, P = [['#5AC5F1', 0.26, 0], ['#ED1C84', 1.31, 1], ['#050608', 0.785, 2]].map(([c, an, ch], i) => { const m = mesh(new THREE.PlaneGeometry(27, 33.75), new THREE.ShaderMaterial({ uniforms: { uFace: pu.uFace, uC: { value: col(c) }, uAn: { value: an }, uCh: { value: ch } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform sampler2D uFace; uniform vec3 uC; uniform float uAn, uCh; varying vec2 vU; vec4 tx(vec2 u){ return texture2D(uFace, vec2(0.0, 2.0 / 3.0) + clamp(u, 0.004, 0.996) / 3.0); }
        void main(){ mat2 R = mat2(cos(uAn), -sin(uAn), sin(uAn), cos(uAn)); vec2 q = R * (vU * vec2(0.8, 1.0)) * 66.0, c = floor(q) + 0.5, u = (transpose(R) * (c / 66.0)) / vec2(0.8, 1.0); vec4 t = tx(u); float L = dot(t.rgb, vec3(0.3, 0.59, 0.11)); float v = uCh < 0.5 ? 1.0 - smoothstep(0.1, 0.92, L) * 0.86 : uCh < 1.5 ? (1.0 - smoothstep(0.05, 0.7, L)) * 0.95 : pow(1.0 - smoothstep(0.02, 0.5, L), 1.4); v *= step(0.4, t.a) * step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0); float d = length(q - c), r = sqrt(v) * 0.68, w = max(fwidth(q.x), fwidth(q.y)) * 0.8 + 0.01, k = 1.0 - smoothstep(r - w, r + w, d); if (k * step(0.02, v) < 0.02) discard; gl_FragColor = vec4(uC, k * (uCh > 1.5 ? 1.0 : 0.88)); }` }), 0, 0, 0, g); m.renderOrder = i; return m; });
    const fr = P.map((m, i) => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(28.4, 35.2)), new THREE.LineBasicMaterial({ color: ['#5AC5F1', '#ED1C84', '#050608'][i], transparent: true })); m.add(e); return e; });
    tick.plates = (t, dt, a) => { const p = state.p[7], al = smooth(0.12, 0.62, p), tall = portrait(), s = tall ? 0.7 : 1; g.scale.set(s, s, s); g.rotation.set((1 - al) * 0.12 + state.py * 0.12, ((1 - al) * -0.85 + state.px * 0.3) * state.side, 0); P.forEach((m, i) => { const c = i - 1; m.position.set(c * (1 - al) * 5 * state.side, c * (1 - al) * -2.2, c * lerp(11, 0.5, al)); fr[i].material.opacity = 1 - al; fr[i].visible = al < 0.98; }); return -1; };
  }

  /* ============================================================ contact: two flat ribbons folding into the mark */
  {
    const g = O.mark;
    const S2 = 15, sh = (p) => new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x * S2, -y * S2)));
    const z = new THREE.Group(); g.add(z);
    const cy = [[0, -1], [0.537, -0.69], [-0.74, -0.36], [0.15, -0.3], [-0.866, 0.4], [-0.866, -0.5]], mg = cy.map(([x, y]) => [-x, -y]);
    const mk = (p, c, d) => mesh(slab(sh(p), 4.4, 0.18), [flat(c), flat(d)], 0, 0, 0, z); mk(cy, '#5AC5F1', '#2b7fa3'); mk(mg, '#ED1C84', '#8d0d4c');

    const [r1, r2] = z.children; tick.mark = (t, dt, a) => { const p = smooth(0.0, 0.7, state.p[8]), tall = portrait(), s = tall ? 0.66 : 0.95; g.scale.set(s, s, s); const f = 1 - p; r1.position.set(-f * 9 * state.side, f * 5, f * 4); r2.position.set(f * 9 * state.side, -f * 5, -f * 4); r1.rotation.z = f * 0.7; r2.rotation.z = f * 0.7; z.rotation.y = (f * 0.4 + Math.sin(t * 0.5) * 0.45 + state.px * 0.5) * state.side; z.rotation.x = state.py * 0.25; return 0; };
  }

  /* ============================================================ second pass: solid or print, dot by dot */
  // no multisampling here: together with this pass it makes some integrated GPUs drop the context. Edges are softened in the shader.
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  const F = { tS: { value: rt.texture }, uRes: { value: new THREE.Vector2() }, uCell: { value: 7 }, uPrint: { value: 1 }, uMis: { value: new THREE.Vector2(0, 0) }, uLens: { value: new THREE.Vector3(-1e4, 0, 0) }, uPulse: { value: new THREE.Vector4(0, 0, -9, 0) }, uT: { value: 0 } };
  const post = new THREE.Scene(), pcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); post.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: F, depthTest: false, depthWrite: false, transparent: true, blending: THREE.NoBlending, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `
    uniform sampler2D tS; uniform vec2 uRes, uMis; uniform float uCell, uPrint, uT; uniform vec3 uLens; uniform vec4 uPulse;
    vec3 enc(vec3 c){ c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
    vec4 px(vec2 f){ vec4 s = textureLod(tS, f / uRes, 0.0); return vec4(enc(min(s.rgb / max(s.a, 0.001), 1.0)), s.a); }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec4 pm(vec2 f){ vec4 s = px(f); return vec4(s.rgb * s.a, s.a); }
    vec4 soft(vec2 f){ vec4 c = pm(f), a = pm(f + vec2(-0.75, -0.75)), b = pm(f + vec2(0.75, -0.75)), d = pm(f + vec2(-0.75, 0.75)), e = pm(f + vec2(0.75, 0.75)); vec4 mn = min(min(a, b), min(d, e)), mx = max(max(a, b), max(d, e)); float k = max(max(mx.r - mn.r, mx.g - mn.g), max(mx.b - mn.b, mx.a - mn.a)); return mix(c, (a + b + d + e) * 0.21 + c * 0.16, smoothstep(0.12, 0.35, k)); }
    // nearest point of a hexagonal grid, like the mark; one ink plate, w = how much of each channel it carries
    float plate(vec2 f, vec2 cs, vec2 off, vec3 w, float black){
      vec2 q = (f - off) / uCell; q = vec2(cs.x * q.x + cs.y * q.y, cs.x * q.y - cs.y * q.x);
      vec2 a = vec2(floor(q.x) + 0.5, (floor(q.y / 1.7320508) + 0.5) * 1.7320508), b = vec2(floor(q.x + 0.5), floor(q.y / 1.7320508 + 0.5) * 1.7320508);
      vec2 da = q - a, db = q - b, g = dot(da, da) < dot(db, db) ? a : b, u = vec2(cs.x * g.x - cs.y * g.y, cs.x * g.y + cs.y * g.x) * uCell;
      vec4 t = px(u); vec3 cmy = 1.0 - t.rgb; float k = min(cmy.r, min(cmy.g, cmy.b)); float v = mix((dot(cmy, w) - k * 0.75) * 1.22, k * sqrt(k) * 1.05, black);
      v = clamp(v, 0.0, 1.0) * step(0.5, t.a); float r = sqrt(v) * 0.6, d = length(q - g), e = 0.9 / uCell; return (1.0 - smoothstep(r - e, r + e, d)) * step(0.03, v); }
    void main(){ vec2 f = gl_FragCoord.xy; vec2 cell = floor(f / (uCell * 2.0)); float th = h(cell) * 0.7 + 0.3 * (1.0 - f.y / uRes.y);
      float m = step(th + 0.001, uPrint * 1.002); float dl = distance(f, uLens.xy), lens = step(dl, uLens.z); float pr = distance(f, uPulse.xy), ring = step(pr, uPulse.z) * step(uPulse.z - uPulse.w, pr);
      float sel = abs(m - max(lens, ring)); vec2 g = f; if (lens > 0.5) g = uLens.xy + (f - uLens.xy) * (0.8 + 0.2 * smoothstep(0.55, 1.0, dl / max(uLens.z, 1.0)));
      vec4 o; if (sel > 0.5) { float a = px(g).a, c = plate(g, vec2(0.966, 0.257), -uMis, vec3(1.0, 0.0, 0.0), 0.0), mg = plate(g, vec2(0.258, 0.966), uMis, vec3(0.0, 1.0, 0.0), 0.0), k = plate(g, vec2(0.7071, 0.7071), vec2(0.0), vec3(0.0), 1.0); vec3 col = mix(vec3(1.0), vec3(0.353, 0.773, 0.945), c) * mix(vec3(1.0), vec3(0.929, 0.110, 0.518), mg); col = mix(col, vec3(0.02, 0.024, 0.031), k); float al = max(smoothstep(0.35, 0.65, a), max(c, max(mg, k))); o = vec4(col * al, al); }
      else o = soft(g);
      gl_FragColor = o; }` })));

  function resize() { renderer.setPixelRatio(pickDpr()); renderer.setSize(innerWidth, innerHeight, false); const s = renderer.getDrawingBufferSize(new THREE.Vector2()); rt.setSize(s.x, s.y); F.uRes.value.copy(s); cam.aspect = innerWidth / innerHeight; F.uCell.value = Math.max(4, (portrait() ? 5 : 6.4) * s.x / innerWidth); }
  let rz = 0, dirty = 3; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { resize(); dirty = 3; }, 120); }); resize();
  const pulses = { x: 0, y: 0, t: 9 };
  const SHIFT = [[0, 0], [0.5, 0], [0.38, 0], [0.38, 0.06], [0.4, 0], [0.4, 0], [0.42, 0], [0.4, 0], [0.4, 0]];
  let time = 0, last = 0, ema = 0.016, slow = 0, first = true, print = 1, lr = 0; const sh = { x: 0, y: 0 }, lens = { x: 0, y: 0 };

  function frame(now) {
    requestAnimationFrame(frame); const raw = Math.min(0.1, (now - last) / 1000 || 0.016), dt = Math.min(0.05, raw); last = now; if (document.hidden) return; if (state.paused && dirty <= 0) return; dirty--;
    ema += (raw - ema) * 0.03; if (ema > 0.034 && now > 7000) { slow += raw; if (slow > 2.2 && quality > 0.42) { quality *= 0.7; slow = 0; ema = 0.016; resize(); } } else slow = 0;
    time += dt * (state.calm ? 0.2 : 1);
    const { i, q } = state, a = OWNER[i], b = OWNER[Math.min(8, i + 1)], swap = a !== b, cur = swap && q >= 0.5 ? b : a, pr = !swap ? 1 : (q < 0.5 ? 1 - smooth(0.02, 0.98, q * 2) : smooth(0.02, 0.98, q * 2 - 1)), dir = q < 0.5 ? -1 : 1;
    // paste-up: slide in as a sticker, then swell; leaving is the same thing backwards
    let want = 1 - smooth(0.52, 0.9, pr); for (const n in O) O[n].visible = n === cur;
    const g = O[cur], w = tick[cur](time, dt, pr) || 0; if (portrait() && cur !== 'head') g.scale.multiplyScalar(0.8); const sl = 1 - smooth(0, 0.6, pr); g.position.set(dir * sl * 34 * state.side, -sl * 9 + (state.calm ? 0 : Math.sin(time * 0.8) * 0.4), 0); g.rotation.z = -dir * sl * 0.38 * state.side; if (pr < 1 && cur !== 'plates') g.scale.z *= lerp(0.012, 1, back(smooth(0.5, 1, pr)));
    if (w < 0) want = 0; else want = Math.max(want, w, state.gate > 0.4 ? 1 : 0); print = damp(print, want, state.calm ? 60 : 5.5, dt); if (Math.abs(print - want) < 0.012) print = want; F.uPrint.value = print;
    const mi = state.gate * 26 + (1 - pr) * 16 + state.loud * 5, dp = renderer.getPixelRatio(); F.uMis.value.set((mi + Math.sin(time * 0.9) * mi * 0.25) * dp, Math.cos(time * 0.7) * mi * 0.35 * dp);
    // the loupe
    const lx = (state.px * 0.5 + 0.5) * innerWidth, ly = (state.py * 0.5 + 0.5) * innerHeight, live = !state.calm && performance.now() - state.moved < (state.touch ? 500 : 2600) && state.gate < 0.1; lens.x = damp(lens.x, lx, 14, dt); lens.y = damp(lens.y, ly, 14, dt); lr = damp(lr, live && !state.noLens ? (portrait() ? 62 : Math.min(120, innerHeight * 0.13)) : 0, 8, dt); F.uLens.value.set(lens.x * dp, (innerHeight - lens.y) * dp, lr * dp); state.lens = [lens.x, lens.y, lr];
    pulses.t += dt; const R = pulses.t * 1500; F.uPulse.value.set(pulses.x * dp, (innerHeight - pulses.y) * dp, (pulses.t < 1.6 ? R : 0) * dp, 170 * dp); F.uT.value = time;
    // camera: keep the object clear of the words
    const tall = portrait(), A = SHIFT[i], B = SHIFT[Math.min(8, i + 1)], sx = tall ? 0 : lerp(A[0], B[0], smooth(0.4, 0.6, q)) * state.side, z0 = i === 0 ? 1 - smooth(0.4, 0.6, q) : 0, sy = tall ? 0.4 * (1 - z0) : lerp(A[1], B[1], q); sh.x = sx; sh.y = sy; cam.position.set(state.calm ? 0 : state.px * 3.2, state.calm ? 0 : -state.py * 2.2, 80); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.projectionMatrix.elements[8] -= sh.x; cam.projectionMatrix.elements[9] -= sh.y; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); const tris = renderer.info.render.triangles; renderer.setRenderTarget(null); renderer.render(post, pcam); api.tris = tris;
    if (first) { first = false; api.ready = true; dispatchEvent(new Event('zeed:press')); }
  }
  // build every shader and upload every picture while the visitor is still at the entrance, so no chapter stutters on arrival
  { const vis = []; scene.traverse((o) => { vis.push([o, o.visible]); o.visible = true; }); const done = () => vis.forEach(([o, v]) => { if (!Object.values(O).includes(o)) o.visible = v; }); (renderer.compileAsync ? renderer.compileAsync(scene, cam) : Promise.resolve(renderer.compile(scene, cam))).catch(() => {}); done(); }
  const api = { ready: false, faceReady: false, state, press(x, y) { pulses.x = x; pulses.y = y; pulses.t = 0; }, redraw() { dirty = 40; }, info: () => ({ quality, fps: Math.round(1 / ema), tris: api.tris, print: +print.toFixed(2) }) };
  canvas.addEventListener('webglcontextrestored', () => { resize(); dirty = 5; }); requestAnimationFrame(frame); return api;
};
