import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { stripTypeScriptTypes } from 'node:module';

const rootDir = new URL('..', import.meta.url).pathname;
const srcDir = join(rootDir, 'src');
const outDir = join(rootDir, 'dist');

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

function walk(dir) {
  const entries = readdirSync(dir);
  for (const name of entries) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      walk(full);
    } else if (name.endsWith('.ts')) {
      const rel = relative(srcDir, full);
      const outPath = join(outDir, rel.replace(/\.ts$/, '.js'));
      mkdirSync(dirname(outPath), { recursive: true });
      const tsCode = readFileSync(full, 'utf8');
      const jsCode = stripTypeScriptTypes(tsCode, { mode: 'transform' });
      writeFileSync(outPath, jsCode, 'utf8');
      console.log('Compiled:', rel, '->', relative(rootDir, outPath));
    }
  }
}

walk(srcDir);
console.log('Static ESM build complete.');
