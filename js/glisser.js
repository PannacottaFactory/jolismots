/* =========================================================================
   glisser.js — Glisser-déposer des tuiles dans des cases
   -------------------------------------------------------------------------
   Marche à la souris, au doigt et au stylet (évènements « pointer »).
   Pensé pour les petites mains :
   - on n'a pas besoin de viser juste : la tuile va dans la case libre la
     plus proche de l'endroit où on la lâche (si elle est assez près) ;
   - la case visée s'illumine pendant le déplacement ;
   - une tuile lâchée à côté ou refusée revient doucement à sa place.

   Utilisation (voir jeux-mots.js et jeux-chiffres.js) :
     Glisser.brancher({
       pieces: [...],                 // les tuiles à déplacer
       cases: [...],                  // les cases où les poser
       accepte: function (piece, kase) { return true / false; },
       surPose: function (piece, kase) { ... },    // tuile bien posée
       surRefus: function (piece, kase) { ... },   // mauvaise case
     });
   Une case « remplie » (classe CSS) n'accepte plus rien.
   ========================================================================= */

(function () {
  'use strict';

  // Une tuile compte comme lâchée sur une case si son centre en est à
  // moins de cette distance (en largeurs de case).
  const TOLERANCE = 0.85;
  const DUREE_RETOUR_MS = 260;

  let enCours = null; // le déplacement en cours (un seul à la fois)

  function centre(element) {
    const r = element.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, taille: Math.max(r.width, r.height) };
  }

  /** La case libre la plus proche du point, si elle est assez près. */
  function caseVisee(options, x, y) {
    let meilleure = null;
    let meilleureDistance = Infinity;
    options.cases.forEach(function (kase) {
      if (kase.classList.contains('remplie')) return;
      const c = centre(kase);
      const distance = Math.hypot(c.x - x, c.y - y);
      if (distance < c.taille * TOLERANCE && distance < meilleureDistance) {
        meilleure = kase;
        meilleureDistance = distance;
      }
    });
    return meilleure;
  }

  function surligner(options, kase) {
    options.cases.forEach(function (c) {
      c.classList.toggle('survol', c === kase);
    });
  }

  /** La tuile revient doucement à sa place. */
  function retour(piece) {
    piece.style.transition = 'transform ' + DUREE_RETOUR_MS + 'ms cubic-bezier(0.3, 1.4, 0.5, 1)';
    piece.style.transform = '';
    setTimeout(function () {
      piece.style.transition = '';
    }, DUREE_RETOUR_MS);
  }

  function brancher(options) {
    options.pieces.forEach(function (piece) {
      piece.addEventListener('pointerdown', function (e) {
        if (enCours || piece.classList.contains('utilisee')) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();

        const depart = centre(piece);
        enCours = {
          piece: piece,
          options: options,
          id: e.pointerId,
          x0: e.clientX,
          y0: e.clientY,
          cx: depart.x,
          cy: depart.y,
          visee: null,
        };
        piece.style.transition = '';
        piece.classList.add('saisie');
        try { piece.setPointerCapture(e.pointerId); } catch (erreur) { /* sans gravité */ }
        if (window.Sons) Sons.debloquer();
      });

      piece.addEventListener('pointermove', function (e) {
        if (!enCours || enCours.piece !== piece || e.pointerId !== enCours.id) return;
        const dx = e.clientX - enCours.x0;
        const dy = e.clientY - enCours.y0;
        piece.style.transform = 'translate(' + dx + 'px, ' + dy + 'px) scale(1.12)';
        enCours.visee = caseVisee(options, enCours.cx + dx, enCours.cy + dy);
        surligner(options, enCours.visee);
      });

      function lacher(e, annule) {
        if (!enCours || enCours.piece !== piece || e.pointerId !== enCours.id) return;
        const visee = annule ? null : enCours.visee;
        enCours = null;
        piece.classList.remove('saisie');
        surligner(options, null);

        if (!visee) {
          retour(piece);
        } else if (options.accepte(piece, visee)) {
          piece.style.transform = '';
          options.surPose(piece, visee);
        } else {
          retour(piece);
          if (options.surRefus) options.surRefus(piece, visee);
        }
      }

      piece.addEventListener('pointerup', function (e) { lacher(e, false); });
      piece.addEventListener('pointercancel', function (e) { lacher(e, true); });
      piece.addEventListener('lostpointercapture', function (e) { lacher(e, false); });
    });
  }

  window.Glisser = {
    brancher: brancher,
    /** Abandonne un déplacement en cours (changement d'écran…). */
    annuler: function () {
      if (!enCours) return;
      enCours.piece.classList.remove('saisie');
      enCours.piece.style.transform = '';
      surligner(enCours.options, null);
      enCours = null;
    },
  };
})();
