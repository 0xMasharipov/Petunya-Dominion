import {build} from 'esbuild';
export async function buildDesktopRenderProbe(outfile='apps/web/dist/desktop-render-probe.js'){
 await build({entryPoints:['tools/desktop-render-probe.ts'],bundle:true,format:'esm',platform:'browser',outfile});
}
if(process.argv[1]?.endsWith('build-desktop-render-probe.mjs'))await buildDesktopRenderProbe();
