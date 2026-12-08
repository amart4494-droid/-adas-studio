const VERSION='1.1.4';
const SCOPE=self.registration.scope;
const PREFIX='adas-studio:'+SCOPE+':';
const CACHE=PREFIX+VERSION;
const SHELL=new URL('./',SCOPE).href;
const files=['./','./studio.css','./studio.js','./catalog.js','./geometry.js','./model.js','./vehicle.js','./renderer.js','./app.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/maskable-512.png','./icons/apple-180.png'];
const urls=files.map(path=>new URL(path,SCOPE).href);

function canServe(response) {
  return response?.ok && !response.redirected &&
    response.type!=='opaque' && response.type!=='opaqueredirect';
}
function matchesAsset(url, response) {
  if (!canServe(response) || response.url!==url) return false;
  const contentType=response.headers.get('Content-Type') || '';
  const path=new URL(url).pathname;
  if (url===SHELL) return /\btext\/html\b/i.test(contentType);
  if (path.endsWith('.js')) return /(?:java|ecma)script/i.test(contentType);
  if (path.endsWith('.css')) return /\btext\/css\b/i.test(contentType);
  if (path.endsWith('.webmanifest')) return /json|octet-stream/i.test(contentType);
  return /\bimage\/png\b/i.test(contentType);
}

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    // Static hosts can redirect /index.html to /. Cache the canonical route only.
    const cache=await caches.open(CACHE);
    try {
      await cache.addAll(urls.map(url=>new Request(url,{
        cache:'reload',credentials:'same-origin',redirect:'error'
      })));
      const resources=await Promise.all(urls.map(url=>cache.match(url)));
      if (!resources.every((response,index)=>matchesAsset(urls[index],response))) {
        throw new Error('Unexpected ADAS Studio asset response.');
      }
      if (!(await resources[0].text()).includes('<canvas id="diagram"')) {
        throw new Error('The app page is unavailable. Open ADAS Studio online and sign in if prompted.');
      }
    } catch(error) {
      await caches.delete(CACHE);
      throw error;
    }
    // Older workers can block the very page that offers the update.
    const keys=await caches.keys();
    if (['1.0.0','1.0.1','1.0.2','1.0.3'].some(version=>keys.includes(PREFIX+version))) {
      await self.skipWaiting();
    }
  })());
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener('message',event=>{
  if(event.data?.type==='ACTIVATE')event.waitUntil(self.skipWaiting());
  if(event.data?.type==='READY'&&event.ports[0])event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    const resources=await Promise.all(urls.map(url=>cache.match(url)));
    event.ports[0].postMessage({version:VERSION,ready:resources.every((response,index)=>matchesAsset(urls[index],response))});
  })());
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!urls.includes(request.url))return;
  if(request.mode==='navigate'&&request.url!==SHELL)return;
  // Leave sign-in, recovery and host redirects to the browser.
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const cached=await cache.match(request.url);
    return matchesAsset(request.url,cached)?cached:fetch(request);
  })());
});
