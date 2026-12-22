/* =========================================================================
   sw.js — Service worker : fait marcher le site HORS LIGNE
   -------------------------------------------------------------------------
   À la première visite, il met en mémoire tous les fichiers du jeu
   (pages, styles, scripts, police, et TOUTES les images listées dans
   js/words.js et js/objets.js). Ensuite, le jeu se charge depuis cette mémoire, même
   sans connexion.

   Stratégie « réseau d'abord » : avec une connexion, on charge toujours la
   dernière version (et on rafraîchit la mémoire au passage) ; sans
   connexion, on se sert de la mémoire. Une modification publiée est donc
   visible tout de suite.

   Ne fonctionne qu'à travers un serveur (GitHub Pages, ou en local avec
   « python -m http.server ») : pas en ouvrant index.html directement.
   ========================================================================= */

const CACHE = 'jolis-mots';

// words.js et objets.js écrivent dans « window » : on leur fait croire
// que window existe.
self.window = self;
importScripts('js/words.js', 'js/objets.js');

const FICHIERS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/words.js',
  'js/objets.js',
  'js/reglages.js',
  'js/clavier.js',
  'js/audio.js',
  'js/commun.js',
  'js/glisser.js',
  'js/jeux-mots.js',
  'js/jeux-chiffres.js',
  'js/app.js',
  'assets/favicon.svg',
  'assets/fonts/Andika-Regular.woff2',
  'assets/fonts/Andika-Bold.woff2',
];

/** Toutes les images citées dans words.js (thèmes et mots) et objets.js, sans doublons. */
function listeImages() {
  const images = new Set();
  (self.THEMES || []).forEach(function (theme) {
    if (theme.image) images.add('assets/images/' + theme.image);
    (theme.mots || []).forEach(function (mot) {
      if (mot.image) images.add('assets/images/' + mot.image);
    });
  });
  (self.OBJETS || []).forEach(function (objet) {
    if (objet.image) images.add('assets/images/' + objet.image);
  });
  return Array.from(images);
}

// Installation : mise en mémoire de tout le jeu.
self.addEventListener('install', function (evenement) {
  evenement.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(FICHIERS).then(function () {
        // Une image absente ne doit pas bloquer l'installation
        // (l'emoji système la remplace dans le jeu).
        return Promise.allSettled(listeImages().map(function (image) {
          return cache.add(image);
        }));
      });
    }).then(function () {
      return self.skipWaiting(); // la nouvelle version prend la main tout de suite
    })
  );
});

self.addEventListener('activate', function (evenement) {
  evenement.waitUntil(self.clients.claim());
});

// Chaque requête : d'abord le réseau (et on garde une copie en mémoire),
// sinon la mémoire.
self.addEventListener('fetch', function (evenement) {
  const requete = evenement.request;
  if (requete.method !== 'GET' || new URL(requete.url).origin !== self.location.origin) return;

  evenement.respondWith(
    caches.open(CACHE).then(function (cache) {
      return fetch(requete, { cache: 'no-cache' }).then(function (reponse) {
        if (reponse.ok) cache.put(requete, reponse.clone());
        return reponse;
      }).catch(function () {
        // Hors ligne : la copie en mémoire.
        return cache.match(requete, { ignoreSearch: true }).then(function (enMemoire) {
          return enMemoire || Response.error();
        });
      });
    })
  );
});
