/* =========================================================================
   app.js — Le déroulement général
   -------------------------------------------------------------------------
   Accueil (Jolis mots / Jolis chiffres) → choix du jeu (→ choix du thème
   pour les mots) → série de N manches → fin de série.

   Les jeux eux-mêmes sont dans js/jeux-mots.js et js/jeux-chiffres.js.
   Chacun s'inscrit dans window.JEUX avec :
     id, univers ('mots' ou 'chiffres'), nom
     illustration()          → élément affiché sur sa carte
     avecTheme               → true s'il faut d'abord choisir un thème de mots
     clavier                 → true si le jeu se joue au clavier
     tirer(n, theme)         → les n manches de la série
     afficher(manche, plateau, api) → construit la manche dans le plateau ;
                               appelle api.gagne() quand elle est réussie
     surLettre(l) / surChiffre(c)   → touches tapées (jeux au clavier)
     vignette(manche)        → élément du récapitulatif de fin de série
   ========================================================================= */

(function () {
  'use strict';

  const O = window.Outils;

  // La mascotte surgit un peu après la réussite (ms).
  const DELAI_MASCOTTE_MS = 400;

  // Couleurs des cartes, dans l'ordre.
  const COULEURS_CARTES = ['#ffc2d1', '#bdeedb', '#c7e1ff', '#ffe6a6', '#dccfff', '#ffd3b5'];

  // Le thème spécial « Au hasard » : tous les mots de tous les thèmes.
  const THEME_HASARD = {
    id: 'hasard',
    nom: 'Au hasard',
    mots: window.THEMES.flatMap(function (t) { return t.mots; }),
  };

  // --- Éléments de la page -------------------------------------------------
  function $(id) { return document.getElementById(id); }
  const el = {
    ecranAccueil: $('ecran-accueil'),
    ecranJeuxMots: $('ecran-jeux-mots'),
    ecranThemes: $('ecran-themes'),
    ecranJeuxChiffres: $('ecran-jeux-chiffres'),
    ecranJeu: $('ecran-jeu'),
    ecranFin: $('ecran-fin'),
    carteMots: $('carte-mots'),
    carteChiffres: $('carte-chiffres'),
    cartesJeuxMots: $('cartes-jeux-mots'),
    cartesThemes: $('cartes-themes'),
    cartesJeuxChiffres: $('cartes-jeux-chiffres'),
    etoiles: $('etoiles'),
    plateau: $('plateau'),
    zoneSuivant: $('zone-suivant'),
    mascotte: $('mascotte'),
    recap: $('recap'),
    boutonSuivant: $('btn-suivant'),
    boutonAccueil: $('btn-accueil'),
    boutonEncore: $('btn-encore'),
    boutonThemes: $('btn-themes'),
    boutonMuet: $('btn-muet'),
    boutonPleinEcran: $('btn-plein-ecran'),
    debug: $('debug'),
  };

  const ECRANS = [el.ecranAccueil, el.ecranJeuxMots, el.ecranThemes, el.ecranJeuxChiffres, el.ecranJeu, el.ecranFin];

  // --- État ------------------------------------------------------------------
  const etat = {
    ecran: el.ecranAccueil,
    jeu: null,           // jeu en cours (ou choisi, en attente du thème)
    theme: null,         // thème de mots en cours (jeux avec thème)
    serie: [],           // manches de la série en cours
    index: 0,            // manche en cours dans la série
    enJeu: false,        // une manche attend-elle l'enfant ?
    enCelebration: false, // manche réussie, on attend « Suivant »
    enPause: false,      // panneau des réglages ouvert
    minuteries: [],      // effets programmés (annulables)
  };

  function jeuxDe(univers) {
    return window.JEUX.filter(function (j) { return j.univers === univers; });
  }

  // ---------------------------------------------------------------------------
  // Minuteries (annulées dès qu'on change de manche ou d'écran)
  // ---------------------------------------------------------------------------

  function plusTard(action, delai) {
    etat.minuteries.push(setTimeout(action, delai));
  }

  function annulerMinuteries() {
    etat.minuteries.forEach(clearTimeout);
    etat.minuteries = [];
  }

  // ---------------------------------------------------------------------------
  // Écrans et navigation
  // ---------------------------------------------------------------------------

  function montrerEcran(ecran) {
    etat.ecran = ecran;
    ECRANS.forEach(function (e) {
      e.hidden = e !== ecran;
    });
    el.boutonAccueil.hidden = ecran === el.ecranAccueil;
    el.ecranJeu.dataset.jeu = etat.jeu ? etat.jeu.id : '';
  }

  /** Arrête tout ce qui est en cours (saisie, célébration, minuteries). */
  function arreterJeu() {
    etat.enJeu = false;
    etat.enCelebration = false;
    Clavier.desactiver();
    Glisser.annuler();
    annulerMinuteries();
    cacherMascotte();
    el.zoneSuivant.classList.remove('visible');
    O.effacerConfettis();
  }

  function allerAccueil() {
    arreterJeu();
    montrerEcran(el.ecranAccueil);
  }

  function allerJeuxMots() {
    arreterJeu();
    montrerEcran(el.ecranJeuxMots);
  }

  function allerThemes(jeu) {
    arreterJeu();
    etat.jeu = jeu;
    montrerEcran(el.ecranThemes);
  }

  function allerJeuxChiffres() {
    arreterJeu();
    montrerEcran(el.ecranJeuxChiffres);
  }

  /** Le menu d'où l'on vient pour le jeu en cours. */
  function allerChoix() {
    if (etat.jeu && etat.jeu.univers === 'mots') allerThemes(etat.jeu);
    else allerJeuxChiffres();
  }

  /** Bouton « maison » : remonte d'un cran. */
  function retour() {
    switch (etat.ecran) {
      case el.ecranJeu:
      case el.ecranFin: allerChoix(); break;
      case el.ecranThemes: allerJeuxMots(); break;
      default: allerAccueil();
    }
  }

  // ---------------------------------------------------------------------------
  // Les cartes des menus
  // ---------------------------------------------------------------------------

  /** Une carte : une pastille colorée avec une illustration, et un nom. */
  function creerCarte(nom, illustration, i, action) {
    const carte = O.creer('button', 'carte-theme');
    carte.type = 'button';
    carte.style.setProperty('--teinte', COULEURS_CARTES[i % COULEURS_CARTES.length]);
    carte.style.setProperty('--i', i); // décalage de l'animation d'apparition

    const zoneImage = O.creer('span', 'carte-image');
    zoneImage.append(illustration);
    carte.append(zoneImage, O.creer('span', 'carte-nom', nom));
    carte.addEventListener('click', function () {
      carte.blur();
      Sons.debloquer(); // le navigateur autorise le son après ce clic
      action();
    });
    return carte;
  }

  function construireMenus() {
    // Accueil : le lapin et le chat sont copiés sur leurs cartes.
    el.carteMots.querySelector('.carte-univers-image')
      .append(el.mascotte.querySelector('.lapin').cloneNode(true));
    el.carteChiffres.querySelector('.carte-univers-image')
      .append(el.mascotte.querySelector('.chat').cloneNode(true));
    [el.carteMots, el.carteChiffres].forEach(function (carte) {
      carte.addEventListener('click', function () {
        carte.blur();
        Sons.debloquer();
        if (carte === el.carteMots) allerJeuxMots();
        else allerJeuxChiffres();
      });
    });

    // Jeux de mots → puis choix du thème.
    jeuxDe('mots').forEach(function (jeu, i) {
      el.cartesJeuxMots.append(creerCarte(jeu.nom, jeu.illustration(), i, function () {
        allerThemes(jeu);
      }));
    });

    // Thèmes (pour le jeu de mots choisi).
    window.THEMES.concat([THEME_HASARD]).forEach(function (theme, i) {
      let illustration;
      if (theme === THEME_HASARD) {
        // « Au hasard » : une mosaïque des images des autres thèmes.
        illustration = O.creer('span', 'mosaique');
        window.THEMES.slice(0, 4).forEach(function (t) {
          illustration.append(O.creerImage(t, 'carte-mini', 'carte-mini carte-emoji'));
        });
      } else {
        illustration = O.creerImage(theme, 'carte-img', 'carte-img carte-emoji');
      }
      const carte = creerCarte(theme.nom, illustration, i, function () {
        commencerSerie(etat.jeu, theme);
      });
      if (theme === THEME_HASARD) carte.classList.add('carte-hasard');
      el.cartesThemes.append(carte);
    });

    // Jeux de chiffres : on joue tout de suite.
    jeuxDe('chiffres').forEach(function (jeu, i) {
      el.cartesJeuxChiffres.append(creerCarte(jeu.nom, jeu.illustration(), i + 2, function () {
        commencerSerie(jeu, null);
      }));
    });
  }

  // ---------------------------------------------------------------------------
  // Séries
  // ---------------------------------------------------------------------------

  function commencerSerie(jeu, theme) {
    Sons.debloquer();
    arreterJeu();
    etat.jeu = jeu;
    etat.theme = theme;
    etat.serie = jeu.tirer(Reglages.valeurs.motsParSerie, theme);
    etat.index = 0;
    el.mascotte.dataset.animal = jeu.univers === 'chiffres' ? 'chat' : 'lapin';
    construireEtoiles();
    montrerEcran(el.ecranJeu);
    afficherManche();
  }

  /** Une étoile par manche de la série. */
  function construireEtoiles() {
    el.etoiles.replaceChildren();
    etat.serie.forEach(function () {
      el.etoiles.append(O.creerEtoile('etoile-progres'));
    });
  }

  function actualiserEtoiles() {
    Array.from(el.etoiles.children).forEach(function (etoile, i) {
      etoile.classList.toggle('faite', i < etat.index);
      etoile.classList.toggle('en-cours', i === etat.index);
    });
  }

  // Ce que l'app offre au jeu pendant une manche.
  const api = {
    gagne: mancheReussie,
    plusTard: plusTard,
  };

  function afficherManche() {
    el.plateau.replaceChildren();
    el.plateau.classList.remove('gagne');
    etat.jeu.afficher(etat.serie[etat.index], el.plateau, api);
    actualiserEtoiles();
    etat.enJeu = true;
    if (etat.jeu.clavier && !etat.enPause) Clavier.activer();
  }

  // ---------------------------------------------------------------------------
  // La mascotte (lapin ou chat)
  // ---------------------------------------------------------------------------

  function montrerMascotte() {
    el.mascotte.hidden = false;
    // On relance toutes ses animations (apparition, sourire, oreilles…).
    el.mascotte.classList.remove('visible');
    void el.mascotte.offsetWidth;
    el.mascotte.classList.add('visible');
    if (el.mascotte.dataset.animal === 'chat') Sons.miaou();
    else Sons.boing();
  }

  function cacherMascotte() {
    el.mascotte.classList.remove('visible');
    el.mascotte.hidden = true;
  }

  // ---------------------------------------------------------------------------
  // Fin de manche : célébration, puis manche suivante
  // ---------------------------------------------------------------------------

  function mancheReussie() {
    if (!etat.enJeu) return;
    etat.enJeu = false;
    Clavier.desactiver();
    el.plateau.classList.add('gagne');

    // L'étoile de la manche se remplit.
    const etoile = el.etoiles.children[etat.index];
    if (etoile) {
      etoile.classList.remove('en-cours');
      etoile.classList.add('faite');
      O.rejouerAnimation(etoile, 'gagnee');
    }

    plusTard(Sons.victoire, 250);
    plusTard(O.confettis, 250);
    plusTard(montrerMascotte, DELAI_MASCOTTE_MS);

    // Le bouton « Suivant » apparaît. Pas de passage automatique :
    // on attend le clic de l'adulte.
    etat.enCelebration = true;
    el.zoneSuivant.classList.remove('visible');
    void el.zoneSuivant.offsetWidth;
    el.zoneSuivant.classList.add('visible');
  }

  function mancheSuivante() {
    if (!etat.enCelebration) return;
    etat.enCelebration = false;
    annulerMinuteries();
    cacherMascotte();
    el.zoneSuivant.classList.remove('visible');

    etat.index++;
    if (etat.index >= etat.serie.length) {
      finDeSerie();
    } else {
      afficherManche();
    }
  }

  function finDeSerie() {
    arreterJeu();

    // Récapitulatif : ce qui a été réussi, qui apparaît une vignette à la fois.
    el.recap.replaceChildren();
    etat.serie.forEach(function (manche, i) {
      const vignette = O.creer('span', 'vignette');
      vignette.style.setProperty('--i', i);
      vignette.append(etat.jeu.vignette(manche));
      el.recap.append(vignette);
    });

    montrerEcran(el.ecranFin);

    Sons.victoire();
    O.confettis();
    plusTard(montrerMascotte, 500);
  }

  // ---------------------------------------------------------------------------
  // Clavier
  // ---------------------------------------------------------------------------

  function surLettre(lettre) {
    if (etat.enJeu && etat.jeu.surLettre) etat.jeu.surLettre(lettre);
  }

  function surChiffre(chiffre) {
    if (etat.enJeu && etat.jeu.surChiffre) etat.jeu.surChiffre(chiffre);
  }

  // ---------------------------------------------------------------------------
  // Boutons
  // ---------------------------------------------------------------------------

  /** Branche un clic et retire le focus ensuite (sinon Espace/Entrée le
      redéclencheraient). */
  function surClic(bouton, action) {
    bouton.addEventListener('click', function () {
      action();
      bouton.blur();
    });
  }

  function installerBoutons() {
    surClic(el.boutonSuivant, mancheSuivante);
    surClic(el.boutonAccueil, retour);
    surClic(el.boutonThemes, allerChoix);
    surClic(el.boutonEncore, function () {
      commencerSerie(etat.jeu, etat.theme);
    });

    surClic(el.boutonMuet, function () {
      Reglages.modifier('son', !Reglages.valeurs.son);
      Sons.debloquer();
    });

    // Plein écran (masqué si le navigateur ne le permet pas, ex. iPhone).
    if (!document.fullscreenEnabled) {
      el.boutonPleinEcran.hidden = true;
    }
    surClic(el.boutonPleinEcran, basculerPleinEcran);

    // Pas de raccourci clavier pour enchaîner : l'enfant qui tape au hasard
    // ne doit pas sauter la célébration ni relancer une série. Mais on
    // empêche Espace / Entrée de déclencher le navigateur pendant le jeu.
    window.addEventListener('keydown', function (e) {
      if (etat.ecran === el.ecranJeu || etat.ecran === el.ecranFin) {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'Backspace') e.preventDefault();
      }
    });
  }

  /** Met à jour le libellé du bouton « couper le son » (l'icône suit le CSS). */
  function actualiserBoutonMuet() {
    const muet = !Reglages.valeurs.son;
    el.boutonMuet.setAttribute('aria-pressed', String(muet));
    el.boutonMuet.setAttribute('aria-label', muet ? 'Remettre le son' : 'Couper le son');
  }

  function basculerPleinEcran() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(function () {
        // Chrome / Edge : en plein écran, la page peut capturer plus de
        // raccourcis clavier. Il faut alors MAINTENIR Échap pour sortir.
        if (navigator.keyboard && navigator.keyboard.lock) {
          navigator.keyboard.lock().catch(function () {});
        }
      }).catch(function () {});
    } else {
      document.exitFullscreen().catch(function () {});
    }
  }

  // ---------------------------------------------------------------------------
  // Réglages : la saisie se met en pause tant que le panneau est ouvert.
  // ---------------------------------------------------------------------------

  function installerReglages() {
    Reglages.installerInterface({
      surOuverture: function () {
        etat.enPause = true;
        Clavier.desactiver();
        Glisser.annuler();
      },
      surFermeture: function () {
        etat.enPause = false;
        if (etat.enJeu && etat.jeu.clavier) Clavier.activer();
      },
    });
    Reglages.surChangement(function (cle) {
      if (cle === 'son') actualiserBoutonMuet();
    });
    actualiserBoutonMuet();
  }

  // ---------------------------------------------------------------------------
  // Panneau de débogage : ajouter ?debug à l'adresse pour l'afficher.
  // Montre les touches enfoncées et l'état du verrou.
  // ---------------------------------------------------------------------------

  function installerDebug() {
    if (!new URLSearchParams(location.search).has('debug')) return;
    el.debug.hidden = false;
    Clavier.surChangement(function () {
      const e = Clavier.etat();
      el.debug.textContent =
        'actif : ' + (e.actif ? 'oui' : 'non') +
        ' · verrou : ' + (e.verrouille ? 'FERMÉ' : 'ouvert') +
        ' · touches : ' + (e.touches.join(', ') || '—');
    });
  }

  // ---------------------------------------------------------------------------
  // Démarrage
  // ---------------------------------------------------------------------------

  Clavier.installer();
  Clavier.surLettre(surLettre);
  Clavier.surChiffre(surChiffre);
  construireMenus();
  installerBoutons();
  installerReglages();
  installerDebug();
  montrerEcran(el.ecranAccueil);

  // Mode hors ligne (voir sw.js). Uniquement à travers un serveur :
  // en ouvrant index.html directement (file://), ce n'est pas possible.
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
