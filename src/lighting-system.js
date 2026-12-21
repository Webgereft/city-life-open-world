// Lightweight physically-based day/night lighting controller for CITY LIFE.
export function createLightingSystem({THREE,scene,renderer,sun,hemi,fillLight,windowMaterial,lampGlowMaterial,streetGlow,daySky,nightSky,dawnSky,dayFog,nightFog}){
  if(!THREE||!scene||!renderer||!sun||!hemi)throw new Error('LightingSystem missing required scene objects');
  const warmSun=new THREE.Color(0xffc18a);
  const noonSun=new THREE.Color(0xfff0d7);
  const duskSun=new THREE.Color(0xff8b58);
  const dayHemisphere=new THREE.Color(0xdcefff);
  const nightHemisphere=new THREE.Color(0x263954);
  const groundDay=new THREE.Color(0x62584c);
  const groundNight=new THREE.Color(0x101827);
  const scratch=new THREE.Color();
  let lastBucket=-1;
  function update(minutes,focus){
    const solar=Math.sin(minutes/1440*Math.PI*2-Math.PI/2);
    const daylight=THREE.MathUtils.clamp((solar+.12)/1.12,0,1);
    const golden=THREE.MathUtils.clamp(1-Math.abs(daylight-.48)/.48,0,1);
    sun.intensity=.035+2.65*daylight;
    scratch.copy(duskSun).lerp(noonSun,daylight);
    if(daylight<.42)scratch.lerp(warmSun,THREE.MathUtils.clamp((.42-daylight)/.42,0,1)*.65);
    sun.color.copy(scratch);
    hemi.intensity=.28+1.55*daylight;
    hemi.color.copy(nightHemisphere).lerp(dayHemisphere,daylight);
    hemi.groundColor.copy(groundNight).lerp(groundDay,daylight);
    if(fillLight)fillLight.intensity=.035+.16*daylight;
    windowMaterial.emissiveIntensity=.08+.72*(1-daylight);
    lampGlowMaterial.emissiveIntensity=.04+2.2*(1-daylight);
    for(const light of streetGlow)light.intensity=3.5*(1-daylight);
    scene.background.copy(nightSky).lerp(daySky,daylight);
    if(daylight<.22)scene.background.lerp(dawnSky,Math.max(0,1-Math.abs(daylight-.11)/.11)*.35);
    scene.fog.color.copy(nightFog).lerp(dayFog,daylight);
    renderer.toneMappingExposure=.78+.38*daylight;
    if(focus){
      sun.position.set(focus.x-52,focus.y+24+daylight*68,focus.z+42);
      sun.target.position.set(focus.x,0,focus.z);
      sun.target.updateMatrixWorld();
    }
    const bucket=Math.round(daylight*24);
    if(bucket!==lastBucket){
      renderer.shadowMap.needsUpdate=true;
      lastBucket=bucket;
    }
    return daylight;
  }
  return {update};
}
