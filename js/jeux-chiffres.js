/* =========================================================================
   jeux-chiffres.js — Les jeux de Jolis chiffres (nombres de 1 à 10)
   -------------------------------------------------------------------------
   1. « Le dé » : compter les points d'un dé (deux dés au-delà de 6) et
      taper le nombre au clavier.
   2. « Dans l'ordre » : faire glisser les nombres mélangés dans les cases,
      du plus petit au plus grand.
   3. « Compter » : compter des fruits, des jouets ou des animaux et taper
      combien il y en a.

   On peut toucher les points du dé et les objets pour les compter :
   chacun s'allume (et les objets reçoivent leur numéro).
   Pour « 10 », on tape 1 puis 0 (rangée du haut ou pavé numérique).
   Le fonctionnement commun (séries, étoiles, chat…) est dans app.js.
   ========================================================================= */

(function () {
  'use strict';

  const O = window.Outils;
  window.JEUX = window.JEUX || [];

  const UN_A_DIX = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  // Une couleur douce par nombre (tuiles et vignettes).
  const COULEURS_NOMBRES = ['#ffc2d1', '#ffd3b5', '#ffe6a6', '#d9f2b4', '#bdeedb',
                            '#b9ecf2', '#c7e1ff', '#dccfff', '#f3c9f0', '#ffcfcf'];

  function couleurDe(nombre) {
    return COULEURS_NOMBRES[(nombre - 1) % COULEURS_NOMBRES.length];
  }

  /** Vignette de fin de série : le nombre, dans sa couleur. */
  function vignetteNombre(texte, nombre) {
    const v = O.creer('span', 'vignette-nombre' + (texte.length > 2 ? ' long' : ''), texte);
    v.style.setProperty('--teinte', couleurDe(nombre));
    return v;
  }

  // ---------------------------------------------------------------------------
  // Saisie d'un nombre au clavier (jeux « Le dé » et « Compter »)
  // ---------------------------------------------------------------------------

  const saisie = {
    attendu: '',      // le nombre à taper, en texte (« 7 », « 10 »)
    tape: '',         // ce qui est déjà tapé (« 1 » en route vers « 10 »)
    boite: null,
    surReussite: null,
  };

  /** La grande case où s'écrit le nombre tapé. */
  function creerSaisie(nombre, surReussite) {
    const zone = O.creer('div', 'zone-reponse');
    const boite = O.creer('div', 'case case-reponse reponse-nombre active');
    boite.setAttribute('aria-live', 'polite');
    zone.append(boite);
    saisie.attendu = String(nombre);
    saisie.tape = '';
    saisie.boite = boite;
    saisie.surReussite = surReussite;
    return zone;
  }

  function surChiffre(chiffre) {
    const essai = saisie.tape + chiffre;
    const boite = saisie.boite;

    if (saisie.attendu.indexOf(essai) !== 0) {
      // Mauvais chiffre : petit tremblement, et on repart de zéro.
      saisie.tape = '';
      boite.textContent = '';
      O.rejouerAnimation(boite, 'secoue');
      Sons.erreur();
      return;
    }

    saisie.tape = essai;
    boite.textContent = essai;
    O.rejouerAnimation(boite, 'rebond');
    Sons.bonneLettre(Math.min(Number(essai), 9) - 1);

    if (essai === saisie.attendu) {
      boite.classList.remove('active');
      boite.classList.add('remplie');
      O.etincelles(boite);
      saisie.surReussite();
    }
  }

  // ---------------------------------------------------------------------------
  // Compter en touchant : chaque point ou objet touché s'allume
  // ---------------------------------------------------------------------------

  function rendreComptables(elements, avecNumero) {
    let compte = 0;
    elements.forEach(function (element) {
      element.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (element.classList.contains('compte')) return;
        compte++;
        marquerCompte(element, compte, avecNumero);
        Sons.bonneLettre(Math.min(compte, 9) - 1);
      });
    });
  }

  function marquerCompte(element, numero, avecNumero) {
    element.classList.add('compte');
    if (avecNumero) element.append(O.creer('span', 'numero', String(numero)));
    O.rejouerAnimation(element, 'rebond');
  }

  // ---------------------------------------------------------------------------
  // 1. Le dé
  // ---------------------------------------------------------------------------

  // Les points d'un vrai dé, dans une grille 3 × 3 (cases 0 à 8).
  const FACES = {
    1: [4],
    2: [2, 6],
    3: [2, 4, 6],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };

  /** Un dé montrant `valeur` points (1 à 6). */
  function creerDe(valeur) {
    const de = O.creer('div', 'de');
    for (let i = 0; i < 9; i++) {
      const place = O.creer('span', 'de-place');
      if (FACES[valeur].indexOf(i) !== -1) place.append(O.creer('span', 'point'));
      de.append(place);
    }
    return de;
  }

  /** Au-delà de 6, deux dés (chacun de 1 à 6) dont on additionne les points. */
  function repartirSurDes(nombre) {
    if (nombre <= 6) return [nombre];
    const premier = O.entier(nombre - 6, 6);
    return O.melanger([premier, nombre - premier]);
  }

  window.JEUX.push({
    id: 'de',
    univers: 'chiffres',
    nom: 'Le dé',
    clavier: true,

    illustration: function () {
      const zone = O.creer('span', 'illu-de');
      zone.append(creerDe(5));
      return zone;
    },

    tirer: function (n) {
      return O.piocher('de', UN_A_DIX, n).map(function (nombre) {
        return { nombre: nombre, des: repartirSurDes(nombre) };
      });
    },

    vignette: function (manche) {
      return vignetteNombre(String(manche.nombre), manche.nombre);
    },

    afficher: function (manche, plateau, api) {
      const zoneDes = O.creer('div', 'des' + (manche.des.length > 1 ? ' deux' : ''));
      zoneDes.setAttribute('aria-hidden', 'true');
      manche.des.forEach(function (valeur, i) {
        const de = creerDe(valeur);
        de.style.setProperty('--i', i);
        zoneDes.append(de);
      });
      rendreComptables(Array.from(zoneDes.querySelectorAll('.point')), false);

      plateau.append(zoneDes, creerSaisie(manche.nombre, api.gagne));
    },

    surChiffre: surChiffre,
  });

  // ---------------------------------------------------------------------------
  // 2. Dans l'ordre
  // ---------------------------------------------------------------------------

  window.JEUX.push({
    id: 'ordre',
    univers: 'chiffres',
    nom: 'Dans l\'ordre',
    clavier: false,

    illustration: function () {
      const zone = O.creer('span', 'illu-escalier');
      [1, 2, 3].forEach(function (nombre) {
        const tuile = O.creer('span', 'tuile-mini', String(nombre));
        tuile.style.setProperty('--teinte', couleurDe(nombre));
        zone.append(tuile);
      });
      return zone;
    },

    /**
     * Des suites de plus en plus longues au fil de la série :
     * 3 nombres, puis 4, 5… jusqu'à 10. La première commence à 1,
     * les suivantes n'importe où entre 1 et 10.
     */
    tirer: function (n) {
      const manches = [];
      for (let i = 0; i < n; i++) {
        const longueur = Math.min(10, 3 + i);
        const debut = i === 0 ? 1 : O.entier(1, 11 - longueur);
        manches.push({ debut: debut, longueur: longueur });
      }
      return manches;
    },

    vignette: function (manche) {
      const fin = manche.debut + manche.longueur - 1;
      return vignetteNombre(manche.debut + '…' + fin, fin);
    },

    afficher: function (manche, plateau, api) {
      const nombres = [];
      for (let i = 0; i < manche.longueur; i++) nombres.push(manche.debut + i);

      const lignes = O.creer('div', 'lignes rangees-nombres');
      lignes.style.setProperty('--n', nombres.length);
      const ligneCases = O.creer('div', 'ligne');
      const ligneReserve = O.creer('div', 'ligne reserve');

      const cases = nombres.map(function (nombre) {
        const kase = O.creer('div', 'case case-reponse a-deposer');
        kase.dataset.nombre = nombre;
        kase.style.setProperty('--teinte', couleurDe(nombre));
        ligneCases.append(kase);
        return kase;
      });

      const tuiles = O.melangerVraiment(nombres).map(function (nombre) {
        const tuile = O.creer('div', 'case tuile tuile-nombre', String(nombre));
        tuile.dataset.nombre = nombre;
        tuile.style.setProperty('--teinte', couleurDe(nombre));
        ligneReserve.append(tuile);
        return tuile;
      });

      // Une flèche sous les cases rappelle le sens : du plus petit au plus grand.
      const fleche = O.creer('div', 'fleche-ordre');
      fleche.setAttribute('aria-hidden', 'true');
      fleche.innerHTML = '<svg viewBox="0 0 100 12" preserveAspectRatio="none"><path class="trait" d="M2 6h94M88 1l7 5-7 5"/></svg>';

      lignes.append(ligneCases, fleche, ligneReserve);
      plateau.append(lignes);

      let posees = 0;
      Glisser.brancher({
        pieces: tuiles,
        cases: cases,
        accepte: function (tuile, kase) {
          return tuile.dataset.nombre === kase.dataset.nombre;
        },
        surPose: function (tuile, kase) {
          tuile.classList.add('utilisee');
          kase.textContent = kase.dataset.nombre;
          kase.classList.add('remplie', 'remplie-nombre');
          O.rejouerAnimation(kase, 'rebond');
          O.etincelles(kase);
          Sons.bonneLettre(Math.min(cases.indexOf(kase), 8));
          posees++;
          if (posees >= cases.length) api.gagne();
        },
        surRefus: function (tuile, kase) {
          O.rejouerAnimation(kase, 'secoue');
          Sons.erreur();
        },
      });
    },
  });

  // ---------------------------------------------------------------------------
  // 3. Compter
  // ---------------------------------------------------------------------------

  window.JEUX.push({
    id: 'compter',
    univers: 'chiffres',
    nom: 'Compter',
    clavier: true,

    illustration: function () {
      const zone = O.creer('span', 'illu-compter');
      for (let i = 0; i < 3; i++) {
        zone.append(O.creerImage({ image: 'pomme.png', emoji: '🍎' }, 'illu-objet', 'illu-objet carte-emoji'));
      }
      return zone;
    },

    tirer: function (n) {
      const nombres = O.piocher('compter', UN_A_DIX, n);
      const objets = O.piocher('objets', window.OBJETS, n);
      return nombres.map(function (nombre, i) {
        return { nombre: nombre, objet: objets[i % objets.length] };
      });
    },

    vignette: function (manche) {
      const v = vignetteNombre(String(manche.nombre), manche.nombre);
      v.classList.add('avec-image');
      v.prepend(O.creerImage(manche.objet, 'vignette-mini', 'vignette-mini vignette-emoji'));
      return v;
    },

    afficher: function (manche, plateau, api) {
      // Rangés comme sur une boîte à œufs : une rangée de 5, puis le reste.
      // On voit ainsi d'un coup d'œil « 5 et encore 2 ».
      const zone = O.creer('div', 'objets');
      zone.setAttribute('aria-hidden', 'true');
      const objets = [];
      let rangee = null;
      for (let i = 0; i < manche.nombre; i++) {
        if (i % 5 === 0) {
          rangee = O.creer('div', 'rangee-objets');
          zone.append(rangee);
        }
        const objet = O.creer('span', 'objet');
        objet.style.setProperty('--i', i);
        objet.append(O.creerImage(manche.objet, 'objet-img', 'objet-img objet-emoji'));
        rangee.append(objet);
        objets.push(objet);
      }
      rendreComptables(objets, true);

      plateau.append(zone, creerSaisie(manche.nombre, function () {
        api.gagne();
        // Pour finir, on recompte tous ensemble : 1, 2, 3…
        objets.forEach(function (objet, i) {
          api.plusTard(function () {
            objet.querySelectorAll('.numero').forEach(function (n) { n.remove(); });
            marquerCompte(objet, i + 1, true);
            Sons.bonneLettre(Math.min(i, 8));
          }, 1300 + i * 260);
        });
      }));
    },

    surChiffre: surChiffre,
  });
})();
