import CFG from './config.js';
import { extendEnv } from './pg.js';

export const SHINY_OFFSET = 100000000; // id d'une variante shiny = id de la page + SHINY_OFFSET
export const SHARD = 10000;            // pages par fichier de catalogue
export const RANK = Object.fromEntries(CFG.RARITIES.map((r, i) => [r, i]));

export const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

/** Statistiques fixes d'une page (identiques à la version Node : titre + rareté). */
export function stats(title, rarity, shiny = false) {
  const [lo, hi] = shiny ? CFG.SHINY_RANGE : CFG.STAT_RANGE[rarity];
  const best = lo + hash(title + '|best') % (hi - lo + 1);
  const other = Math.round(best * (0.5 + (hash(title + '|other') % 501) / 1000));
  return hash(title + '|side') % 2 === 0 ? { atk: best, def: other } : { atk: other, def: best };
}

export const urlOf = title => 'https://fr.wikipedia.org/wiki/' + encodeURIComponent(title.replace(/ /g, '_'));
export const caseSql = (col, map) => `CASE ${col} ${CFG.RARITIES.map(r => `WHEN '${r}' THEN ${map[r]}`).join(' ')} END`;

/** Limite gratuite de la base atteinte (5 millions de lectures / 100 000 écritures par jour) : D1 renvoie alors une erreur jusqu'à minuit UTC. */
export const isQuotaError = e => e?.status === 402 || /Supabase 402|fair use|quota|exceeded|restricted|read-only|read only/i.test(String(e?.message ?? e));   // Supabase renvoie 402 (ou un message de quota) quand le plan gratuit est dépassé
export const nextResetMs = () => { const d = new Date(); d.setUTCHours(24, 0, 0, 0); return d.getTime(); };
export const QUOTA_MSG = 'Limite de la base de données atteinte : le jeu est ralenti ou suspendu par l’hébergeur. Il revient dès que le quota est rétabli.';
export class HttpError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
export const bad = (msg, code = 400) => { throw new HttpError(code, msg); };
export const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

// ---- accès D1 ----
// Chaque requête comptabilise les lignes lues (limite gratuite : 5 millions par jour) ; le total par type de requête est enregistré dans la table usage (consultable dans l'admin).
const usage = new Map(); let lastFlush = Date.now();
export const track = (sql, rows) => { const k = sql.replace(/\s+/g, ' ').trim().slice(0, 100); const x = usage.get(k) ?? { n: 0, rows: 0 }; x.n++; x.rows += rows || 0; usage.set(k, x); };
export async function flushUsage(env) {
  if (!usage.size || Date.now() - lastFlush < 900000) return;
  lastFlush = Date.now();
  const day = new Date().toISOString().slice(0, 10), items = [...usage]; usage.clear();
  await env.DB.batch(items.map(([k, x]) => env.DB.prepare('INSERT INTO usage (day, sig, n, rows) VALUES (?,?,?,?) ON CONFLICT(day, sig) DO UPDATE SET n = usage.n + excluded.n, rows = usage.rows + excluded.rows').bind(day, k, x.n, x.rows))).catch(() => {});
}
export const one = async (env, sql, ...p) => { const r = await env.DB.prepare(sql).bind(...p).all(); track(sql, r.meta?.rows_read); return r.results[0] ?? null; };
export const all = async (env, sql, ...p) => { const r = await env.DB.prepare(sql).bind(...p).all(); track(sql, r.meta?.rows_read); return r.results; };
export const run = async (env, sql, ...p) => { const r = await env.DB.prepare(sql).bind(...p).run(); track(sql, r.meta?.rows_read); return r; };
export const st = (env, sql, ...p) => env.DB.prepare(sql).bind(...p);          // statement pour env.DB.batch([...])
/** Quelques articles complets pris au hasard (mauvaises réponses des questions) : on part d'un identifiant tiré au hasard au lieu de trier toute la table. */
export async function randomPool(env, n) {
  // les cartes shiny ont un identifiant énorme (article + 100 000 000) : on tire le point de départ parmi les cartes normales seulement, en plusieurs endroits
  const max = (await one(env, 'SELECT MAX(id) m FROM cards WHERE shiny = 0'))?.m ?? 0;
  const sel = 'SELECT id, title, extract, views FROM cards WHERE enriched >= 1 AND shiny = 0 AND length(extract) > 80 AND id ', parts = Math.min(n, 5), per = Math.ceil(n / parts), seen = new Map();
  for (let i = 0; i < parts + 6 && (i < parts || seen.size < n); i++) {   // quelques tirages de rattrapage si des blocs se chevauchent
    const start = Math.floor(Math.random() * max);
    let a = await all(env, sel + '>= ? ORDER BY id LIMIT ?', start, per);
    if (a.length < per) a = [...a, ...await all(env, sel + '< ? ORDER BY id LIMIT ?', start, per - a.length)];
    for (const c of a) seen.set(c.id, c);
  }
  return [...seen.values()].sort(() => Math.random() - .5).slice(0, n);
}
/** Résultat lourd et commun à tous (prix moyens, totaux) : gardé en mémoire et dans settings ; périmé, il est rendu tel quel et recalculé en arrière-plan. `wait` : au tout premier calcul, attendre (sinon null). */
const kept = new Map(), keeping = new Set();
export async function keep(env, ctx, key, maxAge, compute, wait = true) {
  const age = globalThis.__CACHE_MS ?? maxAge, fresh = x => x && Date.now() - x.t < age;
  if (!fresh(kept.get(key))) { try { const r = await one(env, 'SELECT value FROM settings WHERE key = ?', 'keep:' + key); if (r) kept.set(key, JSON.parse(r.value)); } catch { /* pas encore rangé */ } }
  const hit = kept.get(key);
  if (fresh(hit)) return hit.v;
  const redo = async () => {
    const x = { t: Date.now(), v: await compute() }; kept.set(key, x);
    await run(env, 'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', 'keep:' + key, JSON.stringify(x));
    return x.v;
  };
  if ((!hit && wait) || age === 0) return redo();
  if (!keeping.has(key)) { keeping.add(key); ctx.waitUntil(redo().catch(e => console.error('keep ' + key, e?.message)).finally(() => keeping.delete(key))); }
  return hit?.v ?? null;
}
export const placeholders = n => Array(n).fill('?').join(',');
// « beta » est posé sur l'article lui-même, partagé par tous ceux qui en ont un exemplaire : il est retiré ici, seule la collection du fondateur l'affiche (founderBadge)
export const cardRows = async (env, ids) => (ids.length ? (await all(env, `SELECT * FROM cards WHERE id IN (${placeholders(ids.length)})`, ...ids)).map(c => ({ ...c, beta: 0 })) : []);
/** Badge « BÊTA » : gardé seulement sur la carte fondateur du propriétaire uid de cette collection. Lecture faite uniquement si une des cartes porte le badge. */
export async function founderBadge(env, uid, cards) {
  if (!cards.some(c => c.beta)) return cards;
  let mine = null; try { mine = +JSON.parse((await one(env, 'SELECT founder FROM season0_recap WHERE user_id = ?', uid))?.founder ?? '{}').id; } catch { /* bilan illisible : pas de badge */ }
  return cards.map(c => (c.beta && +c.id !== mine ? { ...c, beta: 0 } : c));
}

export const SESSION_MAX_AGE = 180 * 86400000;   // une connexion reste valable 180 jours
export const userFromToken = (env, token) => token
  ? one(env, 'SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.created > ?', token, Date.now() - SESSION_MAX_AGE) : Promise.resolve(null);

export async function hashPw(pw, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 10000 }, key, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export const randomHex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');

/** Envoie un message aux joueurs connectés via le Durable Object (to = id joueur, ou null pour tous). */
export function notify(env, ctx, msg, to = null) {
  const stub = env.LOBBY.get(env.LOBBY.idFromName('main'));
  const p = stub.fetch('https://lobby/push', { method: 'POST', body: JSON.stringify({ to, msg }) }).catch(() => {});
  ctx?.waitUntil(p);
  return p;
}

/** Seau de l'index de recherche (public/catalog/s/N.json) d'un titre : même fonction que scripts/build-search-index.mjs. */
export const searchBucket = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0; return h & 4095; };

// ---- compteur d'activité : qui consomme quoi (par action, par joueur, par requête SQL, par heure) ----
// Clés : 'R:action' | 'U:joueur' | 'T:heure UTC' | 'Q:requête' -> { rq, e4, e5, slow, hms (HTTP) ; tr, nr, nw, r, w, by, ms (base) }
//  rq = requêtes HTTP, e4/e5 = erreurs 4xx/5xx, slow = requêtes > 1,5 s, hms = durée totale ;
//  tr = allers-retours vers Supabase, nr/nw = instructions de lecture/écriture, r/w = lignes lues(renvoyées)/écrites, by = octets renvoyés, ms = temps passé à attendre la base.
const meterAcc = new Map();
const sigOf = sql => sql.slice(0, 160).replace(/\s+/g, ' ').trim().slice(0, 90);   // début seulement : inutile de parcourir un INSERT de plusieurs milliers de caractères
let hourAt = -1, hourVal = '';
const hourTag = () => { const h = Math.floor(Date.now() / 3600000); if (h !== hourAt) { hourAt = h; hourVal = 'T:' + String(new Date().getUTCHours()).padStart(2, '0'); } return hourVal; };
const bump = (keys, add) => {
  for (const k of keys) { let x = meterAcc.get(k); if (!x) { x = {}; meterAcc.set(k, x); } for (const f in add) { const v = add[f]; if (v) x[f] = (x[f] || 0) + v; } }
};
const isRead = sql => /^\s*(select|with|values)\b/i.test(sql);
/** Une instruction SQL terminée (ms = temps de l'aller-retour, trips = 1 pour la première instruction d'un lot). */
function rec(tags, sql, meta, ms = 0, trips = 1) {
  const read = isRead(sql);
  bump([...tags.filter(Boolean), hourTag(), 'Q:' + sigOf(sql)], { tr: trips, nr: read ? 1 : 0, nw: read ? 0 : 1, r: meta?.rows_read || 0, w: meta?.rows_written || 0, by: meta?.bytes || 0, ms });
}
/** Une requête HTTP terminée. */
export function recHttp(tags, ms, status) {
  bump([...tags.filter(Boolean), hourTag()], { rq: 1, hms: ms, e5: status >= 500 ? 1 : 0, e4: status >= 400 && status < 500 ? 1 : 0, slow: ms > 1500 ? 1 : 0 });
}
/** Copie de `env` dont la base compte chaque instruction (lectures/écritures, lignes, octets, durée), rattachée aux étiquettes données (action, joueur). */
export function meter(env, ...tags) {
  if (!env.DB || env.DB.__metered) return env;
  const wrap = (s, sql) => ({
    _s: s, _sql: sql,
    bind: (...a) => wrap(s.bind(...a), sql),
    run: async () => { const t = Date.now(), r = await s.run(); rec(tags, sql, r.meta, Date.now() - t); return r; },
    all: async () => { const t = Date.now(), r = await s.all(); rec(tags, sql, r.meta, Date.now() - t); return r; },
    first: (...a) => s.first(...a), raw: (...a) => s.raw(...a),
  });
  const DB = { __metered: true, prepare: sql => wrap(env.DB.prepare(sql), sql), exec: (...a) => env.DB.exec(...a),
    batch: async list => { const t = Date.now(), res = await env.DB.batch(list.map(x => x._s ?? x)), ms = Date.now() - t; res.forEach((r, i) => rec(tags, list[i]._sql ?? '?', r.meta, i ? 0 : ms, i ? 0 : 1)); return res; } };
  return extendEnv(env, { DB });
}
/** Vide le compteur local et renvoie son contenu. */
export function takeMeter() { const o = [...meterAcc]; meterAcc.clear(); return o; }
