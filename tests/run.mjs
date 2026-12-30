// ACU Nexus 單元測試執行器（在 repo 根目錄執行：node tests/run.mjs）
// 以 esbuild 逐檔打包成 /tmp 下的獨立 mjs，再以子行程執行，避免各檔的 process.exit 互相影響。
import { build } from '../site/node_modules/esbuild/lib/main.js';
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
process.chdir(resolve(here, '..'));

const only = process.argv.slice(2);
const files = readdirSync(join(here))
  .filter((f) => f.startsWith('test_') && f.endsWith('.ts'))
  .filter((f) => only.length === 0 || only.some((k) => f.includes(k)))
  .sort();

if (files.length === 0) {
  console.error('沒有匹配的測試檔');
  process.exit(1);
}

let failed = 0;
for (const f of files) {
  const entry = join(here, f);
  const out = join(tmpdir(), `acu_test_${f.replace(/\.ts$/, '')}.mjs`);
  await build({
    entryPoints: [entry],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: out,
    logLevel: 'silent',
    define: { 'import.meta.env.BASE_URL': '"/"' },
    alias: { 'virtual:private-rx': join(here, 'stubs/virtual-private-rx.ts') },
  });
  console.log(`\n── ${f}`);
  const r = spawnSync(process.execPath, [out], { stdio: 'inherit' });
  if (r.status !== 0) failed++;
}
console.log(`\n===== ${files.length - failed}/${files.length} 個測試檔通過 =====`);
process.exit(failed ? 1 : 0);
