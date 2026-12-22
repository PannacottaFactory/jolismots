# Jolis mots et Jolis chiffres

De petits jeux pour les jeunes enfants :

- **Jolis mots** : reconnaître les lettres, les taper au clavier ou les déplacer
  pour reconstituer un mot. Un petit lapin vient féliciter l'enfant.
- **Jolis chiffres** : apprendre les nombres de 1 à 10 avec un dé, des nombres à
  ranger et des objets à compter. Cette fois, c'est un petit chat qui dit « Bravo ! ».

- 100 % statique (HTML, CSS, JavaScript), sans framework ni étape de compilation.
- Aucune dépendance externe : tout est dans le dépôt (images, police, sons fabriqués
  par le navigateur).
- Fonctionne **hors ligne** une fois chargé.
- Pas de publicité, pas de suivi, pas de cookies.

---

## Jouer

Sur l'écran d'accueil, choisir **Jolis mots** (le lapin) ou **Jolis chiffres** (le chat).

### Jolis mots

Choisir un jeu, puis un thème (Animaux, Jouets, Aliments, Véhicules, Maison,
Nature) ou « Au hasard ».

- **Taper les lettres** : recopier le mot au clavier. La case à remplir clignote en rose.
  - Une **touche maintenue** ne compte qu'une fois (pas de « sssssss »).
  - Une **mauvaise lettre** fait juste trembler la case : aucune pénalité.
  - Majuscules, minuscules et accents n'ont pas d'importance.
- **Déplacer les lettres** : les lettres du mot sont mélangées en bas de l'écran.
  On les fait glisser (souris ou doigt) dans les cases pour reconstituer le mot
  affiché au-dessus. Pas besoin de viser juste : la tuile va dans la case la plus
  proche. Une lettre posée dans la mauvaise case revient doucement à sa place.

### Jolis chiffres (de 1 à 10)

- **Le dé** : compter les points et taper le nombre. Les points sont placés comme
  sur un vrai dé ; de 7 à 10, il y a deux dés.
- **Dans l'ordre** : faire glisser les nombres mélangés dans les cases, du plus petit
  au plus grand. Les suites s'allongent au fil de la série (3 nombres, puis 4, 5…).
- **Compter** : compter des fruits, des jouets ou des animaux et taper combien il y
  en a. Ils sont rangés par 5 pour qu'on les compte plus facilement.

Dans « Le dé » et « Compter », on peut **toucher les points ou les objets pour les
compter** : chacun s'allume (et les objets prennent leur numéro). Les chiffres se
tapent avec la rangée du haut (**sans Maj**, même en AZERTY) ou le pavé numérique.
Pour 10, on tape 1 puis 0.

### Pour tous les jeux

- Manche réussie : confettis, puis le lapin ou le chat. L'adulte clique sur la
  **flèche verte** pour passer à la suite (pas de passage automatique, et pas de
  touche clavier : l'enfant ne peut pas sauter la fête en tapant au hasard).
- Après une série (5 manches par défaut) : écran de félicitations, puis
  **↻ nouvelle série** ou **▦ choisir un autre thème ou jeu**.
- Le bouton **maison** (en haut à gauche) remonte d'un écran.

Boutons en haut à droite : couper le son, plein écran.

### Réglages parent

Maintenir **2 secondes** l'engrenage discret en bas à gauche (un anneau se remplit) :

| Réglage        | Choix                                   |
|----------------|-----------------------------------------|
| Fond           | Clair, Doux (par défaut), Nuit          |
| Lettres        | MAJUSCULES (par défaut) ou minuscules   |
| Son            | Effets sonores activés ou non           |
| Manches par série | 3, 5 (par défaut), 8 ou 10           |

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
sur l'écran des thèmes, et ses mots rejoignent le mode « Au hasard ».

## Ajouter des choses à compter

Le jeu « Compter » pioche dans **`js/objets.js`**, une ligne par objet :

```js
{ image: 'pomme.png', emoji: '🍎' },
```

Même principe que pour les mots : lancer ensuite `node outils/telecharger-emojis.mjs`
pour télécharger les images manquantes.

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
> Attention : il faut un clavier physique pour taper les lettres et les chiffres
> (les jeux « Déplacer les lettres » et « Dans l'ordre » se jouent au doigt).

---

## Organisation des fichiers

```
index.html              la page (menus, jeu, fin de série, lapin et chat SVG, réglages)
css/style.css           les styles, couleurs des 3 fonds et animations
js/words.js             ★ les thèmes et les mots (à modifier)
js/objets.js            ★ les choses à compter (à modifier)
js/clavier.js           le clavier anti-répétition (lettres et chiffres)
js/audio.js             les sons, fabriqués avec la Web Audio API
js/reglages.js          les réglages parent (localStorage)
js/commun.js            petits outils partagés (images, confettis, tirages…)
js/glisser.js           le glisser-déposer (souris et doigt)
js/jeux-mots.js         les jeux de Jolis mots
js/jeux-chiffres.js     les jeux de Jolis chiffres
js/app.js               le déroulement général (menus, séries, célébration)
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
