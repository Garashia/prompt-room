// A deliberately small, data-only shape language. AI output is never executed.
export const SHAPES = ['box','sphere','cylinder','cone','torus','icosahedron'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const vec=(v,f,a,b)=>Array.isArray(v)&&v.length===3?v.map((n,i)=>typeof n==='number'&&Number.isFinite(n)?clamp(n,a,b):f[i]):[...f];
const color=(v,f='#b7c8a6')=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:f;
export function sanitizeSpec(raw){
  if(!raw||!Array.isArray(raw.parts)||!raw.parts.length||raw.parts.length>32)throw new Error('形状数は1〜32個にしてください');
  return {name:typeof raw.name==='string'?raw.name.slice(0,80):'謎オブジェ',description:typeof raw.description==='string'?raw.description.slice(0,200):'',parts:raw.parts.map(p=>{
    if(!p||!SHAPES.includes(p.shape))throw new Error('未対応の形状');
    return {shape:p.shape,size:vec(p.size,[1,1,1],.05,4),position:vec(p.position,[0,.5,0],-4,4),rotation:vec(p.rotation,[0,0,0],-6.3,6.3),color:color(p.color),glow:p.glow===true};
  })};
}
const part=(shape,size,position,color,rotation=[0,0,0],glow=false)=>({shape,size,position,color,rotation,glow});
export function demoSpec(prompt){
 const p=prompt.toLowerCase(),name=prompt.trim().slice(0,60);
 let parts,description;
 if(/ソファ|sofa|月|crescent/.test(p)&&!/ランプ|灯|lamp/.test(p)){
   parts=[part('torus',[1.7,.8,.65],[0,.9,0],'#efb86c',[0,0,0]),part('box',[2.2,.25,.85],[0,.4,.1],'#d28f62'),part('cylinder',[.15,.45,.15],[-.8,.2,.1],'#6a5753'),part('cylinder',[.15,.45,.15],[.8,.2,.1],'#6a5753')];description='月を丸ごと座面にしたような謎のソファ。';
 }else if(/机|テーブル|table|desk/.test(p)){
   parts=[part('box',[2,.18,1.1],[0,1.1,0],'#97cbbd'),part('icosahedron',[.65,1.1,.65],[-.6,.55,0],'#78aaec',[0,.3,0],true),part('icosahedron',[.65,1.1,.65],[.6,.55,0],'#9b8de0',[0,.2,0],true)];description='結晶が支柱になった実験的な机。';
 }else if(/ランプ|照明|lamp|土星|light/.test(p)){
   parts=[part('cylinder',[.5,.15,.5],[0,.075,0],'#5c5369'),part('cylinder',[.1,1.6,.1],[0,.85,0],'#a3b5bc'),part('sphere',[.8,.8,.8],[0,1.8,0],'#c5a3f7',[0,0,0],true),part('torus',[1.4,1.4,.4],[0,1.8,0],'#e6c27c',[1.3,0,.3])];description='輪の中で光る小さな惑星。';
 }else if(/椅子|イス|chair/.test(p)){
   parts=[part('cylinder',[.9,.2,.9],[0,.6,0],'#bd7d9c'),part('sphere',[.9,1.2,.3],[0,1.1,-.35],'#d3a3c4'),part('cone',[.7,.6,.7],[0,.3,0],'#93baa4')];description='座り心地が未知数のオブジェ椅子。';
 }else{
   let seed=0;for(const c of p)seed=(Math.imul(seed,31)+c.codePointAt(0))>>>0;
   const shades=['#e5b976','#99c7b2','#a79fe2','#e4a6b6','#9eb5dd'];
   parts=[part('cylinder',[.8,.2,.8],[0,.1,0],'#777b72')];
   for(let i=0;i<4;i++){const k=(seed>>>((i*5)%25))%SHAPES.length;parts.push(part(SHAPES[k],[.65,.65,.65],[Math.sin(seed%6+i)*.35,.45+i*.29,Math.cos(i)*.2],shades[(seed+i)%shades.length],[i*.2,0,i*.3],i===3));}description='入力から組み上げた用途不明の実験オブジェ。';
 }
 const shades=[[/紫|purple/i,'#a78bdf'],[/赤|red/i,'#cf6b6b'],[/青|blue/i,'#6d9bd8'],[/緑|green/i,'#82b98c'],[/ピンク|pink/i,'#e4a6b6'],[/黄色|黄|yellow/i,'#e6c875'],[/白|white/i,'#e8e5df'],[/黒|black/i,'#474951'],[/オレンジ|orange/i,'#e99d64']];
 const chosen=shades.find(([pattern])=>pattern.test(prompt));
 if(chosen)parts=parts.map((part,i)=>i===0||part.glow?{...part,color:chosen[1]}:part);
 if(/巨大|big|large|大き/.test(p))parts=parts.map(part=>({...part,size:part.size.map(n=>n*1.35),position:part.position.map(n=>n*1.35)}));
 else if(/ミニ|小さ|tiny|mini/.test(p))parts=parts.map(part=>({...part,size:part.size.map(n=>n*.65),position:part.position.map(n=>n*.65)}));
 if(/発光|光る|glow/.test(p))parts=parts.map((part,i)=>i===0?{...part,glow:true}:part);
 return sanitizeSpec({name,description,parts});
}
