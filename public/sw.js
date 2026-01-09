const CACHE_NAME = 'bug-tracker-v1';
const ASSETS_TO_CACHE = [
    '/',
    '/index.html',
    '/pages/dashboard.html',
    '/pages/bugs.html',
    '/pages/kanban.html',
    '/pages/create-bug.html',
    '/pages/users.html',
    '/pages/bug-detail.html',
    '/sql-wasm.wasm',
    // Vite generates hashed assets, so we can't hardcode them easily without a plugin.
    // Strategy: Runtime caching for JS/CSS/Images.
];

// Install Event
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS_TO_CACHE).catch(err => console.warn('SW Precache error:', err));
        })
    );
    self.skipWaiting();
});

// Activate Event - Clean old caches
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

// Fetch Event - Stale-While-Revalidate
self.addEventListener('fetch', (event) => {
    // Skip cross-origin requests (CDN)
    if (!event.request.url.startsWith(self.location.origin)) return;

    // Skip API or non-GET methods
    if (event.request.method !== 'GET') return;

    // Strategy: Stale-While-Revalidate
    event.respondWith(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.match(event.request).then((response) => {
                const fetchPromise = fetch(event.request).then((networkResponse) => {
                    // Cache successful responses
                    if (networkResponse && networkResponse.status === 200) {
                        cache.put(event.request, networkResponse.clone());
                    }
                    return networkResponse;
                });
                return response || fetchPromise;
            });
        })
    );
});
