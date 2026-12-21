import * as THREE from 'three';
import { createCitySystems } from './city-systems.js?v=mobile-performance-pass2-20261221';
import { createVehiclePhysics, stepVehicle } from './vehicle-physics.js?v=physics-fix-ad447b6';
import { createWorldCollision } from './world-collision.js';
import { createEngineCore } from './engine-core.js?v=mobile-performance-pass2-20261221';
import { createLightingSystem } from './lighting-system.js?v=lighting-system-20261221';

const root=document.querySelector('#app'), scene=new THREE.Scene();
scene.background=new THREE.Color(0x9bbdce); scene.fog=new THREE.Fog(0x9bbdce,320,1900);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,3200);
const mobileGraphics=matchMedia('(max-width: 700px), (pointer: coarse)').matches;
// Adaptive high-quality rendering: keep detail high while scaling resolution to device load.
const deviceMemory=navigator.deviceMemory||4;
const renderer=new THREE.WebGLRenderer({antialias:!mobileGraphics,powerPreference:'high-performance',alpha:false,stencil:false,depth:true});
renderer.setSize(innerWidth,innerHeight);
const engine=createEngineCore({renderer,mobile:mobileGraphics,deviceMemory,pixelRatio:devicePixelRatio||1});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
// A small procedural studio/city-sky environment gives glass and metallic paint something to reflect.
const envCanvas=document.createElement('canvas');envCanvas.width=1024;envCanvas.height=512;
const envCtx=envCanvas.getContext('2d');
const envGradient=envCtx.createLinearGradient(0,0,0,512);
envGradient.addColorStop(0,'#172b48');envGradient.addColorStop(.28,'#66899f');envGradient.addColorStop(.52,'#d4d9d4');envGradient.addColorStop(.72,'#f0c99b');envGradient.addColorStop(1,'#26333b');
envCtx.fillStyle=envGradient;envCtx.fillRect(0,0,1024,512);
// Layered skyline silhouettes and bright window bands create richer reflections on paint and glass.
for(let layer=0;layer<3;layer++){
 const base=286+layer*34;envCtx.fillStyle=['#263b4a','#344d5a','#172a39'][layer];
 for(let x=-10;x<1040;){const w=24+((x*7+layer*19)%43+43)%43,h=35+((x*13+layer*31)%115+115)%115;envCtx.fillRect(x,base-h,w,h);x+=w+8;}
}
for(const panel of [{x:70,y:132,w:150,h:46},{x:290,y:105,w:190,h:58},{x:650,y:146,w:166,h:42},{x:850,y:118,w:110,h:52},{x:400,y:350,w:210,h:20}]){
 const glow=envCtx.createLinearGradient(panel.x,panel.y,panel.x,panel.y+panel.h);
 glow.addColorStop(0,'rgba(255,255,255,.96)');glow.addColorStop(1,'rgba(255,255,255,.06)');
 envCtx.fillStyle=glow;envCtx.fillRect(panel.x,panel.y,panel.w,panel.h);
}
const cityEnvironment=new THREE.CanvasTexture(envCanvas);
cityEnvironment.mapping=THREE.EquirectangularReflectionMapping;
cityEnvironment.colorSpace=THREE.SRGBColorSpace;cityEnvironment.needsUpdate=true;
scene.environment=cityEnvironment;
let environmentBand=-1;
function updateEnvironmentReflection(minutes){
 const daylight=THREE.MathUtils.clamp((Math.cos((minutes-720)/1440*Math.PI*2)+1)*.5,0,1);
 const band=Math.round(daylight*8);
 if(band===environmentBand)return;
 environmentBand=band;
 const blend=(night,day)=>new THREE.Color(night).lerp(new THREE.Color(day),band/8).getStyle();
 envCtx.clearRect(0,0,1024,512);
 const sky=envCtx.createLinearGradient(0,0,0,512);
 sky.addColorStop(0,blend('#071326','#47799c'));sky.addColorStop(.28,blend('#17283a','#8eafbd'));sky.addColorStop(.52,blend('#34404b','#d8ddd8'));sky.addColorStop(.72,blend('#9b765f','#f0d2a8'));sky.addColorStop(1,blend('#050d18','#53616a'));
 envCtx.fillStyle=sky;envCtx.fillRect(0,0,1024,512);
 for(let layer=0;layer<3;layer++){
  const base=286+layer*34;envCtx.fillStyle=[blend('#101d2a','#263b4a'),blend('#182a38','#344d5a'),blend('#0b1724','#172a39')][layer];
  for(let x=-10;x<1040;){const w=24+((x*7+layer*19)%43+43)%43,h=35+((x*13+layer*31)%115+115)%115;envCtx.fillRect(x,base-h,w,h);x+=w+8;}
 }
 const glowAlpha=.18+.78*(1-band/8);
 for(const panel of [{x:70,y:132,w:150,h:46},{x:290,y:105,w:190,h:58},{x:650,y:146,w:166,h:42},{x:850,y:118,w:110,h:52},{x:400,y:350,w:210,h:20}]){
  const glow=envCtx.createLinearGradient(panel.x,panel.y,panel.x,panel.y+panel.h);
  glow.addColorStop(0,'rgba(255,244,205,'+glowAlpha+')');glow.addColorStop(1,'rgba(255,244,205,.02)');
  envCtx.fillStyle=glow;envCtx.fillRect(panel.x,panel.y,panel.w,panel.h);
 }
 cityEnvironment.needsUpdate=true;
}
root.prepend(renderer.domElement);
const hemi=new THREE.HemisphereLight(0xdcefff,0x62584c,1.55);scene.add(hemi);
const fillLight=new THREE.AmbientLight(0xffffff,.16);scene.add(fillLight);
const sun=new THREE.DirectionalLight(0xffe8d0,2.7);sun.position.set(-45,80,35);sun.castShadow=true;sun.shadow.mapSize.set(mobileGraphics?(deviceMemory>=6?512:384):(deviceMemory>=8?2048:1792),mobileGraphics?(deviceMemory>=6?512:384):(deviceMemory>=8?2048:1792));sun.shadow.camera.left=mobileGraphics?-42:-54;sun.shadow.camera.right=mobileGraphics?42:54;sun.shadow.camera.top=mobileGraphics?42:54;sun.shadow.camera.bottom=mobileGraphics?-42:-54;sun.shadow.camera.near=.5;sun.shadow.camera.far=260;sun.shadow.bias=-0.00018;sun.shadow.normalBias=.025;sun.shadow.radius=mobileGraphics?2:3;sun.target.position.set(0,0,0);scene.add(sun,sun.target);
const daySky=new THREE.Color(0x9bbdce),nightSky=new THREE.Color(0x101b30),dawnSky=new THREE.Color(0xd58b68);
const dayFog=new THREE.Color(0x9bbdce),nightFog=new THREE.Color(0x101b30);
const windowMaterial=new THREE.MeshPhysicalMaterial({color:0x91b9c5,roughness:.16,metalness:.12,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.25,emissive:0xffd99a,emissiveIntensity:.085});
const material=(c,r=.85,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const M={road:material(0xffffff,.94),walk:material(0xffffff,.9),grass:material(0x68825e),mark:material(0xe8dfba),trunk:material(0x66503b),leaf:material(0x527b54),glass:new THREE.MeshPhysicalMaterial({color:0x7199a8,roughness:.2,metalness:.18,clearcoat:.85,clearcoatRoughness:.12,envMapIntensity:1.2}),dark:material(0x28343b)};
 // Soft radial contact shadow used only by the player and the currently driven vehicle.
 // A single transparent decal adds grounding without extra lights or shadow-map passes.
 const contactShadowCanvas=document.createElement('canvas');contactShadowCanvas.width=128;contactShadowCanvas.height=128;
 const contactShadowContext=contactShadowCanvas.getContext('2d');
 const contactGradient=contactShadowContext.createRadialGradient(64,64,5,64,64,62);
 contactGradient.addColorStop(0,'rgba(0,0,0,.52)');contactGradient.addColorStop(.42,'rgba(0,0,0,.32)');contactGradient.addColorStop(.78,'rgba(0,0,0,.10)');contactGradient.addColorStop(1,'rgba(0,0,0,0)');
 contactShadowContext.fillStyle=contactGradient;contactShadowContext.fillRect(0,0,128,128);
 const contactShadowTexture=new THREE.CanvasTexture(contactShadowCanvas);
 const contactShadowMaterial=new THREE.MeshBasicMaterial({map:contactShadowTexture,transparent:true,opacity:.72,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1});
 const contactShadowGeometry=new THREE.PlaneGeometry(1,1);
 function attachContactShadow(group,width,length,opacity=.72){
  const shadow=new THREE.Mesh(contactShadowGeometry,contactShadowMaterial.clone());
  shadow.material.opacity=opacity;shadow.rotation.x=-Math.PI/2;shadow.position.y=.018;
  shadow.scale.set(width,length,1);shadow.renderOrder=2;shadow.castShadow=false;shadow.receiveShadow=false;
  group.add(shadow);return shadow;
 }

// Shared procedural tire tread: subtle diagonal blocks repeat around each tire.
const tireCanvas=document.createElement('canvas');tireCanvas.width=512;tireCanvas.height=256;
const tireCtx=tireCanvas.getContext('2d');tireCtx.fillStyle='#171b1e';tireCtx.fillRect(0,0,512,256);
for(let y=-32;y<288;y+=32)for(let x=-32;x<544;x+=32){
 tireCtx.fillStyle=((Math.floor(x/32)+Math.floor(y/32))%2===0)?'#303639':'#252b2e';
 tireCtx.beginPath();tireCtx.moveTo(x+7,y+3);tireCtx.lineTo(x+24,y+3);tireCtx.lineTo(x+15,y+29);tireCtx.lineTo(x-2,y+29);tireCtx.closePath();tireCtx.fill();
}
const tireTexture=new THREE.CanvasTexture(tireCanvas);tireTexture.wrapS=THREE.RepeatWrapping;tireTexture.wrapT=THREE.RepeatWrapping;tireTexture.repeat.set(2,1);tireTexture.colorSpace=THREE.SRGBColorSpace;tireTexture.anisotropy=Math.min(mobileGraphics?8:16,renderer.capabilities.getMaxAnisotropy());
const brakeCaliperMat=material(0x9a4638,.48,.42);

// Lightweight procedural PBR surface maps: subtle aggregate grain, generated once.
function makeSurfaceMap(base, seed, amount=13, samples=9000, size=512){
 const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
 const ctx=canvas.getContext('2d',{alpha:false});
 ctx.fillStyle=base;ctx.fillRect(0,0,size,size);
 let state=seed>>>0;
 const rand=()=>((state=(state*1664525+1013904223)>>>0)/4294967296);
 for(let i=0;i<samples;i++){
  const v=Math.floor((rand()-.5)*amount*2);
  const a=.12+rand()*.28;
  ctx.fillStyle=v>=0?'rgba(255,255,255,'+(a*Math.abs(v)/amount)+')':'rgba(0,0,0,'+(a*Math.abs(v)/amount)+')';
  const scale=size/512,x=rand()*size,y=rand()*size,s=(.5+rand()*2.2)*scale;
  ctx.fillRect(x,y,s,s);
 }
 const tex=new THREE.CanvasTexture(canvas);
 tex.colorSpace=THREE.SRGBColorSpace;
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
 tex.anisotropy=Math.min(mobileGraphics?8:16,renderer.capabilities.getMaxAnisotropy());
 return tex;
}
// Roughness data maps add small-scale variation to how each surface scatters light.
function makeRoughnessMap(seed,samples,size){
 const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
 const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#b8b8b8';ctx.fillRect(0,0,size,size);
 let state=seed>>>0;
 const rand=()=>((state=(state*1664525+1013904223)>>>0)/4294967296);
 for(let i=0;i<samples;i++){
  const v=Math.max(105,Math.min(225,Math.round(184+(rand()-.5)*68)));
  ctx.fillStyle='rgb('+v+','+v+','+v+')';
  const s=.7+rand()*2.4;ctx.fillRect(rand()*size,rand()*size,s,s);
 }
 const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
 tex.anisotropy=Math.min(mobileGraphics?4:8,renderer.capabilities.getMaxAnisotropy());return tex;
}
// Higher-resolution, device-adaptive PBR surfaces for asphalt and concrete.
const surfaceSize=mobileGraphics?768:1024;
const asphaltMap=makeSurfaceMap('#50555a',128,12,mobileGraphics?11000:30000,surfaceSize);
const concreteMap=makeSurfaceMap('#bab9ae',256,11,mobileGraphics?7500:21000,surfaceSize);
const asphaltBump=makeSurfaceMap('#808080',640,14,mobileGraphics?6500:18000,surfaceSize);
const concreteBump=makeSurfaceMap('#808080',768,11,mobileGraphics?4500:13000,surfaceSize);
const asphaltRoughness=makeRoughnessMap(912,mobileGraphics?9000:22000,surfaceSize);
const concreteRoughness=makeRoughnessMap(1204,mobileGraphics?7000:17000,surfaceSize);
const paintRoughness=makeRoughnessMap(1820,mobileGraphics?5000:14000,512);
paintRoughness.repeat.set(2.5,2.5);
asphaltMap.repeat.set(120,120);asphaltBump.repeat.set(120,120);asphaltRoughness.repeat.set(120,120);
concreteMap.repeat.set(100,100);concreteBump.repeat.set(100,100);concreteRoughness.repeat.set(100,100);
M.road.map=asphaltMap;M.road.bumpMap=asphaltBump;M.road.roughnessMap=asphaltRoughness;M.road.bumpScale=.038;M.road.color.set(0xffffff);M.road.roughness=.96;M.road.metalness=.01;M.road.needsUpdate=true;
 // Stage 7: restrained night-time sheen on asphalt. It uses the existing
 // environment map and shared road material, so it adds no meshes or lights.
 let roadLightingBand=-1;
 function updateRoadSurfaceLighting(minutes){
  const daylight=THREE.MathUtils.clamp((Math.cos((minutes-720)/1440*Math.PI*2)+1)*.5,0,1);
  const band=Math.round(daylight*8);
  if(band===roadLightingBand)return;
  roadLightingBand=band;
  const night=1-band/8;
  M.road.roughness=THREE.MathUtils.lerp(.96,.72,night);
  M.road.metalness=THREE.MathUtils.lerp(.01,.045,night);
  M.road.envMapIntensity=THREE.MathUtils.lerp(.42,1.05,night);
 }
M.walk.map=concreteMap;M.walk.bumpMap=concreteBump;M.walk.roughnessMap=concreteRoughness;M.walk.bumpScale=.024;M.walk.color.set(0xffffff);M.walk.roughness=.92;M.walk.metalness=.01;M.walk.needsUpdate=true;
M.grass.roughness=.98;

const cube=new THREE.BoxGeometry(1,1,1);
const worldCollision=createWorldCollision();
function block(x,y,z,w,h,d,m,shadow=true){const o=new THREE.Mesh(cube,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=shadow;o.receiveShadow=shadow;scene.add(o);return o}
// Batch the hundreds of roadside trees into two instanced meshes to avoid thousands of startup draw calls.
const treeTrunkGeometry=new THREE.CylinderGeometry(.12,.2,2.15,9);
const treeCrownGeometry=new THREE.IcosahedronGeometry(1.1,mobileGraphics?1:2);
const treeCapacity=800;
const treeTrunks=new THREE.InstancedMesh(treeTrunkGeometry,M.trunk,treeCapacity);
const foliageMaterials=[
 new THREE.MeshStandardMaterial({color:0x527b54,roughness:.96}),
 new THREE.MeshStandardMaterial({color:0x64865a,roughness:.98}),
 new THREE.MeshStandardMaterial({color:0x3f6948,roughness:.97})
];
const treeCrowns=foliageMaterials.map(mat=>new THREE.InstancedMesh(treeCrownGeometry,mat,treeCapacity));
treeTrunks.castShadow=!mobileGraphics;for(const mesh of treeCrowns)mesh.castShadow=!mobileGraphics;
treeTrunks.receiveShadow=false;for(const mesh of treeCrowns)mesh.receiveShadow=false;
scene.add(treeTrunks,...treeCrowns);
const treeDummy=new THREE.Object3D();let treeIndex=0;
function tree(x,z){
 worldCollision.addCircle(x,z,.48);if(treeIndex>=treeCapacity)return;
 treeDummy.position.set(x,1,z);treeDummy.rotation.set(0,0,0);treeDummy.scale.set(1,1,1);treeDummy.updateMatrix();treeTrunks.setMatrixAt(treeIndex,treeDummy.matrix);
 const tiers=[{y:2.35,s:1.02,rx:0,rz:0},{y:2.95,s:.78,rx:.16,rz:.1},{y:3.48,s:.58,rx:-.12,rz:.18}];
 tiers.forEach((tier,i)=>{treeDummy.position.set(x,tier.y,z);treeDummy.rotation.set(tier.rx,treeIndex*.73+i*.9,tier.rz);treeDummy.scale.set(tier.s,tier.s*.92,tier.s);treeDummy.updateMatrix();treeCrowns[i].setMatrixAt(treeIndex,treeDummy.matrix);});
 treeIndex++;treeTrunks.count=treeIndex;for(const mesh of treeCrowns){mesh.count=treeIndex;mesh.instanceMatrix.needsUpdate=true;}treeTrunks.instanceMatrix.needsUpdate=true;
}
// Stable, seamless grass ground tiles: flat color, no shadows or texture noise.
// Seamless matte asphalt base under the complete streamed city; parks remain green islands.
const groundMap=asphaltMap.clone();groundMap.repeat.set(90,90);groundMap.needsUpdate=true;
const groundBump=asphaltBump.clone();groundBump.repeat.set(90,90);groundBump.needsUpdate=true;
const groundRoughness=asphaltRoughness.clone();groundRoughness.repeat.set(90,90);groundRoughness.needsUpdate=true;
const groundMaterial=new THREE.MeshStandardMaterial({color:0xffffff,map:groundMap,bumpMap:groundBump,roughnessMap:groundRoughness,bumpScale:.016,roughness:.96,metalness:0});
const groundGeometry=new THREE.PlaneGeometry(720,720);
const groundTiles=[];
for(let i=0;i<121;i++){
 const tile=new THREE.Mesh(groundGeometry,groundMaterial);
 tile.rotation.x=-Math.PI/2;
 tile.position.y=-.061;
 tile.frustumCulled=false;
 tile.receiveShadow=true;
 scene.add(tile);
 groundTiles.push(tile);
}
let groundTileX=NaN,groundTileZ=NaN;
function updateGround(position){
 const cx=Math.floor(position.x/720),cz=Math.floor(position.z/720);
 if(cx===groundTileX&&cz===groundTileZ)return;
 groundTileX=cx;groundTileZ=cz;
 let i=0;
 for(let z=-5;z<=5;z++)for(let x=-5;x<=5;x++){
  const tile=groundTiles[i++];
  tile.position.x=(cx+x)*720;
  tile.position.z=(cz+z)*720;
 }
}
// Endless tiled road grid: road segments are recycled around the player.
const roads=Array.from({length:15},(_,i)=>(i-7)*36);
const roadTiles={vertical:[],horizontal:[],lastX:NaN,lastZ:NaN};
// Sidewalks and curbs are broken into block-length segments so they never form
// bright transverse slabs across intersections.
const sidewalkMaterial=material(0x707674,.98),curbMaterial=material(0x42494a,.96);
const sidewalkV=new THREE.InstancedMesh(new THREE.BoxGeometry(1.05,.10,24),sidewalkMaterial,21*20*2);
const sidewalkH=new THREE.InstancedMesh(new THREE.BoxGeometry(24,.10,1.05),sidewalkMaterial,21*20*2);
const curbV=new THREE.InstancedMesh(new THREE.BoxGeometry(.14,.14,24),curbMaterial,21*20*2);
const curbH=new THREE.InstancedMesh(new THREE.BoxGeometry(24,.14,.14),curbMaterial,21*20*2);
const sidewalkDummy=new THREE.Object3D();
for(const mesh of [sidewalkV,sidewalkH,curbV,curbH]){mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;scene.add(mesh);}
// Recycled, instanced lane markings: a restrained centre divider and edge lines.
const markingMaterial=new THREE.MeshStandardMaterial({color:0xb0aa91,roughness:1,metalness:0});
const verticalDashes=new THREE.InstancedMesh(new THREE.BoxGeometry(.14,.025,2.5),markingMaterial,21*180);
const horizontalDashes=new THREE.InstancedMesh(new THREE.BoxGeometry(2.5,.025,.14),markingMaterial,21*180);
const verticalEdges=new THREE.InstancedMesh(new THREE.BoxGeometry(.045,.012,720),markingMaterial,42);
const horizontalEdges=new THREE.InstancedMesh(new THREE.BoxGeometry(720,.012,.045),markingMaterial,42);
for(const mesh of [verticalDashes,horizontalDashes,verticalEdges,horizontalEdges]){mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;scene.add(mesh);}
const markingDummy=new THREE.Object3D();
function updateRoadMarkings(ix,iz,chunkX,chunkZ){
 let vn=0,hn=0,en=0;
 for(let i=0;i<21;i++){
  const vx=(ix+i-10)*36,vz=(iz+i-10)*36;
  for(let k=0;k<180;k++){
   const p=chunkZ-716+k*8,nearIntersection=Math.abs((((p%36)+54)%36)-18);
   if(nearIntersection<7.5)continue;
   markingDummy.position.set(vx,.035,p);markingDummy.rotation.set(0,0,0);markingDummy.scale.set(1,1,1);markingDummy.updateMatrix();verticalDashes.setMatrixAt(vn++,markingDummy.matrix);
  }
  for(let k=0;k<90;k++){
   const p=chunkX-716+k*8,nearIntersection=Math.abs((((p%36)+54)%36)-18);
   if(nearIntersection<7.5)continue;
   markingDummy.position.set(p,.035,vz);markingDummy.rotation.set(0,0,0);markingDummy.scale.set(1,1,1);markingDummy.updateMatrix();horizontalDashes.setMatrixAt(hn++,markingDummy.matrix);
  }
  for(const side of [-1,1]){
   markingDummy.position.set(vx+side*5.55,.026,chunkZ);markingDummy.updateMatrix();verticalEdges.setMatrixAt(en++,markingDummy.matrix);
   markingDummy.position.set(chunkX,.026,vz+side*5.55);markingDummy.updateMatrix();horizontalEdges.setMatrixAt((i*2)+(side===1?1:0),markingDummy.matrix);
  }
 }
 verticalDashes.count=vn;horizontalDashes.count=hn;verticalEdges.count=0;horizontalEdges.count=0;
 for(const mesh of [verticalDashes,horizontalDashes,verticalEdges,horizontalEdges])mesh.instanceMatrix.needsUpdate=true;
}

for(let i=0;i<21;i++){
 const v={road:block(0,-.04,0,12,.12,1440,M.road,false)};
 const h={road:block(0,-.04,0,1440,.12,12,M.road,false)};
 roadTiles.vertical.push(v);roadTiles.horizontal.push(h);
}
// Streamed street lamps: instanced meshes keep the night scene light on draw calls.
const lampPoleGeometry=new THREE.CylinderGeometry(.075,.11,5.2,7);
const lampArmGeometry=new THREE.BoxGeometry(.85,.09,.11);
const lampHeadGeometry=new THREE.BoxGeometry(.48,.16,.34);
const lampPoleMaterial=new THREE.MeshStandardMaterial({color:0x303b42,metalness:.68,roughness:.42});
const lampArmMaterial=lampPoleMaterial;
const lampGlowMaterial=new THREE.MeshStandardMaterial({color:0xffe6a1,emissive:0xffc45c,emissiveIntensity:.05,roughness:.3});
const lampCount=84;
const lampPoles=new THREE.InstancedMesh(lampPoleGeometry,lampPoleMaterial,lampCount);
const lampArms=new THREE.InstancedMesh(lampArmGeometry,lampArmMaterial,lampCount);
const lampHeads=new THREE.InstancedMesh(lampHeadGeometry,lampGlowMaterial,lampCount);
const lampDummy=new THREE.Object3D();
for(const mesh of [lampPoles,lampArms,lampHeads]){mesh.castShadow=false;mesh.receiveShadow=false;scene.add(mesh);}
const streetGlow=[];
for(let i=0;i<(mobileGraphics?2:4);i++){const light=new THREE.PointLight(0xffd18a,0,30,2);scene.add(light);streetGlow.push(light);}
const lightingSystem=createLightingSystem({THREE,scene,renderer,sun,hemi,fillLight,windowMaterial,lampGlowMaterial,streetGlow,daySky,nightSky,dawnSky,dayFog,nightFog});
function updateStreetLamps(position,chunkX,chunkZ,ix,iz){
 let n=0;
 for(let i=0;i<21;i++){
  const vx=(ix+i-10)*36,vz=(iz+i-10)*36;
  for(const p of [{x:vx-9.5,z:chunkZ,rot:0},{x:vx+9.5,z:chunkZ,rot:Math.PI},{x:chunkX,z:vz-9.5,rot:Math.PI/2},{x:chunkX,z:vz+9.5,rot:-Math.PI/2}]){
   lampDummy.position.set(p.x,2.6,p.z);lampDummy.rotation.set(0,p.rot,0);lampDummy.scale.set(1,1,1);lampDummy.updateMatrix();lampPoles.setMatrixAt(n,lampDummy.matrix);
   lampDummy.position.set(p.x,5.0,p.z);lampDummy.scale.set(1,1,1);lampDummy.updateMatrix();lampArms.setMatrixAt(n,lampDummy.matrix);
   lampDummy.position.set(p.x,5.0,p.z);lampDummy.scale.set(1,1,1);lampDummy.updateMatrix();lampHeads.setMatrixAt(n,lampDummy.matrix);
   n++;
  }
 }
 lampPoles.instanceMatrix.needsUpdate=true;lampArms.instanceMatrix.needsUpdate=true;lampHeads.instanceMatrix.needsUpdate=true;
 for(let i=0;i<streetGlow.length;i++){
  const laneX=Math.round(position.x/36)*36;
  const laneZ=Math.round(position.z/36)*36;
  streetGlow[i].position.set(laneX+(i%2?9.5:-9.5),4.8,laneZ+(i>=2?9.5:-9.5));
 }
}
// Lightweight street furniture: instanced benches, litter bins and planters.
const furnitureMetal=material(0x34434a,.62,.38),furnitureWood=material(0x8b6848,.78,.08),furnitureConcrete=material(0x747d78,.9,.02),furnitureGreen=material(0x477b50,.96);
const benchSeats=new THREE.InstancedMesh(new THREE.BoxGeometry(1.8,.14,.55),furnitureWood,300);
const benchBacks=new THREE.InstancedMesh(new THREE.BoxGeometry(1.8,.78,.13),furnitureWood,300);
const benchLegs=new THREE.InstancedMesh(new THREE.BoxGeometry(.13,.58,.48),furnitureMetal,1200);
const streetBins=new THREE.InstancedMesh(new THREE.CylinderGeometry(.32,.38,.88,10),furnitureMetal,900);
const binLids=new THREE.InstancedMesh(new THREE.CylinderGeometry(.35,.35,.09,10),furnitureConcrete,900);
const streetPlanters=new THREE.InstancedMesh(new THREE.BoxGeometry(1.3,.58,.9),furnitureConcrete,300);
const planterShrubs=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.48,1),furnitureGreen,300);
const furnitureDummy=new THREE.Object3D();
for(const mesh of [benchSeats,benchBacks,benchLegs,streetBins,binLids,streetPlanters,planterShrubs]){mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;scene.add(mesh);}
function updateStreetFurniture(ix,iz,chunkX,chunkZ){
 let benches=0,legs=0,bins=0,planters=0;
 const put=(mesh,index,x,y,z,rot=0,sx=1,sy=1,sz=1)=>{furnitureDummy.position.set(x,y,z);furnitureDummy.rotation.set(0,rot,0);furnitureDummy.scale.set(sx,sy,sz);furnitureDummy.updateMatrix();mesh.setMatrixAt(index,furnitureDummy.matrix);};
 for(let i=0;i<21;i++){
  const vx=(ix+i-10)*36,vz=(iz+i-10)*36;
  for(let seg=0;seg<20;seg++){
   const z=chunkZ-342+seg*36,x=chunkX-342+seg*36;
   if((i+seg)%3===0){
    const side=((i+seg)%2===0)?1:-1,rot=0,bx=vx+side*9.7,bz=z;
    put(benchSeats,benches,bx,.66,bz,rot);
    put(benchBacks,benches,bx,1.08,bz+side*.2,rot);
    for(const dx of [-.72,.72])for(const dz of [-.16,.16])put(benchLegs,legs++,bx+dx,.32,bz+dz,rot);
    put(streetPlanters,planters,bx-side*2.2,.34,bz+2.1,rot);
    put(planterShrubs,planters,bx-side*2.2,.88,bz+2.1,rot);
    benches++;planters++;
    const hx=x,hz=vz-side*9.7,hrot=Math.PI/2;
    put(benchSeats,benches,hx,.66,hz,hrot);
    put(benchBacks,benches,hx-side*.2,1.08,hz,hrot);
    for(const dx of [-.72,.72])for(const dz of [-.16,.16])put(benchLegs,legs++,hx+dx,.32,hz+dz,hrot);
    put(streetPlanters,planters,hx+2.1,.34,hz+side*2.2,hrot);
    put(planterShrubs,planters,hx+2.1,.88,hz+side*2.2,hrot);
    benches++;planters++;
   }
   if((i+seg)%2===0){
    const side=((i+seg)%4===0)?1:-1;
    put(streetBins,bins,vx+side*9.8,.48,z+4.1);
    put(binLids,bins,vx+side*9.8,.94,z+4.1);
    bins++;
    put(streetBins,bins,x+4.1,.48,vz+side*9.8,Math.PI/2);
    put(binLids,bins,x+4.1,.94,vz+side*9.8,Math.PI/2);
    bins++;
   }
  }
 }
 for(const [mesh,count] of [[benchSeats,benches],[benchBacks,benches],[benchLegs,legs],[streetBins,bins],[binLids,bins],[streetPlanters,planters],[planterShrubs,planters]]){mesh.count=count;mesh.instanceMatrix.needsUpdate=true;}
}
function updateEndlessRoads(position){
 const ix=Math.floor(position.x/36),iz=Math.floor(position.z/36);
 const chunkX=Math.floor(position.x/720)*720+360,chunkZ=Math.floor(position.z/720)*720+360;
 if(ix===roadTiles.lastX&&iz===roadTiles.lastZ&&roadTiles.chunkX===chunkX&&roadTiles.chunkZ===chunkZ)return;
 roadTiles.lastX=ix;roadTiles.lastZ=iz;roadTiles.chunkX=chunkX;roadTiles.chunkZ=chunkZ;
 for(let i=0;i<21;i++){
  const vx=(ix+i-10)*36,vz=(iz+i-10)*36,v=roadTiles.vertical[i],h=roadTiles.horizontal[i];
  v.road.position.set(vx,-.04,chunkZ);
  h.road.position.set(chunkX,-.04,vz);
 }
 let sv=0,sh=0,cv=0,ch=0;
 for(let i=0;i<21;i++){
  const vx=(ix+i-10)*36,vz=(iz+i-10)*36;
  for(let seg=0;seg<20;seg++){
   const z=chunkZ-342+seg*36,x=chunkX-342+seg*36;
   for(const side of [-1,1]){
    sidewalkDummy.position.set(vx+side*6.78,-.012,z);sidewalkDummy.rotation.set(0,0,0);sidewalkDummy.updateMatrix();sidewalkV.setMatrixAt(sv++,sidewalkDummy.matrix);
    sidewalkDummy.position.set(x,-.012,vz+side*6.78);sidewalkDummy.updateMatrix();sidewalkH.setMatrixAt(sh++,sidewalkDummy.matrix);
    sidewalkDummy.position.set(vx+side*7.52,.045,z);sidewalkDummy.updateMatrix();curbV.setMatrixAt(cv++,sidewalkDummy.matrix);
    sidewalkDummy.position.set(x,.045,vz+side*7.52);sidewalkDummy.updateMatrix();curbH.setMatrixAt(ch++,sidewalkDummy.matrix);
   }
  }
 }
 sidewalkV.count=sv;sidewalkH.count=sh;curbV.count=cv;curbH.count=ch;
 for(const mesh of [sidewalkV,sidewalkH,curbV,curbH])mesh.instanceMatrix.needsUpdate=true;
 updateRoadMarkings(ix,iz,chunkX,chunkZ);
 updateStreetLamps(position,chunkX,chunkZ,ix,iz);
 updateStreetFurniture(ix,iz,chunkX,chunkZ);
}
// Downtown vehicle workshop and service bay.
const garageFloor=block(-18,.035,18,18,.08,16,material(0x26383d),false);
const garageRoof=block(-18,4.5,18,18,.35,16,material(0x172a32,.45,.35),false);
for(const x of [-26,-10])for(const z of [11,25])block(x,2.2,z,.35,4.4,.35,material(0x9aaeb1,.35,.45),false);
const garageSign=block(-18,5.15,9.85,8,1.1,.18,material(0xd6ff55,.4,.1),false);
const garagePad=new THREE.Mesh(new THREE.TorusGeometry(5.2,.12,8,48),new THREE.MeshStandardMaterial({color:0xd6ff55,emissive:0x354b08}));garagePad.rotation.x=Math.PI/2;garagePad.position.set(-18,.16,18);scene.add(garagePad);
const garageLights=new THREE.PointLight(0xd6ffb2,18,28);garageLights.position.set(-18,5,18);scene.add(garageLights);
// Freight depot: a compact loading warehouse beside the downtown road.
const freightDepotPosition=new THREE.Vector3(-162,0,28);
const freightWall=material(0x687a80,.82,.12),freightRoof=material(0x293a42,.48,.42),freightAccent=material(0xd6ff55,.42,.15);
block(-162,2.4,28,17,4.8,12,freightWall,false);
block(-162,4.95,28,17.4,.22,12.4,freightRoof,false);
block(-162,2.0,21.88,7.2,3.8,.12,material(0x24343b,.48,.3),false);
block(-162,4.75,21.78,10,.72,.16,freightAccent,false);
worldCollision.addBox(-162,28,17,12);
for(const x of [-169.8,-154.2])block(x,2.45,21.7,.22,4.8,.22,freightRoof,false);
const freightBayLight=new THREE.PointLight(0xd6ffb2,12,24);freightBayLight.position.set(-162,4.5,22);scene.add(freightBayLight);

let seed=701;const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const facadeMap=makeSurfaceMap('#e5e3dd',912,6,24000,1024);facadeMap.repeat.set(2,2);
const facadeBump=makeSurfaceMap('#808080',913,8,22000,1024);facadeBump.repeat.set(2,2);
const facades=[0x9babb0,0xb9b4a8,0x70868e,0xc2b49d,0x7f9291,0x96978f].map(c=>{const m=material(c,.9,.025);m.map=facadeMap;m.bumpMap=facadeBump;m.bumpScale=.028;m.needsUpdate=true;return m;});
const glass=new THREE.MeshPhysicalMaterial({color:0x9ac4d0,roughness:.16,metalness:.16,clearcoat:1,clearcoatRoughness:.1,envMapIntensity:1.45});
const windowTransforms=[];
const facadeDetailTransforms=[];
const rooftopEquipmentTransforms=[];
// Capital landmarks: distinctive skyline and civic architecture, kept lightweight for mobile.
const landmarkStone=material(0xc9c4b5,.82,.08),landmarkRoof=material(0x465b63,.55,.3),landmarkGlass=material(0x6f9ca8,.24,.22),landmarkGold=material(0xb99a58,.38,.55);
function addCapitalLandmark(kind,cx,cz){
 const addWindow=(x,y,z,w,h)=>block(x,y,z,w,h,.09,landmarkGlass,false);
 if(kind==='capitol'){
  block(cx,0.22,cz,17,.42,15,landmarkStone,false);
  block(cx,3.8,cz,13,7.2,10,facades[1],false);worldCollision.addBox(cx,cz,13,10);
  block(cx,7.55,cz,14,.5,11,landmarkRoof,false);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(3.35,24,14,0,Math.PI*2,0,Math.PI/2),landmarkGold);dome.position.set(cx,7.8,cz);dome.castShadow=true;scene.add(dome);
  const finial=new THREE.Mesh(new THREE.ConeGeometry(.38,1.5,12),landmarkGold);finial.position.set(cx,11.1,cz);scene.add(finial);
  for(let i=0;i<6;i++){const x=cx-5+i*2;const col=new THREE.Mesh(new THREE.CylinderGeometry(.22,.27,5.5,12),landmarkStone);col.position.set(x,3.1,cz-5.3);col.castShadow=true;scene.add(col);worldCollision.addBox(x,cz-5.3,.55,.55);}
  for(let i=-2;i<=2;i++)addWindow(cx+i*2.15,3.7,cz-5.08,1.05,2.4);
  const fountain=new THREE.Mesh(new THREE.CylinderGeometry(2.0,2.25,.42,24),landmarkStone);fountain.position.set(cx,0.25,cz+10);scene.add(fountain);
  const water=new THREE.Mesh(new THREE.CircleGeometry(1.7,24),new THREE.MeshStandardMaterial({color:0x4d9cae,roughness:.2,metalness:.18}));water.rotation.x=-Math.PI/2;water.position.set(cx,.48,cz+10);scene.add(water);
 }else if(kind==='cathedral'){
  block(cx,.18,cz,15,.36,17,landmarkStone,false);
  block(cx,5.2,cz,10,10,13,facades[3],false);worldCollision.addBox(cx,cz,10,13);
  for(const side of [-1,1]){
   block(cx+side*5.7,8,cz-4,3.1,16,3.1,landmarkStone,false);worldCollision.addBox(cx+side*5.7,cz-4,3.1,3.1);
   const spire=new THREE.Mesh(new THREE.ConeGeometry(2.1,5,4),landmarkRoof);spire.position.set(cx+side*5.7,18.5,cz-4);spire.rotation.y=Math.PI/4;scene.add(spire);
  }
  const rose=new THREE.Mesh(new THREE.CircleGeometry(1.35,24),landmarkGold);rose.position.set(cx,7.4,cz-6.57);scene.add(rose);
  for(let i=-2;i<=2;i++)addWindow(cx+i*1.65,4.6,cz-6.58,.72,2.2);
 }else if(kind==='finance'){
  const towers=[[-6,-5,43,7,7],[5,-5,57,8,8],[-5,6,34,7,7],[6,6,48,7,7]];
  for(const [ox,oz,height,w,d] of towers){
   block(cx+ox,height/2,cz+oz,w,height,d,landmarkGlass,false);worldCollision.addBox(cx+ox,cz+oz,w,d);
   block(cx+ox,height+.25,cz+oz,w+.5,.5,d+.5,landmarkRoof,false);
   const crown=new THREE.Mesh(new THREE.BoxGeometry(w*.28,2,d*.28),landmarkGold);crown.position.set(cx+ox,height+1.5,cz+oz);scene.add(crown);
  }
 }else if(kind==='stadium'){
  const bowl=new THREE.Mesh(new THREE.CylinderGeometry(8.5,10,5.5,32,1,true),material(0x778b89,.8));bowl.position.set(cx,2.8,cz);bowl.castShadow=true;scene.add(bowl);worldCollision.addBox(cx,cz,17,17);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(8.6,.65,8,40),landmarkStone);rim.rotation.x=Math.PI/2;rim.position.set(cx,5.4,cz);scene.add(rim);
  const pitch=new THREE.Mesh(new THREE.PlaneGeometry(10,5.5),material(0x47754c));pitch.rotation.x=-Math.PI/2;pitch.position.set(cx,.12,cz);scene.add(pitch);
  for(let i=-3;i<=3;i++){const light=new THREE.Mesh(new THREE.BoxGeometry(.22,7,.22),landmarkStone);light.position.set(cx+i*2.1,7,cz-7.5);scene.add(light);}
 }else if(kind==='supertall'){
  block(cx,.35,cz,23,.7,22,landmarkStone,false);
  block(cx,2.1,cz,19,3.5,18,facades[2],false);worldCollision.addBox(cx,cz,19,18);
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(2.4,5.6,94,12,8,false),landmarkGlass);
  shaft.position.set(cx,50.2,cz);shaft.castShadow=true;shaft.receiveShadow=true;scene.add(shaft);
  const crown=new THREE.Mesh(new THREE.CylinderGeometry(1.9,2.5,7,12),landmarkRoof);crown.position.set(cx,100.5,cz);scene.add(crown);
  for(let y=18;y<91;y+=12){const radius=5.6-(y-3)*.034;const ring=new THREE.Mesh(new THREE.TorusGeometry(radius,.09,5,32),landmarkGold);ring.rotation.x=Math.PI/2;ring.position.set(cx,y,cz);scene.add(ring);}
  const spire=new THREE.Mesh(new THREE.ConeGeometry(.65,12,10),landmarkGold);spire.position.set(cx,110,cz);scene.add(spire);
 }else if(kind==='milad'){
  const base=new THREE.Mesh(new THREE.CylinderGeometry(1.8,4.2,9,16),landmarkStone);base.position.set(cx,4.5,cz);scene.add(base);
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.72,1.8,54,14,5),landmarkGlass);shaft.position.set(cx,35.5,cz);scene.add(shaft);
  const lowerDeck=new THREE.Mesh(new THREE.CylinderGeometry(3.2,2.2,2.2,20),landmarkGold);lowerDeck.position.set(cx,61,cz);scene.add(lowerDeck);
  const upperDeck=new THREE.Mesh(new THREE.CylinderGeometry(2.6,3.2,3.8,20),landmarkGold);upperDeck.position.set(cx,64,cz);scene.add(upperDeck);
  const mast=new THREE.Mesh(new THREE.CylinderGeometry(.045,.18,18,8),landmarkGold);mast.position.set(cx,75,cz);scene.add(mast);
  const plaza=new THREE.Mesh(new THREE.CylinderGeometry(10,11,.35,32),landmarkStone);plaza.position.set(cx,.18,cz);scene.add(plaza);
  worldCollision.addCircle(cx,cz,4.5);
 }else if(kind==='azadi'){
  const shape=new THREE.Shape();
  shape.moveTo(-12,0);shape.lineTo(-8.8,0);shape.lineTo(-4.3,17);shape.lineTo(-3.2,25);shape.lineTo(3.2,25);shape.lineTo(4.3,17);shape.lineTo(8.8,0);shape.lineTo(12,0);shape.lineTo(6.2,19);shape.lineTo(5.2,28);shape.lineTo(-5.2,28);shape.lineTo(-6.2,19);shape.closePath();
  const hole=new THREE.Path();hole.moveTo(-6.2,0);hole.lineTo(-3.5,16);hole.lineTo(-2.2,21);hole.lineTo(2.2,21);hole.lineTo(3.5,16);hole.lineTo(6.2,0);hole.closePath();shape.holes.push(hole);
  const arch=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:2.6,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.18,bevelThickness:.18}),landmarkStone);
  arch.position.set(cx,0,cz-1.3);arch.castShadow=true;arch.receiveShadow=true;scene.add(arch);
  worldCollision.addBox(cx,cz,24,3);
  const plaza=new THREE.Mesh(new THREE.CylinderGeometry(14,14,.22,40),material(0x858a86,.95));plaza.position.set(cx,.02,cz);scene.add(plaza);
  const pool=new THREE.Mesh(new THREE.CircleGeometry(5.2,32),new THREE.MeshStandardMaterial({color:0x438ca1,roughness:.2,metalness:.15}));
  pool.rotation.x=-Math.PI/2;pool.position.set(cx,.15,cz+10);scene.add(pool);
 }else if(kind==='station'){
  block(cx,.18,cz,17,.36,14,landmarkStone,false);
  block(cx,3.4,cz,15,6.4,11,facades[0],false);worldCollision.addBox(cx,cz,15,11);
  const roof=new THREE.Mesh(new THREE.CylinderGeometry(5.5,5.5,15,24,1,true,0,Math.PI),landmarkRoof);roof.rotation.z=Math.PI/2;roof.position.set(cx,6.7,cz);scene.add(roof);
  for(let i=-3;i<=3;i++)addWindow(cx+i*1.8,3.2,cz-5.58,1.15,2.4);
  block(cx,6.5,cz-7.5,7,.5,.5,landmarkGold,false);
 }
}
const capitalLandmarks=[{gx:0,gz:0,kind:'capitol'},{gx:2,gz:1,kind:'cathedral'},{gx:1,gz:-3,kind:'finance'},{gx:-2,gz:-1,kind:'stadium'},{gx:3,gz:0,kind:'station'},{gx:-5,gz:-4,kind:'supertall'},{gx:5,gz:-4,kind:'milad'},{gx:-5,gz:4,kind:'azadi'}];

const commercialCells=[
 {gx:4,gz:2,shops:[['MARKET','#f2c14e',0xb7a58d],['CAFE','#d88d68',0x9d8b7b],['BAKERY','#e6bd76',0xc2aa8b],['LAUNDRY','#76b9c9',0x9aabae]]},
 {gx:6,gz:5,shops:[['PHARMACY','#58c9a5',0xa8b9b0],['ELECTRO','#65b6e8',0x879ca5],['FASHION','#e58cb4',0xb8a6a0],['TOYS','#e9a95c',0xb7a28c]]},
 {gx:-7,gz:6,shops:[['CITY BANK','#e0bd62',0x9d9b8c],['BOOKS','#d4a36a',0xb4a38c],['COFFEE','#c58a63',0x8e8980],['BARBER','#9aabb8',0x92999b]]},
 {gx:8,gz:-7,shops:[['RESTAURANT','#e28b54',0xb39a84],['MARKET','#e8c35d',0xb4a48b],['FLOWERS','#76bd82',0xb6b2a0],['ICE CREAM','#d98fb4',0xb4a3a6]]},
 {gx:-9,gz:-5,shops:[['CINEMA','#9b8be0',0x777e8d],['SPORTS','#71b9b0',0x9da69f],['MOBILE','#72a9e3',0x9aa9ad],['MUSIC','#d58d68',0x9e9187]]},
 {gx:10,gz:9,shops:[['HOTEL','#d7bd85',0xb8aa98],['JEWELRY','#d6b85d',0xaaa18f],['GROCERY','#8cc477',0xb3aa92],['PET SHOP','#83b5a2',0xa5aaa0]]}
];
const shopTrimMat=material(0x303b40,.55,.3),shopAwningMats=[material(0xf0eee4,.78),material(0xb94f42,.76),material(0x345d72,.72),material(0xd0a74d,.68,.12)];
const shopFloorMat=material(0x62696a,.94),shopFrameMat=material(0x26343a,.58,.28),shopShelfMat=material(0x765b43,.82);
const shopSignMaterials=new Map();
function makeShopSign(label,accent){
 const key=label+'-'+accent;if(shopSignMaterials.has(key))return shopSignMaterials.get(key);
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#17252b';ctx.fillRect(0,0,512,128);
 ctx.fillStyle=accent;ctx.fillRect(8,8,496,112);ctx.fillStyle='#17252b';ctx.fillRect(15,15,482,98);
 ctx.fillStyle=accent;ctx.font='900 48px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor=accent;ctx.shadowBlur=12;ctx.fillText(label,256,65);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const mat=new THREE.MeshBasicMaterial({map:tex,toneMapped:false});shopSignMaterials.set(key,mat);return mat;
}
function addCommercialBlock(cx,cz,shops){
 block(cx,.055,cz+1.5,31,.11,17,shopFloorMat,false);
 for(let i=0;i<3;i++){
  const [label,accent,facadeColor]=shops[i],x=cx+(i-1)*9.45,z=cz+1.6,w=8.65,d=8.4,h=7.6,front=z-d/2;
  const facade=material(facadeColor,.88,.035);
  block(x,h/2,z,w,h,d,facade,!mobileGraphics);worldCollision.addBox(x,z,w,d);
  block(x,h-.16,z,w+.22,.32,d+.22,shopTrimMat,false);
  block(x,.32,z,w+.12,.64,d+.12,shopTrimMat,false);
  block(x-1.88,2.75,front-.075,2.12,2.85,.13,glass,false);
  block(x+1.88,2.75,front-.075,2.12,2.85,.13,glass,false);
  block(x,2.05,front-.105,1.52,4.1,.16,shopFrameMat,false);
  block(x,2.12,front-.2,1.28,3.55,.055,glass,false);
  block(x+.38,2.05,front-.245,.07,.07,.035,shopAwningMats[3],false);
  // Refined storefront glazing: framed display bays, door pull and a raised entrance sill.
  for(const side of [-1,1]){
   block(x+side*2.91,2.75,front-.17,.075,2.88,.12,shopFrameMat,false);
   block(x+side*1.88,4.19,front-.17,2.08,.075,.12,shopFrameMat,false);
   block(x+side*1.88,1.31,front-.17,2.08,.075,.12,shopFrameMat,false);
  }
  block(x,4.18,front-.18,1.48,.075,.13,shopFrameMat,false);
  block(x,4.37,front-.2,8.05,.09,.16,shopTrimMat,false);
  block(x, .13,front-.45,2.05,.22,.78,material(0x9a9b93,.88,.04),false);
  block(x+.47,2.05,front-.285,.045,.34,.045,shopAwningMats[3],false);
  block(x+.47,2.05,front-.315,.075,.075,.055,shopTrimMat,false);
  for(const side of [-1,1]){
   block(x+side*2.55,2.75,front-.16,.12,3.05,.2,shopFrameMat,false);
   block(x+side*2.55,4.28,front-.17,.12,.1,.22,shopFrameMat,false);
   block(x+side*2.55,1.2,front-.16,.12,.1,.22,shopFrameMat,false);
   const lamp=block(x+side*3.05,5.25,front-.22,.22,.38,.16,material(0xffdf9a,.35,.08),false);
   lamp.material.emissive=new THREE.Color(0xffb95e);lamp.material.emissiveIntensity=.65;
  }
  for(let stripe=0;stripe<8;stripe++){
   const awn=block(x-3.35+stripe*.96,4.42,front-.62,.96,.16,1.15,shopAwningMats[stripe%2===0?0:1],false);
   awn.rotation.x=-.08;
  }
  block(x,5.78,front-.17,8.05,1.18,.32,shopTrimMat,false);
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(7.72,.88),makeShopSign(label,accent));sign.position.set(x,5.78,front-.345);sign.rotation.y=Math.PI;scene.add(sign);
  for(const side of [-1,1]){
   block(x+side*1.82,1.35,front+1.05,1.2,.16,1.5,shopShelfMat,false);
   for(let p=0;p<3;p++){
    const product=block(x+side*(1.72+p*.3),1.72+(p%2)*.22,front+.98,.22,.52,.28,material([0xc78b55,0x6a9c9b,0xd5c36f][p],.72),false);
    product.rotation.y=(p-1)*.12;
   }
  }
  block(x,7.88,z,8.05,.38,8.65,shopTrimMat,false);
  for(const side of [-1,1]){
   block(x+side*2.2,8.18,z+.8,1.05,.34,1.2,material(0x69777a,.78,.18),false);
   block(x+side*2.2,8.38,z+.8,.78,.08,.92,shopFrameMat,false);
  }
 }
 for(const side of [-1,1]){
  block(cx+side*15,.28,cz-3.6,2.1,.56,1.8,material(0x555f54,.95),false);
  const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(.78,mobileGraphics?0:1),material(0x47754f,.98));shrub.position.set(cx+side*15,.92,cz-3.6);scene.add(shrub);
 }
}
function addRealEstateOffice(cx,cz){
 const stone=material(0xb9b5a8,.78,.08),frame=material(0x263840,.48,.42),gold=material(0xc9a45b,.35,.55),floor=material(0x777d7a,.92);
 block(cx,.06,cz,19,.12,17,floor,false);
 block(cx,3.8,cz+7.1,17,7.6,.5,stone,!mobileGraphics);
 block(cx-8.25,3.8,cz,.5,7.6,14.2,stone,!mobileGraphics);
 block(cx+8.25,3.8,cz,.5,7.6,14.2,stone,!mobileGraphics);
 block(cx-6,3.8,cz-7.1,5,7.6,.5,stone,!mobileGraphics);
 block(cx+6,3.8,cz-7.1,5,7.6,.5,stone,!mobileGraphics);
 block(cx,7.65,cz,18,.5,16,frame,false);
 block(cx,7.95,cz,16.8,.14,15,stone,false);
 block(cx-5.8,2.9,cz-7.43,4.2,3.8,.12,glass,false);
 block(cx+5.8,2.9,cz-7.43,4.2,3.8,.12,glass,false);
 for(const x of [cx-8,cx-3.7,cx+3.7,cx+8])block(x,3.8,cz-7.5,.16,7.2,.22,frame,false);
 block(cx,5.55,cz-7.62,8.2,1.15,.42,frame,false);
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(7.8,.82),makeShopSign('CITY REAL ESTATE','#e2bd68'));
 sign.position.set(cx,5.55,cz-7.86);sign.rotation.y=Math.PI;scene.add(sign);
 block(cx,2.1,cz-7.35,2.15,4.2,.16,frame,false);
 block(cx,2.15,cz-7.47,1.82,3.85,.055,glass,false);
 block(cx+.58,2.1,cz-7.55,.08,.08,.035,gold,false);
 block(cx,1.0,cz-1.6,5.4,1.2,1.5,frame,false);
 block(cx,1.66,cz-1.6,5.55,.14,1.58,gold,false);
 block(cx-3.5,1.25,cz+1.6,1.7,2.5,1.7,material(0xe4dfd1,.8),false);
 block(cx+3.5,1.25,cz+1.6,1.7,2.5,1.7,material(0x9caeb2,.35,.28),false);
 const tower=new THREE.Mesh(new THREE.BoxGeometry(1.15,3.6,1.05),landmarkGlass);tower.position.set(cx+3.5,4.3,cz+1.6);scene.add(tower);
 block(cx,4.05,cz+7.38,16,.22,.3,gold,false);
 worldCollision.addBox(cx-8.25,cz,.5,14.2);
 worldCollision.addBox(cx+8.25,cz,.5,14.2);
 worldCollision.addBox(cx,cz+7.1,17,.5);
 worldCollision.addBox(cx-6.0,cz-7.1,5,.5);
 worldCollision.addBox(cx+6.0,cz-7.1,5,.5);
}
for(let gx=-14;gx<=13;gx++)for(let gz=-14;gz<=13;gz++){
 const cx=gx*36+18,cz=gz*36+18;
 if(gx===-4&&gz===0){
  block(cx,-.025,cz,30,.16,30,material(0x44494a,.94),false);
  for(const edge of [-14.7,14.7]){block(cx+edge,.12,cz,.28,.24,30,material(0x8c918d),false);block(cx,.12,cz+edge,30,.24,.28,material(0x8c918d),false);}
  const lineMat=material(0xe4dfbd,.78);
  for(let row=0;row<2;row++){const rowZ=cz+(row===0?-8.5:8.5);for(let k=0;k<=6;k++){const x=cx-13.5+k*4.5;block(x,.075,rowZ,.055,.025,8.2,lineMat,false);}block(cx,.075,rowZ+(row===0?-4.1:4.1),28,.025,.055,lineMat,false);}
  block(cx,.09,cz,28,.04,.16,material(0xd5d0b8,.7),false);
  block(cx,2.2,cz-13.9,9,.35,.3,material(0x24343a,.5,.3),false);
  block(cx,2.55,cz-13.9,8,.55,.18,material(0xe3c96f,.35,.25),false);
  continue;
 }
 if(gx===-1&&gz===0)continue;
 const landmark=capitalLandmarks.find(v=>v.gx===gx&&v.gz===gz);if(landmark){addCapitalLandmark(landmark.kind,cx,cz);continue;}
 const commercial=commercialCells.find(v=>v.gx===gx&&v.gz===gz);if(commercial){addCommercialBlock(cx,cz,commercial.shops);continue;}
 if(gx===-11&&gz===8){addRealEstateOffice(cx,cz);continue;}
 if((gx===-1&&gz===1)||(gx===1&&gz===-1)||(gx===3&&gz===-2)||(gx===-3&&gz===2)||(gx===-4&&gz===-3)||(gx===4&&gz===3)){block(cx,-.02,cz,20,.15,20,M.walk,false);for(let i=0;i<12;i++)tree(cx+(rnd()-.5)*14.4,cz+(rnd()-.5)*14.4);continue}
 for(let i=0;i<4;i++){const x=cx+(rnd()-.5)*12,z=cz+(rnd()-.5)*12,w=4+rnd()*4,d=4+rnd()*4,h=8+rnd()*24;
 block(x,h/2,z,w,h,d,facades[Math.floor(rnd()*facades.length)]);worldCollision.addBox(x,z,w,d);
 // Rooftop HVAC details add skyline variety using two instanced meshes for the whole city.
 rooftopEquipmentTransforms.push({x:x+(rnd()-.5)*w*.28,y:h+.24,z:z+(rnd()-.5)*d*.28,sx:Math.min(1.7,w*.32),sy:.48,sz:Math.min(1.25,d*.3)});
 // Reusable architectural trim transforms: corner pilasters, roof cornice and floor bands.
 for(const sx of [-1,1])for(const sz of [-1,1])facadeDetailTransforms.push({x:x+sx*(w/2-.09),y:h/2,z:z+sz*(d/2-.09),sx:.16,sy:h,sz:.16});
 const rim=.18;
 facadeDetailTransforms.push({x,y:h-.02,z:z-d/2+rim/2,sx:w+.22,sy:rim,sz:rim});
 facadeDetailTransforms.push({x,y:h-.02,z:z+d/2-rim/2,sx:w+.22,sy:rim,sz:rim});
 facadeDetailTransforms.push({x:x-w/2+rim/2,y:h-.02,z,sx:rim,sy:rim,sz:d+.22});
 facadeDetailTransforms.push({x:x+w/2-rim/2,y:h-.02,z,sx:rim,sy:rim,sz:d+.22});
 for(let band=3.2;band<h-2;band+=6.4){
  facadeDetailTransforms.push({x,y:band,z:z-d/2-.025,sx:w+.08,sy:.075,sz:.075});
  facadeDetailTransforms.push({x,y:band,z:z+d/2+.025,sx:w+.08,sy:.075,sz:.075});
 }
 if(h>24)block(x,h+.4,z,w*.25,.8,d*.3,M.dark,false);
 const floors=Math.floor((h-2.2)/3.2);
 for(let floor=0;floor<floors;floor++){
  const y=2.0+floor*3.2;
  for(let wx=-w/2+1;wx<=w/2-0.65;wx+=1.55){
   windowTransforms.push({x:x+wx,y,z:z+d/2+.052,rotation:0});
   windowTransforms.push({x:x+wx,y,z:z-d/2-.052,rotation:Math.PI});
  }
  for(let wz=-d/2+1;wz<=d/2-.65;wz+=1.55){
   windowTransforms.push({x:x+w/2+.052,y,z:z+wz,rotation:Math.PI/2});
   windowTransforms.push({x:x-w/2-.052,y,z:z+wz,rotation:-Math.PI/2});
  }
 }
 }}
// Closed city perimeter: visible architectural walls and collision barriers.
const perimeterWallMat=material(0x687579,.88,.12),perimeterCapMat=material(0x9aa3a0,.72,.18);
for(const [x,z,w,d] of [[0,-510,1024,3],[0,510,1024,3],[-510,0,3,1024],[510,0,3,1024]]){
 block(x,6.5,z,w,13,d,perimeterWallMat,false);
 block(x,13.1,z,w,.35,d+0.25,perimeterCapMat,false);
 worldCollision.addBox(x,z,w,d);
}
for(let p=-480;p<=480;p+=48){
 for(const [x,z] of [[p,-510],[p,510]])block(x,7.2,z,1.1,14.4,4.2,perimeterCapMat,false);
 for(const [x,z] of [[-510,p],[510,p]])block(x,7.2,z,4.2,14.4,1.1,perimeterCapMat,false);
}
// Batched facade detailing keeps draw calls low while adding depth to city architecture.
const facadeTrimMaterial=new THREE.MeshStandardMaterial({color:0xc2c0b5,roughness:.72,metalness:.08});
const facadeDetailGeometry=new THREE.BoxGeometry(1,1,1);
const windowDummy=new THREE.Object3D();
const facadeDetails=new THREE.InstancedMesh(facadeDetailGeometry,facadeTrimMaterial,facadeDetailTransforms.length);
facadeDetailTransforms.forEach((v,i)=>{
 windowDummy.position.set(v.x,v.y,v.z);
 windowDummy.scale.set(v.sx,v.sy,v.sz);
 windowDummy.rotation.set(0,0,0);
 windowDummy.updateMatrix();
 facadeDetails.setMatrixAt(i,windowDummy.matrix);
});
facadeDetails.instanceMatrix.needsUpdate=true;
facadeDetails.castShadow=false;
facadeDetails.receiveShadow=true;
scene.add(facadeDetails);
const rooftopUnitMat=new THREE.MeshStandardMaterial({color:0x59666a,roughness:.72,metalness:.28});
const rooftopVentMat=new THREE.MeshStandardMaterial({color:0x303a3e,roughness:.78,metalness:.2});
const rooftopUnits=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),rooftopUnitMat,rooftopEquipmentTransforms.length);
const rooftopVents=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),rooftopVentMat,rooftopEquipmentTransforms.length);
rooftopEquipmentTransforms.forEach((v,i)=>{windowDummy.position.set(v.x,v.y,v.z);windowDummy.scale.set(v.sx,v.sy,v.sz);windowDummy.rotation.set(0,0,0);windowDummy.updateMatrix();rooftopUnits.setMatrixAt(i,windowDummy.matrix);windowDummy.position.set(v.x,v.y+v.sy*.53,v.z);windowDummy.scale.set(v.sx*.72,.055,v.sz*.78);windowDummy.updateMatrix();rooftopVents.setMatrixAt(i,windowDummy.matrix);});
for(const mesh of [rooftopUnits,rooftopVents]){mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=false;mesh.receiveShadow=true;scene.add(mesh);}
// Recessed-looking window frames and projecting sills add architectural depth without extra draw calls.
const windowFrameMat=new THREE.MeshStandardMaterial({color:0x39464a,roughness:.72,metalness:.22});
const windowSillMat=new THREE.MeshStandardMaterial({color:0xc2c0b5,roughness:.68,metalness:.08});
const windowFrameMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.98,1.24,.085),windowFrameMat,windowTransforms.length);
const windowSillMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1.02,.075,.16),windowSillMat,windowTransforms.length);
const windowGeometry=new THREE.BoxGeometry(.82,1.08,.065);
const buildingWindows=new THREE.InstancedMesh(windowGeometry,windowMaterial,windowTransforms.length);
windowTransforms.forEach((v,i)=>{
 const nx=Math.sin(v.rotation),nz=Math.cos(v.rotation);
 windowDummy.position.set(v.x+nx*.045,v.y,v.z+nz*.045);windowDummy.rotation.set(0,v.rotation,0);windowDummy.updateMatrix();windowFrameMesh.setMatrixAt(i,windowDummy.matrix);
 windowDummy.position.set(v.x+nx*.075,v.y-.59,v.z+nz*.075);windowDummy.scale.set(1,1,1);windowDummy.updateMatrix();windowSillMesh.setMatrixAt(i,windowDummy.matrix);
 windowDummy.position.set(v.x,v.y,v.z);windowDummy.updateMatrix();buildingWindows.setMatrixAt(i,windowDummy.matrix);
 const lit=rnd()>.58;const shade=lit?.72+rnd()*.28:.24+rnd()*.2;buildingWindows.setColorAt(i,new THREE.Color().setRGB(shade,shade*(.98+rnd()*.04),shade*(.94+rnd()*.08)));
});
for(const mesh of [windowFrameMesh,windowSillMesh,buildingWindows]){mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=false;mesh.receiveShadow=false;scene.add(mesh);}
if(buildingWindows.instanceColor)buildingWindows.instanceColor.needsUpdate=true;
const insideShowroomLot=(x,z)=>x>-142&&x<-110&&z>2&&z<34;
for(const x of roads)for(let z=-195;z<200;z+=25){if(roads.some(r=>Math.abs(z-r)<9.5))continue;for(const s of [-1,1])if(!insideShowroomLot(x+s*9.1,z))tree(x+s*9.1,z);}
for(const z of roads)for(let x=-195;x<200;x+=25){if(roads.some(r=>Math.abs(x-r)<9.5))continue;for(const s of [-1,1])if(!insideShowroomLot(x,z+s*9.1))tree(x,z+s*9.1);}

// Procedural human avatar with more natural proportions, layered clothing and articulated joints.
const player=new THREE.Group();scene.add(player);
attachContactShadow(player,1.25,1.55,.62);
// Character PBR: restrained skin grain and fabric microtexture, generated locally for fast loading.
const skinGrain=makeSurfaceMap('#c58f72',1701,4,1800,256);
const fabricGrain=makeSurfaceMap('#808080',1702,7,2600,256);
const skinMat=new THREE.MeshPhysicalMaterial({color:0xffffff,map:skinGrain,roughness:.78,metalness:0,sheen:.12,sheenRoughness:.88,clearcoat:.025});
const shirtMat=new THREE.MeshPhysicalMaterial({color:0x344f60,map:fabricGrain,roughness:.91,metalness:0,sheen:.08,sheenRoughness:.95});
const pantsMat=new THREE.MeshPhysicalMaterial({color:0x273440,map:fabricGrain,roughness:.94,metalness:0});
const shoeMat=new THREE.MeshPhysicalMaterial({color:0x171c20,roughness:.72,metalness:.04,clearcoat:.18,clearcoatRoughness:.42});
const hairMat=new THREE.MeshPhysicalMaterial({color:0x29231f,roughness:.82,metalness:0,sheen:.18,sheenRoughness:.72});
const pelvis=new THREE.Mesh(new THREE.SphereGeometry(.235,16,12),pantsMat);pelvis.scale.set(1,.68,.82);pelvis.position.y=.91;pelvis.castShadow=true;player.add(pelvis);
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.255,.58,8,16),shirtMat);torso.scale.set(1.13,1.02,.86);torso.position.y=1.34;torso.castShadow=true;player.add(torso);
const chest=new THREE.Mesh(new THREE.SphereGeometry(.275,16,12),shirtMat);chest.scale.set(1.12,.68,.86);chest.position.set(0,1.53,0);chest.castShadow=true;player.add(chest);
const collar=new THREE.Mesh(new THREE.TorusGeometry(.105,.025,7,18),material(0x263c49,.9));collar.position.set(0,1.76,0);collar.rotation.x=Math.PI/2;player.add(collar);
const belt=new THREE.Mesh(new THREE.BoxGeometry(.43,.055,.29),material(0x20272b,.78));belt.position.y=1.0;player.add(belt);
const beltBuckle=new THREE.Mesh(new THREE.BoxGeometry(.075,.052,.018),new THREE.MeshStandardMaterial({color:0x9b865d,metalness:.72,roughness:.32}));beltBuckle.position.set(0,1.005,-.151);player.add(beltBuckle);
const shirtPocket=new THREE.Mesh(new THREE.BoxGeometry(.105,.13,.018),shirtMat);shirtPocket.position.set(.16,1.48,-.224);player.add(shirtPocket);
const pocketFlap=new THREE.Mesh(new THREE.BoxGeometry(.112,.027,.022),material(0x2d4655,.9));pocketFlap.position.set(.16,1.55,-.237);player.add(pocketFlap);
for(let i=0;i<3;i++){const button=new THREE.Mesh(new THREE.SphereGeometry(.012,8,6),material(0xb9b4a5,.55,.18));button.position.set(-.018,1.49-i*.105,-.252);player.add(button);}
const neck=new THREE.Mesh(new THREE.CylinderGeometry(.078,.095,.17,12),skinMat);neck.position.y=1.79;player.add(neck);
const head=new THREE.Group();head.position.set(0,2.02,0);player.add(head);
const face=new THREE.Mesh(new THREE.SphereGeometry(.205,24,20),skinMat);face.scale.set(.91,1.12,.91);face.castShadow=true;head.add(face);
const jaw=new THREE.Mesh(new THREE.SphereGeometry(.155,16,12),skinMat);jaw.scale.set(.95,.62,.9);jaw.position.set(0,-.105,-.012);head.add(jaw);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.214,20,16,0,Math.PI*2,0,Math.PI*.53),hairMat);hair.position.y=.06;head.add(hair);
const backHair=new THREE.Mesh(new THREE.SphereGeometry(.17,14,12),hairMat);backHair.scale.set(1,.8,.55);backHair.position.set(0,-.015,.105);head.add(backHair);
const earGeo=new THREE.SphereGeometry(.052,12,10);
for(const side of [-1,1]){const ear=new THREE.Mesh(earGeo,skinMat);ear.scale.set(.72,1,.65);ear.position.set(side*.194,-.015,0);head.add(ear);}
const eyeMat=material(0x171b20,.42),eyeWhite=material(0xf1eee7,.62),browMat=material(0x332a25,.96);
for(const x of [-.078,.078]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.027,12,10),eyeWhite);eye.position.set(x,.025,-.177);head.add(eye);const pupil=new THREE.Mesh(new THREE.SphereGeometry(.013,10,8),eyeMat);pupil.position.set(x,.023,-.201);head.add(pupil);const brow=new THREE.Mesh(new THREE.CapsuleGeometry(.012,.052,3,6),browMat);brow.position.set(x,.073,-.177);brow.rotation.z=x<0?-.12:.12;head.add(brow);}
const nose=new THREE.Mesh(new THREE.SphereGeometry(.038,12,10),skinMat);nose.scale.set(.72,.9,1);nose.position.set(0,-.035,-.19);head.add(nose);
const mouth=new THREE.Mesh(new THREE.BoxGeometry(.065,.009,.012),material(0x754b45,.9));mouth.position.set(0,-.112,-.183);head.add(mouth);
const arms=[],legs=[];
function makeLimb(parent,r,len,mat){const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(r,len,6,12),mat);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
for(const side of [-1,1]){
 const shoulder=new THREE.Group();shoulder.position.set(side*.33,1.58,0);player.add(shoulder);
 const shoulderCap=new THREE.Mesh(new THREE.SphereGeometry(.125,14,12),shirtMat);shoulderCap.scale.set(1,.9,.95);shoulderCap.position.y=-.055;shoulder.add(shoulderCap);
 const upper=makeLimb(shoulder,.105,.29,shirtMat);upper.position.y=-.19;
 const elbow=new THREE.Group();elbow.position.y=-.39;shoulder.add(elbow);
 const fore=makeLimb(elbow,.073,.27,skinMat);fore.position.y=-.17;
 const cuff=new THREE.Mesh(new THREE.TorusGeometry(.074,.012,6,14),material(0x293f4c,.9));cuff.position.y=-.285;elbow.add(cuff);
 const hand=new THREE.Mesh(new THREE.SphereGeometry(.067,12,10),skinMat);hand.scale.set(.85,1.12,.72);hand.position.y=-.345;elbow.add(hand);
 for(let finger=0;finger<3;finger++){const digit=makeLimb(elbow,.014,.055,skinMat);digit.position.set((finger-1)*.027,-.405,-.012);digit.rotation.z=(finger-1)*-.16;}
 const thumb=makeLimb(elbow,.018,.052,skinMat);thumb.position.set(side*.066,-.35,-.005);thumb.rotation.z=side*-.8;arms.push({shoulder,elbow,side});
 const hip=new THREE.Group();hip.position.set(side*.145,.86,0);player.add(hip);
 const thigh=makeLimb(hip,.112,.35,pantsMat);thigh.position.y=-.22;
 const knee=new THREE.Group();knee.position.y=-.43;hip.add(knee);
 const shin=makeLimb(knee,.078,.32,pantsMat);shin.position.y=-.19;
 const sole=new THREE.Mesh(new THREE.SphereGeometry(1,16,10),material(0x0d1114,.96));sole.scale.set(.108,.025,.198);sole.position.set(0,-.405,-.075);knee.add(sole);
  const shoe=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),shoeMat);shoe.scale.set(.105,.065,.19);shoe.position.set(0,-.37,-.075);shoe.castShadow=true;knee.add(shoe);
  for(let lace=0;lace<3;lace++){const laceLine=new THREE.Mesh(new THREE.BoxGeometry(.052,.008,.009),material(0xc1bdb3,.8));laceLine.position.set(0,-.335-lace*.012,-.19);knee.add(laceLine);}
  legs.push({hip,knee,side});
}
player.position.set(2,0,4);
updateEndlessRoads(player.position);

// Parked cars are original low-poly procedural models.
const cars=[],colors=[0xd85e48,0xe0c85f,0x4e7d9c,0xe5e7e2,0x52665c,0x323d48,0x8c4f83,0x287a68,0x9a6a3d,0x4c5f9a];
const carStyles=[
 {name:'MERCEDES-BENZ A-CLASS',body:[1.94,.54,3.78],cabin:[1.53,.61,1.68],cabinZ:-.12,roof:[1.48,.11,1.42],roofZ:-.12,hood:[1.62,.12,.82],hoodZ:-1.35,trunk:[1.58,.11,.48],trunkZ:1.55,wheel:.31},
 {name:'MERCEDES-BENZ C-CLASS',body:[2.04,.58,4.12],cabin:[1.66,.72,2.05],cabinZ:-.18,roof:[1.62,.12,1.78],roofZ:-.18,hood:[1.72,.13,1.05],hoodZ:-1.34,trunk:[1.7,.12,.72],trunkZ:1.48,wheel:.34},
 {name:'MERCEDES-AMG GT COUPE',body:[2.02,.48,4.18],cabin:[1.58,.52,1.62],cabinZ:-.2,roof:[1.55,.1,1.35],roofZ:-.2,hood:[1.76,.11,1.28],hoodZ:-1.28,trunk:[1.68,.1,.56],trunkZ:1.58,wheel:.35},
 {name:'MERCEDES-BENZ GLC SUV',body:[2.12,.72,4.28],cabin:[1.78,.82,2.05],cabinZ:-.12,roof:[1.75,.13,1.9],roofZ:-.12,hood:[1.82,.15,1.02],hoodZ:-1.38,trunk:[1.78,.14,.7],trunkZ:1.58,wheel:.39},
 {name:'MERCEDES-BENZ G-CLASS',body:[2.16,.82,4.55],cabin:[1.84,.92,2.75],cabinZ:-.02,roof:[1.82,.12,2.62],roofZ:-.02,hood:[1.9,.15,1.05],hoodZ:-1.52,trunk:[1.82,.14,.52],trunkZ:1.82,wheel:.42},
 {name:'MERCEDES-BENZ V-CLASS',body:[2.08,.7,4.35],cabin:[1.78,.9,2.32],cabinZ:-.12,roof:[1.76,.13,2.18],roofZ:-.12,hood:[1.7,.13,.72],hoodZ:-1.48,trunk:[1.8,.14,.55],trunkZ:1.68,wheel:.36},
 {name:'MERCEDES-AMG GT 4-DOOR',body:[2.08,.62,4.35],cabin:[1.58,.58,1.62],cabinZ:.02,roof:[1.55,.11,1.42],roofZ:.02,hood:[1.82,.16,1.35],hoodZ:-1.32,trunk:[1.7,.12,.62],trunkZ:1.62,wheel:.37},
 {name:'MERCEDES-BENZ E-CLASS ESTATE',body:[2.02,.58,4.3],cabin:[1.68,.7,2.35],cabinZ:.02,roof:[1.65,.12,2.15],roofZ:.02,hood:[1.72,.13,.95],hoodZ:-1.38,trunk:[1.72,.13,.72],trunkZ:1.63,wheel:.34},
 {name:'MERCEDES-BENZ E-CLASS TAXI',body:[2.04,.6,4.12],cabin:[1.66,.75,2.05],cabinZ:-.18,roof:[1.62,.12,1.78],roofZ:-.18,hood:[1.72,.13,1.05],hoodZ:-1.34,trunk:[1.7,.12,.72],trunkZ:1.48,wheel:.34},
 {name:'MERCEDES-BENZ EQS',body:[2.02,.52,4.22],cabin:[1.68,.62,1.92],cabinZ:-.08,roof:[1.65,.1,1.72],roofZ:-.08,hood:[1.72,.1,1.02],hoodZ:-1.35,trunk:[1.7,.1,.62],trunkZ:1.58,wheel:.35},
 {name:'BMW SPORT SEDAN',body:[2.08,.57,4.62],cabin:[1.72,.66,2.12],cabinZ:-.13,roof:[1.68,.105,1.9],roofZ:-.13,hood:[1.82,.12,1.32],hoodZ:-1.48,trunk:[1.78,.11,.62],trunkZ:1.72,wheel:.37},
 {name:'PEYKAN STATION WAGON',body:[2.02,.58,4.62],cabin:[1.68,.76,2.92],cabinZ:.12,roof:[1.64,.12,2.78],roofZ:.12,hood:[1.72,.12,.92],hoodZ:-1.55,trunk:[1.7,.12,.72],trunkZ:1.83,wheel:.34},
 {name:'CITY TRANSIT BUS',body:[2.48,.92,8.4],cabin:[2.22,1.42,6.65],cabinZ:.05,roof:[2.18,.13,6.35],roofZ:.05,hood:[2.25,.18,1.05],hoodZ:-3.45,trunk:[2.25,.16,.42],trunkZ:3.85,wheel:.49},
 {name:'HEAVY FREIGHT SEMI-TRUCK',body:[2.5,1.02,6.6],cabin:[2.24,1.25,2.7],cabinZ:-1.55,roof:[2.18,.14,2.5],roofZ:-1.55,hood:[2.16,.2,1.1],hoodZ:-2.72,trunk:[2.25,.16,.6],trunkZ:2.9,wheel:.5}
];
function softBoxGeometry(width,height,depth,radius=.05){
 const w=width/2,h=height/2,r=Math.min(radius,width*.22,height*.22);
 const shape=new THREE.Shape();
 shape.moveTo(-w+r,-h);shape.lineTo(w-r,-h);shape.quadraticCurveTo(w,-h,w,-h+r);
 shape.lineTo(w,h-r);shape.quadraticCurveTo(w,h,w-r,h);shape.lineTo(-w+r,h);
 shape.quadraticCurveTo(-w,h,-w,h-r);shape.lineTo(-w,-h+r);shape.quadraticCurveTo(-w,-h,-w+r,-h);
 const geometry=new THREE.ExtrudeGeometry(shape,{depth:Math.max(.05,depth-radius*1.4),bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:r*.45,bevelThickness:r*.45,curveSegments:4});
 geometry.translate(0,0,-depth/2);geometry.computeVertexNormals();return geometry;
}
function makeFreightTrailer(){
 const trailer=new THREE.Group(),boxMat=material(0xcbd4d7,.52,.24),frameMat=material(0x202a30,.62,.52),edgeMat=material(0x9ca9aa,.38,.62),rubber=material(0x171b1e,.96),mud=material(0x252b2f,.92),lampRed=new THREE.MeshStandardMaterial({color:0xff382e,emissive:0x9d100b,emissiveIntensity:.8}),lampAmber=new THREE.MeshStandardMaterial({color:0xffb33e,emissive:0x9b5108,emissiveIntensity:.65});
 const part=(w,h,d,x,y,z,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;trailer.add(m);return m;};
 // Reinforced chassis, aerodynamic box body and roof cap.
 part(2.42,.34,8.25,0,.78,0,frameMat);
 part(2.5,2.95,8.05,0,2.38,0,boxMat);
 part(2.56,.12,8.12,0,3.91,0,edgeMat);
 part(2.52,.08,8.12,0,.98,0,edgeMat);
 for(const side of [-1,1]){
  for(let z=-3.65;z<=3.66;z+=.72)part(.035,2.88,.045,side*1.265,2.38,z,edgeMat);
  part(.06,.12,8.1,side*1.27,.91,0,edgeMat);
  // Side underrun safety rails and reflective tape.
  part(.075,.12,7.65,side*1.29,.62,0,edgeMat);
  part(.025,.075,7.72,side*1.302,1.05,0,lampAmber);
  for(const z of [-3.65,-2.8,-1.9,-1,0,1,2,3,3.85])part(.018,.09,.16,side*1.304,1.12,z,lampAmber);
  // Three rear axle mudguards.
  for(const z of [1.55,2.75,3.95]){
   const f=new THREE.Mesh(new THREE.BoxGeometry(.12,.22,1.02),mud);f.position.set(side*1.2,.86,z);trailer.add(f);
  }
 }
 // Front bulkhead and rear double doors with hinges and locking bars.
 part(2.48,2.9,.12,0,2.38,-4.08,frameMat);
 for(const x of [-.61,.61]){
  part(1.18,2.72,.035,x,2.38,4.14,boxMat);
  for(const y of [1.15,3.55])part(.035,.12,.07,x,y,4.18,edgeMat);
  part(.035,2.48,.055,x-.48,2.38,4.2,edgeMat);
  part(.035,2.48,.055,x+.48,2.38,4.2,edgeMat);
 }
 for(const x of [-.05,.05]){part(.035,2.45,.07,x,2.38,4.22,edgeMat);for(const y of [1.25,3.5])part(.16,.045,.08,x,y,4.25,edgeMat);}
 part(2.05,.08,.08,0,3.8,4.13,edgeMat);
 // Landing legs beneath the trailer front.
 for(const x of [-.86,.86]){part(.09,1.05,.1,x,.48,-2.55,frameMat);part(.42,.07,.36,x,.08,-2.55,edgeMat);}
 // Six commercial tyres, hubs and wheel fasteners.
 for(const x of [-1.18,1.18])for(const z of [1.55,2.75,3.95]){
  const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.22,24),rubber);
  wheel.rotation.z=Math.PI/2;wheel.position.set(x,.48,z);wheel.castShadow=true;trailer.add(wheel);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.24,20),edgeMat);
  hub.rotation.z=Math.PI/2;hub.position.set(x,.48,z);trailer.add(hub);
  for(let n=0;n<8;n++){const a=n*Math.PI/4;const bolt=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.25,8),frameMat);bolt.rotation.z=Math.PI/2;bolt.position.set(x*1.015,.48+Math.sin(a)*.13,z+Math.cos(a)*.13);trailer.add(bolt);}
 }
 // Rear lighting, bumper and registration plate.
 for(const x of [-1.02,1.02]){part(.18,.28,.09,x,1.02,4.24,lampRed);part(.12,.12,.09,x,1.28,4.24,lampAmber);}
 part(2.5,.16,.18,0,.72,4.24,edgeMat);part(.72,.22,.035,0,1.35,4.24,frameMat);
 return trailer;
}
function makeCar(x,z,angle,color,styleIndex=1){
 const style=carStyles[styleIndex%carStyles.length],g=new THREE.Group();scene.add(g);g.position.set(x,0,z);g.rotation.y=angle;
 const carTrimMaterial=material(0x20292d,.5,.35),chrome=material(0xaab8b8,.28,.72),lamp=new THREE.MeshStandardMaterial({color:0xfff1c7,emissive:0x66552c,emissiveIntensity:.35,roughness:.2}),tail=new THREE.MeshStandardMaterial({color:0xc43f35,emissive:0x64100b,emissiveIntensity:.25,roughness:.28});
 const bodyWidth=style.body[0],bodyLength=style.body[2];
 const paint=new THREE.MeshPhysicalMaterial({color,roughness:.19,roughnessMap:paintRoughness,metalness:.48,clearcoat:1,clearcoatRoughness:.065,envMapIntensity:1.85});
  const bodyGlass=new THREE.MeshPhysicalMaterial({color:0x718a94,roughness:.17,metalness:.12,transparent:true,opacity:.58,clearcoat:1,clearcoatRoughness:.07,envMapIntensity:1.45,depthWrite:false,side:THREE.DoubleSide});
 const bodyVisual=new THREE.Group();bodyVisual.position.y=.67;g.add(bodyVisual);
 const body=new THREE.Mesh(softBoxGeometry(...style.body,.12),paint);body.castShadow=true;body.receiveShadow=true;bodyVisual.add(body);
 const cabin=new THREE.Mesh(softBoxGeometry(...style.cabin,.1),bodyGlass);cabin.position.set(0,.61,style.cabinZ);bodyVisual.add(cabin);
 const roof=new THREE.Mesh(softBoxGeometry(...style.roof,.06),paint);roof.position.set(0,style.cabin[1]+.32,style.roofZ);bodyVisual.add(roof);
 const hood=new THREE.Mesh(softBoxGeometry(...style.hood,.055),paint);hood.position.set(0,.31,style.hoodZ);bodyVisual.add(hood);
 const trunk=new THREE.Mesh(softBoxGeometry(...style.trunk,.05),paint);trunk.position.set(0,.31,style.trunkZ);bodyVisual.add(trunk);
 const glassMat=new THREE.MeshPhysicalMaterial({color:0x9fc7d1,roughness:.15,metalness:.14,transparent:true,opacity:.82,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.55});
 const windshield=new THREE.Mesh(new THREE.PlaneGeometry(style.cabin[0]*.91,style.cabin[1]*.72),glassMat);windshield.position.set(0,.76,style.cabinZ-style.cabin[2]/2-.025);windshield.rotation.x=-.2;bodyVisual.add(windshield);
 const rearGlass=new THREE.Mesh(new THREE.PlaneGeometry(style.cabin[0]*.9,style.cabin[1]*.66),material(0x7899a5,.25,.12));rearGlass.position.set(0,.76,style.cabinZ+style.cabin[2]/2+.025);rearGlass.rotation.x=Math.PI+.2;bodyVisual.add(rearGlass);
 const sideGlass=new THREE.MeshPhysicalMaterial({color:0x263943,roughness:.19,metalness:.18,clearcoat:1,clearcoatRoughness:.08});
 const windowRubber=material(0x171e22,.82,.08),pillarMat=material(0x252d31,.48,.28);
  // Separate side glazing, rubber seals and narrow pillars create a believable greenhouse.
 for(const side of [-1,1]){
  const pane=new THREE.Mesh(new THREE.BoxGeometry(.026,style.cabin[1]*.56,style.cabin[2]*.76),sideGlass);
  pane.position.set(side*(style.cabin[0]/2+.006),.62,style.cabinZ);bodyVisual.add(pane);
  const seal=new THREE.Mesh(new THREE.BoxGeometry(.035,style.cabin[1]*.64,style.cabin[2]*.82),windowRubber);
  seal.position.set(side*(style.cabin[0]/2+.012),.62,style.cabinZ);bodyVisual.add(seal);
  const sidePane=new THREE.Mesh(new THREE.BoxGeometry(.018,style.cabin[1]*.55,style.cabin[2]*.74),sideGlass);
  sidePane.position.set(side*(style.cabin[0]/2+.025),.62,style.cabinZ);bodyVisual.add(sidePane);
  for(const zOff of [-style.cabin[2]*.37,style.cabin[2]*.37]){
   const pillar=new THREE.Mesh(new THREE.BoxGeometry(.055,style.cabin[1]*.72,.075),pillarMat);
   pillar.position.set(side*(style.cabin[0]/2+.035),.62,style.cabinZ+zOff);bodyVisual.add(pillar);
  }
  // Subtle door shut-lines and lower sill detail.
  for(const zOff of [-.42,.48]){
   const seam=new THREE.Mesh(new THREE.BoxGeometry(.012,.34,.014),carTrimMaterial);
   seam.position.set(side*(bodyWidth/2+.006),-.005,zOff);bodyVisual.add(seam);
  }
 }
 // Flush painted fender lips: no dark half-torus can protrude beside the tires.
 const archMat=paint;
 for(const side of [-1,1])for(const z of [-1.28,1.28]){
  const lip=new THREE.Mesh(new THREE.TorusGeometry(style.wheel+.055,.012,6,32,Math.PI),archMat);
  lip.position.set(side*(bodyWidth/2-.012),.38,z);
  lip.rotation.y=side*Math.PI/2;bodyVisual.add(lip);
 }
 for(const side of [-1,1]){const skirt=new THREE.Mesh(new THREE.BoxGeometry(.09,.16,bodyLength*.55),carTrimMaterial);skirt.position.set(side*(bodyWidth/2-.02),-.19,0);bodyVisual.add(skirt);}
 const frontBumper=new THREE.Mesh(new THREE.BoxGeometry(bodyWidth*.94,.16,.14),chrome);frontBumper.position.set(0,-.16,-bodyLength/2);bodyVisual.add(frontBumper);
 const rearBumper=frontBumper.clone();rearBumper.position.z=bodyLength/2;bodyVisual.add(rearBumper);
 const grille=new THREE.Mesh(new THREE.BoxGeometry(.72,.18,.035),carTrimMaterial);grille.position.set(0,-.02,-bodyLength/2-.015);bodyVisual.add(grille);
 // Mack-inspired heavy-truck front: tall squared cab, deep grille, steel bumper and marker lamps.
 if(styleIndex===13){
  const cabFront=-bodyLength/2-.055;
  const grilleFrame=new THREE.Mesh(new THREE.BoxGeometry(1.28,.82,.13),chrome);grilleFrame.position.set(0,-.015,cabFront-.045);bodyVisual.add(grilleFrame);
  const grilleCore=new THREE.Mesh(new THREE.BoxGeometry(1.14,.68,.08),material(0x172126,.46,.58));grilleCore.position.set(0,-.015,cabFront-.12);bodyVisual.add(grilleCore);
  for(let n=0;n<9;n++){const bar=new THREE.Mesh(new THREE.BoxGeometry(1.08,.035,.035),chrome);bar.position.set(0,-.29+n*.069,cabFront-.17);bodyVisual.add(bar);}
  const badge=new THREE.Mesh(new THREE.BoxGeometry(.25,.16,.055),chrome);badge.position.set(0,.24,cabFront-.18);bodyVisual.add(badge);
  const bumper=new THREE.Mesh(new THREE.BoxGeometry(bodyWidth*1.06,.22,.28),chrome);bumper.position.set(0,-.39,cabFront-.13);bodyVisual.add(bumper);
  for(const side of [-1,1]){
   const head=new THREE.Mesh(new THREE.BoxGeometry(.24,.34,.075),ledWhite);head.position.set(side*.91,-.08,cabFront-.16);bodyVisual.add(head);
   const marker=new THREE.Mesh(new THREE.BoxGeometry(.11,.07,.06),amber);marker.position.set(side*1.02,.52,cabFront-.1);bodyVisual.add(marker);
   const mirrorArm=new THREE.Mesh(new THREE.BoxGeometry(.06,.58,.06),carTrimMaterial);mirrorArm.position.set(side*1.18,.5,cabFront+.25);bodyVisual.add(mirrorArm);
   const mirror=new THREE.Mesh(new THREE.BoxGeometry(.22,.3,.12),chrome);mirror.position.set(side*1.18,.76,cabFront+.25);bodyVisual.add(mirror);
  }
 }
 // Mercedes-inspired front signatures and class-specific grille treatment.
  const ledWhite=new THREE.MeshStandardMaterial({color:0xeaf5ff,emissive:0xd9efff,emissiveIntensity:1.15,roughness:.2});
 const ledRed=new THREE.MeshStandardMaterial({color:0xff554b,emissive:0xa91610,emissiveIntensity:.72,roughness:.24});
 const amber=new THREE.MeshStandardMaterial({color:0xffb64a,emissive:0xb95a08,emissiveIntensity:.65,roughness:.28});
 const mercedesClass=styleIndex>=0&&styleIndex<=9;
 if(mercedesClass){
  const emblem=new THREE.Mesh(new THREE.CylinderGeometry(.115,.115,.035,32),chrome);
  emblem.rotation.x=Math.PI/2;emblem.position.set(0,.19,-bodyLength/2-.18);bodyVisual.add(emblem);
  for(let arm=0;arm<3;arm++){
   const a=arm*Math.PI*2/3-Math.PI/2;
   const spoke=new THREE.Mesh(new THREE.BoxGeometry(.025,.19,.025),chrome);
   spoke.position.set(Math.sin(a)*.045,.19+Math.cos(a)*.045,-bodyLength/2-.205);
   spoke.rotation.z=-a;bodyVisual.add(spoke);
  }

  if(styleIndex===2||styleIndex===6){
   for(let n=0;n<11;n++){const bar=new THREE.Mesh(new THREE.BoxGeometry(.035,.31,.035),chrome);bar.position.set((n-5)*.09,-.035,-bodyLength/2-.075);bodyVisual.add(bar);}
   const lowerIntake=new THREE.Mesh(new THREE.BoxGeometry(1.48,.15,.06),carTrimMaterial);lowerIntake.position.set(0,-.245,-bodyLength/2-.06);bodyVisual.add(lowerIntake);
  }else if(styleIndex===4){
   const gFrame=new THREE.Mesh(new THREE.BoxGeometry(.9,.48,.08),chrome);gFrame.position.set(0,-.015,-bodyLength/2-.07);bodyVisual.add(gFrame);
   const gMesh=new THREE.Mesh(new THREE.BoxGeometry(.78,.36,.045),carTrimMaterial);gMesh.position.set(0,-.015,-bodyLength/2-.12);bodyVisual.add(gMesh);
   for(let n=0;n<3;n++){const bar=new THREE.Mesh(new THREE.BoxGeometry(.035,.32,.025),chrome);bar.position.set((n-1)*.23,-.015,-bodyLength/2-.15);bodyVisual.add(bar);}
  }else if(styleIndex===9){
   const panel=new THREE.Mesh(new THREE.BoxGeometry(1.12,.35,.045),material(0x18272e,.22,.35));panel.position.set(0,-.02,-bodyLength/2-.065);bodyVisual.add(panel);
   for(let n=0;n<9;n++){const pixel=new THREE.Mesh(new THREE.BoxGeometry(.035,.035,.02),chrome);pixel.position.set((n-4)*.105,-.02,-bodyLength/2-.095);bodyVisual.add(pixel);}
  }else{
   const width=styleIndex===3?1.02:.82;
   const frame=new THREE.Mesh(new THREE.BoxGeometry(width,.36,.065),chrome);frame.position.set(0,-.025,-bodyLength/2-.06);bodyVisual.add(frame);
   const inner=new THREE.Mesh(new THREE.BoxGeometry(width-.09,.27,.04),carTrimMaterial);inner.position.set(0,-.025,-bodyLength/2-.105);bodyVisual.add(inner);
   for(let n=0;n<3;n++){const bar=new THREE.Mesh(new THREE.BoxGeometry(width-.14,.018,.02),chrome);bar.position.set(0,-.12+n*.095,-bodyLength/2-.13);bodyVisual.add(bar);}
  }
  if(styleIndex===4){
   for(const side of [-1,1]){const lampRing=new THREE.Mesh(new THREE.TorusGeometry(.145,.026,8,24),chrome);lampRing.position.set(side*.72,.09,-bodyLength/2-.16);bodyVisual.add(lampRing);const roundLamp=new THREE.Mesh(new THREE.CircleGeometry(.12,24),ledWhite);roundLamp.position.set(side*.72,.09,-bodyLength/2-.19);bodyVisual.add(roundLamp);}
   const spare=new THREE.Mesh(new THREE.CylinderGeometry(.39,.39,.2,32),carTrimMaterial);spare.rotation.x=Math.PI/2;spare.position.set(0,.35,bodyLength/2+.18);bodyVisual.add(spare);
   const spareHub=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.22,24),chrome);spareHub.rotation.x=Math.PI/2;spareHub.position.set(0,.35,bodyLength/2+.2);bodyVisual.add(spareHub);
  }
 }
 for(const side of [-1,1]){
  const lampHousing=new THREE.Mesh(softBoxGeometry(.54,.22,.085,.065),carTrimMaterial);
  lampHousing.position.set(side*bodyWidth*.33,.08,-bodyLength/2-.035);bodyVisual.add(lampHousing);
  const headlamp=new THREE.Mesh(softBoxGeometry(.46,.13,.025,.045),ledWhite);
  headlamp.position.set(side*bodyWidth*.33,.09,-bodyLength/2-.087);bodyVisual.add(headlamp);
  const turnSignal=new THREE.Mesh(new THREE.BoxGeometry(.12,.035,.018),amber);
  turnSignal.position.set(side*bodyWidth*.33,.025,-bodyLength/2-.102);bodyVisual.add(turnSignal);
  const rearHousing=new THREE.Mesh(new THREE.BoxGeometry(.46,.23,.065),carTrimMaterial);
  rearHousing.position.set(side*bodyWidth*.34,.06,bodyLength/2+.035);bodyVisual.add(rearHousing);
  const taillamp=new THREE.Mesh(new THREE.BoxGeometry(.39,.15,.025),ledRed);
  taillamp.position.set(side*bodyWidth*.34,.07,bodyLength/2+.075);bodyVisual.add(taillamp);
  const reverseLight=new THREE.Mesh(new THREE.BoxGeometry(.12,.035,.012),ledWhite);
  reverseLight.position.set(side*bodyWidth*.34,.025,bodyLength/2+.09);bodyVisual.add(reverseLight);
  const sideMarker=new THREE.Mesh(new THREE.BoxGeometry(.035,.045,.12),amber);
  sideMarker.position.set(side*(bodyWidth/2+.012),.04,-bodyLength*.28);bodyVisual.add(sideMarker);
  const mirror=new THREE.Mesh(softBoxGeometry(.2,.13,.24,.045),carTrimMaterial);
  mirror.position.set(side*(bodyWidth/2-.02),.54,style.cabinZ-.55);bodyVisual.add(mirror);
  const mirrorGlass=new THREE.Mesh(new THREE.BoxGeometry(.012,.085,.16),glassMat);
  mirrorGlass.position.set(side*(bodyWidth/2+.085),.55,style.cabinZ-.55);bodyVisual.add(mirrorGlass);
  const handle=new THREE.Mesh(new THREE.BoxGeometry(.2,.045,.035),chrome);handle.position.set(side*(bodyWidth/2),.08,.15);bodyVisual.add(handle);
 }
 // Front and rear registration plates with simple stamped character marks.
 const plateMat=material(0xdfe4e2,.55,.12),plateTextMat=material(0x26343a,.7,.08);
 for(const zSign of [-1,1]){
  const plate=new THREE.Mesh(new THREE.BoxGeometry(.58,.12,.025),plateMat);
  plate.position.set(0,-.135,zSign*(bodyLength/2+.082));bodyVisual.add(plate);
  for(let p=0;p<5;p++){const glyph=new THREE.Mesh(new THREE.BoxGeometry(.035,.035,.008),plateTextMat);glyph.position.set((p-2)*.075,-.13,zSign*(bodyLength/2+.098));bodyVisual.add(glyph);}
 }
 for(const side of [-1,1]){
  const exhaust=new THREE.Mesh(new THREE.CylinderGeometry(.055,.065,.12,16),chrome);
  exhaust.rotation.x=Math.PI/2;exhaust.position.set(side*bodyWidth*.31,-.23,bodyLength/2+.035);bodyVisual.add(exhaust);
  const exhaustDark=new THREE.Mesh(new THREE.CylinderGeometry(.038,.045,.012,16),carTrimMaterial);
  exhaustDark.rotation.x=Math.PI/2;exhaustDark.position.set(side*bodyWidth*.31,-.23,bodyLength/2+.102);bodyVisual.add(exhaustDark);
 }
 const addDetail=(geometry,mat,position)=>{const mesh=new THREE.Mesh(geometry,mat);mesh.position.set(position[0],position[1],position[2]);bodyVisual.add(mesh);return mesh;};
 if(styleIndex===2||styleIndex===6){addDetail(new THREE.BoxGeometry(1.42,.09,.16),carTrimMaterial,[0,.78,bodyLength*.43]);addDetail(new THREE.BoxGeometry(.12,.22,.16),carTrimMaterial,[-.57,.67,bodyLength*.43]);addDetail(new THREE.BoxGeometry(.12,.22,.16),carTrimMaterial,[.57,.67,bodyLength*.43]);}
 if(styleIndex===3||styleIndex===4){for(const side of [-1,1])addDetail(new THREE.BoxGeometry(.07,.1,bodyLength*.64),chrome,[side*(bodyWidth*.36),1.68,0]);}
 if(styleIndex===4){addDetail(new THREE.BoxGeometry(1.82,.08,2.55),carTrimMaterial,[0,1.35,.02]);addDetail(new THREE.BoxGeometry(1.68,.045,2.38),material(0x202a30,.8,.08),[0,1.405,.02]);}
 if(styleIndex===5){addDetail(new THREE.BoxGeometry(1.68,.08,1.7),carTrimMaterial,[0,1.55,.58]);}
 if(styleIndex===8){addDetail(new THREE.BoxGeometry(.48,.16,.28),chrome,[0,1.18,style.cabinZ]);}
 if(styleIndex===9){addDetail(new THREE.BoxGeometry(.7,.045,.12),material(0x39c8ce,.3,.25),[0,.02,-bodyLength/2-.04]);}
 if(styleIndex===11){
  const classicChrome=material(0xb9b8aa,.32,.72),rubber=material(0x25292a,.82,.08);
  for(const side of [-1,1]){
   const lampHousing=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.075,24),classicChrome);
   lampHousing.rotation.x=Math.PI/2;lampHousing.position.set(side*.68,.105,-bodyLength/2-.055);bodyVisual.add(lampHousing);
   const roundLamp=new THREE.Mesh(new THREE.CircleGeometry(.15,24),lamp);
   roundLamp.position.set(side*.68,.105,-bodyLength/2-.098);bodyVisual.add(roundLamp);
   const rearLamp=new THREE.Mesh(new THREE.BoxGeometry(.16,.48,.075),tail);
   rearLamp.position.set(side*.83,.02,bodyLength/2+.035);bodyVisual.add(rearLamp);
   const sideMoulding=new THREE.Mesh(new THREE.BoxGeometry(.025,.055,bodyLength*.83),classicChrome);
   sideMoulding.position.set(side*(bodyWidth/2+.012),-.02,0);bodyVisual.add(sideMoulding);
   for(const zOff of [-1.45,-.05,1.25]){
    const handle=new THREE.Mesh(new THREE.BoxGeometry(.16,.045,.035),classicChrome);
    handle.position.set(side*(bodyWidth/2+.02),.12,zOff);bodyVisual.add(handle);
   }
  }
  const grilleFace=new THREE.Mesh(new THREE.BoxGeometry(.82,.22,.055),rubber);
  grilleFace.position.set(0,.02,-bodyLength/2-.04);bodyVisual.add(grilleFace);
  for(let i=0;i<7;i++){const slat=new THREE.Mesh(new THREE.BoxGeometry(.72,.018,.018),classicChrome);slat.position.set(0,-.065+i*.028,-bodyLength/2-.075);bodyVisual.add(slat);}
  const frontBadge=new THREE.Mesh(new THREE.BoxGeometry(.12,.07,.025),classicChrome);
  frontBadge.position.set(0,.18,-bodyLength/2-.055);bodyVisual.add(frontBadge);
  const rearWindow=new THREE.Mesh(new THREE.PlaneGeometry(1.48,.55),glassMat);
  rearWindow.position.set(0,.78,bodyLength/2-.04);rearWindow.rotation.y=Math.PI;bodyVisual.add(rearWindow);
  for(const side of [-1,1]){const rail=new THREE.Mesh(new THREE.BoxGeometry(.045,.055,2.45),classicChrome);rail.position.set(side*.68,style.cabin[1]+.405,style.cabinZ+.08);bodyVisual.add(rail);}
  for(const zOff of [-1.0,.95]){const crossbar=new THREE.Mesh(new THREE.BoxGeometry(1.42,.045,.055),rubber);crossbar.position.set(0,style.cabin[1]+.405,style.cabinZ+zOff);bodyVisual.add(crossbar);}
  const frontBumperGuard=new THREE.Mesh(new THREE.BoxGeometry(bodyWidth*.96,.12,.2),classicChrome);
  frontBumperGuard.position.set(0,-.17,-bodyLength/2-.07);bodyVisual.add(frontBumperGuard);
  const rearBumperGuard=frontBumperGuard.clone();rearBumperGuard.position.z=bodyLength/2+.07;bodyVisual.add(rearBumperGuard);
 }
 if(styleIndex===10){
  const kidneyMat=material(0x101719,.32,.22),intakeMat=material(0x111719,.62,.18);
  // Twin kidney grille with a slim bright divider and sculpted lower air intakes.
  for(const side of [-1,1]){
   const kidney=addDetail(softBoxGeometry(.48,.27,.075,.09),kidneyMat,[side*.265,-.025,-bodyLength/2-.055]);
   kidney.rotation.y=side*-.035;
   const surround=addDetail(new THREE.BoxGeometry(.51,.035,.035),chrome,[side*.265,.135,-bodyLength/2-.07]);
   const lower=addDetail(softBoxGeometry(.55,.18,.07,.045),intakeMat,[side*.48,-.205,-bodyLength/2-.045]);
   lower.rotation.y=side*.08;
   const lampHousing=addDetail(softBoxGeometry(.52,.19,.075,.055),carTrimMaterial,[side*.72,.115,-bodyLength/2-.045]);
   const led=addDetail(new THREE.BoxGeometry(.36,.025,.025),lamp,[side*.72,.14,-bodyLength/2-.09]);
   led.material=new THREE.MeshStandardMaterial({color:0xe9f3f5,emissive:0xc9e7ff,emissiveIntensity:.75,roughness:.18});
   addDetail(new THREE.BoxGeometry(.035,.32,.045),chrome,[side*.265,-.02,-bodyLength/2-.09]);
  }
  addDetail(new THREE.BoxGeometry(1.42,.09,.08),intakeMat,[0,-.22,-bodyLength/2-.045]);
  addDetail(new THREE.BoxGeometry(1.7,.055,.12),carTrimMaterial,[0,-.34,-bodyLength/2+.02]);
  // Rear light bars and a subtle panoramic roof panel.
  for(const side of [-1,1]){
   addDetail(new THREE.BoxGeometry(.58,.075,.045),tail,[side*.67,.13,bodyLength/2+.035]);
   addDetail(new THREE.BoxGeometry(.18,.06,.04),chrome,[side*.67,.13,bodyLength/2+.06]);
  }
  addDetail(new THREE.BoxGeometry(1.05,.018,1.2),material(0x202a30,.22,.35),[0,style.cabin[1]+.385,style.cabinZ]);
 }
 if(styleIndex===10){
  // Clearly identifiable BMW-style roundels on the hood and rear deck.
  const roundelDark=material(0x101820,.28,.48),roundelBlue=material(0x1767ad,.32,.28),roundelWhite=material(0xf1f3f4,.32,.18);
  const addRoundel=(z,y,front=true)=>{
   const disc=new THREE.Mesh(new THREE.CircleGeometry(.105,32),roundelDark);
   disc.rotation.x=-Math.PI/2;disc.position.set(0,y,z);bodyVisual.add(disc);
   const ring=new THREE.Mesh(new THREE.TorusGeometry(.105,.014,8,32),chrome);
   ring.rotation.x=-Math.PI/2;ring.position.set(0,y+.004,z);bodyVisual.add(ring);
   for(let q=0;q<4;q++){
    const sector=new THREE.Mesh(new THREE.CircleGeometry(.076,12,q*Math.PI/2,Math.PI/2),q%2===0?roundelBlue:roundelWhite);
    sector.rotation.x=-Math.PI/2;sector.position.set(0,y+.006,z);bodyVisual.add(sector);
   }
  };
  addRoundel(-1.16,.405,true);
  addRoundel(bodyLength/2-.16,.405,false);
  // Vertical grille slats make the twin-kidney front unmistakable at gameplay distance.
  for(const side of [-1,1])for(let slat=0;slat<4;slat++){
   addDetail(new THREE.BoxGeometry(.022,.19,.018),chrome,[side*.265-.066+slat*.044,-.025, -bodyLength/2-.098]);
  }
  // Cabin: visible seats, dashboard and steering wheel behind the glazing.
  const cabinDark=material(0x171d20,.78,.08),seatMat=material(0x303a40,.68,.12),seatEdge=material(0x59666b,.5,.18);
  addDetail(new THREE.BoxGeometry(1.48,.12,1.82),cabinDark,[0,.47,style.cabinZ]);
  addDetail(new THREE.BoxGeometry(1.48,.2,.22),cabinDark,[0,.69,style.cabinZ-style.cabin[2]*.43]);
  for(const row of [-.56,.48])for(const side of [-1,1]){
   const seat=new THREE.Mesh(softBoxGeometry(.58,.58,.52,.09),seatMat);
   seat.position.set(side*.39,.79,style.cabinZ+row);bodyVisual.add(seat);
   const back=new THREE.Mesh(softBoxGeometry(.56,.64,.16,.08),seatMat);
   back.position.set(side*.39,1.03,style.cabinZ+row+.13);bodyVisual.add(back);
   const headrest=new THREE.Mesh(softBoxGeometry(.25,.22,.14,.06),seatEdge);
   headrest.position.set(side*.39,1.39,style.cabinZ+row+.16);bodyVisual.add(headrest);
  }
  addDetail(new THREE.BoxGeometry(1.42,.16,.28),cabinDark,[0,.91,style.cabinZ-.83]);
  const steering=new THREE.Mesh(new THREE.TorusGeometry(.17,.018,8,24),chrome);
  steering.position.set(-.48,.94,style.cabinZ-.59);steering.rotation.y=.12;bodyVisual.add(steering);
  addDetail(new THREE.BoxGeometry(.09,.22,.08),cabinDark,[-.48,.81,style.cabinZ-.59]);
  // Four-door body surfacing, lower sill, flush handles and mirror bases.
  for(const side of [-1,1]){
   addDetail(new THREE.BoxGeometry(.025,.018,1.82),chrome,[side*(bodyWidth/2+.012),-.075,.12]);
   addDetail(new THREE.BoxGeometry(.055,.025,.42),carTrimMaterial,[side*(bodyWidth/2+.018),-.255,0]);
   for(const zOff of [-.57,.62]){
    addDetail(new THREE.BoxGeometry(.18,.035,.045),chrome,[side*(bodyWidth/2+.026),.105,zOff]);
   }
   const mirrorStem=new THREE.Mesh(new THREE.BoxGeometry(.055,.075,.19),carTrimMaterial);
   mirrorStem.position.set(side*(bodyWidth/2+.07),.51,style.cabinZ-.72);bodyVisual.add(mirrorStem);
   const mirrorCap=new THREE.Mesh(softBoxGeometry(.22,.12,.28,.05),paint);
   mirrorCap.position.set(side*(bodyWidth/2+.13),.56,style.cabinZ-.73);bodyVisual.add(mirrorCap);
   const mirrorIndicator=new THREE.Mesh(new THREE.BoxGeometry(.012,.018,.14),lamp);
   mirrorIndicator.position.set(side*(bodyWidth/2+.245),.55,style.cabinZ-.73);bodyVisual.add(mirrorIndicator);
   // Front-fender side vent and sculpted lower body highlight.
   addDetail(new THREE.BoxGeometry(.035,.12,.34),carTrimMaterial,[side*(bodyWidth/2+.018),-.005,-1.23]);
   addDetail(new THREE.BoxGeometry(.025,.018,1.35),chrome,[side*(bodyWidth/2+.014),-.16,.18]);
  }
  // Front fascia lower splitter, side intakes and rear diffuser/exhaust finish.
  addDetail(new THREE.BoxGeometry(1.82,.055,.18),carTrimMaterial,[0,-.365,-bodyLength/2+.04]);
  addDetail(new THREE.BoxGeometry(1.74,.045,.16),chrome,[0,-.395,-bodyLength/2+.055]);
  addDetail(new THREE.BoxGeometry(1.72,.12,.2),carTrimMaterial,[0,-.255,bodyLength/2-.035]);
  for(const side of [-1,1]){
   const exhaust=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.13,16),chrome);
   exhaust.rotation.x=Math.PI/2;exhaust.position.set(side*.68,-.25,bodyLength/2+.055);bodyVisual.add(exhaust);
   addDetail(new THREE.BoxGeometry(.24,.07,.035),tail,[side*.76,.16,bodyLength/2+.065]);
   addDetail(new THREE.BoxGeometry(.22,.035,.035),chrome,[side*.76,.19,bodyLength/2+.08]);
  }
  // Distinctive hood creases and subtle trunk lip.
  for(const side of [-1,1]){
   addDetail(new THREE.BoxGeometry(.025,.018,1.12),chrome,[side*.57,.385,-1.48]);
   addDetail(new THREE.BoxGeometry(.62,.035,.11),carTrimMaterial,[side*.52,.31,bodyLength/2-.06]);
  }
  // Front and rear registration plates.
  addDetail(new THREE.BoxGeometry(.62,.13,.025),material(0xe4e7e5,.48,.12),[0,-.13,-bodyLength/2-.095]);
  addDetail(new THREE.BoxGeometry(.62,.13,.025),material(0xe4e7e5,.48,.12),[0,-.13,bodyLength/2+.095]);
 } 
 if(styleIndex===12){
  // Premium blue touring coach inspired by the long-distance Scania/Irizar silhouette.
  const busGlass=new THREE.MeshPhysicalMaterial({color:0x182b35,roughness:.13,metalness:.24,transparent:true,opacity:.94,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.35});
  const busRubber=material(0x11191e,.72,.12),busSilver=material(0xb8c3c4,.28,.72),busDark=material(0x172329,.48,.42);
  const busLamp=new THREE.MeshStandardMaterial({color:0xe9f4ff,emissive:0xa7d9ff,emissiveIntensity:1.1,roughness:.18});
  const busRed=new THREE.MeshStandardMaterial({color:0xe33c32,emissive:0x8e100b,emissiveIntensity:.75,roughness:.22});
  // Continuous dark panoramic window band, divided by slim structural pillars.
  for(const side of [-1,1]){
   const band=new THREE.Mesh(new THREE.BoxGeometry(.045,.91,6.45),busGlass);band.position.set(side*1.125,1.02,-.05);bodyVisual.add(band);
   for(let wi=0;wi<7;wi++){
    const z=-2.72+wi*.91;
    const pillar=new THREE.Mesh(new THREE.BoxGeometry(.065,.92,.045),busRubber);pillar.position.set(side*1.155,1.02,z);bodyVisual.add(pillar);
   }
   const belt=new THREE.Mesh(new THREE.BoxGeometry(.055,.075,6.55),busSilver);belt.position.set(side*1.17,.535,-.04);bodyVisual.add(belt);
   const lowerPanel=new THREE.Mesh(new THREE.BoxGeometry(.055,.38,6.25),paint);lowerPanel.position.set(side*1.17,.18,-.02);bodyVisual.add(lowerPanel);
   // Luggage-bay doors, handles and panel gaps.
   for(let bay=0;bay<3;bay++){
    const z=-1.9+bay*1.82;
    const seam=new THREE.Mesh(new THREE.BoxGeometry(.018,.28,1.62),busRubber);seam.position.set(side*1.204,.25,z);bodyVisual.add(seam);
    const handle=new THREE.Mesh(new THREE.BoxGeometry(.025,.035,.16),busSilver);handle.position.set(side*1.22,.39,z-.55);bodyVisual.add(handle);
   }
   // Passenger entry with a glazed upper leaf and vertical grab/hinge details.
   const doorFrame=new THREE.Mesh(new THREE.BoxGeometry(.07,1.35,.88),busRubber);doorFrame.position.set(side*1.19,.68,2.83);bodyVisual.add(doorFrame);
   const doorGlass=new THREE.Mesh(new THREE.BoxGeometry(.035,.79,.72),busGlass);doorGlass.position.set(side*1.23,1.04,2.83);bodyVisual.add(doorGlass);
   const doorLower=new THREE.Mesh(new THREE.BoxGeometry(.035,.37,.72),paint);doorLower.position.set(side*1.23,.43,2.83);bodyVisual.add(doorLower);
   for(const wz of [-2.85,2.85]){
    const arch=new THREE.Mesh(new THREE.TorusGeometry(.59,.065,9,36,Math.PI),busRubber);arch.position.set(side*1.13,.37,wz);arch.rotation.y=side*Math.PI/2;bodyVisual.add(arch);
    const archLip=new THREE.Mesh(new THREE.TorusGeometry(.62,.018,6,36,Math.PI),busSilver);archLip.position.set(side*1.145,.37,wz);archLip.rotation.y=side*Math.PI/2;bodyVisual.add(archLip);
   }
   // Large coach mirrors on swept arms.
   const mirrorArm=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,.58,10),busSilver);mirrorArm.position.set(side*1.34,1.63,-3.65);mirrorArm.rotation.z=side*.28;bodyVisual.add(mirrorArm);
   const mirror=new THREE.Mesh(new THREE.BoxGeometry(.19,.42,.3),busRubber);mirror.position.set(side*1.46,1.78,-3.7);bodyVisual.add(mirror);
   const mirrorFace=new THREE.Mesh(new THREE.BoxGeometry(.025,.34,.23),busGlass);mirrorFace.position.set(side*1.565,1.79,-3.7);bodyVisual.add(mirrorFace);
   // Slim side marker lamps.
   for(const z of [-3.35,-1.1,1.15,3.55]){
    const marker=new THREE.Mesh(new THREE.BoxGeometry(.035,.09,.19),busLamp);marker.position.set(side*1.205,.38,z);bodyVisual.add(marker);
   }
  }
  // Huge curved-looking windscreen and split wipers at the front (-Z).
  const frontGlass=new THREE.Mesh(new THREE.BoxGeometry(2.12,1.18,.065),busGlass);frontGlass.position.set(0,1.2,-4.205);frontGlass.rotation.x=-.07;bodyVisual.add(frontGlass);
  const frontDivider=new THREE.Mesh(new THREE.BoxGeometry(.035,1.12,.035),busRubber);frontDivider.position.set(0,1.2,-4.25);bodyVisual.add(frontDivider);
  for(const side of [-1,1]){
   const wiper=new THREE.Mesh(new THREE.BoxGeometry(.82,.025,.035),busRubber);wiper.position.set(side*.48,.68,-4.27);wiper.rotation.z=side*.12;bodyVisual.add(wiper);
  }
  const destinationBoard=new THREE.Mesh(new THREE.BoxGeometry(1.05,.2,.06),busDark);destinationBoard.position.set(0,1.91,-4.18);bodyVisual.add(destinationBoard);
  const boardText=new THREE.Mesh(new THREE.BoxGeometry(.74,.035,.018),busLamp);boardText.position.set(0,1.91,-4.22);bodyVisual.add(boardText);
  // Sculpted front fascia, grille slats, badge, lower bumper and headlamp clusters.
  const frontMask=new THREE.Mesh(new THREE.BoxGeometry(2.22,.46,.12),paint);frontMask.position.set(0,.35,-4.18);bodyVisual.add(frontMask);
  const grille=new THREE.Mesh(new THREE.BoxGeometry(.66,.27,.055),busDark);grille.position.set(0,.37,-4.26);bodyVisual.add(grille);
  for(let i=0;i<4;i++){const slat=new THREE.Mesh(new THREE.BoxGeometry(.58,.018,.025),busSilver);slat.position.set(0,.27+i*.065,-4.295);bodyVisual.add(slat);}
  const badge=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.035,24),busSilver);badge.rotation.x=Math.PI/2;badge.position.set(0,.42,-4.31);bodyVisual.add(badge);
  for(const side of [-1,1]){
   const lampHousing=new THREE.Mesh(new THREE.BoxGeometry(.48,.22,.09),busRubber);lampHousing.position.set(side*.78,.19,-4.25);bodyVisual.add(lampHousing);
   const headlamp=new THREE.Mesh(new THREE.BoxGeometry(.39,.12,.045),busLamp);headlamp.position.set(side*.78,.2,-4.31);bodyVisual.add(headlamp);
   const fog=new THREE.Mesh(new THREE.CircleGeometry(.075,20),busLamp);fog.position.set(side*.94,-.02,-4.29);bodyVisual.add(fog);
   const rearLamp=new THREE.Mesh(new THREE.BoxGeometry(.16,.65,.06),busRed);rearLamp.position.set(side*.94,.72,4.22);bodyVisual.add(rearLamp);
  }
  const bumper=new THREE.Mesh(new THREE.BoxGeometry(2.28,.16,.22),busRubber);bumper.position.set(0,-.01,-4.15);bodyVisual.add(bumper);
  const frontLip=new THREE.Mesh(new THREE.BoxGeometry(1.82,.045,.09),busSilver);frontLip.position.set(0,-.105,-4.22);bodyVisual.add(frontLip);
  // Rear glass and clean roof equipment.
  const rearWindow=new THREE.Mesh(new THREE.BoxGeometry(1.92,.82,.06),busGlass);rearWindow.position.set(0,1.18,4.205);bodyVisual.add(rearWindow);
  const rearVent=new THREE.Mesh(new THREE.BoxGeometry(1.25,.22,.08),busDark);rearVent.position.set(0,.3,4.25);bodyVisual.add(rearVent);
  for(let i=0;i<3;i++){const vent=new THREE.Mesh(new THREE.BoxGeometry(.82,.025,.025),busSilver);vent.position.set(0,.25+i*.06,4.3);bodyVisual.add(vent);}
  const roofPod=new THREE.Mesh(new THREE.BoxGeometry(1.35,.16,1.35),busRubber);roofPod.position.set(0,1.86,.2);bodyVisual.add(roofPod);
  const roofDetail=new THREE.Mesh(new THREE.BoxGeometry(1.05,.04,.9),busSilver);roofDetail.position.set(0,1.96,.2);bodyVisual.add(roofDetail);
 }
 // Shared low-poly cabin furnishings for the whole passenger-car lineup.
 if(styleIndex<=11){
  const cabinTrim=material(0x171e22,.78,.06),seatFabric=material(0x303a40,.82,.04),seatInset=material(0x46545a,.76,.05);
  const cabinFloor=new THREE.Mesh(new THREE.BoxGeometry(style.cabin[0]*.78,.045,style.cabin[2]*.78),cabinTrim);
  cabinFloor.position.set(0,.27,style.cabinZ);bodyVisual.add(cabinFloor);
  const dash=new THREE.Mesh(softBoxGeometry(style.cabin[0]*.86,.19,.3,.045),cabinTrim);
  dash.position.set(0,.48,style.cabinZ-style.cabin[2]*.39);bodyVisual.add(dash);
  for(const side of [-1,1]){
   const seat=new THREE.Mesh(softBoxGeometry(.48,.43,.48,.075),seatFabric);
   seat.position.set(side*.34,.43,style.cabinZ-style.cabin[2]*.13);bodyVisual.add(seat);
   const back=new THREE.Mesh(softBoxGeometry(.46,.52,.14,.065),seatFabric);
   back.position.set(side*.34,.69,style.cabinZ-style.cabin[2]*.02);bodyVisual.add(back);
   const insert=new THREE.Mesh(new THREE.BoxGeometry(.24,.28,.018),seatInset);
   insert.position.set(side*.34,.7,style.cabinZ-style.cabin[2]*.02-.078);bodyVisual.add(insert);
  }
  const steering=new THREE.Mesh(new THREE.TorusGeometry(.145,.014,7,24),chrome);
  steering.position.set(-style.cabin[0]*.27,.62,style.cabinZ-style.cabin[2]*.34);
  steering.rotation.y=.12;bodyVisual.add(steering);
  const steeringHub=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.025,12),cabinTrim);
  steeringHub.rotation.x=Math.PI/2;steeringHub.position.set(-style.cabin[0]*.27,.62,style.cabinZ-style.cabin[2]*.34);bodyVisual.add(steeringHub);
 }
 // Subtle stamped hood character lines and a bright lower shoulder highlight.
 if(styleIndex<=11){
  const creaseMat=new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.16,roughness:.28,metalness:.38});
  for(const side of [-1,1]){
   const crease=new THREE.Mesh(new THREE.BoxGeometry(.022,.012,Math.max(.65,style.hood[2]*.68)),creaseMat);
   crease.position.set(side*Math.min(.48,bodyWidth*.29),.318,style.hoodZ-.015);bodyVisual.add(crease);
  }
 }
 const damageVisuals=new THREE.Group();bodyVisual.add(damageVisuals);const scratchMat=material(0x252b30,.92);for(const p of [[-.48,.39,-1.52],[.48,.39,-1.52],[0,.39,1.55]]){const scratch=new THREE.Mesh(new THREE.BoxGeometry(.24,.018,.055),scratchMat);scratch.position.set(...p);scratch.visible=false;damageVisuals.add(scratch);}
 const wheels=[];for(const wx of [-bodyWidth*.48,bodyWidth*.48])for(const wz of [-bodyLength*.34,bodyLength*.34]){
  const wheelRadius=style.wheel,wheel=new THREE.Group();
  wheel.position.set(wx,.38,wz);g.add(wheel);
  const tireMat=new THREE.MeshStandardMaterial({color:0xffffff,map:tireTexture,roughness:.97,metalness:0});
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius,wheelRadius,.235,48,1,false),tireMat);
  tire.rotation.z=Math.PI/2;wheel.add(tire);
  const sidewallMat=material(0x24292c,.9,.02);
  const outerX=Math.sign(wx)*.085;
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius*.69,wheelRadius*.69,.035,32),chrome);
  rim.rotation.z=Math.PI/2;rim.position.x=outerX;wheel.add(rim);
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius*.52,wheelRadius*.52,.012,40),material(0x727b80,.42,.72));
  disc.rotation.z=Math.PI/2;disc.position.x=outerX-Math.sign(wx)*.021;wheel.add(disc);
  const caliper=new THREE.Mesh(new THREE.BoxGeometry(.055,wheelRadius*.48,.13),brakeCaliperMat);
  caliper.position.set(outerX+Math.sign(wx)*.012,wheelRadius*.25,-wheelRadius*.22);wheel.add(caliper);
  const sidewall=new THREE.Mesh(new THREE.TorusGeometry(wheelRadius*.82,.018,7,36),sidewallMat);
  sidewall.rotation.y=Math.PI/2;sidewall.position.x=outerX+Math.sign(wx)*.012;wheel.add(sidewall);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.022,20),carTrimMaterial);
  hub.rotation.z=Math.PI/2;hub.position.x=outerX+Math.sign(wx)*.017;wheel.add(hub);
  const hubCap=new THREE.Mesh(new THREE.CylinderGeometry(.038,.038,.012,20),chrome);
  hubCap.rotation.z=Math.PI/2;hubCap.position.x=outerX+Math.sign(wx)*.028;wheel.add(hubCap);
  if(styleIndex===10){
   const spokeMat=material(0xc5ccce,.24,.82);
   for(let spoke=0;spoke<10;spoke++){
    const a=spoke*Math.PI/5;
    const bar=new THREE.Mesh(new THREE.BoxGeometry(.025,.19,.035),spokeMat);
    bar.position.set(outerX+Math.sign(wx)*.008,Math.cos(a)*wheelRadius*.35,Math.sin(a)*wheelRadius*.35);
    bar.rotation.x=-a;wheel.add(bar);
   }
  }else if(styleIndex<=11){
   // Five-spoke alloy design, batched per wheel to limit draw calls.
   const spokeMat=material(0xb9c2c5,.28,.78);
   const spokes=new THREE.InstancedMesh(new THREE.BoxGeometry(.035,wheelRadius*.62,.045),spokeMat,5);
   const spokeDummy=new THREE.Object3D();
   for(let spoke=0;spoke<5;spoke++){
    const a=spoke*Math.PI*2/5;
    spokeDummy.position.set(outerX+Math.sign(wx)*.025,Math.cos(a)*wheelRadius*.31,Math.sin(a)*wheelRadius*.31);
    spokeDummy.rotation.set(-a,0,0);spokeDummy.scale.set(1,1,1);spokeDummy.updateMatrix();spokes.setMatrixAt(spoke,spokeDummy.matrix);
   }
   spokes.instanceMatrix.needsUpdate=true;wheel.add(spokes);
  }
  tire.userData.suspension={baseY:0,offset:0,velocity:0,front:wz<0,side:wx};
  wheels.push(tire);
 }
 const vehicle={group:g,wheels,bodyVisual,paint,bodyMesh:body,frontBumper,rearBumper,hood,damageVisuals,damage:0,speed:0,physics:createVehiclePhysics(),upgrades:{engine:0,grip:0},styleName:style.name,styleIndex,owned:false};
 if(styleIndex===13){vehicle.trailer={group:makeFreightTrailer(),yaw:angle};const anchor=new THREE.Vector3(0,0,3.8);g.localToWorld(anchor);vehicle.trailer.group.position.set(anchor.x+Math.sin(angle)*4.3,0,anchor.z+Math.cos(angle)*4.3);vehicle.trailer.group.rotation.y=angle;}
 cars.push(vehicle);return vehicle;
}
[[4.8,4,0],[-42,14,Math.PI],[-28,-65,Math.PI/2],[-10,22,0],[18,-48,Math.PI/2],[44,18,Math.PI],[64,-26,0],[-80,45,Math.PI/2],[82,54,Math.PI/2],[12,78,0],[-48,82,Math.PI],[48,-82,0],[88,-72,Math.PI/2],[-88,-82,0]].forEach((p,i)=>makeCar(...p,i===0?0xb9c0c3:colors[(i-1)%colors.length],i===0?10:(i-1)%10));
cars[0].owned=true;
let ownedVehicleRecords=[];try{ownedVehicleRecords=JSON.parse(localStorage.getItem('city-life-owned-vehicles')||'[]');if(!Array.isArray(ownedVehicleRecords))ownedVehicleRecords=[];}catch{ownedVehicleRecords=[];}
 const showroomX=[-136.5,-132.3,-128.1,-123.9,-119.7,-115.5];
 for(let style=0;style<12;style++){const row=style<6?0:1,col=style%6;makeCar(showroomX[col],row===0?9.5:26.5,row===0?0:Math.PI,style===11?0xe8d99a:colors[style%colors.length],style);}
makeCar(-108.5,18,0,0x087ac4,12);
ownedVehicleRecords.forEach((v,i)=>{if(Number.isInteger(v.styleIndex)&&v.styleIndex>=0&&v.styleIndex<carStyles.length){const restored=makeCar(12+i*7,4,0,Number(v.color)||0x4e7d9c,v.styleIndex);restored.owned=true;}});
const citySystems=createCitySystems({THREE,scene,player,material,mobile:mobileGraphics});
const freightDestinations=[
 {name:'انبار شرق شهر',x:540,z:18},
 {name:'مرکز پخش شمالی',x:-180,z:-540},
 {name:'پایانه بار غرب',x:-540,z:18},
 {name:'انبار جنوب شهر',x:180,z:540}
];
let freightOfferIndex=0,freightOffer=null,freightJob=null,freightMarker=null;
const isFreightTruck=v=>!!(v&&v.styleIndex===13&&v.owned&&v.trailer);
const freightRouteMeters=destination=>Math.round(Math.abs(destination.x-freightDepotPosition.x)+Math.abs(destination.z-freightDepotPosition.z));
function freightOpen(){
 if(paused)return;
 if(!freightJob){freightOffer=freightDestinations[freightOfferIndex%freightDestinations.length];const meters=freightRouteMeters(freightOffer);$('#freight-destination').textContent=freightOffer.name;$('#freight-distance').textContent='مسافت مسیر شهری: '+meters.toLocaleString('fa-IR')+' متر';$('#freight-payment').textContent=(meters*1000).toLocaleString('fa-IR')+' تومان';}
 else{$('#freight-destination').textContent='سفارش فعال: '+freightJob.destination.name;$('#freight-distance').textContent='به مقصد برو و بار را تحویل بده.';$('#freight-payment').textContent='درآمد: '+freightJob.fare.toLocaleString('fa-IR')+' تومان';}
 $('#freight-status').textContent=freightJob?'یک بار در تریلی داری؛ برای دریافت پول به مقصد مشخص‌شده برو.':'برای دریافت سفارش باید با تریلی خودت رانندگی کنی.';
 $('#freight').classList.remove('hidden');
}
function freightAccept(){
 if(freightJob){$('#freight-status').textContent='اول سفارش فعلی را تحویل بده.';return;}
 if(!driving||!isFreightTruck(car)){$('#freight-status').textContent='برای گرفتن بار باید تریلی خودت را خریده و سوارش شده باشی.';return;}
 const destination=freightOffer||freightDestinations[0],meters=freightRouteMeters(destination);
 freightJob={destination,meters,fare:meters*1000};
 freightMarker=new THREE.Group();
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(.16,.3,9,10),new THREE.MeshBasicMaterial({color:0xffc857,transparent:true,opacity:.48}));
 beam.position.y=5;freightMarker.add(beam);
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.16,24),new THREE.MeshBasicMaterial({color:0xffc857}));
 cap.position.y=.12;freightMarker.add(cap);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(1.05,.09,8,32),new THREE.MeshBasicMaterial({color:0xffe6a1}));
 ring.rotation.x=Math.PI/2;ring.position.y=.18;freightMarker.add(ring);
 freightMarker.position.set(destination.x,0,destination.z);scene.add(freightMarker);
 freightOfferIndex++;$('#freight').classList.add('hidden');
 say('بارگیری انجام شد','به '+destination.name+' برو · '+meters.toLocaleString('fa-IR')+' متر');
 $('#freight-status').textContent='بار داخل تریلی قرار گرفت.';
}
function freightComplete(){
 if(!freightJob||!driving||!isFreightTruck(car))return;
 const distance=car.group.position.distanceTo(new THREE.Vector3(freightJob.destination.x,0,freightJob.destination.z));
 if(distance>15){say('هنوز به مقصد نرسیدی','به نشان زردرنگ مقصد نزدیک شو.');return;}
 const payment=freightJob.fare;wallet+=payment;saveEconomy();refreshWallet();
 if(freightMarker){scene.remove(freightMarker);freightMarker=null;}
 freightJob=null;$('#freight-action').classList.add('hidden');
 say('بار با موفقیت تحویل شد','+'+payment.toLocaleString('fa-IR')+' تومان به کیف پول اضافه شد.');
 $('#freight-status').textContent='بار تحویل شد؛ می‌توانی سفارش بعدی را از انبار بگیری.';
}
function updateFreight(dt,position){
 if(driving&&isFreightTruck(car)){
  const hitch=new THREE.Vector3(0,0,3.8);car.group.localToWorld(hitch);
  const trailerYaw=car.group.rotation.y;
  car.trailer.group.position.set(hitch.x+Math.sin(trailerYaw)*4.3,0,hitch.z+Math.cos(trailerYaw)*4.3);
  car.trailer.group.rotation.y=trailerYaw;car.trailer.yaw=trailerYaw;
 }
 if(freightMarker){freightMarker.rotation.y+=dt*.65;freightMarker.children[0].position.y=5+Math.sin(performance.now()*.002)*.35;}
 const nearDepot=position.distanceTo(freightDepotPosition)<38;
 $('#freight-depot-action')?.classList.toggle('hidden',!nearDepot);
 const nearDrop=!!(freightJob&&driving&&isFreightTruck(car)&&car.group.position.distanceTo(new THREE.Vector3(freightJob.destination.x,0,freightJob.destination.z))<15);
 $('#freight-action')?.classList.toggle('hidden',!nearDrop);
 if(nearDrop&&$('#freight-action'))$('#freight-action').textContent='تحویل بار · +'+freightJob.fare.toLocaleString('fa-IR')+' تومان';
}

const keys=new Set(),$=s=>document.querySelector(s);let driving=false,car=null,paused=false,yaw=0,pitch=.22,drag=false,lastX=0,lastY=0,cameraZoom=1,time=8*60,stridePhase=0;const cameraPointers=new Map();let pinchDistance=0;const playerVelocity=new THREE.Vector3();let citySystemsFaultReported=false;function reportCitySystemsFault(error){if(citySystemsFaultReported)return;citySystemsFaultReported=true;console.error('CITY LIFE city systems error:',error);const status=$('#status');if(status)status.textContent='City systems warning — camera and driving remain active.';}
const garagePosition=new THREE.Vector3(-18,0,18);let garageCar=null;
const WALLET_ZERO_MIGRATION='wallet-start-zero-v1';let wallet=0;
try{if(localStorage.getItem(WALLET_ZERO_MIGRATION)!=='done'){localStorage.setItem('city-life-wallet','0');localStorage.setItem(WALLET_ZERO_MIGRATION,'done');}const saved=Number(localStorage.getItem('city-life-wallet'));if(Number.isFinite(saved)&&saved>=0)wallet=saved;}catch{}
const PROPERTY_KEY='city-life-properties';
let propertyState={houses:0,tower:false,companies:0,rentHouseUntil:0,rentTowerUntil:0};
try{const saved=JSON.parse(localStorage.getItem(PROPERTY_KEY)||'null');if(saved&&typeof saved==='object')propertyState={...propertyState,...saved};}catch{}
let propertyIncomeAccumulator=0;
function saveEconomy(){try{localStorage.setItem('city-life-wallet',String(Math.floor(wallet)));localStorage.setItem(PROPERTY_KEY,JSON.stringify(propertyState));}catch{}}
function formatT(value){return Math.floor(value).toLocaleString('en-US')+' T';}
function propertyIncomePerSecond(now=Date.now()){return propertyState.houses*5000+(propertyState.tower?7000:0)+(propertyState.companies*10000)+(propertyState.rentHouseUntil>now?2000:0)+(propertyState.rentTowerUntil>now?5000:0);}
function refreshPropertyUI(){
 const set=(id,value)=>{const el=$('#'+id);if(el)el.textContent=value;};
 const now=Date.now();
 set('property-income',formatT(propertyIncomePerSecond(now))+'/ sec');
 set('property-house-owned','Owned: '+propertyState.houses);
 set('property-tower-owned',propertyState.tower?'Owned · 1/1':'Owned: 0/1');
 set('property-company-owned','Owned: '+propertyState.companies);
 set('rent-house-time',propertyState.rentHouseUntil>now?'Active · '+Math.ceil((propertyState.rentHouseUntil-now)/1000)+'s left':'Not active');
 set('rent-tower-time',propertyState.rentTowerUntil>now?'Active · '+Math.ceil((propertyState.rentTowerUntil-now)/1000)+'s left':'Not active');
 const setDisabled=(id,disabled)=>{const el=$('#'+id);if(el)el.disabled=disabled;};
 setDisabled('buy-rent-house',propertyState.rentHouseUntil>now);
 setDisabled('buy-rent-tower',propertyState.rentTowerUntil>now);
 setDisabled('buy-property-tower',propertyState.tower);
 setDisabled('buy-property-company',false);
 setDisabled('sell-property-house',propertyState.houses<1);
 setDisabled('sell-property-tower',!propertyState.tower);
 setDisabled('sell-property-company',propertyState.companies<1);
}
function propertyPurchase(price,success){
 if(wallet<price){$('#property-status').textContent='پولت کافی نیست؛ '+formatT(price-wallet)+' دیگر لازم داری.';return false;}
 wallet-=price;success();saveEconomy();refreshWallet();refreshPropertyUI();$('#property-status').textContent='خرید با موفقیت انجام شد.';return true;
}
function buyProperty(type){
 if(type==='rentHouse')return propertyPurchase(100000,()=>propertyState.rentHouseUntil=Date.now()+100000);
 if(type==='rentTower')return propertyPurchase(500000,()=>propertyState.rentTowerUntil=Date.now()+100000);
 if(type==='house')return propertyPurchase(500000,()=>propertyState.houses++);
 if(type==='tower'){if(propertyState.tower)return;return propertyPurchase(1000000,()=>propertyState.tower=true);}
 if(type==='company')return propertyPurchase(2000000,()=>propertyState.companies++);
}
function sellProperty(type){
 const refunds={house:400000,tower:800000,company:1600000};
 if(type==='house'&&propertyState.houses>0)propertyState.houses--;
 else if(type==='tower'&&propertyState.tower)propertyState.tower=false;
 else if(type==='company'&&propertyState.companies>0)propertyState.companies--;
 else return;
 wallet+=refunds[type];saveEconomy();refreshWallet();refreshPropertyUI();
 $('#property-status').textContent='ملک فروخته شد؛ '+formatT(refunds[type])+' به کیف پول اضافه شد (۸۰٪ قیمت خرید).';
}
function processPropertyIncome(dt){
 propertyIncomeAccumulator+=dt;
 let changed=false;
 while(propertyIncomeAccumulator>=1){
  propertyIncomeAccumulator-=1;
  const now=Date.now();
  if(propertyState.rentHouseUntil&&propertyState.rentHouseUntil<=now){propertyState.rentHouseUntil=0;changed=true;}
  if(propertyState.rentTowerUntil&&propertyState.rentTowerUntil<=now){propertyState.rentTowerUntil=0;changed=true;}
  const income=propertyIncomePerSecond(now);
  if(income>0){wallet+=income;changed=true;}
 }
 if(changed){saveEconomy();refreshWallet();refreshPropertyUI();}
}
function openProperty(){if(paused)return;$('#property').classList.remove('hidden');$('#property-status').textContent='درآمد املاک به کیف پولت اضافه می‌شود.';refreshPropertyUI();}
function closeProperty(){$('#property').classList.add('hidden');}

function refreshWallet(){const value=Math.floor(wallet).toLocaleString('en-US')+' T';const el=$('#wallet-value');if(el)el.textContent=value;const modal=$('#wallet-modal-value');if(modal)modal.textContent=value;}
$('#wallet')?.addEventListener('click',()=>{refreshWallet();$('#wallet-modal')?.classList.remove('hidden');});
$('#wallet-close')?.addEventListener('click',()=>$('#wallet-modal')?.classList.add('hidden'));
$('#wallet-modal')?.addEventListener('click',e=>{if(e.target.id==='wallet-modal')e.currentTarget.classList.add('hidden');});
refreshWallet();
function say(a,b){$('#status').textContent=a;$('#hint').textContent=b}
function enterExit(){if(paused||!$('#garage').classList.contains('hidden'))return;if(driving){player.visible=true;player.position.copy(car.group.position).add(new THREE.Vector3(2.6,0,0));player.rotation.y=car.group.rotation.y;yaw=car.group.rotation.y+yaw;car.speed=0;car=null;driving=false;$('#speed').classList.add('hidden');$('#touch').classList.remove('driving');$('#touch-enter').textContent='ENTER CAR';say('Back on the street','Find another car or keep exploring.');return}
let best=null,d=7;for(const c of cars){if(!c.owned)continue;const n=player.position.distanceTo(c.group.position);if(n<d){d=n;best=c}}if(best){car=best;if(!car.contactShadow){const dimensions=carStyles[car.styleIndex]?.body||[2,0,4];car.contactShadow=attachContactShadow(car.group,dimensions[0]*1.55,dimensions[2]*1.3,.78);}yaw=0;driving=true;player.visible=false;$('#speed').classList.remove('hidden');$('#touch').classList.add('driving');$('#touch-enter').textContent='EXIT CAR';say('Cruising the city','WASD drive · E exit vehicle')}else say('No car nearby','Walk closer to a parked car and press E.')}

function nearestCar(){let best=null,d=12;for(const c of cars){if(!c.owned)continue;const n=player.position.distanceTo(c.group.position);if(n<d){d=n;best=c}}return best}
function garageOpen(){
 if(paused)return;
 const position=driving&&car?car.group.position:player.position;
 if(position.distanceTo(garagePosition)>12){say('Garage is too far','Drive to the green garage marker near Downtown.');return}
 garageCar=driving?car:nearestCar();
 if(!garageCar){say('No vehicle available','Bring a car close to the garage first.');return}
 $('#garage').classList.remove('hidden');$('#garage-car-name').textContent=garageCar.styleName+' · '+Math.round(Math.abs(garageCar.speed)*3.6)+' KM/H';
 $('#engine-level').textContent=garageCar.upgrades.engine+'/3';$('#grip-level').textContent=garageCar.upgrades.grip+'/3';
}
function garageClose(){$('#garage').classList.add('hidden');}
function paintCar(color){if(!garageCar)return;garageCar.paint.color.setHex(color);$('#garage-status').textContent='Paint applied. Your car is ready.';}
function upgradeCar(type){
 if(!garageCar)return;
 const level=garageCar.upgrades[type];if(level>=3){$('#garage-status').textContent='This upgrade is already at maximum.';return}
 garageCar.upgrades[type]++;
 if(type==='engine')garageCar.physics.engineLevel=garageCar.upgrades.engine;
 if(type==='grip')garageCar.physics.gripLevel=garageCar.upgrades.grip;
 $('#engine-level').textContent=garageCar.upgrades.engine+'/3';$('#grip-level').textContent=garageCar.upgrades.grip+'/3';
 $('#garage-status').textContent=type==='engine'?'Engine tuned. Acceleration improved.':'Tires upgraded. Better cornering grip.';
}
function openDealer(){if(paused)return;$('#dealer').classList.remove('hidden');$('#dealer-status').textContent='Choose a vehicle. Prices are fixed.';}
function closeDealer(){$('#dealer').classList.add('hidden');}
function buyDealerVehicle(styleIndex,price,color){if(wallet<price){$('#dealer-status').textContent='Not enough money. You need '+(price-wallet).toLocaleString('en-US')+' T more.';return;}wallet-=price;refreshWallet();try{localStorage.setItem('city-life-wallet',String(wallet));}catch{}const spawn=(driving&&car?car.group.position:player.position).clone();const purchased=makeCar(spawn.x+Math.sin(yaw)*5,spawn.z+Math.cos(yaw)*5,yaw,color,styleIndex);purchased.owned=true;ownedVehicleRecords.push({styleIndex,color});try{localStorage.setItem('city-life-owned-vehicles',JSON.stringify(ownedVehicleRecords));}catch{}$('#dealer-status').textContent=purchased.styleName+' purchased for '+price.toLocaleString('en-US')+' T. It is parked beside you.';say('Vehicle purchased','Walk to your new vehicle and press E to drive.');}
$('#dealer-action')?.addEventListener('click',openDealer);$('#dealer-close')?.addEventListener('click',closeDealer);
const dealershipVehicles=[
 [0,500000,0x4e7d9c],[1,650000,0x263e52],[2,1800000,0x8c2930],[3,1200000,0x526f83],
 [4,2500000,0x35434b],[5,1400000,0x87949a],[6,2200000,0x303a49],[7,1000000,0x6b777d],
 [8,750000,0xd3b34d],[9,2000000,0x8b969b],[10,900000,0x263b58],[11,550000,0x9b8b68],
 [12,1600000,0x087ac4],[13,3000000,0x356c83]
];
document.querySelectorAll('[data-buy-style]').forEach(button=>button.addEventListener('click',()=>{
 const item=dealershipVehicles.find(v=>v[0]===Number(button.dataset.buyStyle));
 if(item)buyDealerVehicle(item[0],item[1],item[2]);
}));
$('#freight-depot-action')?.addEventListener('click',freightOpen);
$('#freight-close')?.addEventListener('click',()=>$('#freight').classList.add('hidden'));
$('#freight-accept')?.addEventListener('click',freightAccept);
$('#freight-action')?.addEventListener('click',freightComplete);
$('#property-action')?.addEventListener('click',openProperty);
$('#property-close')?.addEventListener('click',closeProperty);
$('#buy-rent-house')?.addEventListener('click',()=>buyProperty('rentHouse'));
$('#buy-rent-tower')?.addEventListener('click',()=>buyProperty('rentTower'));
$('#buy-property-house')?.addEventListener('click',()=>buyProperty('house'));
$('#buy-property-tower')?.addEventListener('click',()=>buyProperty('tower'));
$('#buy-property-company')?.addEventListener('click',()=>buyProperty('company'));
$('#sell-property-house')?.addEventListener('click',()=>sellProperty('house'));
$('#sell-property-tower')?.addEventListener('click',()=>sellProperty('tower'));
$('#sell-property-company')?.addEventListener('click',()=>sellProperty('company'));
$('#taxi-action')?.addEventListener('click',()=>{
 if(!driving||!car)return;
 if(citySystems.boardTaxiPassenger(car)){const count=citySystems.getTaxiCount(),capacity=car.styleIndex===12?10:4,p=citySystems.getTaxiInfo().at(-1);$('#taxi-status').textContent='Passenger aboard · '+count+'/'+capacity+' · Fixed fare '+p.fare.toLocaleString('en-US')+' T';say('Passenger picked up','Destination X '+Math.round(p.x)+', Z '+Math.round(p.z)+' · '+Math.round(p.distance)+' m · Fixed fare '+p.fare.toLocaleString('en-US')+' T');}
});
$('#garage-close').addEventListener('click',garageClose);
$('#garage-touch')?.addEventListener('click',garageOpen);
$('#garage-engine').addEventListener('click',()=>upgradeCar('engine'));
$('#garage-grip').addEventListener('click',()=>upgradeCar('grip'));
document.querySelectorAll('[data-paint]').forEach(b=>b.addEventListener('click',()=>paintCar(Number(b.dataset.paint))));
$('#garage-repair').addEventListener('click',()=>{if(!garageCar)return;garageCar.physics.speed=0;garageCar.physics.lateralSpeed=0;garageCar.physics.yawRate=0;garageCar.speed=0;garageCar.damage=0;garageCar.bodyMesh.scale.set(1,1,1);garageCar.frontBumper.position.z=-2.04;garageCar.hood.rotation.x=0;garageCar.bodyVisual.rotation.set(0,0,0);garageCar.damageVisuals.children.forEach(mark=>mark.visible=false);$('#garage-status').textContent='Vehicle repaired and ready to drive.';});

function pause(force){paused=force??!paused;$('#pause').classList.toggle('hidden',!paused);if(paused)keys.clear()}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(k==='escape'){pause();return}if(k==='e'&&!e.repeat){enterExit();return}if(k==='h'&&!e.repeat){$('#help').classList.toggle('hidden');return}if(k==='g'&&!e.repeat){garageOpen();return}keys.add(k)});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});
$('#resume').onclick=()=>pause(false);$('#help-button').onclick=()=>$('#help').classList.remove('hidden');$('#close-help').onclick=()=>$('#help').classList.add('hidden');$('#touch-enter').onclick=enterExit;
document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;const down=e=>{e.preventDefault();e.stopPropagation();keys.add(k);b.setPointerCapture?.(e.pointerId);b.classList.add('pressed')};const up=e=>{e.preventDefault();keys.delete(k);b.classList.remove('pressed')};b.addEventListener('contextmenu',e=>e.preventDefault());b.addEventListener('pointerdown',down,{passive:false});b.addEventListener('pointerup',up,{passive:false});b.addEventListener('pointercancel',up,{passive:false});b.addEventListener('lostpointercapture',up);});
if(matchMedia('(pointer:coarse)').matches)$('#touch').classList.remove('hidden');
// Full 360-degree orbit camera: mouse drag, one-finger swipe, pinch and wheel zoom.
function pointerGap(){const p=[...cameraPointers.values()];return p.length>=2?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0}
renderer.domElement.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse'&&e.button!==0)return;
 drag=true;cameraPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 try{renderer.domElement.setPointerCapture(e.pointerId)}catch{}
 if(cameraPointers.size===2)pinchDistance=pointerGap();
});
renderer.domElement.addEventListener('pointermove',e=>{
 if(!cameraPointers.has(e.pointerId))return;
 const prev=cameraPointers.get(e.pointerId),dx=e.clientX-prev.x,dy=e.clientY-prev.y;
 cameraPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(cameraPointers.size>=2){const gap=pointerGap();if(pinchDistance>0&&gap>0)cameraZoom=THREE.MathUtils.clamp(cameraZoom*pinchDistance/gap,.68,1.8);pinchDistance=gap;return;}
 yaw-=dx*.0065;pitch=THREE.MathUtils.clamp(pitch+dy*.004,-.38,1.18);
});
function releaseCameraPointer(e){cameraPointers.delete(e.pointerId);if(cameraPointers.size<2)pinchDistance=0;drag=cameraPointers.size>0}
renderer.domElement.addEventListener('pointerup',releaseCameraPointer);renderer.domElement.addEventListener('pointercancel',releaseCameraPointer);renderer.domElement.addEventListener('lostpointercapture',releaseCameraPointer);
renderer.domElement.addEventListener('wheel',e=>{cameraZoom=THREE.MathUtils.clamp(cameraZoom+Math.sign(e.deltaY)*.07,.68,1.8)},{passive:true});
$('#camera-reset')?.addEventListener('click',()=>{yaw=0;pitch=.22;cameraZoom=1;});

const clock=new THREE.Clock();
function update(dt){if(paused||!$('#garage').classList.contains('hidden'))return;const worldPosition=driving&&car?car.group.position:player.position;updateGround(worldPosition);updateEndlessRoads(worldPosition);time=(time+dt*1.5)%1440;const hr=Math.floor(time/60),mn=Math.floor(time%60);$('#clock').textContent=String(hr).padStart(2,'0')+':'+String(mn).padStart(2,'0');const shadowTarget=driving&&car?car.group.position:player.position;lightingSystem.update(time,shadowTarget);updateEnvironmentReflection(time);updateRoadSurfaceLighting(time);
if(driving&&car){stepVehicle(car,{throttle:(keys.has('w')?1:0)-(keys.has('s')?1:0),steer:(keys.has('a')?1:0)-(keys.has('d')?1:0),handbrake:keys.has(' '),boost:keys.has('shift')},dt);let impact=worldCollision.collideVehicle(car);if(!impact){try{impact=citySystems.collideVehicle(car);}catch(error){reportCitySystemsFault(error);}}if(impact&&impact.impact>.12){const hitPower=THREE.MathUtils.clamp((impact.impact-.08)*1.25,0,.8);car.damage=THREE.MathUtils.clamp(car.damage+hitPower*.34,0,1);say('Impact detected','Vehicle damage '+Math.round(car.damage*100)+'% · Visit the garage to repair.');car.bodyVisual.rotation.z=THREE.MathUtils.clamp(car.bodyVisual.rotation.z+impact.x*.035,-.16,.16);car.bodyVisual.rotation.x=THREE.MathUtils.clamp(car.bodyVisual.rotation.x+impact.z*.025,-.12,.12);car.damageVisuals.children.forEach((mark,i)=>{mark.visible=car.damage>(i+1)*.2});car.bodyMesh.scale.y=1-car.damage*.09;car.frontBumper.position.z=-2.04+car.damage*.22;car.hood.rotation.x=-car.damage*.055;}$('#speed-value').textContent=Math.round(Math.abs(car.physics?.speed??car.speed??0)*3.6);player.position.copy(car.group.position)}
else{const f=(keys.has('w')?1:0)-(keys.has('s')?1:0),s=(keys.has('d')?1:0)-(keys.has('a')?1:0),inputMove=new THREE.Vector3(s,0,-f);if(inputMove.lengthSq()>1)inputMove.normalize();inputMove.applyAxisAngle(new THREE.Vector3(0,1,0),yaw);const maxSpeed=keys.has('shift')?10.5:6.2;const desired=inputMove.multiplyScalar(maxSpeed);playerVelocity.lerp(desired,1-Math.exp(-(desired.lengthSq()?15:9)*dt));const travel=playerVelocity.clone().multiplyScalar(dt);const steps=Math.max(1,Math.ceil(travel.length()/.12));for(let i=0;i<steps;i++){player.position.addScaledVector(travel,1/steps);worldCollision.collidePedestrian(player);citySystems.collidePlayer(player);}const moving=playerVelocity.length()>.35;if(moving){player.rotation.y=Math.atan2(-playerVelocity.x,-playerVelocity.z);stridePhase+=playerVelocity.length()*dt*2.7;const swing=Math.sin(stridePhase)*(keys.has('shift')?.62:.38)*Math.min(1,playerVelocity.length()/3);legs.forEach((l,i)=>{l.hip.rotation.x=(i===0?1:-1)*swing;l.knee.rotation.x=Math.max(0,-(i===0?1:-1)*swing)*.8});arms.forEach(a=>{a.shoulder.rotation.x=-a.side*swing*.8;a.elbow.rotation.x=-.18});}else{legs.forEach(l=>{l.hip.rotation.x=THREE.MathUtils.damp(l.hip.rotation.x,0,8,dt);l.knee.rotation.x=THREE.MathUtils.damp(l.knee.rotation.x,0,8,dt)});arms.forEach(a=>{a.shoulder.rotation.x=THREE.MathUtils.damp(a.shoulder.rotation.x,0,8,dt);a.elbow.rotation.x=THREE.MathUtils.damp(a.elbow.rotation.x,0,8,dt)});}const near=cars.some(c=>player.position.distanceTo(c.group.position)<7);say(near?'Car nearby':'Explore the city',near?'Press ENTER or E to get in and take a drive.':'Walk the streets, visit parks and find a car.') }
try{citySystems.update(dt,driving?car:null);}catch(error){reportCitySystemsFault(error);}try{citySystems.drawMap(driving?car:null);}catch(error){reportCitySystemsFault(error);}
processPropertyIncome(dt);
const taxiEarned=citySystems.consumeTaxiEarnings();if(taxiEarned>0){wallet+=taxiEarned;try{localStorage.setItem('city-life-wallet',String(wallet));}catch{}refreshWallet();$('#taxi-status').textContent='Passenger dropped off · +'+taxiEarned.toLocaleString('en-US')+' T';say('Fare received','+'+taxiEarned.toLocaleString('en-US')+' T added to your wallet.');}
const taxiReady=driving&&car&&citySystems.getTaxiOffer(car);
const taxiInfo=citySystems.getTaxiInfo();
const taxiRoute=$('#taxi-route');if(taxiRoute){taxiRoute.textContent=taxiInfo.length?taxiInfo.map((p,i)=>`DESTINATION ${i+1}: X ${Math.round(p.x)} · Z ${Math.round(p.z)} | ${Math.round(p.distance).toLocaleString('en-US')} m · FARE ${p.fare.toLocaleString('en-US')} T`).join(' • '):'No active passenger destination';}
const mapLocation=$('#map-location');if(mapLocation){const p=driving&&car?car.group.position:player.position;mapLocation.textContent=`YOUR POSITION  X ${p.x.toFixed(1)} / Z ${p.z.toFixed(1)}`;}
const currentPosition=driving&&car?car.group.position:player.position;
updateFreight(dt,currentPosition);
const nearDealer=Math.hypot(currentPosition.x+126,currentPosition.z-18)<24;
$('#dealer-action')?.classList.toggle('hidden',!nearDealer);
const nearProperty=Math.hypot(currentPosition.x-(-378),currentPosition.z-306)<26;
$('#property-action')?.classList.toggle('hidden',!nearProperty);
$('#taxi-action')?.classList.toggle('hidden',!taxiReady);
const taxiCapacity=driving&&car&&car.styleIndex===12?10:4;
if($('#taxi-action'))$('#taxi-action').textContent='PICK UP · '+citySystems.getTaxiCount()+'/'+taxiCapacity;
if($('#taxi-status')&&citySystems.getTaxiCount()>0)$('#taxi-status').textContent='Passengers: '+citySystems.getTaxiCount()+'/'+taxiCapacity+' · Gold marker = destination';
const target=driving&&car?car.group.position:player.position,dist=(driving?11.5:8.5)*cameraZoom,orbitYaw=driving&&car?car.group.rotation.y+yaw:yaw,offset=new THREE.Vector3(Math.sin(orbitYaw)*dist*Math.cos(pitch),2.2+Math.sin(pitch)*dist,Math.cos(orbitYaw)*dist*Math.cos(pitch));camera.position.lerp(target.clone().add(offset),1-Math.exp(-7*dt));camera.lookAt(target.clone().add(new THREE.Vector3(0,1.2,0)))}
// EngineCore owns frame pacing, adaptive render resolution and shadow refresh.
function animate(now=performance.now()){
 requestAnimationFrame(animate);
 const frame=engine.beginFrame(now);
 if(!frame)return;
 try{update(frame.dt);}catch(error){console.error('CITY LIFE update error:',error);const status=$('#status');if(status)status.textContent='Game loop error — check browser console.';}
 try{engine.prepareRender();renderer.render(scene,camera);}catch(error){console.error('CITY LIFE render error:',error);}
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();engine.resize(innerWidth,innerHeight);});
camera.position.set(8,6,12);camera.lookAt(0,1,0);animate();
// The city geometry is built before the game loop starts. Do not block
// mobile startup on compileAsync: some mobile GPUs never resolve it promptly.
// The animation loop performs normal lazy shader compilation while the first
// frames are rendered.
requestAnimationFrame(()=>requestAnimationFrame(()=>{
 window.__CITY_LIFE_READY__=true;
 $('#loading')?.remove();
 $('#hud')?.classList.remove('hidden');
}));
