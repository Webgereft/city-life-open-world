import * as THREE from 'three';

export function createCitySystems({scene,player,material}) {
  const traffic=[], pedestrians=[], markers=[];
  const trafficColors=[0x4b86a8,0xd6a94d,0x9b665e,0x6e927c,0x59616d,0xe5e3d8];
  function makeTrafficCar(x,z,angle,color,index){
    const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=angle;scene.add(group);
    const paint=material(color,.42,.12), glass=material(0x80a9b5,.3,.12), rubber=material(0x25292c);
    const body=new THREE.Mesh(new THREE.BoxGeometry(1.85,.58,3.65),paint);body.position.y=.62;body.castShadow=true;group.add(body);
    const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.55,.68,1.8),glass);cabin.position.set(0,1.16,-.15);group.add(cabin);
    const wheels=[];
    for(const wx of [-.96,.96])for(const wz of [-1.13,1.13]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.29,.29,.16,10),rubber);w.rotation.z=Math.PI/2;w.position.set(wx,.32,wz);group.add(w);wheels.push(w);}
    traffic.push({group,wheels,axis:index%2,dir:index%3===0?-1:1,speed:5.2+(index%3)*.65,offset:index});
  }
  for(let i=0;i<8;i++){
    const lane=i%2? -2.9:2.9, p=-112+i*31;
    if(i%2===0)makeTrafficCar(lane,p,0,trafficColors[i%trafficColors.length],i);
    else makeTrafficCar(p,lane,Math.PI/2,trafficColors[i%trafficColors.length],i);
  }
  const skin=material(0xc99472), shirts=[0x3d8f82,0x9c6d56,0x586f9a,0xb18a43,0x8b729d].map(c=>material(c));
  const pants=material(0x34485a);
  for(let i=0;i<12;i++){
    const person=new THREE.Group(), torso=new THREE.Mesh(new THREE.CapsuleGeometry(.19,.42,3,6),shirts[i%shirts.length]), head=new THREE.Mesh(new THREE.SphereGeometry(.14,9,8),skin);
    torso.position.y=.82;head.position.y=1.32;person.add(torso,head);
    const legs=[];
    for(const x of [-.09,.09]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.35,2,5),pants);leg.position.set(x,.28,0);person.add(leg);legs.push(leg);}
    const axis=i%2, lane=(i%4<2?-1:1)*9.2, start=-100+i*18;
    person.position.set(axis?start:lane,0,axis?lane:start);
    scene.add(person);pedestrians.push({group:person,legs,axis,dir:i%3===0?-1:1,phase:i*.7,speed:1.05+(i%4)*.12});
  }
  const objectives=[
    {name:'Visit the central plaza',x:0,z:0,detail:'Head to the heart of Downtown.'},
    {name:'Explore the green park',x:-18,z:54,detail:'Find a quiet green corner of the city.'},
    {name:'Reach the waterfront lookout',x:72,z:-72,detail:'Take a scenic drive across town.'}
  ];
  const markerMaterial=new THREE.MeshStandardMaterial({color:0xd6ff55,emissive:0x526b16,roughness:.35});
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
    map.width=600;map.height=600;
    map.addEventListener('click',()=>{
      const expanded=mapPanel?.classList.toggle('expanded')??false;
      map.dataset.expanded=expanded?'true':'false';
      const label=mapPanel?.querySelector('.map-label span');
      if(label)label.textContent=expanded?'● TAP TO CLOSE':'● TAP TO EXPAND';
    });
  }
  function drawMap(vehicle){
    if(!ctx)return;
    const full=map.dataset.expanded==='true',w=map.width,h=map.height,cx=w/2,cy=h/2;
    const pos=vehicle?vehicle.group.position:player.position,scale=full?1.38:.85;
    ctx.clearRect(0,0,w,h);
    const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#1b3030');bg.addColorStop(1,'#101f29');
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale);ctx.translate(full?0:-pos.x,full?0:-pos.z);
    ctx.fillStyle='#294536';ctx.fillRect(-210,-210,420,420);
    ctx.fillStyle='#34444a';
    for(let n=-5;n<=5;n++){const p=n*36;ctx.fillRect(p-6,-210,12,420);ctx.fillRect(-210,p-6,420,12);}
    ctx.fillStyle='#8c9188';
    for(let n=-5;n<=5;n++){const p=n*36;for(const s of [-1,1]){ctx.fillRect(p+s*7,-210,2,420);ctx.fillRect(-210,p+s*7,420,2);}}
    ctx.strokeStyle='#d5cda9';ctx.lineWidth=.42;ctx.setLineDash([3.2,4.2]);
    for(let n=-5;n<=5;n++){const p=n*36;ctx.beginPath();ctx.moveTo(p,-205);ctx.lineTo(p,205);ctx.stroke();ctx.beginPath();ctx.moveTo(-205,p);ctx.lineTo(205,p);ctx.stroke();}
    ctx.setLineDash([]);
    const parks=[[-1,1],[1,-1],[3,-2],[-3,2],[-4,-3],[4,3]];
    for(let gx=-5;gx<=4;gx++)for(let gz=-5;gz<=4;gz++){
      const bx=gx*36+18,bz=gz*36+18;if(gx===-1&&gz===0)continue;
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
    objectives.forEach((o,i)=>{if(i>=objectiveIndex){ctx.beginPath();ctx.fillStyle=i===objectiveIndex?'#d6ff55':'#a9bca1';ctx.arc(o.x,o.z,i===objectiveIndex?2.8:2,0,Math.PI*2);ctx.fill();ctx.strokeStyle=i===objectiveIndex?'#f4ffd0':'#e0e9d8';ctx.lineWidth=.75;ctx.beginPath();ctx.arc(o.x,o.z,4.2,0,Math.PI*2);ctx.stroke();}});
    ctx.strokeStyle='#e3e7d4';ctx.lineWidth=1.5;ctx.strokeRect(-199,-199,398,398);
    const heading=vehicle?vehicle.group.rotation.y:player.rotation.y;
    ctx.save();ctx.translate(pos.x,pos.z);ctx.rotate(-heading);ctx.fillStyle='#f6ffdf';ctx.strokeStyle='#17251d';ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(0,-6.2);ctx.lineTo(4.5,5);ctx.lineTo(0,3.2);ctx.lineTo(-4.5,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    if(full){ctx.font='bold 5px sans-serif';ctx.fillStyle='#e9f1dc';ctx.fillText('CITY LIFE  /  OPEN WORLD',-195,-202);ctx.fillStyle='#d6ff55';ctx.fillText('N ↑',178,-194);}
    ctx.restore();
  }
  function collidePlayer(player){
    let hit=false;
    for(const p of pedestrians){const dx=player.position.x-p.group.position.x,dz=player.position.z-p.group.position.z,d=Math.hypot(dx,dz),min=.78;if(d<min){const nx=d>.001?dx/d:1,nz=d>.001?dz/d:0;player.position.x+=nx*(min-d);player.position.z+=nz*(min-d);hit=true;}}
    for(const t of traffic){const dx=player.position.x-t.group.position.x,dz=player.position.z-t.group.position.z,d=Math.hypot(dx,dz),min=1.45;if(d<min){const nx=d>.001?dx/d:1,nz=d>.001?dz/d:0;player.position.x+=nx*(min-d);player.position.z+=nz*(min-d);hit=true;}}
    return hit;
  }
  function collideVehicle(vehicle){
    let strongest=null;
    for(const p of pedestrians){const dx=vehicle.group.position.x-p.group.position.x,dz=vehicle.group.position.z-p.group.position.z,d=Math.hypot(dx,dz),min=2.05;if(d<min){const nx=d>.001?dx/d:1,nz=d>.001?dz/d:0,depth=min-d;vehicle.group.position.x+=nx*depth;vehicle.group.position.z+=nz*depth;const yaw=vehicle.group.rotation.y,fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw),vx=fx*vehicle.physics.speed+rx*vehicle.physics.lateralSpeed,vz=fz*vehicle.physics.speed+rz*vehicle.physics.lateralSpeed,into=vx*nx+vz*nz;if(into<0){const nvx=vx-1.35*into*nx,nvz=vz-1.35*into*nz;vehicle.physics.speed=nvx*fx+nvz*fz;vehicle.physics.lateralSpeed=nvx*rx+nvz*rz;vehicle.speed=vehicle.physics.speed;}strongest={x:nx,z:nz,depth,kind:'pedestrian',impact:Math.min(1,Math.abs(into)/15)};}}
    for(const t of traffic){const dx=vehicle.group.position.x-t.group.position.x,dz=vehicle.group.position.z-t.group.position.z,d=Math.hypot(dx,dz),min=2.7;if(d<min){const nx=d>.001?dx/d:1,nz=d>.001?dz/d:0,depth=min-d;vehicle.group.position.x+=nx*depth;vehicle.group.position.z+=nz*depth;vehicle.physics.speed*=.45;vehicle.physics.lateralSpeed*=.5;vehicle.speed=vehicle.physics.speed;strongest={x:nx,z:nz,depth,kind:'traffic',impact:.35};}}
    return strongest;
  }
  function update(dt,vehicle){
    const controlled=vehicle?.group;
    for(const t of traffic){
      const axis=t.axis,delta=t.dir*t.speed*dt;
      if(axis===0){t.group.position.z+=delta;if(t.group.position.z>190)t.group.position.z=-190;if(t.group.position.z< -190)t.group.position.z=190;}
      else{t.group.position.x+=delta;if(t.group.position.x>190)t.group.position.x=-190;if(t.group.position.x< -190)t.group.position.x=190;}
      t.wheels.forEach(w=>w.rotation.x+=dt*t.speed*2);
      if(controlled&&t.group.position.distanceTo(controlled.position)<3.25){vehicle.speed*=.35;if(vehicle.physics)vehicle.physics.speed=vehicle.speed;}
    }
    for(const p of pedestrians){
      p.phase+=dt*p.speed*2.6;
      const step=p.dir*p.speed*dt;
      if(p.axis===0){p.group.position.x+=step;if(p.group.position.x>185)p.dir=-1;if(p.group.position.x< -185)p.dir=1;}
      else{p.group.position.z+=step;if(p.group.position.z>185)p.dir=-1;if(p.group.position.z< -185)p.dir=1;}
      p.legs[0].rotation.x=Math.sin(p.phase)*.48;p.legs[1].rotation.x=-Math.sin(p.phase)*.48;
    }
    const pos=controlled?controlled.position:player.position;
    if(objectiveIndex<objectives.length){
      const target=objectives[objectiveIndex];
      if(Math.hypot(pos.x-target.x,pos.z-target.z)<7){completed++;objectiveIndex++;refreshObjective();}
    }
    markers.forEach((m,i)=>{const active=i===objectiveIndex;m.ring.visible=active;m.beam.visible=active;if(active){m.ring.rotation.z+=dt*.65;m.beam.material.opacity=.13+Math.sin(performance.now()*.002)*.06;}});
    drawMap(vehicle);
  }
  return {update,collidePlayer,collideVehicle};
}
