// Fixed-step vehicle dynamics with load transfer, combined tire grip and stable steering.
import * as THREE from 'three';

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const damp=(current,target,rate,dt)=>current+(target-current)*(1-Math.exp(-rate*dt));

export function createVehiclePhysics(){
  return {
    speed:0,lateralSpeed:0,yawRate:0,steerAngle:0,
    verticalVelocity:0,accumulator:0,longitudinalAccel:0,lateralAccel:0,
    engineRpm:900,gear:1,slipAngle:0,tractionCut:0,
    suspensionTravel:0,brakeTemperature:0
  };
}

function integrateVehicle(car,input,dt){
  const p=car.physics||(car.physics=createVehiclePhysics());
  const g=car.group;
  const isBus=car.styleIndex===12;
  const mass=isBus?10500:1420;
  const engineForce=(isBus?31500:7900)*(1+(car.upgrades?.engine||p.engineLevel||0)*.13)*(1-(car.damage||0)*.34);
  const brakeForce=(isBus?65000:17800);
  const wheelbase=isBus?5.45:2.72;
  const gravity=9.81;
  const baseGrip=(isBus ? .9 : 1.12)*(1+(car.upgrades?.grip||p.gripLevel||0)*.11)*(1-(car.damage||0)*.22);
  const maxSpeed=isBus?27:49;
  const throttle=clamp(input.throttle||0,-1,1);
  const steer=clamp(input.steer||0,-1,1);
  const handbrake=!!input.handbrake;
  const speedAbs=Math.abs(p.speed);
  const previousSpeed=p.speed;
  const yaw=g.rotation.y;

  // Speed-sensitive steering with realistic steering-wheel return.
  const steerReduction=1/(1+speedAbs*(isBus ? .038 : .032));
  const maxSteer=(isBus ? .42 : .56)*steerReduction;
  const targetSteer=steer*maxSteer;
  p.steerAngle=damp(p.steerAngle,targetSteer,steer===0?10:6.5,dt);

  // Engine braking, rolling resistance and aerodynamic drag.
  const rolling=mass*gravity*(isBus ? .012 : .014);
  const aero=(isBus?1.25:.48);
  let drive=throttle*engineForce*(input.boost&&!isBus?1.18:1);
  if(Math.abs(throttle)<.015)drive-=Math.sign(p.speed)*rolling;
  drive-=aero*p.speed*Math.abs(p.speed);

  // Brake pedal and direction changes are treated as braking before reverse drive.
  const opposite=throttle!==0&&Math.sign(throttle)!==Math.sign(p.speed)&&speedAbs>.7;
  if(opposite)drive-=Math.sign(p.speed)*brakeForce*Math.abs(throttle);
  const serviceBrake=clamp(input.brake||0,0,1);
  if(serviceBrake>0)drive-=Math.sign(p.speed)*brakeForce*serviceBrake;
  const maxLongForce=mass*gravity*baseGrip;
  drive=clamp(drive,-maxLongForce,maxLongForce);

  // Longitudinal load transfer changes available tire grip at each axle.
  p.longitudinalAccel=drive/mass;
  const loadTransfer=clamp(p.longitudinalAccel/(gravity*(isBus?2.5:2.25)),-.22,.22);
  const frontLoad=clamp(.56-loadTransfer,.34,.72);
  const rearLoad=1-frontLoad;
  const handbrakeGrip=handbrake ? .48 : 1;
  const rearGrip=baseGrip*(handbrake?handbrakeGrip:1);
  const frontGrip=baseGrip*(1.02);

  // Combined-slip friction circle prevents tires producing unlimited cornering and drive force.
  const requestedLong=Math.abs(drive)/(mass*gravity);
  const longitudinalUse=clamp(requestedLong/baseGrip,0,.96);
  const lateralCapacity=gravity*baseGrip*Math.sqrt(Math.max(.04,1-longitudinalUse*longitudinalUse))*(1-Math.abs(loadTransfer)*.12);
  const speedForGrip=Math.max(0.5,speedAbs);
  const desiredYawRate=(p.speed/wheelbase)*Math.tan(p.steerAngle);
  const understeer=1+speedAbs*speedAbs*(isBus ? .00105 : .00072);
  const stableYaw=desiredYawRate/understeer;
  const maxYaw=(isBus ? .76 : 1.85)*clamp(lateralCapacity/gravity,.25,1.1);
  const yawTarget=clamp(stableYaw,-maxYaw,maxYaw);

  // Tire lateral force relaxes slip progressively; handbrake releases rear grip for controlled slides.
  const lateralDemand=(p.speed*p.yawRate-p.lateralSpeed)*(isBus?3.15:4.8);
  const lateralForce=clamp(lateralDemand,-lateralCapacity*handbrakeGrip,lateralCapacity*handbrakeGrip);
  p.lateralAccel=lateralForce;
  p.lateralSpeed+=lateralForce*dt;
  p.lateralSpeed*=Math.exp(-(handbrake?1.1:(isBus?4.8:6.8))*dt);
  p.slipAngle=Math.atan2(p.lateralSpeed,Math.max(.5,speedAbs));

  // Yaw inertia and tire-force authority prevent instant rotation at low speed.
  const yawAuthority=clamp(speedAbs/(isBus?3.5:2.2),0,1);
  const yawRateTarget=yawTarget*yawAuthority;
  p.yawRate=damp(p.yawRate,yawRateTarget,(isBus?3.6:4.5)+(lateralCapacity*.12),dt);
  if(speedAbs<.12){p.yawRate*=Math.exp(-7*dt);p.lateralSpeed*=Math.exp(-5*dt);}

  const oldSpeed=p.speed;
  p.speed+=drive/mass*dt;
  p.speed=clamp(p.speed,-(isBus?8:13),maxSpeed);
  if(Math.abs(p.speed)<.035&&Math.abs(throttle)<.02&&serviceBrake===0)p.speed=0;
  p.longitudinalAccel=(p.speed-oldSpeed)/dt;

  g.rotation.y+=p.yawRate*dt;
  const f=new THREE.Vector3(-Math.sin(g.rotation.y),0,-Math.cos(g.rotation.y));
  const r=new THREE.Vector3(Math.cos(g.rotation.y),0,-Math.sin(g.rotation.y));
  const velocity=f.multiplyScalar(p.speed).add(r.multiplyScalar(p.lateralSpeed));
  g.position.addScaledVector(velocity,dt);

  // Engine RPM and automatic gear changes provide smooth power delivery feedback.
  const normalized=clamp(speedAbs/maxSpeed,0,1);
  p.gear=isBus?Math.max(1,Math.min(6,1+Math.floor(normalized*5))):Math.max(1,Math.min(7,1+Math.floor(normalized*6)));
  p.engineRpm=damp(p.engineRpm,900+normalized*5600+(Math.abs(throttle)>.1?700:0),5,dt);
  p.tractionCut=damp(p.tractionCut,requestedLong>baseGrip ? .35 : 0,8,dt);
  p.brakeTemperature=damp(p.brakeTemperature,clamp(serviceBrake*speedAbs*.75,0,100),1.6,dt);

  if(car.bodyVisual){
    const pitch=clamp(-p.longitudinalAccel/gravity*(isBus ? .035 : .052),-.11,.11);
    const roll=clamp(-p.lateralAccel/gravity*(isBus ? .038 : .072),-.13,.13);
    car.bodyVisual.rotation.x=damp(car.bodyVisual.rotation.x,pitch,5.5,dt);
    car.bodyVisual.rotation.z=damp(car.bodyVisual.rotation.z,roll,6.5,dt);
  }
  if(car.wheels)car.wheels.forEach((w,i)=>{
    w.rotation.x+=p.speed*dt/(isBus ? .52 : .34);
    if(i<2)w.rotation.y=p.steerAngle*.72;
    const sus=w.userData.suspension;
    if(sus){
      const target=clamp(-p.longitudinalAccel*(sus.front?-1:1)*.0038+p.lateralAccel*sus.side*.0032,-.16,.16);
      const spring=(target-sus.offset)*145-sus.velocity*19;
      sus.velocity+=spring*dt;sus.offset+=sus.velocity*dt;w.position.y=sus.baseY+sus.offset;
    }
  });
}

export function stepVehicle(car,input,dt){
  const p=car.physics||(car.physics=createVehiclePhysics());
  p.accumulator+=Math.min(Math.max(dt,0),.05);
  const fixed=1/120;let steps=0;
  while(p.accumulator>=fixed&&steps<12){integrateVehicle(car,input,fixed);p.accumulator-=fixed;steps++;}
  if(steps===12)p.accumulator=0;
}
