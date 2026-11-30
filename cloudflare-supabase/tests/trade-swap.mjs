// Échanges carte contre carte : tout ou rien (une seule transaction), messages précis, plus de cartes « fantômes » à 0 exemplaire.
import './api.mjs';
const { call, ok, DB, J, done } = globalThis.__T;
const q = async (sql, ...p) => (await DB.prepare(sql).bind(...p).all()).results;
const mk = async n => { await call(null, 'POST', '/api/register', { name: n, password: 'secret1' }); const [, l] = await call(null, 'POST', '/api/login', { name: n, password: 'secret1' }); return l.token; };
const A = await mk('Alice'), B = await mk('Bob'), C = await mk('Cleo');
const [alice, bob, cleo] = (await q("SELECT id FROM users WHERE name IN ('Alice','Bob','Cleo') ORDER BY id")).map(x => +x.id);
for (const [id, title, rar] of [[7001, 'Carte Alpha', 'rare'], [7002, 'Carte Beta', 'super'], [7003, 'Carte Gamma', 'rare'], [7004, 'Carte Delta', 'ultra']])
  await q('INSERT INTO cards (id, title, views, rarity, atk, def, shiny, url) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING', id, title, 500, rar, 9, 9, 0, 'u');
const give = (uid, id, n = 1) => q('INSERT INTO inventory (user_id, card_id, qty, acquired, rar, sh, skey, nk, fav) VALUES (?,?,?,1,2,0,2000000500,?,0) ON CONFLICT (user_id, card_id) DO UPDATE SET qty = ?', uid, id, n, 'x', n);
const qty = async (uid, id) => +((await q('SELECT qty FROM inventory WHERE user_id = ? AND card_id = ?', uid, id))[0]?.qty ?? 0);
const row = async (uid, id) => (await q('SELECT qty FROM inventory WHERE user_id = ? AND card_id = ?', uid, id)).length;
const propose = (tok, to, offer, want) => call(tok, 'POST', '/api/trades', { to, offer_card: offer, want_card: want });
const pending = async () => (await q("SELECT id FROM trades WHERE status = 'pending' ORDER BY id")).map(x => +x.id);
await give(alice, 7001); await give(bob, 7002);

console.log('— échange simple');
let [s, r] = await propose(A, bob, 7001, 7002); ok('Alice propose Alpha contre Beta', s === 200, J([s, r]));
let [t] = await pending();
[s, r] = await call(B, 'POST', `/api/trades/${t}/accept`, {}); ok('Bob accepte', s === 200, J([s, r]));
ok('les cartes ont changé de main', await qty(alice, 7001) === 0 && await qty(bob, 7002) === 0 && await qty(alice, 7002) === 1 && await qty(bob, 7001) === 1, J([await qty(alice, 7001), await qty(alice, 7002), await qty(bob, 7001), await qty(bob, 7002)]));
ok('aucune ligne fantôme à 0 exemplaire, échange terminé', (await row(alice, 7001)) === 0 && (await row(bob, 7002)) === 0 && (await q("SELECT status FROM trades WHERE id = ?", t))[0].status === 'done');
[s, r] = await call(B, 'POST', `/api/trades/${t}/accept`, {}); ok('on ne peut pas l\'accepter deux fois', s === 404, J([s, r]));

console.log('— quantités : un exemplaire seulement');
await give(alice, 7003, 3); await give(bob, 7004, 2);
[s] = await propose(A, bob, 7003, 7004); [t] = await pending();
[s] = await call(B, 'POST', `/api/trades/${t}/accept`, {});
ok('avec des doublons, un seul exemplaire part de chaque côté', s === 200 && await qty(alice, 7003) === 2 && await qty(bob, 7004) === 1 && await qty(bob, 7003) === 1 && await qty(alice, 7004) === 1);

console.log('— rien n\'est perdu quand l\'échange est impossible');
await q('DELETE FROM inventory WHERE user_id IN (?,?) AND card_id IN (7001,7002)', alice, bob); await give(alice, 7001); await give(bob, 7002);
[s] = await propose(A, bob, 7001, 7002); [t] = await pending();
await q('DELETE FROM inventory WHERE user_id = ? AND card_id = 7002', bob);          // Bob n'a plus la carte demandée
[s, r] = await call(B, 'POST', `/api/trades/${t}/accept`, {});
ok('le destinataire n\'a plus la carte demandée : refus précis', s === 400 && /Tu n'as plus la carte demandée/.test(r.error), J([s, r]));
ok('la carte de l\'autre joueur n\'est PAS perdue (c\'était le bug)', await qty(alice, 7001) === 1 && await qty(bob, 7001) === 0, J([await qty(alice, 7001), await qty(bob, 7001)]));
ok('l\'échange reste en attente et peut être refusé', (await pending()).includes(t));
await give(bob, 7002);                                                                  // Bob retrouve la carte : l'échange marche à la nouvelle tentative
[s, r] = await call(B, 'POST', `/api/trades/${t}/accept`, {}); ok('nouvelle tentative après avoir retrouvé la carte : réussie', s === 200 && await qty(bob, 7001) === 1 && await qty(alice, 7002) === 1, J([s, r]));
await q('DELETE FROM inventory WHERE user_id IN (?,?) AND card_id IN (7001,7002)', alice, bob); await give(alice, 7001); await give(bob, 7002);
[s] = await propose(A, bob, 7001, 7002); [t] = await pending();
await q('DELETE FROM inventory WHERE user_id = ? AND card_id = 7001', alice);          // Alice n'a plus la carte proposée
[s, r] = await call(B, 'POST', `/api/trades/${t}/accept`, {});
ok('le proposeur n\'a plus la carte : refus qui le nomme', s === 400 && /Alice n'a plus la carte qu'il propose/.test(r.error), J([s, r]));
ok('la carte de Bob n\'est pas perdue', await qty(bob, 7002) === 1 && await qty(alice, 7002) === 0);
[s] = await call(B, 'POST', `/api/trades/${t}/decline`, {}); ok('l\'échange bloqué peut être refusé', s === 200 && !(await pending()).includes(t));

console.log('— deux acceptations en même temps');
await q('DELETE FROM inventory WHERE user_id IN (?,?) AND card_id IN (7001,7002)', alice, bob); await give(alice, 7001); await give(bob, 7002);
[s] = await propose(A, bob, 7001, 7002); [t] = await pending();
const both = await Promise.all([call(B, 'POST', `/api/trades/${t}/accept`, {}), call(B, 'POST', `/api/trades/${t}/accept`, {})]);
ok('double clic : un seul passe, l\'autre est refusé', both.filter(x => x[0] === 200).length === 1 && both.filter(x => x[0] === 404).length === 1, J(both.map(x => x[0])));
ok('double clic : les cartes ne sont ni dupliquées ni perdues', await qty(alice, 7002) === 1 && await qty(bob, 7001) === 1 && await qty(alice, 7001) === 0 && await qty(bob, 7002) === 0);

console.log('— propositions en double');
await q('DELETE FROM inventory WHERE user_id IN (?,?) AND card_id IN (7001,7002)', alice, bob); await give(alice, 7001); await give(bob, 7002);
await propose(A, bob, 7001, 7002); await propose(A, bob, 7001, 7002); const [t1, t2] = await pending();
[s] = await call(B, 'POST', `/api/trades/${t1}/accept`, {}); [s, r] = await call(B, 'POST', `/api/trades/${t2}/accept`, {});
ok('une proposition en double échoue proprement après la première (rien n\'est perdu)', s === 400 && await qty(alice, 7002) === 1 && await qty(bob, 7001) === 1 && await qty(alice, 7001) === 0, J([s, r]));

console.log('— cartes fantômes (0 exemplaire)');
await q('INSERT INTO inventory (user_id, card_id, qty, acquired, rar, sh, skey, nk, fav) VALUES (?,?,0,1,2,0,1,?,0) ON CONFLICT (user_id, card_id) DO UPDATE SET qty = 0', cleo, 7004, 'x');
[s, r] = await call(A, 'GET', '/api/players/' + cleo + '/cards'); ok('une ligne à 0 exemplaire n\'est pas listée dans les cartes d\'un joueur', !r.cards.some(c => c.id === 7004), J(r.cards.map(c => c.id)));
[s, r] = await propose(A, cleo, 7002, 7004); ok('on ne peut pas demander une carte que le joueur n\'a plus', s === 400, J([s, r]));
[s, r] = await propose(C, alice, 7004, 7002); ok('on ne peut pas proposer une carte qu\'on n\'a plus', s === 400, J([s, r]));

console.log('— échange de la même carte des deux côtés');
await give(alice, 7003, 1); await give(bob, 7003, 1);
[s] = await propose(A, bob, 7003, 7003); const tt = (await pending()).at(-1);
[s] = await call(B, 'POST', `/api/trades/${tt}/accept`, {}); ok('même carte des deux côtés : chacun garde un exemplaire', s === 200 && await qty(alice, 7003) === 1 && await qty(bob, 7003) === 1, J([s, await qty(alice, 7003), await qty(bob, 7003)]));
ok('jamais de ligne à 0 exemplaire après les échanges', (await q('SELECT COUNT(*) n FROM inventory WHERE qty <= 0 AND card_id BETWEEN 7001 AND 7004 AND user_id <> ?', cleo))[0].n == 0);
done();
