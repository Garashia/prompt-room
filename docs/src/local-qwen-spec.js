import {sanitizeSpec} from './spec.js?v=6';
export const LOCAL_MODEL='onnx-community/Qwen2.5-0.5B-Instruct';
export const LOCAL_REVISION='516c8d04add8a80c5228f32102b57953b8d421a9';
export const LOCAL_CACHE='prompt-room-qwen-model-v1';
export const LOCAL_RUNTIME='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
export function localOptions(device){if(device==='webgpu')return {device:'webgpu',dtype:'q4f16'};if(device==='wasm')return {device:'wasm',dtype:'q8'};throw Error('未対応の推論方式です')}
export const LOCAL_SYSTEM='Design a 3D furniture object for the user. Reply only JSON, no prose. Format: {"name":"name","parts":[["box",[width,height,depth],[x,y,z],"#rrggbb"],["sphere",[w,h,d],[x,y,z],"#rrggbb"]]}. Shapes: box,sphere,cylinder,cone,torus,icosahedron. Parts: 1-8. Size in meters, 0.1-3. Position -3 to 3, y up. Optional fifth item [rx,ry,rz] in radians and sixth true for glow. Use parts to match user color, purpose and style. Example chair: {"name":"chair","parts":[["box",[1,0.15,1],[0,0.6,0],"#884422"],["box",[1,1,0.15],[0,1.1,-0.45],"#884422"],["cylinder",[0.2,0.6,0.2],[0,0.3,0],"#333333"]]}.';
function jsonObject(text){
 let start=-1,depth=0,quoted=false,escaped=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(start<0){if(c==='{'){start=i;depth=1}continue}
  if(quoted){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')quoted=false;continue}
  if(c==='"')quoted=true;else if(c==='{')depth++;else if(c==='}'&&--depth===0)return text.slice(start,i+1);
 }
 throw Error('モデルが完全なJSONを生成できませんでした。短く具体的な指示で再試行してください。');
}
export function parseLocalOutput(output){
 let text=output?.[0]?.generated_text;
 if(Array.isArray(text))text=text.filter(m=>m.role==='assistant').at(-1)?.content;
 if(typeof text!=='string'||text.length>100_000)throw Error('ローカルQwenの回答を読み取れません。');
 const raw=JSON.parse(jsonObject(text));
 if(!Array.isArray(raw.parts)||!raw.parts.length||raw.parts.length>32)throw Error('家具の部品データが不正です。');
 const parts=raw.parts.map(p=>Array.isArray(p)?{shape:p[0],size:p[1],position:p[2],color:p[3],rotation:p[4]??[0,0,0],glow:p[5]===true}:p);
 return sanitizeSpec({name:raw.name,description:raw.description??'端末内のQwenが設計した家具。',parts});
}
