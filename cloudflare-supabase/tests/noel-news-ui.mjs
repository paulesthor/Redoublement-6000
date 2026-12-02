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
    res.writeHead(rr.status, { 'content-type': rr.headers.get('content-type') || 'application/json' }); return res.end(Buffer.from(await rr.arrayBuffer()));
  }
  let p = path.join(PUB, u.pathname); if (p.endsWith('/')) p += 'index.html'; if (!existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' }[path.extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(8767);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
const mk = async (w, h) => { const c = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); await c.addInitScript(tok => { localStorage.setItem('wm_token', tok); localStorage.setItem('wm_news_feed', '1'); localStorage.setItem('wm_news_nui', '1'); if (localStorage.getItem('wm_nui_off') === null) localStorage.setItem('wm_nui_off', '1'); localStorage.setItem('wm_push_ask', '1'); if (!localStorage.getItem('wm_seen_ver')) localStorage.setItem('wm_seen_ver', '99'); window.WebSocket = class { constructor() { this.readyState = 1; setTimeout(() => this.onopen?.(), 0); } send() {} close() {} }; }, A); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('http://localhost:8767/'); await p.waitForSelector('#app:not([hidden])', { timeout: 15000 }); await p.waitForTimeout(900); return p; };
// Thèmes gagnés : le choix du joueur n'est jamais écrasé par l'événement, les textes suivent le thème, les cadres s'affichent. Captures dans le dossier de travail.
const SHT = process.env.SHOTS || '/tmp/claude-0/-home-user-Redoublement-6000/37801998-3ced-5dcb-85ba-95e236d12c04/scratchpad/themes/';
await import('node:fs').then(f => f.mkdirSync(SHT, { recursive: true }));
const mkT = async (token, init = {}) => { const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' }); await c.addInitScript(([tok, kv]) => { if (!sessionStorage.getItem('__init')) { sessionStorage.setItem('__init', '1'); for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v); } localStorage.setItem('wm_token', tok); localStorage.setItem('wm_news_feed', '1'); localStorage.setItem('wm_news_nui', '1'); if (localStorage.getItem('wm_nui_off') === null) localStorage.setItem('wm_nui_off', '1'); localStorage.setItem('wm_push_ask', '1'); localStorage.setItem('wm_sound', '0'); localStorage.setItem('wm_seen_ver', '99'); window.WebSocket = class { constructor() { this.readyState = 1; setTimeout(() => this.onopen?.(), 0); } send() {} close() {} }; }, [token, init]); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('http://localhost:8767/'); await p.waitForSelector('#app:not([hidden])', { timeout: 15000 }); await p.waitForTimeout(1500); await p.evaluate(() => { const m = document.querySelector('#modal'); m.hidden = true; m.innerHTML = ''; }); return p; };
await DB.prepare("UPDATE users SET coins = 2000 WHERE name = 'Bob'").run();
await call(B, 'POST', '/api/daily/claim', {}); await call(A, 'POST', '/api/daily/claim', {});
await call(A, 'POST', '/api/commu/set', { on: true, scope: 'all' }); await call(B, 'POST', '/api/commu/join', {});
const bobId = +(await DB.prepare("SELECT id FROM users WHERE name = 'Bob'").all()).results[0].id;
await DB.prepare("UPDATE plan_progress SET perks = ? WHERE user_id = ?").bind(JSON.stringify(['theme_urss', 'theme_siberie', 'theme_or', 'frame_star', 'frame_hammer', 'frame_gold', 'gold_outline']), bobId).run();
const th = p => p.evaluate(() => document.documentElement.dataset.theme);
// Annonce du calendrier de l'Avent : texte, retard calculé, mise en forme. Date réelle du jour.
await call(A, 'POST', '/api/noel/set', { on: true, scope: 'all' });
const td = (await call(B, 'GET', '/api/noel'))[1].today;
console.log('jour réel du calendrier :', td);
const setLaunch = v => DB.prepare("INSERT INTO settings (key, value) VALUES ('noel_launch', ?) ON CONFLICT (key) DO UPDATE SET value = ?").bind(String(v), String(v)).run();
let p = await mkT(B, { wm_ussr_ui: '0' });
await p.evaluate(async () => { await refreshMe(); });
const AUDIT_NEWS = () => { const s = document.querySelector('.nl-news'), r = s.getBoundingClientRect(), bad = []; if (r.left < -1 || r.right > innerWidth + 1) bad.push('feuille hors écran'); if (s.scrollWidth > s.clientWidth + 1) bad.push('débordement horizontal'); s.querySelectorAll('*').forEach(e => { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 1 || q.left < r.left - 1)) bad.push(e.tagName + '.' + e.className); }); const b = document.querySelector('#nl-news-ok').getBoundingClientRect(); if (b.height < 43) bad.push('bouton trop petit'); return [...new Set(bad)]; };
const show = async () => { await p.evaluate(() => { const m = document.querySelector('#modal'); m.hidden = true; m.innerHTML = ''; localStorage.removeItem('wm_news_noel'); noelAnnounce(() => { window.__fin = (window.__fin || 0) + 1; }); }); await p.waitForSelector('.nl-news', { timeout: 6000 }); await p.waitForTimeout(300); return p.textContent('.nl-news'); };
if (td >= 2) {
  await setLaunch(td);                                             // lancé aujourd'hui : (td - 1) jour(s) de retard, portes déjà passées ouvrables
  let t = await show();
  ok('annonce : retard calculé dans le titre et l\'introduction', new RegExp(`avec ${td - 1} jour${td - 1 > 1 ? 's' : ''} de retard`).test(t), t.slice(0, 160));
  ok('annonce : trois articles (porte, règle, rattrapage), pas d\'article 4', /Article 1/.test(t) && /Article 2/.test(t) && /Article 3/.test(t) && !/Article 4/.test(t));
  ok('annonce : le rattrapage est annoncé (aujourd\'hui et demain)', /restent ouvrables aujourd'hui et demain/.test(t));
  for (const [w, h] of [[390, 844], [320, 568]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(250); const iss = await p.evaluate(AUDIT_NEWS); ok(`annonce (${w} px) : rien ne déborde, le bouton est visible`, iss.length === 0, J(iss)); await p.screenshot({ path: SHT + `noel-annonce-${w}.png` }); }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click('#nl-news-ok'); await p.waitForTimeout(300);
  ok('annonce : « Compris » ferme et mémorise, la suite de l\'ouverture continue', await p.evaluate(() => document.querySelector('#modal').hidden && localStorage.getItem('wm_news_noel') === '1' && window.__fin === 1));
  await p.evaluate(() => noelAnnounce(() => { window.__fin++; })); await p.waitForTimeout(300);
  ok('annonce : jamais deux fois', await p.evaluate(() => !document.querySelector('.nl-news') && window.__fin === 2));
  await setLaunch(1);
  t = await show();
  ok('lancé le 1er : pas de retard, pas de rattrapage, deux articles seulement', !/retard/.test(t.replace('sauf quand c\'est lui', '')) && /Article 2/.test(t) && !/Article 3/.test(t) && /rembourse pas/.test(t), t.slice(0, 220));
  await p.screenshot({ path: SHT + 'noel-annonce-sans-retard.png' });
}
ok('aucune erreur JS', p.errs.length === 0, J(p.errs));
await call(A, 'POST', '/api/noel/set', { on: true, scope: 'admin' });
process.exit(0);
