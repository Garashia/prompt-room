import http from 'node:http';
import {readFile,realpath} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const port=Number(process.env.PORT||8080);
const host=process.env.HOST||'127.0.0.1';
const dist=await realpath(resolve('dist'));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.wasm':'application/wasm'};
const csp=["default-src 'self'","script-src 'self' https://cdn.jsdelivr.net 'wasm-unsafe-eval'","style-src 'self' 'unsafe-inline'","connect-src 'self' https://cdn.jsdelivr.net https://huggingface.co https://*.huggingface.co https://*.hf.co","worker-src 'self' blob:","img-src 'self' data: blob:","font-src 'self' data:","object-src 'none'","base-uri 'none'","form-action 'none'","frame-ancestors 'none'"].join('; ');
const headers={'Content-Security-Policy':csp,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=()'};
function error(res,status){res.writeHead(status,{...headers,'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end(http.STATUS_CODES[status])}
const server=http.createServer(async(req,res)=>{
 try{
   if(req.method!=='GET'&&req.method!=='HEAD')return error(res,405);
   const path=new URL(req.url,'http://localhost').pathname;
   const file=resolve(dist,'.'+decodeURIComponent(path==='/'?'/index.html':path));
   if(!file.startsWith(dist+sep))return error(res,403);
   try{
    const actual=await realpath(file);
    if(!actual.startsWith(dist+sep))return error(res,403);
    const data=await readFile(actual);
    res.writeHead(200,{...headers,'Content-Type':mime[extname(actual)]||'application/octet-stream','Cache-Control':extname(actual)==='.html'?'no-cache':'public, max-age=3600'});
    res.end(req.method==='HEAD'?undefined:data);
   }catch{return error(res,404)}
 }catch{return error(res,400)}
});
server.listen(port,host,()=>console.log('Prompt Room static server listening on '+host+':'+port));
