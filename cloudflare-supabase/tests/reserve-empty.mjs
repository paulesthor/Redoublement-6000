// Réserve de cartes vide (beaucoup de paquets ouverts à la suite) : l'ouverture prend des cartes déjà connues en base au lieu de relire les gros fichiers du catalogue
// (350 Ko chacun : au-delà de quelques-uns, le plan gratuit de Cloudflare coupe la requête et l'appli réessaie pendant plus d'une minute).
import './api.mjs';
const { call, ok, DB, J, done, settle, env, ctx } = globalThis.__T;
const { __testHooks } = await import('../src/index.js');
const { stats } = await import('../src/util.js');
const { default: CFG } = await import('../src/config.js');
const q = async (sql, ...p) => (await DB.prepare(sql).bind(...p).all()).results;
const [, a] = await call(null, 'POST', '/api/register', { name: 'Bob', password: 'secret1' }); const B = a.token;
const bob = +(await q("SELECT id FROM users WHERE name = 'Bob'"))[0].id;
const [, z] = await call(null, 'POST', '/api/register', { name: 'Zoe', password: 'secret2' }); void z;
const zoe = +(await q("SELECT id FROM users WHERE name = 'Zoe'"))[0].id;
// compteur des fichiers du catalogue lus (hors meta et albums, lus une fois pour toutes)
let files = 0; const real = env.ASSETS.fetch; env.ASSETS.fetch = async r => { if (/\/catalog\/\d+\.json$/.test(new URL(typeof r === 'string' ? r : r.url).pathname)) files++; return real(r); };
const W = { common: 50.25, uncommon: 20, rare: 20, super: 7, ultra: 2.5, legendary: 0 };   // sans légendaire : leur tirage (unique) n'est pas concerné
const god = CFG.GODPACK_CHANCE; CFG.GODPACK_CHANCE = 0;
const draw = uid => __testHooks.drawCards(env, 'http://x', 10, W, null, null, uid);
const empty = () => q('DELETE FROM reserve');
// 1. base sans aucune carte connue : le tirage du catalogue reste possible
await empty(); await q('DELETE FROM cards WHERE id < 90000000'); let p = await draw(bob);
ok('aucune carte connue : le paquet sort quand même du catalogue', p.length === 10 && files > 0, files);
// 2. cartes connues dans chaque rareté
const N = { common: 200, uncommon: 120, rare: 400, super: 160, ultra: 80 }; const pool = Array.from({ length: 960 }, (_, i) => 1000 + i * 18000).sort(() => Math.random() - .5), rarOf = new Map();   // identifiants étalés comme les vrais articles
for (const [r, n] of Object.entries(N)) { const v = []; for (let i = 0; i < n; i++) { const id = pool.pop(); rarOf.set(id, r); const s = stats('C' + id, r, false); v.push(`(${id}, 'C${id}', 'texte', 'https://img/x.jpg', 10, '${r}', ${s.atk}, ${s.def}, 0, 2)`); } await q(`INSERT INTO cards (id, title, extract, image, views, rarity, atk, def, shiny, enriched) VALUES ${v.join(',')}`); }
// pièges : carte de Noël, carte sans texte, carte shiny : jamais tirées
await q("INSERT INTO cards (id, title, extract, views, rarity, atk, def, shiny, enriched) VALUES (91000001, 'Carte joueur', 'x', 1, 'ultra', 1, 1, 0, 2), (500, 'Sans texte', '', 1, 'ultra', 1, 1, 0, 2), (501, 'Pas prête', 'x', 1, 'ultra', 1, 1, 0, 0), (100000502, 'Shiny', 'x', 1, 'ultra', 1, 1, 1, 2)");
files = 0; const seen = new Map(), count = {}; let dup = 0, bad = 0;
for (let i = 0; i < 300; i++) { p = await draw(zoe); if (new Set(p.map(c => c.id)).size !== 10) dup++; for (const c of p) { count[c.rarity] = (count[c.rarity] || 0) + 1; seen.set(c.id, (seen.get(c.id) || 0) + 1); if (rarOf.get(c.id) !== c.rarity || !c.known) bad++; } }
ok('réserve vide, 300 paquets : aucun fichier du catalogue relu', files === 0, files);
ok('jamais deux fois la même carte dans un paquet', dup === 0, dup);
ok('uniquement des cartes connues, de la bonne rareté (ni Noël, ni shiny, ni incomplètes)', bad === 0, bad);
const pct = r => 100 * (count[r] || 0) / 3000;
ok('taux de drop inchangés', Math.abs(pct('common') - 50.4) < 4 && Math.abs(pct('uncommon') - 20) < 3 && Math.abs(pct('rare') - 20) < 3 && Math.abs(pct('super') - 7) < 2 && Math.abs(pct('ultra') - 2.5) < 1.5, J(count));
ok('tirage varié (pas toujours les mêmes cartes)', [...seen.keys()].filter(i => rarOf.get(i) === 'rare').length > 250, seen.size);
// 3. vraies ouvertures à la suite, comme un joueur qui enchaîne : pas de doublon tant qu'il reste des cartes connues qu'il n'a pas
await q('DELETE FROM reserve'); await q('DELETE FROM prepared'); await q("UPDATE users SET pack_stock = 60, drop_w = ? WHERE id = ?", J(W), bob); files = 0; let failed = 0;
for (let i = 0; i < 30; i++) { const [s, r] = await call(B, 'POST', '/api/packs/open', {}); if (s !== 200 || r.cards.length !== 10 || r.cards.some(c => !c.extract)) failed++; }
await settle();
ok('30 ouvertures réelles réserve vide : toutes réussies, cartes complètes', failed === 0, failed);
ok('30 ouvertures réelles : au plus un fichier relu (la carte recherchée du jour, lue une seule fois)', files <= 1, files);
const inv = await q("SELECT rar, SUM(qty) q, COUNT(*) n FROM inventory WHERE user_id = ? AND card_id < 90000000 GROUP BY rar ORDER BY rar", bob);
ok('aucun doublon : le joueur reçoit des cartes qu\'il n\'a pas', inv.every(r => +r.q === +r.n), J(inv));
ok('30 paquets décomptés', +(await q('SELECT pack_stock s FROM users WHERE id = ?', bob))[0].s === 30);
// 4. la réserve garde la priorité quand elle a des cartes
await q("INSERT INTO reserve (id, rarity, rank) SELECT id, rarity, 1 FROM cards WHERE rarity = 'super' AND shiny = 0 AND id < 90000000 LIMIT 5");
for (let i = 0; i < 40; i++) await draw(zoe);
ok('la réserve est toujours utilisée en premier', +(await q("SELECT COUNT(*) n FROM reserve WHERE rarity = 'super'"))[0].n === 0);
CFG.GODPACK_CHANCE = god; void ctx; done();
