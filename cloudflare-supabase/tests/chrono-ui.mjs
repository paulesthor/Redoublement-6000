// Chrono côté téléphone : ouverture des onglets et ×10 mesurés pour Clodo033 seulement (Playwright, hors de all.mjs).
import './api.mjs';
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import path from 'node:path';
const require = createRequire('/opt/node22/lib/node_modules/'); const { chromium } = require('playwright');
const { call, settle, DB, worker, env, ctx, ok, done, J } = globalThis.__T;
const PUB = new URL('../../cloudflare/public/', import.meta.url).pathname;
const A = (await call(null, 'POST', '/api/register', { name: 'Clodo033', password: 'secret1' }))[1].token, B = (await call(null, 'POST', '/api/register', { name: 'Bob', password: 'secret2' }))[1].token;
await DB.prepare("UPDATE users SET is_admin = 1 WHERE name = 'Clodo033'").run(); await DB.prepare('UPDATE users SET pack_stock = 30').run();
const srv = http.createServer(async (q, res) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname.startsWith('/api/')) {
    const chunks = []; for await (const c of q) chunks.push(c);
    const rr = await worker.fetch(new Request('http://x' + q.url, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : Buffer.concat(chunks) }), env, ctx);
    res.writeHead(rr.status, { 'content-type': 'application/json' }); return res.end(await rr.text());
  }
  let p = path.join(PUB, u.pathname); if (p.endsWith('/')) p += 'index.html'; if (!existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' }[path.extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8767);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
const mk = async (w, h, tk) => { const c = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); await c.addInitScript(tok => { localStorage.setItem('wm_token', tok); localStorage.setItem('wm_news_feed', '1'); localStorage.setItem('wm_news_nui', '1'); localStorage.setItem('wm_news_collectif', '1'); localStorage.setItem('wm_news_photo', '1'); if (localStorage.getItem('wm_nui_off') === null) localStorage.setItem('wm_nui_off', '1'); localStorage.setItem('wm_push_ask', '1'); if (!localStorage.getItem('wm_seen_ver')) localStorage.setItem('wm_seen_ver', '99'); window.WebSocket = class { constructor() { this.readyState = 1; setTimeout(() => this.onopen?.(), 0); } send() {} close() {} }; }, tk); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('http://localhost:8767/'); await p.waitForSelector('#app:not([hidden])', { timeout: 15000 }); await p.waitForTimeout(900); return p; };
const SHT = '/tmp/claude-0/-home-user-Redoublement-6000/37801998-3ced-5dcb-85ba-95e236d12c04/scratchpad/';

const errs = [];
for (const [who, tk] of [['Clodo033', A], ['Bob', B]]) {
  const p = await mk(390, 844, tk); p.on('pageerror', e => errs.push(e.message));
  await call(tk, 'POST', '/api/packs/open', {});
  await p.waitForFunction(() => typeof me !== 'undefined' && me?.name, null, { timeout: 15000 });
  await p.evaluate(() => { const m = document.querySelector('#modal'); m.hidden = true; m.innerHTML = ''; });
  await p.evaluate(async () => { gcache.clear(); tab = 'coll'; await render(); });                        // écran dessiné sans clic
  for (const sel of ['[data-nugo="album"]', '#view .card']) { await p.locator(sel).first().click({ timeout: 5000 }); await p.waitForTimeout(1800); }   // page suivante, puis fiche d'une carte
  await p.evaluate(() => { const m = document.querySelector('#modal'); m.hidden = true; m.innerHTML = ''; });
  await p.evaluate(() => { tenFlow('/packs/open', {}, () => ({ ok: false, label: 'x' })); return true; });
  await p.waitForTimeout(9000); await settle(); await p.close();
  const rows = (await DB.prepare("SELECT route, detail FROM logs WHERE usr = ? AND route LIKE 'chrono%'").bind(who).all()).results;
const all = rows.map(x => x.detail).join('\n');
  if (who === 'Clodo033') { console.log(all.replaceAll(' ‖ ', '\n    ')); ok('écran dessiné sans clic mesuré', /écran coll : \d+ ms/.test(all)); ok('clic vers une autre page mesuré', /coll→album : réaction \d+ ms · affiché \d+ ms/.test(all)); ok('clic sur une carte mesuré', /» album : réaction \d+ ms · affiché \d+ ms/.test(all)); ok('×10 mesuré, paquet par paquet', rows.some(x => x.route === 'chrono x10' && /10 paquets/.test(x.detail))); }
  else ok('rien pour un autre joueur', rows.length === 0, rows.length);
}
ok('aucune erreur JS', errs.length === 0, J(errs));
await browser.close(); srv.close(); done(); process.exit(process.exitCode || 0);
