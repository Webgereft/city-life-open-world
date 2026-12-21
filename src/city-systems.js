import * as THREE from 'three';

export function createCitySystems({scene,player,material,mobile=false}) {
  const traffic=[], pedestrians=[], markers=[];
  const trafficColors=[0x4b86a8,0xd6a94d,0x9b665e,0x6e927c,0x59616d,0xe5e3d8];
  function makeTrafficCar(x,z,angle,color,index){
    const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=angle;scene.add(group);
    const paint=new THREE.MeshPhysicalMaterial({color,roughness:.27,metalness:.36,clearcoat:1,clearcoatRoughness:.16}),glass=new THREE.MeshPhysicalMaterial({color:0x78949d,roughness:.18,metalness:.12,transparent:true,opacity:.68,clearcoat:.9,depthWrite:false}),rubber=material(0x202326,.98),rim=material(0x9ca5a7,.3,.78);
    const bodyShape=new THREE.Shape();bodyShape.moveTo(-.82,-.29);bodyShape.lineTo(.82,-.29);bodyShape.quadraticCurveTo(.925,-.29,.925,-.17);bodyShape.lineTo(.925,.18);bodyShape.quadraticCurveTo(.925,.29,.8,.29);bodyShape.lineTo(-.8,.29);bodyShape.quadraticCurveTo(-.925,.29,-.925,.17);bodyShape.lineTo(-.925,-.17);bodyShape.quadraticCurveTo(-.925,-.29,-.82,-.29);
    const bodyGeo=new THREE.ExtrudeGeometry(bodyShape,{depth:3.55,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.055,bevelThickness:.045,curveSegments:5});bodyGeo.translate(0,0,-1.775);bodyGeo.computeVertexNormals();
    const body=new THREE.Mesh(bodyGeo,paint);body.position.y=.62;body.castShadow=true;group.add(body);
    const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.48,.65,1.82),glass);cabin.position.set(0,1.14,-.12);cabin.castShadow=true;group.add(cabin);
    const roof=new THREE.Mesh(new THREE.BoxGeometry(1.34,.08,1.52),paint);roof.position.set(0,1.49,-.13);group.add(roof);
    const wheels=[];
    for(const wx of [-.96,.96])for(const wz of [-1.13,1.13]){
      const w=new THREE.Mesh(new THREE.CylinderGeometry(.29,.29,.19,20),rubber);w.rotation.z=Math.PI/2;w.position.set(wx,.32,wz);group.add(w);wheels.push(w);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.205,16),rim);hub.rotation.z=Math.PI/2;hub.position.copy(w.position);group.add(hub);
      const hubInset=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.212,12),material(0x42494d,.35,.72));hubInset.rotation.z=Math.PI/2;hubInset.position.set(wx*1.115,.32,wz);group.add(hubInset);
    }
    const sideWindow=new THREE.Mesh(new THREE.BoxGeometry(.025,.36,1.42),glass);
    for(const side of [-1,1]){
      const pane=sideWindow.clone();pane.position.set(side*.752,1.18,-.12);group.add(pane);
      for(const z of [-.76,.52]){
        const pillar=new THREE.Mesh(new THREE.BoxGeometry(.055,.48,.07),rubber);pillar.position.set(side*.77,1.18,z);group.add(pillar);
      }
      const mirror=new THREE.Mesh(new THREE.BoxGeometry(.16,.11,.2),rubber);mirror.position.set(side*.83,1.18,-.72);group.add(mirror);
      const handle=new THREE.Mesh(new THREE.BoxGeometry(.035,.045,.18),rim);handle.position.set(side*.934,.86,.18);group.add(handle);
    }
    const frontBumper=new THREE.Mesh(new THREE.BoxGeometry(1.7,.13,.12),rim);frontBumper.position.set(0,.48,-1.82);group.add(frontBumper);
    const rearBumper=frontBumper.clone();rearBumper.position.z=1.82;group.add(rearBumper);
    const headlamp=new THREE.MeshStandardMaterial({color:0xfff0cc,emissive:0xffdca0,emissiveIntensity:.65,roughness:.25});
    const taillamp=new THREE.MeshStandardMaterial({color:0x8e201b,emissive:0x9e1710,emissiveIntensity:.35,roughness:.3});
    for(const x of [-.66,.66]){const front=new THREE.Mesh(new THREE.BoxGeometry(.24,.12,.045),headlamp);front.position.set(x,.72,-1.81);group.add(front);const rear=new THREE.Mesh(new THREE.BoxGeometry(.24,.12,.045),taillamp);rear.position.set(x,.72,1.81);group.add(rear);}
    traffic.push({group,wheels,axis:index%2,dir:index%3===0?-1:1,speed:5.2+(index%3)*.65,offset:index});
  }
  // Two-way traffic: each direction has its own right-hand lane and matching vehicle heading.
  for(let i=0;i<(mobile?24:40);i++){
    const axis=i%2,dir=(Math.floor(i/2)%2===0?-1:1),slot=Math.floor(i/4),p=-450+slot*100;
    const lane=1.65;
    const x=axis===0?(dir<0?lane:-lane):p;
    const z=axis===0?p:(dir<0?-lane:lane);
    const heading=axis===0?(dir<0?0:Math.PI):(dir<0?Math.PI/2:-Math.PI/2);
    makeTrafficCar(x,z,heading,trafficColors[i%trafficColors.length],i);
    const trafficCar=traffic[traffic.length-1];
    trafficCar.axis=axis;trafficCar.dir=dir;
  }
  const trafficLanes=new Map();
  for(const t of traffic){const key=t.axis+':'+t.dir;if(!trafficLanes.has(key))trafficLanes.set(key,[]);trafficLanes.get(key).push(t);}
  // Pedestrians: varied body proportions, clothing, faces and small accessories.
  const skinTones=[0xb98265,0xd09a7a,0x9a684f,0xe0b18e,0x704936,0xc58b68];
  const skinMaterials=skinTones.map(c=>material(c,.9));
  const shirts=[0x344f59,0x8b604b,0x536b88,0x9b814d,0x665b78,0x6d7861,0x8c4850,0x333d4b,0xb0a18a,0x426b70].map(c=>material(c,.92));
  const pantsMats=[0x303b45,0x4a4640,0x202a34,0x77736a,0x343b32,0x293449].map(c=>material(c,.94));
  const shoeMats=[0x202428,0x4b4038,0x34383b,0x77736b].map(c=>material(c,.86));
  const hairMats=[0x29231f,0x4a3428,0x77716b,0x17191b,0x9a7957].map(c=>material(c,.98));
  const accentMats=[0xc4b9a2,0x263e50,0x8b4e43,0x566d61].map(c=>material(c,.88));
  const taxiStandPoints=[[9.2,-468],[-9.2,-396],[216,9.2],[-216,-9.2],[9.2,360],[-9.2,288],[360,9.2],[-360,-9.2],[9.2,144],[-9.2,-72],[72,9.2],[-144,-9.2],[9.2,-252],[-9.2,432],[432,9.2],[-432,-9.2],[9.2,504],[-9.2,-540]];
  let taxiStandIndex=0;
  const taxiSignMat=new THREE.MeshStandardMaterial({color:0xd6ff55,roughness:.48,metalness:.08,emissive:0x344512,emissiveIntensity:.28});
  const taxiSignDark=material(0x26343a,.75);
  const eyeMat=material(0x242321,.5),browMat=material(0x39302a,.9),lipMat=material(0x80564c,.9),soleMat=material(0x151719,.96);
  for(let i=0;i<(mobile?42:72);i++){
    const person=new THREE.Group(),skin=skinMaterials[i%skinMaterials.length],shirt=shirts[i%shirts.length],pants=pantsMats[(i*3)%pantsMats.length],shoeMat=shoeMats[(i*5)%shoeMats.length],hairMat=hairMats[(i*7)%hairMats.length];
    const height=.92+(i%5)*.035,bodyWidth=.92+(i%3)*.07;person.scale.set(bodyWidth,height,bodyWidth);
    const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.175,.43,6,12),shirt);torso.scale.set(1.12,1.04,.88);torso.position.y=.84;torso.castShadow=true;person.add(torso);
    const chest=new THREE.Mesh(new THREE.SphereGeometry(.18,12,10),shirt);chest.scale.set(1.12,.72,.86);chest.position.set(0,1.0,0);person.add(chest);
    const hem=new THREE.Mesh(new THREE.CylinderGeometry(.166,.174,.075,10),shirt);hem.position.y=.61;person.add(hem);
    const neck=new THREE.Mesh(new THREE.CylinderGeometry(.052,.065,.12,10),skin);neck.position.y=1.16;person.add(neck);
    const head=new THREE.Group();head.position.y=1.34;person.add(head);
    const face=new THREE.Mesh(new THREE.SphereGeometry(.14,16,14),skin);face.scale.set(.92,1.08,.94);head.add(face);
    const hair=new THREE.Mesh(new THREE.SphereGeometry(.145,14,10,0,Math.PI*2,0,Math.PI*.52),hairMat);hair.position.y=.035;head.add(hair);
    if(i%4===1){const fringe=new THREE.Mesh(new THREE.SphereGeometry(.11,10,8,0,Math.PI,0,Math.PI*.5),hairMat);fringe.scale.set(1,.65,1);fringe.position.set(0,.045,-.075);head.add(fringe);}
    if(i%4===2){const bun=new THREE.Mesh(new THREE.SphereGeometry(.075,10,8),hairMat);bun.position.set(0,.02,.13);head.add(bun);}
    if(i%4===3){for(const side of [-1,1]){const lock=new THREE.Mesh(new THREE.CapsuleGeometry(.035,.16,4,6),hairMat);lock.position.set(side*.105,-.045,.015);head.add(lock);}}
    for(const side of [-1,1]){
      const eye=new THREE.Mesh(new THREE.SphereGeometry(.014,7,6),eyeMat);eye.position.set(side*.045,.018,-.125);head.add(eye);
      const brow=new THREE.Mesh(new THREE.BoxGeometry(.045,.009,.012),browMat);brow.position.set(side*.045,.047,-.125);head.add(brow);
      const ear=new THREE.Mesh(new THREE.SphereGeometry(.027,8,7),skin);ear.scale.set(.65,1,.65);ear.position.set(side*.132,-.005,0);head.add(ear);
    }
    const nose=new THREE.Mesh(new THREE.SphereGeometry(.022,8,7),skin);nose.scale.set(.72,.8,1);nose.position.set(0,-.015,-.139);head.add(nose);
    const mouth=new THREE.Mesh(new THREE.BoxGeometry(.045,.008,.008),lipMat);mouth.position.set(0,-.065,-.132);head.add(mouth);
    const arms=[];
    for(const side of [-1,1]){
      const arm=new THREE.Group();arm.position.set(side*.235,1.02,0);person.add(arm);
      const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.067,.23,5,8),shirt);sleeve.position.y=-.13;arm.add(sleeve);
      const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.052,.052,.045,8),accentMats[i%accentMats.length]);cuff.position.y=-.285;arm.add(cuff);
      const forearm=new THREE.Mesh(new THREE.CapsuleGeometry(.047,.2,5,8),skin);forearm.position.set(0,-.36,0);arm.add(forearm);
      const hand=new THREE.Mesh(new THREE.SphereGeometry(.043,8,8),skin);hand.position.y=-.49;arm.add(hand);arms.push({arm,side});
    }
    const legs=[];
    for(const x of [-.09,.09]){
      const hip=new THREE.Group();hip.position.set(x,.55,0);person.add(hip);
      const thigh=new THREE.Mesh(new THREE.CapsuleGeometry(.073,.25,5,8),pants);thigh.position.y=-.15;hip.add(thigh);
      const shin=new THREE.Mesh(new THREE.CapsuleGeometry(.057,.24,5,8),pants);shin.position.y=-.39;hip.add(shin);
      const shoe=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),shoeMat);shoe.scale.set(.065,.04,.115);shoe.position.set(0,-.53,-.045);hip.add(shoe);
      const sole=new THREE.Mesh(new THREE.BoxGeometry(.13,.018,.2),soleMat);sole.position.set(0,-.568,-.045);hip.add(sole);legs.push(hip);
    }
    if(i%4===0){
      const bag=new THREE.Mesh(new THREE.BoxGeometry(.24,.32,.13),accentMats[(i+1)%accentMats.length]);bag.position.set(0,.91,.16);bag.castShadow=true;person.add(bag);
      for(const side of [-1,1]){const strap=new THREE.Mesh(new THREE.BoxGeometry(.035,.32,.035),accentMats[i%accentMats.length]);strap.position.set(side*.105,1.02,.08);person.add(strap);}
    } else if(i%7===0){
      const bag=new THREE.Mesh(new THREE.BoxGeometry(.19,.2,.08),accentMats[i%accentMats.length]);bag.position.set(.28,.72,.015);person.add(bag);
    }
    const axis=i%2,lane=(i%4<2?-1:1)*9.2,start=-465+Math.floor(i/2)*(930/35);
    person.position.set(axis?start:lane,0,axis?lane:start);scene.add(person);
    const taxiEligible=i%2===1;
    if(taxiEligible&&taxiStandIndex<9){
      const stand=taxiStandPoints[taxiStandIndex++];person.position.set(stand[0],0,stand[1]);
      const sign=new THREE.Group();sign.position.set(stand[0]+(stand[0]>0?2.1:-2.1),0,stand[1]);scene.add(sign);
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(.055,.075,1.9,8),taxiSignDark);pole.position.y=.95;sign.add(pole);
      const board=new THREE.Mesh(new THREE.BoxGeometry(.62,.72,.12),taxiSignMat);board.position.y=2.05;sign.add(board);
      const mark=new THREE.Mesh(new THREE.BoxGeometry(.34,.09,.135),taxiSignDark);mark.position.set(0,2.05,.075);sign.add(mark);
      const stem=new THREE.Mesh(new THREE.BoxGeometry(.09,.34,.135),taxiSignDark);stem.position.set(0,1.91,.075);sign.add(stem);
    }
    let taxiArrow=null;
    if(taxiEligible){
      taxiArrow=new THREE.Group();
      const arrowStem=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.28,8),new THREE.MeshBasicMaterial({color:0xd6ff55}));
      arrowStem.position.y=.2;taxiArrow.add(arrowStem);
      const arrowHead=new THREE.Mesh(new THREE.ConeGeometry(.14,.22,8),new THREE.MeshBasicMaterial({color:0xd6ff55}));
      arrowHead.position.y=.43;taxiArrow.add(arrowHead);
      taxiArrow.position.y=1.95;person.add(taxiArrow);
    }
    pedestrians.push({group:person,legs,arms,torso,head,axis,dir:i%3===0?-1:1,phase:i*.7,speed:.82+(i%6)*.105,lookPhase:i*.91,panicUntil:0,fleeX:0,fleeZ:0,taxiEligible,taxiArrow,brainTimer:.25+(i%7)*.13,idleUntil:0,attentionUntil:0,attentionX:0,attentionZ:0,boarded:false});
  }
  const taxiPassengers=[];
  const taxiDestinationMaterial=new THREE.MeshStandardMaterial({color:0xffc857,emissive:0x9a5c12,roughness:.35});
  let taxiEarnings=0;
  function findTaxiOffer(vehicle){
    if(!vehicle||Math.abs(vehicle.physics?.speed??0)>.8||taxiPassengers.length>=(vehicle.styleIndex===12?10:4))return null;
    let best=null,bestDistance=6.2;
    for(const p of pedestrians){if(!p.taxiEligible||!p.group.visible)continue;const d=Math.hypot(vehicle.group.position.x-p.group.position.x,vehicle.group.position.z-p.group.position.z);if(d<bestDistance){best=p;bestDistance=d;}}
    return best;
  }
  function boardTaxiPassenger(vehicle){
    const npc=findTaxiOffer(vehicle);if(!npc)return false;
    const gx=(Math.floor(Math.random()*25)-12)*36+((Math.random()-.5)*8);
    const gz=(Math.floor(Math.random()*25)-12)*36+((Math.random()-.5)*8);
    const destination=new THREE.Vector3(gx,0,gz);
    const pickupX=vehicle.group.position.x,pickupZ=vehicle.group.position.z;
    const straightDistance=Math.hypot(gx-pickupX,gz-pickupZ);
    const fixedFare=Math.round(straightDistance*50);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(2.1,.13,8,28),taxiDestinationMaterial);ring.rotation.x=Math.PI/2;ring.position.set(gx,.24,gz);scene.add(ring);
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(.09,.55,4.2,10,1,true),new THREE.MeshBasicMaterial({color:0xffc857,transparent:true,opacity:.22,side:THREE.DoubleSide}));beam.position.set(gx,2.1,gz);scene.add(beam);
    npc.group.visible=false;npc.boarded=true;npc.taxiEligible=false;
    taxiPassengers.push({npc,destination,distance:straightDistance,fare:fixedFare,ring,beam});
    return true;
  }
  function getTaxiOffer(vehicle){return findTaxiOffer(vehicle)!==null;}
  function getTaxiCount(){return taxiPassengers.length;}
  function getTaxiInfo(){return taxiPassengers.map(p=>({x:p.destination.x,z:p.destination.z,distance:p.distance,fare:p.fare}));}
  function consumeTaxiEarnings(){const amount=taxiEarnings;taxiEarnings=0;return amount;}
  const objectives=[
    {name:'Visit the central plaza',x:0,z:0,detail:'Head to the heart of Downtown.'},
    {name:'Explore the green park',x:-18,z:54,detail:'Find a quiet green corner of the city.'},
    {name:'Reach the waterfront lookout',x:72,z:-72,detail:'Take a scenic drive across town.'}
  ];
  const markerMaterial=new THREE.MeshStandardMaterial({color:0x4bb8ef,emissive:0x164c70,roughness:.35});
  objectives.forEach((o,i)=>{
    const ring=new THREE.Mesh(new THREE.TorusGeometry(2.1,.12,8,28),markerMaterial);ring.rotation.x=Math.PI/2;ring.position.set(o.x,.22,o.z);scene.add(ring);
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(.08,.5,3.6,10,1,true),new THREE.MeshBasicMaterial({color:0xd6ff55,transparent:true,opacity:.18,side:THREE.DoubleSide}));beam.position.set(o.x,2,o.z);scene.add(beam);
    markers.push({ring,beam});
  });
  let objectiveIndex=0,completed=0;
  const objectiveName=document.querySelector('#objective-name'),objectiveHint=document.querySelector('#objective-hint'),progress=document.querySelector('#mission-progress');
  function refreshObjective(){
    const o=objectives[objectiveIndex];
    if(objectiveName)objectiveName.textContent=objectiveIndex<objectives.length?o.name:'City explorer';
    if(objectiveHint)objectiveHint.textContent=objectiveIndex<objectives.length?o.detail:'All city landmarks discovered. Keep exploring!';
    if(progress)progress.textContent=completed+'/'+objectives.length+' DISCOVERED';
  }
  refreshObjective();
  const map=document.querySelector('#minimap'),ctx=map?.getContext('2d'),mapPanel=document.querySelector('#map-panel');
  if(map){
    map.width=480;map.height=480;map.dataset.zoom='1';
    map.setAttribute('role','button');map.setAttribute('tabindex','0');
    map.setAttribute('aria-label','Tap to enlarge the city map. Tap again to close.');
    const toggleMap=()=>{
      const expanded=mapPanel?.classList.toggle('expanded')??false;
      map.dataset.expanded=expanded?'true':'false';
      map.setAttribute('aria-expanded',expanded?'true':'false');
      const label=mapPanel?.querySelector('.map-label span');
      if(label)label.textContent=expanded?'● TAP TO CLOSE':'● TAP TO EXPAND';
    };
    map.addEventListener('click',toggleMap);
    document.querySelector('#map-zoom-in')?.addEventListener('click',e=>{e.stopPropagation();map.dataset.zoom=String(Math.min(2.4,Number(map.dataset.zoom||1)+.2));});
    document.querySelector('#map-zoom-out')?.addEventListener('click',e=>{e.stopPropagation();map.dataset.zoom=String(Math.max(.6,Number(map.dataset.zoom||1)-.2));});
    map.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggleMap();}});
  }
  let lastMapDraw=0;
  function drawMap(vehicle){
    if(!ctx)return;
    const now=performance.now();if(now-lastMapDraw<140)return;lastMapDraw=now;
    const full=map.dataset.expanded==='true',w=map.width,h=map.height,cx=w/2,cy=h/2;
    const pos=vehicle?vehicle.group.position:player.position,outsideCity=!full&&(Math.abs(pos.x)>245||Math.abs(pos.z)>245),zoom=Number(map.dataset.zoom||1),scale=(full?.52:(outsideCity?.72:.85))*zoom,mapX=outsideCity?Math.max(-255,Math.min(255,pos.x)):pos.x,mapZ=outsideCity?Math.max(-255,Math.min(255,pos.z)):pos.z;
    ctx.clearRect(0,0,w,h);
    const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#1b3030');bg.addColorStop(1,'#101f29');
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale);ctx.translate(-pos.x,-pos.z);
    ctx.fillStyle='#294536';ctx.fillRect(-504,-504,1008,1008);
    ctx.fillStyle='#34444a';
    for(let n=-14;n<=14;n++){const p=n*36;ctx.fillRect(p-6,-504,12,1008);ctx.fillRect(-504,p-6,1008,12);}
    ctx.fillStyle='#8c9188';
    for(let n=-14;n<=14;n++){const p=n*36;for(const s of [-1,1]){ctx.fillRect(p+s*7,-504,2,1008);ctx.fillRect(-504,p+s*7,1008,2);}}
    ctx.strokeStyle='#d5cda9';ctx.lineWidth=.42;ctx.setLineDash([3.2,4.2]);
    for(let n=-14;n<=14;n++){const p=n*36;ctx.beginPath();ctx.moveTo(p,-504);ctx.lineTo(p,504);ctx.stroke();ctx.beginPath();ctx.moveTo(-504,p);ctx.lineTo(504,p);ctx.stroke();}
    ctx.setLineDash([]);
    const parks=[[-1,1],[1,-1],[3,-2],[-3,2],[-4,-3],[4,3]];
    for(let gx=-14;gx<=13;gx++)for(let gz=-14;gz<=13;gz++){
      const bx=gx*36+18,bz=gz*36+18;if(gx===-1&&gz===0)continue;
      const landmark= gx===0&&gz===0?['CAPITOL','#b99a58','★']:gx===2&&gz===1?['CATHEDRAL','#a9a8bd','✦']:gx===1&&gz===-3?['FINANCE','#4f8795','▥']:gx===-2&&gz===-1?['STADIUM','#9c7658','◉']:gx===3&&gz===0?['CENTRAL STATION','#a7a28f','▰']:null;
      if(landmark){
        ctx.fillStyle='#344a4b';ctx.fillRect(bx-17,bz-17,34,34);
        ctx.fillStyle=landmark[1];ctx.fillRect(bx-8,bz-8,16,16);
        ctx.strokeStyle='#e7e2ca';ctx.lineWidth=1.1;ctx.strokeRect(bx-9,bz-9,18,18);
        ctx.fillStyle='#fff4d2';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText(landmark[2],bx,bz+4);ctx.textAlign='start';
        if(full){ctx.font=`bold ${Math.max(4.7,7/scale)}px sans-serif`;ctx.fillStyle='#f4f0dc';ctx.fillText(landmark[0],bx-10,bz-11);}
        continue;
      }
      if(gx===-4&&gz===0){
        ctx.fillStyle='#344a4b';ctx.fillRect(bx-17,bz-17,34,34);
        ctx.fillStyle='#d5b75e';ctx.fillRect(bx-9,bz-7,18,14);
        ctx.strokeStyle='#fff0c1';ctx.lineWidth=1.1;ctx.strokeRect(bx-9,bz-7,18,14);
        ctx.fillStyle='#26363b';ctx.fillRect(bx-6,bz-3,12,5);
        ctx.fillStyle='#fff4d2';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText('A',bx,bz+3);ctx.textAlign='start';
        if(full){ctx.font=`bold ${Math.max(4.7,7/scale)}px sans-serif`;ctx.fillStyle='#f4f0dc';ctx.fillText('AUTO MALL',bx-10,bz-11);}
        continue;
      }
      if(parks.some(([px,pz])=>px===gx&&pz===gz)){
        ctx.fillStyle='#527b55';ctx.fillRect(bx-10,bz-10,20,20);
        ctx.strokeStyle='#91b477';ctx.lineWidth=.8;ctx.strokeRect(bx-9.5,bz-9.5,19,19);
        ctx.strokeStyle='#c1b98d';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(bx-8,bz);ctx.lineTo(bx+8,bz);ctx.moveTo(bx,bz-8);ctx.lineTo(bx,bz+8);ctx.stroke();
        for(let k=0;k<6;k++){const a=k*2.399,tx=bx+Math.cos(a)*6,tz=bz+Math.sin(a)*6;ctx.fillStyle='#244b37';ctx.beginPath();ctx.arc(tx,tz,1.35,0,Math.PI*2);ctx.fill();ctx.fillStyle='#86a96b';ctx.beginPath();ctx.arc(tx-.3,tz-.3,.65,0,Math.PI*2);ctx.fill();}
        continue;
      }
      let seed=(((gx+19)*374761393)^((gz+23)*668265263))>>>0;
      const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
      for(let i=0;i<4;i++){
        const x=bx+(rand()-.5)*12,z=bz+(rand()-.5)*12,bw=4+rand()*4,bd=4+rand()*4;
        const colors=['#829397','#a4a69a','#667f88','#b4a58e','#738b82','#92978f'];
        ctx.fillStyle='#0a1719';ctx.fillRect(x-bw/2+1,z-bd/2+1,bw,bd);
        ctx.fillStyle=colors[Math.floor(rand()*colors.length)];ctx.fillRect(x-bw/2,z-bd/2,bw,bd);
        ctx.fillStyle='#d3d5c8';ctx.fillRect(x-bw/2+.7,z-bd/2+.7,Math.max(1,bw-1.4),.55);
        ctx.strokeStyle='#d5e0d5';ctx.lineWidth=.38;ctx.strokeRect(x-bw/2,z-bd/2,bw,bd);
      }
    }
    taxiPassengers.forEach(p=>{ctx.save();ctx.setLineDash([]);ctx.shadowColor='#00eaff';ctx.shadowBlur=18/scale;ctx.strokeStyle='#071b25';ctx.lineWidth=7/scale;ctx.beginPath();ctx.moveTo(pos.x,pos.z);ctx.lineTo(p.destination.x,p.destination.z);ctx.stroke();ctx.shadowBlur=12/scale;ctx.strokeStyle='#00eaff';ctx.lineWidth=4.2/scale;ctx.beginPath();ctx.moveTo(pos.x,pos.z);ctx.lineTo(p.destination.x,p.destination.z);ctx.stroke();ctx.shadowBlur=0;ctx.setLineDash([7/scale,3/scale]);ctx.strokeStyle='#f4ffff';ctx.lineWidth=1.35/scale;ctx.beginPath();ctx.moveTo(pos.x,pos.z);ctx.lineTo(p.destination.x,p.destination.z);ctx.stroke();ctx.setLineDash([]);ctx.shadowColor='#ffb52e';ctx.shadowBlur=20/scale;ctx.fillStyle='#ffb52e';ctx.beginPath();ctx.arc(p.destination.x,p.destination.z,5.2/scale,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#fff8dc';ctx.lineWidth=2/scale;ctx.beginPath();ctx.arc(p.destination.x,p.destination.z,8/scale,0,Math.PI*2);ctx.stroke();ctx.restore();});
    objectives.forEach((o,i)=>{if(i>=objectiveIndex){ctx.beginPath();ctx.fillStyle=i===objectiveIndex?'#4bb8ef':'#8ca2ad';ctx.arc(o.x,o.z,i===objectiveIndex?2.8:2,0,Math.PI*2);ctx.fill();ctx.strokeStyle=i===objectiveIndex?'#f4ffd0':'#e0e9d8';ctx.lineWidth=.75;ctx.beginPath();ctx.arc(o.x,o.z,4.2,0,Math.PI*2);ctx.stroke();}});
    ctx.strokeStyle='#e3e7d4';ctx.lineWidth=1.5;ctx.strokeRect(-504,-504,1008,1008);
    const heading=vehicle?vehicle.group.rotation.y:player.rotation.y;
    ctx.save();ctx.translate(pos.x,pos.z);ctx.rotate(-heading);ctx.shadowColor='#d6ff55';ctx.shadowBlur=24/scale;ctx.fillStyle='#d6ff55';ctx.beginPath();ctx.arc(0,0,7.2/scale,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#f7fff0';ctx.strokeStyle='#10231d';ctx.lineWidth=2/scale;ctx.beginPath();ctx.moveTo(0,-9.5/scale);ctx.lineTo(6.8/scale,7/scale);ctx.lineTo(0,4.4/scale);ctx.lineTo(-6.8/scale,7/scale);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    if(full){
      ctx.font='bold 5px sans-serif';ctx.fillStyle='#e9f1dc';ctx.fillText('CAPITAL CITY  /  OPEN WORLD',-195,-202);
      ctx.fillStyle='#d6ff55';ctx.fillText('N ↑',178,-194);
      ctx.font='bold 4.5px sans-serif';ctx.fillStyle='#d8d2bb';ctx.fillText('CIVIC QUARTER',-172,-132);
      ctx.fillStyle='#9ec4d0';ctx.fillText('FINANCIAL DISTRICT',35,-118);
      ctx.fillStyle='#a7c58c';ctx.fillText('GARDEN DISTRICT',-170,126);
      ctx.fillStyle='#d8b98a';ctx.fillText('CULTURE & SPORTS',-165,-35);
      ctx.fillStyle='#e9f1dc';ctx.textAlign='right';ctx.fillText('PARKS  •  LANDMARKS  •  TRANSIT',195,202);ctx.textAlign='start';
    }
    ctx.restore();
  }
  function collidePlayer(player){
    let hit=false;
    for(const p of pedestrians){const dx=player.position.x-p.group.position.x,dz=player.position.z-p.group.position.z,min=.78,d2=dx*dx+dz*dz;if(d2<min*min){const d=Math.sqrt(d2);const nx=d>.001?dx/d:1,nz=d>.001?dz/d:0;player.position.x+=nx*(min-d);player.position.z+=nz*(min-d);hit=true;}}
    for(const t of traffic){const dx=player.position.x-t.group.position.x,dz=player.position.z-t.group.position.z,min=1.45,d2=dx*dx+dz*dz;if(d2<min*min){const d=Math.sqrt(d2);const nx=d>.001?dx/d:1,nz=d>.001?dz/d:0;player.position.x+=nx*(min-d);player.position.z+=nz*(min-d);hit=true;}}
    return hit;
  }
  function collideVehicle(vehicle){
    let strongest=null;
    const physics=vehicle.physics||(vehicle.physics={speed:0,lateralSpeed:0});
    const vehicleYaw=vehicle.group.rotation.y;
    const vehicleForward={x:-Math.sin(vehicleYaw),z:-Math.cos(vehicleYaw)};
    const vehicleRight={x:Math.cos(vehicleYaw),z:-Math.sin(vehicleYaw)};
    const vehicleHalfLength=vehicle.styleIndex===12?4.25:2.2;
    const vehicleHalfWidth=vehicle.styleIndex===12?1.24:1.08;
    for(const t of traffic){
      const dx=vehicle.group.position.x-t.group.position.x,dz=vehicle.group.position.z-t.group.position.z;
      if(Math.abs(dx)>vehicleHalfLength+2.5||Math.abs(dz)>vehicleHalfLength+2.5)continue;
      const trafficYaw=t.group.rotation.y;
      const tf={x:-Math.sin(trafficYaw),z:-Math.cos(trafficYaw)};
      const tr={x:Math.cos(trafficYaw),z:-Math.sin(trafficYaw)};
      let minOverlap=Infinity,normal=null,colliding=true;
      for(const axis of [vehicleForward,vehicleRight,tf,tr]){
        const vehicleRadius=vehicleHalfLength*Math.abs(vehicleForward.x*axis.x+vehicleForward.z*axis.z)+vehicleHalfWidth*Math.abs(vehicleRight.x*axis.x+vehicleRight.z*axis.z);
        const trafficRadius=1.92*Math.abs(tf.x*axis.x+tf.z*axis.z)+.91*Math.abs(tr.x*axis.x+tr.z*axis.z);
        const signed=dx*axis.x+dz*axis.z,overlap=vehicleRadius+trafficRadius-Math.abs(signed);
        if(overlap<=0){colliding=false;break;}
        if(overlap<minOverlap){minOverlap=overlap;const sign=signed>=0?1:-1;normal={x:axis.x*sign,z:axis.z*sign};}
      }
      if(!colliding||!normal)continue;
      vehicle.group.position.x+=normal.x*(minOverlap+.025);
      vehicle.group.position.z+=normal.z*(minOverlap+.025);
      const yaw=vehicle.group.rotation.y,fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
      const trafficVX=tf.x*t.dir*(t.currentSpeed??t.speed),trafficVZ=tf.z*t.dir*(t.currentSpeed??t.speed);
      const relativeVX=fx*physics.speed+rx*physics.lateralSpeed-trafficVX,relativeVZ=fz*physics.speed+rz*physics.lateralSpeed-trafficVZ;
      const closing=relativeVX*normal.x+relativeVZ*normal.z;
      if(closing<0){
        const impulse=closing*1.18,resolvedVX=fx*physics.speed+rx*physics.lateralSpeed-impulse*normal.x,resolvedVZ=fz*physics.speed+rz*physics.lateralSpeed-impulse*normal.z;
        physics.speed=resolvedVX*fx+resolvedVZ*fz;physics.lateralSpeed=resolvedVX*rx+resolvedVZ*rz;vehicle.speed=physics.speed;
      }
      strongest={x:normal.x,z:normal.z,depth:minOverlap,kind:'traffic',impact:Math.min(1,Math.abs(closing)/18)};
    }
    for(const p of pedestrians){
      const dx=vehicle.group.position.x-p.group.position.x,dz=vehicle.group.position.z-p.group.position.z,min=vehicleHalfLength*.55+vehicleHalfWidth*.55+.45;
      if(Math.abs(dx)>min||Math.abs(dz)>min)continue;
      const d=Math.hypot(dx,dz);
      if(d<min){const nx=d>.001?dx/d:1,nz=d>.001?dz/d:0,depth=min-d;vehicle.group.position.x+=nx*depth;vehicle.group.position.z+=nz*depth;const yaw=vehicle.group.rotation.y,fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw),vx=fx*physics.speed+rx*physics.lateralSpeed,vz=fz*physics.speed+rz*physics.lateralSpeed,into=vx*nx+vz*nz;if(into<0){const nvx=vx-1.25*into*nx,nvz=vz-1.25*into*nz;physics.speed=nvx*fx+nvz*fz;physics.lateralSpeed=nvx*rx+nvz*rz;vehicle.speed=physics.speed;}strongest={x:nx,z:nz,depth,kind:'pedestrian',impact:Math.min(1,Math.abs(into)/18)};}
    }
    return strongest;
  }
  let simTime=0,lastPlayerX=player.position.x,lastPlayerZ=player.position.z;
  function update(dt,vehicle){
    simTime+=dt;
    const controlled=vehicle?.group;
    const actor=controlled||player,actorX=actor.position.x,actorZ=actor.position.z;
    let threatVX=0,threatVZ=0,threatSpeed=0;
    if(vehicle?.physics){
      const yaw=vehicle.group.rotation.y,fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
      threatVX=fx*vehicle.physics.speed+rx*vehicle.physics.lateralSpeed;
      threatVZ=fz*vehicle.physics.speed+rz*vehicle.physics.lateralSpeed;
    }else{
      threatVX=(player.position.x-lastPlayerX)/Math.max(dt,.001);
      threatVZ=(player.position.z-lastPlayerZ)/Math.max(dt,.001);
    }
    lastPlayerX=player.position.x;lastPlayerZ=player.position.z;
    threatSpeed=Math.hypot(threatVX,threatVZ);
    for(const t of traffic){
      const axis=t.axis,dirX=axis===1?t.dir:0,dirZ=axis===0?t.dir:0;
      let targetSpeed=t.speed;
      // Adaptive following distance and gentle braking around the player's vehicle.
      if(controlled){
        const dx=controlled.position.x-t.group.position.x,dz=controlled.position.z-t.group.position.z;
        const ahead=dx*dirX+dz*dirZ,lateral=Math.abs(dx*dirZ-dz*dirX),distance=Math.hypot(dx,dz);
        if(ahead>0&&ahead<19&&lateral<3.8)targetSpeed*=THREE.MathUtils.clamp((ahead-2.5)/16.5,.12,1);
        if(distance<3.4)targetSpeed=Math.min(targetSpeed,1.1);
      }
      // Avoid bunching up with another vehicle in the same lane.
      for(const other of trafficLanes.get(axis+':'+t.dir)||[]){
        if(other===t)continue;
        const dx=other.group.position.x-t.group.position.x,dz=other.group.position.z-t.group.position.z;
        const ahead=dx*dirX+dz*dirZ,lateral=Math.abs(dx*dirZ-dz*dirX);
        if(ahead>0&&ahead<20&&lateral<1.65)targetSpeed=Math.min(targetSpeed,Math.max(0,(ahead-4.8)/15.2)*t.speed);
      }
      t.currentSpeed=THREE.MathUtils.damp(t.currentSpeed??t.speed,targetSpeed,3.8,dt);
      const delta=t.dir*t.currentSpeed*dt;
      if(axis===0){t.group.position.z+=delta;if(t.group.position.z>540)t.group.position.z=-540;if(t.group.position.z< -540)t.group.position.z=540;}
      else{t.group.position.x+=delta;if(t.group.position.x>540)t.group.position.x=-540;if(t.group.position.x< -540)t.group.position.x=540;}
      t.group.visible=Math.hypot(t.group.position.x-actorX,t.group.position.z-actorZ)<260;
      if(axis===0)t.group.position.x=t.dir<0?1.65:-1.65;
      else t.group.position.z=t.dir<0?-1.65:1.65;
      t.group.rotation.y=axis===0?(t.dir<0?0:Math.PI):(t.dir<0?Math.PI/2:-Math.PI/2);
      t.wheels.forEach(w=>w.rotation.x+=dt*t.currentSpeed*2);
    }
    // Final same-lane separation pass prevents NPC traffic cars from overlapping.
    for(const lane of trafficLanes.values())for(let i=0;i<lane.length;i++)for(let j=i+1;j<lane.length;j++){
      const a=lane[i],b=lane[j];
      const dirX=a.axis===1?a.dir:0,dirZ=a.axis===0?a.dir:0;
      const dx=b.group.position.x-a.group.position.x,dz=b.group.position.z-a.group.position.z;
      const ahead=dx*dirX+dz*dirZ,lateral=Math.abs(dx*dirZ-dz*dirX),safeGap=4.65;
      if(lateral<1.7&&Math.abs(ahead)<safeGap){
        const front=ahead>=0?b:a,rear=ahead>=0?a:b;
        rear.currentSpeed=Math.min(rear.currentSpeed??rear.speed,front.currentSpeed??front.speed);
        if(rear.axis===0)rear.group.position.z=front.group.position.z-rear.dir*safeGap;
        else rear.group.position.x=front.group.position.x-rear.dir*safeGap;
      }
    }
    for(const p of pedestrians){
      const dx=p.group.position.x-actorX,dz=p.group.position.z-actorZ,distance=Math.hypot(dx,dz);
      p.group.visible=!p.boarded&&distance<155;
      if(!p.group.visible)continue;
      if(p.taxiArrow){p.taxiArrow.visible=p.taxiEligible&&p.group.visible;p.taxiArrow.position.y=1.95+Math.sin(simTime*3+p.phase)*.12;p.taxiArrow.rotation.y=Math.sin(simTime*1.3+p.phase)*.18;}
      if(threatSpeed>1.45&&distance<15){
        const tClosest=(dx*threatVX+dz*threatVZ)/(threatSpeed*threatSpeed);
        if(tClosest>.02&&tClosest<2.35){
          const nearX=actorX+threatVX*tClosest,nearZ=actorZ+threatVZ*tClosest;
          const miss=Math.hypot(p.group.position.x-nearX,p.group.position.z-nearZ);
          if(miss<3.5){
            const nx=-threatVZ/threatSpeed,nz=threatVX/threatSpeed;
            const side=(dx*nx+dz*nz)>=0?1:-1;
            p.fleeX=nx*side;p.fleeZ=nz*side;p.panicUntil=Math.max(p.panicUntil,simTime+1.35);
          }
        }
      }
      const panicking=!p.taxiEligible&&simTime<p.panicUntil;
      let walkSpeed=p.taxiEligible?.12:p.speed;
      // Lightweight local behavior brain: periodically choose to pause, notice nearby activity,
      // and resume walking. Decisions are staggered so the crowd stays cheap to simulate.
      p.brainTimer-=dt;
      if(p.brainTimer<=0){
        p.brainTimer=.55+(Math.abs(Math.sin(p.phase+p.lookPhase))*1.15);
        if(!p.taxiEligible&&!panicking&&distance>10&&Math.random()<.16)p.idleUntil=simTime+.45+Math.random()*1.25;
        if(distance<10){p.attentionUntil=simTime+.8+Math.random()*.7;p.attentionX=actorX;p.attentionZ=actorZ;}
      }
      if(p.taxiEligible){
        p.group.rotation.y=THREE.MathUtils.damp(p.group.rotation.y,Math.atan2(actorX-p.group.position.x,actorZ-p.group.position.z),1.2,dt);
      }else if(panicking){
        walkSpeed=3.15;
        p.group.position.x+=p.fleeX*walkSpeed*dt;
        p.group.position.z+=p.fleeZ*walkSpeed*dt;
        p.group.rotation.y=Math.atan2(-p.fleeX,-p.fleeZ);
      }else if(simTime>=p.idleUntil){
        const step=p.dir*p.speed*dt;
        if(p.axis===0){p.group.position.x+=step;if(p.group.position.x>480)p.dir=-1;if(p.group.position.x< -480)p.dir=1;}
        else{p.group.position.z+=step;if(p.group.position.z>480)p.dir=-1;if(p.group.position.z< -480)p.dir=1;}
        p.group.rotation.y=p.axis===0?(p.dir>0?Math.PI/2:-Math.PI/2):(p.dir>0?Math.PI:0);
      }
      p.phase+=dt*walkSpeed*2.6;
      const gait=Math.sin(p.phase)*(panicking?.72:.42);
      p.legs[0].rotation.x=gait;p.legs[1].rotation.x=-gait;
      p.legs.forEach((leg,i)=>{leg.rotation.z=Math.sin(p.phase+(i?Math.PI:0))*.025;});
      p.arms.forEach(a=>{a.arm.rotation.x=-a.side*gait*(panicking?1.05:.72);a.arm.rotation.z=a.side*(panicking?.14:.035);});
      p.torso.position.y=.84+Math.abs(Math.sin(p.phase*2))*(panicking?.035:.018);
      p.torso.rotation.z=Math.sin(p.phase)*(panicking?.035:.012);
      p.head.rotation.z=Math.sin(p.phase)*.018;
      p.head.rotation.y=panicking?THREE.MathUtils.damp(p.head.rotation.y,0,5,dt):simTime<p.attentionUntil?THREE.MathUtils.damp(p.head.rotation.y,Math.atan2(p.attentionX-p.group.position.x,p.attentionZ-p.group.position.z)-p.group.rotation.y,3.2,dt):THREE.MathUtils.damp(p.head.rotation.y,Math.sin(p.phase*.43+p.lookPhase)*.12,2,dt);
    }
    if(controlled){
      for(let i=taxiPassengers.length-1;i>=0;i--){
        const passenger=taxiPassengers[i];
        if(Math.hypot(controlled.position.x-passenger.destination.x,controlled.position.z-passenger.destination.z)<6){
          taxiEarnings+=passenger.fare;
          passenger.ring.removeFromParent();passenger.beam.removeFromParent();
          passenger.npc.group.position.set(passenger.destination.x,0,passenger.destination.z);passenger.npc.boarded=false;passenger.npc.group.visible=true;passenger.npc.taxiEligible=true;passenger.npc.panicUntil=0;
          taxiPassengers.splice(i,1);
        }
      }
    }
    const pos=controlled?controlled.position:player.position;
    if(objectiveIndex<objectives.length){
      const target=objectives[objectiveIndex];
      if(Math.hypot(pos.x-target.x,pos.z-target.z)<7){completed++;objectiveIndex++;refreshObjective();}
    }
    markers.forEach((m,i)=>{const active=i===objectiveIndex;m.ring.visible=active;m.beam.visible=active;if(active){m.ring.rotation.z+=dt*.65;m.beam.material.opacity=.13+Math.sin(performance.now()*.002)*.06;}});
    drawMap(vehicle);
  }
  return {update,drawMap:vehicle=>drawMap(vehicle),collidePlayer,collideVehicle,getTaxiOffer,boardTaxiPassenger,getTaxiCount,getTaxiInfo,consumeTaxiEarnings};
}
