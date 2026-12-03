// Lancement de Noël en production : le calendrier est ouvert à tous par défaut, « le reste » (jeux, hotte, album, photos, cadeau du 25) reste réservé à l'administrateur tant qu'il n'est pas lancé.
import './api.mjs';
globalThis.__NOEL_LEGACY = false;   // comportement réel (les autres tests gardent l'ancien : fermé par défaut)
const { call, ok, DB, J, done } = globalThis.__T;
const { DOORS, NOEL } = await import('../src/noel.js');
const q = async (sql, ...p) => (await DB.prepare(sql).bind(...p).all()).results;
const mk = async n => { await call(null, 'POST', '/api/register', { name: n, password: 'secret1' }); const [, l] = await call(null, 'POST', '/api/login', { name: n, password: 'secret1' }); return l.token; };
const A = await mk('Alice'); await q("UPDATE users SET is_admin = 1 WHERE name = 'Alice'"); const B = await mk('Bob');
const realNow = Date.now, setDay = d => { Date.now = () => Date.parse(`2026-12-${String(d).padStart(2, '0')}T10:00:00+01:00`); };
const JPG = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]).toString('base64');
const open_ = async tok => (await call(tok, 'GET', '/api/noel'))[1].doors.filter(d => d.openable).map(d => d.n).join();
setDay(2);

console.log('— rien n\'est réglé : le calendrier est ouvert à tous, pas le reste');
let [s, r] = await call(B, 'GET', '/api/noel'); ok('un joueur voit le calendrier ouvert, sans « le reste »', s === 200 && r.on === true && r.extras === false && r.scope === 'all', J([r.on, r.extras, r.scope]));
ok('lancement du 2 décembre : les portes 1 et 2 sont ouvrables', await open_(B) === '1,2');
[s, r] = await call(B, 'GET', '/api/me'); ok('le joueur a l\'indicateur du calendrier mais pas celui du reste', r.noel === 1 && r.noelx === undefined, J([r.noel, r.noelx]));
[s, r] = await call(B, 'POST', '/api/noel/door', { n: 1 }); ok('la porte 1 s\'ouvre pour un joueur', s === 200 && r.reward.coins === DOORS[0].coins, J([s, r]));
[s, r] = await call(B, 'POST', '/api/noel/door', { n: 2 }); ok('la porte 2 aussi', s === 200);
for (const [m, path, body] of [['GET', '/api/noel/snow?n=2'], ['GET', '/api/noel/atel?n=2'], ['GET', '/api/noel/hotte'], ['POST', '/api/noel/hotte', { n: 1 }], ['POST', '/api/noel/gift', {}]]) {
  [s, r] = await call(B, m, path, body); ok(`« le reste » fermé pour un joueur : ${m} ${path.split('?')[0]} refusé`, s === 403, J([s, r.error]));
}
console.log('— photos : ouvertes dès le calendrier, validées par l\'administrateur, jamais visibles des autres');
[s, r] = await call(B, 'GET', '/api/noel'); ok('l\'état du calendrier indique que l\'envoi de photos est ouvert, avec la date limite', r.photos.open === true && r.photos.until === Date.parse('2026-12-09T23:59:59+01:00'), J(r.photos));
[s, r] = await call(B, 'GET', '/api/noel/photo'); ok('un joueur peut accéder à l\'envoi de photo sans « le reste »', s === 200 && r.open === true && r.sent === false, J([s, r]));
[s, r] = await call(B, 'POST', '/api/noel/photo', { data: JPG }); ok('envoi sans accepter les conditions : refusé', s === 400);
[s, r] = await call(B, 'POST', '/api/noel/photo', { data: JPG, consent: true }); ok('envoi avec consentement : « en attente »', s === 200 && r.status === 'pending', J(r));
const CL = await mk('Eva');
[s, r] = await call(CL, 'GET', '/api/noel/photo'); ok('un autre joueur ne voit pas la photo des autres (il n\'a rien envoyé)', r.sent === false && r.status === null);
[s] = await call(CL, 'GET', '/api/noel/photo-img/' + (await q("SELECT id FROM users WHERE name = 'Bob'"))[0].id); ok('la photo d\'un joueur est inaccessible aux autres joueurs', s === 403);
[s] = await call(B, 'GET', '/api/noel/photo-img/' + (await q("SELECT id FROM users WHERE name = 'Bob'"))[0].id); ok('… et même à son propriétaire (seul l\'administrateur la voit)', s === 403);
[s, r] = await call(A, 'POST', '/api/noel/photos-open', { open: false }); [s, r] = await call(B, 'GET', '/api/noel/photo'); ok('l\'administrateur peut fermer l\'envoi de photos', s === 403);
[s, r] = await call(B, 'GET', '/api/noel'); ok('… l\'état le signale', r.photos.open === false);
[s, r] = await call(A, 'POST', '/api/noel/photos-open', { open: true }); [s, r] = await call(B, 'GET', '/api/noel/photo'); ok('… et la rouvrir', s === 200 && r.sent === true);
setDay(10);
[s, r] = await call(B, 'GET', '/api/noel/photo'); ok('après le mercredi 9 : le joueur voit toujours sa photo et son statut', s === 200 && r.open === false && r.sent === true && r.status === 'pending', J(r));
[s, r] = await call(CL, 'POST', '/api/noel/photo', { data: JPG, consent: true }); ok('après la date limite : un nouvel envoi est refusé', s === 403 && /date limite/.test(r.error), J([s, r]));
[s, r] = await call(CL, 'GET', '/api/noel/photo'); ok('… et le bloc se ferme pour qui n\'a rien envoyé', r.open === false && r.sent === false);
[s, r] = await call(A, 'POST', '/api/noel/photo-review', { uid: (await q("SELECT id FROM users WHERE name = 'Bob'"))[0].id, decision: 'accept' }); ok('l\'administrateur peut encore valider après la date limite', s === 200);
setDay(2);
[s, r] = await call(B, 'GET', '/api/albums'); ok('l\'album de Noël est invisible pour un joueur', !r.albums.some(a => a.id === 'noel'));
[s, r] = await call(B, 'GET', '/api/noel/gift'); ok('cadeau du 25 : indisponible', r.available === false);
[s, r] = await call(A, 'GET', '/api/noel'); ok('l\'administrateur voit Noël comme un joueur par défaut (calendrier seul)', r.on === true && r.extras === false && r.xAll === false && r.xPreview === false, J(r));
[s, r] = await call(A, 'GET', '/api/noel/hotte'); ok('… la hotte lui est refusée aussi', s === 403);
[s, r] = await call(A, 'GET', '/api/albums'); ok('… et pas d\'album de Noël', !r.albums.some(a => a.id === 'noel'));
[s, r] = await call(A, 'POST', '/api/noel/set', { on: true, scope: 'all', preview: true }); ok('aperçu du reste activé pour l\'administrateur', s === 200 && r.xPreview === true && r.extras === true, J(r));
[s, r] = await call(A, 'GET', '/api/noel/hotte'); ok('l\'administrateur en aperçu a la hotte', s === 200 && r.pool >= 5, J([s, r]));
[s, r] = await call(B, 'GET', '/api/noel'); ok('… sans que les joueurs voient le reste', r.extras === false);
[s, r] = await call(A, 'GET', '/api/albums'); ok('… et l\'album de Noël pour l\'administrateur', r.albums[0].id === 'noel');

console.log('— rattrapage du lancement tardif (jour de lancement enregistré par défaut : le 2)');
setDay(3); ok('le 3 : la porte 1 reste ouvrable (rattrapage), avec 2 et 3', await open_(await mk('Cleo')) === '1,2,3');
setDay(4); ok('le 4 : retour à la règle normale', await open_(await mk('Dora')) === '3,4');

console.log('— lancer « le reste »');
setDay(5);
[s, r] = await call(B, 'POST', '/api/noel/set', { on: true, scope: 'all', extras: true }); ok('réglage réservé à l\'administrateur', s === 403);
[s, r] = await call(A, 'POST', '/api/noel/set', { on: true, scope: 'all', extras: true }); ok('l\'administrateur lance le reste', s === 200 && r.xAll === true, J(r));
[s, r] = await call(B, 'GET', '/api/noel'); ok('un joueur : « le reste » est ouvert', r.extras === true);
[s, r] = await call(B, 'GET', '/api/me'); ok('indicateur du reste présent', r.noelx === 1);
await q("INSERT INTO event_progress (key, user_id, n) VALUES ('nl:flocons', ?, 200) ON CONFLICT (key, user_id) DO UPDATE SET n = 200", (await q("SELECT id FROM users WHERE name = 'Bob'"))[0].id);
[s, r] = await call(B, 'POST', '/api/noel/hotte', { n: 1 }); ok('hotte accessible à un joueur', s === 200, J([s, r]));
[s, r] = await call(B, 'POST', '/api/noel/photo', { data: JPG, consent: true }); ok('photo déjà acceptée : renvoi refusé (409)', s === 409);
[s, r] = await call(B, 'GET', '/api/albums'); ok('album de Noël visible', r.albums[0].id === 'noel');
[s, r] = await call(A, 'POST', '/api/noel/set', { on: true, scope: 'all', extras: false }); [s, r] = await call(B, 'POST', '/api/noel/hotte', { n: 1 });
ok('« Retirer le reste » : refermé pour les joueurs', s === 403);
[s, r] = await call(A, 'POST', '/api/noel/set', { on: true, scope: 'all' }); [s, r] = await call(B, 'GET', '/api/noel'); ok('relancer le calendrier seul ne rouvre pas le reste', r.extras === false);

console.log('— fermer et réserver');
[s, r] = await call(A, 'POST', '/api/noel/set', { on: true, scope: 'admin' }); [s, r] = await call(B, 'GET', '/api/noel'); ok('« moi seul » : le calendrier disparaît pour les joueurs', r.on === false);
[s, r] = await call(A, 'GET', '/api/noel'); ok('… et reste ouvert pour l\'administrateur', r.on === true);
[s, r] = await call(A, 'POST', '/api/noel/set', { on: false, scope: 'admin' }); [s, r] = await call(A, 'GET', '/api/noel'); ok('« Fermer » : fermé pour tout le monde', r.on === false);
[s, r] = await call(A, 'POST', '/api/noel/set', { on: true, scope: 'all' }); [s, r] = await call(B, 'GET', '/api/noel'); ok('« Lancer pour tous » rouvre le calendrier', r.on === true);
Date.now = realNow;
done();
