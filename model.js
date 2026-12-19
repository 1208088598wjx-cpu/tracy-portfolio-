import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {createRenderScheduler} from './modules/render-scheduler.js?v=smooth2';
export function createConsole({host,onReady=()=>{},onSelect=()=>{},onConfirm=()=>{},onBack=()=>{},onIntro=()=>{}}){
let suspended=false,mode='menu',cursorTime=0,menuPose=null;
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor('#f7f3ea',0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;host.appendChild(renderer.domElement);
const scheduler=createRenderScheduler({render:()=>renderer.render(scene,camera)});
const scene=new T.Scene();scene.background=null;const camera=new T.PerspectiveCamera(35,1,.1,100);camera.up.set(0,0,1);camera.position.set(7,-10,8);
const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.1,1.5);controls.enableDamping=false;controls.minDistance=4;controls.maxDistance=20;controls.maxPolarAngle=Math.PI*.84;
const pmrem=new T.PMREMGenerator(renderer);const env=pmrem.fromScene(new RoomEnvironment(),.04);scene.environment=env.texture;
scene.add(new T.HemisphereLight('#fff5fa','#b89c92',2));
function area(x,y,z,power,color,size){const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);light.castShadow=true;light.shadow.mapSize.set(2048,2048);light.shadow.camera.left=-7;light.shadow.camera.right=7;light.shadow.camera.top=8;light.shadow.camera.bottom=-7;light.shadow.normalBias=.018;light.shadow.bias=-.0001;light.shadow.radius=5;scene.add(light);return light}const keyLight=area(-3,-4,10,3,'#fff7f9');const fillLight=area(5,3,7,1.5,'#ffd9e9');fillLight.castShadow=false;
const ground=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShadowMaterial({opacity:.13}));ground.position.z=-.43;ground.receiveShadow=true;scene.add(ground);
const model=new T.Group();scene.add(model);const interact=[];const pressables=[];
const shell=new T.MeshPhysicalMaterial({color:'#eaa3c0',metalness:0,roughness:.16,transmission:.78,thickness:.22,ior:1.46,clearcoat:1,clearcoatRoughness:.1,attenuationColor:new T.Color('#e699b9'),attenuationDistance:4,side:T.DoubleSide,transparent:true,opacity:.48,depthWrite:false});
const rim=shell.clone();rim.transmission=.55;rim.color.set('#cc779f');
const dark=new T.MeshStandardMaterial({color:'#363039',roughness:.38,metalness:.18});const silver=new T.MeshStandardMaterial({color:'#a9a4ac',metalness:.85,roughness:.25});const pcb=new T.MeshStandardMaterial({color:'#536c5c',roughness:.65,metalness:.18});const gold=new T.MeshStandardMaterial({color:'#c6a567',metalness:.6,roughness:.3});const chipmat=new T.MeshStandardMaterial({color:'#33363a',roughness:.48});const pinkButton=new T.MeshPhysicalMaterial({color:'#e7b5ca',roughness:.2,metalness:.15,clearcoat:1,transmission:.22,thickness:.1});
function box(w,d,h,r,mat,x=0,y=0,z=0,parent=model){const m=new T.Mesh(new RoundedBoxGeometry(w,d,h,8,Math.min(r,h*.45,w*.45,d*.45)),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function cyl(rad,depth,mat,x,y,z,parent=model){const m=new T.Mesh(new T.CylinderGeometry(rad,rad,depth,48),mat);m.rotation.x=Math.PI/2;m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
function path(points,mat,r=.012,parent=model){const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));const m=new T.Mesh(new T.TubeGeometry(curve,points.length*5,r,6,false),mat);parent.add(m);return m}
function roundedShape(w,d,r){const q=new T.Shape();q.moveTo(-w/2+r,-d/2);q.lineTo(w/2-r,-d/2);q.quadraticCurveTo(w/2,-d/2,w/2,-d/2+r);q.lineTo(w/2,d/2-r);q.quadraticCurveTo(w/2,d/2,w/2-r,d/2);q.lineTo(-w/2+r,d/2);q.quadraticCurveTo(-w/2,d/2,-w/2,d/2-r);q.lineTo(-w/2,-d/2+r);q.quadraticCurveTo(-w/2,-d/2,-w/2+r,-d/2);return q;}
function plate(w,d,h,r,mat,x=0,y=0,z=0,parent=model){const m=new T.Mesh(new T.ExtrudeGeometry(roundedShape(w,d,r),{depth:h-.024,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:.012,bevelThickness:.012,curveSegments:16}),mat);m.position.set(x,y,z-h/2+.012);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function frame(w,d,b,h,r,mat,z,parent=model,y=0){const shape=roundedShape(w-.022,d-.022,Math.max(.16,r));const inner=roundedShape(w-b*2,d-b*2,Math.max(.09,.2-b/2));shape.holes.push(new T.Path(inner.getPoints(64)));const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:h-.022,steps:1,bevelEnabled:true,bevelSegments:5,bevelSize:.011,bevelThickness:.011,curveSegments:20}),mat);m.position.set(0,y,z-h/2+.011);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function torus(rad,tube,mat,x,y,z,parent=model){const m=new T.Mesh(new T.TorusGeometry(rad,tube,12,64),mat);m.position.set(x,y,z);parent.add(m);m.castShadow=true;return m;}
// Base casing: solid lower skin, raised perimeter and thin transparent top skin.
plate(4.65,3.55,.18,.23,shell,0,0,-.24);frame(4.65,3.55,.16,.4,.07,shell,-.05);plate(4.48,3.38,.065,.19,shell,0,0,.205);frame(4.62,3.52,.045,.045,.02,rim,-.11);
plate(4.28,3.18,.065,.14,pcb,0,0,-.055);
// Internal chips, copper buses, capacitors and support posts.
for(const [x,y,w,d]of [[0,.22,.85,.7],[-.7,.95,.56,.4],[.65,.85,.65,.42],[.8,-.9,.45,.32],[-.7,-.85,.68,.32]]){box(w,d,.09,.025,chipmat,x,y,.025);for(let i=0;i<6;i++)box(.035,.12,.028,.008,silver,x-w/2+.07+i*(w-.14)/5,y+d/2,.016)}
// Purposefully routed PCB traces with parallel runs and compact components.
const trace=new T.MeshStandardMaterial({color:'#bfa370',metalness:.55,roughness:.36});
for(let bank=0;bank<3;bank++)for(let i=0;i<9;i++){const x=-1.8+bank*1.25+i*.045;const y=.96-bank*.68;path([[x,y,-.011],[x,y-.2,-.011],[x+.22,y-.4,-.011],[x+.65,y-.4,-.011]],trace,.005);}
for(const [cx,cyy]of[[-1.82,.8],[-.7,.95],[.65,.85],[.8,-.9],[-.7,-.85]])for(let j=0;j<4;j++){box(.07,.12,.045,.008,j%2?silver:chipmat,cx+j*.13,cyy-.3,.025);box(.035,.13,.014,.004,silver,cx+j*.13,cyy-.3,.045)}
for(const x of[-1.8,-1.55,1.65,1.85]){cyl(.055,.095,silver,x,.98,.045);cyl(.038,.006,dark,x,.98,.096)}
function screw(x,y,z,parent=model,down=false){const sign=down?-1:1;cyl(.095,.025,rim,x,y,z-sign*.015,parent);cyl(.065,.025,silver,x,y,z,parent);torus(.057,.006,silver,x,y,z+sign*.014,parent);box(.075,.013,.006,.003,dark,x,y,z+sign*.016,parent);box(.013,.075,.006,.003,dark,x,y,z+sign*.017,parent);cyl(.12,.07,shell,x,y,z-sign*.045,parent)}
for(const x of[-2.02,2.02])for(const y of[-1.42,1.4]){cyl(.14,.36,rim,x,y,-.04);screw(x,y,.26)}
// Main D-pad is a cross-shaped extruded mesh.
const cross=new T.Shape();const a=.18,b=.52;cross.moveTo(-a,b);cross.lineTo(a,b);cross.lineTo(a,a);cross.lineTo(b,a);cross.lineTo(b,-a);cross.lineTo(a,-a);cross.lineTo(a,-b);cross.lineTo(-a,-b);cross.lineTo(-a,-a);cross.lineTo(-b,-a);cross.lineTo(-b,a);cross.lineTo(-a,a);cross.closePath();
const dpad=new T.Mesh(new T.ExtrudeGeometry(cross,{depth:.13,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.035,bevelThickness:.025}),dark);dpad.position.set(-1.22,-.1,.23);dpad.castShadow=true;model.add(dpad);cyl(.46,.035,rim,-1.22,-.1,.22);cyl(.12,.014,dark,-1.22,-.1,.395);interact.push(dpad);dpad.userData.action='dpad';pressables.push(dpad);
function labelTexture(text,color='#eee6e8',size=100){const c=document.createElement('canvas');c.width=256;c.height=256;const ctx=c.getContext('2d');ctx.clearRect(0,0,256,256);ctx.fillStyle=color;ctx.font=`500 ${size}px Arial`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,128,134);return new T.CanvasTexture(c)}
function flatLabel(text,w,h,x,y,z,parent=model,color){const tex=labelTexture(text,color);const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,depthWrite:false}));m.position.set(x,y,z);parent.add(m);return m}
function key(name,x,y,material){torus(.274,.022,rim,x,y,.255);cyl(.265,.045,dark,x,y,.245);const g=new T.Group();g.position.set(x,y,.32);model.add(g);const profile=[new T.Vector2(0,-.075),new T.Vector2(.205,-.075),new T.Vector2(.235,-.045),new T.Vector2(.238,.025),new T.Vector2(.222,.065),new T.Vector2(.19,.079),new T.Vector2(0,.085)];const cap=new T.Mesh(new T.LatheGeometry(profile,64),material);cap.rotation.x=Math.PI/2;g.add(cap);cap.castShadow=true;flatLabel(name,.31,.31,0,0,.09,g,'#493344');cap.userData.action=name;interact.push(cap);pressables.push(g);return g;}
key('A',1.48,.3,pinkButton);const amber=pinkButton.clone();amber.color.set('#dbb76b');key('B',.95,-.22,amber);
function smallKey(name,x){const g=new T.Group();g.position.set(x,-1.08,.29);model.add(g);const m=box(.5,.15,.09,.065,silver,0,0,0,g);m.userData.action=name;interact.push(m);pressables.push(g);flatLabel(name,.48,.15,x,-1.35,.245,model,'#754c68')};smallKey('SELECT',-.3);smallKey('START',.45);
torus(.42,.016,rim,1.02,-.52,.243);cyl(.43,.012,new T.MeshStandardMaterial({color:'#a48898',roughness:.65}),1.02,-.52,.228);
// Speaker holes are separate recessed cylinders with a metal grille ring.
for(let row=0;row<4;row++)for(let col=0;col<5;col++)cyl(.028,.016,dark,.72+col*.15,-.75+row*.15,.248);
box(.42,.12,.17,.03,dark,0,-1.78,-.04);box(.28,.035,.075,.015,silver,0,-1.849,-.04);box(.7,.055,.16,.025,dark,-1.22,-1.78,-.04);cyl(.055,.025,new T.MeshStandardMaterial({color:'#e6c46c',emissive:'#ffb23d',emissiveIntensity:.8}),1.98,-1.24,.25);
// Port sockets: inset metal collars surrounding dark cavities.
box(.49,.075,.22,.025,silver,0,-1.794,-.04);box(.38,.085,.13,.025,dark,0,-1.81,-.04);
box(.055,.59,.17,.023,rim,-2.32,-.55,-.03);
// Side ports and back battery cover.
box(.055,.54,.12,.025,dark,-2.33,-.55,-.03);box(.055,.38,.1,.02,silver,-2.34,.4,-.03);plate(2.9,2.1,.045,.16,rim,0,-.1,-.35);for(let i=0;i<6;i++)box(1.5,.035,.014,.006,rim,0,-.7+i*.18,-.379);for(const x of[-1.25,1.25])screw(x,-.95,-.38,model,true);
// Hinge runs along X; colored flex cable and collars remain visible through casing.
for(const [x,len,mat]of[[-1.9,.65,shell],[-1.35,.35,silver],[-.65,1.1,shell],[.1,.35,rim],[.8,1.1,shell],[1.6,.3,silver],[1.98,.45,shell]]){const m=new T.Mesh(new T.CylinderGeometry(.235,.235,len,48),mat);m.rotation.z=Math.PI/2;m.position.set(x,1.55,.34);model.add(m)}
box(.8,.65,.025,.02,gold,.12,1.3,.12);for(let i=0;i<12;i++)box(.012,.6,.01,.002,rim,-.22+i*.055,1.3,.14);
for(const x of[-2.23,-1.57,-1.19,-.06,.28,1.3,1.43,1.76,2.18]){const r=new T.Mesh(new T.TorusGeometry(.231,.012,12,64),rim);r.rotation.y=Math.PI/2;r.position.set(x,1.55,.34);model.add(r)}
for(const x of[-2.28,2.24]){const cap=new T.Mesh(new T.CylinderGeometry(.16,.16,.018,64),dark);cap.rotation.z=Math.PI/2;cap.position.set(x,1.55,.34);model.add(cap);}
const lid=new T.Group();lid.position.set(0,1.55,.35);model.add(lid);
const cy=-1.68;
plate(4.65,3.42,.14,.23,shell,0,cy,.16,lid);frame(4.65,3.42,.18,.32,.08,shell,.04,lid,cy);frame(4.59,3.36,.055,.035,.02,rim,.15,lid,cy);
// Visible back shield and circuit structures behind display.
box(3.88,2.66,.045,.1,silver,0,cy,.04,lid);box(.68,.75,.03,.02,gold,.18,-.34,.02,lid);for(let i=0;i<10;i++)box(.015,.68,.01,.002,rim,-.1+i*.06,-.34,-.005,lid);
for(const x of[-1.98,1.98])for(const y of[-.28,-3.04])screw(x,y,-.15,lid,true);
plate(4.14,2.82,.065,.13,rim,0,cy,-.10,lid);plate(4.03,2.7,.095,.1,dark,0,cy,-.135,lid);box(3.76,2.45,.025,.055,new T.MeshStandardMaterial({color:'#171720',roughness:.2,metalness:.15}),0,cy,-.174,lid);
const screenCanvas=document.createElement('canvas');screenCanvas.width=1024;screenCanvas.height=672;const ctx=screenCanvas.getContext('2d');const screenTex=new T.CanvasTexture(screenCanvas);screenTex.colorSpace=T.SRGBColorSpace;
const screen=new T.Mesh(new T.PlaneGeometry(3.55,2.23),new T.MeshBasicMaterial({map:screenTex}));screen.position.set(0,cy,-.214);screen.rotation.x=Math.PI;lid.add(screen);interact.push(screen);screen.userData.action='screen';
const glass=new T.Mesh(new T.PlaneGeometry(3.57,2.25),new T.MeshPhysicalMaterial({color:'#e6c9d8',roughness:.08,transmission:.96,thickness:.015,ior:1.45,clearcoat:1,transparent:true,opacity:.08,depthWrite:false}));glass.position.copy(screen.position);glass.position.z-=.006;glass.rotation.x=Math.PI;lid.add(glass);
let selected=0;const items=['PROFILE','AI PRODUCT','CONTENT','VISUAL DESIGN','EXPERIENCE','CONTACT'];
function drawScreen(){scheduler.invalidate();onSelect(selected);
ctx.fillStyle='#493344';ctx.fillRect(0,0,1024,672);ctx.fillStyle='#f7dce8';ctx.textAlign='left';ctx.font='600 39px Arial';ctx.fillText('王佳曦 / Tracy',54,66);ctx.font='20px monospace';ctx.fillStyle='#d5a5bc';ctx.fillText('PERSONAL PORTFOLIO',54,101);ctx.fillText('MAIN MENU',745,65);items.forEach((s,i)=>{const y=144+i*76;if(i===selected){ctx.fillStyle='#e9a9c3';ctx.beginPath();ctx.roundRect(42,y-5,940,65,8);ctx.fill()}ctx.fillStyle=i===selected?'#493344':'#f7dce8';ctx.font='29px monospace';ctx.fillText(`0${i+1}`,65,y+36);ctx.font='500 35px Arial';ctx.fillText(s,155,y+36);if(i===selected)ctx.fillText('›',925,y+36)});screenTex.needsUpdate=true;};drawScreen();
let targetAngle=112,currentAngle=112,auto=false;let wire=false;const savedZ=new Map(pressables.map(m=>[m,m.position.z]));
function press(m){if(!m)return;const z=savedZ.get(m)??m.position.z;m.position.z=z-.065;renderer.shadowMap.needsUpdate=true;scheduler.invalidate();setTimeout(()=>{m.position.z=z;renderer.shadowMap.needsUpdate=true;scheduler.invalidate()},160)}
function action(name,object,uv){if(introPlaying||suspended)return;if(mode==='content'){if(name==='B')onBack();return;}if(name==='dpad'){selected=(selected+(uv?.y>.5?-1:1)+6)%6;press(dpad)}else if(name==='screen'){selected=Math.max(0,Math.min(5,Math.floor(((1-uv.y)*672-139)/76)));onConfirm(selected)}else if(name==='A'||name==='START'){press(object?.parent);onConfirm(selected)}else if(name==='B'){press(object?.parent);onBack()}else if(name==='SELECT'){auto=!auto;}drawScreen();}
const raycaster=new T.Raycaster();let down=null;renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const rect=renderer.domElement.getBoundingClientRect();raycaster.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);const hit=raycaster.intersectObjects(interact,false)[0];if(hit)action(hit.object.userData.action,hit.object,hit.uv)});
let lastWidth=0,lastHeight=0,lastDpr=0;
function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;const dpr=Math.min(devicePixelRatio,2);if(w===lastWidth&&h===lastHeight&&dpr===lastDpr)return;lastWidth=w;lastHeight=h;lastDpr=dpr;camera.aspect=w/h;camera.updateProjectionMatrix();if(renderer.getPixelRatio()!==dpr)renderer.setPixelRatio(dpr);renderer.setSize(w,h);scheduler.invalidate();}
function rememberMenu(){menuPose={position:camera.position.clone(),target:controls.target.clone()};}
function setMode(value){
  mode=value;
  if(mode==='menu'&&menuPose&&(camera.position.distanceToSquared(menuPose.position)>1e-18||controls.target.distanceToSquared(menuPose.target)>1e-18)){
    camera.position.copy(menuPose.position);controls.target.copy(menuPose.target);camera.lookAt(controls.target);scheduler.invalidate();
  }
  resize();
}
controls.addEventListener('change',()=>scheduler.invalidate());
document.addEventListener('visibilitychange',()=>scheduler.setVisible(!document.hidden));
resize();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let introPlaying=false,introStart=0,frames=0,phase='INTRO';
const startPos=new T.Vector3(7,-10,8),turnPos=new T.Vector3(0,-10.6,6.5),endPos=new T.Vector3();
const startTarget=new T.Vector3(0,.1,1.5),endTarget=new T.Vector3();
let fitVertices=null;
function projectedBounds(){model.updateMatrixWorld(true);camera.updateMatrixWorld(true);if(!fitVertices){fitVertices=[];model.traverse(m=>{if(!m.isMesh)return;const pos=m.geometry.attributes.position;for(let i=0;i<pos.count;i++)fitVertices.push(new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld));});}let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;const v=new T.Vector3();for(const point of fitVertices){v.copy(point).project(camera);minX=Math.min(minX,v.x);maxX=Math.max(maxX,v.x);minY=Math.min(minY,v.y);maxY=Math.max(maxY,v.y)}return{minX,maxX,minY,maxY};}
function fitFront(){lid.rotation.x=-T.MathUtils.degToRad(112);model.updateMatrixWorld(true);const center=new T.Box3().setFromObject(model).getCenter(new T.Vector3());const direction=new T.Vector3(0,-1,.47).normalize();camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();let distance=10;const desired=1-56/host.clientHeight;for(let pass=0;pass<9;pass++){camera.position.copy(center).addScaledVector(direction,distance);camera.lookAt(center);let b=projectedBounds();distance*=((b.maxY-b.minY)/2)/desired;camera.position.copy(center).addScaledVector(direction,distance);camera.lookAt(center);b=projectedBounds();const up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);center.addScaledVector(up,(b.minY+b.maxY)/2*distance*Math.tan(T.MathUtils.degToRad(camera.fov/2)));}endTarget.copy(center);endPos.copy(center).addScaledVector(direction,distance);camera.position.copy(endPos);camera.lookAt(endTarget);return projectedBounds();}
function finishIntro(){introPlaying=false;auto=false;controls.autoRotate=false;controls.enabled=true;camera.position.copy(endPos);controls.target.copy(endTarget);camera.lookAt(endTarget);scheduler.invalidate();queueMicrotask(onReady);}
function playIntro(){auto=false;targetAngle=112;currentAngle=112;fitFront();introPlaying=true;introStart=performance.now();controls.enabled=false;camera.position.copy(startPos);controls.target.copy(startTarget);camera.lookAt(startTarget);onIntro();if(reduced)finishIntro();}

const cursors=[0].map(()=>{const el=document.createElement('div');el.className='click-cursor';el.setAttribute('aria-hidden','true');el.innerHTML='<svg viewBox="0 0 32 44"><path d="M11 2h10v19h8L16 39 3 21h8z" fill="#fff5fa"/></svg>';host.appendChild(el);return el;});
function updateCursors(){const rect={width:lastWidth,height:lastHeight};const visible=!introPlaying&&!suspended&&mode==='menu';const time=performance.now()/1000;for(let i=0;i<cursors.length;i++){const el=cursors[i];el.style.display=visible?'block':'none';if(!visible)continue;const point=new T.Vector3(-1.22,-.1,.4).applyMatrix4(model.matrixWorld).project(camera);const x=(point.x+1)*rect.width/2,y=(1-point.y)*rect.height/2;el.style.transform=`translate(${x-11}px,${y-52+Math.sin(time*3+i*.45)*4}px)`;}}
function ease(t){return t*t*t*(t*(t*6-15)+10)}
function loop(time){requestAnimationFrame(loop);if(document.hidden)return;
if(!suspended){const previous=currentAngle;currentAngle+=(targetAngle-currentAngle)*.1;if(Math.abs(targetAngle-currentAngle)<.0001)currentAngle=targetAngle;if(previous!==currentAngle){lid.rotation.x=-T.MathUtils.degToRad(currentAngle);renderer.shadowMap.needsUpdate=true;scheduler.invalidate();}
if(introPlaying){const elapsed=performance.now()-introStart;if(elapsed<550){camera.position.copy(startPos);controls.target.copy(startTarget);}else if(elapsed<2200){const t=ease((elapsed-550)/1650);camera.position.lerpVectors(startPos,turnPos,t);controls.target.copy(startTarget);}else{const t=Math.min(1,(elapsed-2200)/850),e=ease(t);camera.position.lerpVectors(turnPos,endPos,e);controls.target.lerpVectors(startTarget,endTarget,e);if(t>=1)finishIntro();}camera.lookAt(controls.target);scheduler.invalidate();}
else if(controls.enabled){controls.autoRotate=auto;controls.autoRotateSpeed=.7;controls.update();}
}
if(time-cursorTime>32){updateCursors();cursorTime=time;}
scheduler.tick(time);
}
function screenRect(){screen.updateWorldMatrix(true,false);camera.updateMatrixWorld();const r=renderer.domElement.getBoundingClientRect();const ps=[[-1.775,-1.115],[1.775,-1.115],[-1.775,1.115],[1.775,1.115]].map(([x,y])=>screen.localToWorld(new T.Vector3(x,y,0)).project(camera));const xs=ps.map(v=>r.left+(v.x+1)*r.width/2),ys=ps.map(v=>r.top+(1-v.y)*r.height/2);return{left:Math.min(...xs),top:Math.min(...ys),width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys)}}
const api={model,lid,camera,renderer,controls,scene,playIntro,finishIntro,projectedBounds,screenRect,
select(n){selected=n;drawScreen()},navigate(delta){if(introPlaying||suspended)return;selected=(selected+delta+6)%6;press(dpad);drawScreen()},confirm(){action('A',interact.find(m=>m.userData.action==='A'))},
suspend(){if(mode==='menu')rememberMenu();suspended=true;controls.enabled=false;scheduler.pause();updateCursors();},
resume(){suspended=false;controls.enabled=mode==='menu';scheduler.resume();updateCursors();},
setMode,resize,
resetView(){fitFront();finishIntro();rememberMenu()},
};
playIntro();requestAnimationFrame(loop);return api;
}
