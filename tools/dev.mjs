import {spawn} from 'node:child_process';
const children=[spawn(process.execPath,['--import','tsx','apps/server/src/index.ts'],{stdio:'inherit'}),spawn('npm',['run','dev','-w','@petunya/web'],{stdio:'inherit'})];
function stop(){for(const child of children)child.kill('SIGTERM')}
process.on('SIGINT',stop);process.on('SIGTERM',stop);for(const child of children)child.on('exit',code=>{stop();process.exitCode=code??0});
