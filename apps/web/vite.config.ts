import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig(({mode})=>({plugins:[react(),tailwindcss(),{name:'petunya-website-entry',transformIndexHtml:{order:'pre',handler:html=>mode==='website'?html.replace('/src/main.tsx','/src/website/main.tsx').replace('<title>Petunya Dominion</title>','<title>Petunya Dominion | Download for Windows &amp; Linux</title>'):html}}],server:{host:'0.0.0.0',port:5173,proxy:{'/api':{target:'http://127.0.0.1:3001',changeOrigin:false},'/ws':{target:'ws://127.0.0.1:3001',ws:true,changeOrigin:false}}},build:{chunkSizeWarningLimit:1100}}));
