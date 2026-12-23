// Lance tous les tests l'un après l'autre : npm test
import { spawnSync } from 'node:child_process';
let bad = 0;
for (const f of ['smoke', 'packguard', 'reserve-empty', 'chrono', 'speed', 'escaped-error', 'logexport', 'frame', 'regen-check', 'open-light', 'event-end', 'noel', 'noel-launch', 'noel-cards', 'trade-swap', 'forced-card', 'snow', 'atelier', 'legend-unique', 'transport', 'migrate', 'run', 'security', 'economy', 'bots', 'unique', 'pool', 'feed', 'tradesale', 'camp', 'plan', 'commu', 'commu-scope', 'pause', 'notice', 'pending', 'investigate', 'ipshare', 'ban', 'maint', 'packlock', 'pvcache', 'bourse-cron', 'commu-packs', 'commu-games', 'market', 'seasonzero', 'events', 'sanctions', 'reset', 'prank', 'aiq', 'shiny', 'bets', 'lobby', 'tourney', 'stake']) {
  console.log(`\n===== ${f} =====`);
  const r = spawnSync('node', ['--no-warnings', new URL(`./${f}.mjs`, import.meta.url).pathname], { stdio: 'inherit' });
  if (r.status !== 0) { bad++; console.log(`>>> ${f} : ÉCHEC`); }
}
console.log(bad ? `\n${bad} fichier(s) de tests en échec` : '\nTOUS LES TESTS PASSENT');
process.exit(bad ? 1 : 0);
