/* =========================================================================
   jeux-mots.js — Les jeux de Jolis mots
   -------------------------------------------------------------------------
   1. « Taper les lettres » : recopier le mot au clavier, lettre par lettre.
   2. « Déplacer les lettres » : les lettres du mot sont mélangées ; on les
      fait glisser (souris ou doigt) dans les cases pour reconstituer le mot.

   Les mots viennent de js/words.js. L'affichage MAJUSCULES / minuscules
   suit le réglage « Lettres » (c'est le CSS qui transforme).
   Le fonctionnement commun (séries, étoiles, lapin…) est dans app.js.
   ========================================================================= */

(function () {
  'use strict';

  const O = window.Outils;
  window.JEUX = window.JEUX || [];

  /** Tire les mots de la série dans le thème choisi. */
  function tirerMots(n, theme) {
    return O.piocher('mots-' + theme.id, theme.mots, n);
  }

  /** Vignette de fin de série : l'image du mot. */
  function vignetteMot(mot) {
    return O.creerImage(mot, 'vignette-img', 'vignette-img vignette-emoji');
  }

  /** L'image du mot, avec son animation d'apparition. */
  function creerIllustration(mot) {
    const illustration = O.creer('div', 'illustration apparait');
    illustration.setAttribute('aria-hidden', 'true');
    illustration.append(O.creerImage(mot, 'illustration-image', 'illustration-emoji'));
    return illustration;
  }

  /** Le conteneur des rangées de cases ; le CSS les dimensionne d'après --n. */
  function creerLignes(n, classe) {
    const lignes = O.creer('div', 'lignes' + (classe ? ' ' + classe : ''));
    lignes.style.setProperty('--n', n);
    return lignes;
  }

  // ---------------------------------------------------------------------------
  // 1. Taper les lettres
  // ---------------------------------------------------------------------------

  const taper = {
    mot: null,
    index: 0,         // case à remplir
    caseModele: [],
    caseReponse: [],
    api: null,
  };

  function marquerCaseActive() {
    taper.caseReponse.forEach(function (c, i) {
      c.classList.toggle('active', i === taper.index);
    });
    taper.caseModele.forEach(function (c, i) {
      c.classList.toggle('cible', i === taper.index);
    });
  }

  window.JEUX.push({
    id: 'taper',
    univers: 'mots',
    nom: 'Taper les lettres',
    avecTheme: true,
    clavier: true,

    illustration: function () {
      // Deux touches de clavier.
      const zone = O.creer('span', 'illu-touches casse');
      zone.append(O.creer('span', 'touche', 'A'), O.creer('span', 'touche', 'B'));
      return zone;
    },

    tirer: tirerMots,
    vignette: vignetteMot,

    afficher: function (mot, plateau, api) {
      const lettres = Array.from(mot.mot);
      const lignes = creerLignes(lettres.length);
      const ligneModele = O.creer('div', 'ligne');
      const ligneReponse = O.creer('div', 'ligne');
      ligneReponse.setAttribute('aria-live', 'polite');

      taper.mot = mot;
      taper.index = 0;
      taper.api = api;
      taper.caseModele = [];
      taper.caseReponse = [];

      lettres.forEach(function (lettre) {
        const caseModele = O.creer('div', 'case case-modele', lettre);
        const caseReponse = O.creer('div', 'case case-reponse');
        ligneModele.append(caseModele);
        ligneReponse.append(caseReponse);
        taper.caseModele.push(caseModele);
        taper.caseReponse.push(caseReponse);
      });

      lignes.append(ligneModele, ligneReponse);
      plateau.append(creerIllustration(mot), lignes);
      marquerCaseActive();
    },

    surLettre: function (lettre) {
      const attendue = taper.mot.mot[taper.index];
      if (attendue === undefined) return;
      const caseReponse = taper.caseReponse[taper.index];

      if (O.normaliser(lettre) !== O.normaliser(attendue)) {
        // Aucune pénalité : un petit tremblement doux, un son gentil,
        // et la lettre ne s'écrit pas.
        O.rejouerAnimation(caseReponse, 'secoue');
        Sons.erreur();
        return;
      }

      // On écrit la lettre du mot (avec son éventuel accent).
      caseReponse.textContent = attendue;
      caseReponse.classList.add('remplie');
      taper.caseModele[taper.index].classList.add('trouvee');
      O.rejouerAnimation(caseReponse, 'rebond');
      O.etincelles(caseReponse);
      Sons.bonneLettre(taper.index);

      taper.index++;
      marquerCaseActive(); // à la fin du mot : plus aucune case active
      if (taper.index >= taper.caseReponse.length) taper.api.gagne();
    },
  });

  // ---------------------------------------------------------------------------
  // 2. Déplacer les lettres
  // ---------------------------------------------------------------------------

  window.JEUX.push({
    id: 'glisser',
    univers: 'mots',
    nom: 'Déplacer les lettres',
    avecTheme: true,
    clavier: false,

    illustration: function () {
      // Trois tuiles en vrac et une petite main qui en attrape une.
      const zone = O.creer('span', 'illu-tuiles casse');
      ['B', 'A', 'C'].forEach(function (l) {
        zone.append(O.creer('span', 'tuile-mini', l));
      });
      zone.insertAdjacentHTML('beforeend',
        '<svg class="illu-main" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11V4.5a1.5 1.5 0 0 1 3 0V10h.5V8.5a1.5 1.5 0 0 1 3 0V10h.5v-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-4.6-2.2l-2.9-3.6a1.5 1.5 0 0 1 2.2-2L9 15z"/></svg>');
      return zone;
    },

    tirer: tirerMots,
    vignette: vignetteMot,

    afficher: function (mot, plateau, api) {
      const lettres = Array.from(mot.mot);
      const lignes = creerLignes(lettres.length, 'trois-rangees');
      const ligneModele = O.creer('div', 'ligne');
      const ligneReponse = O.creer('div', 'ligne');
      const ligneReserve = O.creer('div', 'ligne reserve');

      const caseModele = [];
      const caseReponse = [];
      lettres.forEach(function (lettre) {
        const modele = O.creer('div', 'case case-modele', lettre);
        const kase = O.creer('div', 'case case-reponse a-deposer');
        kase.dataset.lettre = lettre;
        ligneModele.append(modele);
        ligneReponse.append(kase);
        caseModele.push(modele);
        caseReponse.push(kase);
      });

      // Les tuiles, mélangées (jamais déjà dans le bon ordre).
      const melange = O.melangerVraiment(lettres, function (a, b) {
        return O.normaliser(a) === O.normaliser(b);
      });
      const tuiles = melange.map(function (lettre) {
        const tuile = O.creer('div', 'case tuile', lettre);
        tuile.dataset.lettre = lettre;
        ligneReserve.append(tuile);
        return tuile;
      });

      lignes.append(ligneModele, ligneReponse, ligneReserve);
      plateau.append(creerIllustration(mot), lignes);

      let posees = 0;
      Glisser.brancher({
        pieces: tuiles,
        cases: caseReponse,
        accepte: function (tuile, kase) {
          return O.normaliser(tuile.dataset.lettre) === O.normaliser(kase.dataset.lettre);
        },
        surPose: function (tuile, kase) {
          tuile.classList.add('utilisee');
          kase.textContent = kase.dataset.lettre; // la lettre du mot (avec son accent)
          kase.classList.add('remplie');
          caseModele[caseReponse.indexOf(kase)].classList.add('trouvee');
          O.rejouerAnimation(kase, 'rebond');
          O.etincelles(kase);
          Sons.bonneLettre(posees);
          posees++;
          if (posees >= caseReponse.length) api.gagne();
        },
        surRefus: function (tuile, kase) {
          O.rejouerAnimation(kase, 'secoue');
          Sons.erreur();
        },
      });
    },
  });
})();
