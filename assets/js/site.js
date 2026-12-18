/* =====================================================================
   ZEED — portfolio. Real projects, real material, one cinematic system.
   ===================================================================== */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const html = document.documentElement;
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const A11Y = (() => { try { return JSON.parse(localStorage.getItem('zeed-a11y') || '{}') || {}; } catch (e) { return {}; } })();
  let reduced = mqReduce.matches || !!A11Y.motion;
  const fine = matchMedia('(pointer: fine)').matches;
  const I18N = window.ZEED_I18N;
  const W = 'assets/work/';
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* no storage */ } } };
  const hasGsap = !!window.gsap;
  if (hasGsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ------------------------------------------------------------------
     PROJECTS — copy written from each project's own README / source
     ------------------------------------------------------------------ */
  const PROJECTS = {
    tadwir: {
      num: '01', name: { en: 'Tadwir', ar: 'تدوير' },
      cover: { video: W + 'tadwir', poster: W + 'tadwir-poster.webp' },
      line: { en: 'A smart kiosk that gives old phones a second life.', ar: 'كشك ذكي يمنح الجوالات القديمة حياة ثانية.' },
      field: { en: 'Hardware · AI · Product', ar: 'عتاد · ذكاء اصطناعي · منتج' },
      stack: 'Python · Arduino · Computer vision',
      body: {
        en: 'Tadwir receives used devices for recycling. It runs a cable diagnostic, guides the customer to photograph the device, an AI model reads the photos and writes a condition report, the device is priced on the spot, then pays out or donates the value. Every session ends with a digital receipt, and every order reaches the owner as an Excel report. Below: the intro film, the kiosk interface, and the first neon version.',
        ar: 'يستقبل تدوير الأجهزة المستعملة لإعادة تدويرها: يفحصها بالسلك، ويرشد العميل لتصويرها، ويقرأ نموذج ذكاء اصطناعي الصور ويكتب تقرير الحالة، ويسعّر الجهاز في لحظته، ثم يحوّل القيمة أو يتبرّع بها. تنتهي كل جلسة بإيصال رقمي، ويصل كل طلب إلى المالك كملف Excel. في الأسفل: الفيلم التعريفي، وواجهة الكشك، والإصدار الأول بتصميم النيون.'
      },
      media: [{ video: W + 'tadwir', poster: W + 'tadwir-poster.webp', wide: 1 }, W + 'tadwir-welcome.webp', W + 'tadwir-camera.webp', W + 'tadwir-scan.webp', W + 'tadwir-value.webp', W + 'tadwir-payout.webp', W + 'tadwir-receipt.webp', { img: W + 'tadwir-v1.webp', wide: 1 }, W + 'tadwir-v1-receipt.webp', 'assets/img/tadwir.webp']
    },
    engine: {
      num: '02', name: { en: 'Boomah Engine', ar: 'محرك بومة' },
      cover: { img: W + 'engine-boat.webp' },
      line: { en: 'A 3D engine written from scratch — and a boat that actually floats.', ar: 'محرك ثلاثي الأبعاد مكتوب من الصفر — وقارب يطفو فعلاً.' },
      field: { en: 'Graphics · Games', ar: 'رسوميات · ألعاب' },
      stack: 'Python · OpenGL 4.3 · GLFW · NumPy', status: { en: 'Version 4.0', ar: 'الإصدار 4.0' },
      body: {
        en: 'BOOMAH ENGINE is written from scratch in Python on OpenGL 4.3, with no game engine and no physics library. Its showcase is a small island, an endless sea, a walking human and a boat that actually floats, with storms, golden hour, swimming and an underwater view. Version 4 adds its own scene editor.',
        ar: 'محرك بومة مكتوب من الصفر بلغة Python فوق OpenGL 4.3، بلا محرك ألعاب وبلا مكتبة فيزياء. عرضه جزيرة صغيرة وبحر لا ينتهي وإنسان يمشي وقارب يطفو فعلاً، مع العواصف والساعة الذهبية والسباحة والرؤية تحت الماء. والإصدار الرابع يضيف محرّر مشاهد خاصاً به.'
      },
      media: [{ img: W + 'engine-boat.webp', wide: 1 }, W + 'engine-beach.webp', W + 'engine-golden.webp', W + 'engine-storm.webp', W + 'engine-under.webp', W + 'engine-swim.webp', W + 'engine-wake.webp', W + 'engine-pier.webp', { img: W + 'engine-editor.webp', wide: 1 }]
    },
    boomah: {
      num: '03', name: { en: 'Boomah', ar: 'بومة' },
      cover: { card: { en: ['Learn', 'Build', 'Share', 'Ask'], ar: ['تعلّم', 'ابنِ', 'شارك', 'اسأل'] } },
      line: { en: 'An Arabic-first platform for learning tech by building.', ar: 'منصة عربية أولاً لتعلّم التقنية بالبناء.' },
      field: { en: 'Web platform · Education', ar: 'منصة ويب · تعليم' },
      stack: 'Next.js', status: { en: 'MVP — ready to deploy', ar: 'نسخة أولى جاهزة للنشر' },
      body: {
        en: 'Boomah is built around one loop: learn → build → share → ask for help. It has real email accounts, an admin dashboard for fields, courses and lessons with copyable code, progress tracking and “continue where you left off”, official and community projects, a library, saved items, reports and moderation, internal analytics, dark mode, and both Arabic and English.',
        ar: 'تقوم بومة على حلقة واحدة: تعلّم ← ابنِ ← شارك ← اطلب المساعدة. فيها حسابات حقيقية بالبريد، ولوحة إدارة للمجالات والدورات والدروس بكود قابل للنسخ، وتتبّع للتقدّم و«تابع من حيث توقفت»، ومشاريع رسمية ومشاريع للمجتمع، ومكتبة ومحفوظات، وبلاغات وإشراف، وتحليلات داخلية، ووضع داكن، والعربية والإنجليزية.'
      },
      media: []
    },
    sd: {
      num: '04', name: { en: 'SD Image Station', ar: 'محطة توليد الصور' },
      cover: { img: W + 'sd-falls.webp' },
      line: { en: 'Local AI image generation — with prompts written in Arabic.', ar: 'توليد صور بالذكاء الاصطناعي محلياً — بأوامر مكتوبة بالعربية.' },
      field: { en: 'AI · Generative', ar: 'ذكاء اصطناعي · توليدي' },
      stack: 'Python · Stable Diffusion 1.5 · CUDA',
      body: {
        en: 'A local station on Stable Diffusion v1.5, accelerated on an NVIDIA RTX 2050. The model only understands English, so a translation engine sits in front of it: write the prompt in Arabic and it is translated instantly before generation. Every image here came out of it.',
        ar: 'محطة محلية تعمل بنموذج Stable Diffusion v1.5 مع تسريع بطاقة NVIDIA RTX 2050. النموذج يفهم الإنجليزية فقط، لذلك وُضع أمامه محرّك ترجمة فوري: اكتب الوصف بالعربية ويُترجم لحظياً قبل التوليد. كل الصور هنا خرجت منها.'
      },
      media: [W + 'sd-falcon.webp', W + 'sd-falls.webp', W + 'sd-portrait.webp', W + 'sd-falcon2.webp', W + 'sd-resort.webp']
    }
  };
  const FEATURED = ['tadwir', 'engine', 'boomah', 'sd'];
  // real numbers from each project (PDF: work cards carry facts, not adjectives); d = discipline colour
  const STATS = {
    tadwir: { d: 'cm', s: [['06', { en: 'kiosk screens', ar: 'شاشات في الكشك' }], ['02', { en: 'versions built', ar: 'إصدارات' }], ['01', { en: 'Excel report per order', ar: 'تقرير Excel لكل طلب' }]] },
    engine: { d: 'c', s: [['4.0', { en: 'engine version', ar: 'إصدار المحرك' }], ['4.3', { en: 'OpenGL core', ar: 'نواة OpenGL' }], ['0', { en: 'physics libraries', ar: 'مكتبات فيزياء' }]] },
    boomah: { d: 'c', s: [['4', { en: 'steps in the loop', ar: 'خطوات في الحلقة' }], ['2', { en: 'languages', ar: 'لغات' }], ['MVP', { en: 'ready to deploy', ar: 'جاهزة للنشر' }]] },
    sd: { d: 'c', s: [['2050', { en: 'RTX GPU, local', ar: 'بطاقة RTX محلية' }], ['1.5', { en: 'Stable Diffusion', ar: 'Stable Diffusion' }], ['AR→EN', { en: 'prompt translation', ar: 'ترجمة الأوامر' }]] }
  };
  const discs = (id) => STATS[id].d.split('').map((k) => `<i class="disc disc--${k}"></i>`).join('');
  const ARCHIVE = [
    { id: 'jarvis', name: { en: 'Jarvis Pro', ar: 'جارفيس' }, img: W + 'jarvis.webp', stack: 'Python · Whisper · Voice',
      desc: { en: 'A desktop AI agent that speaks Saudi Arabic — speech-to-text in about 150 ms, and tools it can run.', ar: 'عميل ذكي لسطح المكتب يتكلّم باللهجة السعودية — تفريغ صوتي في نحو 150 ملي ثانية، وأدوات ينفّذها.' } },
    { id: 'tts', name: { en: 'Arabic TTS Studio', ar: 'استوديو الصوت العربي' }, stack: 'Python · PEFT · LoRA',
      desc: { en: 'Text-to-speech and voice cloning for Arabic, fine-tuned with LoRA on a 4 GB GPU.', ar: 'تحويل النص إلى كلام واستنساخ الأصوات بالعربية، بضبط LoRA على بطاقة رسوميات 4 جيجابايت.' } },
    { id: 'conrah', name: { en: 'Conrah AI', ar: 'Conrah AI' }, img: 'assets/img/ai.webp', stack: 'Python · local LLM',
      desc: { en: 'An autonomous Arabic agent that works in a loop: observe → hypothesise → plan → execute → verify.', ar: 'وكيل عربي مستقل يعمل بحلقة: ملاحظة ← فرضية ← خطة ← تنفيذ ← تحقّق.' } },
    { id: 'zedai', name: { en: 'Zeed AI', ar: 'Zeed AI' }, stack: 'Next.js · Python',
      desc: { en: 'A personal assistant: a Next.js front end and a Python back end with agents and memory.', ar: 'مساعد شخصي: واجهة Next.js وخلفية Python فيها وكلاء وذاكرة.' } },
    { id: 'discord', name: { en: 'Discord bot', ar: 'بوت ديسكورد' }, stack: 'Python · discord.py',
      desc: { en: 'A community bot with an economy, giveaways, moderation, tickets, roles, and AI chat and summaries.', ar: 'بوت مجتمع فيه اقتصاد وسحوبات وإشراف وتذاكر ورتب، ودردشة وتلخيص بالذكاء الاصطناعي.' } },
    { id: 'catgame', name: { en: 'CatGame', ar: 'CatGame' }, stack: 'C#',
      desc: { en: 'A small 2D game on a hand-made component system: GameObject, Transform, SpriteRenderer.', ar: 'لعبة ثنائية الأبعاد صغيرة على نظام مكوّنات مكتوب يدوياً: GameObject وTransform وSpriteRenderer.' } },
    { id: 'pcb', name: { en: 'Circuit board', ar: 'لوحة دوائر' }, stack: 'KiCad',
      desc: { en: 'A printed circuit board designed in KiCad.', ar: 'لوحة دوائر مطبوعة مصمّمة في KiCad.' } }
  ];

  /* ---------------- state ---------------- */
  let lang = store.get('zeed-lang') === 'ar' ? 'ar' : 'en';
  const t = (k) => (I18N[lang] && I18N[lang][k]) || '';
  const L = (o) => (o && (o[lang] || o.en)) || '';
  const scroll = { y: window.scrollY, v: 0 };

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new Lenis({ lerp: 0.14, smoothWheel: true });
    lenis.stop();
    lenis.on('scroll', (e) => { scroll.y = e.scroll; scroll.v = e.velocity; if (window.ScrollTrigger) ScrollTrigger.update(); });
    gsap.ticker.add((time) => { if (lenis) lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  } else addEventListener('scroll', () => { scroll.y = window.scrollY; }, { passive: true });
  window.ZEED = { lenis, scroll };
  const scrollTo = (target) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.8 });
    else (typeof target === 'number' ? window.scrollTo({ top: target, behavior: reduced ? 'auto' : 'smooth' }) : target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }));
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const id = a.getAttribute('href'); e.preventDefault();
    if (id === '#top' || id === '#') return scrollTo(0);
    const el = $(id); if (el) scrollTo(el);
  });

  /* ---------------- film grain texture ---------------- */
  (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'); const d = x.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); html.style.setProperty('--noise', `url(${c.toDataURL()})`);
  })();

  /* ---------------- audio ---------------- */
  const audio = $('#bgm');
  const ENV = window.ZEED_ENVELOPE;
  const envVals = ENV ? Array.from(ENV.data).map((ch) => parseInt(ch, 36) / 35) : [];
  let playing = false;
  const envAt = (s) => { if (!envVals.length) return 0.4; const x = (s % 240) * ENV.rate, i = Math.floor(x), f = x - i; const a = envVals[Math.min(i, envVals.length - 1)], b = envVals[Math.min(i + 1, envVals.length - 1)]; return a + (b - a) * f; };
  function setSoundUI() {
    $$('.sound').forEach((b) => b.setAttribute('aria-pressed', String(playing)));
    $$('[data-sound-state]').forEach((el) => { el.textContent = t(playing ? 'sound_on' : 'sound_off'); });
  }
  function play() { audio.volume = 0; const p = audio.play(); playing = true; setSoundUI(); if (hasGsap) gsap.to(audio, { volume: 0.55, duration: 2.4 }); else audio.volume = 0.55; if (p && p.catch) p.catch(() => { playing = false; setSoundUI(); }); }
  function pause() { playing = false; setSoundUI(); if (hasGsap) gsap.to(audio, { volume: 0, duration: 0.6, onComplete: () => audio.pause() }); else audio.pause(); }
  $$('.sound').forEach((b) => b.addEventListener('click', () => (playing ? pause() : play())));

  /* ---------------- i18n + rendering ---------------- */
  /* ---------------- the work chapter: text on the page, the picture is the wall ---------------- */
  const SCENE = {
    tadwir: () => ({ id: 'p0', kind: 'video', src: W + 'tadwir', tint: 'm' }),
    engine: () => ({ id: 'p1', kind: 'img', src: W + 'engine-boat.webp', tint: 'c' }),
    boomah: () => ({ id: 'p2-' + lang, kind: 'text', words: lang === 'ar' ? ['تعلّم', 'ابنِ', 'شارك', 'اسأل'] : ['LEARN', 'BUILD', 'SHARE', 'ASK'] }),
    sd: () => ({ id: 'p3', kind: 'img', src: W + 'sd-falls.webp', tint: 'c' })
  };
  let wkIdx = 0;
  const wall = () => window.ZEEDWall;
  function renderWork() {
    $('#wk-items').innerHTML = FEATURED.map((id, i) => {
      const p = PROJECTS[id];
      const fb = p.cover.video ? `<img class="wk__fb" src="${p.cover.poster}" alt="" loading="lazy">` : (p.cover.img ? `<img class="wk__fb" src="${p.cover.img}" alt="" loading="lazy">` : '');
      return `<article class="wk__item${i === wkIdx ? ' is-on' : ''}" data-i="${i}" aria-label="${L(p.name)}">
        ${fb}
        <button class="wk__hit" type="button" data-open="${id}" data-cursor="cursor_view" tabindex="-1" aria-label="${L(p.name)} — ${t('view_case')}"></button>
        <div class="wk__body">
          <span class="mono dim" dir="ltr">${discs(id)}${p.num} / 04</span>
          <h3 class="wk__name">${L(p.name)}</h3>
          <p class="feat__line">${L(p.line)}</p>
          <ul class="feat__stats">${STATS[id].s.map(([v, l]) => `<li><b dir="ltr">${v}</b><span>${L(l)}</span></li>`).join('')}</ul>
          <dl class="feat__meta">
            <div><dt class="mono dim">${t('field')}</dt><dd class="mono">${L(p.field)}</dd></div>
            <div><dt class="mono dim">${t('stack')}</dt><dd class="mono" dir="ltr">${p.stack}</dd></div>
          </dl>
          <button class="btn btn--sq" type="button" data-open="${id}">${t('view_case')} →</button>
        </div>
      </article>`;
    }).join('');
    $('#wk-dots').innerHTML = FEATURED.map((id, i) => `<li><button type="button" data-wk="${i}" aria-label="${L(PROJECTS[id].name)}" aria-current="${i === wkIdx}"><span dir="ltr">0${i + 1}</span></button></li>`).join('');
  }
  function setWk(i, pushScene) {
    wkIdx = i;
    $$('.wk__item').forEach((el, k) => el.classList.toggle('is-on', k === i));
    $$('#wk-dots button').forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
    if (pushScene && wall()) wall().scene(SCENE[FEATURED[i]]());
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-wk]'); if (!b) return;
    const wk = $('.wk'), y = wk.getBoundingClientRect().top + scroll.y + (Number(b.dataset.wk) + 0.5) / 4 * (wk.offsetHeight - innerHeight);
    scrollTo(y);
  });
  function renderRows() {
    $('#rows').innerHTML = ARCHIVE.map((a, i) => `<li><button class="row" type="button" data-row="${a.id}" ${a.img ? `data-img="${a.img}"` : ''} data-cursor="cursor_open">
      <span class="mono dim">${String(i + 5).padStart(2, '0')}</span>
      <span class="row__name">${L(a.name)}</span>
      <span class="row__desc">${L(a.desc)}</span>
      <span class="mono row__stack" dir="ltr">${a.stack}</span>
    </button></li>`).join('');
  }
  function applyLanguage(l) {
    lang = l; store.set('zeed-lang', l);
    html.lang = l; html.dir = l === 'ar' ? 'rtl' : 'ltr';
    $$('[data-i18n]').forEach((el) => { const v = t(el.getAttribute('data-i18n')); if (v) el.textContent = v; });
    $$('[data-accent]').forEach((el) => { const w = el.textContent.trim().split(/\s+/); if (w.length < 2) return; const last = w.pop(); el.innerHTML = `${w.join(' ')} <span class="accent-w">${last}</span>`; });
    $$('[data-i18n-aria]').forEach((el) => { const v = t(el.getAttribute('data-i18n-aria')); if (v) el.setAttribute('aria-label', v); });
    $$('[data-set-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setLang === l)));
    renderWork(); renderRows(); setSoundUI();
    if (wall() && wall().refresh) wall().refresh();
    const cn = $('#ch-name'); if (cn && cn.dataset.k) cn.textContent = t(cn.dataset.k);
    document.title = l === 'ar' ? 'زيد السبيعي' : 'Zeed Al-Subaie';
  }

  /* ---------------- pointer (the pixel face lives in face.js) ---------------- */
  const pointer = { x: innerWidth / 2, y: innerHeight / 2, moved: -99 };
  addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; if (e.pointerType === 'mouse') pointer.moved = performance.now(); }, { passive: true });

  /* ---------------- cursor + archive preview ---------------- */
  const youEl = $('.cursor__you');
  const ring = $('.cursor__ring'), dot = $('.cursor__dot'), clabel = $('#cursor-label'), preview = $('#preview'), pimg = $('img', preview);
  const cur2 = { x: innerWidth / 2, y: innerHeight / 2, px: innerWidth / 2, py: innerHeight / 2 };
  if (fine) {
    html.classList.add('has-cursor');
    document.addEventListener('pointerover', (e) => {
      const tgt = e.target.closest('a,button');
      html.classList.toggle('cursor-hover', !!tgt);
      const lab = e.target.closest('[data-cursor]');
      html.classList.toggle('cursor-label', !!lab);
      if (lab) clabel.textContent = t(lab.dataset.cursor);
      const row = e.target.closest('.row[data-img]');
      if (row && wall()) wall().scene({ id: 'row-' + row.dataset.row, kind: 'img', src: row.dataset.img, tint: 'c', gain: 0.6, narrow: true });
      else if (inArchive && !e.target.closest('.row[data-img]') && wall()) wall().scene({ id: 'dim', kind: 'dim' });
    });
  }
  function tickCursor() {
    if (!fine) return;
    cur2.x += (pointer.x - cur2.x) * 0.2; cur2.y += (pointer.y - cur2.y) * 0.2;
    cur2.px += (pointer.x - cur2.px) * 0.1; cur2.py += (pointer.y - cur2.py) * 0.1;
    dot.style.transform = `translate3d(${pointer.x}px,${pointer.y}px,0)`;
    if (youEl) youEl.style.transform = `translate3d(${cur2.x}px,${cur2.y}px,0)`;
    ring.style.transform = `translate3d(${cur2.x}px,${cur2.y}px,0)`;
  }

  /* ---------------- case study ---------------- */
  const caseEl = $('#case'), caseScroll = $('#case-scroll');
  let lastFocus = null;
  function mediaHTML(m) {
    const o = typeof m === 'string' ? { img: m } : m;
    if (o.video) return `<video class="${o.wide ? 'wide' : ''}" controls muted autoplay loop playsinline poster="${o.poster}"><source src="${o.video}.mp4" type="video/mp4"><source src="${o.video}.webm" type="video/webm"></video>`;
    return `<img class="${o.wide ? 'wide' : ''}" src="${o.img}" alt="" loading="lazy" decoding="async">`;
  }
  function openCase(id) {
    const p = PROJECTS[id] || ARCHIVE.find((a) => a.id === id); if (!p) return;
    const isArc = !PROJECTS[id];
    $('#case-num').textContent = isArc ? t('archive_label') : `${p.num} / 04`;
    $('#case-title').textContent = L(p.name);
    $('#case-line').textContent = isArc ? L(p.desc) : L(p.line);
    const facts = [];
    if (p.field) facts.push([t('field'), L(p.field)]);
    facts.push([t('stack'), `<span dir="ltr">${p.stack}</span>`]);
    if (p.status) facts.push([t('status'), L(p.status)]);
    $('#case-facts').innerHTML = facts.map(([k, v]) => `<div><dt class="mono dim">${k}</dt><dd>${v}</dd></div>`).join('');
    $('#case-body').textContent = isArc ? '' : L(p.body);
    $('#case-media').innerHTML = (isArc ? (p.img ? [{ img: p.img, wide: 1 }] : []) : p.media).map(mediaHTML).join('');
    lastFocus = document.activeElement;
    caseEl.hidden = false; caseScroll.scrollTop = 0; document.body.classList.add('is-locked'); if (lenis) lenis.stop();
    if (hasGsap && !reduced) gsap.fromTo(caseScroll, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'expo.out' });
    $('#case-close').focus({ preventScroll: true });
  }
  function closeCase() {
    if (caseEl.hidden) return;
    const done = () => { caseEl.hidden = true; $('#case-media').innerHTML = ''; document.body.classList.remove('is-locked'); if (lenis) lenis.start(); if (lastFocus) lastFocus.focus({ preventScroll: true }); };
    if (hasGsap && !reduced) gsap.to(caseScroll, { y: 40, opacity: 0, duration: 0.35, ease: 'power2.in', onComplete: done }); else done();
  }
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-open]'); if (o) { openCase(o.dataset.open); return; }
    const r = e.target.closest('[data-row]'); if (r) openCase(r.dataset.row);
  });
  $('#case-close').addEventListener('click', closeCase);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCase(); });

  /* ---------------- scroll choreography: the wall is the one stage ---------------- */
  let inArchive = false;
  function initScroll() {
    if (!hasGsap || !window.ScrollTrigger) return;
    ScrollTrigger.getAll().forEach((s) => s.kill());
    gsap.to('#progress', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: true } });
    // persistent chapter indicator
    const chs = $$('[data-ch]'), chN = $('#ch-n'), chName = $('#ch-name');
    const setCh = (k) => { if (!chN) return; chN.textContent = String(k + 1).padStart(2, '0') + ' / ' + String(chs.length).padStart(2, '0'); chName.dataset.k = chs[k].dataset.ch; chName.textContent = t(chs[k].dataset.ch); };
    chs.forEach((sec, k) => ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: (st) => { if (st.isActive) setCh(k); } }));
    setCh(0);
    // what the wall shows follows the chapter
    const SEC = [
      ['#top', () => ({ id: 'face', kind: 'face' })],
      ['#say', () => ({ id: 'mark', kind: 'mark', cx: 0.74, size: 0.37 })],
      ['.wk', () => SCENE[FEATURED[wkIdx]]()],
      ['#archive', () => { inArchive = true; return { id: 'dim', kind: 'dim' }; }],
      ['#contact', () => ({ id: 'mark2', kind: 'mark', cx: 0.78, cy: 0.4, size: 0.3, gain: 0.6, cyTall: 0.76 })]
    ];
    SEC.forEach(([sel, fn]) => ScrollTrigger.create({ trigger: sel, start: 'top 60%', end: 'bottom 60%',
      onToggle: (st) => { if (sel === '#archive') inArchive = st.isActive; if (st.isActive && wall()) wall().scene(fn()); } }));
    // the paper chapters sit on top of the wall: stop drawing it there
    ScrollTrigger.create({ trigger: '#doing', endTrigger: '#about', start: 'top 92%', end: 'bottom 8%', onToggle: (st) => wall() && wall().hide(st.isActive) });
    // the work chapter: one project per stretch of scroll
    ScrollTrigger.create({ trigger: '.wk', start: 'top top', end: 'bottom bottom', onUpdate: (st) => { const i = Math.min(FEATURED.length - 1, Math.floor(st.progress * FEATURED.length)); if (i !== wkIdx) setWk(i, st.isActive); } });
    if (reduced) return;
    // hero departs
    gsap.to('.hero__name, .hero__im, .hero__row, .hero__tags', { yPercent: -40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 30%', scrub: true } });
    // the statement: each line rises into place
    gsap.from('.say__l', { yPercent: 105, duration: 1.1, stagger: 0.09, ease: 'expo.out', scrollTrigger: { trigger: '.say', start: 'top 62%', once: true } });
    gsap.from('.say__n', { opacity: 0, y: 16, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: '.say', start: 'top 40%', once: true } });
    // Code x Hardware: the two words slide in from opposite edges
    const xw = $('.xword');
    if (xw) {
      const dx = html.dir === 'rtl' ? -1 : 1, xst = () => ({ trigger: xw, start: 'top bottom', end: 'center 55%', scrub: true });
      gsap.fromTo($('.xword__a', xw), { xPercent: -80 * dx, opacity: 0 }, { xPercent: 0, opacity: 1, ease: 'none', scrollTrigger: xst() });
      gsap.fromTo($('.xword__b', xw), { xPercent: 80 * dx, opacity: 0 }, { xPercent: 0, opacity: 1, ease: 'none', scrollTrigger: xst() });
      gsap.fromTo($('.xword__x', xw), { rotate: -180, scale: 0.3 }, { rotate: 0, scale: 1, ease: 'none', scrollTrigger: xst() });
    }
    gsap.from('.row', { y: 16, opacity: 0, duration: 0.45, stagger: 0.035, ease: 'back.out(1.4)', scrollTrigger: { trigger: '#rows', start: 'top 80%', once: true } });
    gsap.from('.about__text > *', { y: 30, opacity: 0, duration: 1, stagger: 0.07, ease: 'expo.out', scrollTrigger: { trigger: '.about', start: 'top 60%', once: true } });
    gsap.from('.contact__title', { yPercent: 40, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.contact', start: 'top 75%', once: true } });
    $$('.sec-head .h2').forEach((h) => gsap.from(h, { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 85%', once: true } }));
  }

  /* ---------------- gate ---------------- */
  let gateDone = false;
  const gate = $('#gate'), choice = $('#gate-choice'), countEl = $('#gate-count'), barEl = $('#gate-bar');
  // PDF rule: the gate never blocks for more than ~1s; three.js loads on the first interaction
  const tasks = { fonts: false, paint: false };
  let target = 0, shown = 0, gl = performance.now();
  const recompute = () => { target = Object.values(tasks).filter(Boolean).length / 2; };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { tasks.fonts = true; recompute(); });
  setTimeout(() => { tasks.paint = true; recompute(); }, 250);
  setTimeout(() => { tasks.fonts = tasks.paint = true; recompute(); }, 700);
  const load3d = () => { if (window.__ZEED_LOAD3D) window.__ZEED_LOAD3D(); else addEventListener('zeed:load3d-ready', () => window.__ZEED_LOAD3D(), { once: true }); };
  ['pointermove', 'pointerdown', 'keydown', 'touchstart', 'wheel'].forEach((ev) => addEventListener(ev, load3d, { once: true, passive: true }));
  recompute();
  const gd = $('#gate-dots'), gctx = gd ? gd.getContext('2d') : null;
  const HX = Math.sqrt(3) / 2;
  const PC = [[0, 1], [0.537, 0.69], [-0.74, 0.36], [0.15, 0.30], [-HX, -0.40], [-HX, 0.5]];
  const PM = PC.map(([x, y]) => [-x, -y]);
  const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const DOTS = [];
  if (gctx) {
    const s = 7.2, cx = 120, cy = 132, R = 110;
    for (let row = -20; row <= 20; row++) for (let col = -20; col <= 20; col++) {
      const x = cx + col * s + (row % 2 ? s / 2 : 0), y = cy + row * s * 0.866;
      const nx = (x - cx) / R, ny = -(y - cy) / R;
      if (Math.hypot(nx, ny) > 1.15) continue;
      DOTS.push({ x, y, k: inPoly(nx, ny, PC) ? 1 : (inPoly(nx, ny, PM) ? 2 : 0), r: Math.random(), d: Math.hypot(nx, ny) });
    }
  }
  function drawDots(p, now) {
    if (!gctx) return;
    gctx.clearRect(0, 0, 240, 264);
    DOTS.forEach((d) => {
      const lit = d.k && d.r < p * 1.15 - (1 - d.d) * 0.08;
      const tw = 0.5 + 0.5 * Math.sin(now / 300 + d.r * 20);
      gctx.fillStyle = lit ? (d.k === 1 ? '#5AC5F1' : '#ED1C84') : `rgba(244,245,247,${(0.06 + 0.08 * tw * (1 - p)).toFixed(3)})`;
      gctx.beginPath(); gctx.arc(d.x, d.y, lit ? 2.3 : 1.2, 0, 6.283); gctx.fill();
    });
  }
  function tickGate(now) {
    if (gateDone) return;
    const dt = Math.min(0.25, (now - gl) / 1000); gl = now;
    shown += (target - shown) * Math.min(1, dt * 9);
    if (target >= 1 && shown > 0.97) shown = 1;
    countEl.textContent = String(Math.round(shown * 100)).padStart(2, '0');
    barEl.style.transform = `scaleX(${shown})`;
    drawDots(shown, now);
    if (shown >= 1 && !choice.classList.contains('is-ready')) {
      choice.classList.add('is-ready');
      load3d();                                   // the face loads while the visitor reads the gate
      if (hasGsap) gsap.from(choice.children, { y: 14, opacity: 0, duration: 0.8, stagger: 0.07, ease: 'expo.out' });
      $('#enter-sound').focus({ preventScroll: true });
    }
    requestAnimationFrame(tickGate);
  }
  requestAnimationFrame(tickGate);

  function enter(withSound) {
    if (gateDone) return; gateDone = true;
    load3d();
    if (withSound) play();
    document.body.classList.remove('is-locked');
    const finish = () => { gate.remove(); if (lenis) lenis.start(); ScrollTrigger && ScrollTrigger.refresh(); };
    if (!hasGsap || reduced) { gate.remove(); if (wall()) wall().start(); finish(); return; }
    const tl = gsap.timeline({ onComplete: finish });
    tl.to('.gate__inner', { opacity: 0, y: -20, duration: 0.5, ease: 'power2.in' })
      .to(gate, { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' }, 0.35)
      .add(() => wall() && wall().start(), 0.6)
      .from('.hero__name .line > span', { yPercent: 110, duration: 1.2, stagger: 0.1, ease: 'expo.out' }, 1.9)
      .from('.hero__im, .hero__row, .hero__tags, .header', { opacity: 0, y: 14, duration: 0.45, stagger: 0.035, ease: 'back.out(1.4)' }, 2.1);
  }
  $('#enter-sound').addEventListener('click', () => enter(true));
  $('#enter-silent').addEventListener('click', () => enter(false));
  $$('[data-set-lang]').forEach((b) => b.addEventListener('click', () => applyLanguage(b.dataset.setLang)));

  $('#lang-btn').addEventListener('click', () => {
    const next = lang === 'ar' ? 'en' : 'ar';
    const swap = () => { applyLanguage(next); initScroll(); initLabels(); if (ScrollTrigger) ScrollTrigger.refresh(); };
    if (!hasGsap || reduced) return swap();
    gsap.timeline().to('#curtain', { scaleY: 1, transformOrigin: 'bottom', duration: 0.55, ease: 'expo.inOut' })
      .add(swap).to('#curtain', { scaleY: 0, transformOrigin: 'top', duration: 0.7, ease: 'expo.inOut' }, '+=0.1');
  });


  /* ---------------- text scramble (fojcik / carter / aonnoy) ---------------- */
  const GLYPHS = '!<>-_/[]{}=+*^?#01ZD';
  function scramble(el) {
    if (lang === 'ar' || reduced || el._scr) return;
    const key = el.getAttribute('data-i18n'); const text = (key && t(key)) || el.textContent;
    if (!text.trim()) return;
    el._scr = true; let f = 0; const total = 16;
    const step = () => {
      f++; const p = f / total;
      el.textContent = Array.from(text).map((ch, i) => (ch === ' ' || i / text.length < p) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]).join('');
      if (f < total) requestAnimationFrame(step); else { el.textContent = (key && t(key)) || text; el._scr = false; }
    };
    step();
  }
  document.addEventListener('pointerover', (e) => {
    const host = e.target.closest('.nav a, .btn, .pill'); if (!host) return;
    const el = host.matches('[data-i18n]') ? host : host.querySelector('[data-i18n]'); if (el) scramble(el);
  });
  function initLabels() {
    if (!hasGsap || !window.ScrollTrigger) return;
    $$('.sec-head > .mono[data-i18n], .about__text > .mono[data-i18n], .contact .wrap > .mono[data-i18n]').forEach((el) => ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => scramble(el) }));
    $$('[data-count-to]').forEach((el) => {
      const to = Number(el.dataset.countTo), pad = Number(el.dataset.pad || 0), suf = el.dataset.suffix || '';
      const fmt = (v) => String(Math.round(v)).padStart(pad, '0') + suf;
      if (reduced) { el.textContent = fmt(to); return; }
      el.textContent = fmt(0); const o = { v: 0 };
      ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.to(o, { v: to, duration: 1.8, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(o.v); } }) });
    });
    // the hero screen curves away as you leave (fojcik)
  }

  /* ---------------- viewport frame: live coordinates + timecode (diegogomes) ---------------- */
  const xyEl = $('#xy'), tcEl = $('#tc'); let lastTc = 0; const t0 = performance.now();
  function tickFrame(now) {
    if (now - lastTc < 40) return; lastTc = now;
    if (xyEl) xyEl.innerHTML = `X ${String(Math.round(pointer.x)).padStart(4, '0')} &nbsp;Y ${String(Math.round(pointer.y + scroll.y)).padStart(4, '0')}`;
    const s2 = (now - t0) / 1000, f = Math.floor((s2 % 1) * 24);
    if (tcEl) tcEl.textContent = [Math.floor(s2 / 3600), Math.floor(s2 / 60) % 60, Math.floor(s2) % 60, f].map((n) => String(n).padStart(2, '0')).join(':');
  }

  /* ---------------- main loop ---------------- */
  const bars = $$('.bars');
  function loop(now) {
    tickCursor(); tickFrame(now);
    const lv = playing ? envAt(audio.currentTime) * (0.8 + 0.2 * Math.abs(Math.sin(audio.currentTime * Math.PI))) : 0;
    bars.forEach((b) => b.style.setProperty('--lvl', lv.toFixed(2)));
    requestAnimationFrame(loop);
  }

  /* ---------------- accessibility panel (apekon) ---------------- */
  const a11yBtn = $('#a11y-btn'), a11yP = $('#a11y-panel');
  addEventListener('scroll', () => { if (!lenis) scroll.y = window.scrollY; }, { passive: true });
  function applyA11y(initial) {
    ['motion', 'big', 'contrast', 'links'].forEach((k) => html.classList.toggle('a11y-' + k, !!A11Y[k]));
    if (wall()) wall().paused = !!A11Y.face;
    $$('[data-a11y]').forEach((inp) => { inp.checked = !!A11Y[inp.dataset.a11y]; });
    const r = mqReduce.matches || !!A11Y.motion;
    if (initial || r === reduced) { if (!initial && window.ScrollTrigger) ScrollTrigger.refresh(); return; }
    reduced = r;
    if (reduced && lenis) { lenis.destroy(); lenis = null; window.ZEED.lenis = null; scroll.y = window.scrollY; }
    if (hasGsap && window.ScrollTrigger) {
      ScrollTrigger.getAll().forEach((st) => { if (st.animation) { st.animation.progress(1); st.animation.kill(); } st.kill(); });
      gsap.set('.say__l, .say__n, .row, .about__text > *, .contact__title, .sec-head .h2, .hero__name, .hero__im, .hero__row, .hero__tags, .xword span', { clearProps: 'transform,opacity,clipPath' });
      initScroll(); initLabels(); ScrollTrigger.refresh();
    }
  }
  const saveA11y = () => { try { localStorage.setItem('zeed-a11y', JSON.stringify(A11Y)); } catch (e) { /* no storage */ } };
  const setPanel = (open) => { a11yP.hidden = !open; a11yBtn.setAttribute('aria-expanded', String(open)); if (open) { const first = $('input', a11yP); if (first) first.focus({ preventScroll: true }); } };
  if (a11yBtn && a11yP) {
    a11yBtn.addEventListener('click', (e) => { e.stopPropagation(); setPanel(a11yP.hidden); });
    a11yP.addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('click', () => { if (!a11yP.hidden) setPanel(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !a11yP.hidden) { setPanel(false); a11yBtn.focus(); } });
    $$('[data-a11y]', a11yP).forEach((inp) => inp.addEventListener('change', () => { A11Y[inp.dataset.a11y] = inp.checked; saveA11y(); applyA11y(false); }));
    $('#a11y-reset').addEventListener('click', () => { Object.keys(A11Y).forEach((k) => delete A11Y[k]); saveA11y(); applyA11y(false); });
  }

  /* ---------------- boot ---------------- */
  addEventListener('zeed:wall-failed', () => html.classList.add('no-wall'));
  applyLanguage(lang);
  applyA11y(true);
  if (wall()) wall().scene({ id: 'face', kind: 'face' });
  initScroll();
  initLabels();
  requestAnimationFrame(loop);
  addEventListener('load', () => window.ScrollTrigger && ScrollTrigger.refresh());
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => window.ScrollTrigger && ScrollTrigger.refresh(), 250); });
})();

