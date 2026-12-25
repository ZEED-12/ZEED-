// يصور الإطارات: node render.js  -> out/*.png و out/scoreboard-demo.mp4
const { chromium } = require('playwright');
const { execFileSync, spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const out = path.join(__dirname, 'out'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + path.join(__dirname, 'scoreboard.html') + '#render');
  await p.evaluate(() => document.fonts.ready);
  const still = async (name, t, s) => { await p.evaluate(([t, s]) => seek(t, s), [t, s]); await p.screenshot({ path: path.join(out, name) }); };
  await p.evaluate(() => { seek(0, { intro: -5, goals: [] }); });
  await p.screenshot({ path: path.join(out, '1-main-36-00.png') });
  await still('2-goal-nassr.png', 5.6, { intro: -5, goals: [{ team: 'n', at: 4 }] });
  await still('3-goal-hilal.png', 11.1, { intro: -5, goals: [{ team: 'n', at: 4 }, { team: 'h', at: 9.5 }] });
  await still('4-intro.png', .45, { intro: 0, goals: [] });
  const fps = 30, secs = 14, demo = { intro: 0, goals: [{ team: 'n', at: 4 }, { team: 'h', at: 9 }] };
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(out, 'scoreboard-demo.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < fps * secs; f++) {
    await p.evaluate(([t, s]) => seek(t, s), [f / fps, demo]);
    const png = await p.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  await b.close();
})();
