// Vitesse à l'écran, réseau lent (150 ms) : squelette immédiat, ×10 deux par deux avec réponses perdues, enchère sans requêtes en double (Playwright, hors de all.mjs).
import './api.mjs';
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import path from 'node:path';
const require = createRequire('/opt/node22/lib/node_modules/'); const { chromium } = require('playwright');
const { call, settle, DB, worker, env, ctx, ok, done, J } = globalThis.__T;
const PUB = new URL('../../cloudflare/public/', import.meta.url).pathname;
const A = (await call(null, 'POST', '/api/register', { name: 'Clodo033', password: 'secret1' }))[1].token, B = (await call(null, 'POST', '/api/register', { name: 'Bob', password: 'secret2' }))[1].token;
await DB.prepare("UPDATE users SET is_admin = 1 WHERE name = 'Clodo033'").run(); await DB.prepare('UPDATE users SET pack_stock = 30').run();
const reqs = []; let lose = 0, live = 0, maxLive = 0;
const srv = http.createServer(async (q, res) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname.startsWith('/api/')) {
    const chunks = []; for await (const c of q) chunks.push(c);
    reqs.push(q.method + ' ' + u.pathname + u.search); const op = u.pathname === '/api/packs/open'; if (op) maxLive = Math.max(maxLive, ++live);
    await new Promise(r => setTimeout(r, 150));
    const rr = await worker.fetch(new Request('http://x' + q.url, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : Buffer.concat(chunks) }), env, ctx);
    if (op) live--; if (op && lose > 0 && lose-- % 2 === 0) return res.destroy();   // réponse perdue APRÈS l'ouverture
    res.writeHead(rr.status, { 'content-type': 'application/json' }); return res.end(await rr.text());
  }
  let p = path.join(PUB, u.pathname); if (p.endsWith('/')) p += 'index.html'; if (!existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' }[path.extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8767);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
const mk = async (w, h, tk) => { const c = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); await c.addInitScript(tok => { localStorage.setItem('wm_token', tok); localStorage.setItem('wm_news_feed', '1'); localStorage.setItem('wm_news_nui', '1'); localStorage.setItem('wm_news_collectif', '1'); localStorage.setItem('wm_news_photo', '1'); if (localStorage.getItem('wm_nui_off') === null) localStorage.setItem('wm_nui_off', '1'); localStorage.setItem('wm_push_ask', '1'); if (!localStorage.getItem('wm_seen_ver')) localStorage.setItem('wm_seen_ver', '99'); window.WebSocket = class { constructor() { this.readyState = 1; setTimeout(() => this.onopen?.(), 0); } send() {} close() {} }; }, tk); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('http://localhost:8767/'); await p.waitForSelector('#app:not([hidden])', { timeout: 15000 }); await p.waitForTimeout(900); return p; };
const SHT = '/tmp/claude-0/-home-user-Redoublement-6000/37801998-3ced-5dcb-85ba-95e236d12c04/scratchpad/';

const errs = [], p = await mk(390, 844, B); p.on('pageerror', e => errs.push(e.message));
const st = async () => (await DB.prepare("SELECT pack_stock s, packs_opened o, (SELECT COALESCE(SUM(qty), 0) FROM inventory WHERE user_id = users.id) q FROM users WHERE name = 'Bob'").all()).results[0];
await p.waitForFunction(() => typeof me !== 'undefined' && me?.name && document.querySelector('#view')?.children.length, null, { timeout: 15000 }); await p.waitForTimeout(1500);
await p.evaluate(() => { const m = document.querySelector('#modal'); m.hidden = true; m.innerHTML = ''; });
// 1. changement de page : le squelette apparaît tout de suite ; page sans requête : aucun squelette
const t = await p.evaluate(async () => { gcache.clear(); let sk = 0; const t0 = performance.now(), mo = new MutationObserver(() => { if (!sk && document.querySelector('.skel')) sk = performance.now() - t0; }); mo.observe(document.querySelector('#view'), { childList: true }); tab = 'coll'; await render(); const a = sk, end = performance.now() - t0; sk = 0; tab = 'jouer'; await render(); mo.disconnect(); return { a, end, b: sk, left: !!document.querySelector('.skel') }; });
ok('le clic se voit tout de suite (squelette en moins de 80 ms, avant les données)', t.a > 0 && t.a < 80 && t.end > 120, J(t)); ok('page sans requête : pas de clignotement', t.b === 0 && !t.left, J(t));
// 2. ×10 avec trois réponses perdues
lose = 6; const b0 = await st(); await p.evaluate(() => { window.__n = null; const old = playTen; playTen = async s => { window.__n = (await s).map(c => c.length); return null; }; tenFlow('/packs/open', {}, () => ({ ok: false, label: 'x' })).finally(() => { playTen = old; }); return true; });
await p.waitForFunction(() => window.__n, null, { timeout: 30000 }); await settle(); const n = await p.evaluate(() => window.__n), b1 = await st();
ok('×10 : 10 paquets de 10 cartes malgré les réponses perdues', n.length === 10 && n.every(x => x === 10), J(n));
ok('×10 : exactement 10 paquets consommés (aucun en double)', +b1.o === +b0.o + 10 && +b1.q === +b0.q + 100 && +b1.s === +b0.s - 10, J([b0, b1]));
ok('jamais plus de deux ouvertures à la fois', maxLive === 2, maxLive); lose = 0;
// 3. plus assez de paquets : on montre ceux qui sont ouverts
await DB.prepare("UPDATE users SET pack_stock = 3, pack_ts = ? WHERE name = 'Bob'").bind(Date.now()).run();
await p.evaluate(() => { window.__n = null; const old = playTen; playTen = async s => { window.__n = (await s).length; return null; }; tenFlow('/packs/open', {}, () => ({ ok: false, label: 'x' })).finally(() => { playTen = old; }); return true; });
await p.waitForFunction(() => window.__n, null, { timeout: 15000 }); ok('3 paquets en stock : 3 ouverts, pas d\'erreur', await p.evaluate(() => window.__n) === 3);
// 4. enchère : peu de requêtes, écran à jour
await settle(); const c = (await DB.prepare("SELECT card_id FROM inventory WHERE user_id = (SELECT id FROM users WHERE name = 'Bob') LIMIT 1").all()).results[0].card_id;
await DB.prepare("UPDATE users SET coins = 1000").run(); await DB.prepare("INSERT INTO auctions (seller_id, card_id, start_price, bid, ends_at, status) SELECT id, ?, 5, 0, ?, 'open' FROM users WHERE name = 'Clodo033'").bind(c, Date.now() + 3600000).run().catch(e => console.log(e.message));
const id = (await DB.prepare('SELECT MAX(id) i FROM auctions').all()).results[0].i;
await p.evaluate(async i => { gcache.clear(); tab = 'market'; await render(); await lotSheet(i); }, +id); await p.waitForTimeout(600); reqs.length = 0;
await p.click('#bid-ok'); await p.waitForTimeout(2500); const bid = +(await DB.prepare('SELECT bid FROM auctions WHERE id = ?').bind(id).all()).results[0].bid;
console.log('   ', reqs.length, J(reqs)); ok('enchère placée et affichée', bid >= 5 && (await p.textContent('#modal')).includes('(toi)'), bid); ok('enchère : 8 requêtes au plus', reqs.length <= 8, reqs.length);
ok('aucune erreur JS', errs.length === 0, J(errs));
await browser.close(); srv.close(); done(); process.exit(process.exitCode || 0);
