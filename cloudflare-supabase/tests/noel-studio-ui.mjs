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
const tmp = await browser.newContext({ viewport: { width: 300, height: 400 } }); const tp = await tmp.newPage(); await tp.setContent('<body style="margin:0;background:linear-gradient(135deg,#2980b9,#8e44ad)"><h1 style="font:700 50px sans-serif;color:#fff;padding:60px 20px">Photo</h1></body>');
const JPG = (await tp.screenshot({ type: 'jpeg', quality: 80 })).toString('base64'); await tmp.close();
const tmp2 = await browser.newContext({ viewport: { width: 600, height: 800 } }); const tp2 = await tmp2.newPage(); await tp2.setContent('<body style="margin:0;background:linear-gradient(135deg,#c0392b,#f1c40f)"><h1 style="font:700 70px sans-serif;color:#fff;padding:120px 40px">Noël</h1></body>');
const ART = (await tp2.screenshot({ type: 'jpeg', quality: 80 })).toString('base64'); await tmp2.close();
const [, rc] = await call(null, 'POST', '/api/register', { name: 'Cleo', password: 'secret3' }), [, rd] = await call(null, 'POST', '/api/register', { name: 'Dora', password: 'secret4' });
const ids = Object.fromEntries((await DB.prepare("SELECT id, name FROM users").all()).results.map(r => [r.name, +r.id]));
const put = (name, status, reason = null) => DB.prepare("INSERT INTO noel_photos (user_id, data, ts, status, reason) VALUES (?, ?, ?, ?, ?) ON CONFLICT (user_id) DO UPDATE SET data = excluded.data, status = excluded.status, reason = excluded.reason").bind(ids[name], JPG, Date.now() - ids[name] * 1000, status, reason).run();
await put('Bob', 'pending'); await put('Cleo', 'pending'); await put('Dora', 'refused', 'Photo floue');
const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, serviceWorkers: 'block' });
await ctx2.addInitScript(tok => { localStorage.setItem('wm_token', tok); for (const k of ['wm_news_feed', 'wm_push_ask', 'wm_news_nui', 'wm_news_collectif', 'wm_news_photo', 'wm_news_noel']) localStorage.setItem(k, '1'); localStorage.setItem('wm_sound', '0'); localStorage.setItem('wm_seen_ver', '99'); localStorage.setItem('wm_noel_sec', 'cartes'); window.WebSocket = class { constructor() { this.readyState = 1; setTimeout(() => this.onopen?.(), 0); } send() {} close() {} }; }, A);
const p = await ctx2.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('http://localhost:8767/'); await p.waitForSelector('#app:not([hidden])', { timeout: 15000 }); await p.waitForTimeout(1200);
const open = async () => { await p.evaluate(async () => { document.querySelector('#modal').hidden = true; adminTab = 'noel'; tab = 'admin'; await render(); }); await p.waitForSelector('#nc-studio .stu', { timeout: 10000 }); await p.waitForTimeout(500); };
const over = () => p.evaluate(() => { const W = document.documentElement.clientWidth, bad = []; document.querySelectorAll('#nc-studio .stu *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1)) bad.push((e.className || e.tagName) + ' ' + Math.round(r.left) + '→' + Math.round(r.right)); }); return [...new Set(bad)].slice(0, 4).concat(document.documentElement.scrollWidth > W + 1 ? ['scrollX'] : []); });
await open();
ok('navigation : quatre sections (Cartes de joueurs, Calendrier, Album et 25 décembre, Atelier), la première avec le nombre à traiter', (await p.$$('#nl-secs [data-sec]')).length === 4 && /Cartes de joueurs\s*2/.test(await p.textContent('#nl-secs [data-sec=cartes]')), await p.textContent('#nl-secs'));
ok('une seule section visible à la fois (les cartes)', await p.evaluate(() => [...document.querySelectorAll('section[data-sec]')].filter(s => !s.hidden).map(s => s.dataset.sec).join() === 'cartes'));
ok('liste : compteurs et filtres (à valider 2, refusées 1)', /2 à valider/.test(await p.textContent('.stu-head')) && /À valider \(2\)/.test(await p.textContent('.stu-tabs')) && /Refusées \(1\)/.test(await p.textContent('.stu-tabs')));
ok('liste : les deux photos à valider, une ligne par joueur', (await p.$$('.stu-row')).length === 2);
for (const [w, h] of [[390, 844], [320, 568]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(250); ok(`liste (${w} px) : rien ne déborde`, (await over()).length === 0, J(await over())); await p.screenshot({ path: SHT + `studio-liste-${w}.png` }); }
await p.setViewportSize({ width: 390, height: 844 });
// fiche d'un joueur : étape 1
await p.click('.stu-row[data-uid="' + ids.Bob + '"]'); await p.waitForSelector('.stu-photo img'); await p.waitForTimeout(400);
ok('fiche : trois étapes numérotées, les étapes 2 et 3 grisées tant que la photo n\'est pas acceptée', (await p.$$('#nc-studio .stu-step')).length === 3 && (await p.$$('#nc-studio .stu-step.off')).length === 2);
ok('fiche : photo, Télécharger, Agrandir, motifs, Accepter / Refuser', !!(await p.$('.stu-dl a[download]')) && !!(await p.$('.stu-dl a[target=_blank]')) && (await p.$$('#st-photo ~ .pq-rs [data-r], .stu-step [data-r]')).length === 3 && !!(await p.$('#st-acc')) && !!(await p.$('#st-ref')));
await p.screenshot({ path: SHT + 'studio-fiche-1.png' });
ok('fiche : flèches vers le joueur précédent / suivant', (await p.$$('#st-prev:not([disabled]), #st-next:not([disabled])')).length === 1);
await p.click('#st-prev'); await p.waitForFunction(() => /Cleo/.test(document.querySelector('.stu-bar').textContent)); await p.waitForSelector('.stu-photo img'); ok('fiche : la flèche mène au joueur précédent de la liste', /Cleo/.test(await p.textContent('.stu-bar')));
await p.click('#st-next'); await p.waitForFunction(() => /Bob/.test(document.querySelector('.stu-bar').textContent)); await p.waitForSelector('.stu-photo img'); ok('… et la flèche inverse revient à Bob', /Bob/.test(await p.textContent('.stu-bar')));
// refus avec motif
await p.click('[data-r="Visage pas visible"]'); await p.click('#st-ref'); await p.waitForTimeout(900);
ok('refus avec motif : enregistré', (await DB.prepare("SELECT status, reason FROM noel_photos WHERE user_id = ?").bind(ids.Bob).all()).results[0].status === 'refused');
ok('après le refus, la liste montre l\'onglet « Refusées »', /Refusées/.test(await p.textContent('.stu-tabs .on')) && /Bob/.test(await p.textContent('.stu-list')));
await p.click('.stu-row[data-uid="' + ids.Bob + '"]'); await p.waitForSelector('.stu-photo img');
await p.click('#st-acc'); await p.waitForTimeout(900); await p.waitForSelector('#st-t', { timeout: 6000 });
ok('acceptée : les étapes 2 et 3 se débloquent', (await p.$$('#nc-studio .stu-step.off')).length === 0 && !!(await p.$('#st-artfile')) && !!(await p.$('#st-atk')) && !!(await p.$('#st-def')));
// étape 2 et 3
await p.setInputFiles('#st-artfile', { name: 'noel-bob.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(ART, 'base64') }); await p.waitForSelector('#st-art img[src^="data:"]', { timeout: 8000 });
ok('étape 2 : l\'image retravaillée s\'affiche dans l\'aperçu', await p.evaluate(() => !!document.querySelector('#st-art img') && /Changer l'image/.test(document.querySelector('#st-artbtn').textContent)));
await p.fill('#st-t', 'Bob, lutin de seconde classe'); await p.fill('#st-atk', '8123'); await p.fill('#st-def', '7456'); await p.fill('#st-x', 'Bob est un lutin. Il pense que le salaire est une légende. Aucune source ne contredit cette thèse.');
ok('étape 3 : l\'aperçu de la carte suit le titre, l\'attaque et la défense', await p.evaluate(() => { const t = document.querySelector('#st-prev-card').textContent; return /Bob, lutin de seconde classe/.test(t) && /8123/.test(t) && /7456/.test(t) && /Ultra rare/.test(t); }));
await p.evaluate(() => document.querySelector('#st-prev-card').scrollIntoView()); await p.screenshot({ path: SHT + 'studio-fiche-3.png' });
ok('fiche complète (390 px) : rien ne déborde', (await over()).length === 0, J(await over()));
await p.click('#st-save'); await p.waitForTimeout(1500);
const c = (await DB.prepare("SELECT title, atk, def, extract, image, rarity FROM cards WHERE id = ?").bind(91000000 + ids.Bob).all()).results[0];
ok('la carte est créée : titre, attaque, défense, description, image, ultra rare', c && c.title === 'Bob, lutin de seconde classe' && +c.atk === 8123 && +c.def === 7456 && /salaire est une légende/.test(c.extract) && /^\/api\/noel\/card\/\d+\?v=/.test(c.image) && c.rarity === 'ultra', J(c));
ok('la fiche indique « Mettre à jour la carte » et propose de la supprimer', /Mettre à jour la carte/.test(await p.textContent('#st-save')) && !!(await p.$('#st-del')));
// mise à jour : attaque laissée vide = valeur conservée
await p.fill('#st-atk', ''); await p.fill('#st-x', 'Description corrigée.'); await p.click('#st-save'); await p.waitForTimeout(1200);
const c2 = (await DB.prepare("SELECT atk, def, extract, image FROM cards WHERE id = ?").bind(91000000 + ids.Bob).all()).results[0];
ok('mise à jour : description changée, attaque vide = valeur gardée, image conservée', c2.extract === 'Description corrigée.' && +c2.atk === 8123 && +c2.def === 7456 && /noel\/card/.test(c2.image), J(c2));
await p.click('#st-back'); await p.waitForSelector('.stu-row, .stu-empty'); await p.click('[data-f="done"]'); await p.waitForTimeout(400);
ok('liste : Bob est dans « Terminées » avec le titre de sa carte', /Bob/.test(await p.textContent('.stu-list')) && /Bob, lutin/.test(await p.textContent('.stu-list')));
await p.screenshot({ path: SHT + 'studio-liste-terminees.png' });
// navigation entre sections
await p.click('#nl-secs [data-sec=cal]'); ok('section « Calendrier » : les autres sont masquées', await p.evaluate(() => [...document.querySelectorAll('section[data-sec]')].filter(s => !s.hidden).map(s => s.dataset.sec).join() === 'cal'));
await p.click('#nl-secs [data-sec=album]'); ok('section « Album et 25 décembre »', await p.evaluate(() => [...document.querySelectorAll('section[data-sec]')].filter(s => !s.hidden).map(s => s.dataset.sec).join() === 'album') && !!(await p.$('#nc-prev')));
await p.click('#nl-secs [data-sec=cartes]');
ok('aucune erreur JS', p.errs.length === 0, J(p.errs));
process.exit(0);
