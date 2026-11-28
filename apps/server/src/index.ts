import {createGameServer} from './server.ts';
const app=await createGameServer();const address=await app.listen();console.log('Petunya authoritative server:',address);
let stopping=false;async function stop(){if(stopping)return;stopping=true;await app.close();process.exit(0)}process.on('SIGTERM',stop);process.on('SIGINT',stop);
