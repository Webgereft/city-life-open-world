// Lightweight, fixed-step vehicle dynamics for the browser.
import * as THREE from 'three';

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));

export function createVehiclePhysics(){
  return {speed:0,lateralSpeed:0,yawRate:0,steerAngle:0,verticalVelocity:0,accumulator:0,longitudinalAccel:0,lateralAccel:0};
}

function integrateVehicle(car, input, dt){
  const p=car.physics||(car.physics=createVehiclePhysics());
  const g=car.group;
  const mass=1320, engineForce=6100*(1+(p.engineLevel||0)*.16), brakeForce=11200, rolling=115, aero=0.39;
  const wheelbase=2.55, maxSteer=.52, gravity=9.81, tireGrip=1.02*(1+(p.gripLevel||0)*.14);
  const throttle=clamp(input.throttle,-1,1);
  const steer=clamp(input.steer,-1,1);
  const handbrake=!!input.handbrake;
  const yaw=g.rotation.y;
  const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));

  // Steering response fades with speed to avoid unrealistic high-speed lock.
  const speedAbs=Math.abs(p.speed);
  const previousSpeed=p.speed;
  const steerLimit=maxSteer/(1+speedAbs*.035);
  const targetSteer=steer*steerLimit;
  p.steerAngle=THREE.MathUtils.damp(p.steerAngle,targetSteer,7,dt);

  let drive=throttle*engineForce*(input.boost?1.32:1);
  if(Math.abs(throttle)<.01)drive-=Math.sign(p.speed)*rolling;
  drive-=aero*p.speed*Math.abs(p.speed);
  if(Math.abs(p.speed)>.05&&Math.sign(throttle)!==Math.sign(p.speed)&&Math.abs(throttle)>.05){
    drive-=Math.sign(p.speed)*brakeForce*Math.abs(throttle);
  }
  const longitudinalGrip=mass*gravity*tireGrip;
  drive=clamp(drive,-longitudinalGrip,longitudinalGrip);
  p.speed+=drive/mass*dt;
  p.speed=clamp(p.speed,-11,input.boost?46:39);
  if(Math.abs(p.speed)<.045&&Math.abs(throttle)<.01)p.speed=0;

  const grip=handbrake?.42:1;
  const longitudinalUse=clamp(Math.abs(drive)/(mass*gravity*tireGrip),0,.96);\n  const lateralLimit=gravity*tireGrip*Math.sqrt(1-longitudinalUse*longitudinalUse)*grip;\n  const lateralAcceleration=clamp(p.speed*p.yawRate-p.lateralSpeed*(handbrake?1.9:8.6),-lateralLimit,lateralLimit);
  p.lateralSpeed+=lateralAcceleration*dt;
  p.longitudinalAccel=(p.speed-previousSpeed)/dt;
  p.lateralAccel=lateralAcceleration;
  if(Math.abs(p.lateralSpeed)<.025)p.lateralSpeed=0;

  // Bicycle-model yaw response, with a small yaw inertia for smoother transitions.
  const desiredYawRate=clamp((Math.abs(p.speed)/wheelbase)*Math.tan(p.steerAngle)*Math.sign(p.speed||1),-1.65,1.65);
  const yawResponse=1-Math.exp(-5.5*dt);
  p.yawRate+=(desiredYawRate-p.yawRate)*yawResponse;
  if(Math.abs(p.speed)<.15)p.yawRate*=Math.exp(-8*dt);
  g.rotation.y+=p.yawRate*dt;

  const f=new THREE.Vector3(-Math.sin(g.rotation.y),0,-Math.cos(g.rotation.y));
  const r=new THREE.Vector3(Math.cos(g.rotation.y),0,-Math.sin(g.rotation.y));
  const velocity=f.multiplyScalar(p.speed).add(r.multiplyScalar(p.lateralSpeed));
  g.position.addScaledVector(velocity,dt);
  g.position.x=clamp(g.position.x,-334,334);
  g.position.z=clamp(g.position.z,-334,334);
  car.speed=p.speed;
  if(car.bodyVisual){
    const pitch=clamp(p.longitudinalAccel/9.81*.055,-.075,.075);
    const roll=clamp(-p.lateralAccel/9.81*.065,-.085,.085);
    car.bodyVisual.rotation.x=THREE.MathUtils.damp(car.bodyVisual.rotation.x,pitch,7,dt);
    car.bodyVisual.rotation.z=THREE.MathUtils.damp(car.bodyVisual.rotation.z,roll,8,dt);
  }
  if(car.wheels)car.wheels.forEach((w,i)=>{
    w.rotation.x+=p.speed*dt*1.7;
    if(i<2)w.rotation.y=p.steerAngle*.55;
    const s=w.userData.suspension;
    if(s){const target=clamp(-p.longitudinalAccel*(s.front?-1:1)*.0028+p.lateralAccel*s.side*.0025,-.105,.105);const spring=(target-s.offset)*115-s.velocity*15;s.velocity+=spring*dt;s.offset+=s.velocity*dt;w.position.y=s.baseY+s.offset;}
  });
}

export function stepVehicle(car,input,dt){
  const p=car.physics||(car.physics=createVehiclePhysics());
  p.accumulator+=Math.min(dt,.05);
  const fixed=1/120; let steps=0;
  while(p.accumulator>=fixed&&steps<8){integrateVehicle(car,input,fixed);p.accumulator-=fixed;steps++;}
}
