// Une erreur qui échappe à tout est notée au journal avec son adresse, sans le jeton de connexion.
import './api.mjs';
const { ok, DB, J, done, settle, worker, env, ctx } = globalThis.__T;
const bad = { ...env, LOBBY: { idFromName: () => 'x', get: () => ({ fetch: async () => ({ status: 200, headers: { get() { throw new Error('en-têtes cassés'); }, *[Symbol.iterator]() { throw new Error('en-têtes cassés'); } } }) }) } };
const r = await worker.fetch(new Request('http://x/ws?token=SECRET123'), bad, ctx); await settle();
await worker.fetch(new Request('http://x/api/version'), env, ctx); await settle();
const l = (await DB.prepare("SELECT route, detail FROM logs WHERE detail LIKE 'échappée%'").all()).results;
ok('réponse 500 propre', r.status === 500 && (await r.json()).error === 'Erreur serveur', r.status);
ok('erreur notée avec son adresse', l.length === 1 && l[0].route === 'GET /ws' && /cassés/.test(l[0].detail), J(l));
ok('le jeton de connexion n\'est jamais écrit', !J(l).includes('SECRET123'));
// Deux requêtes ne doivent jamais partager la même file de lectures (Cloudflare coupe alors l'une des deux : erreur 500 immédiate).
const { withDb } = await import('../src/pg.js'), raw = { SUPABASE_URL: 'http://x', SUPABASE_KEY: 'x' };
ok('chaque requête a sa propre file de lectures', withDb(raw).DB !== withDb(raw).DB && !('DB' in raw));
done();
