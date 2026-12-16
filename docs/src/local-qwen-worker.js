import {LOCAL_MODEL,LOCAL_REVISION,LOCAL_CACHE,LOCAL_RUNTIME,LOCAL_SYSTEM,localOptions,parseLocalOutput} from './local-qwen-spec.js?v=6';
let generator=null,busy=false;
const post=(type,data={})=>self.postMessage({type,...data});
self.onmessage=async({data:m})=>{
 if(busy)return;
 busy=true;
 try{
  if(m.type==='load'){
   const opts=localOptions(m.device);
   if(opts.device==='webgpu'){
    const adapter=await self.navigator.gpu?.requestAdapter();
    if(!adapter||!adapter.features.has('shader-f16'))throw Error('この端末ではWebGPUのFP16が使えません。CPUモードを選んでください。');
   }
   post('progress',{message:'推論ライブラリを読み込み中…'});
   const {pipeline,env}=await import(/* @vite-ignore */ LOCAL_RUNTIME);
   env.allowLocalModels=false;
   // Separate cache permits removing only this game's model without clearing other site data.
   if(typeof caches!=='undefined'){
    env.useBrowserCache=false;
    env.useCustomCache=true;
    env.customCache=await caches.open(LOCAL_CACHE);
   }
   if(opts.device==='wasm'&&env.backends?.onnx?.wasm)env.backends.onnx.wasm.numThreads=1;
   generator=await pipeline('text-generation',LOCAL_MODEL,{
    ...opts,revision:LOCAL_REVISION,
    progress_callback(p){
     const file=String(p.file??'');
     if(p.status==='progress'){
      const pct=Number.isFinite(p.progress)?Math.round(p.progress):null;
      const loaded=Number.isFinite(p.loaded)?(p.loaded/1e6).toFixed(1):null;
      const total=Number.isFinite(p.total)&&p.total>0?(p.total/1e6).toFixed(1):null;
      post('progress',{message:'モデル読込中 '+file+(loaded&&total?' '+loaded+'/'+total+' MB':pct!==null?' '+pct+'%':'')});
     }else if(p.status==='initiate')post('progress',{message:'準備中 '+file});
    }
   });
   post('ready',{device:m.device});
  }else if(m.type==='generate'){
   if(!generator)throw Error('先にローカルQwenを起動してください。');
   if(typeof m.prompt!=='string'||!m.prompt.trim()||m.prompt.length>500)throw Error('指示は1〜500文字で入力してください。');
   const messages=[{role:'system',content:LOCAL_SYSTEM},{role:'user',content:m.prompt}];
   const output=await generator(messages,{max_new_tokens:600,do_sample:true,temperature:.65,top_p:.9,return_full_text:false});
   const spec=parseLocalOutput(output);post('result',{spec});
  }
 }catch(e){post('error',{message:e?.message?.slice(0,240)||'端末内の推論に失敗しました。'})}
 finally{busy=false}
};
