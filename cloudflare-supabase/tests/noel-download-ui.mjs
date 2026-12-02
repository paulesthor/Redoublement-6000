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
globalThis.__NOEL_LEGACY = false;
await call(A, 'POST', '/api/commu/set', { on: false, scope: 'admin' });
const fs = await import('node:fs'), cp = await import('node:child_process');
const tmp = await browser.newContext({ viewport: { width: 300, height: 400 } }); const tp = await tmp.newPage(); await tp.setContent('<body style="margin:0;background:linear-gradient(135deg,#27ae60,#f39c12)"><h1 style="font:700 50px sans-serif;color:#fff;padding:60px 20px">Éva</h1></body>');
const JPG = (await tp.screenshot({ type: 'jpeg', quality: 80 })).toString('base64'); await tmp.close();
for (const [uid, st] of [[2, 'pending'], [3, 'pending']]) await DB.prepare("INSERT INTO noel_photos (user_id, data, ts, status) VALUES (?, ?, ?, ?) ON CONFLICT (user_id) DO UPDATE SET data = excluded.data, status = excluded.status").bind(uid, JPG, Date.now(), st).run().catch(() => {});
const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, serviceWorkers: 'block' });
await ctx2.addInitScript(tok => { localStorage.setItem('wm_token', tok); localStorage.setItem('wm_news_feed', '1'); localStorage.setItem('wm_push_ask', '1'); localStorage.setItem('wm_sound', '0'); localStorage.setItem('wm_seen_ver', '99'); localStorage.setItem('wm_news_nui', '1'); localStorage.setItem('wm_news_collectif', '1'); localStorage.setItem('wm_news_photo', '1'); localStorage.setItem('wm_news_noel', '1'); window.WebSocket = class { constructor() { this.readyState = 1; setTimeout(() => this.onopen?.(), 0); } send() {} close() {} }; }, A);
const p = await ctx2.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('http://localhost:8767/'); await p.waitForSelector('#app:not([hidden])', { timeout: 15000 }); await p.waitForTimeout(1200);
await p.evaluate(async () => { localStorage.setItem('wm_noel_sec', 'cartes'); document.querySelector('#modal').hidden = true; adminTab = 'noel'; tab = 'admin'; await render(); }); await p.waitForSelector('.stu-row', { timeout: 10000 }); await p.click('.stu-row'); await p.waitForSelector('.stu-photo img', { timeout: 10000 }); await p.waitForTimeout(400);
ok('administrateur : chaque photo a un bouton « Télécharger » et un lien « Agrandir »', (await p.$$('.stu-dl a[download]')).length >= 1 && (await p.$$('.stu-dl a[target=_blank]')).length >= 1);
const hrefName = await p.$eval('.stu-dl a[download]', a => a.getAttribute('download')); ok('le fichier porte le nom du joueur', /^[A-Za-z0-9_-]+-photo\.jpg$/.test(hrefName), hrefName);
const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), p.click('.stu-dl a[download]')]);
const dpath = await dl.path(); const got = fs.readFileSync(dpath);
ok('le téléchargement donne exactement la photo envoyée (mêmes octets)', Buffer.compare(got, Buffer.from(JPG, 'base64')) === 0, got.length + ' vs ' + Buffer.from(JPG, 'base64').length);
await p.screenshot({ path: SHT + 'dl-admin.png' });
await p.click('#st-back'); await p.waitForSelector('#st-zip');
const [dz] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), p.click('#st-zip')]);
const zp = SHT + 'photos-test.zip'; await dz.saveAs(zp);
const out = cp.execSync(`python3 -c "import zipfile,sys; z=zipfile.ZipFile('${zp}'); print(z.testzip() or 'OK'); print(sorted(z.namelist())); import hashlib; print(set(hashlib.md5(z.read(n)).hexdigest() for n in z.namelist()))"`).toString();
console.log(out.trim());
const nz = JSON.parse(out.split('\n')[1].replace(/'/g, '"')).length;
ok('« Tout télécharger » : un ZIP valide avec toutes les photos de l\'onglet', /^OK/.test(out) && nz >= 1 && dz.suggestedFilename() === 'photos-noel-validate.zip', out.slice(0, 120));
ok('aucune erreur JS', p.errs.length === 0, J(p.errs));
process.exit(0);
