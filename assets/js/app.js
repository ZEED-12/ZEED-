/* ZEED — words, controls, ink, and the link between scrolling and the press. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s)), root = document.documentElement;
  const { PROJECTS, ARCHIVE } = window.ZEED_DATA;
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private window */ } } };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, lerp = (a, b, k) => a + (b - a) * k;
  const P = () => window.ZEEDPress;

  /* ---------------- words ---------------- */
  const T = {
    en: {
      skip: 'Skip to the work', nav: 'Main', work: 'Work', about: 'About', contact: 'Contact', route: 'Route', access: 'Display settings', a_motion: 'Less motion', a_pause: 'Pause the sea', a_big: 'Larger text', a_solid: 'Solid background behind text',
      on: 'Music on', off: 'Music off', gate: 'Best with music', go_music: 'Sail with music', go_quiet: 'Sail quietly',
      h_name: 'Zeed Al-Subaie', h_line: 'I build software, engines and machines. Scroll to sail through them.',
      t_h: 'Tadwir', t_p: 'A kiosk that gives old phones a second life. Put your phone in: it checks the device, names a price and pays you on the spot.', t_b: 'Look inside Tadwir',
      e_h: 'Boomah Engine', e_p: 'A 3D engine I wrote from scratch, down to the physics. Its showcase is a boat that really floats, so that is how you travel here.', e_b: 'See the engine',
      b_h: 'Boomah', b_p: 'Learn something, build it, share it, and ask when you get stuck. A place to learn tech by making things, in Arabic first.', b_b: 'Read about Boomah',
      s_h: 'SD Image Station', s_p: 'Describe a picture in Arabic and my own computer paints it. Every sail here came out of the station.', s_b: 'Open the gallery',
      m_h: 'More builds', a_h: "Hello, I'm Zeed.", a_p: 'I like problems that are actually hard, and code clean enough to come back to.', a_p2: 'Most of what I make lives where software meets the real world: cameras, microphones, sensors and screens.',
      w_study: 'Studied', w_study_v: 'Unmanned Aircraft Systems, Tuwaiq Academy, 2026', w_years: 'Building for', w_years_v: 'More than 3 years', w_tools: 'Tools', w_tools_v: 'Python, C#, C++, Next.js, OpenGL, Arduino, KiCad',
      c_h: "Let's build something.", c_p: "Ideas, questions, or just to talk tech. I'm around.", again: 'Sail again from the start', close: 'Close', field: 'Field', stack: 'Built with', status: 'Status',
      gate: 'Best with music', go_music: 'Start the press', go_quiet: 'Start without music', h_line: 'I build software, engines and machines.', h_hint: 'Your cursor is a loupe. Click to press the page.',
      mk_all: 'How I work: draw it, wire it, teach it, ship it', mk1: 'Draw it', mk1p: 'Every machine starts as lines on paper.', mk2: 'Wire it', mk2p: 'Then it gets a body, a board and sensors.', mk3: 'Teach it', mk3p: 'Then it learns to look at a phone and judge it.', mk4: 'Ship it', mk4p: 'Then it opens its mouth and takes yours.',
      v_solid: 'Solid', v_wire: 'Wireframe', v_print: 'Print', v_waves: 'Waves', r_h: 'Height', r_p: 'Pitch', r_r: 'Roll', b1: 'Learn', b2: 'Build', b3: 'Share', b4: 'Ask',
      e_p: 'A 3D engine I wrote from scratch, down to the physics. Its showcase is a boat that really floats. Raise the waves and try to sink it.', s_p: 'Describe a picture in Arabic and my own computer develops it out of noise.', again: 'Back to the first page', a_pause: 'Pause the 3D',
    },
    ar: {
      skip: 'تخطَّ إلى الأعمال', nav: 'الرئيسية', work: 'الأعمال', about: 'عنّي', contact: 'تواصل', route: 'خط الرحلة', access: 'إعدادات العرض', a_motion: 'حركة أقل', a_pause: 'إيقاف البحر', a_big: 'نص أكبر', a_solid: 'خلفية ثابتة خلف النص',
      on: 'الموسيقى تعمل', off: 'الموسيقى متوقفة', gate: 'التجربة أجمل مع الموسيقى', go_music: 'أبحر مع الموسيقى', go_quiet: 'أبحر بهدوء',
      h_name: 'زيد السبيعي', h_line: 'أبني برمجيات ومحركات وأجهزة. مرّر لتبحر بينها.',
      t_h: 'تدوير', t_p: 'كشك يمنح الجوالات القديمة حياة ثانية. ضع جوالك فيه: يفحصه، ويحدد سعره، ويدفع لك في لحظتها.', t_b: 'شاهد تدوير من الداخل',
      e_h: 'محرك بومة', e_p: 'محرك ثلاثي الأبعاد كتبته من الصفر، حتى الفيزياء. عرضه الأساسي قارب يطفو فعلاً، ولهذا تتنقل هنا بقارب.', e_b: 'شاهد المحرك',
      b_h: 'بومة', b_p: 'تعلّم شيئاً، ابنِه، شاركه، واسأل إذا توقفت. مكان لتعلّم التقنية بصنع الأشياء، وبالعربية أولاً.', b_b: 'اقرأ عن بومة',
      s_h: 'محطة توليد الصور', s_p: 'صِف صورة بالعربية، ويرسمها جهازي الخاص. كل شراع هنا خرج من المحطة.', s_b: 'افتح المعرض',
      m_h: 'أعمال أخرى', a_h: 'مرحباً، أنا زيد.', a_p: 'أحب المشاكل الصعبة فعلاً، والكود النظيف الذي أستطيع الرجوع إليه.', a_p2: 'معظم ما أصنعه يعيش حيث تلتقي البرمجيات بالعالم الحقيقي: كاميرات وميكروفونات وحساسات وشاشات.',
      w_study: 'درست', w_study_v: 'أنظمة الطائرات غير المأهولة، أكاديمية طويق، 2026', w_years: 'أبني منذ', w_years_v: 'أكثر من 3 سنوات', w_tools: 'أدواتي', w_tools_v: 'Python، C#، C++، Next.js، OpenGL، Arduino، KiCad',
      c_h: 'لنبنِ شيئاً معاً.', c_p: 'فكرة، سؤال، أو مجرد حديث عن التقنية. أنا موجود.', again: 'أبحر من البداية', close: 'إغلاق', field: 'المجال', stack: 'مبني بـ', status: 'الحالة',
      gate: 'التجربة أجمل مع الموسيقى', go_music: 'شغّل المطبعة', go_quiet: 'شغّلها بلا موسيقى', h_line: 'أبني برمجيات ومحركات وأجهزة.', h_hint: 'المؤشر عدسة مكبّرة. اضغط لتطبع الصفحة.',
      mk_all: 'كيف أعمل: أرسم، أوصّل، أعلّم، أُطلق', mk1: 'أرسمه', mk1p: 'كل جهاز يبدأ خطوطاً على ورق.', mk2: 'أوصّله', mk2p: 'ثم يأخذ جسماً ولوحة وحساسات.', mk3: 'أعلّمه', mk3p: 'ثم يتعلّم كيف ينظر إلى جوال ويقيّمه.', mk4: 'أُطلقه', mk4p: 'ثم يفتح فمه ويأخذ جوالك.',
      v_solid: 'مجسّم', v_wire: 'شبكة', v_print: 'مطبوع', v_waves: 'الموج', r_h: 'الارتفاع', r_p: 'الميلان', r_r: 'التدحرج', b1: 'تعلّم', b2: 'ابنِ', b3: 'شارك', b4: 'اسأل',
      e_p: 'محرك ثلاثي الأبعاد كتبته من الصفر، حتى الفيزياء. عرضه الأساسي قارب يطفو فعلاً. ارفع الموج وحاول أن تغرقه.', s_p: 'صِف صورة بالعربية، ويُظهرها جهازي الخاص من بين التشويش.', again: 'العودة إلى الصفحة الأولى', a_pause: 'إيقاف المجسمات',
    }
  };
  const SHORT = {
    jarvis: ['A desktop assistant that speaks Saudi Arabic', 'مساعد لسطح المكتب يتكلم باللهجة السعودية'], tts: ['Arabic speech and voice cloning on a 4 GB card', 'كلام واستنساخ أصوات بالعربية على بطاقة 4 جيجا'],
    conrah: ['An agent that plans, runs and checks its own work', 'وكيل يخطط وينفذ ويتحقق من عمله بنفسه'], zedai: ['A personal assistant that remembers', 'مساعد شخصي يتذكّر'],
    discord: ['A community bot with an economy and moderation', 'بوت مجتمع فيه اقتصاد وإشراف'], catgame: ['A small 2D game on my own component system', 'لعبة صغيرة على نظام مكوّنات كتبته'], pcb: ['A printed circuit board designed in KiCad', 'لوحة مطبوعة مصممة في KiCad']
  };
  // what is in each picture of the station
  const SHOTS = { en: ['A falcon on a red rock at dusk', 'Two waterfalls in a green canyon', 'A woman in an old palace corridor', 'A hawk standing on desert dunes', 'A blue pool between palms and the sea'], ar: ['صقر على صخرة حمراء وقت الغروب', 'شلالان في وادٍ أخضر', 'امرأة في ممر قصر قديم', 'صقر واقف على كثبان الصحراء', 'مسبح أزرق بين النخيل والبحر'] };
  let lang = store.get('zeed-lang') === 'ar' ? 'ar' : 'en';
  const t = (k) => T[lang][k] || '', pick = (o) => (o && (o[lang] || o.en)) || '';
  const chs = $$('.ch'), beats = $$('#beats li'), loops = $$('#loop li');
  function setLang(l) {
    lang = l; store.set('zeed-lang', l); root.lang = l; root.dir = l === 'ar' ? 'rtl' : 'ltr'; document.title = t('h_name');
    $$('[data-i]').forEach((e) => { e.textContent = t(e.dataset.i); }); $$('[data-ia]').forEach((e) => e.setAttribute('aria-label', t(e.dataset.ia)));
    $$('[data-big]').forEach((e) => { e.textContent = l === 'ar' ? 'زيـــد' : 'ZEED'; e.lang = l; }); $$('[data-tape]').forEach((e, i) => { e.innerHTML = Array(10).fill(i ? '<b>TADWIR</b><b lang="ar">تدوير</b>' : '<b lang="ar">حياة ثانية</b><b>A SECOND LIFE</b>').join(''); });
    $('#rows').innerHTML = ARCHIVE.map((a, i) => `<li><button type="button" data-open="${a.id}" data-row="${i}"><b>${pick(a.name)}</b><span>${(SHORT[a.id] || [''])[l === 'ar' ? 1 : 0]}</span></button></li>`).join('');
    const b = $('#lang'); b.textContent = l === 'ar' ? 'English' : 'عربي'; b.lang = l === 'ar' ? 'en' : 'ar'; typedFor = -1; lastItem = -1; soundUI(); measure(); if (P()) { P().state.side = l === 'ar' ? -1 : 1; P().redraw(); }
  }

  /* ---------------- scroll -> chapter, progress inside it, crossing to the next ---------------- */
  let marks = [], lenis = null, typedFor = -1, typedN = 0, typedAt = 0, lastItem = -1, hoverItem = -1, overUI = false;
  const mq = matchMedia('(prefers-reduced-motion: reduce)'), A = (() => { try { return JSON.parse(store.get('zeed-view') || '{}') || {}; } catch (e) { return {}; } })(), calm = () => mq.matches || !!A.motion;
  function measure() { marks = chs.map((c) => { const r = c.getBoundingClientRect(), y = r.top + scrollY; return { y, len: Math.max(1, r.height - innerHeight) }; }); }
  function where(y) { for (let i = 0; i < marks.length; i++) { const m = marks[i]; if (y <= m.y + m.len || i === marks.length - 1) return { i, q: 0, p: clamp((y - m.y) / m.len) }; const n = marks[i + 1]; if (y < n.y) return { i, q: clamp((y - m.y - m.len) / Math.max(1, n.y - m.y - m.len)), p: 1 }; } return { i: 0, q: 0, p: 0 }; }
  const REST = [0, 0.04, 0.25, 0.3, 0.34, 0.06, 0.03, 0.75, 1];
  function go(y) { if (lenis) lenis.scrollTo(y, { duration: clamp(Math.abs(y - scrollY) / innerHeight * 0.4, 1, 3.6), easing: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2) }); else scrollTo({ top: y, behavior: calm() ? 'auto' : 'smooth' }); }
  const stop = (i) => marks[i].y + marks[i].len * REST[i];
  function setupLenis() { if (calm()) { if (lenis) { lenis.destroy(); lenis = null; } } else if (!lenis && window.Lenis) { lenis = new Lenis({ lerp: 0.12 }); if (document.body.classList.contains('is-locked')) lenis.stop(); } }
  addEventListener('resize', () => { measure(); sizeBg(); }); addEventListener('load', measure); if (document.fonts) document.fonts.ready.then(measure);

  /* ---------------- ink on paper: every change of chapter is printed in a different way ---------------- */
  const C = '#5AC5F1', M = '#ED1C84', K = '#050608', W = '#ffffff', PAPER = [W, W, C, K, W, M, K, W, K], BEAT = [W, C, M, C], WIPE = ['rollers', 'none', 'dots', 'shutters', 'iris', 'pixels', 'rollers', 'steps'];
  const bg = $('#bg'), cx = bg.getContext('2d'); let bw = 0, bh = 0, bkey = ''; const beat = { from: W, to: W, k: 1 };
  function sizeBg() { const d = Math.min(1.5, devicePixelRatio || 1); bw = innerWidth; bh = innerHeight; bg.width = bw * d; bg.height = bh * d; cx.setTransform(d, 0, 0, d, 0, 0); bkey = ''; }
  const hash = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };
  const INKS = { rollers(k, b) { [C, M, K, b].forEach((c, j) => { const e = (k * 1.42 - j * 0.14) * bw; if (e > 0) { cx.fillStyle = c; cx.fillRect(0, 0, e, bh); } }); },
    dots(k, b) { const s = Math.max(46, Math.max(bw, bh) / 20), H = s * 0.866; cx.fillStyle = b; cx.beginPath(); for (let j = -1; j * H < bh + s; j++) for (let i = -1; i * s < bw + s; i++) { const x = i * s + (j % 2 ? s / 2 : 0), y = j * H, d = (x / bw * 0.6 + 1 - y / bh) / 1.6, r = s * 0.6 * clamp(k * 2.1 - d * 1.1); if (r > 0.4) { cx.moveTo(x + r, y); cx.arc(x, y, r, 0, 6.2832); } } cx.fill(); },
    shutters(k, b) { const n = bw < 700 ? 6 : 11, w = bw / n; cx.fillStyle = b; for (let i = 0; i < n; i++) { const e = clamp(k * 1.7 - Math.abs(i - (n - 1) / 2) / n * 1.4), h = bh * (1 - Math.pow(1 - e, 3)); cx.fillRect(i * w - 0.5, i % 2 ? bh - h : 0, w + 1, h); } },
    iris(k, b) { const x = bw * (bw < bh ? 0.5 : 0.7), y = bh * (bw < bh ? 0.3 : 0.5), R = Math.hypot(Math.max(x, bw - x), Math.max(y, bh - y)); [[C, 0.2], [W, 0.1], [b, 0]].forEach(([c, d]) => { const r = R * Math.pow(clamp(k * 1.1 + d * Math.min(1, k * 4) - 0.02, 0, 1.3), 1.6); cx.fillStyle = c; cx.beginPath(); cx.arc(x, y, r, 0, 6.2832); cx.fill(); }); },
    pixels(k, b) { const s = Math.max(28, bw / 26); for (let y = 0; y * s < bh; y++) for (let x = 0; x * s < bw; x++) { const e = k * 1.55 - hash(x, y) * 0.45 - (x * s / bw) * 0.1; if (e > 0.02) { cx.fillStyle = e < 0.1 ? C : e < 0.18 ? W : b; cx.fillRect(x * s - 0.5, y * s - 0.5, s + 1, s + 1); } } },
    steps(k, b) { const n = 9, h = bh / n; [M, b].forEach((c, j) => { cx.fillStyle = c; for (let i = 0; i < n; i++) { const e = clamp(k * 1.75 - i / n * 0.6 - j * 0.12); cx.fillRect(bw * (1 - (1 - Math.pow(1 - e, 3))), i * h - 0.5, bw + 1, h + 1); } }); } };
  bg.addEventListener('contextrestored', () => sizeBg());
  function ink(a, b, k, type) { bg.style.background = k > 0.5 ? b : a; const key = a + b + k.toFixed(4) + type + root.dir; if (key === bkey) return; bkey = key; cx.fillStyle = a; cx.fillRect(0, 0, bw, bh); if (a !== b && k > 0) { if (k >= 1) { cx.fillStyle = b; cx.fillRect(0, 0, bw, bh); } else { cx.save(); if (root.dir === 'rtl') { cx.translate(bw, 0); cx.scale(-1, 1); } INKS[type](k, b); cx.restore(); } } }

  /* ---------------- the flat layers around the 3D ---------------- */
  const bigs = $$('[data-big]'), tapeK = $('#tape-k'), tapeM = $('#tape-m'), loupe = $('#loupe'), typed = $('#typed'), readEls = $$('#read dd'), navs = $$('.top__nav a'), themeMeta = $('meta[name="theme-color"]'), rows = () => $$('#rows button');
  let gate = 1, goal = 1, lastInk = '', lastNav = -1, readAt = 0, tapeX = 0, lastState = '';
  function paint(dt, now) {
    const { i, q, p } = where(scrollY); gate += (goal - gate) * (1 - Math.exp(-dt * (calm() ? 60 : 2.1))); if (Math.abs(goal - gate) < 0.001) gate = goal;
    const S = P() && P().state; if (S) { S.i = i; S.q = q; for (let n = 0; n < 9; n++) S.p[n] = n < i ? 1 : n === i ? p : 0; S.gate = gate; S.calm = calm(); S.loud = lv; S.noLens = overUI || (i === 5 && matchMedia('(pointer: coarse)').matches); }
    // paper
    const bi = Math.min(3, Math.floor((i === 1 ? p : i > 1 ? 1 : 0) * 4)); if (BEAT[bi] !== beat.to) { beat.from = beat.to; beat.to = BEAT[bi]; beat.k = 0; beat.n = bi; } beat.k = Math.min(1, beat.k + dt / 0.75);
    let a = i === 1 ? beat.to : PAPER[i], b = a, k = 1, ty = 'none'; if (q > 0) { b = PAPER[i + 1]; k = smooth(0.06, 0.94, q); ty = WIPE[i]; } else if (i === 1 && beat.k < 1) { b = beat.to; a = beat.from; k = 1 - Math.pow(1 - beat.k, 2); ty = ['steps', 'steps', 'shutters', 'dots'][beat.n || 0]; } if (ty === 'none') { a = b; } ink(a, b, k, ty);
    const face = k > 0.55 ? b : a, inkc = face === K ? 'w' : 'b'; if (inkc !== lastInk) { lastInk = inkc; root.dataset.ink = inkc; } if (themeMeta.content !== face) themeMeta.content = face;
    // the name: a magenta plate behind the head, a cyan plate printed over it
    const away = i === 0 ? smooth(0.05, 1, p) : 1, gone = i === 0 ? smooth(0.1, 0.6, q) : 1, sd = root.dir === 'rtl' ? -1 : 1, mx = S ? S.px : 0, off = calm() ? 7 : 7 + gate * 60 * Math.cos(now / 900) + lv * 14 + mx * 7; bigs.forEach((e, n) => { const s = n ? 1 : -1; e.style.visibility = gone < 1 ? 'visible' : 'hidden'; e.style.transform = `translate3d(${(s * (off + away * innerWidth * 0.16) + s * gone * innerWidth * 0.95).toFixed(1)}px,${(s * (4 + gate * 16 * Math.sin(now / 1100)) - away * innerHeight * 0.05).toFixed(1)}px,0)`; });
    // two tapes: one runs behind the machine, one in front of it
    const on = i === 2 ? 1 - smooth(0.0, 0.5, q) : i === 1 ? smooth(0.35, 0.95, q) : 0; tapeX += dt * (60 + Math.abs(lenis ? lenis.velocity : 0) * 14); [tapeK, tapeM].forEach((e, n) => { e.style.visibility = on > 0 ? 'visible' : 'hidden'; if (on > 0) { e.style.transform = `translate3d(${((n ? 1 : -1) * (1 - on) * 120).toFixed(2)}%,0,0) rotate(${n ? -5 : 4}deg)`; const w = e.firstElementChild.scrollWidth / 5; e.firstElementChild.style.transform = `translate3d(${(n ? -(tapeX % w) : -w + (tapeX % w)).toFixed(1)}px,0,0)`; } });
    // words that widen as they are read
    if (i === 1 || (i === 0 && q > 0) || (i === 1 && q > 0)) { const f = p * 4; beats.forEach((e, n) => { const l = clamp(f - n), act = i === 1 && n === Math.min(3, Math.floor(f)) || (i === 0 && n === 0); e.classList.toggle('is-on', act); if (act) e.firstElementChild.style.fontStretch = `${(62 + 63 * smooth(0.02, 0.6, i === 0 ? 0 : l)).toFixed(1)}%`; }); }
    if (i === 4) loops.forEach((e, n) => e.classList.toggle('is-on', p * 4.4 >= n + 0.25));
    if (i === 5 && S) { if (S.front !== typedFor) { typedFor = S.front; typedN = 0; typedAt = now; typed.textContent = ''; } const s = SHOTS[lang][typedFor] || '', n = calm() ? s.length : Math.min(s.length, Math.floor((now - typedAt) / 38)); if (n !== typedN || !typed.textContent) { typedN = n; typed.textContent = s.slice(0, n); } }
    const it = hoverItem >= 0 ? hoverItem : i < 6 ? 0 : i > 6 ? 6 : Math.min(6, Math.floor(p * 7)); if (it !== lastItem) { lastItem = it; rows().forEach((r, n) => r.classList.toggle('is-on', n === it)); if (S) S.item = it; }
    if (S && S.readout && now - readAt > 120 && i === 3) { readAt = now; readEls[0].textContent = `${S.readout[0].toFixed(2)} m`; readEls[1].textContent = `${S.readout[1].toFixed(0)}°`; readEls[2].textContent = `${S.readout[2].toFixed(0)}°`; }
    if (S && S.lens) { loupe.style.transform = `translate3d(${S.lens[0].toFixed(1)}px,${S.lens[1].toFixed(1)}px,0) scale(${(S.lens[2] / 100).toFixed(3)})`; }
    const nav = i < 1 ? -1 : i < 7 ? 0 : i === 7 ? 1 : 2; if (nav !== lastNav) { lastNav = nav; navs.forEach((n, j) => n.setAttribute('aria-current', String(j === nav))); }
    chs.forEach((c, n) => { if (n === i || (n === i + 1 && q > 0.45)) c.classList.add('in'); });
  }

  /* ---------------- music ---------------- */
  const audio = $('#bgm'), ENV = window.ZEED_ENVELOPE, env = ENV ? Array.from(ENV.data, (c) => parseInt(c, 36) / 35) : [], bars = $('.bars'); let playing = false, fade = 0;
  const loud = () => { if (!playing || !env.length) return 0; const x = (audio.currentTime % 240) * ENV.rate, i = Math.floor(x); return env[i % env.length] + ((env[(i + 1) % env.length]) - env[i % env.length]) * (x - i); };
  function soundUI() { $('#sound').setAttribute('aria-pressed', String(playing)); $('#sound-txt').textContent = t(playing ? 'on' : 'off'); $('#sound').setAttribute('aria-label', t(playing ? 'on' : 'off')); }
  function ramp(to, end) { clearInterval(fade); fade = setInterval(() => { const v = audio.volume + (to > audio.volume ? 0.02 : -0.05); if ((to > 0 && v >= to) || (to === 0 && v <= 0)) { audio.volume = to; clearInterval(fade); if (end) end(); } else audio.volume = clamp(v); }, 50); }
  function music(on) { playing = on; soundUI(); if (on) { audio.volume = 0; const p = audio.play(); if (p) p.catch(() => { playing = false; soundUI(); }); ramp(0.6); } else ramp(0, () => audio.pause()); }
  $('#sound').addEventListener('click', () => music(!playing));

  /* ---------------- entrance ---------------- */
  function enter(withMusic) { if (goal === 0) return; goal = 0; if (withMusic) music(true); $('#gate').classList.add('is-out'); document.body.classList.remove('is-locked'); if (lenis) lenis.start(); measure(); if (P()) P().press(innerWidth / 2, innerHeight / 2); setTimeout(() => $('#gate').remove(), 900); }
  $('#go-music').addEventListener('click', () => enter(true)); $('#go-quiet').addEventListener('click', () => enter(false));
  $('#lang').addEventListener('click', () => { const w = where(scrollY); rollers(() => { setLang(lang === 'ar' ? 'en' : 'ar'); const m = marks[w.i], y = m.y + m.len * w.p + (w.q ? w.q * innerHeight : 0); if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); }); });

  /* ---------------- three inks roll over the page, and what is under them has changed ---------------- */
  const rl = $('#rollers'); let rolling = null;
  function rollers(mid) { if (calm()) { mid(); return; } if (rolling) { rolling(); } let done = false; const run = () => { if (!done) { done = true; mid(); } }; rolling = run; rl.className = 'rollers is-in'; setTimeout(() => { run(); rolling = null; rl.className = 'rollers is-out'; setTimeout(() => { if (!rolling) rl.className = 'rollers'; }, 760); }, 620); }

  /* ---------------- project pages ---------------- */
  const caseEl = $('#case'), caseIn = $('#case-in'); let from = null;
  const media = (m) => { const o = typeof m === 'string' ? { img: m } : m; return o.video ? `<video class="${o.wide ? 'wide' : ''}" controls muted autoplay loop playsinline poster="${o.poster}"><source src="${o.video}.mp4" type="video/mp4"><source src="${o.video}.webm" type="video/webm"></video>` : `<img class="${o.wide ? 'wide' : ''}" src="${o.img}" alt="" loading="lazy" decoding="async">`; };
  function fillCase(id, el) {
    const p = PROJECTS[id], a = p || ARCHIVE.find((x) => x.id === id); if (!a) return false; from = el;
    $('#case-t').textContent = pick(a.name); $('#case-l').textContent = p ? pick(p.line) : pick(a.desc); $('#case-b').textContent = p ? pick(p.body) : '';
    $('#case-f').innerHTML = [p && ['field', pick(p.field)], ['stack', `<span dir="ltr">${a.stack}</span>`], p && p.status && ['status', pick(p.status)]].filter(Boolean).map(([k, v]) => `<div><dt>${t(k)}</dt><dd>${v}</dd></div>`).join('');
    $('#case-m').innerHTML = (p ? p.media : (a.img ? [{ img: a.img, wide: 1 }] : [])).map(media).join('');
    caseEl.hidden = false; caseIn.scrollTop = 0; document.body.classList.add('is-locked'); if (lenis) lenis.stop(); if (P()) P().state.paused = true; $('#case-x').focus({ preventScroll: true });
  }
  const openCase = (id, el) => rollers(() => fillCase(id, el));
  function closeCase() { if (caseEl.hidden) return; rollers(() => { caseEl.hidden = true; $('#case-m').innerHTML = ''; document.body.classList.remove('is-locked'); if (lenis) lenis.start(); if (P()) { P().state.paused = !!A.pause; P().redraw(); } if (from) from.focus({ preventScroll: true }); }); }
  $('#case-x').addEventListener('click', closeCase);
  caseEl.addEventListener('keydown', (e) => { if (e.key !== 'Tab') return; const f = $$('button, video, a[href]', caseEl), i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } });

  /* ---------------- controls ---------------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); const el = $(a.getAttribute('href')), i = chs.indexOf(el); if (i >= 0) { measure(); go(stop(i)); el.tabIndex = -1; el.focus({ preventScroll: true }); } return; }
    const v = e.target.closest('[data-view]'); if (v) { $$('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b === v))); if (P()) P().state.view = v.dataset.view; return; }
    const o = e.target.closest('[data-open]'); if (o) { openCase(o.dataset.open, o); return; }
    if (!e.target.closest('button,a,input,label,.panel,.case') && P() && goal === 0) P().press(e.clientX, e.clientY);
  });
  const waves = $('#waves'), setW = () => { waves.style.setProperty('--v', waves.value + '%'); if (P()) P().state.waves = waves.value / 100; }; waves.addEventListener('input', setW);
  const row = (e) => { const b = e.target.closest ? e.target.closest('[data-row]') : null; hoverItem = b ? Number(b.dataset.row) : -1; overUI = !!(e.target.closest && e.target.closest('a,button,input,label,.desk,.panel,.case')); }; document.addEventListener('pointerover', row); document.addEventListener('focusin', row);
  const panel = $('#panel'), ab = $('#access'), applyView = () => { ['motion', 'big', 'solid'].forEach((k) => root.classList.toggle('a-' + k, !!A[k])); $$('[data-a]').forEach((i) => { i.checked = !!A[i.dataset.a]; }); setupLenis(); if (P()) { P().state.paused = !!A.pause; P().redraw(); } measure(); };
  const showPanel = (v) => { panel.hidden = !v; ab.setAttribute('aria-expanded', String(v)); if (v) $('input', panel).focus({ preventScroll: true }); };
  ab.addEventListener('click', (e) => { e.stopPropagation(); showPanel(panel.hidden); }); panel.addEventListener('click', (e) => e.stopPropagation()); document.addEventListener('click', () => { if (!panel.hidden) showPanel(false); });
  $$('[data-a]').forEach((i) => i.addEventListener('change', () => { A[i.dataset.a] = i.checked; store.set('zeed-view', JSON.stringify(A)); applyView(); }));
  addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (!caseEl.hidden) closeCase(); else if (!panel.hidden) { showPanel(false); ab.focus(); } }); mq.addEventListener('change', applyView);
  addEventListener('pointermove', (e) => { if (!P()) return; const s = P().state; s.px = e.clientX / innerWidth * 2 - 1; s.py = e.clientY / innerHeight * 2 - 1; s.moved = performance.now(); s.touch = e.pointerType !== 'mouse'; }, { passive: true });
  addEventListener('zeed:press-built', () => { if (P()) P().state.side = lang === 'ar' ? -1 : 1; applyView(); setW(); audio.preload = 'auto'; audio.load(); });
  let last = performance.now(), lv = 0;
  function loop(now) { requestAnimationFrame(loop); const dt = Math.min(0.1, (now - last) / 1000); last = now; if (lenis) lenis.raf(now); const l = loud(); lv += (l - lv) * (1 - Math.exp(-dt * 3)); bars.style.setProperty('--lvl', (playing ? clamp(l * (0.75 + 0.35 * Math.sin(now / 90))) : 0).toFixed(2)); paint(dt, now); }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; scrollTo(0, 0); root.classList.add('js'); sizeBg(); setLang(lang); applyView(); setW(); requestAnimationFrame(loop);
})();
