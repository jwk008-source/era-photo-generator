// This is a basic service worker file for PWA functionality.
// It allows the app to be installed.

self.addEventListener('install', (event) => {
  console.log('Service Worker installing.');
  // You can pre-cache assets here if needed.
});

self.addEventListener('activate', (event) => {
  console.log('Service Worker activating.');
});

self.addEventListener('fetch', (event) => {
  // This basic fetch handler is required to make the app installable.
  // It just passes the request through to the network.
  event.respondWith(fetch(event.request));
});
