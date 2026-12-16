import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';import {createHash} from 'node:crypto';
import {LOCAL_REVISION} from '../src/local-qwen-spec.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('public and development UI have no cloud token fields or inference endpoint',()=>{
 for(const file of ['index.html','docs/index.html','src/main.js','docs/src/main.js','server.mjs','compose.yaml']){
   assert.doesNotMatch(read(file),/hf-token|router\.huggingface\.co|QWEN_API_KEY|\/api\/furniture|generateHF/);
 }
 assert.equal(existsSync(new URL('../src/qwen.js',import.meta.url)),false);
 assert.equal(existsSync(new URL('../docs/src/qwen.js',import.meta.url)),false);
});
test('development and Docker host port are loopback-only by default',()=>{
 assert.match(read('package.json'),/vite --host 127\.0\.0\.1/);
 assert.match(read('compose.yaml'),/127\.0\.0\.1:8080:8080/);
 assert.equal(JSON.parse(read('package.json')).devDependencies.vite,'6.4.6');
});
test('Pages CSP includes current import map hash and excludes API router',()=>{
 const html=read('docs/index.html'),map=html.match(/<script type="importmap">([^<]+)<\/script>/)[1],hash=createHash('sha256').update(map).digest('base64');
 assert.ok(html.includes("'sha256-"+hash+"'"));
 assert.match(html,/object-src 'none'/);
 assert.doesNotMatch(html,/router\.huggingface\.co/);
 assert.match(LOCAL_REVISION,/^[0-9a-f]{40}$/);
 assert.match(read('src/local-qwen-worker.js'),/revision:LOCAL_REVISION/);
});
