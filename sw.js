self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("push",e=>{let p={};try{p=e.data.json()}catch{}e.waitUntil(self.registration.showNotification(p.title||"Harcourt · Site update",{body:p.body||"查看工地更新 / Open site board",icon:"./icon.svg",badge:"./icon.svg",tag:p.tag||"harcourt-update",data:{url:self.registration.scope}}))});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil((async()=>{const url=self.registration.scope,windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});const w=windows.find(x=>x.url.startsWith(url));if(w){await w.focus();w.postMessage({type:"refresh"});}else await self.clients.openWindow(url)})())});
const CACHE="harcourt-shell-v2",SHELL=["./","./index.html","./manifest.webmanifest","./icon.svg","./icon.png","./jspdf.umd.min.js?v=4.1.0"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).catch(()=>{})));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url),base=new URL(self.registration.scope);if(e.request.method!=="GET"||u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return;if(!SHELL.some(p=>new URL(p,base).pathname===u.pathname))return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return r}).catch(()=>caches.match(e.request)))});

