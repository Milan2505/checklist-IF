# Consigne Claude Code : onglet LIENS, aperçu intégré et bouton Agrandir

Dépôt : checklist-IF (page publiée sur milan2505.github.io/checklist-IF/). Travaille sur `main`, commite et pousse à la fin. Pas de questions intermédiaires, pas de tour de vérification supplémentaire : lance les tests existants, vérifie que la page s'affiche, commite.

## 1. Objectif

Dans l'onglet **LIENS**, chaque lien (Flightradar24, SimBrief Dispatch, Waypoint Live, Claude) doit afficher **directement la page du site** (page de connexion ou page d'accueil, selon l'état de session) à l'intérieur de la checklist, dans un cadre intégré sous la carte du lien. Chaque carte porte un bouton **Agrandir** qui ouvre le site dans **une nouvelle fenêtre du navigateur** (pas dans la page, pas en remplaçant l'onglet de la checklist).

## 2. Comportement attendu

Pour chaque entrée de la liste des liens :

1. **Carte** : nom du site, domaine, bouton `Agrandir`, bouton `Replier/Déplier` pour l'aperçu.
2. **Aperçu** : une `<iframe>` chargée avec l'URL du site, hauteur fixe `70vh` minimum, largeur 100 %, `loading="lazy"`, attributs `referrerpolicy="no-referrer-when-downgrade"` et `allow="clipboard-write; fullscreen"`. Pas d'attribut `sandbox` (il casserait les connexions).
3. **Agrandir** : `window.open(url, '_blank', 'noopener,noreferrer,popup,width=1400,height=900')`. Une vraie fenêtre, pas un onglet. Si le navigateur bloque la fenêtre (`window.open` renvoie `null`), repli sur `window.open(url, '_blank', 'noopener')` (nouvel onglet).
4. **Déplier automatiquement** l'aperçu du premier lien à l'ouverture de l'onglet LIENS ; les autres sont repliés et se chargent au clic (évite 4 iframes lourdes en parallèle).
5. Conserver l'état plié/déplié par lien dans `localStorage` sous la clé `if-checklist-liens-v1`.

## 3. Repli obligatoire quand le site refuse l'intégration

Contrainte technique connue : **claude.ai, flightradar24.com et probablement simbrief.com interdisent l'affichage dans une iframe** (en-têtes `X-Frame-Options` / `Content-Security-Policy frame-ancestors`). Le navigateur affiche alors un cadre gris ou vide, sans erreur JavaScript exploitable. De plus, même quand l'iframe se charge, **les cookies de session du site ne sont pas envoyés dans un cadre tiers** (règles Chrome sur les cookies tiers) : l'utilisateur apparaîtra déconnecté dans l'aperçu alors qu'il est connecté dans un onglet normal. C'est pour cela que le bouton Agrandir est le chemin principal, l'aperçu est un confort.

Mets en place ce repli, sans tenter de contourner les en-têtes (pas de proxy, pas de service tiers) :

- Dans le fichier de données des liens, ajoute un champ par lien `apercu: true|false`. Valeurs de départ : `Flightradar24: false`, `SimBrief Dispatch: true`, `Waypoint Live: true`, `Claude: false`. Ces valeurs sont une hypothèse de départ : **teste chaque site dans Chrome** (charge la page, regarde si le cadre affiche le site ou reste vide, et lis la console pour `Refused to display ... in a frame`) et corrige les valeurs selon le résultat réel. Note le résultat par site dans le rapport.
- Quand `apercu` vaut `false` : pas d'iframe. À la place, un bloc « Ce site n'autorise pas l'affichage intégré. Ouvre-le dans une fenêtre. » avec le bouton Agrandir mis en avant.
- Quand `apercu` vaut `true` : iframe + une ligne discrète sous le cadre « Si le site te montre déconnecté ici, utilise Agrandir : la session est bien ouverte dans la fenêtre. »

## 4. Fichiers

- Le module JS qui rend l'onglet LIENS (repère-le dans `js/`, il affiche aujourd'hui nom + domaine) : ajoute le rendu des cartes, l'iframe, les deux boutons, l'état plié/déplié.
- Le fichier de données des liens : ajoute `apercu`.
- `css/style.css` : styles des cartes et du cadre, cohérents avec le reste de la page (fond sombre, bordures fines, même typographie que les autres onglets). Le bouton Agrandir reprend le style des boutons existants.
- `index.html` : **incrémente le jeton de cache** de toutes les références `?v=48` vers `?v=49` (feuille de style et scripts). Sans cela la page publiée garde l'ancien JS.
- `rapport_REV33.md` (ou la révision en cours) : ajoute une section « Onglet LIENS : aperçu et Agrandir » avec le résultat du test d'intégration pour chacun des 4 sites.

## 5. Contrôles avant commit

1. Les tests existants passent (`node` sur le dossier `tests/`).
2. Onglet LIENS : 4 cartes, Agrandir ouvre une nouvelle fenêtre pour chacune, l'aperçu se déplie et se replie, l'état est conservé au rechargement.
3. Aucune régression sur les autres onglets (CHARGER LE BRIEFING, IMPORTER L'OFP, A380-800 FMS, FMS AIRBUS).
4. Commit sur `main`, message : `Onglet LIENS : apercu integre et bouton Agrandir (v49)`, puis push.
