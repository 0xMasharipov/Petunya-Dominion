import {build} from 'esbuild';
await build({entryPoints:['apps/server/src/index.ts','apps/server/src/worker.ts'],outdir:'dist/server',bundle:true,platform:'node',target:'node22',format:'esm',packages:'external',sourcemap:true});
