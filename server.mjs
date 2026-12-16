import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {sanitizeSpec,demoSpec} from './src/spec.js';
const port=Number(process.env.PORT||8080);
const mode=process.env.QWEN_MODE==='qwen'?'qwen':'demo';
const dist=resolve('dist');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
async function body(req){let n=0,buf=[];for await(const c of req){n+=c.length;if(n>4096)throw Error('入力が長すぎます');buf.push(c)}return JSON.parse(Buffer.concat(buf).toString('utf8'))}
const system='あなたは3D家具のデザイナーです。ユーザーの指示を家具として表現し、JSONオブジェクトのみ返してください。形式: {"name":"家具名","description":"簡潔な説明","parts":[{"shape":"box|sphere|cylinder|cone|torus|icosahedron のいずれか","size":[幅,高さ,奥行き],"position":[x,y,z],"rotation":[x,y,z のラジアン],"color":"#rrggbb","glow":false}]}。partsは1〜32個。sizeは各0.05〜4m、positionは各-4〜4m、rotationは各-6.3〜6.3。円環はXY平面、円柱はY軸が高さ。家具の底が自動的に床に揃う。実行コード・URL・Markdownは不要。';
async function qwen(prompt){const base=process.env.QWEN_BASE_URL?.replace(/\/+$/,'');if(!base)throw Error('QWEN_BASE_URL が未設定です');const headers={'Content-Type':'application/json'};if(process.env.QWEN_API_KEY)headers.Authorization='Bearer '+process.env.QWEN_API_KEY;const r=await fetch(base+'/chat/completions',{method:'POST',headers,body:JSON.stringify({model:process.env.QWEN_MODEL||'qwen-plus',messages:[{role:'system',content:system},{role:'user',content:prompt}],temperature:.85,max_tokens:3000}),signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error('Qwen APIエラー ('+r.status+')');const d=await r.json();const content=d.choices?.[0]?.message?.content;if(typeof content!=='string')throw Error('Qwenの回答を読み取れません');return sanitizeSpec(JSON.parse(content.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,'')))}
let pending=0;
const server=http.createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/api/status'&&req.method==='GET')return json(res,200,{mode});
  if(path==='/api/furniture'&&req.method==='POST'){
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return json(res,415,{error:'JSONで送信してください'});
    if(pending>=2)return json(res,429,{error:'生成中です。少し待ってください。'});
    let prompt;try{({prompt}=await body(req));if(typeof prompt!=='string'||!prompt.trim()||prompt.length>500)throw Error()}catch{return json(res,400,{error:'プロンプトは1〜500文字で入力してください'})}
    pending++;try{return json(res,200,{spec:mode==='qwen'?await qwen(prompt):demoSpec(prompt),mode})}catch(e){console.error('generation failed:',e.name);return json(res,502,{error:'家具の生成に失敗しました。API設定・モデル・出力形式を確認してください。'})}finally{pending--}
  }
  if(req.method!=='GET'&&req.method!=='HEAD')return json(res,405,{error:'Method not allowed'});
  const file=resolve(dist,'.'+decodeURIComponent(path==='/'?'/index.html':path));
  if(!file.startsWith(dist+sep))return json(res,403,{error:'Forbidden'});
  try{const data=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:data)}catch{return json(res,404,{error:'Not found'})}
 }catch{return json(res,400,{error:'Bad request'})}
});
server.listen(port,'0.0.0.0',()=>console.log('Prompt Room listening on port '+port+' ('+mode+')'));
