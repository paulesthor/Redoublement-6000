// Chronomètre détaillé des requêtes de l'administrateur : où passe le temps (base, fichiers du catalogue, salon temps réel) ? Résultat dans le journal (type « chrono »).
// Sur Cloudflare l'horloge n'avance que pendant les attentes (base, réseau) : le calcul pur n'apparaît pas ici, il se lit dans les statistiques CPU de Cloudflare.
import { extendEnv } from './pg.js';
/** Seul ce compte est chronométré : aucun coût pour les autres joueurs. */
const WHO = 'clodo033';
const SKIP = /^(POST \/api\/clientlog|GET \/api\/admin\/logs.*)$/;
export const chronoOn = (user, label) => !!user?.is_admin && String(user.name).toLowerCase() === WHO && !SKIP.test(label);
const short = sql => String(sql ?? '?').replace(/\s+/g, ' ').trim().slice(0, 60);
/** Copie de `env` qui note le début et la durée de chaque appel dans ch.steps. ch = { t0, steps: [] } */
export function chronoEnv(env, ch) {
  const time = async (type, what, fn) => { const t = Date.now(); try { return await fn(); } finally { ch.steps.push({ type, what, at: t - ch.t0, ms: Date.now() - t }); } };
  const wrap = (s, sql) => ({
    _s: s, _sql: sql, bind: (...a) => wrap(s.bind(...a), sql),
    ...Object.fromEntries(['run', 'all', 'first', 'raw'].map(k => [k, (...a) => time('base', short(sql), () => s[k](...a))])),
  });
  const extra = { DB: {
    prepare: sql => wrap(env.DB.prepare(sql), sql), exec: sql => time('base', short(sql), () => env.DB.exec(sql)),
    batch: list => time('base', `lot de ${list.length} : ${short(list[0]?._sql)}`, () => env.DB.batch(list.map(x => x._s ?? x))),
  } };
  if (env.ASSETS) extra.ASSETS = { fetch: r => time('fichier', new URL(typeof r === 'string' ? r : r.url).pathname, () => env.ASSETS.fetch(r)) };
  return extendEnv(env, extra);
}
/** Temps réellement passé à attendre (les appels simultanés ne comptent qu'une fois). */
const busy = steps => { let sum = 0, end = 0; for (const s of [...steps].sort((a, b) => a.at - b.at)) { const from = Math.max(s.at, end), to = s.at + s.ms; if (to > from) { sum += to - from; end = to; } } return sum; };
/** Résumé d'une ligne : totaux, puis les étapes les plus longues dans l'ordre où elles ont eu lieu (+début durée). */
export function chronoText(ch, total) {
  const of = t => ch.steps.filter(s => s.type === t), base = of('base'), files = of('fichier');
  const top = [...ch.steps].sort((a, b) => b.ms - a.ms).slice(0, 8).sort((a, b) => a.at - b.at);
  return `total ${total} ms · connexion ${ch.auth ?? 0} · base ${busy(base)} (${base.length} requête(s)) · fichiers ${busy(files)} (${files.length}) · autre ${Math.max(0, total - (ch.auth ?? 0) - busy(ch.steps))}`
    + top.map(s => ` | +${s.at} : ${s.ms} ms ${s.what}`).join('');
}
