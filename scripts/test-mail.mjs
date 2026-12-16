import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const require=createRequire(import.meta.url);const dependencyRequire=createRequire(require.resolve('wrangler/package.json'));const {build}=dependencyRequire('esbuild');
await build({entryPoints:['tests/mail.test.ts'],outfile:'tests/.mail-test.mjs',bundle:true,platform:'node',format:'esm',target:'node22',loader:{'.html':'text'},alias:{'cloudflare:sockets':resolve('tests/smtp-fixture.ts'),'cloudflare:workers':resolve('tests/fixtures.ts'),'next/headers':resolve('tests/fixtures.ts'),'next/navigation':resolve('tests/fixtures.ts')},plugins:[{name:'raw-html',setup(b){b.onResolve({filter:/\.html\?raw$/},a=>({path:resolve(a.resolveDir,a.path.slice(0,-4))}))}}]});
await import('../tests/.mail-test.mjs');
