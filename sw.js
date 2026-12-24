// keeps the app available offline; a new version replaces the old one on the next visit
const V='kitlift-ca96b73c',FILES=['./', 'manifest.webmanifest', 'lame.min.js', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'credits.txt', 'fonts/fonts.css', 'lib/aac-encoder.js', 'lib/alac.js', 'lib/decode-aac.js', 'lib/drums.js', 'lib/mediabunny.js', 'lib/room.js', 'lib/snare.js', 'lib/src/aac.wasm.js'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('kitlift-')&&n!==V).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
