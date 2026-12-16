import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { demoSpec, sanitizeSpec } from './spec.js';
import './style.css';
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
const objects=[];let selected=null;let outline=null;let mode='demo';
function geom(s){switch(s){case 'sphere':return new THREE.SphereGeometry(.5,28,20);case 'cylinder':return new THREE.CylinderGeometry(.5,.5,1,28);case 'cone':return new THREE.ConeGeometry(.5,1,28);case 'torus':return new THREE.TorusGeometry(.36,.14,14,48);case 'icosahedron':return new THREE.IcosahedronGeometry(.5,0);default:return new THREE.BoxGeometry(1,1,1)}}
function build(spec){const group=new THREE.Group();const inner=new THREE.Group();group.add(inner);for(const p of spec.parts){const mat=new THREE.MeshStandardMaterial({color:p.color,roughness:.55,metalness:p.glow?.18:.05,emissive:p.glow?p.color:'#000000',emissiveIntensity:p.glow?.4:0});const m=new THREE.Mesh(geom(p.shape),mat);m.position.set(...p.position);m.scale.set(...p.size);m.rotation.set(...p.rotation);m.castShadow=true;m.receiveShadow=true;inner.add(m)}const bounds=new THREE.Box3().setFromObject(inner);inner.position.y-=bounds.min.y;return group}
function num(v,f,min,max){return typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):f}
function add(raw,t={},choose=true){if(objects.length>=40)throw new Error('家具は40個までです');const spec=sanitizeSpec(raw),group=build(spec),entry={id:crypto.randomUUID(),spec,group};group.position.set(num(t.x,(objects.length%4)*1.3-1.8,-4,4),0,num(t.z,Math.floor(objects.length/4)%4*1.3-1.5,-4,4));group.rotation.y=num(t.rotation,0,0,Math.PI*2);group.scale.setScalar(num(t.scale,1,.4,1.8));group.userData.entry=entry;objects.push(entry);scene.add(group);if(choose)select(entry);else updateList();return entry}
function updateList(){const list=$('items');list.replaceChildren();$('count').textContent=objects.length+' / 40';if(!objects.length){const p=document.createElement('p');p.className='empty';p.textContent='まだ家具がありません。';list.append(p)}for(const e of objects){const b=document.createElement('button');b.className='item'+(selected===e?' active':'');const swatch=document.createElement('span');swatch.className='swatch';swatch.style.background=e.spec.parts[0].color;const label=document.createElement('span');label.textContent=e.spec.name;b.append(swatch,label);b.addEventListener('click',()=>select(e));list.append(b)}}
function refreshOutline(){if(outline){scene.remove(outline);outline.geometry.dispose();outline.material.dispose();outline=null}if(selected){outline=new THREE.BoxHelper(selected.group,'#e2fca5');scene.add(outline)}}
function sync(){const g=selected?.group;const values={x:g?.position.x??0,z:g?.position.z??0,rotation:g?Math.round(THREE.MathUtils.radToDeg(g.rotation.y)):0,scale:g?.scale.x??1};for(const [k,v] of Object.entries(values)){$(k).value=v;$(k+'-out').textContent=k==='rotation'?Math.round(v)+'°':k==='scale'?v.toFixed(2)+'×':v.toFixed(1)}}
function select(e){selected=e;$('selected-name').textContent=e?.spec.name??'家具を選択';$('selected-description').textContent=e?.spec.description??'リストまたは3D画面から選べます。';$('controls').disabled=!e;$('delete').disabled=!e;sync();updateList();refreshOutline()}
for(const k of ['x','z','rotation','scale'])$(k).addEventListener('input',()=>{if(!selected)return;const v=Number($(k).value),g=selected.group;if(k==='rotation')g.rotation.y=THREE.MathUtils.degToRad(v);else if(k==='scale')g.scale.setScalar(v);else g.position[k]=v;sync();outline?.update()});
function remove(e){scene.remove(e.group);e.group.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}});objects.splice(objects.indexOf(e),1)}
$('delete').onclick=()=>{if(selected){remove(selected);select(null)}};
$('clear').onclick=()=>{if(objects.length&&confirm('すべての家具を削除しますか？')){[...objects].forEach(remove);select(null)}};
$('reset-view').onclick=resetView;
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();let pointerStart;
renderer.domElement.addEventListener('pointerdown',e=>{pointerStart={x:e.clientX,y:e.clientY}});
renderer.domElement.addEventListener('pointerup',e=>{if(!pointerStart||Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y)>5)return;const r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(mouse,camera);const hits=ray.intersectObjects(objects.map(o=>o.group),true);let obj=hits[0]?.object;while(obj&&!obj.userData.entry)obj=obj.parent;select(obj?.userData.entry??null)});
const serialize=()=>({version:1,objects:objects.map(({spec,group:g})=>({spec,x:g.position.x,z:g.position.z,rotation:g.rotation.y,scale:g.scale.x}))});
function restore(data){if(data.version!==1||!Array.isArray(data.objects)||data.objects.length>40)throw Error('保存形式が不正です');const clean=data.objects.map(o=>({...o,spec:sanitizeSpec(o.spec)}));[...objects].forEach(remove);select(null);clean.forEach(o=>add(o.spec,o,false));select(objects.at(-1)??null)}
const status=s=>$('status').textContent=s;
$('save').onclick=()=>{try{localStorage.setItem('prompt-room-v1',JSON.stringify(serialize()));status('このブラウザに保存しました')}catch{status('保存できませんでした')}};
$('restore').onclick=()=>{try{const s=localStorage.getItem('prompt-room-v1');if(!s)throw Error('保存データがありません');restore(JSON.parse(s));status('保存した部屋を復元しました')}catch(e){status(e.message)}};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(serialize(),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='prompt-room.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('配置JSONを書き出しました')};
async function checkMode(){try{const r=await fetch('/api/status');if(!r.ok)throw Error();const data=await r.json();mode=data.mode==='qwen'?'qwen':'demo';$('mode').textContent=mode==='qwen'?'Qwen接続モード':'デモモード · AI未接続'}catch{mode='demo';$('mode').textContent='デモモード · AI未接続'}}
document.querySelectorAll('[data-prompt]').forEach(b=>b.onclick=()=>{$('prompt').value=b.dataset.prompt;$('prompt').focus()});
$('prompt-form').addEventListener('submit',async e=>{e.preventDefault();const prompt=$('prompt').value.trim();if(!prompt)return;$('generate').disabled=true;status('家具を組み立て中…');try{let spec;if(mode==='qwen'){const r=await fetch('/api/furniture',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt})});const data=await r.json();if(!r.ok)throw Error(data.error??'生成失敗');spec=data.spec}else spec=demoSpec(prompt);add(spec);status(mode==='qwen'?'Qwenの家具を追加しました':'デモ家具を追加しました')}catch(e){status(e.message)}finally{$('generate').disabled=false}});
new ResizeObserver(()=>{const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}).observe(view);
renderer.setAnimationLoop(()=>{orbit.update();renderer.render(scene,camera)});
add(demoSpec('三日月みたいなソファ'),{x:-2.5,z:-2,rotation:0},false);add(demoSpec('土星ランプ'),{x:2.4,z:-2},false);add(demoSpec('水晶の机'),{x:0,z:0.5},false);select(null);checkMode();
