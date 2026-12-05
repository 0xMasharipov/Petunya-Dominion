import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const websiteSchema={
 '@context':'https://schema.org',
 '@graph':[
  {'@type':'Person','@id':'https://masharipov.com/#person',name:'Zinurbek Masharipov',alternateName:'0xMasharipov',url:'https://masharipov.com',sameAs:['https://github.com/0xMasharipov']},
  {'@type':'VideoGame','@id':'https://petunya.online/#game',name:'Petunya Dominion',url:'https://petunya.online',image:'https://petunya.online/assets/website/cinematic-v2/hero-1920.webp',description:'An independent historical island strategy game and portfolio project by Zinurbek Masharipov (0xMasharipov), in active development.',creator:{'@id':'https://masharipov.com/#person'},genre:['Strategy','City building','Naval strategy'],gamePlatform:['Windows','Linux','macOS'],operatingSystem:['Windows','Linux','macOS'],isAccessibleForFree:true,inLanguage:['en','tr'],creativeWorkStatus:'In development'},
  {'@type':'WebSite','@id':'https://petunya.online/#website',url:'https://petunya.online',name:'Petunya Dominion',about:{'@id':'https://petunya.online/#game'},creator:{'@id':'https://masharipov.com/#person'}}
 ]
};
function websiteHtml(html:string){
 return html.replace('/src/main.tsx','/src/website/main.tsx')
  .replaceAll('/assets/dominion/harbor-1280.webp','/assets/website/cinematic-v2/hero-1280.webp')
  .replaceAll('/assets/dominion/harbor-1920.webp','/assets/website/cinematic-v2/hero-1920.webp')
  .replaceAll('/assets/dominion/wordmark-v4.png','/assets/website/wordmark.webp')
  .replaceAll('rel="preload" as="image"','rel="preload" as="image" fetchpriority="high"')
  .replace('<meta name="theme-color" content="#0A1721" />','<meta name="theme-color" content="#0a1917" />')
  .replace('<meta name="description" content="Download Petunya Dominion for Windows, Linux and macOS. Build island cities, command trade fleets, and play cross-platform multiplayer with friends." />','<meta name="description" content="Build your dominion. An independent island strategy game by Zinurbek Masharipov (0xMasharipov), in active development. Play free on Windows, Linux and macOS." />')
  .replace('<meta property="og:description" content="Build your nation. Command the seas. Available for Windows, Linux and macOS." />','<meta property="og:description" content="An independent island strategy game by Zinurbek Masharipov (0xMasharipov). In active development. Free on Windows, Linux and macOS." />')
  .replace('<title>Petunya Dominion</title>','<title>Petunya Dominion | Build Your Dominion</title>')
  .replace('</head>',`<link rel="author" href="https://masharipov.com" />\n    <link rel="alternate" type="text/plain" href="/llms.txt" title="Project information for agents" />\n    <script type="application/ld+json">${JSON.stringify(websiteSchema)}</script>\n  </head>`);
}
export default defineConfig(({mode})=>({
 plugins:[react(),tailwindcss(),{name:'petunya-website-entry',transformIndexHtml:{order:'pre',handler:html=>mode==='website'?websiteHtml(html):html}}],
 server:{host:'0.0.0.0',port:5173,proxy:{'/api':{target:'http://127.0.0.1:3001',changeOrigin:false},'/ws':{target:'ws://127.0.0.1:3001',ws:true,changeOrigin:false}}},
 build:{chunkSizeWarningLimit:1100}
}));
