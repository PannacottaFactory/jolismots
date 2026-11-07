# Jolis mots

Un petit jeu pour les jeunes enfants : **reconnaître les lettres et les taper au clavier**.

Une image s'affiche avec son mot en très grandes lettres. L'enfant tape les lettres
une par une, chaque bonne lettre remplit sa case avec un son joyeux, et à la fin du
mot un petit lapin vient le féliciter.

- 100 % statique (HTML, CSS, JavaScript), sans framework ni étape de compilation.
- Aucune dépendance externe : tout est dans le dépôt (images, police, sons fabriqués
  par le navigateur).
- Fonctionne **hors ligne** une fois chargé.
- Pas de publicité, pas de suivi, pas de cookies.

---

## Jouer

1. Choisir un thème (Animaux, Jouets, Aliments, Véhicules, Maison, Nature) ou
   « Au hasard ».
2. Taper les lettres du mot. La case à remplir clignote en rose.
   - Une **touche maintenue** ne compte qu'une fois (pas de « sssssss »).
   - Une **mauvaise lettre** fait juste trembler la case : aucune pénalité.
   - Majuscules, minuscules et accents n'ont pas d'importance.
3. Mot terminé : confettis et lapin. L'adulte clique sur la **flèche verte** pour
   passer au mot suivant (pas de passage automatique, et pas de touche clavier :
   l'enfant ne peut pas sauter la fête en tapant au hasard).
4. Après une série (5 mots par défaut) : écran de félicitations, puis
   **↻ nouvelle série** ou **▦ retour aux thèmes**.

Boutons en haut à droite : couper le son, plein écran.

### Réglages parent

Maintenir **2 secondes** l'engrenage discret en bas à gauche (un anneau se remplit) :

| Réglage        | Choix                                   |
|----------------|-----------------------------------------|
| Fond           | Clair, Doux (par défaut), Nuit          |
| Lettres        | MAJUSCULES (par défaut) ou minuscules   |
| Son            | Effets sonores activés ou non           |
| Mots par série | 3, 5 (par défaut), 8 ou 10              |

Les réglages sont mémorisés dans le navigateur.

> **Astuce** : en plein écran sous Chrome ou Edge, le jeu capture la plupart des
> raccourcis clavier ; il faut alors **maintenir** Échap pour sortir du plein écran.

---

## Lancer en local

**Le plus simple** : double-cliquer sur `index.html`. Le jeu s'ouvre dans le navigateur.

**Avec un petit serveur** (nécessaire pour tester le mode hors ligne) :

```bash
# Dans le dossier du projet, avec Python :
python -m http.server 8000
```

Puis ouvrir <http://localhost:8000>. (Dans VS Code, l'extension « Live Server »
fait la même chose.)

> **Débogage du clavier** : ajouter `?debug` à la fin de l'adresse
> (ex. `http://localhost:8000/?debug`) affiche en bas de l'écran les touches
> enfoncées et l'état du verrou anti-répétition.

---

## Ajouter des mots

Tout se passe dans **`js/words.js`**. Chaque mot est une ligne :

```js
{ mot: 'ZEBRE', image: 'zebre.png', emoji: '🦓' },
```

| Champ   | Rôle                                                                 |
|---------|----------------------------------------------------------------------|
| `mot`   | Le mot, en lettres **A à Z** (de préférence sans accents, 3 à 6 lettres) |
| `image` | Nom du fichier image dans `assets/images/`                           |
| `emoji` | L'emoji correspondant (sert à télécharger l'image, et d'image de secours) |

Ensuite, pour récupérer l'illustration **Fluent Emoji 3D** correspondante,
lancer dans le dossier du projet (il faut [Node.js](https://nodejs.org) 18 ou plus) :

```bash
node outils/telecharger-emojis.mjs
```

Le script lit `words.js`, retrouve chaque emoji dans le dépôt
[Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) et télécharge
**seulement les images manquantes**. Il indique les emojis introuvables : dans ce cas,
le jeu affiche simplement l'emoji du système.

Options :

- `--forcer` : retélécharge toutes les images ;
- `--index` : reconstruit l'index des emojis Fluent (`outils/index-fluent.json`),
  utile si Microsoft ajoute de nouveaux emojis.

**Sans Node.js** : on peut aussi déposer soi-même une image PNG (carrée, fond
transparent, environ 256 × 256) dans `assets/images/` sous le nom indiqué dans `image`.

Trouver un emoji : <https://github.com/microsoft/fluentui-emoji/tree/main/assets>
(chaque dossier contient un fichier `3D/…_3d.png`).

## Ajouter un thème

Copier un bloc de thème dans `js/words.js` et l'adapter :

```js
{
  id: 'mer',               // identifiant court, sans espace ni accent
  nom: 'La mer',           // nom affiché sur la carte
  image: 'poisson.png',    // image de la carte
  emoji: '🐟',             // emoji de secours de la carte
  mots: [
    { mot: 'POISSON', image: 'poisson.png', emoji: '🐟' },
    { mot: 'CRABE',   image: 'crabe.png',   emoji: '🦀' },
    // …
  ],
},
```

Puis lancer `node outils/telecharger-emojis.mjs`. La carte apparaît automatiquement
sur l'écran d'accueil, et ses mots rejoignent le mode « Au hasard ».

---

## Mettre en ligne avec GitHub Pages

Le dépôt est prêt à être servi tel quel depuis la branche `main`.

1. Sur GitHub, ouvrir le dépôt **PannacottaFactory/jolismots**.
2. Cliquer sur **Settings** (Paramètres), en haut à droite du dépôt.
3. Dans le menu de gauche, section *Code and automation*, cliquer sur **Pages**.
4. Sous **Build and deployment** :
   - **Source** : choisir **Deploy from a branch** ;
   - **Branch** : choisir **`main`** et le dossier **`/ (root)`** ;
   - cliquer sur **Save**.
5. Patienter une à deux minutes (l'onglet **Actions** montre l'avancement), puis
   recharger la page **Settings → Pages** : l'adresse du site s'affiche en haut,
   normalement <https://pannacottafactory.github.io/jolismots/>.

Ensuite, **chaque `git push` sur `main` met le site à jour** automatiquement
(compter une minute). Le fichier vide `.nojekyll` indique à GitHub de servir les
fichiers tels quels, sans les transformer.

> Sur une tablette ou un téléphone, ouvrir le site puis « Ajouter à l'écran
> d'accueil » : le jeu s'ouvre alors comme une application, en plein écran.
> Attention : il faut un clavier physique pour taper les lettres.

---

## Organisation des fichiers

```
index.html              la page (accueil, jeu, fin de série, lapin SVG, réglages)
css/style.css           les styles, couleurs des 3 fonds et animations
js/words.js             ★ les thèmes et les mots (à modifier)
js/clavier.js           le clavier anti-répétition (verrou + anti-rebond)
js/audio.js             les sons, fabriqués avec la Web Audio API
js/reglages.js          les réglages parent (localStorage)
js/app.js               le déroulement du jeu
sw.js                   le mode hors ligne (service worker)
manifest.webmanifest    l'installation comme application
assets/images/          les illustrations Fluent Emoji 3D
assets/fonts/           la police Andika
outils/                 le script de téléchargement des images (usage local)
```

## Licences

- Illustrations : [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji), licence MIT.
- Police : [Andika](https://software.sil.org/andika/) de SIL International, licence SIL Open Font License 1.1.

Détails dans [LICENCES.md](LICENCES.md).
