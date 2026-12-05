// Bundles the main process, preload and renderer into dist/. The signing code is
// shared with the website (website/src/lib/pqtx.ts) so both wallets produce
// byte-identical transactions.

import { build } from 'esbuild';
import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const out = join(root, 'dist');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const common = {
  bundle: true,
  minify: false,
  sourcemap: false,
  legalComments: 'none',
  logLevel: 'warning',
  // pqtx.ts lives in website/; let its imports fall back to this package's node_modules.
  nodePaths: [join(root, 'node_modules')],
};

await build({ ...common, entryPoints: [join(root, 'src/main.ts')], outfile: join(out, 'main.cjs'), platform: 'node', format: 'cjs', target: 'node22', external: ['electron'] });
await build({ ...common, entryPoints: [join(root, 'src/preload.ts')], outfile: join(out, 'preload.cjs'), platform: 'node', format: 'cjs', target: 'node22', external: ['electron'] });
await build({ ...common, entryPoints: [join(root, 'src/renderer/app.ts')], outfile: join(out, 'renderer.js'), platform: 'browser', format: 'iife', target: 'chrome140' });
for (const f of ['index.html', 'styles.css']) copyFileSync(join(root, 'src/renderer', f), join(out, f));
console.log('built dist/');
