import {spawnSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
if (args.length && (args.length !== 1 || args[0] !== '--all')) {
  console.error('用法：npm test 或 npm run test:all');
  process.exit(1);
}

function run(files, cwd = root, timeout = 120000) {
  const result = spawnSync(process.execPath, [
    '--test', '--test-concurrency=2', '--test-timeout=20000',
    ...files.map(file => resolve(root, 'tests', file)),
  ], {cwd, stdio: 'inherit', timeout});
  if (result.error) console.error('測試未完成：', result.error.message);
  return result.status ?? 1;
}

if (args.length) {
  console.error('完整歷史測試包含舊版目錄、版號、Git 歷史與大型資料斷言。');
  const all = readdirSync(resolve(root, 'tests')).filter(file => file.endsWith('.test.mjs')).sort();
  process.exit(run(all, root, 300000));
}

const portal = run([
  'portal-foundation.test.mjs', 'portal-regressions.test.mjs',
  'portal-home-intro.test.mjs', 'works-arrow-068r3.test.mjs', 'mascot-drag-064r3.test.mjs',
  'news-network-time.test.mjs', 'weather-warning-update.test.mjs', 'weather-025.test.mjs', 'release-071r11.test.mjs', 'creator-workspace-071r13.test.mjs', 'creator-dashboard-072.test.mjs', 'creator-weather-072r2.test.mjs',
  'qr-027.test.mjs', 'bus-028.test.mjs', 'keyboard-064.test.mjs',
  'engine.test.mjs', 'character-merge.test.mjs', 'piano-071r3.test.mjs', 'piano-player-071r4.test.mjs', 'touch-071r6.test.mjs', 'piano-071r7.test.mjs',
]);

// The desktop-capable editor uses its separate dist-editor output.
const games = run([
  '../games/window-room/interface.test.mjs', '../games/window-room/village.test.mjs',
  '../games/star-letter/interface.test.mjs', '../games/star-letter/model.test.mjs',
]);

const editor = run([
  '04012-r2-editor.test.mjs', '04012-r3-backup-entry.test.mjs', '04012-r3-storage.test.mjs',
  '04012-r4-blocks.test.mjs', '04012-r4-debug.test.mjs', '04012-r4-directory.test.mjs',
  '04012-r4-player.test.mjs', '04012-r4-storage.test.mjs', 'import-package.test.mjs',
]);

process.exit(portal || games || editor);
