/* =========================================================================
   clavier.js — Gestion du clavier pensée pour les petites mains
   -------------------------------------------------------------------------
   Problème : un jeune enfant maintient souvent la touche enfoncée, ce qui
   produit « sssssssss ». Ce module garantit qu'UN appui = UNE tentative.

   Trois protections cumulées :
   1. Répétition automatique ignorée (event.repeat === true).
   2. Verrou : après une lettre acceptée, plus rien n'est pris en compte tant
      que TOUTES les touches n'ont pas été relâchées (keyup).
   3. Anti-rebond : au moins 150 ms entre deux lettres acceptées.

   Utilisation (voir app.js) :
     Clavier.installer();              // une seule fois au démarrage
     Clavier.surLettre(function (lettre) { ... });  // lettre en MAJUSCULE A-Z
     Clavier.surChiffre(function (chiffre) { ... }); // chiffre de '0' à '9'
     Clavier.activer();  /  Clavier.desactiver();
   ========================================================================= */

(function () {
  'use strict';

  // Délai minimal entre deux lettres acceptées (en millisecondes).
  const DELAI_ANTI_REBOND_MS = 150;

  // Filet de sécurité : si le navigateur « perd » un keyup (cela arrive,
  // par ex. avec la touche Windows ou Cmd sur Mac), le verrou pourrait rester
  // fermé pour toujours. Si aucun évènement clavier n'arrive pendant ce délai,
  // on considère que tout est relâché. Sans risque : une touche réellement
  // maintenue ne peut de toute façon plus produire de nouvel appui « neuf ».
  const DELAI_SECURITE_MS = 2000;

  const touchesEnfoncees = new Set(); // identifiants des touches actuellement enfoncées
  let actif = false;                  // le jeu attend-il une lettre ?
  let verrouille = false;             // attend-on que tout soit relâché ?
  let dernierEssai = -Infinity;       // horodatage de la dernière lettre acceptée
  let minuterieSecurite = null;
  let rappelLettre = function () {};
  let rappelChiffre = function () {};
  let rappelChangement = function () {}; // pour le panneau de débogage (?debug)

  /** Identifiant stable d'une touche physique (code), ou à défaut la touche. */
  function identifiant(e) {
    return e.code || e.key;
  }

  /**
   * Est-ce une vraie lettre de A à Z ?
   * On lit event.key (le caractère produit), donc AZERTY et QWERTY marchent.
   * Les lettres accentuées de la rangée des chiffres en AZERTY (é, è, à, ç…)
   * sont volontairement ignorées : ce sont des touches de chiffres.
   * En revanche, la lettre attendue est comparée sans accents (voir app.js),
   * donc taper « E » valide bien un « É » dans un mot.
   */
  function estLettre(touche) {
    return typeof touche === 'string' && /^[a-zA-Z]$/.test(touche);
  }

  /**
   * Chiffre tapé (de '0' à '9'), ou null.
   * On lit event.code (la touche physique) : en AZERTY, la rangée du haut
   * donne « & é " ' ( … » sans Maj, mais un enfant ne pense pas à Maj.
   * Toute touche de la rangée des chiffres ou du pavé numérique compte donc
   * comme son chiffre, avec ou sans Maj (et même pavé verrouillé).
   */
  function chiffreDe(e) {
    const code = /^(?:Digit|Numpad)(\d)$/.exec(e.code || '');
    if (code) return code[1];
    return /^\d$/.test(e.key) ? e.key : null;
  }

  /**
   * Faut-il empêcher le comportement par défaut du navigateur ?
   * Pendant le jeu on bloque presque tout (Espace qui fait défiler, Retour
   * arrière, « / » et « ' » qui ouvrent la recherche de Firefox, Ctrl+P,
   * Ctrl+S, zoom Ctrl+/-…). On laisse aux parents les touches F1–F12
   * (F5 recharger, F11 plein écran, F12 outils) et Ctrl+Maj+… (outils).
   * Note : certains raccourcis (Ctrl+W, Alt+F4, touche Windows) ne peuvent
   * pas être bloqués par une page web.
   */
  function doitBloquer(e) {
    if (/^F\d{1,2}$/.test(e.key)) return false;
    if (e.ctrlKey && e.shiftKey) return false;
    return true;
  }

  /** Relance le filet de sécurité tant que le verrou est fermé. */
  function relancerSecurite() {
    clearTimeout(minuterieSecurite);
    if (verrouille || touchesEnfoncees.size > 0) {
      minuterieSecurite = setTimeout(reinitialiser, DELAI_SECURITE_MS);
    }
  }

  /** Oublie toutes les touches et ouvre le verrou. */
  function reinitialiser() {
    touchesEnfoncees.clear();
    verrouille = false;
    clearTimeout(minuterieSecurite);
    rappelChangement();
  }

  function surKeyDown(e) {
    // On suit toujours les touches enfoncées, même quand le jeu est en pause,
    // pour que l'état reste juste au moment où il reprend.
    touchesEnfoncees.add(identifiant(e));

    if (actif && doitBloquer(e)) e.preventDefault();

    // 1. Répétition automatique : jamais une nouvelle tentative.
    if (!e.repeat && actif && !verrouille) {
      traiterAppui(e);
    }

    relancerSecurite();
    rappelChangement();
  }

  function traiterAppui(e) {
    // Combinaisons avec Ctrl / Alt / Cmd : ce ne sont pas des lettres tapées.
    // (Maj est autorisée : elle donne simplement une majuscule.)
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const chiffre = chiffreDe(e);
    const lettre = !chiffre && estLettre(e.key) ? e.key.toUpperCase() : null;
    if (!chiffre && !lettre) return; // flèches, Maj seule, ponctuation… ignorées

    // 3. Anti-rebond.
    const maintenant = performance.now();
    if (maintenant - dernierEssai < DELAI_ANTI_REBOND_MS) return;
    dernierEssai = maintenant;

    // 2. Verrou : plus rien jusqu'à ce que tout soit relâché.
    // (Une mauvaise lettre verrouille aussi : un appui maintenu ne doit pas
    //  déclencher une rafale de tremblements.)
    verrouille = true;

    if (chiffre) rappelChiffre(chiffre);
    else rappelLettre(lettre);
  }

  function surKeyUp(e) {
    touchesEnfoncees.delete(identifiant(e));

    // Sur Mac, tant que Cmd est enfoncée, les keyup des autres touches ne
    // sont pas envoyés : au relâchement de Cmd, on repart de zéro.
    if (e.key === 'Meta') touchesEnfoncees.clear();

    // Bloqué aussi au relâchement : Espace active un bouton au keyup, et
    // relâcher Alt seule ouvre la barre de menus de certains navigateurs.
    if (actif && doitBloquer(e)) e.preventDefault();

    if (touchesEnfoncees.size === 0) verrouille = false;

    relancerSecurite();
    rappelChangement();
  }

  // Si la fenêtre perd le focus, les keyup n'arriveront jamais : on oublie tout.
  function surPerteFocus() {
    reinitialiser();
  }

  // ---------------------------------------------------------------------------
  // API publique
  // ---------------------------------------------------------------------------
  window.Clavier = {
    /** Branche les écouteurs (à appeler une seule fois). */
    installer: function () {
      window.addEventListener('keydown', surKeyDown);
      window.addEventListener('keyup', surKeyUp);
      window.addEventListener('blur', surPerteFocus);
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) surPerteFocus();
      });
    },

    /** Fonction appelée à chaque lettre acceptée, avec la lettre en MAJUSCULE. */
    surLettre: function (fonction) {
      rappelLettre = fonction;
    },

    /** Fonction appelée à chaque chiffre accepté ('0' à '9'). */
    surChiffre: function (fonction) {
      rappelChiffre = fonction;
    },

    /**
     * Le jeu attend une lettre. Si une touche est encore maintenue depuis
     * l'écran précédent, on attend d'abord qu'elle soit relâchée.
     */
    activer: function () {
      actif = true;
      verrouille = touchesEnfoncees.size > 0;
      relancerSecurite();
      rappelChangement();
    },

    /** Le jeu n'attend plus de lettre (célébration, menus…). */
    desactiver: function () {
      actif = false;
      rappelChangement();
    },

    /** État courant, pour le débogage. */
    etat: function () {
      return {
        actif: actif,
        verrouille: verrouille,
        touches: Array.from(touchesEnfoncees),
      };
    },

    /** Fonction appelée à chaque changement d'état (débogage). */
    surChangement: function (fonction) {
      rappelChangement = fonction;
    },
  };
})();
