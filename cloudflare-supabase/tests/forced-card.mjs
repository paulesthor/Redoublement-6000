// Carte garantie dans le prochain paquet d'un joueur (outil de l'administrateur) : une seule fois, jamais perdue, même si la carte existe déjà.
import './api.mjs';
const { call, ok, DB, J, done, settle } = globalThis.__T;
const { refreshUnique } = await import('../src/unique.js');
const q = async (sql, ...p) => (await DB.prepare(sql).bind(...p).all()).results;
const mk = async n => { await call(null, 'POST', '/api/register', { name: n, password: 'secret1' }); const [, l] = await call(null, 'POST', '/api/login', { name: n, password: 'secret1' }); return l.token; };
const A = await mk('Alice'), B = await mk('Bob'), C = await mk('Cleo');
const [alice, bob, cleo] = (await q("SELECT id FROM users WHERE name IN ('Alice','Bob','Cleo') ORDER BY id")).map(x => +x.id);
await q('UPDATE users SET is_admin = 1 WHERE id = ?', alice); await q('UPDATE users SET pack_stock = 10 WHERE id IN (?,?,?)', alice, bob, cleo);
const NERON = 23105, HEMINGWAY = 67519;
const has = async (uid, id) => +((await q('SELECT qty FROM inventory WHERE user_id = ? AND card_id = ?', uid, id))[0]?.qty ?? 0);

let [s, r] = await call(B, 'POST', '/api/admin/next-card', { name: 'Bob', title: 'Néron' }); ok('réservé à l\'administrateur', s === 403);
[s, r] = await call(A, 'POST', '/api/admin/next-card', { name: 'Personne', title: 'Néron' }); ok('joueur inconnu refusé', s === 404);
[s, r] = await call(A, 'POST', '/api/admin/next-card', { name: 'Bob', title: 'Une page qui nexiste pas xyz' }); ok('titre inconnu refusé', s === 404, J([s, r]));
[s, r] = await call(A, 'POST', '/api/admin/next-card', { name: 'Bob', title: 'Néron' });
ok('carte programmée pour Bob (légendaire, personne ne la possède)', s === 200 && r.ok && r.title === 'Néron' && r.rarity === 'legendary' && r.holders.length === 0, J([s, r]));
[s, r] = await call(A, 'GET', '/api/admin/next-card'); ok('la liste montre la carte en attente', r.pending.length === 1 && r.pending[0].name === 'Bob' && r.pending[0].title === 'Néron', J(r));
[s, r] = await call(C, 'POST', '/api/packs/open', {}); await settle(); ok('le paquet d\'un autre joueur n\'est pas touché', s === 200 && !r.cards.some(c => c.id === NERON) && await has(cleo, NERON) === 0);
[s, r] = await call(B, 'POST', '/api/packs/open', {}); await settle();
ok('le prochain paquet de Bob contient Néron', s === 200 && r.cards.length === 10 && r.cards.some(c => c.id === NERON && c.title === 'Néron'), J(r.cards?.map(c => c.title)));
ok('Néron est dans la collection de Bob', await has(bob, NERON) === 1);
[s, r] = await call(B, 'POST', '/api/packs/open', {}); ok('une seule fois : le paquet suivant n\'a pas Néron en plus', s === 200 && await has(bob, NERON) <= 1 + (r.cards.filter(c => c.id === NERON).length), J([await has(bob, NERON)]));
[s, r] = await call(A, 'GET', '/api/admin/next-card'); ok('plus rien en attente après l\'ouverture', r.pending.length === 0);

console.log('— carte déjà possédée : confirmation, et unicité');
await q("INSERT INTO settings (key, value) VALUES ('unique_on', '1') ON CONFLICT (key) DO UPDATE SET value = '1'"); refreshUnique();
[s, r] = await call(A, 'POST', '/api/admin/next-card', { name: 'Cleo', title: 'Néron' });
ok('Néron est déjà chez Bob : confirmation demandée avec le nom du propriétaire', s === 200 && r.needConfirm === true && r.holders.some(h => h.name === 'Bob'), J(r));
[s, r] = await call(A, 'GET', '/api/admin/next-card'); ok('sans confirmation, rien n\'est programmé', r.pending.length === 0);
[s, r] = await call(A, 'POST', '/api/admin/next-card', { name: 'Cleo', title: 'Néron', confirm: true }); ok('après confirmation : programmée', s === 200 && r.ok);
[s, r] = await call(C, 'POST', '/api/packs/open', {}); await settle();
ok('unicité active : Cleo reçoit quand même Néron (carte garantie)', s === 200 && r.cards.some(c => c.id === NERON) && await has(cleo, NERON) === 1, J(r.cards?.map(c => c.title)));
ok('la carte reste réservée (elle existe)', (await q('SELECT 1 x FROM legend_taken WHERE card_id = ?', NERON)).length === 1);

console.log('— achat d\'un paquet et annulation');
await q('UPDATE users SET coins = 5000 WHERE id IN (?,?)', alice, bob);
[s, r] = await call(A, 'POST', '/api/admin/next-card', { name: 'Bob', title: 'Ernest Hemingway' }); ok('Hemingway programmé pour Bob', s === 200 && r.rarity === 'legendary', J(r));
[s, r] = await call(A, 'POST', '/api/admin/next-card', { name: 'Bob', clear: true }); ok('l\'administrateur peut annuler', s === 200 && r.cleared && (await call(A, 'GET', '/api/admin/next-card'))[1].pending.length === 0);
await call(A, 'POST', '/api/admin/next-card', { name: 'Bob', title: 'Ernest Hemingway' });
[s, r] = await call(B, 'POST', '/api/packs/buy', {}); await settle();
ok('un paquet acheté compte aussi : Bob reçoit Hemingway', s === 200 && r.cards.some(c => c.id === HEMINGWAY) && await has(bob, HEMINGWAY) === 1, J(r.cards?.map(c => c.title)));
console.log('— la carte garantie remplace une carte faible, sans casser le paquet');
await call(A, 'POST', '/api/admin/next-card', { name: 'Alice', title: 'Néron', confirm: true });
[s, r] = await call(A, 'POST', '/api/packs/open', {}); ok('paquet de 10 cartes avec Néron, dans la collection', s === 200 && r.cards.length === 10 && r.cards.some(c => c.id === NERON) && await has(alice, NERON) === 1, J([s, r.error, r.cards?.length, r.cards?.map(c => c.id + ':' + c.title).join('|'), await has(alice, NERON)]));
done();
