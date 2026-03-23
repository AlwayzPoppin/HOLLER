// Firebase Cloud Messaging + PWA Asset Caching Service Worker
// Handles: background push notifications, static asset caching, offline fallback

const CACHE_NAME = 'holler-v1';
const STATIC_ASSETS = [
  '/',
  '/icons/holler-logo.jpg',
  '/manifest.webmanifest',
];

// Cache static assets on install
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

// Clean old caches on activate
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network-first for API calls, cache-first for static assets
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Skip non-GET and cross-origin
  if (event.request.method !== 'GET' || !url.origin.includes(self.location.origin)) return;

  // API calls: network-first, no caching
  if (url.pathname.startsWith('/api/')) return;

  // Static assets: cache-first with network fallback
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        // Cache successful responses for JS/CSS/images
        if (response.ok && /\.(js|css|png|jpg|svg|woff2?)$/i.test(url.pathname)) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => caches.match('/'));
    })
  );
});

importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyCpYX7dYg7zwDLVFOtxh39Dph9u5SVASWs',
  authDomain: 'favor-fayetteville.firebaseapp.com',
  projectId: 'favor-fayetteville',
  storageBucket: 'favor-fayetteville.firebasestorage.app',
  messagingSenderId: '748991675744',
  appId: '1:748991675744:web:0ab8be9e6fc49318c2b205'
});

const messaging = firebase.messaging();

// Handle background messages (when app is minimized or screen is locked)
messaging.onBackgroundMessage((payload) => {
  console.log('[SW] Background message received:', payload);

  const title = payload.notification?.title || '📌 New Task on Holler!';
  const body = payload.notification?.body || 'A new task is available near you.';
  const favorId = payload.data?.favorId;
  const url = payload.data?.url || '/';

  const options = {
    body,
    icon: '/icons/holler-logo.jpg',
    badge: '/icons/holler-logo.jpg',
    tag: favorId || 'holler-notification',
    renotify: true,
    data: { url, favorId },
    actions: [
      { action: 'view', title: 'View Task' },
      { action: 'dismiss', title: 'Dismiss' },
    ],
    vibrate: [200, 100, 200],
  };

  self.registration.showNotification(title, options);
});

// Handle notification click — deep-link to the task
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const url = event.notification.data?.url || '/';

  if (event.action === 'dismiss') return;

  // Open or focus existing window, or open new one
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // If app is already open, navigate to the task
      for (const client of windowClients) {
        if ('focus' in client) {
          client.focus();
          client.navigate(url);
          return;
        }
      }
      // Otherwise open a new window
      return clients.openWindow(url);
    })
  );
});
