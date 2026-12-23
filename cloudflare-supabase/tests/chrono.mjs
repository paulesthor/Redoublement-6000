// Chronomètre des requêtes : écrit au journal pour le compte administrateur Clodo033 seulement, sans changer les réponses.
import './api.mjs';
const { call, ok, DB, done, settle } = globalThis.__T;
const q = async (sql, ...p) => (await DB.prepare(sql).bind(...p).all()).results;
const reg = async name => (await call(null, 'POST', '/api/register', { name, password: 'secret1' }))[1].token;
const A = await reg('Clodo033'), C = await reg('AutreAdmin'), B = await reg('Bob');
await q("UPDATE users SET is_admin = 1 WHERE name IN ('Clodo033', 'AutreAdmin')"); await q("UPDATE users SET is_admin = 0 WHERE name = 'Bob'"); await q('UPDATE users SET pack_stock = 10');
for (const t of [A, B, C]) { const [s, r] = await call(t, 'POST', '/api/packs/open', {}); ok('paquet ouvert normalement', s === 200 && r.cards.length === 10, s); }
const [sm, m] = await call(A, 'GET', '/api/me'); ok('/api/me répond normalement', sm === 200 && m.name === 'Clodo033', sm);
await call(A, 'POST', '/api/clientlog', { where: 'x', msg: 'y' });
await settle(); await call(A, 'GET', '/api/admin/logs'); const [s, l] = await call(A, 'GET', '/api/admin/logs?kind=chrono'); await settle();
const rows = l.logs, open = rows.find(x => x.route === 'POST /api/packs/open');
ok('lignes de chrono présentes et filtrables', s === 200 && rows.length >= 2 && rows.every(x => x.kind === 'chrono'), rows.length);
ok('uniquement Clodo033 (ni les joueurs, ni un autre administrateur)', rows.every(x => x.usr === 'Clodo033'), [...new Set(rows.map(x => x.usr))]);
ok('détail complet : total, connexion, base, fichiers, étapes', /^total \d+ ms · connexion \d+ · base \d+ \([1-9]\d* requête\(s\)\) · fichiers \d+ \(\d+\) · autre \d+ \| \+\d+ : \d+ ms /.test(open?.detail), open?.detail);
ok('rapports de l\'appli et lecture du journal non chronométrés', !rows.some(x => /clientlog|admin\/logs/.test(x.route)));
ok('un texte contenant un mot SQL ne bloque pas le journal', !rows.some(x => /returning/i.test(x.detail)));
await call(A, 'POST', '/api/clientlog', { where: 'piege', msg: 'DELETE FROM x RETURNING value' }); await settle(); await call(A, 'GET', '/api/admin/logs');
ok('ligne piégée bien écrite', (await q("SELECT detail FROM logs WHERE route = 'piege'")).length === 1);
console.log(open?.detail);
done();
