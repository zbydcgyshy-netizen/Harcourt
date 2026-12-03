const CACHE = "harcourt-shell-v4";
const PATHS = ["./", "./index.html", "./offline.js", "./manifest.webmanifest", "./icon.svg", "./icon.png", "./jspdf.umd.min.js?v=4.1.0"];
const shell = new Map(PATHS.map(path => {
  const url = new URL(path, self.registration.scope);
  return [url.pathname, url.href];
}));
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(Array.from(shell.values(), url => new Request(url, {cache:"reload"})));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin || !shell.has(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = shell.get(url.pathname);
    try {
      const response = await fetch(event.request, {cache:"no-store", signal: AbortSignal.timeout(12000)});
      if (!response.ok) return await cache.match(key) || response;
      await cache.put(key, response.clone()).catch(() => {});
      return response;
    } catch {
      return await cache.match(key) || await caches.match(key) || Response.error();
    }
  })());
});
self.addEventListener("push",e=>{let p={};try{p=e.data.json()}catch{}e.waitUntil(self.registration.showNotification(p.title||"Harcourt · Site update",{body:p.body||"查看工地更新 / Open site board",icon:"./icon.svg",badge:"./icon.svg",tag:p.tag||"harcourt-update",data:{url:self.registration.scope}}))});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil((async()=>{const url=self.registration.scope,windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});const w=windows.find(x=>x.url.startsWith(url));if(w){await w.focus();w.postMessage({type:"refresh"});}else await self.clients.openWindow(url)})())});
