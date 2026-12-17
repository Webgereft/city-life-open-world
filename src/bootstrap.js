// Start CITY LIFE without waiting on optional offline-cache cleanup.
(async()=>{
  const loading=document.getElementById('loading');
  const hud=document.getElementById('hud');
  const showError=(error)=>{
    console.error('CITY LIFE startup failed:',error);
    if(!loading)return;
    loading.style.display='grid';
    loading.innerHTML='';
    const title=document.createElement('b');title.textContent='CITY LIFE';
    const message=document.createElement('span');
    message.style.cssText='max-width:min(86vw,520px);line-height:1.7;letter-spacing:1px;color:#f5f7f8';
    message.textContent='GAME COULD NOT START: '+(error?.message||String(error));
    const retry=document.createElement('button');retry.textContent='RELOAD GAME';retry.style.cssText='margin:16px auto 0;padding:12px 22px;border:0;background:#d6ff55;color:#101820;font-weight:800';
    retry.addEventListener('click',()=>location.reload());
    loading.append(title,message,retry);
  };
  try{
    await import('./main.js');
    if(loading)loading.remove();
    if(hud)hud.classList.remove('hidden');
    window.__CITY_LIFE_READY__=true;
  }catch(error){showError(error);}
})();