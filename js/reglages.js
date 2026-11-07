/* =========================================================================
   reglages.js — Réglages parent, mémorisés dans le navigateur (localStorage)
   -------------------------------------------------------------------------
   Le panneau s'ouvre par un APPUI LONG de 2 secondes sur l'engrenage,
   pour que l'enfant ne le déclenche pas par hasard.

   Utilisation :
     Reglages.valeurs.son              // lire un réglage
     Reglages.modifier('son', false)   // changer un réglage (et l'enregistrer)
     Reglages.surChangement(function (cle, valeur) { ... });
   ========================================================================= */

(function () {
  'use strict';

  const CLE_STOCKAGE = 'jolis-mots.reglages';
  const DUREE_APPUI_LONG_MS = 2000;

  // Valeurs par défaut (aussi la liste des réglages connus).
  const DEFAUTS = {
    theme: 'doux',          // fond : 'clair', 'doux' ou 'nuit'
    casse: 'majuscules',    // 'majuscules' ou 'minuscules'
    son: true,              // effets sonores (aussi le bouton « couper le son »)
    motsParSerie: 5,        // nombre de mots dans une série
  };

  const valeurs = Object.assign({}, DEFAUTS, lire());
  const ecouteurs = [];

  /** Lit les réglages enregistrés (ou rien si indisponible). */
  function lire() {
    try {
      const texte = localStorage.getItem(CLE_STOCKAGE);
      const objet = texte ? JSON.parse(texte) : {};
      if (!objet || typeof objet !== 'object') return {};
      // On ne garde que les réglages connus.
      const propres = {};
      Object.keys(DEFAUTS).forEach(function (cle) {
        if (cle in objet) propres[cle] = objet[cle];
      });
      return propres;
    } catch (erreur) {
      return {}; // navigation privée, stockage bloqué… : valeurs par défaut
    }
  }

  function enregistrer() {
    try {
      localStorage.setItem(CLE_STOCKAGE, JSON.stringify(valeurs));
    } catch (erreur) {
      /* tant pis : les réglages valent pour cette visite seulement */
    }
  }

  /** Applique les réglages visuels sur la page (via des attributs du body). */
  function appliquer() {
    document.body.dataset.theme = valeurs.theme;
    document.body.dataset.casse = valeurs.casse;
    document.body.dataset.muet = valeurs.son ? 'non' : 'oui';

    // Couleur de la barre du navigateur (mobiles), assortie au fond.
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = { clair: '#fff8f0', doux: '#e6e2f3', nuit: '#25243a' }[valeurs.theme] || '#e6e2f3';
  }

  function modifier(cle, valeur) {
    if (!(cle in DEFAUTS)) return;
    valeurs[cle] = valeur;
    enregistrer();
    appliquer();
    ecouteurs.forEach(function (fonction) {
      fonction(cle, valeur);
    });
  }

  // ---------------------------------------------------------------------------
  // Panneau de réglages
  // ---------------------------------------------------------------------------

  /**
   * Branche l'engrenage et le panneau.
   * options.surOuverture / options.surFermeture : pour mettre le jeu en pause.
   */
  function installerInterface(options) {
    const bouton = document.getElementById('btn-reglages');
    const dialogue = document.getElementById('reglages');
    const formulaire = dialogue.querySelector('form');
    let minuterie = null;

    // --- Appui long sur l'engrenage ---
    function debutAppui(e) {
      e.preventDefault();
      bouton.classList.add('appui'); // lance l'anneau de progression (CSS)
      minuterie = setTimeout(ouvrir, DUREE_APPUI_LONG_MS);
    }
    function finAppui() {
      clearTimeout(minuterie);
      bouton.classList.remove('appui');
    }
    bouton.addEventListener('pointerdown', debutAppui);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (type) {
      bouton.addEventListener(type, finAppui);
    });
    bouton.addEventListener('contextmenu', function (e) {
      e.preventDefault(); // appui long au doigt : pas de menu contextuel
    });

    function ouvrir() {
      finAppui();
      remplirFormulaire();
      if (options && options.surOuverture) options.surOuverture();
      dialogue.showModal();
    }

    dialogue.addEventListener('close', function () {
      if (options && options.surFermeture) options.surFermeture();
    });

    // Clic en dehors du panneau (sur le fond grisé) : fermer.
    dialogue.addEventListener('click', function (e) {
      if (e.target === dialogue) dialogue.close();
    });

    // Chaque changement est appliqué et enregistré immédiatement.
    formulaire.addEventListener('change', function (e) {
      const champ = e.target;
      if (!champ.name || !(champ.name in DEFAUTS)) return;
      let valeur;
      if (champ.type === 'checkbox') valeur = champ.checked;
      else if (champ.dataset.type === 'nombre') valeur = Number(champ.value);
      else valeur = champ.value;
      modifier(champ.name, valeur);
    });

    /** Coche les bonnes cases selon les réglages actuels. */
    function remplirFormulaire() {
      Array.from(formulaire.elements).forEach(function (champ) {
        if (!champ.name || !(champ.name in valeurs)) return;
        const valeur = valeurs[champ.name];
        if (champ.type === 'checkbox') champ.checked = !!valeur;
        else if (champ.type === 'radio') champ.checked = String(valeur) === champ.value;
        else champ.value = valeur;
      });
    }
  }

  appliquer();

  // ---------------------------------------------------------------------------
  // API publique
  // ---------------------------------------------------------------------------
  window.Reglages = {
    valeurs: valeurs,
    modifier: modifier,
    surChangement: function (fonction) {
      ecouteurs.push(fonction);
    },
    installerInterface: installerInterface,
  };
})();
