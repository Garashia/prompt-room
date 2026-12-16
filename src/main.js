import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { demoSpec, sanitizeSpec } from './spec.js';
import './style.css';
import {LIMIT,number,cleanRoom,duplicateItem,createHistory} from './room-state.js';
import {DEFAULT_MODEL,validateHFConfig,generateHF} from './qwen.js';
import {LocalQwen} from './local-qwen.js';
const $=id=>document.getElementById(id), view=$('viewport');
const scene=new THREE.Scene();scene.background=new THREE.Color('#374641');scene.fog=new THREE.Fog('#374641',20,42);
const camera=new THREE.PerspectiveCamera(44,1,.1,80);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;view.append(renderer.domElement);
const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.minDistance=5;orbit.maxDistance=22;orbit.maxPolarAngle=Math.PI/2-.07;orbit.enablePan=true;
function resetView(){camera.position.set(11,10,13);orbit.target.set(0,0.8,0);orbit.update()}resetView();
scene.add(new THREE.HemisphereLight('#f9e7d2','#6f897c',2.1));
const sun=new THREE.DirectionalLight('#fff0d7',3.0);sun.position.set(4,9,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:25});sun.shadow.bias=-.0004;scene.add(sun);
const fill=new THREE.DirectionalLight('#a6c4ec',1);fill.position.set(-6,4,-2);scene.add(fill);
function box(w,h,d,x,y,z,col){let m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:col,roughness:.83}));m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=true;scene.add(m);return m}
box(10,.24,10,0,-.12,0,'#b4a38b');box(10,.1,10,0,-.29,0,'#687b73');box(10,3.8,.18,0,1.9,-5,'#c9d6c5');box(.18,3.8,10,-5,1.9,0,'#a7b7a7');
box(9.85,.12,.14,0,.085,-4.86,'#dfdccd');box(.14,.12,9.85,-4.86,.085,0,'#dfdccd');
// Decorative window and a soft architectural frame, not selectable furniture.
box(3.3,2.1,.08,1.7,2.35,-4.87,'#768d99');box(3.05,1.85,.09,1.7,2.35,-4.78,'#e5e9c9');
box(.06,1.9,.1,1.7,2.35,-4.70,'#a6b8ae');box(3.05,.06,.1,1.7,2.35,-4.70,'#a6b8ae');
const grid=new THREE.GridHelper(10,10,'#a79781','#a79781');grid.position.y=.008;grid.material.transparent=true;grid.material.opacity=.18;scene.add(grid);
const objects=[];let selected=null,outline=null,mode='demo',busy=false,moveMode=false,drag=null;
const history=createHistory();
let hfConfig=null,serverMode='demo',hfVerified=false,localLoading=false;
const local=new LocalQwen(message=>{$('local-state').textContent=message});
function geom(s){switch(s){case 'sphere':return new THREE.SphereGeometry(.5,28,20);case 'cylinder':return new THREE.CylinderGeometry(.5,.5,1,28);case 'cone':return new THREE.ConeGeometry(.5,1,28);case 'torus':return new THREE.TorusGeometry(.36,.14,14,48);case 'icosahedron':return new THREE.IcosahedronGeometry(.5,0);default:return new THREE.BoxGeometry(1,1,1)}}
function build(spec){const group=new THREE.Group();const inner=new THREE.Group();group.add(inner);for(const p of spec.parts){const mat=new THREE.MeshStandardMaterial({color:p.color,roughness:.55,metalness:p.glow?.18:.05,emissive:p.glow?p.color:'#000000',emissiveIntensity:p.glow?.4:0});const m=new THREE.Mesh(geom(p.shape),mat);m.position.set(...p.position);m.scale.set(...p.size);m.rotation.set(...p.rotation);m.castShadow=true;m.receiveShadow=true;inner.add(m)}const bounds=new THREE.Box3().setFromObject(inner);inner.position.y-=bounds.min.y;return group}
function id(){return globalThis.crypto?.randomUUID?.()??('item-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2))}
function add(raw,t={},choose=true){
 if(objects.length>=LIMIT)throw Error('家具は40個までです');
 const spec=sanitizeSpec(raw),group=build(spec),entry={id:t.id??id(),spec,group,prompt:typeof t.prompt==='string'?t.prompt:null,name:t.name||spec.name};
 group.position.set(number(t.x,(objects.length%4)*1.3-1.8,-4,4),0,number(t.z,Math.floor(objects.length/4)%4*1.3-1.5,-4,4));group.rotation.y=number(t.rotation,0,0,Math.PI*2);group.scale.setScalar(number(t.scale,1,.4,1.8));group.userData.entry=entry;objects.push(entry);scene.add(group);if(choose)select(entry);else updateList();return entry;
}
function itemData({id,spec,prompt,name,group:g}){return {id,spec,prompt,name,x:g.position.x,z:g.position.z,rotation:g.rotation.y,scale:g.scale.x}}
const serialize=()=>({version:2,objects:objects.map(itemData),selectedId:selected?.id??null});
function updateList(){const list=$('items');list.replaceChildren();$('count').textContent=objects.length+' / '+LIMIT;if(!objects.length){const p=document.createElement('p');p.className='empty';p.textContent='まだ家具がありません。';list.append(p)}for(const e of objects){const b=document.createElement('button');b.className='item'+(selected===e?' active':'');b.setAttribute('aria-pressed',String(selected===e));const swatch=document.createElement('span');swatch.className='swatch';swatch.style.background=e.spec.parts[0].color;const label=document.createElement('span');label.textContent=e.name;b.append(swatch,label);b.onclick=()=>select(e);list.append(b)}}
function refreshOutline(){if(outline){scene.remove(outline);outline.geometry.dispose();outline.material.dispose();outline=null}if(selected){outline=new THREE.BoxHelper(selected.group,'#e2fca5');scene.add(outline)}}
function sync(){const g=selected?.group;const values={x:g?.position.x??0,z:g?.position.z??0,rotation:g?Math.round(THREE.MathUtils.radToDeg(g.rotation.y)):0,scale:g?.scale.x??1};for(const [k,v] of Object.entries(values)){$(k).value=v;$(k+'-out').textContent=k==='rotation'?Math.round(v)+'°':k==='scale'?v.toFixed(2)+'×':v.toFixed(1)}}
function updateButtons(){
 const has=!!selected,hasPrompt=!!$('prompt').value.trim(),full=objects.length>=LIMIT;
 $('controls').disabled=!has||busy;
 for(const k of ['delete','duplicate','furniture-name','reset-transform'])$(k).disabled=!has||busy;
 $('duplicate').disabled||=full;
 $('prompt').disabled=busy;$('new-mode').disabled=busy||!has;
 $('copy-prompt').disabled=!hasPrompt||busy;
 $('generate').textContent=has?'✦ 上書き再生成':'✦ 家具を生成';
 $('generate').disabled=busy||localLoading||!hasPrompt||(!has&&full);
 $('generate-copy').hidden=!has;$('generate-copy').disabled=busy||localLoading||!hasPrompt||full;
 $('undo').disabled=busy||!history.canUndo;$('redo').disabled=busy||!history.canRedo;
 for(const k of ['clear','restore','import'])$(k).disabled=busy;
 document.querySelectorAll('#items button,[data-prompt]').forEach(b=>b.disabled=busy);
 for(const k of ['hf-token','hf-model','hf-connect'])$(k).disabled=busy||localLoading; $('hf-disconnect').disabled=busy||!hfConfig;
 $('local-load').disabled=busy||localLoading||local.ready; $('local-stop').disabled=!localLoading&&!local.ready; $('local-delete').disabled=busy||localLoading; $('local-device').disabled=busy||localLoading||local.ready;
}
function promptContext(){
 $('prompt-context').textContent=selected?'編集中：'+selected.name:'新しい家具を生成';
 $('prompt-context').classList.toggle('editing',!!selected);
 $('prompt-label').textContent=selected?'生成時のプロンプト（書き換え可能）':'どんな家具にする？';
 $('prompt').placeholder=selected?'元のプロンプトが未記録の場合は新しい指示を入力':'例：土星の輪をまとった紫のランプ';
}
function select(e){
 selected=e;$('selected-name').textContent=e?.name??'家具を選択';$('selected-description').textContent=e?.spec.description??'リストまたは3D画面から選べます。';$('furniture-name').value=e?.name??'';
 $('prompt').value=e?.prompt??'';promptContext();
 sync();updateList();refreshOutline();updateButtons();
}
function dispose(group){scene.remove(group);group.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}})}
function remove(e){dispose(e.group);objects.splice(objects.indexOf(e),1)}
function restore(raw){const data=cleanRoom(raw);[...objects].forEach(remove);select(null);data.objects.forEach(o=>add(o.spec,o,false));select(objects.find(o=>o.id===raw.selectedId)??null)}
const status=s=>{ $('status').textContent=s;$('edit-status').textContent=s };
function autosave(){try{localStorage.setItem('prompt-room-auto-v2',JSON.stringify(serialize()))}catch{}}
function commit(before,msg){history.record(before,serialize());updateButtons();autosave();if(msg)status(msg)}
function change(fn,msg){if(busy)return;const before=serialize();fn();commit(before,msg)}
$('undo').onclick=()=>{const state=history.undo(serialize());if(state){restore(state);autosave();status('元に戻しました')}};
$('redo').onclick=()=>{const state=history.redo(serialize());if(state){restore(state);autosave();status('やり直しました')}};
let sliderBefore=null;for(const k of ['x','z','rotation','scale']){$(k).addEventListener('input',()=>{if(!selected||busy)return;sliderBefore??=serialize();const v=Number($(k).value),g=selected.group;if(k==='rotation')g.rotation.y=THREE.MathUtils.degToRad(v);else if(k==='scale')g.scale.setScalar(v);else g.position[k]=v;sync();outline?.update()});$(k).addEventListener('change',()=>{if(sliderBefore){commit(sliderBefore);sliderBefore=null}})}
$('reset-transform').onclick=()=>{if(selected)change(()=>{const g=selected.group;g.position.set(0,0,0);g.rotation.y=0;g.scale.setScalar(1);sync();outline?.update()},'配置をリセットしました')};
$('furniture-name').onchange=()=>{if(!selected||busy)return;const name=$('furniture-name').value.trim().slice(0,80);if(!name){$('furniture-name').value=selected.name;return}change(()=>{selected.name=name;$('selected-name').textContent=name;promptContext();updateList()},'名前を変更しました')};
$('prompt').oninput=updateButtons;
$('new-mode').onclick=()=>{if(!busy){select(null);$('prompt').focus()}};
$('copy-prompt').onclick=async()=>{try{await navigator.clipboard.writeText($('prompt').value);status('プロンプトをコピーしました')}catch{$('prompt').focus();$('prompt').select();status('選択したテキストを手動でコピーしてください')}};
$('duplicate').onclick=()=>{if(selected)change(()=>{const d=duplicateItem(itemData(selected));add(d.spec,d)},'家具を複製しました')};
$('delete').onclick=()=>{if(selected)change(()=>{remove(selected);select(null)},'家具を削除しました')};
$('clear').onclick=()=>{if(objects.length&&confirm('すべての家具を削除しますか？　元に戻すこともできます。'))change(()=>{[...objects].forEach(remove);select(null)},'すべて削除しました')};
$('reset-view').onclick=resetView;
$('move-mode').onclick=()=>{moveMode=!moveMode;orbit.enabled=!moveMode;$('move-mode').setAttribute('aria-pressed',String(moveMode));$('move-mode').textContent=moveMode?'移動中 · 戻る':'家具移動';status(moveMode?'家具をドラッグして移動します':'視点操作に戻りました')};
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);let pointerStart;
function setRay(e){const r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(mouse,camera)}
function pick(){let obj=ray.intersectObjects(objects.map(o=>o.group),true)[0]?.object;while(obj&&!obj.userData.entry)obj=obj.parent;return obj?.userData.entry??null}
renderer.domElement.addEventListener('pointerdown',e=>{if(!e.isPrimary)return;pointerStart={x:e.clientX,y:e.clientY};if(!moveMode||busy)return;setRay(e);const entry=pick(),hit=new THREE.Vector3();select(entry);if(entry&&ray.ray.intersectPlane(plane,hit)){drag={entry,before:serialize(),offset:entry.group.position.clone().sub(hit),pointerId:e.pointerId};renderer.domElement.setPointerCapture(e.pointerId)}});
renderer.domElement.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pointerId)return;setRay(e);const hit=new THREE.Vector3();if(ray.ray.intersectPlane(plane,hit)){hit.add(drag.offset);drag.entry.group.position.set(number(hit.x,0,-4,4),0,number(hit.z,0,-4,4));sync();outline?.update()}});
function finishDrag(e){if(drag&&drag.pointerId===e.pointerId){commit(drag.before,'家具を移動しました');drag=null}}
renderer.domElement.addEventListener('pointercancel',finishDrag);
renderer.domElement.addEventListener('pointerup',e=>{if(!e.isPrimary)return;if(drag){finishDrag(e);return}if(busy||moveMode||!pointerStart||Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y)>5)return;setRay(e);select(pick())});
$('save').onclick=()=>{try{localStorage.setItem('prompt-room-v1',JSON.stringify(serialize()));status('このブラウザに保存しました')}catch{status('保存できませんでした')}};
$('restore').onclick=()=>{try{const s=localStorage.getItem('prompt-room-v1');if(!s)throw Error('保存データがありません');const data=JSON.parse(s);cleanRoom(data);change(()=>restore(data),'保存した部屋を復元しました')}catch(e){status(e.message)}};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(serialize(),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='prompt-room.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('配置JSONを書き出しました')};
$('import').onclick=()=>$('file').click();
$('file').onchange=async()=>{const file=$('file').files[0];$('file').value='';if(!file)return;try{if(file.size>2_000_000)throw Error('ファイルが大きすぎます');const raw=JSON.parse(await file.text());cleanRoom(raw);change(()=>restore(raw),'JSONから部屋を読み込みました')}catch(e){status('読み込み失敗：'+e.message)}};
function renderMode(){
 mode=local.ready?'local':hfConfig?'hf':serverMode;
 $('mode').textContent=mode==='local'?'Qwen · 端末内':mode==='hf'?(hfVerified?'Qwen · HF':'Qwen · 設定済み'):mode==='qwen'?'Qwen · サーバー':'デモモード · AI未接続';
 $('ai-state').textContent=local.ready?'端末内Qwenを使用中（クラウドへ送信しません）':hfConfig?(hfVerified?'Qwen接続確認済み：':'Qwen設定済み。次の生成で接続します：')+hfConfig.model:serverMode==='qwen'?'サーバー経由でQwen利用中。':'デモ利用中。Qwenを使用する場合のみ設定してください。';
 updateButtons();
}
$('hf-model').value=DEFAULT_MODEL;
$('hf-connect').onclick=()=>{try{const token=$('hf-token').value.trim(),model=$('hf-model').value.trim();hfConfig=validateHFConfig(token,model);local.stop();$('local-state').textContent='モデル停止中';hfVerified=false;$('hf-token').value='';renderMode();status('Qwenを設定しました。家具を生成して接続を確認してください。')}catch(e){status(e.message);$('ai-state').textContent=e.message}};
$('hf-disconnect').onclick=()=>{hfConfig=null;hfVerified=false;$('hf-token').value='';renderMode();status('Qwenの個人トークンをメモリから消去しました')};
window.addEventListener('pagehide',()=>{hfConfig=null;hfVerified=false;local.stop();localLoading=false;$('hf-token').value='';$('local-state').textContent='モデル停止中';renderMode()});
if(!navigator.gpu)$('local-device').value='wasm';
$('local-load').onclick=async()=>{
 if(busy||localLoading||local.ready)return;
 hfConfig=null;hfVerified=false;$('hf-token').value='';localLoading=true;renderMode();$('local-state').textContent='モデルの準備を開始します…';
 try{await local.load($('local-device').value);$('local-state').textContent='ローカルQwenが起動しました。家具を生成できます。';status('端末内Qwenが利用可能になりました')}
 catch(e){$('local-state').textContent='起動失敗：'+e.message;status('ローカルQwenを起動できませんでした')}
 finally{localLoading=false;renderMode()}
};
$('local-stop').onclick=()=>{local.stop();localLoading=false;$('local-state').textContent='モデル停止中（キャッシュは保持）';renderMode();status('端末内Qwenを停止しました')};
$('local-delete').onclick=async()=>{if(!confirm('端末に保存したモデルキャッシュを削除しますか？ 次回は再ダウンロードが必要です。'))return;try{await local.removeCache();$('local-state').textContent='モデルキャッシュを削除しました';status('家具データは変更していません')}catch(e){status(e.message)}finally{renderMode()}};

async function checkMode(){try{const r=await fetch('/api/status');if(!r.ok)throw Error();const data=await r.json();serverMode=data.mode==='qwen'?'qwen':'demo'}catch{serverMode='demo'}renderMode()}
async function generateSpec(prompt){
 if(mode==='local')return sanitizeSpec(await local.generate(prompt));
 if(mode==='hf'){const spec=await generateHF(hfConfig,prompt);hfVerified=true;renderMode();return spec}
 if(mode==='qwen'){const r=await fetch('/api/furniture',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt})});const data=await r.json();if(!r.ok)throw Error(data.error??'生成失敗');return sanitizeSpec(data.spec)}
 return demoSpec(prompt);
}
async function generate(prompt,kind,entry=null){
 if(busy||localLoading||!prompt||prompt.length>500)return;
 if(kind!=='replace'&&objects.length>=LIMIT){status('家具は40個までです');return}
 busy=true;updateButtons();status(mode==='demo'?'デモ家具を組み立て中…':mode==='local'?'端末内のQwenが家具を設計中…（端末によって数分かかります）':'Qwenが家具を設計中…（最大90秒）');
 try{const spec=await generateSpec(prompt),before=serialize();
  if(kind==='replace'){if(!objects.includes(entry))throw Error('対象の家具がありません');const old=entry.group,newGroup=build(spec);newGroup.position.copy(old.position);newGroup.rotation.copy(old.rotation);newGroup.scale.copy(old.scale);newGroup.userData.entry=entry;dispose(old);entry.group=newGroup;entry.spec=spec;entry.name=spec.name;entry.prompt=prompt;scene.add(newGroup);select(entry)}
  else if(kind==='newcopy'){const t=duplicateItem(itemData(entry));add(spec,{...t,name:spec.name,prompt})}
  else add(spec,{prompt});
  commit(before,kind==='replace'?'配置を保ったまま再生成しました':'家具を追加しました');
 }catch(e){if(mode==='hf'){hfVerified=false;renderMode();$('ai-state').textContent=e.message}status(e.message)}finally{busy=false;updateButtons()}
}
document.querySelectorAll('[data-prompt]').forEach(b=>b.onclick=()=>{$('prompt').value=b.dataset.prompt;updateButtons();$('prompt').focus()});
$('prompt-form').onsubmit=e=>{e.preventDefault();generate($('prompt').value.trim(),selected?'replace':'create',selected)};
$('generate-copy').onclick=()=>{if(selected)generate($('prompt').value.trim(),'newcopy',selected)};
document.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA'].includes(e.target.tagName)||e.target.isContentEditable||busy)return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();(e.shiftKey?$('redo'):$('undo')).click()}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='d'&&selected){e.preventDefault();$('duplicate').click()}else if(e.key==='Delete'&&selected){e.preventDefault();$('delete').click()}});
new ResizeObserver(()=>{const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}).observe(view);
renderer.setAnimationLoop(()=>{orbit.update();renderer.render(scene,camera)});
let loaded=false;try{const saved=localStorage.getItem('prompt-room-auto-v2')??localStorage.getItem('prompt-room-v1');if(saved){restore(JSON.parse(saved));loaded=true}}catch{}
if(!loaded){for(const [prompt,x,z] of [['三日月みたいなソファ',-2.5,-2],['土星ランプ',2.4,-2],['水晶の机',0,.5]])add(demoSpec(prompt),{x,z,prompt},false);select(null)}checkMode();
