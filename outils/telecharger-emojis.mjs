/* =========================================================================
   telecharger-emojis.mjs — Récupère les illustrations Fluent Emoji 3D
   -------------------------------------------------------------------------
   Outil À LANCER EN LOCAL (il n'est pas utilisé par le site).
   Nécessite Node.js 18 ou plus récent. Dans le dossier du projet :

       node outils/telecharger-emojis.mjs            télécharge les images manquantes
       node outils/telecharger-emojis.mjs --forcer   retélécharge tout
       node outils/telecharger-emojis.mjs --index    reconstruit l'index Fluent

   Fonctionnement :
   1. Lit js/words.js et js/objets.js et, pour chaque mot, thème ou objet,
      son emoji et son nom de fichier image.
   2. Retrouve cet emoji dans le dépôt Microsoft Fluent Emoji
      (https://github.com/microsoft/fluentui-emoji, licence MIT) grâce à un
      index « emoji → dossier » stocké dans outils/index-fluent.json.
      Cet index est construit automatiquement la première fois (≈ 1 à 2 min).
   3. Télécharge la version 3D (PNG 256×256) dans assets/images/.
   ========================================================================= */

import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FICHIER_MOTS = path.join(RACINE, 'js', 'words.js');
const FICHIER_OBJETS = path.join(RACINE, 'js', 'objets.js');
const FICHIER_INDEX = path.join(RACINE, 'outils', 'index-fluent.json');
const DOSSIER_IMAGES = path.join(RACINE, 'assets', 'images');

const DEPOT = 'microsoft/fluentui-emoji';
const BRUT = `https://raw.githubusercontent.com/${DEPOT}/main/`;

const options = new Set(process.argv.slice(2));

/** Clé d'un emoji : ses codes Unicode, sans le sélecteur de variante FE0F. */
function cleEmoji(emoji) {
  return Array.from(emoji)
    .map((c) => c.codePointAt(0).toString(16))
    .filter((code) => code !== 'fe0f')
    .join('-');
}

/** Encode un chemin du dépôt pour une URL (les dossiers contiennent des espaces). */
function url(chemin) {
  return BRUT + chemin.split('/').map(encodeURIComponent).join('/');
}

async function existe(fichier) {
  try {
    await access(fichier);
    return true;
  } catch {
    return false;
  }
}

/** Exécute une fonction sur chaque élément, N à la fois. */
async function enParallele(elements, n, fonction) {
  const resultats = [];
  let suivant = 0;
  async function ouvrier() {
    while (suivant < elements.length) {
      const i = suivant++;
      resultats[i] = await fonction(elements[i], i);
    }
  }
  await Promise.all(Array.from({ length: n }, ouvrier));
  return resultats;
}

/** Construit l'index « clé emoji → chemin du PNG 3D » à partir du dépôt. */
async function construireIndex() {
  console.log('Construction de l\'index Fluent Emoji (une seule fois)…');

  // Liste de tous les fichiers du dépôt, en une requête.
  const reponse = await fetch(`https://api.github.com/repos/${DEPOT}/git/trees/main?recursive=1`, {
    headers: { 'User-Agent': 'jolis-mots-outil' },
  });
  if (!reponse.ok) throw new Error(`GitHub a répondu ${reponse.status}`);
  const arbre = await reponse.json();
  const chemins = arbre.tree.map((n) => n.path);

  // Pour chaque dossier d'emoji : son metadata.json et son PNG 3D.
  // (Les emojis avec teintes de peau ont un sous-dossier « Default ».)
  const dossiers = new Map();
  for (const chemin of chemins) {
    const morceaux = chemin.split('/');
    if (morceaux[0] !== 'assets' || morceaux.length < 3) continue;
    const nom = morceaux[1];
    const info = dossiers.get(nom) || {};
    if (morceaux.length === 3 && morceaux[2] === 'metadata.json') info.metadata = chemin;
    if (/\/3D\/[^/]+_3d(_default)?\.png$/.test(chemin)) {
      const estDefaut = chemin.includes('/Default/');
      if (!info.png || estDefaut) info.png = chemin;
    }
    dossiers.set(nom, info);
  }

  const liste = [...dossiers.entries()].filter(([, info]) => info.metadata && info.png);
  let faits = 0;
  const index = {};
  await enParallele(liste, 16, async ([nom, info]) => {
    try {
      const meta = await (await fetch(url(info.metadata))).json();
      const cle = meta.glyph
        ? cleEmoji(meta.glyph)
        : String(meta.unicode || '').split(' ').filter((c) => c !== 'fe0f').join('-');
      if (cle) index[cle] = { nom, png: info.png };
    } catch {
      /* dossier ignoré */
    }
    faits++;
    if (faits % 200 === 0) console.log(`  ${faits} / ${liste.length}`);
  });

  // Tri pour un fichier stable (diff git lisible).
  const trie = Object.fromEntries(Object.entries(index).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(FICHIER_INDEX, JSON.stringify(trie, null, 1) + '\n');
  console.log(`Index enregistré : ${Object.keys(trie).length} emojis.\n`);
  return trie;
}

/** Lit js/words.js et js/objets.js (fichiers de navigateur) dans un bac à sable. */
async function lireMots() {
  const bac = { window: {} };
  vm.runInNewContext(await readFile(FICHIER_MOTS, 'utf8'), bac);
  if (await existe(FICHIER_OBJETS)) {
    vm.runInNewContext(await readFile(FICHIER_OBJETS, 'utf8'), bac);
  }
  const themes = bac.window.THEMES || [];
  const aTelecharger = new Map(); // image → emoji (sans doublons)
  for (const theme of themes) {
    if (theme.image && theme.emoji) aTelecharger.set(theme.image, theme.emoji);
    for (const mot of theme.mots || []) {
      if (mot.image && mot.emoji) aTelecharger.set(mot.image, mot.emoji);
    }
  }
  for (const objet of bac.window.OBJETS || []) {
    if (objet.image && objet.emoji) aTelecharger.set(objet.image, objet.emoji);
  }
  return aTelecharger;
}

async function principal() {
  await mkdir(DOSSIER_IMAGES, { recursive: true });

  let index;
  if (!options.has('--index') && (await existe(FICHIER_INDEX))) {
    index = JSON.parse(await readFile(FICHIER_INDEX, 'utf8'));
  } else {
    index = await construireIndex();
  }

  const aTelecharger = await lireMots();
  const introuvables = [];
  let telecharges = 0;
  let dejaLa = 0;

  await enParallele([...aTelecharger.entries()], 8, async ([image, emoji]) => {
    const destination = path.join(DOSSIER_IMAGES, image);
    if (!options.has('--forcer') && (await existe(destination))) {
      dejaLa++;
      return;
    }
    const entree = index[cleEmoji(emoji)];
    if (!entree) {
      introuvables.push(`${image} (${emoji})`);
      return;
    }
    const reponse = await fetch(url(entree.png));
    if (!reponse.ok) {
      introuvables.push(`${image} (${emoji}) — erreur ${reponse.status}`);
      return;
    }
    await writeFile(destination, Buffer.from(await reponse.arrayBuffer()));
    telecharges++;
    console.log(`  ✔ ${image}  ←  ${entree.nom}`);
  });

  console.log(`\nTéléchargées : ${telecharges} · déjà présentes : ${dejaLa}`);
  if (introuvables.length) {
    console.log('\nIntrouvables dans Fluent Emoji (l\'emoji système sera affiché) :');
    introuvables.forEach((i) => console.log('  ✘ ' + i));
  }
}

principal().catch((erreur) => {
  console.error('Erreur :', erreur.message);
  process.exit(1);
});
