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
globalThis.__NOEL_LEGACY = false;   // comportement réel : calendrier ouvert à tous, « le reste » pas encore
// Joueur ordinaire : il voit le calendrier et l'annonce, mais ni jeux, ni hotte, ni album, ni photos.
let p = await mkT(B, { wm_ussr_ui: '0' });
await p.evaluate(async () => { await refreshMe(); tab = 'packs'; await render(); }); await p.waitForTimeout(1200);
ok('accueil : la carte « Calendrier de l\'Avent » est proposée, sans mention des jeux', await p.evaluate(() => /Calendrier de l'Avent/.test(document.querySelector('#view').textContent) && !/Tir au patron/.test(document.querySelector('#view').textContent)), await p.evaluate(() => document.querySelector('#view').textContent.slice(0, 80)));
await p.screenshot({ path: SHT + 'split-accueil.png' });
await p.evaluate(async () => { tab = 'noelcal'; await render(); }); await p.waitForSelector('.nl-grid'); await p.waitForTimeout(900);
ok('calendrier : 24 portes affichées', (await p.$$('.nl-door')).length === 24);
ok('calendrier : aucun jeu (Tir au patron, Atelier)', !(await p.$('.nl-game')) && !(await p.$('#sg-open')) && !(await p.$('#el-open')));
ok('calendrier : ni hotte ni album, mais le bloc « Surprise de Noël » (photo facultative)', !(await p.$('.nc-block')) && !!(await p.$('#pq')) && !/hotte/i.test(await p.textContent('#view')), (await p.textContent('#view')).slice(-120));
ok('calendrier : le rattrapage du lancement est actif (portes 1 et 2)', (await p.$$('.nl-door.today, .nl-door.late')).length >= 1);
const over = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1); ok('aucun débordement horizontal', !over);
await p.screenshot({ path: SHT + 'split-calendrier.png' });
await p.evaluate(async () => { tab = 'albums'; await render(); }); await p.waitForTimeout(700);
ok('albums : pas d\'album de Noël pour un joueur', !/Noël/.test(await p.textContent('#view')));
await p.evaluate(async () => { tab = 'events'; await render(); }); await p.waitForTimeout(1000);
ok('écran Événements : le calendrier de l\'Avent est présent', /Calendrier de l'Avent/.test(await p.textContent('#view')) && !!(await p.$('.evcard.noel [data-go=noelcal]')));
ok('écran Événements : la « Surprise de Noël » est présente, sans le mot « carte », avec la date limite', /Surprise de Noël/.test(await p.textContent('#view')) && !/carte de noël/i.test(await p.textContent('.evcard.noel:nth-of-type(2)').catch(() => '')) && /mercredi 9 décembre/.test(await p.textContent('#view')));
const evover = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1); ok('écran Événements : aucun débordement', !evover);
await p.screenshot({ path: SHT + 'split-evenements.png' });
await p.click('#ev-noel-photo'); await p.waitForSelector('#pq', { timeout: 6000 }); await p.waitForTimeout(600);
ok('« Participer » (Événements) ouvre directement l\'écran photo', await p.evaluate(() => tab === 'noelphoto' && !document.querySelector('.nl-grid') && /Surprise de Noël/.test(document.querySelector('#view h1').textContent) && !!document.querySelector('#pq')));
await p.evaluate(async () => { tab = 'events'; await render(); }); await p.waitForSelector('.evcard.noel [data-go=noelcal]'); await p.click('.evcard.noel [data-go=noelcal]'); await p.waitForSelector('.nl-grid'); ok('« Ouvrir le calendrier » ouvre le calendrier', true);
// l'administrateur voit d'abord comme un joueur (calendrier seul), puis tout avec l'aperçu
let pa = await mkT(A, { wm_ussr_ui: '0', wm_noel_day: '9' });
await pa.evaluate(async () => { await refreshMe(); tab = 'noelcal'; await render(); }); await pa.waitForSelector('.nl-grid'); await pa.waitForTimeout(900);
ok('administrateur : par défaut il voit seulement le calendrier, comme un joueur', !(await pa.$('.nl-game')) && !(await pa.$('.nc-block')));
await call(A, 'POST', '/api/noel/set', { on: true, scope: 'all', preview: true });
await pa.evaluate(async () => { await refreshMe(); tab = 'noelcal'; await render(); }); await pa.waitForSelector('.nl-grid'); await pa.waitForTimeout(900);
ok('administrateur avec l\'aperçu : jeux, hotte et ma carte visibles', !!(await pa.$('.nl-game')) && !!(await pa.$('.nc-block')));
await pa.evaluate(async () => { localStorage.setItem('wm_noel_sec', 'cal'); adminTab = 'noel'; tab = 'admin'; await render(); }); await pa.waitForSelector('#nl-xon', { timeout: 8000 }); await pa.waitForTimeout(600);
ok('administration : boutons « Lancer le reste pour tous » et « Retirer le reste »', !!(await pa.$('#nl-xon')) && !!(await pa.$('#nl-xoff')) && /pour toi seul/.test(await pa.textContent('#nl-xon').then(() => pa.textContent('#adm'))));
ok('administration : bouton d\'aperçu du reste', !!(await pa.$('#nl-prev')) && /Cacher le reste pour moi/.test(await pa.textContent('#nl-prev')));
await pa.screenshot({ path: SHT + 'split-admin.png' });
await pa.click('#nl-xon'); await pa.waitForSelector('#modal:not([hidden]) button', { timeout: 4000 }).catch(() => {});
ok('« Lancer le reste » demande une confirmation', await pa.evaluate(() => !document.querySelector('#modal').hidden && /reste de Noël/.test(document.querySelector('#modal').textContent)));
ok('aucune erreur JS', p.errs.length === 0 && pa.errs.length === 0, J([...p.errs, ...pa.errs]));
process.exit(0);
