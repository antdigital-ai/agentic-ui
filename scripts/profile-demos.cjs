// Run after pnpm docs:build. Use one worker for comparisons and more for triage.
// node scripts/profile-demos.cjs 'max-chart|loading-index' > measurements.jsonl
// startup = main thread task time through warmup, not wall time or LCP.
// fps samples requestAnimationFrame during a scroll (or idle when range=0).
const { chromium } = require('@playwright/test');
const fs = require('node:fs'),
  path = require('node:path'),
  http = require('node:http');
const root = path.resolve(process.env.DOC_BUILD || 'doc_build');
const server = http.createServer((req, res) => {
  let p = path.resolve(
    root,
    '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname),
  );
  if (p !== root && !p.startsWith(root + path.sep)) {
    res.writeHead(403);
    res.end();
    return;
  }
  if (p !== root && fs.existsSync(p + '.html')) p += '.html';
  if (fs.existsSync(p) && fs.statSync(p).isDirectory())
    p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.setHeader(
    'Content-Type',
    {
      '.html': 'text/html; charset=utf-8',
      '.js': 'text/javascript',
      '.css': 'text/css',
      '.png': 'image/png',
      '.svg': 'image/svg+xml',
      '.woff2': 'font/woff2',
    }[path.extname(p)] || 'application/octet-stream',
  );
  fs.createReadStream(p).pipe(res);
});
// Pin a local port when the OS ephemeral range includes browser-blocked ports.
server.listen(Number(process.env.PROFILE_PORT || 0), '127.0.0.1', async () => {
  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      args: [
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
        '--no-proxy-server',
      ],
    });
    const url = 'http://127.0.0.1:' + server.address().port;
    const demos = fs
      .readdirSync(path.join(root, '~demos'))
      .filter((n) => n.endsWith('.html'))
      .map((n) => n.slice(0, -5));
    const filter = new RegExp(process.argv[2] || '.', 'i');
    const names = ['home', ...demos].filter((n) => filter.test(n));
    if (!names.length) throw Error('No demos matched');
    let next = 0;
    await Promise.all(
      Array.from({ length: Number(process.env.WORKERS || 1) }, async () => {
        while (next < names.length) {
          const name = names[next++],
            errors = [];
          const page = await browser.newPage({
            viewport: { width: 1024, height: 760 },
            locale: 'zh-CN',
          });
          try {
            page.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
            const session = await page.context().newCDPSession(page);
            await session.send('Performance.enable');
            async function metrics() {
              return Object.fromEntries(
                (await session.send('Performance.getMetrics')).metrics.map(
                  (m) => [m.name, m.value],
                ),
              );
            }
            await page.goto(url + (name === 'home' ? '/' : '/~demos/' + name), {
              waitUntil: 'domcontentloaded',
            });
            await page.waitForFunction(
              () =>
                !!document.querySelector(
                  '#__rspress_root > *, #root > *, main, [class*=ant-], button, canvas, svg',
                ),
              null,
              { timeout: 30000 },
            );
            await page.waitForTimeout(850);
            const a = await metrics();
            const frames = await page.evaluate(async () => {
              const el = [
                document.scrollingElement,
                ...document.querySelectorAll('div,main,section,article'),
              ]
                .filter(
                  (e) =>
                    e.clientHeight >= 140 &&
                    e.scrollHeight > e.clientHeight + 20 &&
                    (e === document.scrollingElement ||
                      /auto|scroll/.test(getComputedStyle(e).overflowY)),
                )
                .sort((a, b) => b.scrollHeight - a.scrollHeight)[0];
              const range = el
                ? Math.min(el.scrollHeight - el.clientHeight, 1600)
                : 0;
              const gaps = [];
              let start, prev;
              await new Promise((resolve) => {
                function tick(t) {
                  start ??= t;
                  if (prev) gaps.push(t - prev);
                  prev = t;
                  const progress = Math.min(1, (t - start) / 1200);
                  if (el) el.scrollTop = range * Math.sin(Math.PI * progress);
                  if (progress === 1) resolve();
                  else requestAnimationFrame(tick);
                }
                requestAnimationFrame(tick);
              });
              gaps.sort((a, b) => a - b);
              return {
                fps: Math.round((1000 * gaps.length) / (prev - start)),
                p95: Math.round(gaps[Math.ceil(gaps.length * 0.95) - 1]),
                slow: gaps.filter((d) => d > 34).length,
                range,
                animations: document.getAnimations().length,
                canvas: document.querySelectorAll('canvas').length,
                dom: document.getElementsByTagName('*').length,
              };
            });
            const b = await metrics();
            console.log(
              JSON.stringify({
                name,
                ...frames,
                startup: Math.round(a.TaskDuration * 1000),
                task: Math.round((b.TaskDuration - a.TaskDuration) * 1000),
                script: Math.round(
                  (b.ScriptDuration - a.ScriptDuration) * 1000,
                ),
                layout: b.LayoutCount - a.LayoutCount,
                styles: b.RecalcStyleCount - a.RecalcStyleCount,
                errors,
              }),
            );
          } catch (e) {
            console.log(JSON.stringify({ name, errors: [e.message] }));
            process.exitCode = 1;
          } finally {
            await page.close();
          }
        }
      }),
    );
  } finally {
    await browser?.close();
    server.closeAllConnections();
    server.close();
  }
});
