/* =========================================================================
   words.js — Les listes de mots, par thème
   -------------------------------------------------------------------------
   C'est LE fichier à modifier pour ajouter des mots ou des thèmes.

   Chaque thème :
     id     : identifiant court, sans espace ni accent
     nom    : nom affiché sur la carte
     image  : image de la carte (dans assets/images/)
     emoji  : emoji de secours pour la carte
     mots   : liste de mots

   Chaque mot :
     mot    : le mot, en lettres de A à Z uniquement (de préférence sans
              accents, 3 à 6 lettres)
     image  : nom du fichier dans assets/images/ (ex. "chat.png")
     emoji  : l'emoji correspondant. Il sert :
              - d'image de secours si le fichier est absent ;
              - au script outils/telecharger-emojis.mjs, qui télécharge
                automatiquement la version Fluent 3D de cet emoji.

   Après avoir ajouté des mots, lancer (dans le dossier du projet) :
       node outils/telecharger-emojis.mjs
   ========================================================================= */

window.THEMES = [
  {
    id: 'animaux',
    nom: 'Animaux',
    image: 'chat.png',
    emoji: '🐱',
    mots: [
      { mot: 'CHAT',   image: 'chat.png',   emoji: '🐱' },
      { mot: 'CHIEN',  image: 'chien.png',  emoji: '🐶' },
      { mot: 'VACHE',  image: 'vache.png',  emoji: '🐮' },
      { mot: 'LAPIN',  image: 'lapin.png',  emoji: '🐰' },
      { mot: 'POULE',  image: 'poule.png',  emoji: '🐔' },
      { mot: 'OURS',   image: 'ours.png',   emoji: '🐻' },
      { mot: 'LION',   image: 'lion.png',   emoji: '🦁' },
      { mot: 'SINGE',  image: 'singe.png',  emoji: '🐵' },
      { mot: 'COCHON', image: 'cochon.png', emoji: '🐷' },
      { mot: 'CANARD', image: 'canard.png', emoji: '🦆' },
      { mot: 'MOUTON', image: 'mouton.png', emoji: '🐑' },
      { mot: 'CHEVAL', image: 'cheval.png', emoji: '🐴' },
      { mot: 'TIGRE',  image: 'tigre.png',  emoji: '🐯' },
      { mot: 'PANDA',  image: 'panda.png',  emoji: '🐼' },
      { mot: 'RENARD', image: 'renard.png', emoji: '🦊' },
    ],
  },
  {
    id: 'jouets',
    nom: 'Jouets',
    image: 'doudou.png',
    emoji: '🧸',
    mots: [
      { mot: 'DOUDOU', image: 'doudou.png', emoji: '🧸' },
      { mot: 'BALLON', image: 'ballon.png', emoji: '⚽' },
      { mot: 'ROBOT',  image: 'robot.png',  emoji: '🤖' },
      { mot: 'PUZZLE', image: 'puzzle.png', emoji: '🧩' },
      { mot: 'YOYO',   image: 'yoyo.png',   emoji: '🪀' },
      { mot: 'POUPEE', image: 'poupee.png', emoji: '🪆' },
      { mot: 'BULLE',  image: 'bulle.png',  emoji: '🫧' },
      { mot: 'PIANO',  image: 'piano.png',  emoji: '🎹' },
      { mot: 'LIVRE',  image: 'livre.png',  emoji: '📕' },
      { mot: 'CRAYON', image: 'crayon.png', emoji: '✏️' },
      { mot: 'CADEAU', image: 'cadeau.png', emoji: '🎁' },
      { mot: 'SEAU',   image: 'seau.png',   emoji: '🪣' },
    ],
  },
  {
    id: 'aliments',
    nom: 'Aliments',
    image: 'pomme.png',
    emoji: '🍎',
    mots: [
      { mot: 'POMME',  image: 'pomme.png',  emoji: '🍎' },
      { mot: 'BANANE', image: 'banane.png', emoji: '🍌' },
      { mot: 'POIRE',  image: 'poire.png',  emoji: '🍐' },
      { mot: 'FRAISE', image: 'fraise.png', emoji: '🍓' },
      { mot: 'CERISE', image: 'cerise.png', emoji: '🍒' },
      { mot: 'RAISIN', image: 'raisin.png', emoji: '🍇' },
      { mot: 'CITRON', image: 'citron.png', emoji: '🍋' },
      { mot: 'ORANGE', image: 'orange.png', emoji: '🍊' },
      { mot: 'TOMATE', image: 'tomate.png', emoji: '🍅' },
      { mot: 'KIWI',   image: 'kiwi.png',   emoji: '🥝' },
      { mot: 'PAIN',   image: 'pain.png',   emoji: '🍞' },
      { mot: 'LAIT',   image: 'lait.png',   emoji: '🥛' },
      { mot: 'PIZZA',  image: 'pizza.png',  emoji: '🍕' },
      { mot: 'GLACE',  image: 'glace.png',  emoji: '🍦' },
      { mot: 'GATEAU', image: 'gateau.png', emoji: '🍰' },
    ],
  },
  {
    id: 'vehicules',
    nom: 'Véhicules',
    image: 'auto.png',
    emoji: '🚗',
    mots: [
      { mot: 'AUTO',   image: 'auto.png',   emoji: '🚗' },
      { mot: 'VELO',   image: 'velo.png',   emoji: '🚲' },
      { mot: 'BUS',    image: 'bus.png',    emoji: '🚌' },
      { mot: 'TRAIN',  image: 'train.png',  emoji: '🚂' },
      { mot: 'AVION',  image: 'avion.png',  emoji: '✈️' },
      { mot: 'BATEAU', image: 'bateau.png', emoji: '⛵' },
      { mot: 'FUSEE',  image: 'fusee.png',  emoji: '🚀' },
      { mot: 'CAMION', image: 'camion.png', emoji: '🚚' },
      { mot: 'MOTO',   image: 'moto.png',   emoji: '🏍️' },
      { mot: 'TAXI',   image: 'taxi.png',   emoji: '🚕' },
      { mot: 'TRAM',   image: 'tram.png',   emoji: '🚋' },
      { mot: 'METRO',  image: 'metro.png',  emoji: '🚇' },
      { mot: 'HELICO', image: 'helico.png', emoji: '🚁' },
      { mot: 'ROLLER', image: 'roller.png', emoji: '🛼' },
    ],
  },
  {
    id: 'maison',
    nom: 'Maison',
    image: 'maison.png',
    emoji: '🏠',
    mots: [
      { mot: 'MAISON', image: 'maison.png', emoji: '🏠' },
      { mot: 'LIT',    image: 'lit.png',    emoji: '🛏️' },
      { mot: 'CHAISE', image: 'chaise.png', emoji: '🪑' },
      { mot: 'PORTE',  image: 'porte.png',  emoji: '🚪' },
      { mot: 'CLE',    image: 'cle.png',    emoji: '🔑' },
      { mot: 'BOL',    image: 'bol.png',    emoji: '🥣' },
      { mot: 'BAIN',   image: 'bain.png',   emoji: '🛁' },
      { mot: 'SAVON',  image: 'savon.png',  emoji: '🧼' },
      { mot: 'DOUCHE', image: 'douche.png', emoji: '🚿' },
      { mot: 'TELE',   image: 'tele.png',   emoji: '📺' },
      { mot: 'MIROIR', image: 'miroir.png', emoji: '🪞' },
      { mot: 'REVEIL', image: 'reveil.png', emoji: '⏰' },
      { mot: 'CANAPE', image: 'canape.png', emoji: '🛋️' },
      { mot: 'BALAI',  image: 'balai.png',  emoji: '🧹' },
      { mot: 'PANIER', image: 'panier.png', emoji: '🧺' },
    ],
  },
  {
    id: 'nature',
    nom: 'Nature',
    image: 'arbre.png',
    emoji: '🌳',
    mots: [
      { mot: 'SOLEIL', image: 'soleil.png', emoji: '☀️' },
      { mot: 'LUNE',   image: 'lune.png',   emoji: '🌙' },
      { mot: 'ETOILE', image: 'etoile.png', emoji: '⭐' },
      { mot: 'NUAGE',  image: 'nuage.png',  emoji: '☁️' },
      { mot: 'PLUIE',  image: 'pluie.png',  emoji: '🌧️' },
      { mot: 'NEIGE',  image: 'neige.png',  emoji: '❄️' },
      { mot: 'ARBRE',  image: 'arbre.png',  emoji: '🌳' },
      { mot: 'SAPIN',  image: 'sapin.png',  emoji: '🌲' },
      { mot: 'FLEUR',  image: 'fleur.png',  emoji: '🌸' },
      { mot: 'ROSE',   image: 'rose.png',   emoji: '🌹' },
      { mot: 'CACTUS', image: 'cactus.png', emoji: '🌵' },
      { mot: 'MER',    image: 'mer.png',    emoji: '🌊' },
      { mot: 'FEU',    image: 'feu.png',    emoji: '🔥' },
      { mot: 'VOLCAN', image: 'volcan.png', emoji: '🌋' },
      { mot: 'ECLAIR', image: 'eclair.png', emoji: '⚡' },
    ],
  },
];
