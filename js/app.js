/* =========================================================================
   app.js — Le déroulement du jeu
   -------------------------------------------------------------------------
   Accueil (choix du thème) → série de N mots → fin de série.
   Pour chaque mot : saisie lettre par lettre, retours visuels et sonores,
   puis célébration (confettis, lapin, bouton « Mot suivant »).
   ========================================================================= */

(function () {
  'use strict';

  // Passage automatique au mot suivant après la célébration (ms).
  const AUTO_SUIVANT_MS = 6000;
  // Le lapin surgit un peu après la dernière lettre (ms).
  const DELAI_LAPIN_MS = 400;
  // Entrée / Espace ne sont acceptés qu'après ce délai, pour qu'un enfant
  // qui tape encore ne passe pas la célébration sans la voir (ms).
  const DELAI_AVANT_TOUCHE_SUIVANT_MS = 1000;
  const DELAI_AVANT_ENTREE_FIN_MS = 2000;

  // Couleurs des cartes de thèmes, dans l'ordre.
  const COULEURS_CARTES = ['#ffc2d1', '#bdeedb', '#c7e1ff', '#ffe6a6', '#dccfff', '#ffd3b5'];
  // Couleurs des étincelles et des confettis.
  const COULEURS_FETE = ['#ffd166', '#ff8fab', '#7ed6b4', '#8ec5ff', '#b8a1ff', '#ffa970'];

  // Respecte le réglage système « réduire les animations ».
  const animationsReduites = window.matchMedia('(prefers-reduced-motion: reduce)');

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
    ecranJeu: $('ecran-jeu'),
    ecranFin: $('ecran-fin'),
    cartesThemes: $('cartes-themes'),
    etoiles: $('etoiles'),
    illustration: $('illustration'),
    lignes: $('lignes'),
    modele: $('ligne-modele'),
    reponse: $('ligne-reponse'),
    zoneSuivant: $('zone-suivant'),
    lapin: $('lapin'),
    confettis: $('confettis'),
    recap: $('recap'),
    boutonSuivant: $('btn-suivant'),
    boutonAccueil: $('btn-accueil'),
    boutonEncore: $('btn-encore'),
    boutonThemes: $('btn-themes'),
    boutonMuet: $('btn-muet'),
    boutonPleinEcran: $('btn-plein-ecran'),
    debug: $('debug'),
  };

  // --- État du jeu ---------------------------------------------------------
  const etat = {
    theme: null,         // thème en cours (ou THEME_HASARD)
    serie: [],           // mots de la série en cours
    indexMot: 0,         // mot en cours dans la série
    indexLettre: 0,      // case à remplir
    caseModele: [],      // éléments des cases du mot
    caseReponse: [],     // éléments des cases à remplir
    attendLettre: false, // le jeu attend-il une lettre ?
    enCelebration: false, // mot terminé, on attend « Mot suivant »
    celebrationDepuis: 0, // heure du début de la célébration
    enPause: false,      // panneau des réglages ouvert
    minuteries: [],      // enchaînements programmés (annulables)
    finDepuis: 0,        // heure d'affichage de l'écran de fin
    pioches: {},         // par thème : mots pas encore tirés (évite les redites)
  };

  // ---------------------------------------------------------------------------
  // Outils
  // ---------------------------------------------------------------------------

  /** Retire les accents et passe en majuscule : « é » → « E ». */
  function normaliser(caractere) {
    return caractere
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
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

  /** Nombre au hasard entre min et max. */
  function hasard(min, max) {
    return min + Math.random() * (max - min);
  }

  /** Crée un élément avec une classe CSS (et un texte facultatif). */
  function creer(balise, classe, texte) {
    const element = document.createElement(balise);
    if (classe) element.className = classe;
    if (texte !== undefined) element.textContent = texte;
    return element;
  }

  /** Programme une action, annulable par annulerMinuteries(). */
  function plusTard(action, delai) {
    etat.minuteries.push(setTimeout(action, delai));
  }

  function annulerMinuteries() {
    etat.minuteries.forEach(clearTimeout);
    etat.minuteries = [];
  }

  /**
   * Image d'un mot ou d'un thème, remplacée par l'emoji système si le
   * fichier est absent.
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

  /** Le mot en cours. */
  function motCourant() {
    return etat.serie[etat.indexMot];
  }

  // ---------------------------------------------------------------------------
  // Écrans
  // ---------------------------------------------------------------------------

  function montrerEcran(ecran) {
    [el.ecranAccueil, el.ecranJeu, el.ecranFin].forEach(function (e) {
      e.hidden = e !== ecran;
    });
    el.boutonAccueil.hidden = ecran === el.ecranAccueil;
  }

  /** Arrête tout ce qui est en cours (saisie, célébration, minuteries). */
  function arreterJeu() {
    etat.attendLettre = false;
    etat.enCelebration = false;
    Clavier.desactiver();
    annulerMinuteries();
    cacherLapin();
    el.zoneSuivant.classList.remove('visible');
    el.confettis.replaceChildren();
  }

  function allerAccueil() {
    arreterJeu();
    montrerEcran(el.ecranAccueil);
  }

  // ---------------------------------------------------------------------------
  // Accueil : les cartes de thèmes
  // ---------------------------------------------------------------------------

  function construireAccueil() {
    const themes = window.THEMES.concat([THEME_HASARD]);

    themes.forEach(function (theme, i) {
      const carte = creer('button', 'carte-theme');
      carte.type = 'button';
      carte.style.setProperty('--teinte', COULEURS_CARTES[i % COULEURS_CARTES.length]);
      carte.style.setProperty('--i', i); // décalage de l'animation d'apparition

      const zoneImage = creer('span', 'carte-image');
      if (theme === THEME_HASARD) {
        // « Au hasard » : une mosaïque des images des autres thèmes.
        carte.classList.add('carte-hasard');
        window.THEMES.slice(0, 4).forEach(function (t) {
          zoneImage.append(creerImage(t, 'carte-mini', 'carte-mini carte-emoji'));
        });
      } else {
        zoneImage.append(creerImage(theme, 'carte-img', 'carte-img carte-emoji'));
      }

      carte.append(zoneImage, creer('span', 'carte-nom', theme.nom));
      carte.addEventListener('click', function () {
        carte.blur();
        commencerSerie(theme);
      });
      el.cartesThemes.append(carte);
    });
  }

  // ---------------------------------------------------------------------------
  // Séries
  // ---------------------------------------------------------------------------

  /**
   * Tire N mots du thème, sans répétition dans la série.
   * Les mots déjà vus sont mis de côté : on fait le tour de tous les mots
   * du thème avant de les revoir (série après série).
   */
  function tirerSerie(theme, n) {
    let pioche = etat.pioches[theme.id] || [];
    const serie = [];
    while (serie.length < n) {
      if (pioche.length === 0) {
        pioche = melanger(theme.mots).filter(function (m) {
          return serie.indexOf(m) === -1;
        });
        if (pioche.length === 0) break; // thème plus petit que la série
      }
      serie.push(pioche.shift());
    }
    etat.pioches[theme.id] = pioche;
    return serie;
  }

  function commencerSerie(theme) {
    Sons.debloquer(); // le navigateur autorise le son après ce clic
    arreterJeu();
    etat.theme = theme;
    etat.serie = tirerSerie(theme, Reglages.valeurs.motsParSerie);
    etat.indexMot = 0;
    construireEtoiles();
    montrerEcran(el.ecranJeu);
    afficherMot(motCourant());
  }

  /** Une étoile par mot de la série. */
  function construireEtoiles() {
    el.etoiles.replaceChildren();
    etat.serie.forEach(function () {
      el.etoiles.append(creerEtoile('etoile-progres'));
    });
  }

  function actualiserEtoiles() {
    Array.from(el.etoiles.children).forEach(function (etoile, i) {
      etoile.classList.toggle('faite', i < etat.indexMot);
      etoile.classList.toggle('en-cours', i === etat.indexMot);
    });
  }

  // ---------------------------------------------------------------------------
  // Affichage d'un mot
  // ---------------------------------------------------------------------------

  /** Construit l'image et les deux rangées de cases (le mot, puis les vides). */
  function afficherMot(mot) {
    const lettres = Array.from(mot.mot);

    el.illustration.replaceChildren(creerImage(mot, 'illustration-image', 'illustration-emoji'));
    rejouerAnimation(el.illustration, 'apparait');

    el.modele.replaceChildren();
    el.reponse.replaceChildren();
    etat.caseModele = [];
    etat.caseReponse = [];

    lettres.forEach(function (lettre) {
      const caseModele = creer('div', 'case case-modele', lettre);
      const caseReponse = creer('div', 'case case-reponse');
      el.modele.append(caseModele);
      el.reponse.append(caseReponse);
      etat.caseModele.push(caseModele);
      etat.caseReponse.push(caseReponse);
    });

    // Le CSS calcule la taille des cases à partir du nombre de lettres,
    // pour que le mot tienne toujours sur une ligne.
    el.lignes.style.setProperty('--n', lettres.length);
    el.lignes.classList.remove('gagne');

    etat.indexLettre = 0;
    marquerCaseActive();
    actualiserEtoiles();

    etat.attendLettre = true;
    if (!etat.enPause) Clavier.activer();
  }

  /** Met en évidence la case à remplir et la lettre à taper. */
  function marquerCaseActive() {
    etat.caseReponse.forEach(function (c, i) {
      c.classList.toggle('active', i === etat.indexLettre);
    });
    etat.caseModele.forEach(function (c, i) {
      c.classList.toggle('cible', i === etat.indexLettre);
    });
  }

  // ---------------------------------------------------------------------------
  // Saisie
  // ---------------------------------------------------------------------------

  /** Appelée par clavier.js à chaque lettre acceptée. */
  function surLettre(lettre) {
    if (!etat.attendLettre) return;
    const attendue = motCourant().mot[etat.indexLettre];
    if (attendue === undefined) return;

    if (normaliser(lettre) === normaliser(attendue)) {
      bonneLettre(attendue);
    } else {
      mauvaiseLettre();
    }
  }

  function bonneLettre(lettre) {
    const position = etat.indexLettre;
    const caseReponse = etat.caseReponse[position];
    const caseModele = etat.caseModele[position];

    // On écrit la lettre du mot (avec son éventuel accent).
    caseReponse.textContent = lettre;
    caseReponse.classList.add('remplie');
    caseModele.classList.add('trouvee');
    rejouerAnimation(caseReponse, 'rebond');
    etincelles(caseReponse);
    Sons.bonneLettre(position);

    etat.indexLettre++;
    if (etat.indexLettre >= etat.caseReponse.length) {
      motTermine();
    } else {
      marquerCaseActive();
    }
  }

  function mauvaiseLettre() {
    // Aucune pénalité : un petit tremblement doux, un son gentil,
    // et la lettre ne s'écrit pas.
    rejouerAnimation(etat.caseReponse[etat.indexLettre], 'secoue');
    Sons.erreur();
  }

  // ---------------------------------------------------------------------------
  // Effets visuels
  // ---------------------------------------------------------------------------

  /** Petites étincelles qui jaillissent d'une case. */
  function etincelles(caseCible) {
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
      caseCible.append(point);
    }
  }

  /** Pluie de confettis (et de quelques étoiles) sur tout l'écran. */
  function confettis() {
    if (animationsReduites.matches) return;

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
      el.confettis.append(morceau);
    }
  }

  // ---------------------------------------------------------------------------
  // Le lapin
  // ---------------------------------------------------------------------------

  function montrerLapin() {
    el.lapin.hidden = false;
    // On relance toutes ses animations (apparition, sourire, oreilles…).
    el.lapin.classList.remove('visible');
    void el.lapin.offsetWidth;
    el.lapin.classList.add('visible');
    Sons.boing();
  }

  function cacherLapin() {
    el.lapin.classList.remove('visible');
    el.lapin.hidden = true;
  }

  // ---------------------------------------------------------------------------
  // Fin de mot : célébration, puis mot suivant
  // ---------------------------------------------------------------------------

  function motTermine() {
    etat.attendLettre = false;
    Clavier.desactiver();
    marquerCaseActive(); // plus aucune case active
    el.lignes.classList.add('gagne');

    // L'étoile du mot se remplit.
    const etoile = el.etoiles.children[etat.indexMot];
    if (etoile) {
      etoile.classList.remove('en-cours');
      etoile.classList.add('faite');
      rejouerAnimation(etoile, 'gagnee');
    }

    plusTard(Sons.victoire, 250);
    plusTard(confettis, 250);
    plusTard(montrerLapin, DELAI_LAPIN_MS);

    // Le bouton « Mot suivant » apparaît ; son anneau se remplit jusqu'au
    // passage automatique.
    etat.enCelebration = true;
    etat.celebrationDepuis = performance.now();
    el.zoneSuivant.style.setProperty('--auto', AUTO_SUIVANT_MS + 'ms');
    el.zoneSuivant.classList.remove('visible');
    void el.zoneSuivant.offsetWidth;
    el.zoneSuivant.classList.add('visible');
    plusTard(motSuivant, AUTO_SUIVANT_MS);
  }

  function motSuivant() {
    if (!etat.enCelebration) return;
    etat.enCelebration = false;
    annulerMinuteries();
    cacherLapin();
    el.zoneSuivant.classList.remove('visible');

    etat.indexMot++;
    if (etat.indexMot >= etat.serie.length) {
      finDeSerie();
    } else {
      afficherMot(motCourant());
    }
  }

  function finDeSerie() {
    arreterJeu();

    // Récapitulatif : les images des mots écrits, qui apparaissent une à une.
    el.recap.replaceChildren();
    etat.serie.forEach(function (mot, i) {
      const vignette = creer('span', 'vignette');
      vignette.style.setProperty('--i', i);
      vignette.append(creerImage(mot, 'vignette-img', 'vignette-img vignette-emoji'));
      el.recap.append(vignette);
    });

    montrerEcran(el.ecranFin);
    etat.finDepuis = performance.now();

    Sons.victoire();
    confettis();
    plusTard(montrerLapin, 500);
  }

  // ---------------------------------------------------------------------------
  // Boutons et touches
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
    surClic(el.boutonSuivant, motSuivant);
    surClic(el.boutonAccueil, allerAccueil);
    surClic(el.boutonThemes, allerAccueil);
    surClic(el.boutonEncore, function () {
      commencerSerie(etat.theme);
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

    // Entrée / Espace : « Mot suivant » pendant la célébration,
    // « Encore » sur l'écran de fin (après un petit délai à chaque fois).
    window.addEventListener('keydown', function (e) {
      if (etat.enPause || e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
      const maintenant = performance.now();

      if (etat.enCelebration) {
        e.preventDefault();
        if (maintenant - etat.celebrationDepuis > DELAI_AVANT_TOUCHE_SUIVANT_MS) motSuivant();
      } else if (!el.ecranFin.hidden) {
        e.preventDefault();
        if (maintenant - etat.finDepuis > DELAI_AVANT_ENTREE_FIN_MS) commencerSerie(etat.theme);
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
      },
      surFermeture: function () {
        etat.enPause = false;
        if (etat.attendLettre) Clavier.activer();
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
  construireAccueil();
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
