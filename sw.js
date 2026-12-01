const C = 'caixafacil-v67-indexeddb';
const S = self.registration.scope;
const H = new URL('index.html', S).href;
const F = ['manifest.json', 'icon-192.png', 'icon-512.png'].map(x => new URL(x,S).href);

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(C);
    const r = await fetch(H, {cache:'reload'});
    if (!r.ok || !(await r.clone().text()).includes('caixafacil.persistente.v1')) {
      throw new Error('Atualização indisponível');
    }
    await c.put(H,r);
    await Promise.allSettled(F.map(x => c.add(x)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const k = await caches.keys();
    await Promise.all(k.filter(x => /^caixafacil-v\d+/.test(x) && x !== C).map(x => caches.delete(x)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET' || !q.url.startsWith(S)) return;
  const p = new URL(q.url).pathname;
  if (p.endsWith('/catalogo.json')) return;

  if (q.mode === 'navigate' && (p === new URL(S).pathname || p === new URL(H).pathname)) {
    e.respondWith((async () => {
      const c = await caches.open(C);
      try {
        const r = await fetch(q,{cache:'no-store'});
        if (!r.ok || !(await r.clone().text()).includes('caixafacil.persistente.v1')) throw new Error();
        try { await c.put(H,r.clone()); } catch (_) {}
        return r;
      } catch (_) {
        return (await c.match(H)) || new Response('Abra com internet para atualizar.',{status:503});
      }
    })());
  }
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window'}).then(l => {
    const a = l.find(x => x.url.startsWith(S));
    return a ? a.focus() : self.clients.openWindow(H);
  }));
});
