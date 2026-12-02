// Captures d'écran de l'interface d'administration (tableau de bord, journal) sur téléphone, avec le vrai Worker et un vrai PostgreSQL.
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
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
const mk = async (w, h) => { const c = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); await c.addInitScript(tok => { localStorage.setItem('wm_token', tok); localStorage.setItem('wm_push_ask', '1'); if (!localStorage.getItem('wm_seen_ver')) localStorage.setItem('wm_seen_ver', '99'); window.WebSocket = class { constructor() { this.readyState = 1; setTimeout(() => this.onopen?.(), 0); } send() {} close() {} }; }, A); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('http://localhost:8767/'); await p.waitForSelector('#app:not([hidden])', { timeout: 15000 }); await p.waitForTimeout(900); return p; };
const vis = async p => p.$$eval('nav button', bs => bs.filter(b => b.offsetParent !== null).map(b => b.dataset.tab));
console.log('— téléphone 390 px');
let p = await mk(390, 844);
let v = await vis(p); ok('onglets du bas : boosters, collection, combats, marché, fil + Plus', J(v) === J(['packs', 'album', 'duel', 'market', 'feed', 'more']), J(v));
ok('pastille rouge sur Plus (message non lu)', await p.$('nav button.more.has-badge') !== null);
{ // fil d'actualité : un post (carte, pseudo), J'aime, double tap, commentaire
  const cid = (await DB.prepare('SELECT card_id FROM inventory LIMIT 1').all()).results[0].card_id;
  await DB.prepare('INSERT INTO feed_posts (user_id, card_id, ts) VALUES (2, ?, ?)').bind(cid, Date.now() - 600000).run();
  ok('écran de nouveautés : le fil, avec l\'idée de Justin', (await p.textContent('#modal')).includes('Justin') && (await p.textContent('#modal')).includes('Fil'));
  await p.click('#nw-x'); await p.waitForTimeout(500); await p.evaluate(() => { const m = document.querySelector('#modal'); m.hidden = true; m.innerHTML = ''; });   // la récompense du jour qui suit
  await p.click('nav button[data-tab=feed]'); await p.waitForSelector('.fpost'); await p.waitForTimeout(300);
  ok('le fil affiche un post avec le pseudo et la carte', (await p.textContent('.fpost header b')) === 'Bob' && await p.$('.fpost .card') !== null);
  ok('l\'onglet Fil est marqué actif dans la barre', await p.$('nav button[data-tab=feed].on') !== null);
  await p.click('.flike'); await p.waitForTimeout(500);
  ok('J\'aime : coeur plein et compteur à 1', await p.$('.flike.on') !== null && (await p.textContent('.flikes b')) === '1');
  await p.click('.flike'); await p.waitForTimeout(500); ok('second appui : J\'aime retiré', await p.$('.flike.on') === null && (await p.textContent('.flikes b')) === '0');
  await p.dblclick('.fcard'); await p.waitForTimeout(600); ok('double tap sur la carte : J\'aime', await p.$('.flike.on') !== null && (await p.$('#modal:not([hidden]) .detail')) === null);
  await p.fill('.fadd input', 'Magnifique !'); await p.click('.fadd button'); await p.waitForSelector('.fcom'); ok('commentaire publié et affiché', (await p.textContent('.fcom')).includes('Magnifique'));
  await p.screenshot({ path: 'feed-mobile.png' });
  await p.click('nav button[data-tab=packs]'); await p.waitForTimeout(300); }
await p.screenshot({ path: 'nav-mobile.png' });
await p.click('nav button.more'); await p.waitForSelector('.moresheet'); await p.waitForTimeout(450);
await p.screenshot({ path: 'nav-plus.png' });
ok('menu Plus : tuiles', (await p.$$('.mtile')).length >= 8, (await p.$$('.mtile')).length);
ok('badge Messages dans le menu', (await p.textContent('.mtile[data-go=msg] .mb')) === '1');
await p.click('.mtile[data-go=msg]'); await p.waitForSelector('text=Nouveau message'); 
ok('Messages ouvert, Plus en surbrillance', (await p.$('nav button.more.on')) !== null && (await p.$('nav button.on[data-tab=more]')) !== null);
await p.click('nav button.more'); await p.click('.mtile[data-go=search]'); await p.waitForTimeout(600);
ok('Chercher ouvert depuis le menu', (await p.textContent('h1')).toLowerCase().includes('cherch') || (await p.$('#sq, input[placeholder*="cherch" i]')) !== null);
await p.click('nav button.more'); await p.click('.mtile[data-go=admin]'); await p.waitForSelector('#adm-tabs', { timeout: 8000 });
ok('Admin accessible depuis Plus', true);
await p.click('nav button.more'); await p.click('#mo-x'); ok('fermeture par la croix', await p.$('.moresheet') === null);
await p.click('nav button[data-tab=market]'); await p.waitForTimeout(500); ok('onglet Marché normal', (await p.$('nav button.on[data-tab=market]')) !== null && (await p.$('nav button.more.on')) === null);
ok('aucune erreur JavaScript (téléphone)', p.errs.length === 0, J(p.errs));
console.log('— ordinateur 1100 px');
p = await mk(1100, 800); v = await vis(p);
ok('9 onglets en barre latérale (dont le Fil), pas de Plus', v.length === 9 && !v.includes('more'), J(v));
await p.screenshot({ path: 'nav-desktop.png' });
ok('aucune erreur JavaScript (ordinateur)', p.errs.length === 0, J(p.errs));
console.log('— joueur ordinaire (non admin)');
{
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await c.addInitScript(tok => { localStorage.setItem('wm_token', tok); localStorage.setItem('wm_news_feed', '1'); localStorage.setItem('wm_news_nui', '1'); localStorage.setItem('wm_news_collectif', '1'); localStorage.setItem('wm_news_photo', '1'); if (localStorage.getItem('wm_nui_off') === null) localStorage.setItem('wm_nui_off', '1'); localStorage.setItem('wm_push_ask', '1'); if (!localStorage.getItem('wm_seen_ver')) localStorage.setItem('wm_seen_ver', '99'); window.WebSocket = class { constructor() { this.readyState = 1; setTimeout(() => this.onopen?.(), 0); } send() {} close() {} }; }, B);
  const q = await c.newPage(); q.errs = []; q.on('pageerror', e => q.errs.push(e.message));
  await q.goto('http://localhost:8767/'); await q.waitForSelector('#app:not([hidden])', { timeout: 15000 }); await q.waitForTimeout(900);
  await q.evaluate(() => { const m = document.querySelector('#modal'); m.hidden = true; m.innerHTML = ''; });   // récompense du jour
  await q.click('nav button.more'); await q.waitForSelector('.moresheet'); await q.waitForTimeout(300);
  ok('pas de tuile Admin dans le menu Plus', await q.$('.mtile[data-go=admin]') === null && !(await q.textContent('.moresheet')).includes('Admin'));
  await q.click('#mo-x'); await q.click('nav button.more'); await q.click('.mtile[data-go=settings]'); await q.waitForTimeout(400);
  ok('pas de bouton Administration dans les réglages', await q.$('#pf-admin') === null && await q.$('#pf-test') === null);
  await q.click('#pf-close');
  await q.evaluate(() => { tab = 'admin'; render(); }); await q.waitForTimeout(900);
  ok('écran admin forcé à la main : refusé', await q.$('#adm-tabs') === null);
  const bad = [];
  for (const [m, p] of [['GET', '/api/admin/overview'], ['GET', '/api/admin/stats'], ['GET', '/api/admin/economy'], ['GET', '/api/admin/logs'], ['POST', '/api/admin/run'], ['POST', '/api/admin/lot'], ['POST', '/api/admin/announce'], ['GET', '/api/admin/fights'], ['GET', '/api/admin/market']]) {
    const r = await q.evaluate(async ([m, p, tok]) => (await fetch(p, { method: m, headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: m === 'POST' ? '{}' : undefined })).status, [m, p, B]);
    if (r !== 403) bad.push(m + ' ' + p + ' -> ' + r);
  }
  ok('toutes les routes admin renvoient 403 à un joueur ordinaire', bad.length === 0, J(bad));
  ok('aucune erreur JavaScript (non admin)', q.errs.length === 0, J(q.errs));
}
await browser.close(); srv.close(); await done();
