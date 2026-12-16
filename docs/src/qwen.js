import {sanitizeSpec} from './spec.js?v=5';
export const DEFAULT_MODEL='Qwen/Qwen3-30B-A3B-Instruct-2507';
export const HF_ENDPOINT='https://router.huggingface.co/v1/chat/completions';
export const SYSTEM_PROMPT='あなたは独創的な3D家具デザイナーです。入力の素材、色、形状、用途、奇妙なアイデアを表現する家具を設計してください。JSONオブジェクトのみ返してください。形式: {"name":"家具名","description":"簡潔な説明","parts":[{"shape":"box|sphere|cylinder|cone|torus|icosahedron のいずれか","size":[幅,高さ,奥行き],"position":[x,y,z],"rotation":[x,y,z のラジアン],"color":"#rrggbb","glow":false}]}。partsは1〜32個、各size=0.05〜4m、position=-4〜4m、rotation=-6.3〜6.3。円環はXY平面、円柱・円錐はY軸が高さ。形状の原点は中心。家具の底は自動的に床に揃う。座面や脚、背もたれ等を別パーツにすると立体的に見える。必要に応じて部品を複数重ね、抽象的なオブジェにもユニークなシルエットを与える。指定された色と大きさを尊重する。色は6桁HEX。コード、URL、Markdown、説明文は出力しない。';
export function validateHFConfig(token,model){
  if(typeof token!=='string'||!/^hf_[A-Za-z0-9]{10,256}$/.test(token))throw Error('Hugging Faceのトークン（hf_…）を入力してください。');
  if(typeof model!=='string'||!/^Qwen\/[A-Za-z0-9._-]{1,100}(?::[a-z0-9-]{1,40})?$/.test(model))throw Error('Qwen/ から始まるモデルIDを入力してください。');
  return {token,model};
}
export function parseFurnitureResponse(data){
  const message=data?.choices?.[0]?.message?.content;
  if(typeof message!=='string'||message.length>100_000)throw Error('モデルの回答を読み取れません。');
  const clean=message.trim().replace(/^<think>[\s\S]*?<\/think>\s*/i,'').replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,'');
  try{return sanitizeSpec(JSON.parse(clean))}catch{throw Error('家具JSONの形式が不正です。指示を少し変えて再試行してください。')}
}
export function hfError(status){
  if(status===401||status===403)return 'Hugging FaceのトークンまたはInference Providersの権限を確認してください。';
  if(status===402)return 'Hugging Faceの利用枠・残高が不足しています。請求設定を確認してください。';
  if(status===404||status===400||status===422)return 'このモデルが現在利用可能か、モデルIDと推論プロバイダーを確認してください。';
  if(status===429)return '推論の利用制限に達しました。時間を置いて再試行してください。';
  if(status>=500)return '推論サービスが一時的に利用できません。時間を置いて再試行してください。';
  return 'Hugging Face APIエラー (HTTP '+status+')';
}
export async function generateHF(config,prompt,fetcher=fetch){
  const {token,model}=validateHFConfig(config.token,config.model);
  if(typeof prompt!=='string'||!prompt.trim()||prompt.length>500)throw Error('プロンプトを1〜500文字で入力してください。');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),90000);
  try{
    let response;try{response=await fetcher(HF_ENDPOINT,{
      method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({model,messages:[{role:'system',content:SYSTEM_PROMPT},{role:'user',content:prompt}],stream:false,temperature:.75,max_tokens:3000}),
      credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal
    })}catch(e){throw Error(controller.signal.aborted?'Qwenの応答がタイムアウトしました。':'Hugging Faceへ接続できませんでした。通信状態やブラウザのクロスオリジン制限を確認してください。')}
    if(!response.ok)throw Error(hfError(response.status));
    let data;try{data=await response.json()}catch{throw Error('Hugging Faceの応答を読み取れませんでした。')}
    return parseFurnitureResponse(data);
  }finally{clearTimeout(timer)}
}
