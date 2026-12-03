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
import { AUDIT } from './nui-audit.mjs';
const th = p => p.evaluate(() => document.documentElement.dataset.theme);
globalThis.__NOEL_LEGACY = false;   // comportement réel : calendrier ouvert à tous, photo facultative, « le reste » fermé
// Accueil de la nouvelle interface : un bloc « Noël » avec les deux accès (calendrier de l'Avent, Surprise de Noël).
await call(A, 'POST', '/api/commu/set', { on: false, scope: 'admin' });   // l'événement communiste de mes données de test n'a rien à faire dans ces captures
let p = await mkT(B, { wm_ussr_ui: '0' });

const home = async () => { await p.evaluate(async () => { await refreshMe(); tab = 'packs'; await render(); }); await p.waitForSelector('.nu-noel', { timeout: 8000 }); await p.waitForTimeout(500); };
await home();
ok('accueil : un seul bloc « Noël » dans « En ce moment », avec les deux accès', (await p.$$('.nu-noel')).length === 1 && !!(await p.$('.nu-noel #noel-open')) && !!(await p.$('.nu-noel #noel-photo')));
const t = await p.textContent('.nu-noel');
ok('accueil : textes en humour noir, sans le mot « carte », avec la date limite', /Le Père Noël ne rembourse pas/.test(t) && /Le Père Noël cherche une tête/.test(t) && /Facultatif, comme la dignité/.test(t) && /mercredi 9 décembre/.test(t) && !/carte/i.test(t), t);
for (const [w, h] of [[390, 844], [320, 568]]) {
  await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300);
  const iss = await p.evaluate(AUDIT); const noelIss = iss.filter(x => /noel|Noël/i.test(x));
  const o = await p.evaluate(() => { const r = document.querySelector('.nu-noel').getBoundingClientRect(); return r.right <= innerWidth + 1 && r.left >= -1 && document.documentElement.scrollWidth <= innerWidth + 1; });
  ok(`accueil (${w} px) : le bloc Noël ne déborde pas`, o && noelIss.length === 0, J(noelIss));
  await p.evaluate(() => document.querySelector('.nu-noel').scrollIntoView({ block: 'center' })); await p.waitForTimeout(200);
  await p.screenshot({ path: SHT + `accueil-noel-${w}.png` });
}
await p.setViewportSize({ width: 390, height: 844 });
await DB.prepare("INSERT INTO noel_photos (user_id, data, ts, status) VALUES (?, 'x', ?, 'pending') ON CONFLICT (user_id) DO UPDATE SET status = 'pending'").bind(bobId, Date.now()).run(); await home();
ok('accueil : photo envoyée → « en attente »', /Photo en attente/.test(await p.textContent('.nu-noel')));
await p.evaluate(() => document.querySelector('.nu-noel').scrollIntoView({ block: 'center' })); await p.screenshot({ path: SHT + 'accueil-noel-attente.png' });
await DB.prepare("UPDATE noel_photos SET status = 'accepted' WHERE user_id = ?").bind(bobId).run(); await home(); ok('accueil : photo acceptée', /officiellement utile/.test(await p.textContent('.nu-noel')));
await DB.prepare("UPDATE noel_photos SET status = 'refused', reason = 'Photo floue' WHERE user_id = ?").bind(bobId).run(); await home(); ok('accueil : photo refusée', /Photo refusée/.test(await p.textContent('.nu-noel')));
await DB.prepare("DELETE FROM noel_photos WHERE user_id = ?").bind(bobId).run(); await home();
await p.click('#noel-open'); await p.waitForSelector('.nl-grid', { timeout: 6000 }); ok('« Calendrier de l\'Avent » ouvre le calendrier', true);
await p.route('**/api/noel/photo', async r => { await new Promise(x => setTimeout(x, 700)); r.continue(); }); await home(); await p.click('#noel-photo'); await p.waitForTimeout(1500); ok('écran photo : réseau lent (squelette) sans erreur ni page vide', p.errs.length === 0 && !!(await p.$('#pq')), J(p.errs)); await p.unroute('**/api/noel/photo'); await home(); await p.click('#noel-photo'); await p.waitForSelector('#pq', { timeout: 6000 }); await p.waitForTimeout(500);
ok('« Surprise de Noël » (accueil) ouvre directement l\'écran photo, pas le calendrier', await p.evaluate(() => tab === 'noelphoto' && !document.querySelector('.nl-grid') && /Surprise de Noël/.test(document.querySelector('#view h1').textContent) && !!document.querySelector('#pq')));
await DB.prepare("INSERT INTO settings (key, value) VALUES ('noel_photos', 'off') ON CONFLICT (key) DO UPDATE SET value = 'off'").run(); await home();
ok('envoi de photos fermé : seul le calendrier reste dans le bloc Noël', !!(await p.$('#noel-open')) && !(await p.$('#noel-photo')));
await DB.prepare("DELETE FROM settings WHERE key = 'noel_photos'").run();
// annonce de la Surprise de Noël (écran de mise à jour)
await p.evaluate(async () => { document.querySelector('#modal').hidden = true; document.querySelector('#modal').innerHTML = ''; await refreshMe(); tab = 'packs'; await render(); });
const showPhoto = async () => { await p.evaluate(() => { const m = document.querySelector('#modal'); m.hidden = true; m.innerHTML = ''; localStorage.removeItem('wm_news_photo'); window.__f = 0; noelPhotoAnnounce(() => { window.__f++; }); }); await p.waitForTimeout(300); };
await showPhoto();
const pt = await p.textContent('#modal');
ok('annonce photo : titre, trois articles, date limite, humour noir, sans le mot « carte »', /Le Père Noël cherche une tête/.test(pt) && /Article 1/.test(pt) && /Article 2/.test(pt) && /Article 3/.test(pt) && /mercredi 9 décembre/.test(pt) && /il a l'air fiable/.test(pt) && !/carte/i.test(pt), pt.slice(0, 160));
ok('annonce photo : dit que la photo est facultative et qu\'elle ne sera jamais montrée aux autres joueurs', /facultatif/.test(pt) && /ne verront jamais votre photo d'origine/.test(pt));
for (const [w, h] of [[390, 844], [320, 568]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(250); const iss = await p.evaluate(() => { const sh = document.querySelector('.nl-news'), r = sh.getBoundingClientRect(), bad = []; if (r.left < -1 || r.right > innerWidth + 1) bad.push('hors écran'); if (sh.scrollWidth > sh.clientWidth + 1) bad.push('débordement'); sh.querySelectorAll('button').forEach(b => { const q = b.getBoundingClientRect(); if (q.height < 43) bad.push('bouton trop petit'); if (q.right > r.right + 1 || q.left < r.left - 1) bad.push('bouton hors feuille'); }); return bad; }); ok(`annonce photo (${w} px) : rien ne déborde, boutons utilisables`, iss.length === 0, J(iss)); await p.screenshot({ path: SHT + `annonce-photo-${w}.png` }); }
await p.setViewportSize({ width: 390, height: 844 });
await p.click('#nl-ph-no'); await p.waitForTimeout(200);
ok('« Non merci, patron » ferme, mémorise et continue la suite', await p.evaluate(() => document.querySelector('#modal').hidden && localStorage.getItem('wm_news_photo') === '1' && window.__f === 1));
await p.evaluate(() => noelPhotoAnnounce(() => { window.__f++; })); await p.waitForTimeout(200);
ok('annonce photo : jamais deux fois', await p.evaluate(() => document.querySelector('#modal').hidden && window.__f === 2));
await showPhoto(); await p.click('#nl-ph-go'); await p.waitForSelector('#pq', { timeout: 6000 }); await p.waitForTimeout(500);
ok('« Participer » (annonce) ouvre directement l\'écran photo', await p.evaluate(() => tab === 'noelphoto' && !document.querySelector('.nl-grid') && /Surprise de Noël/.test(document.querySelector('#view h1').textContent) && !!document.querySelector('#pq')) && await p.$eval('#modal', m => m.hidden));
await DB.prepare("INSERT INTO noel_photos (user_id, data, ts, status) VALUES (?, 'x', ?, 'pending') ON CONFLICT (user_id) DO UPDATE SET status = 'pending'").bind(bobId, Date.now()).run();
await p.evaluate(async () => { await refreshMe(); }); await showPhoto();
ok('déjà une photo envoyée : l\'annonce ne s\'affiche pas', await p.evaluate(() => document.querySelector('#modal').hidden && window.__f === 1));
await DB.prepare("DELETE FROM noel_photos WHERE user_id = ?").bind(bobId).run();
await DB.prepare("INSERT INTO settings (key, value) VALUES ('noel_photos', 'off') ON CONFLICT (key) DO UPDATE SET value = 'off'").run(); await p.evaluate(async () => { await refreshMe(); }); await showPhoto();
ok('envoi fermé : l\'annonce ne s\'affiche pas', await p.evaluate(() => document.querySelector('#modal').hidden && window.__f === 1));
await DB.prepare("DELETE FROM settings WHERE key = 'noel_photos'").run();
ok('aucune erreur JS', p.errs.length === 0, J(p.errs));
process.exit(0);
