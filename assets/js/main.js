/* ZEED — words, controls and the link between scrolling and sailing. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s)), root = document.documentElement;
  const { PROJECTS, ARCHIVE } = window.ZEED_DATA;
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private window */ } } };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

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
      c_h: "Let's build something.", c_p: "Ideas, questions, or just to talk tech. I'm around.", again: 'Sail again from the start', close: 'Close', field: 'Field', stack: 'Built with', status: 'Status', start: 'Start'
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
      c_h: 'لنبنِ شيئاً معاً.', c_p: 'فكرة، سؤال، أو مجرد حديث عن التقنية. أنا موجود.', again: 'أبحر من البداية', close: 'إغلاق', field: 'المجال', stack: 'مبني بـ', status: 'الحالة', start: 'البداية'
    }
  };
  const FACTS = {
    tadwir: [['6', 'kiosk screens', 'شاشات في الكشك'], ['2', 'versions built', 'نسختان مبنيتان'], ['1', 'report for every order', 'تقرير لكل طلب']],
    engine: [['4.0', 'current version', 'الإصدار الحالي'], ['4.3', 'OpenGL underneath', 'OpenGL في الأساس'], ['0', 'physics libraries', 'مكتبات فيزياء']],
    boomah: [['4', 'steps in the loop', 'خطوات في الحلقة'], ['2', 'languages', 'لغتان']],
    sd: [['1.5', 'Stable Diffusion', 'Stable Diffusion'], ['2050', 'the RTX card it runs on', 'بطاقة RTX التي يعمل عليها']]
  };
  const SHORT = {
    jarvis: ['A desktop assistant that speaks Saudi Arabic', 'مساعد لسطح المكتب يتكلم باللهجة السعودية'], tts: ['Arabic speech and voice cloning on a 4 GB card', 'كلام واستنساخ أصوات بالعربية على بطاقة 4 جيجا'],
    conrah: ['An agent that plans, runs and checks its own work', 'وكيل يخطط وينفذ ويتحقق من عمله بنفسه'], zedai: ['A personal assistant that remembers', 'مساعد شخصي يتذكّر'],
    discord: ['A community bot with an economy and moderation', 'بوت مجتمع فيه اقتصاد وإشراف'], catgame: ['A small 2D game on my own component system', 'لعبة صغيرة على نظام مكوّنات كتبته'], pcb: ['A printed circuit board designed in KiCad', 'لوحة مطبوعة مصممة في KiCad']
  };
  const NAMES = ['start', 't_h', 'e_h', 'b_h', 's_h', 'm_h', 'about', 'contact'];
  let lang = store.get('zeed-lang') === 'ar' ? 'ar' : 'en';
  const t = (k) => T[lang][k] || '', pick = (o) => (o && (o[lang] || o.en)) || '';

  const chs = $$('.ch');
  function setLang(l) {
    lang = l; store.set('zeed-lang', l); root.lang = l; root.dir = l === 'ar' ? 'rtl' : 'ltr'; document.title = t('h_name');
    $$('[data-i]').forEach((e) => { e.textContent = t(e.dataset.i); }); $$('[data-ia]').forEach((e) => e.setAttribute('aria-label', t(e.dataset.ia)));
    $$('[data-facts]').forEach((e) => { e.innerHTML = FACTS[e.dataset.facts].map(([n, en, ar]) => `<li><b dir="ltr">${n}</b>${l === 'ar' ? ar : en}</li>`).join(''); });
    $('#list').innerHTML = ARCHIVE.map((a, i) => `<li><button type="button" data-open="${a.id}" data-lamp="${i}"><b>${pick(a.name)}</b><span>${(SHORT[a.id] || [''])[l === 'ar' ? 1 : 0]}</span></button></li>`).join('');
    $('#route-stops').innerHTML = NAMES.map((n, i) => `<li style="inset-inline-start:${i / 7 * 100}%"><button type="button" data-stop="${i}" aria-label="${t(n)}"><span>${t(n)}</span></button></li>`).join('');
    const b = $('#lang'); b.textContent = l === 'ar' ? 'English' : 'عربي'; b.lang = l === 'ar' ? 'en' : 'ar';
    soundUI(); measure(); if (window.ZEEDSea) { ZEEDSea.state.side = l === 'ar' ? -1 : 1; ZEEDSea.redraw(); }
  }

  /* ---------------- scroll = position along the route ---------------- */
  let stops = [], lenis = null;
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const A = (() => { try { return JSON.parse(store.get('zeed-view') || '{}') || {}; } catch (e) { return {}; } })();
  const calm = () => mq.matches || !!A.motion;
  function measure() { const max = root.scrollHeight - innerHeight; stops = chs.map((c, i) => { const r = c.getBoundingClientRect(), y = r.top + scrollY; return i === 0 ? 0 : (i === chs.length - 1 ? max : Math.min(max, y + (r.height - innerHeight) / 2)); }); }
  const where = (y) => { let i = 0; while (i < stops.length - 2 && y >= stops[i + 1]) i++; return clamp(i + (y - stops[i]) / Math.max(1, stops[i + 1] - stops[i]), 0, stops.length - 1); };
  function sail(y) { if (lenis) lenis.scrollTo(y, { duration: clamp(Math.abs(y - scrollY) / innerHeight * 0.55, 1.2, 4.5), easing: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2) }); else scrollTo({ top: y, behavior: calm() ? 'auto' : 'smooth' }); }
  function setupLenis() { if (calm()) { if (lenis) { lenis.destroy(); lenis = null; } } else if (!lenis && window.Lenis) { lenis = new Lenis({ lerp: 0.12 }); if (document.body.classList.contains('is-locked')) lenis.stop(); } }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); const el = $(a.getAttribute('href')), i = chs.indexOf(el); if (i >= 0) { measure(); sail(stops[i]); el.tabIndex = -1; el.focus({ preventScroll: true }); } return; }
    const s = e.target.closest('[data-stop]'); if (s) { measure(); sail(stops[Number(s.dataset.stop)]); return; }
    const o = e.target.closest('[data-open]'); if (o) { openCase(o.dataset.open, o); return; }
    if (!e.target.closest('button,a,.panel,.case') && window.ZEEDSea) ZEEDSea.dropAt(e.clientX, e.clientY);
  });
  addEventListener('resize', measure); addEventListener('load', measure); if (document.fonts) document.fonts.ready.then(measure);

  /* ---------------- sky ---------------- */
  const SKY = { cyan: [0x5a, 0xc5, 0xf1], black: [5, 6, 8], white: [255, 255, 255], magenta: [0xed, 0x1c, 0x84] }, skies = chs.map((c) => SKY[c.dataset.sky]), inks = chs.map((c) => c.dataset.ink);
  const skyEl = $('#sky'), nameEl = $('#name'), done = $('#route-done'), boatEl = $('#route-boat'), navs = $$('.top__nav a'), themeMeta = $('meta[name="theme-color"]');
  let gate = 1, gateGoal = 1, lastInk = '', lastNav = -1;
  const travel = (x) => (window.ZEEDSea ? ZEEDSea.travel(x) : x);
  function paint(dt) {
    const pos = where(scrollY), T2 = calm() ? Math.round(pos) : travel(pos), i = Math.min(6, Math.floor(T2)), k = smooth(0.32, 0.68, T2 - i);
    const c = skies[i].map((v, n) => Math.round(v + (skies[i + 1][n] - v) * k)), css = `rgb(${c})`; skyEl.style.background = css; root.style.setProperty('--bg', css);
    const ink = inks[k > 0.5 ? i + 1 : i]; if (ink !== lastInk) { lastInk = ink; root.dataset.ink = ink; if (themeMeta) themeMeta.content = css; }
    gate += (gateGoal - gate) * (1 - Math.exp(-dt * (calm() ? 60 : 1.9))); if (Math.abs(gateGoal - gate) < 0.001) gate = gateGoal;
    if (window.ZEEDSea) { const s = ZEEDSea.state; s.t = pos; s.gate = gate; s.sky = c.map((v) => v / 255); s.calm = calm(); }
    const hor = window.ZEEDSea && ZEEDSea.ready ? ZEEDSea.state.horizon : 0.64, fade = 1 - smooth(0.02, 0.2, T2);
    const tall = innerWidth / innerHeight < 0.8, base = tall ? (0.36 - gate * 0.02) * innerHeight : hor * innerHeight + innerWidth * 0.028 + 8;
    nameEl.style.transform = `translate3d(0,${(base + (1 - fade) * innerHeight * 0.4).toFixed(1)}px,0)`; nameEl.style.visibility = fade > 0 ? 'visible' : 'hidden';
    chs[0].style.opacity = (1 - smooth(0.03, 0.11, pos)).toFixed(3);
    const p = pos / 7; done.style.transform = `scaleX(${p.toFixed(4)})`; const w = done.parentElement.clientWidth, x = root.dir === 'rtl' ? w * (1 - p) : w * p; boatEl.style.transform = `translate3d(${x.toFixed(1)}px,${(Math.sin(performance.now() / 420) * 1.4).toFixed(1)}px,0) scaleX(${root.dir === 'rtl' ? -1 : 1})`;
    const nav = pos < 0.5 ? -1 : (pos < 5.5 ? 0 : (pos < 6.5 ? 1 : 2)); if (nav !== lastNav) { lastNav = nav; navs.forEach((n, j) => n.setAttribute('aria-current', String(j === nav))); }
  }

  /* ---------------- music: the sea swells with it ---------------- */
  const audio = $('#bgm'), ENV = window.ZEED_ENVELOPE, env = ENV ? Array.from(ENV.data, (c) => parseInt(c, 36) / 35) : [], bars = $('.bars'); let playing = false, fade = 0;
  const loud = () => { if (!playing || !env.length) return 0; const x = (audio.currentTime % 240) * ENV.rate, i = Math.floor(x); return env[i % env.length] + ((env[(i + 1) % env.length]) - env[i % env.length]) * (x - i); };
  function soundUI() { $('#sound').setAttribute('aria-pressed', String(playing)); $('#sound-txt').textContent = t(playing ? 'on' : 'off'); $('#sound').setAttribute('aria-label', t(playing ? 'on' : 'off')); }
  function ramp(to, end) { clearInterval(fade); fade = setInterval(() => { const v = audio.volume + (to > audio.volume ? 0.02 : -0.05); if ((to > 0 && v >= to) || (to === 0 && v <= 0)) { audio.volume = to; clearInterval(fade); if (end) end(); } else audio.volume = clamp(v); }, 50); }
  function music(on) { playing = on; soundUI(); if (on) { audio.volume = 0; const p = audio.play(); if (p) p.catch(() => { playing = false; soundUI(); }); ramp(0.6); } else ramp(0, () => audio.pause()); }
  $('#sound').addEventListener('click', () => music(!playing));

  /* ---------------- entrance ---------------- */
  function enter(withMusic) { if (gateGoal === 0) return; gateGoal = 0; if (withMusic) music(true); $('#gate').classList.add('is-out'); document.body.classList.remove('is-locked'); if (lenis) lenis.start(); measure(); setTimeout(() => $('#gate').remove(), 900); }
  $('#go-music').addEventListener('click', () => enter(true)); $('#go-quiet').addEventListener('click', () => enter(false));
  $('#lang').addEventListener('click', () => { const pos = where(scrollY), i = Math.floor(pos), k = pos - i; setLang(lang === 'ar' ? 'en' : 'ar'); const y = stops[i] + ((stops[i + 1] || stops[i]) - stops[i]) * k; if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); });

  /* ---------------- project pages ---------------- */
  const caseEl = $('#case'), caseIn = $('#case-in'); let back = null;
  const media = (m) => { const o = typeof m === 'string' ? { img: m } : m; return o.video ? `<video class="${o.wide ? 'wide' : ''}" controls muted autoplay loop playsinline poster="${o.poster}"><source src="${o.video}.mp4" type="video/mp4"><source src="${o.video}.webm" type="video/webm"></video>` : `<img class="${o.wide ? 'wide' : ''}" src="${o.img}" alt="" loading="lazy" decoding="async">`; };
  function openCase(id, from) {
    const p = PROJECTS[id], a = p || ARCHIVE.find((x) => x.id === id); if (!a) return; back = from;
    $('#case-t').textContent = pick(a.name); $('#case-l').textContent = p ? pick(p.line) : pick(a.desc); $('#case-b').textContent = p ? pick(p.body) : '';
    $('#case-f').innerHTML = [p && ['field', pick(p.field)], ['stack', `<span dir="ltr">${a.stack}</span>`], p && p.status && ['status', pick(p.status)]].filter(Boolean).map(([k, v]) => `<div><dt>${t(k)}</dt><dd>${v}</dd></div>`).join('');
    $('#case-m').innerHTML = (p ? p.media : (a.img ? [{ img: a.img, wide: 1 }] : [])).map(media).join('');
    caseEl.hidden = false; caseIn.scrollTop = 0; document.body.classList.add('is-locked'); if (lenis) lenis.stop(); if (window.ZEEDSea) ZEEDSea.state.paused = true; $('#case-x').focus({ preventScroll: true });
  }
  function closeCase() { if (caseEl.hidden) return; caseEl.hidden = true; $('#case-m').innerHTML = ''; document.body.classList.remove('is-locked'); if (lenis) lenis.start(); if (window.ZEEDSea) { ZEEDSea.state.paused = !!A.pause; ZEEDSea.redraw(); } if (back) back.focus({ preventScroll: true }); }
  $('#case-x').addEventListener('click', closeCase);
  caseEl.addEventListener('keydown', (e) => { if (e.key !== 'Tab') return; const f = $$('button, video, a[href]', caseEl), i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } });
  const lamp = (e) => { const b = e.target.closest ? e.target.closest('[data-lamp]') : null; if (window.ZEEDSea) ZEEDSea.state.hover = b ? Number(b.dataset.lamp) : -1; };
  document.addEventListener('pointerover', lamp); document.addEventListener('focusin', lamp);

  /* ---------------- display settings ---------------- */
  const panel = $('#panel'), ab = $('#access');
  const applyView = () => { ['motion', 'big', 'solid'].forEach((k) => root.classList.toggle('a-' + k, !!A[k])); $$('[data-a]').forEach((i) => { i.checked = !!A[i.dataset.a]; }); setupLenis(); if (window.ZEEDSea) { ZEEDSea.state.paused = !!A.pause; ZEEDSea.redraw(); } measure(); };
  const showPanel = (v) => { panel.hidden = !v; ab.setAttribute('aria-expanded', String(v)); if (v) $('input', panel).focus({ preventScroll: true }); };
  ab.addEventListener('click', (e) => { e.stopPropagation(); showPanel(panel.hidden); }); panel.addEventListener('click', (e) => e.stopPropagation()); document.addEventListener('click', () => { if (!panel.hidden) showPanel(false); });
  $$('[data-a]').forEach((i) => i.addEventListener('change', () => { A[i.dataset.a] = i.checked; store.set('zeed-view', JSON.stringify(A)); applyView(); }));
  addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (!caseEl.hidden) closeCase(); else if (!panel.hidden) { showPanel(false); ab.focus(); } });
  mq.addEventListener('change', applyView);

  /* ---------------- pointer + loop ---------------- */
  addEventListener('pointermove', (e) => { if (!window.ZEEDSea) return; const s = ZEEDSea.state; s.px = e.clientX / innerWidth * 2 - 1; s.py = e.clientY / innerHeight * 2 - 1; s.moved = performance.now(); }, { passive: true });
  addEventListener('zeed:sea-built', () => { if (window.ZEEDSea) { ZEEDSea.state.side = lang === 'ar' ? -1 : 1; } applyView(); audio.preload = 'auto'; audio.load(); });
  let last = performance.now(), lv = 0;
  function loop(now) {
    requestAnimationFrame(loop); const dt = Math.min(0.1, (now - last) / 1000); last = now; if (lenis) lenis.raf(now);
    const l = loud(); lv += (l - lv) * (1 - Math.exp(-dt * 3)); bars.style.setProperty('--lvl', (playing ? clamp(l * (0.75 + 0.35 * Math.sin(now / 90))) : 0).toFixed(2)); if (window.ZEEDSea) ZEEDSea.state.swell = playing ? 0.8 + lv * 0.9 : 1;
    paint(dt);
  }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; scrollTo(0, 0);
  setLang(lang); applyView(); requestAnimationFrame(loop);
})();
