import * as THREE from 'three';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function createWorldCollision(){
  const boxes=[],circles=[];
  function addBox(x,z,width,depth){boxes.push({minX:x-width/2,maxX:x+width/2,minZ:z-depth/2,maxZ:z+depth/2});}
  function addCircle(x,z,radius){circles.push({x,z,radius});}
  function resolve(position,radius){
    let hit=null;
    for(const b of boxes){
      const qx=clamp(position.x,b.minX,b.maxX),qz=clamp(position.z,b.minZ,b.maxZ);
      let dx=position.x-qx,dz=position.z-qz,d=Math.hypot(dx,dz);
      if(d<radius){
        if(d<1e-5){
          const left=Math.abs(position.x-b.minX),right=Math.abs(b.maxX-position.x),top=Math.abs(position.z-b.minZ),bottom=Math.abs(b.maxZ-position.z);
          const edge=Math.min(left,right,top,bottom);
          if(edge===left){dx=-1;dz=0;}else if(edge===right){dx=1;dz=0;}else if(edge===top){dx=0;dz=-1;}else{dx=0;dz=1;}
          d=0;
        }else{dx/=d;dz/=d;}
        const depth=radius-d;
        position.x+=dx*depth;position.z+=dz*depth;
        hit={x:dx,z:dz,depth,kind:'building'};
      }
    }
    for(const c of circles){
      const dx=position.x-c.x,dz=position.z-c.z,d=Math.hypot(dx,dz),min=radius+c.radius;
      if(d<min){
        const nx=d>1e-5?dx/d:1,nz=d>1e-5?dz/d:0,depth=min-d;
        position.x+=nx*depth;position.z+=nz*depth;
        hit={x:nx,z:nz,depth,kind:'tree'};
      }
    }
    return hit;
  }
  function collideVehicle(car){
    const hit=resolve(car.group.position,1.38);
    if(!hit)return null;
    const p=car.physics;
    const yaw=car.group.rotation.y;
    const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
    let vx=fx*p.speed+rx*p.lateralSpeed,vz=fz*p.speed+rz*p.lateralSpeed;
    const into=vx*hit.x+vz*hit.z;
    if(into<0){vx-=1.22*into*hit.x;vz-=1.22*into*hit.z;}
    vx*=.72;vz*=.72;
    p.speed=vx*fx+vz*fz;p.lateralSpeed=vx*rx+vz*rz;
    p.yawRate*=.72;car.speed=p.speed;
    return {...hit,impact:Math.min(1,Math.abs(into)/18)};
  }
  function collidePedestrian(player){return resolve(player.position,.38);}
  return {addBox,addCircle,collideVehicle,collidePedestrian};
}
