// CITY LIFE engine core: frame pacing and adaptive render-quality control.
export function createEngineCore({renderer,mobile=false,deviceMemory=4,pixelRatio=1}={}){
  if(!renderer)throw new Error('EngineCore requires a WebGL renderer');
  const nativeRatio=Math.max(1,pixelRatio||1);
  const maxRatio=Math.min(nativeRatio,mobile?(deviceMemory>=6?1.12:1.0):(deviceMemory>=8?1.8:1.55));
  const minRatio=mobile ? .64 : .9;
  const frameInterval=1000/60;
  let lastFrame=0;
  let lastSample=0;
  let sampleFrames=0;
  let averageFrameMs=frameInterval;
  let currentRatio=maxRatio;
  let frameCount=0;
  let qualityChanges=0;
  renderer.setPixelRatio(currentRatio);

  function beginFrame(now){
    if(lastFrame&&now-lastFrame<frameInterval-.35)return null;
    const dt=lastFrame?Math.min((now-lastFrame)/1000,.05):1/60;
    lastFrame=now;
    const frameMs=Math.min(100,dt*1000);
    averageFrameMs=averageFrameMs*.88+frameMs*.12;
    sampleFrames++;
    if(!lastSample)lastSample=now;
    if(now-lastSample>=(mobile?850:1200)){
      const measuredFps=1000/Math.max(1,averageFrameMs);
      const low=mobile?48:52,high=mobile?58:64;
      let next=currentRatio;
      if(measuredFps<low)next=Math.max(minRatio,currentRatio-(mobile ? .14 : .10));
      else if(measuredFps>high)next=Math.min(maxRatio,currentRatio+.025);
      if(Math.abs(next-currentRatio)>.014){
        currentRatio=next;
        renderer.setPixelRatio(currentRatio);
        qualityChanges++;
      }
      lastSample=now;
      sampleFrames=0;
    }
    frameCount++;
    return {dt,frame:frameCount,pixelRatio:currentRatio,fps:1000/Math.max(1,averageFrameMs)};
  }

  function prepareRender(){
    if(frameCount%(mobile?8:4)===0){
      renderer.shadowMap.needsUpdate=true;
    }
  }

  function resize(width,height){
    renderer.setSize(width,height);
    currentRatio=maxRatio;
    renderer.setPixelRatio(currentRatio);
  }

  function getStats(){
    return {fps:1000/Math.max(1,averageFrameMs),pixelRatio:currentRatio,frames:frameCount,qualityChanges};
  }

  return {beginFrame,prepareRender,resize,getStats};
}
