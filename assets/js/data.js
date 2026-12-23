/* Projects: copy written from each project's own README and source. */
window.ZEED_DATA = (function () {
  const W = 'assets/work/';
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
  return { PROJECTS, ARCHIVE };
})();
