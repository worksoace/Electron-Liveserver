import * as esbuild from 'esbuild';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const watch = process.argv.includes('--watch');

/** @type {import('esbuild').BuildOptions} */
const extensionBuild = {
  entryPoints: [join(__dirname, 'src/extension.ts')],
  bundle: true,
  outfile: join(__dirname, 'dist/extension.js'),
  external: ['vscode'],
  format: 'cjs',
  platform: 'node',
  target: 'node18',
  sourcemap: true,
  minify: false,
  logLevel: 'info',
};

async function build() {
  mkdirSync(join(__dirname, 'dist'), { recursive: true });

  if (watch) {
    const extensionCtx = await esbuild.context(extensionBuild);
    await extensionCtx.watch();
    console.log('[esbuild] watching for changes...');
  } else {
    await esbuild.build(extensionBuild);
    console.log('[esbuild] build complete');
  }
}

build().catch((error) => {
  console.error(error);
  process.exit(1);
});
