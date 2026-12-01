import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const app=JSON.parse(await readFile('apps/desktop/package.json','utf8')),root=JSON.parse(await readFile('package.json','utf8'));
assert.equal(root.version,app.version,'Root and desktop versions must match');assert.match(app.version,/^\d+\.\d+\.\d+$/);assert.equal(process.env.RELEASE_TAG,'v'+app.version,'Release tag must match the desktop package version');console.log('Release version verified: '+app.version);
