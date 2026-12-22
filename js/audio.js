/* =========================================================================
   audio.js — Effets sonores (Web Audio API)
   -------------------------------------------------------------------------
   Aucun fichier audio : les sons sont fabriqués à la volée avec des
   oscillateurs, ce qui marche hors ligne et ne pèse rien.

   Utilisation (voir app.js) :
     Sons.bonneLettre(position)   Sons.erreur()   Sons.victoire()   Sons.boing()   Sons.miaou()

   Note : les navigateurs n'autorisent le son qu'après une première
   interaction (clic ou touche). Le clic sur une carte de thème suffit.
   ========================================================================= */

(function () {
  'use strict';

  let contexte = null; // AudioContext, créé au premier son
  let sortie = null;   // volume général

  /** Crée (ou réveille) le moteur audio. */
  function moteur() {
    if (!contexte) {
      const ContexteAudio = window.AudioContext || window.webkitAudioContext;
      if (!ContexteAudio) return null; // très vieux navigateur : pas de son
      contexte = new ContexteAudio();

      // Un compresseur évite la saturation quand plusieurs notes se superposent.
      const compresseur = contexte.createDynamicsCompressor();
      sortie = contexte.createGain();
      sortie.gain.value = 0.9;
      sortie.connect(compresseur).connect(contexte.destination);
    }
    if (contexte.state === 'suspended') contexte.resume();
    return contexte;
  }

  /** Moteur prêt à jouer, ou null si le son est coupé. */
  function pret() {
    return Reglages.valeurs.son ? moteur() : null;
  }

  /**
   * Joue une note.
   * frequence en Hz, debut en secondes (temps du moteur), duree en secondes.
   * options : type d'onde, volume (0–1), glisseVers (fréquence d'arrivée).
   */
  function note(c, frequence, debut, duree, options) {
    const o = Object.assign({ type: 'sine', volume: 0.2, glisseVers: null }, options);
    const oscillateur = c.createOscillator();
    const gain = c.createGain();

    oscillateur.type = o.type;
    oscillateur.frequency.setValueAtTime(frequence, debut);
    if (o.glisseVers) {
      oscillateur.frequency.exponentialRampToValueAtTime(o.glisseVers, debut + duree);
    }

    // Enveloppe : attaque très courte puis extinction douce (pas de « clic »).
    gain.gain.setValueAtTime(0.0001, debut);
    gain.gain.exponentialRampToValueAtTime(o.volume, debut + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, debut + duree);

    oscillateur.connect(gain).connect(sortie);
    oscillateur.start(debut);
    oscillateur.stop(debut + duree + 0.05);
  }

  // Gamme pentatonique (do, ré, mi, sol, la…) : toujours harmonieuse.
  // Chaque lettre du mot monte d'une note : le mot « se construit » en musique.
  const GAMME = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];

  /** Bonne lettre : petit « pling » joyeux, de plus en plus aigu. */
  function bonneLettre(position) {
    const c = pret();
    if (!c) return;
    const t = c.currentTime;
    const f = GAMME[Math.min(position || 0, GAMME.length - 1)];
    note(c, f, t, 0.35, { type: 'sine', volume: 0.25 });
    note(c, f * 2, t, 0.25, { type: 'triangle', volume: 0.06 });
    note(c, f * 3, t + 0.06, 0.2, { type: 'sine', volume: 0.04 }); // scintillement
  }

  /** Mauvaise lettre : « bou-ou » grave et doux, jamais un buzzer. */
  function erreur() {
    const c = pret();
    if (!c) return;
    const t = c.currentTime;
    note(c, 330, t, 0.16, { type: 'sine', volume: 0.12, glisseVers: 300 });
    note(c, 262, t + 0.13, 0.22, { type: 'sine', volume: 0.1, glisseVers: 247 });
  }

  /** Mot terminé : arpège montant, accord final et petites étoiles. */
  function victoire() {
    const c = pret();
    if (!c) return;
    const t = c.currentTime;
    const arpege = [523.25, 659.25, 783.99, 1046.5];
    arpege.forEach(function (f, i) {
      note(c, f, t + i * 0.11, 0.3, { type: 'triangle', volume: 0.18 });
    });
    const fin = t + arpege.length * 0.11;
    arpege.forEach(function (f) {
      note(c, f, fin, 0.9, { type: 'sine', volume: 0.09 });
    });
    [2093, 2637, 3136, 2637].forEach(function (f, i) {
      note(c, f, fin + 0.1 + i * 0.08, 0.15, { type: 'sine', volume: 0.04 });
    });
  }

  /** Le lapin surgit : petit « boïng » qui monte. */
  function boing() {
    const c = pret();
    if (!c) return;
    const t = c.currentTime;
    note(c, 260, t, 0.22, { type: 'sine', volume: 0.16, glisseVers: 720 });
    note(c, 720, t + 0.2, 0.12, { type: 'sine', volume: 0.06, glisseVers: 640 });
  }

  /** Le chat surgit : petit « miaou » (monte puis redescend). */
  function miaou() {
    const c = pret();
    if (!c) return;
    const t = c.currentTime;
    [[1, 0.13], [2, 0.05], [3, 0.025]].forEach(function (h) {
      const oscillateur = c.createOscillator();
      const gain = c.createGain();
      oscillateur.type = 'sine';
      oscillateur.frequency.setValueAtTime(520 * h[0], t);
      oscillateur.frequency.exponentialRampToValueAtTime(820 * h[0], t + 0.16);
      oscillateur.frequency.exponentialRampToValueAtTime(560 * h[0], t + 0.5);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(h[1], t + 0.05);
      gain.gain.setValueAtTime(h[1], t + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      oscillateur.connect(gain).connect(sortie);
      oscillateur.start(t);
      oscillateur.stop(t + 0.6);
    });
  }

  window.Sons = {
    /** À appeler lors d'un clic ou d'une touche, pour autoriser le son. */
    debloquer: function () {
      pret();
    },
    bonneLettre: bonneLettre,
    erreur: erreur,
    victoire: victoire,
    boing: boing,
    miaou: miaou,
  };
})();
