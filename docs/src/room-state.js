import {sanitizeSpec} from './spec.js?v=6';
export const LIMIT=40;
export const number=(v,f,min,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):f;
export function cleanItem(raw){
  if(!raw||typeof raw!=='object')throw Error('家具データが不正です');
  const spec=sanitizeSpec(raw.spec);
  return {id:typeof raw.id==='string'&&/^[a-z0-9-]{1,64}$/i.test(raw.id)?raw.id:null,
    spec,prompt:typeof raw.prompt==='string'?raw.prompt.slice(0,500):null,
    name:typeof raw.name==='string'&&raw.name.trim()?raw.name.trim().slice(0,80):spec.name,
    x:number(raw.x,0,-4,4),z:number(raw.z,0,-4,4),rotation:number(raw.rotation,0,0,Math.PI*2),scale:number(raw.scale,1,.4,1.8)};
}
export function cleanRoom(raw){
  if(!raw||![1,2].includes(raw.version)||!Array.isArray(raw.objects)||raw.objects.length>LIMIT)throw Error('保存形式が不正です');
  const ids=new Set();
  const objects=raw.objects.map(o=>{const x=cleanItem(o);if(!x.id||ids.has(x.id))x.id=null;else ids.add(x.id);return x});
  return {version:2,objects};
}
export function duplicateItem(item){
  const o=cleanItem(item);
  return {...o,id:null,x:number(o.x+(o.x>3.2?-.7:.7),0,-4,4),z:number(o.z+(o.z>3.5?-.5:.5),0,-4,4),name:(o.name.slice(0,74)+' コピー')};
}
export function createHistory(limit=50){
  const undo=[],redo=[];
  return {
    record(before,after){if(JSON.stringify(before)===JSON.stringify(after))return;undo.push(structuredClone(before));if(undo.length>limit)undo.shift();redo.length=0},
    undo(current){if(!undo.length)return null;redo.push(structuredClone(current));return undo.pop()},
    redo(current){if(!redo.length)return null;undo.push(structuredClone(current));return redo.pop()},
    get canUndo(){return undo.length>0},get canRedo(){return redo.length>0}
  };
}
