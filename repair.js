const statusLine=document.querySelector('#repair-status');
const openApp=document.querySelector('#open-app');
const retry=document.querySelector('#retry');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function offlineReady(worker) {
  if(!worker)return false;
  const channel=new MessageChannel();
  try {
    return await Promise.race([
      new Promise(resolve=>{
        channel.port1.onmessage=event=>resolve(!!event.data?.version&&event.data.ready===true);
        worker.postMessage({type:'READY'},[channel.port2]);
      }),
      wait(650).then(()=>false)
    ]);
  } finally {
    channel.port1.close();
  }
}

async function repair() {
  statusLine.textContent='Updating the offline cache. Your saved designs stay on this device.';
  retry.hidden=true;
  try {
    const registration=await Promise.race([
      navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}),
      wait(8500).then(()=>null)
    ]);
    if(!registration)throw new Error('Update registration timed out.');
    registration.update().catch(()=>{});
    const end=Date.now()+12000;
    let activated=null;
    while(Date.now()<end) {
      if(registration.waiting&&registration.waiting!==activated) {
        activated=registration.waiting;
        activated.postMessage({type:'ACTIVATE'});
      }
      if(await offlineReady(registration.active)) {
        statusLine.textContent='Update complete. You can reopen ADAS Studio.';
        openApp.href='./';
        openApp.textContent='Open ADAS Studio';
        return;
      }
      await wait(300);
    }
  } catch(error) {
    console.warn('ADAS Studio update could not be installed:',error);
  }
  statusLine.textContent='The offline update did not finish. You can open the app online or retry the update.';
  retry.hidden=false;
}

retry.addEventListener('click',repair);
repair();
