// Audit de mise en page : débordements et textes coupés, avec et sans l'habillage URSS, sur plusieurs tailles d'écran (Playwright, hors de all.mjs).
import './api.mjs';
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import path from 'node:path';
const require = createRequire('/opt/node22/lib/node_modules/'); const { chromium } = require('playwright');
const { call, settle, DB, worker, env, ctx, ok, done, J } = globalThis.__T;
const PUB = new URL('../../cloudflare/public/', import.meta.url).pathname;
let [s, r] = await call(null, 'POST', '/api/register', { name: 'Alice', password: 'secret1' }); const A = r.token;
[s, r] = await call(null, 'POST', '/api/register', { name: 'Bob', password: 'secret2' }); const B = r.token;
await DB.prepare('UPDATE users SET is_admin = 1 WHERE name = ?').bind('Alice').run();
await call(B, 'POST', '/api/dm/1', { body: 'coucou' }); await settle();
for (let i = 0; i < 4; i++) { await call(A, 'POST', '/api/packs/open', {}); await call(B, 'POST', '/api/packs/open', {}); }
await call(A, 'GET', '/api/auctions'); await call(B, 'GET', '/api/auctions'); await call(A, 'GET', '/api/inconnue'); await call(null, 'POST', '/api/login', { name: 'Bob', password: 'faux' }); await settle();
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
const mk = async (w, h) => { const c = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); await c.addInitScript(tok => { localStorage.setItem('wm_token', tok); localStorage.setItem('wm_news_feed', '1'); localStorage.setItem('wm_news_nui', '1'); localStorage.setItem('wm_news_collectif', '1'); localStorage.setItem('wm_news_photo', '1'); if (localStorage.getItem('wm_nui_off') === null) localStorage.setItem('wm_nui_off', '1'); localStorage.setItem('wm_push_ask', '1'); if (!localStorage.getItem('wm_seen_ver')) localStorage.setItem('wm_seen_ver', '99'); window.WebSocket = class { constructor() { this.readyState = 1; setTimeout(() => this.onopen?.(), 0); } send() {} close() {} }; }, A); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('http://localhost:8767/'); await p.waitForSelector('#app:not([hidden])', { timeout: 15000 }); await p.waitForTimeout(900); return p; };
// Thèmes gagnés : le choix du joueur n'est jamais écrasé par l'événement, les textes suivent le thème, les cadres s'affichent. Captures dans le dossier de travail.
const SHT = process.env.SHOTS || '/tmp/claude-0/-home-user-Redoublement-6000/37801998-3ced-5dcb-85ba-95e236d12c04/scratchpad/themes/';
await import('node:fs').then(f => f.mkdirSync(SHT, { recursive: true }));
const mkT = async (token, init = {}) => { const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' }); await c.addInitScript(([tok, kv]) => { if (!sessionStorage.getItem('__init')) { sessionStorage.setItem('__init', '1'); for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v); } localStorage.setItem('wm_token', tok); localStorage.setItem('wm_news_feed', '1'); localStorage.setItem('wm_news_nui', '1'); localStorage.setItem('wm_news_collectif', '1'); localStorage.setItem('wm_news_photo', '1'); if (localStorage.getItem('wm_nui_off') === null) localStorage.setItem('wm_nui_off', '1'); localStorage.setItem('wm_push_ask', '1'); localStorage.setItem('wm_sound', '0'); localStorage.setItem('wm_seen_ver', '99'); window.WebSocket = class { constructor() { this.readyState = 1; setTimeout(() => this.onopen?.(), 0); } send() {} close() {} }; }, [token, init]); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('http://localhost:8767/'); await p.waitForSelector('#app:not([hidden])', { timeout: 15000 }); await p.waitForTimeout(1500); await p.evaluate(() => { const m = document.querySelector('#modal'); m.hidden = true; m.innerHTML = ''; }); return p; };
await DB.prepare("UPDATE users SET coins = 2000 WHERE name = 'Bob'").run();
await call(B, 'POST', '/api/daily/claim', {}); await call(A, 'POST', '/api/daily/claim', {});
await call(A, 'POST', '/api/commu/set', { on: true, scope: 'all' }); await call(B, 'POST', '/api/commu/join', {});
const bobId = +(await DB.prepare("SELECT id FROM users WHERE name = 'Bob'").all()).results[0].id;
await DB.prepare("UPDATE plan_progress SET perks = ? WHERE user_id = ?").bind(JSON.stringify(['theme_urss', 'theme_siberie', 'theme_or', 'frame_star', 'frame_hammer', 'frame_gold', 'gold_outline']), bobId).run();
const th = p => p.evaluate(() => document.documentElement.dataset.theme);

const mkU = async n => { await call(null, 'POST', '/api/register', { name: n, password: 'secret1' }); const [, l] = await call(null, 'POST', '/api/login', { name: n, password: 'secret1' }); await call(l.token, 'POST', '/api/daily/claim', {}); return l.token; };
const T = { Bob: B }, names = ['Carole', 'Dimitri', 'Eva'];
for (const n of names) T[n] = await mkU(n);
await DB.prepare("UPDATE users SET coins = 1000 WHERE name IN ('Carole','Dimitri','Eva')").run();
for (const n of names) await call(T[n], 'POST', '/api/commu/join', {});
const uid = async n => +(await DB.prepare("SELECT id FROM users WHERE name = ?").bind(n).all()).results[0].id;
const setp = async (n, earned, ts, claimed, perks) => DB.prepare("UPDATE plan_progress SET earned = ?, earn_ts = ?, claimed = ?, perks = ? WHERE user_id = ?").bind(earned, ts, JSON.stringify(claimed), JSON.stringify(perks), await uid(n)).run();
await setp('Bob', 5100, 1, [1,2,3,4,5,6,7,8,9,10,11,12], ['souvenir_1','frame_star','anim_urss','theme_urss','frame_hammer','theme_siberie','frame_gold','souvenir_2','theme_or']);
await setp('Carole', 3300, 2, [1,2,3,4,5,6,7,8], ['souvenir_1','frame_star','anim_urss','theme_urss','frame_hammer']);
await setp('Dimitri', 700, 3, [1,2], ['souvenir_1']);
await setp('Eva', 0, 4, [], []);
await DB.prepare("INSERT INTO settings (key, value) VALUES ('commu_pot', '1200') ON CONFLICT (key) DO UPDATE SET value = excluded.value").run();
const [fs, fr] = await call(A, 'POST', '/api/commu/finish', {}); ok('clôture (manuelle ici, pour la capture)', fs === 200 && fr.winner?.name === 'Bob', J(fr).slice(0, 120));
for (const n of ['Bob', 'Carole', 'Dimitri', 'Eva']) {
  const p = await mkT(T[n], { wm_ussr_ui: '1' });
  await p.evaluate(async () => { await loadCommu(true); }); await p.waitForSelector('#fe-go', { timeout: 8000 });
  ok(`${n} : l'écran de fin s'affiche tout seul`, !!(await p.$('.fe')));
  if (n === 'Bob') await p.screenshot({ path: SHT + 'fin-1-verdict.png' });
  await p.click('#fe-go'); await p.waitForSelector('#fe-c:not([hidden])', { timeout: 6000 }); await p.waitForTimeout(500);
  if (n === 'Bob') await p.screenshot({ path: SHT + 'fin-2-podium.png' });
  await p.click('#fe-next'); await p.waitForTimeout(500);
  await p.screenshot({ path: SHT + `fin-3-bilan-${n.toLowerCase()}.png` });
  const txt = await p.textContent('#fe-d');
  ok(`${n} : bilan personnalisé`, n === 'Bob' ? /Douze paliers/.test(txt) && /Staline, c'est toi/.test(txt) : n === 'Carole' ? /8 paliers/.test(txt) && /podium/.test(txt) : n === 'Dimitri' ? /2 paliers/.test(txt) : /Zéro palier/.test(txt), txt.slice(0, 160));
  await p.click('#fe-end'); await p.waitForTimeout(800);
  ok(`${n} : retour au jeu normal (plus de thème rouge)`, await p.evaluate(() => !document.body.classList.contains('ussr-ui') && document.documentElement.dataset.theme !== 'urss'));
  await p.reload(); await p.waitForSelector('#app:not([hidden])'); await p.waitForTimeout(1800);
  ok(`${n} : l'écran n'est montré qu'une fois`, !(await p.$('.fe')));
  ok(`${n} : aucune erreur JS`, p.errs.length === 0, J(p.errs));
  await p.context().close();
}
process.exit(0);
