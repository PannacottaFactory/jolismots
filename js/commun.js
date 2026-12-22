/* =========================================================================
   commun.js — Petits outils partagés par tous les jeux
   -------------------------------------------------------------------------
   Création d'éléments, hasard, images avec emoji de secours, animations
   relançables, étincelles et confettis.

   Utilisation : Outils.creer('div', 'case', 'A'), Outils.melanger(liste)…
   ========================================================================= */

(function () {
  'use strict';

  // Couleurs des étincelles et des confettis.
  const COULEURS_FETE = ['#ffd166', '#ff8fab', '#7ed6b4', '#8ec5ff', '#b8a1ff', '#ffa970'];

  // Respecte le réglage système « réduire les animations ».
  const animationsReduites = window.matchMedia('(prefers-reduced-motion: reduce)');

  /** Retire les accents et passe en majuscule : « é » → « E ». */
  function normaliser(caractere) {
    return String(caractere)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase();
  }

  /** Mélange un tableau (algorithme de Fisher-Yates), sans le modifier. */
  function melanger(liste) {
    const copie = liste.slice();
    for (let i = copie.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copie[i], copie[j]] = [copie[j], copie[i]];
    }
    return copie;
  }

  /**
   * Mélange en évitant de garder l'ordre de départ (sinon un mot ou une
   * suite de nombres pourrait apparaître déjà rangé). `pareil(a, b)` dit
   * si deux éléments sont interchangeables (ex. deux « E »).
   */
  function melangerVraiment(liste, pareil) {
    const egal = pareil || function (a, b) { return a === b; };
    const toutPareil = liste.every(function (x) { return egal(x, liste[0]); });
    if (liste.length < 2 || toutPareil) return liste.slice();
    let resultat;
    do {
      resultat = melanger(liste);
    } while (resultat.every(function (x, i) { return egal(x, liste[i]); }));
    return resultat;
  }

  // Par liste : les éléments pas encore tirés (voir piocher).
  const pioches = {};

  /**
   * Tire n éléments de la liste, sans répétition dans le tirage.
   * Les éléments déjà sortis sont mis de côté : on fait le tour de toute
   * la liste avant de les revoir (série après série). `cle` identifie la
   * liste (ex. l'id du thème).
   */
  function piocher(cle, liste, n) {
    let pioche = pioches[cle] || [];
    const tirage = [];
    while (tirage.length < n) {
      if (pioche.length === 0) {
        pioche = melanger(liste).filter(function (x) {
          return tirage.indexOf(x) === -1;
        });
        if (pioche.length === 0) break; // liste plus petite que le tirage
      }
      tirage.push(pioche.shift());
    }
    pioches[cle] = pioche;
    return tirage;
  }

  /** Nombre au hasard entre min et max. */
  function hasard(min, max) {
    return min + Math.random() * (max - min);
  }

  /** Nombre entier au hasard entre min et max (compris). */
  function entier(min, max) {
    return Math.floor(hasard(min, max + 1));
  }

  /** Crée un élément avec une classe CSS (et un texte facultatif). */
  function creer(balise, classe, texte) {
    const element = document.createElement(balise);
    if (classe) element.className = classe;
    if (texte !== undefined) element.textContent = texte;
    return element;
  }

  /**
   * Image d'un mot, d'un thème ou d'un objet, remplacée par l'emoji
   * système si le fichier est absent.
   */
  function creerImage(objet, classeImage, classeEmoji) {
    const secours = creer('span', classeEmoji, objet.emoji || '❓');
    if (!objet.image) return secours;

    const image = new Image();
    image.className = classeImage;
    image.alt = '';
    image.draggable = false;
    image.onerror = function () {
      image.replaceWith(secours);
    };
    image.src = 'assets/images/' + objet.image;
    return image;
  }

  /**
   * (Re)lance une animation CSS portée par une classe, même si elle est
   * déjà présente (ex. deux erreurs de suite → deux tremblements).
   */
  function rejouerAnimation(element, classe) {
    element.classList.remove(classe);
    void element.offsetWidth; // force le navigateur à « oublier » l'animation
    element.classList.add(classe);
    element.addEventListener('animationend', function fin(e) {
      if (e.target !== element) return; // animation d'un enfant : ignorer
      element.classList.remove(classe);
      element.removeEventListener('animationend', fin);
    });
  }

  /** Dessin d'une étoile (SVG). */
  function creerEtoile(classe) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', classe);
    const chemin = document.createElementNS(ns, 'path');
    chemin.setAttribute('d', 'M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z');
    svg.append(chemin);
    return svg;
  }

  /** Petites étincelles qui jaillissent d'un élément (en position relative). */
  function etincelles(cible) {
    if (animationsReduites.matches) return;

    const nombre = 10;
    for (let i = 0; i < nombre; i++) {
      const point = creer('span', 'etincelle');
      const angle = (Math.PI * 2 * i) / nombre + Math.random() * 0.5;
      const distance = hasard(50, 90);
      point.style.setProperty('--dx', Math.cos(angle) * distance + '%');
      point.style.setProperty('--dy', Math.sin(angle) * distance + '%');
      point.style.setProperty('--couleur', COULEURS_FETE[i % COULEURS_FETE.length]);
      point.addEventListener('animationend', function () {
        point.remove();
      });
      cible.append(point);
    }
  }

  /** Pluie de confettis (et de quelques étoiles) sur tout l'écran. */
  function confettis() {
    if (animationsReduites.matches) return;

    const zone = document.getElementById('confettis');
    const nombre = window.innerWidth < 640 ? 45 : 80;
    for (let i = 0; i < nombre; i++) {
      const estEtoile = i % 6 === 0;
      const morceau = creer('span', estEtoile ? 'confetti confetti-etoile' : 'confetti', estEtoile ? '★' : undefined);
      const s = morceau.style;
      s.setProperty('--x', hasard(0, 100) + 'vw');
      s.setProperty('--taille', hasard(8, 15) + 'px');
      s.setProperty('--couleur', COULEURS_FETE[i % COULEURS_FETE.length]);
      s.setProperty('--rayon', Math.random() < 0.4 ? '50%' : '3px');
      s.setProperty('--derive', hasard(-15, 15) + 'vw');
      s.setProperty('--tour', hasard(-720, 720) + 'deg');
      s.setProperty('--duree', hasard(1.8, 3.2) + 's');
      s.setProperty('--delai', hasard(0, 0.5) + 's');
      morceau.addEventListener('animationend', function () {
        morceau.remove();
      });
      zone.append(morceau);
    }
  }

  function effacerConfettis() {
    document.getElementById('confettis').replaceChildren();
  }

  window.Outils = {
    normaliser: normaliser,
    melanger: melanger,
    melangerVraiment: melangerVraiment,
    piocher: piocher,
    hasard: hasard,
    entier: entier,
    creer: creer,
    creerImage: creerImage,
    rejouerAnimation: rejouerAnimation,
    creerEtoile: creerEtoile,
    etincelles: etincelles,
    confettis: confettis,
    effacerConfettis: effacerConfettis,
    animationsReduites: animationsReduites,
  };
})();
