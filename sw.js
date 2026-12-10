/* HGV NaviGator — tryb offline (opcjonalny; włącza go zalogowany kierowca w Ustawienia → Ciężarówka → Profil kierowcy).
   Plik musi leżeć OBOK index.html. Zapamiętuje: samą aplikację, bibliotekę mapy, czcionki i oglądane kafelki mapy.
   Dane (Supabase, trasy, wyszukiwanie) idą zawsze przez internet — tych plik nie dotyka. */
const APP = "nav-app-v1", LIB = "nav-lib-v1", TILES = "nav-maptiles-v1", MAX_TILES = 1500;
self.addEventListener("install", e => { self.skipWaiting(); });
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

async function trim(name, max){
  const c = await caches.open(name), keys = await c.keys();
  for(let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}
self.addEventListener("fetch", e => {
  const req = e.request; if(req.method !== "GET") return;
  const u = new URL(req.url);
  if(req.mode === "navigate"){                       // aplikacja: najpierw internet (świeża wersja), bez internetu — zapis
    e.respondWith(fetch(req).then(r => { if(r.ok){ const c = r.clone(); caches.open(APP).then(x => x.put("./", c)); } return r; })
      .catch(() => caches.match("./", { cacheName: APP })));
    return;
  }
  if(u.hostname === "cdnjs.cloudflare.com" || u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com"){
    e.respondWith(caches.open(LIB).then(async c => {   // biblioteki i czcionki: raz zapisane, potem z pamięci
      const hit = await c.match(req); if(hit) return hit;
      const r = await fetch(req); if(r.ok || r.type === "opaque") c.put(req, r.clone()); return r;
    }));
    return;
  }
  if(u.hostname.endsWith("openfreemap.org")){        // kafelki i styl mapy: z pamięci, a w tle odświeżane
    e.respondWith(caches.open(TILES).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if(r.ok){ c.put(req, r.clone()); trim(TILES, MAX_TILES); } return r; }).catch(() => hit);
      return hit || net;
    }));
  }
});
