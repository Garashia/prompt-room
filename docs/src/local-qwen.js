import {LOCAL_CACHE,localOptions} from './local-qwen-spec.js?v=6';
export class LocalQwen {
 constructor(onStatus=()=>{}){this.worker=null;this.pending=null;this.device=null;this.onStatus=onStatus}
 get ready(){return !!this.worker&&!!this.device}
 async load(device){
  localOptions(device);this.stop();
  const worker=new Worker(new URL('./local-qwen-worker.js?v=6',import.meta.url),{type:'module'});
  this.worker=worker;
  worker.onmessage=({data:m})=>{
   if(worker!==this.worker)return;
   if(m.type==='progress'){this.onStatus(m.message);return}
   if(m.type==='ready'){this.device=m.device;this.pending?.resolve();this.pending=null}
   else if(m.type==='result'){this.pending?.resolve(m.spec);this.pending=null}
   else if(m.type==='error'){this.pending?.reject(Error(m.message));this.pending=null}
  };
  worker.onerror=()=>{if(worker===this.worker){this.pending?.reject(Error('モデルを起動できません。メモリ不足・通信・対応端末を確認してください。'));this.pending=null;this.stop()}};
  try{await this.request({type:'load',device})}catch(e){this.stop();throw e}
 }
 request(message){if(!this.worker)return Promise.reject(Error('ローカルQwenが起動していません。'));if(this.pending)return Promise.reject(Error('ローカルQwenが処理中です。'));return new Promise((resolve,reject)=>{this.pending={resolve,reject};this.worker.postMessage(message)})}
 generate(prompt){return this.request({type:'generate',prompt})}
 stop(){this.worker?.terminate();this.worker=null;this.device=null;if(this.pending){this.pending.reject(Error('ローカルQwenを停止しました。'));this.pending=null}}
 async removeCache(){this.stop();if(typeof caches==='undefined')throw Error('ブラウザがキャッシュ管理に対応していません。');await caches.delete(LOCAL_CACHE)}
}
