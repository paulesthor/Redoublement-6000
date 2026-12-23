// Vitesse : résultats lourds gardés de côté, pastille de la banque sans relire la collection, profil sans tâche de fond dans le même appel, ouvertures sans doublon quand une réponse se perd.
import './api.mjs';
const { call, ok, DB, J, done, settle, worker, env, ctx } = globalThis.__T;
const q = async (sql, ...p) => (await DB.prepare(sql).bind(...p).all()).results;
const B = (await call(null, 'POST', '/api/register', { name: 'Bob', password: 'secret1' }))[1].token, A = (await call(null, 'POST', '/api/register', { name: 'Ada', password: 'secret1' }))[1].token;
await q("UPDATE users SET is_admin = 1 WHERE name = 'Ada'"); await q('UPDATE users SET pack_stock = 40, coins = 5000');
const uid = +(await q("SELECT id FROM users WHERE name = 'Bob'"))[0].id;
const st = async () => (await q('SELECT pack_stock s, coins c, packs_opened o, (SELECT COALESCE(SUM(qty), 0) FROM inventory WHERE user_id = users.id) q FROM users WHERE id = ?', uid))[0];
const mark = async () => +(await q("SELECT COUNT(*) n FROM event_progress WHERE key LIKE 'po:%'"))[0].n;
const ids = r => J(r.cards.map(c => c.id).sort()), raw = async (path, body) => { const r = await worker.fetch(new Request('http://x' + path, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + B }, body: J(body) }), env, ctx); return [r.status, await r.json()]; };
// --- réponse perdue : le nouvel essai rend le même paquet ---
for (const [name, path, extra] of [['stock', '/api/packs/open', {}], ['achat', '/api/packs/buy', {}]]) {
  const b0 = await st(), rid = 'abcdef01' + name; let [s, r] = await call(B, 'POST', path, { ...extra, rid, retry: 0 }); const b1 = await st();
  const [s2, r2] = await call(B, 'POST', path, { ...extra, rid, retry: 1 }), b2 = await st();
  ok(`${name} : le nouvel essai renvoie le même paquet`, s === 200 && s2 === 200 && ids(r) === ids(r2) && r2.cards.length === 10, J([s, s2]));
  ok(`${name} : mêmes « nouvelle carte »`, J(r.cards.map(c => [c.id, !!c.isNew]).sort()) === J(r2.cards.map(c => [c.id, !!c.isNew]).sort()));
  ok(`${name} : un seul paquet consommé`, J(b1) === J(b2) && +b1.o === +b0.o + 1 && +b1.q === +b0.q + 10, J([b0, b1, b2]));
}
{ const [, th] = await call(B, 'GET', '/api/themepacks'), b0 = await st(), body = { theme: th.themes[0].id, rid: 'theme00001', retry: 0 }; const [s, r] = await call(B, 'POST', '/api/themepacks/buy', body), b1 = await st(), [s2, r2] = await call(B, 'POST', '/api/themepacks/buy', { ...body, retry: 2 });
  ok('paquet du jour : même paquet, payé une seule fois', s === 200 && s2 === 200 && ids(r) === ids(r2) && J(await st()) === J(b1) && +b1.c < +b0.c, J([s, s2, r2.error])); }
// deux essais du même paquet arrivent ENSEMBLE : un seul aboutit, l'autre est refusé et remboursé
{ const b0 = await st(); const R = await Promise.all([raw('/api/packs/open', { rid: 'jumeaux001', retry: 0 }), raw('/api/packs/open', { rid: 'jumeaux001', retry: 0 })]); await settle(); const b1 = await st();
  ok('même numéro envoyé deux fois en même temps : un seul paquet consommé', R.filter(x => x[0] === 200).length === 1 && +b1.o === +b0.o + 1 && +b1.s === +b0.s - 1 && +b1.q === +b0.q + 10 && await mark() === 0, J([R.map(x => x[0]), b0, b1])); }
{ const [, tp] = await call(B, 'GET', '/api/themepacks'), b0 = await st(), body = { theme: tp.themes[0].id, rid: 'jumeaux002', retry: 0 }; const R = await Promise.all([raw('/api/themepacks/buy', body), raw('/api/themepacks/buy', body)]); await settle(); const b1 = await st(), good = R.filter(x => x[0] === 200).length;
  ok('paquet du jour en double : un seul reçu, un seul payé, un seul décompté', good === 1 && +b1.q === +b0.q + 10 && +b1.c === +b0.c - tp.price && (await call(B, 'GET', '/api/themepacks'))[1].daily.left === tp.daily.left - 1, J([R.map(x => [x[0], x[1].error]), b0, b1])); }
// ouverture encore en cours : on patiente ; trop vieille : on ouvre
await q('INSERT INTO event_progress (key, user_id, n) VALUES (?,?,?)', `po:o:${Math.floor(Date.now() / 1000)}:encours001`, uid, Math.floor(Date.now() / 1000));
{ const b0 = await st(), [s] = await call(B, 'POST', '/api/packs/open', { rid: 'encours001', retry: 1 }); ok('ouverture encore en cours : « réessaie » (503), rien de consommé', s === 503 && J(b0) === J(await st()), s); }
await q("DELETE FROM event_progress WHERE key LIKE 'po:%'");
// dix ouvertures deux par deux
{ const b0 = await st(); let bad = 0, k = 0; const lane = async () => { while (k < 20) { const [s, r] = await raw('/api/packs/open', { rid: 'lane' + String(k++).padStart(6, '0'), retry: 0 }); if (s !== 200 || r.cards.length !== 10) bad++; } }; await Promise.all([lane(), lane()]); await settle(); const b1 = await st();
  ok('20 paquets deux par deux : 20 consommés, 200 cartes, aucun marqueur oublié', !bad && +b1.s === +b0.s - 20 && +b1.q === +b0.q + 200 && +b1.o === +b0.o + 20 && await mark() === 0, J([bad, b0, b1, await mark()])); }
{ const [s] = await call(B, 'POST', '/api/packs/open', {}); ok('ancienne version de l\'appli (sans numéro) : fonctionne', s === 200, s); }
ok('un joueur ne reçoit jamais le paquet d\'un autre', (await call(A, 'POST', '/api/packs/open', { rid: 'abcdef01stock', retry: 1 }))[1].cards.length === 10 && +(await q("SELECT COUNT(*) n FROM open_log WHERE rid = 'abcdef01stock'"))[0].n === 2);
// --- banque ---
{ const [, f] = await call(B, 'GET', '/api/bank'), [, l] = await call(B, 'GET', '/api/bank?lite=1'); ok('pastille de la banque : même montant que la page', l.dividends.claimable === f.dividends.claimable && f.dividends.claimable > 0, J([l, f.dividends]));
  const [s, c] = await call(B, 'POST', '/api/bank/dividends/claim', {}); ok('récupération du bon montant', s === 200 && c.got === f.dividends.claimable, J(c));
  const { log } = globalThis.__T; void log; ok('déjà récupéré : 0', (await call(B, 'GET', '/api/bank?lite=1'))[1].dividends.claimable === 0); }
globalThis.__CACHE_MS = 300000;
{ const seen = []; const p0 = DB.prepare; DB.prepare = sql => { seen.push(sql); return p0.call(DB, sql); }; const spy = async f => { seen.length = 0; await f(); return seen.slice(); };
  ok('déjà récupéré : la collection n\'est pas relue', !(await spy(() => call(B, 'GET', '/api/bank?lite=1'))).some(x => /FROM inventory/.test(x)));
  await call(B, 'GET', '/api/bank'); ok('page Banque rouverte : la collection n\'est pas relue', !(await spy(() => call(B, 'GET', '/api/bank'))).some(x => /FROM inventory/.test(x)));
  // --- prix moyens ---
  await call(A, 'GET', '/api/album/stats'); const s1 = await spy(() => call(B, 'GET', '/api/album/stats')); ok('Collection : prix moyens non recalculés', !s1.some(x => /AVG\(s\.price\)/.test(x)));
  await q("INSERT INTO sales (card_id, price, ts) SELECT card_id, 777, 1 FROM inventory WHERE rar = 0 LIMIT 5");
  const real = Date.now; Date.now = () => real() + 7 * 3600000; const old = (await call(A, 'GET', '/api/album/stats'))[1]; await settle(); const f2 = +(JSON.parse((await q("SELECT value FROM settings WHERE key = 'keep:rarity_avg'"))[0].value).v.common?.avg || 0);
  Date.now = real; ok('périmés : rendus tout de suite, recalculés derrière', old.rarityAvg && f2 === 777, J([old.rarityAvg, f2]));
  // --- administration ---
  const [so, o1] = await call(A, 'GET', '/api/admin/overview'); await settle(); const [, o2] = await call(A, 'GET', '/api/admin/overview'); const real2 = +(await q('SELECT SUM(qty) n FROM inventory'))[0].n;
  ok('aperçu : répond, totaux justes après le calcul de fond', so === 200 && o1.cards > 0 && o1.owned > 0 && +o2.owned === real2, J([o1.owned, o2.owned, real2]));
  ok('aperçu : plus de recomptage à chaque visite', !(await spy(() => call(A, 'GET', '/api/admin/overview'))).some(x => /SUM\(qty\)/.test(x))); }
done();
