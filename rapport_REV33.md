# RAPPORT · REV 33

Consignes appliquées : `consignes_claude_code_REV33.md` du 31/10/2026. Celles du 29/10/2026 (`consignes_claude_code_retrait_checklist.md`) sont remplacées et n'ont pas été appliquées.

Décision de Milan prise en cours de tâche (31/10/2026) : les phases « Feuille SimBrief » et « OFP & cartouches » partent avec le reste de la checklist ; une seule exception, un bloc fixe « Chaînes d'équipement (§0.2 bis) » au panneau Valeurs (voir A.2).

## A.1 · Inventaire, avant toute modification

État de référence : commit `70041f1` (REV 32).

### Fichiers

| Fichier | Colonne | Motif |
|---|---|---|
| `js/data/phases.js` | CHECKLIST | `PHASES` (13 phases, 147 lignes à cocher) et `BLOCS_TYPE` (blocs `7.0.A` et `6.7`). Deux choses en sortaient pourtant côté SIMBRIEF : la liste des renvois § (`ALL_REFS`, voir `js/refs.js`), qui sert à reconnaître le dossier, et le mécanisme d'égalité sur `Type` |
| `js/progress.js` | CHECKLIST | Profil de vol SVG, compteur d'en-tête, barre et pourcentage du pied |
| `js/parser/registre.js` | SIMBRIEF | Registre, `REQUIRED`, contrôle de démarrage |
| `js/parser/labels.js` | SIMBRIEF | `MARQUEUR_SOURCE`, normalisation des libellés |
| `js/parser/validate.js`, `js/parser/tables.js`, `js/parser/extract.js` | SIMBRIEF | Lecture des cellules, `window.debugBriefing()` |
| `js/data/fields.js` | SIMBRIEF | `FIELDS`, 64 champs |
| `js/briefing.js` | SIMBRIEF | Chargement, dossier ou feuille, badge. Un seul appel côté checklist : `markRefs()` |
| `js/ports.js` | SIMBRIEF | Blocs aéroport et panneau d'identité |
| `js/alert.js` | SIMBRIEF | Bandeau, remplissage des cases |
| `js/values.js` | SIMBRIEF | Panneau Valeurs du vol |
| `index.html` | MIXTE | Voir blocs ci-dessous |
| `js/render.js` | MIXTE | `esc`, `estNil`, `normType`, `refreshValues` servent au panneau et aux portes ; tout le reste rend les phases |
| `js/refs.js` | MIXTE | `ALL_REFS`, `availableRefs`, `hasRef`, `loaded` servent à reconnaître le dossier et au message de chargement ; `md2html` sert à afficher un markdown ; le dépliage de section sous une ligne est de la checklist |
| `js/state.js` | MIXTE | `state.done`, `state.open`, `allOpen` et l'identifiant de ligne `id()` sont de la checklist ; valeurs, dossier et feuille sont SIMBRIEF |
| `js/dom.js` | MIXTE | Nœuds des phases, du profil, du compteur et du pied à côté des nœuds du panneau et des portes |
| `js/ui.js` | MIXTE | « Tout déplier » est de la checklist ; « Nouveau vol » efface les valeurs et décoche les cases ; `toast()` sert à tout |
| `js/main.js` | MIXTE | Démarrage : `render()` et `syncOpenBtn()` à côté du chargement |
| `css/style.css` | MIXTE | Règles des phases, du profil et du pied à côté de celles du panneau |
| `briefing.md`, archives REV, feuilles, gabarit | hors code | Traités à la partie B |
| `.github/`, `.vscode/`, `.cspell-mots.txt`, `.markdownlint.yaml`, `.nojekyll` | hors colonnes | Outillage, non touché |

### Blocs d'affichage de `index.html`

| Lignes (REV 32) | Bloc | Colonne |
|---|---|---|
| 27 | Compteur d'en-tête `hdrCount` | CHECKLIST |
| 29-35 | Profil de vol SVG | CHECKLIST |
| 41 | Bouton « Charger le briefing » | SIMBRIEF |
| 42 | Bouton « Valeurs du vol » | SIMBRIEF |
| 43 | Bouton « Tout déplier » | CHECKLIST |
| 44 | Bouton « Nouveau vol » | MIXTE (valeurs et cases) |
| 48-71 | Blocs aéroport et panneau d'identité | SIMBRIEF |
| 73 | Bandeau d'anomalie | SIMBRIEF |
| 75-79 | Panneau Valeurs du vol | SIMBRIEF (la phrase d'aide de la ligne 78 parle des lignes de la checklist) |
| 81 | Conteneur des phases `#phases` | CHECKLIST |
| 83-95 | Légende des couleurs | MIXTE (fait, piège, renvoi, WIP : lignes de checklist ; valeur saisie, NIL, terminal : cases) |
| 97-105 | Légende des sources SIM, WIP, RÉEL, MANQUE | CHECKLIST (marqueurs des lignes de séquence) |
| 108-114 | Pied : phase en cours, barre, pourcentage | CHECKLIST |
| 117 | Toast | SIMBRIEF |
| 128, 132 | Scripts `phases.js` et `progress.js` | CHECKLIST |

### Clés du registre

Aucune clé n'est propre à la checklist. Les 49 clés `required` sont les cellules des six cartouches, les autres sont des champs du formulaire SimBrief (§0) ; toutes ont leur case dans `FIELDS`. `route` existe dans `FIELDS` sans entrée au registre : elle est reconstruite depuis `_dep` et `_arr`.

**Les dix clés du cartouche ⑥ (REV 32) : oui, présentes au registre et dans `FIELDS`** (`clbinit`, `clbbas`, `clbias`, `clbmach`, `crzmach`, `desmach`, `desias`, `applisse`, `vfaf`, `vplancher`).

### Mesure de référence, avant modification

Exécutée dans Chrome headless sur la page réelle (runner greffé dans une copie d'`index.html`, retirée ensuite).

| Contrôle | REV 32, avant |
|---|---|
| Erreurs console au démarrage | aucune |
| `FIELDS` / `REQUIRED` / `ALL_REFS` | 64 / 49 / 35 |
| `briefing.md` | dossier reconnu, REV 32, 35 renvois sur 35, aucun bandeau |
| `feuille_simbrief_U21703_LFMN_LEIB_REV27.md` | feuille, 54 valeurs, 39/49 cellules, bandeau « Cartouche incomplet » sur les dix cellules du ⑥ (feuille REV 27, antérieure au ⑥) |
| `feuille_simbrief_EW9743_LSGG_EDDL_REV27.md` | idem, 54 valeurs, 39/49 |
| `gabarit_feuille_simbrief_REV32.md` | refusé, bandeau « Gabarit vierge » |
| Phases affichées / cases à cocher | 13 / 147 |
| Panneau Valeurs | 64 cases, 13 groupes |

## A.2 · Retrait de la checklist (commit `34e3c19`)

### Fichiers supprimés

- `js/data/phases.js` (322 lignes)
- `js/progress.js` (64 lignes)

### Blocs retirés dans les fichiers MIXTE (lignes avant retrait, REV 32)

| Fichier | Lignes | Bloc |
|---|---|---|
| `index.html` | 27 | compteur d'en-tête `hdrCount` |
| `index.html` | 29-35 | profil de vol SVG |
| `index.html` | 43 | bouton « Tout déplier » |
| `index.html` | 81 | conteneur `#phases` |
| `index.html` | 84-86, 88 | légende : fait, limite ou piège, renvoi au dossier, WIP (gardés : valeur saisie, NIL, terminal) |
| `index.html` | 97-105 | légende des sources SIM, WIP, RÉEL, MANQUE |
| `index.html` | 108-114 | pied : phase en cours, barre, pourcentage |
| `index.html` | 128, 132 | scripts `phases.js` et `progress.js` |
| `js/render.js` | 26-41, 46-53, 56-62 et 66-308 | pastilles `{{cle}}`, signature des blocs conditionnés, `blocTrace` et `window.debugBlocs`, `render()`, cochage, compteurs de phase, dépliage, défilement. Gardés : `esc`, `estNil`, `normType`, `refreshValues` |
| `js/refs.js` | 7-10 | calcul de `ALL_REFS` sur `PHASES`, remplacé par une liste figée (voir ci-dessous) |
| `js/refs.js` | 21, 23-55, 113-185 | `loaded`, `markRefs`, `section`, dépliage d'une section sous sa ligne, Échap. Gardés : `hasRef`, `availableRefs`, `md2html` |
| `js/state.js` | 16, 19, 52, 55, 84, 120 | `state.done`, `state.open`, `allOpen`, identifiant de ligne `id()` ; le stockage local n'écrit plus ni `done` ni `open` |
| `js/dom.js` | 10-20, 25 | nœuds des phases, du profil, du compteur, du pied et du bouton « Tout déplier » |
| `js/ui.js` | 9-18 | « Tout déplier » |
| `js/ui.js` | 21-31 | « Nouveau vol » ne décoche plus rien : il efface les valeurs, comme avant |
| `js/main.js` | 36-38 | `syncOpenBtn()` et `render()` au démarrage |
| `js/briefing.js` | 153 | appel à `markRefs()` |
| `js/ports.js` | 36-37 | commentaire qui renvoyait à `valSpan`, raccourci |

**`ALL_REFS` figé dans `js/refs.js`.** La reconnaissance du dossier compte les renvois § (`countRefs`, seuil `RENVOIS_DOSSIER = 20`). Cette liste se calculait sur les lignes de la checklist : supprimer `phases.js` sans la reprendre aurait fait lire `briefing.md` comme une feuille. Elle est reprise telle quelle, moins `7.0`, `7.0.A` et `7.0 bis` que la partie B retire : 32 renvois au lieu de 35.

**Jeton de cache passé de `?v=32` à `?v=33`** sur la feuille de style et les scripts, selon la règle écrite dans `index.html` : sans lui, un navigateur qui a déjà ouvert la page servirait l'ancien `render.js` avec le nouvel `index.html`.

### Bloc ajouté sur décision de Milan

« Chaînes d'équipement (§0.2 bis) », texte fixe en lecture seule, sans condition de type : **`index.html`, lignes 71-80** (commentaire 71-73, bloc 74-80), dans le panneau Valeurs, après la grille `#valGrid`. Quatre champs `readonly` : SDFGHRWY, LB1, A1B1C1D1L1O1S1, DAT/V RMK/SIMBRIEF. Leurs identifiants (`eq-…`) ne commencent pas par `f-` : ni le remplissage, ni « Nouveau vol », ni le stockage ne les touchent. Aucune clé au registre ni dans `FIELDS`.

### Clés retirées du registre et de `FIELDS`

Aucune. Aucune clé ne servait qu'à la checklist (voir A.1).

## A.3 · Onglet A380-800 (commit `eac87e6`)

⚠ **État actuel : l'onglet est visible en permanence**, quel que soit le type et même sans feuille chargée (commit `56ee405`, décision de Milan du 31/10/2026). `fmsActif()` renvoie toujours vrai. La condition A388 décrite ci-dessous et les contrôles A.3.5 plus bas sont ceux du commit `eac87e6` ; ils ne s'appliquent plus. Depuis la correction du bug d'onglets (dernière section), son ouverture et sa fermeture passent par le mécanisme commun `ONGLETS` de `js/ui.js`.

- `page_A380-800_FMS.md` ajouté à la racine, tel que fourni.
- `js/fms.js` (nouveau) : condition `normType(state.values.type) === 'A388'`, une égalité, aucune clé, retirée depuis (voir ci-dessus). `normType` est celui du bloc A21N : casse, tirets et espaces ne comptaient pas (`a388`, `A-388` ouvraient l'onglet, `A380` et `A388F` non).
- `index.html` : bouton « A380-800 FMS » dans la barre et panneau `#fmsSheet`. `js/dom.js` : trois nœuds. `js/render.js` : `refreshValues()` appelle `paintFms()`. `js/main.js` : `paintFms()` au démarrage.
- Le fichier est demandé au serveur à la première ouverture et rendu par `md2html` (le rendu qui servait aux sections du dossier). Il ne passe ni par `applyDoc` ni par `extractValues`. Ouverte depuis le disque sans serveur, la page affiche « introuvable » au lieu de deviner.

## Partie B · `briefing.md`, REV 32 vers REV 33

Archive : `briefing_prevol_IF_REV32.md` existait déjà et était identique octet pour octet à `briefing.md` (`cmp`). Gardé tel quel.

Toutes les étapes B.1 à B.11 sont appliquées, dans l'ordre. Une ancre ne correspondait pas au fichier :

- **B.2** demande de remplacer jusqu'à « la ligne `---` qui précède `## RÈGLE DE NON-RÉPÉTITION` ». Il n'y a pas de `---` à cet endroit dans la REV 32 : le changelog est suivi d'une ligne vide, puis du titre. Remplacé jusqu'au titre exclu, ligne vide gardée.

B.9 : les 12 retraits et ajouts ont tous trouvé leur ancre (12 substitutions comptées). B.10.3 : le bloc SYSTÈMES est retiré de son titre à la ligne « Ces trois réponses créent la ligne du registre » incluse. `briefing.md` passe de 1742 à 1494 lignes.

## Laissé en place, par doute ou par consigne

| Quoi | Où | Pourquoi |
|---|---|---|
| Phrase d'aide « Ces valeurs s'affichent dans les lignes de la checklist là où elles servent… » | `index.html`, panneau Valeurs | Elle décrit des lignes qui n'existent plus, mais Milan a demandé de ne rien modifier d'autre dans le panneau Valeurs |
| Règles CSS des phases, du profil, du pied, des pastilles `.ref` et `.it-tag` | `css/style.css` | Sans cible désormais, donc sans effet visible. Ni retirées ni modifiées : la consigne ne porte pas sur le style |
| `<meta name="description">` « … départ, croisière, arrivée et après-vol » et titre « CHECKLIST VOL » | `index.html` | Le titre reste juste (B.2 point 6) ; la description est à reprendre si Milan le souhaite |
| Nom des clés de stockage `if-checklist-v1`, `-doc-v1`, `-sheet-v1` | `js/state.js` | Les renommer ferait perdre les valeurs déjà enregistrées |
| §6.7 : « sur le modèle du §7.0, dormant en REV 20 puis rempli en REV 21 » | `briefing.md` ligne 1235 | Renvoi vers une section retirée. Absent de la partie B, donc inchangé (règle 2) |
| §8 : « … la lecture `GW − FOB` et le contenu de la checklist embarquée » | `briefing.md` ligne 1408 | Le paragraphe n'est pas dans la liste B.9.5 (« Garder tous les autres »). Il parle encore de la checklist embarquée comme d'un point à fermer |
| §8 POINTS OUVERTS : « Mémo `IR IN ALIGN` dans le build (§7 · ADIRS) » | `briefing.md` ligne 1396 | Non listé en B.9.3, et le §7 ADIRS existe toujours |

## Contrôles

Tous exécutés dans Chrome headless sur la page réelle (runner greffé dans une copie d'`index.html`, supprimée ensuite), pas déduits.

| Contrôle | Résultat |
|---|---|
| A.2.5 · la page charge `briefing.md`, sans bandeau | **passé** : dossier reconnu, 32 renvois sur 32, aucun bandeau, aucune erreur console ni erreur de page |
| A.2.5 · cellules des cartouches comme avant | **passé** : sur les deux feuilles REV 27, 54 valeurs et 39/49 cellules, avant comme après. Le bandeau « Cartouche incomplet » sur les dix cellules du ⑥ est identique avant et après : ces feuilles sont antérieures au cartouche ⑥. Gabarit toujours refusé |
| Panneau Valeurs | **passé** : 64 cases et 13 groupes identiques, plus le bloc des quatre chaînes d'équipement. Aucune phase, aucune case à cocher (0, contre 147 avant) |
| « Nouveau vol », panneau d'identité, stockage | **passé** : les valeurs s'effacent, le panneau s'ouvre, le stockage n'écrit plus `done` ni `open` |
| A.3.5 · `Type` = `A388` | **passé** : saisi à la main ou lu par le parseur dans une feuille, l'onglet apparaît. Ouvert, il affiche la page (14 titres, 12 tableaux) sans changer le dossier, la feuille, le badge, le bandeau ni les valeurs |
| A.3.5 · tout autre type | **passé** : A320, A380, A388F, type vide ou « Nouveau vol » : l'onglet disparaît, et se referme s'il était ouvert |
| B.12.1 · `grep -n "7\.0"` | **non conforme à la lettre**. Trois résultats : lignes 14 et 17, le changelog prescrit par B.2, qui nomme les sections retirées ; ligne 1235, le renvoi du §6.7 « sur le modèle du §7.0 » (voir tableau ci-dessus). Ce dernier est un vrai renvoi vers une section qui n'existe plus |
| B.12.2 · `grep -n "§7.A"` | **partiel** : trouve le renvoi du §2 (ligne 752), le changelog (16) et le point ouvert du §8 (1405), mais pas le titre : le titre prescrit par B.8 s'écrit `### 7.A · …`, sans §, comme tous les titres du dossier. Il est bien présent ligne 1351 |
| B.12.3 · la page charge la REV 33 | **passé** : sortie identique à la REV 32, sauf le libellé REV. §0, §A.4 et §A.5 identiques octet pour octet à la REV 32 (256, 197 et 129 lignes) |
| B.12.4 · LF | **passé** : aucun retour chariot dans `briefing.md`. Index git en LF pour tous les fichiers des trois commits |
| Règle 7 · tiret long | **passé** : aucun tiret long dans les lignes ajoutées par ces consignes |

~~Remarque hors périmètre : à 420 px de large, le bloc des portes déborde à droite.~~ **Rectifié le 31/10/2026 : ce débordement n'existe pas.** Chrome headless impose une largeur minimale de 500 px : à `--window-size=420` la page est mise en page sur 500 px, puis la capture est coupée à 420. Mesure faite : `scrollWidth` égal à `clientWidth`, aucun élément au-delà du bord.

**Non poussé à ce stade.** Deux contrôles de B.12 ne passent pas à la lettre, et le renvoi du §6.7 reste à trancher par Milan. Voir la section suivante.

## Quatrième commit · corrections en place, décisions de Milan du 31/10/2026

Aucune nouvelle REV : `briefing.md` reste en REV 33.

1. **§6.7** : « … pas pour être suivie — sur le modèle du §7.0, dormant en REV 20 puis rempli en REV 21. » devient « … pas pour être suivie. »
2. **§8** : le paragraphe qui mentionnait encore la checklist embarquée était bien celui qui commence par « ⚠ **Trois des quatre points ajoutés en REV 24 se ferment sans voler** ». Remplacé en entier par « ⚠ **Deux points du tableau se ferment sans voler** : une mise sous tension au parking suffit pour le mémo ADIRS et pour la lecture GW − FOB. »
3. **Phrase d'aide du panneau Valeurs** : « Ces valeurs sont celles à taper dans SimBrief et au FMS : elles sont lues dans la feuille de vol chargée, et une case corrigée à la main le reste pour tout le vol. » Rien d'autre ne change dans le panneau.
4. **CSS** : sélecteurs retirés de `css/style.css`, chacun vérifié absent d'`index.html` et de tous les scripts (recherche par nom de classe, puis contrôle à la main des noms ambigus : `done`, `ok`, `open`, `warn` n'apparaissent dans le code que comme attribut, propriété ou classe d'un autre élément) :
   - en-tête : `.count`, `.count b`
   - profil : `.profile`, `.profile svg`, `.pf-track`, `.pf-done`, `.node`, `.node circle`, `.node .ring`, `.node.done .ring`, `.node.active .ring`, `.node .num`, `.node.done .num`, `.node.active .num`, `.pf-label`
   - barres : `.bar`, `.bar span`
   - phases : `.phase`, `.phase.active`, `.ph-head`, `.ph-head:focus-visible`, `.ph-idx`, `.phase.complete .ph-idx`, `.ph-title`, `.ph-sub`, `.phase.complete .ph-title`, `.ph-count`, `.chev`, `.phase.open .chev`, `.ph-bar`, `.ph-body`, `.phase.open .ph-body`
   - lignes : `.item`, `.item:last-child`, `.item:nth-last-child(2)`, `.item:focus-visible`, `.box`, `.item.warn .box`, `.item.done .box`, `.item.done .box::after`, `.it-txt`, `.it-t`, `.item.warn .it-t::before`, `.it-wip`, `.item.wip .box`, `.item.done .it-wip`, `.it-ord`, `.item.done .it-ord`, `.item.sub`, `.item.sub .it-ord`, `.item.sub .it-t`, `.it-tag`, `.it-tag.t-wip`, `.it-tag.t-manque`, `.it-tag.t-reel`, `.it-tag.t-sim`, `.item.done .it-tag`, `.item.done .it-t`, `.it-d`, `.item.done .it-d`
   - pastilles : `.val`, `.val.empty`, `.val.nil`, `.ref`, `.ref:hover`, `.ref:focus-visible`, `.ref.ok`, `.ref.miss`, `.ref.miss:hover`, `.ref[aria-expanded="true"]`
   - section dépliée : `.sec`, `.sec-t`
   - pied : `.foot`, `.foot-in`, `.foot .lbl`, `.foot .bar`, `.foot .pct`
   - légende : `.legend-src`, `.legend-src .it-tag`

   Gardés parce qu'encore utilisés : `.md` et `.empty-state` (onglet A380), `.legend`, `.lg-nil`, `.lg-term`, `.ports.open`, `.btn.on`. En-tête de la feuille de style mis à jour. Après retrait, une nouvelle recherche ne trouve plus aucun sélecteur de classe sans usage. Les variables de couleur (`--green`, `--magenta`, `--violet`) et le `padding-bottom` du corps, prévu pour le pied, restent : ce ne sont pas des sélecteurs.
5. **Meta description** : « Valeurs de saisie SimBrief et FMS pour Infinite Flight, lues dans la feuille de vol. »
6. **Jeton de cache** : laissé à `?v=33`.

### Contrôles du quatrième commit

| Contrôle | Résultat |
|---|---|
| `grep -n "7\.0" briefing.md` | **passé** : deux résultats, lignes 14 et 17, le changelog REV 33 prescrit en B.2, qui nomme les sections retirées. Plus aucun renvoi vers une section supprimée |
| `grep -n "7\.A" briefing.md` | **passé** : titre (ligne 1351), renvoi du §2 (752), plus le changelog (16) et le point ouvert du §8 (1405) |
| Page rechargée en Chrome headless | **passé** : dossier REV 33 reconnu, 32 renvois sur 32, aucun bandeau, aucune erreur. Onglet A380 visible pour `A388` (saisi ou lu dans une feuille), absent pour A320, A380, A388F et type vide. Sortie identique à celle du troisième commit. Capture vérifiée : rendu intact |
| LF | **passé** : aucun retour chariot dans les fichiers modifiés |
| Tiret long dans le texte ajouté | **passé** : aucun |

### Occurrences restantes de « checklist » (`grep -i`), non corrigées

Aucune n'est couverte par les points 3 à 5.

| Fichier:ligne | Texte |
|---|---|
| `index.html:9` | `<title>CHECKLIST VOL — Infinite Flight</title>` |
| `index.html:24` | `<div class="brand">Checklist vol</div>` |
| `css/style.css:2` | `CHECKLIST VOL — feuille de style unique` (commentaire) |
| `js/refs.js:7` | `REV 33 · LA LISTE DES RENVOIS NE SORT PLUS DE LA CHECKLIST` (commentaire) |
| `js/refs.js:9` | `checklist. Elle ne sert plus a aucune pastille : …` (commentaire) |
| `js/refs.js:12` | `checklist les citait a la REV 32, …` (commentaire) |
| `js/render.js:6` | `REV 33 · la checklist de vol est retiree : …` (commentaire) |
| `js/state.js:12-14` | clés de stockage `if-checklist-v1`, `if-checklist-doc-v1`, `if-checklist-sheet-v1` |
| `js/values.js:42` | `/* saisie : on rafraichit les pastilles, on ne reconstruit pas la checklist */` |
| `js/data/fields.js:9` | `t : ligne de checklist · d : detail · r : renvoi · w : point de vigilance` (commentaire) |
| `js/data/fields.js:37` | `clair dans la ligne de checklist, pas ici. */` (commentaire) |

Tous les contrôles passent : les quatre commits sont poussés.

## Bug d'onglets · Valeurs du vol et A380-800 FMS surlignés ensemble

**Constat en ligne (Milan)** : après un passage par « A380-800 FMS », un clic sur un autre onglet ne changeait pas de page, ou changeait la page sans retirer la surbrillance d'A380-800 FMS. Capture : « Valeurs du vol » et « A380-800 FMS » surlignés en même temps, contenu Valeurs du vol affiché.

**Cause.** Les deux boutons étaient deux bascules indépendantes, chacune avec son propre état : `js/values.js` ouvrait ou fermait `#valuesSheet`, `js/fms.js` ouvrait ou fermait `#fmsSheet`, et aucun ne fermait l'autre. D'où deux défauts :
- les deux panneaux pouvaient être ouverts et surlignés ensemble ; « Valeurs du vol », placé au-dessus, cachait alors le panneau A380 qu'on venait de demander, poussé plus bas hors de vue ;
- un clic sur un bouton déjà ouvert le refermait : le clic n'affichait rien.

**Reproduction en Chrome headless, code d'avant la correction.** Page réelle, dossier REV 33 chargé, aucun bandeau. « Surlignés » = boutons portant la classe `on` ; « vu en premier » = premier panneau ouvert dans l'ordre de la page.

| Clic | Surlignés | Panneaux ouverts | Vu en premier |
|---|---|---|---|
| départ | aucun | aucun | aucun |
| 1 · Valeurs du vol | Valeurs du vol | Valeurs du vol | Valeurs du vol |
| 2 · A380-800 FMS | **Valeurs du vol + A380-800 FMS** | **les deux** | **Valeurs du vol** (le défaut de la capture) |
| 3 · Valeurs du vol | A380-800 FMS | A380-800 FMS | A380-800 FMS (le clic sur Valeurs a **fermé** Valeurs) |
| 4 · A380-800 FMS | aucun | aucun | **aucun** (le clic a fermé l'onglet demandé) |
| 5 · Charger le briefing | aucun | aucun | aucun ; sélecteur de fichier ouvert |
| 6 · A380-800 FMS | A380-800 FMS | A380-800 FMS | A380-800 FMS |
| 7 · Nouveau vol (confirmé) | A380-800 FMS | A380-800 FMS | A380-800 FMS ; valeurs effacées |

**Correction.** Un seul mécanisme pour les deux onglets, `ONGLETS` dans `js/ui.js` : un clic sur un onglet ferme tous les autres et ouvre le sien, toujours. L'onglet A380 n'a plus d'état propre : son ouverture, sa fermeture et sa surbrillance passent par ce mécanisme, comme Valeurs du vol. Ce qui reste propre à chaque onglet se limite à ce qu'il fait à l'ouverture : focus sur la première case (`valuesOuvert`, `js/values.js`), chargement unique de la page FMS (`fmsOuvert`, `js/fms.js`). « Charger le briefing » et « Nouveau vol » sont des actions sans panneau : inchangés.

⚠ **Un changement de comportement en découle** : un second clic sur l'onglet déjà ouvert ne le referme plus. C'était la seconde cause du bug (clic 4 ci-dessus) ; la garder aurait laissé un clic sur un onglet ne rien afficher, contre la consigne « un clic sur n'importe quel onglet affiche toujours son contenu ». Conséquence : une fois un onglet ouvert, l'un des deux panneaux reste toujours affiché.

**Même séquence après correction.**

| Clic | Surlignés | Panneaux ouverts |
|---|---|---|
| 1 · Valeurs du vol | Valeurs du vol | Valeurs du vol |
| 2 · A380-800 FMS | A380-800 FMS | A380-800 FMS |
| 3 · Valeurs du vol | Valeurs du vol | Valeurs du vol |
| 4 · A380-800 FMS | A380-800 FMS | A380-800 FMS |
| 5 · Charger le briefing | A380-800 FMS | A380-800 FMS ; sélecteur de fichier ouvert |
| 6 · A380-800 FMS | A380-800 FMS | A380-800 FMS |
| 7 · Nouveau vol (confirmé) | A380-800 FMS | A380-800 FMS ; valeurs effacées |

Puis six allers-retours A380-800 FMS / Valeurs du vol : à chaque clic un seul onglet surligné, et le bon contenu (12 tableaux FMS, ou 64 cases). Un second clic sur Valeurs du vol ouvert le laisse ouvert, focus sur la première case. Aucune erreur.

**Autres changements du même commit.** Jeton de cache passé à `?v=35` (18 références). `briefing.md` §7.A, corrections en place sans nouvelle REV : le paragraphe « CONDITION D'ENTRÉE » devient « La page en ligne affiche l'onglet A380-800 FMS en permanence ; son contenu ne s'applique qu'aux vols sur A388. », et « affichée par la page en ligne quand `Type` vaut `A388` » devient « affichée par la page en ligne dans l'onglet A380-800 FMS ».

## Onglet A380-800 FMS · valeurs du vol chargé en tête

Corrections en place, pas de nouvelle REV. Jeton de cache passé à `?v=36` (18 références).

**Ce qui change.** En tête de l'onglet, sous le titre « À taper pour ce vol », le tableau de la section `## SAISIE FMS A388` de la feuille chargée, groupé par page FMS dans l'ordre du tableau, la saisie en gros à droite. Dessous, tout le texte qui suit le tableau jusqu'à la fin de la section : sur la feuille QFA7 ce sont deux paragraphes, « Centrage : … » et « **Chargement dans IF.** … », affichés tous les deux. Sans feuille, ou sans cette section : « Aucune valeur FMS dans la feuille chargée. » La page de méthode passe dessous, repliée par défaut sous « Méthode, champ par champ » (élément `details` natif, dépliable au clic et au clavier).

**Où.** `js/fms.js` : `saisieFms()` lit la section dans le texte brut de la feuille, `paintFmsVol()` l'affiche ; appelée par `paintFms()`, donc à chaque chargement de feuille et au démarrage, sans relire la feuille à chaque frappe. `index.html` : bloc `#fmsVol` et `details.fms-methode` dans `#fmsSheet`. `js/dom.js` : nœud `fmsVol`. `css/style.css` : règles `.fms-*`.

**Le parseur n'y touche pas.** Aucune clé au registre ni dans `FIELDS`, aucune validation. Le parseur des cartouches ignorait déjà ce tableau avant la modification (« tableau ignoré (3 colonnes) », sans bandeau) : mesuré sur la feuille QFA7 avant et après, lecture identique.

**`page_A380-800_FMS.md` §12** : dernière phrase remplacée par « Masse à vide IF relevée le 31/10/2026 : 276 630 kg. Le ZFW se force désormais sur cette valeur. »

### Contrôles

| Contrôle | Résultat |
|---|---|
| Feuille `feuille_QFA7_YSSY-KDFW_REV33.md` chargée | **passé** : 28 lignes, de « INIT · ALTN · KIAH » à « GA · TRANS / EO ACCEL · 18000 / 3700 », identiques une à une au tableau de la feuille ; huit pages dans l'ordre INIT, FUEL&LOAD, DEPARTURE, T.O, CLB, DES, APPR, GA ; les deux paragraphes affichés ; méthode repliée |
| Sans feuille | **passé** : « Aucune valeur FMS dans la feuille chargée. », méthode repliée puis dépliée au clic |
| Feuille sans la section (U21703) | **passé** : même message |
| Cartouches et bandeaux | **passé** : QFA7 lue à l'identique avant et après (49/49, 64 valeurs, aucun bandeau) ; suite complète sur le dossier et les feuilles du dépôt identique au commit précédent ; dossier REV 33 reconnu, aucun bandeau, aucune erreur |
| Rendu | capture à 500 px : valeurs lisibles, aucun débordement mesuré |
| LF, tiret long | **passé** |

La feuille QFA7 a servi de test depuis `Downloads` ; elle n'est pas ajoutée au dépôt.

## Consignes « onglet A380-800 FMS » du 31/10/2026 · nouvelle page de méthode

Les points 3 et 4 de ces consignes (valeurs du vol en tête, méthode repliée, aucune lecture par le parseur) étaient déjà en place depuis le commit `94d484f` ; le mécanisme d'onglets du commit `ed63eb2` n'est pas touché, le jeton reste à `?v=36` (aucun script ni style modifié). `briefing.md` n'est pas modifié.

**Seul changement : `page_A380-800_FMS.md` remplacé par la version fournie**, copiée telle quelle (`cmp` identique au fichier fourni, LF). 225 lignes : accès aux pages et clavier KCCU, boutons de l'INIT, MIN FUEL AT DEST, TRANS en CLB et APPR, masses relevées au §13, points ouverts au §14. Elle remplace la phrase du §12 modifiée au commit précédent, qui n'existe plus sous cette forme.

### Contrôles

| Contrôle | Résultat |
|---|---|
| 1 · Nouvelle feuille QFA7 chargée | **passé** : 33 lignes, de « INIT · Première action · appuyer sur SIMBRIEF REQUEST » à « GA · TRANS / EO ACCEL · 18000 / 3700 », identiques une à une au tableau de la feuille ; puis les deux paragraphes. Feuille lue à 49/49, 64 valeurs, aucun bandeau |
| 2 · Sans feuille | **passé** : « Aucune valeur FMS dans la feuille chargée. » |
| 3 · Méthode | **passé** : repliée à l'ouverture, dépliée au clic ; nouvelle page rendue (16 titres, 15 tableaux) |
| 4 · Page rechargée | **passé** : dossier REV 33 reconnu, aucun bandeau, cartouches identiques au commit précédent, séquence de clics du bug d'onglets refaite : un seul onglet actif à chaque clic |
| LF | **passé** |

## Onglet A380-800 FMS · trois styles selon la cellule Saisie

Jeton de cache passé à `?v=37` (18 références). Convention lue seulement dans le tableau « À taper pour ce vol », par `saisieDd()` dans `js/fms.js` ; rien dans le parseur des cartouches, aucune clé au registre ni dans `FIELDS`. Règles `dd.ctl`, `dd.vide` et `.fms-tag` dans `css/style.css`. Rien d'autre ne change dans l'onglet.

| Cellule Saisie | Affichage |
|---|---|
| commence par « contrôle : » | préfixe retiré, étiquette « contrôle » à gauche, valeur en 14 px gris |
| vaut exactement « vide » | « laisser vide », 12,5 px gris |
| tout le reste | inchangé : 20 px, cyan, c'est ce qu'on tape |

### Contrôles, feuille `feuille_QFA7_YSSY-KDFW_REV33_v3.md`

| Contrôle | Résultat |
|---|---|
| Lignes affichées | **passé** : 79, identiques au tableau de la feuille |
| Lignes par style | **48 à taper, 22 « contrôle », 9 « laisser vide »** ; décompte identique à celui de la feuille source (22 cellules « contrôle : », 9 cellules « vide ») |
| `INIT · FLT NBR` | **passé** : style contrôle, étiquette « contrôle », valeur « QFA7 », 14 px gris |
| `FUEL&LOAD · JTSN GW` | **passé** : « laisser vide », 12,5 px gris |
| `FUEL&LOAD · ZFW · 317.8` | **passé** : inchangé, 20 px cyan |
| Préfixe résiduel | **passé** : aucune valeur affichée ne contient encore « contrôle » |
| Page rechargée | **passé** : dossier REV 33 reconnu, aucun bandeau, feuille QFA7 à 49/49, suite complète et séquence d'onglets identiques au commit précédent, aucune erreur |
| LF | **passé** |

## REV 34 · consignes du 31/10/2026

Consignes `consignes_claude_code_REV34.md`. Feuille de test `feuille_QFA7_YSSY-KDFW_REV33_v4.md`, prise dans `Downloads`, non ajoutée au dépôt.

### A · Page en ligne (premier commit)

- `page_A380-800_FMS.md` remplacé par la version fournie, copié tel quel (`cmp` identique, LF, aucun tiret long). Nouveau §15 : gabarit de 79 lignes de la section SAISIE FMS A388.
- Sous « À taper pour ce vol » : le compte des lignes lues (« 79 lignes »). Si ce compte diffère du nombre attendu, à côté en orange : « attendu : 79 (gabarit §15) ».
- Le nombre attendu n'est pas écrit dans le code : `fmsAttendu()` (`js/fms.js`) le lit dans la phrase « N lignes » de la section `## 15.` de la page de méthode. Cette page se charge à la première ouverture de l'onglet ; tant qu'elle n'est pas chargée, ou si elle est introuvable (page ouverte hors serveur), aucun écart n'est signalé, faute de référence.
- Aucune clé au registre ni dans `FIELDS`. Règles `.fms-compte` et `.fms-ecart` dans `css/style.css`. Jeton de cache passé à `?v=38` (18 références).

| Contrôle | Résultat |
|---|---|
| C.2 · feuille v4 | **passé** : « 79 lignes », aucune alerte ; « INIT · CPNY RTE » en style contrôle, valeur NONE ; « INIT · ALTN RTE » en grand cyan (20 px), valeur « route de dégagement de l'OFP, via ALTN RTE SEL » ; cartouches 49/49, aucun bandeau |
| C.3 · feuille v2 (`feuille_QFA7_YSSY-KDFW_REV33_v2.md`, 33 lignes) | **passé** : « 33 lignes », alerte « attendu : 79 (gabarit §15) » en orange |
| Nombre attendu lu dans la page | **passé** : la phrase du §15 modifiée en mémoire à « 33 lignes », l'alerte disparaît sur la même feuille v2 |
| Onglets, page rechargée | **passé** : séquence de clics inchangée, un seul onglet actif ; suite complète identique au commit précédent, hors nouvelle page (17 titres, 16 tableaux) |
| LF | **passé** |

### B · `briefing.md`, REV 33 vers REV 34 (second commit)

Archive : `briefing_prevol_IF_REV33.md`, copie octet pour octet de `briefing.md` avant modification, corrections en place de la REV 33 comprises.

- B.1 : en-tête `**REV 34**` et pied `**FIN · REV 34 · Simulation uniquement**`.
- B.2 : bloc `## CE QUI CHANGE DEPUIS LA REV 32` remplacé jusqu'à `## RÈGLE DE NON-RÉPÉTITION` exclu, ligne vide gardée.
- B.3 : §A.6 inséré après la fin du §A.5. Le §A.5 se termine par un `---`, suivi d'un second `---` qui ferme la partie A avant `# PARTIE B · DOSSIER` ; le §A.6 est placé entre les deux, comme le §A.5 suit le §A.4 : `---`, §A.6, `---`.
- B.4 : phrase ajoutée à la fin du paragraphe « La saisie complète, onglet par onglet… » du §7.A.

Le diff complet contre l'archive ne retire que 11 lignes, toutes visées par B.1, B.2 et B.4.

| Contrôle | Résultat |
|---|---|
| C.1 · `grep -n "A.6" briefing.md` | **passé** : table des changements (lignes 14 et 15), titre du §A.6 (453), renvoi du §7.A (1373) |
| Sections protégées | **passé** : §0, §A.4 et §A.5 identiques octet pour octet à la REV 33 ; 49 cellules inchangées ; parseur non modifié |
| C.4 · page rechargée | **passé** : REV 34 reconnue (32 renvois sur 32), aucun bandeau, aucune erreur ; suite complète identique au premier commit sauf le libellé REV ; feuille QFA7 à 49/49 ; séquence d'onglets : un seul onglet actif à chaque clic |
| C.5 · LF, tiret long | **passé** : aucun retour chariot, aucun tiret long dans les lignes ajoutées |

À signaler, hors consignes : le §7.A dit toujours « Relevée sur 23 captures du FMS 1 », alors que la page de méthode en annonce désormais 26. Non modifié (règle 3).

Tous les contrôles passent : les deux commits sont poussés.

## Format de saisie A380 · consignes du 31/10/2026

Consignes `consignes_claude_code_A380_format.md`, sans nouvelle REV (`briefing.md` reste en REV 34). Motif : `6.5 / 00:40` et `5.5 / 00:30` ont produit FORMAT ERROR au FMS, ALTN et FINAL étant deux cases chacune et le clavier KCCU n'ayant pas de deux-points ; le ZFW importé ne correspondait pas à l'avion chargé.

- `page_A380-800_FMS.md` remplacé par `page_A380-800_FMS_v2.md`, tel quel (`cmp` identique). Le gabarit §15 garde 79 lignes ; ALTN et FINAL y sont une seule valeur en tonnes, sans temps.
- Une correction provisoire du gabarit, faite plus tôt dans la session (temps écrits « 0040 » / « 0030 ») et jamais commitée, est écrasée par cette version : elle était fausse, les cases de temps restent vides.
- `briefing.md` §7.A : « Relevée sur 23 captures du FMS 1 » devient « Relevée sur 26 captures du FMS 1 ».
- Jeton de cache passé à `?v=39` (18 références). Code, parseur, registre et `FIELDS` inchangés.

| Contrôle | Résultat |
|---|---|
| 1 · feuille `feuille_QFA7_YSSY-KDFW_REV34_v2.md` | **passé** : « 79 lignes », aucune alerte ; FUEL&LOAD · ALTN « 6.5 », FUEL&LOAD · FINAL « 5.5 » ; aucune valeur avec une barre ou un deux-points dans la page FUEL&LOAD ; feuille REV 34 à 49/49, 64 valeurs, aucun bandeau |
| 2 · méthode dépliée | **passé** : le §4 contient « Une case, une valeur » |
| 3 · `grep -n "23 captures" briefing.md` | **passé** : aucun résultat |
| 4 · page rechargée | **passé** : REV 34 reconnue, aucun bandeau, aucune erreur ; suite complète identique au commit précédent |
| 5 · LF, tiret long | **passé** |

## Page A380-800 FMS v3 · routes CPNY RTE et ALTN RTE

Correction en place, sans nouvelle REV ; `briefing.md` reste en REV 34 et n'est pas modifié.

- `page_A380-800_FMS.md` remplacé par `page_A380-800_FMS_v3.md`, tel quel (`cmp` identique). Trois lignes changent : §3 CPNY RTE (NONE, la route du jour étant chargée par SIMBRIEF REQUEST) et ALTN RTE (route réelle la plus déposée entre destination et dégagement, analyse des routes IFR FlightAware, à défaut celle de l'OFP), et la ligne ALTN RTE du gabarit §15. Le gabarit garde 79 lignes.
- Jeton de cache passé à `?v=40` (18 références). Code, parseur, registre et `FIELDS` inchangés.

| Contrôle | Résultat |
|---|---|
| Feuille `feuille_QFA7_YSSY-KDFW_REV34_v3.md` | **passé** : « 79 lignes », aucune alerte (attendu lu dans la page : 79) ; « INIT · ALTN RTE » affiche DARTZ9 TORNN GUSHR3 en 20 px cyan ; « INIT · CPNY RTE » en style contrôle, NONE ; feuille REV 34 à 49/49, 64 valeurs, aucun bandeau |
| Page rechargée | **passé** : REV 34 reconnue, aucun bandeau, aucune erreur ; suite complète identique au commit précédent |
| LF, tiret long | **passé** |

## Onglet « Dernière REV » · briefing publié à copier ou télécharger

Ajout d'interface, sans nouvelle REV ; `briefing.md` reste en REV 34 et n'est pas modifié.

- Nouvel onglet `Dernière REV` (`js/rev.js`) : à chaque ouverture, `briefing.md` est redemandé au serveur (`cache: no-store`). Pousser un nouveau `briefing.md` sur `main` suffit donc pour que l'onglet montre la nouvelle REV, sans autre étape.
- Deux actions : **Copier** (presse-papiers, avec repli `execCommand` hors https) et **Télécharger .md**, nommé `briefing_prevol_IF_REVnn.md` d'après le premier « REV nn » du document. Aperçu rendu, replié.
- Le fichier n'est pas lu par le parseur : ni badge, ni dossier chargé, ni feuille, ni cases ne bougent. L'onglet entre dans `ONGLETS` (`js/ui.js`) : un seul onglet ouvert à la fois.
- Jeton de cache passé à `?v=41` (19 références : `js/rev.js` s'ajoute avant `js/ui.js`). Parseur, registre et `FIELDS` inchangés.

## Onglet « Liens »

Ajout d'interface, sans nouvelle REV ; `briefing.md` n'est pas modifié.

- Nouvel onglet `Liens`, statique (écrit en dur dans `index.html`) : Flightradar24, SimBrief Dispatch, Waypoint Live, Claude (nouvelle conversation). Chaque lien s'ouvre dans un nouvel onglet du navigateur (`target="_blank"`, `rel="noopener noreferrer"`) ; aucune donnée du vol n'est transmise.
- L'onglet entre dans `ONGLETS` (`js/ui.js`) : un seul onglet ouvert à la fois.
- Jeton de cache passé à `?v=42` (19 références). Parseur, registre et `FIELDS` inchangés.

## Onglet « FMS Airbus » · tutoriel MCDU en 92 captures

Consignes `consignes_claude_code_FMS_Airbus.md`. Ajout d'interface, sans nouvelle REV ; `briefing.md` reste en REV 35 et n'est pas modifié. Parseur, registre et `FIELDS` inchangés.

- Fichiers fournis, ajoutés tels quels : `img/fms-airbus/fms-airbus-01.jpg` à `fms-airbus-92.jpg` (92 fichiers, 16 Mo, originaux non recompressés), `js/data/fms_airbus.js`, `js/fmsairbus.js`.
- Nouvel onglet `FMS Airbus`, juste après `A380-800 FMS` dans la barre. Le contenu se construit une seule fois, à la première ouverture (`fmsAirbusOuvert()`) : 11 bandeaux `details`, fermés par défaut, une étape par capture, numérotées de 1 à 92. Les images sont en chargement différé (`loading="lazy"`) : aucune n'est téléchargée tant que son bandeau reste fermé.
- Un clic sur une capture ouvre le fichier original dans un nouvel onglet (`target="_blank"`, `rel="noopener"`).
- L'onglet entre dans `ONGLETS` (`js/ui.js`), après A380-800 FMS : un seul onglet ouvert à la fois. Nœuds `btnFmsAirbus`, `fmsAirbusSheet` et `fmsAirbusBody` dans `js/dom.js`, règles `.fa-*` dans `css/style.css`.
- Jeton de cache passé à `?v=45` (21 références : `js/data/fms_airbus.js` après `js/data/fields.js`, `js/fmsairbus.js` après `js/rev.js`).

Mesuré dans Chrome headless sur un export LF de l'index, identique à ce qui est poussé, puis la même mesure sur HEAD pour comparer.

| Contrôle | Résultat |
|---|---|
| 1 · Ouverture | **passé** : 11 bandeaux, tous fermés ; aucune erreur ni avertissement console, erreurs de ressource comprises |
| 2 · Étapes et images | **passé** : 92 étapes, `document.querySelectorAll('.fa-img img')` donne 92 éléments, `naturalWidth > 0` pour les 92, tous en 2576 × 1184 ; numéros 1 à 92 consécutifs, fichiers 01 à 92 dans l'ordre ; étapes par bandeau : 14, 7, 8, 4, 14, 4, 3, 4, 3, 15, 16 |
| 3 · Clic sur une capture | **passé** : 92 liens dont le `href` est le fichier de l'image, tous en `target="_blank"` ; clic simulé sur la capture 45 : lien vers `fms-airbus-45.jpg`, non bloqué par la page. L'ouverture effective du nouvel onglet ne s'observe pas en headless |
| 4 · Onglets, page rechargée | **passé** : séquence de 12 clics sur les cinq onglets, un seul actif à chaque clic ; contenu construit une seule fois ; dossier REV 35 reconnu (32 renvois sur 32), aucun bandeau ; `header` et `main`, hors nœuds FMS Airbus, identiques nœud pour nœud à HEAD |
| Rendu | capture à 500 px : images en pleine largeur (427 px), aucun débordement mesuré (`scrollWidth` égal à `clientWidth`) |
| 5 · LF, tiret long | **passé** : aucun retour chariot dans les fichiers modifiés ou ajoutés ; aucun tiret long dans les lignes ajoutées. Les 7 tirets longs déjà présents (`<title>` et un commentaire d'`index.html`, 5 commentaires de `style.css`) ne sont pas touchés |

À signaler, hors consignes : dans la copie de travail, `briefing.md` est en CRLF depuis un checkout antérieur. Ouverte en local depuis le disque, la page ne reconnaîtrait pas le dossier. Le dépôt et le site servent du LF ; fichier non modifié.

## Décodeur OFP SimBrief · import JSON, colonne OFP et export des sections SAISIE FMS

Consignes `consignes_claude_code_decodeur_OFP.md`. Ajout d'interface, sans nouvelle REV ; `briefing.md` reste en REV 37 et n'est pas modifié. Parseur, registre et `FIELDS` inchangés, aucune clé ajoutée.

- Bouton **Importer l'OFP** après Charger le briefing : Pilot ID mémorisé (`if-checklist-pilot-v1`), sinon `prompt()` pré-rempli avec `Pilot ID` des valeurs du vol ; un seul appel par clic à `xml.fetcher.php?userid=…&json=v2&client=saisie-vol-if`, jamais au chargement. Un alias non numérique part en `username`.
- Un `.json` chargé par Charger le briefing (ou glissé) part vers le décodeur, par son extension ou par un texte qui commence par `{` : ni `applyDoc`, ni parseur, ni badge REV.
- `js/ofp.js` : lecture tolérante du JSON (navlog et alternate en tableau ou en objet, nombres en chaîne, TLR absent), formats, lignes, export. `state.ofp` garde l'**objet normalisé** (clé `if-checklist-ofp-v1`), pas le JSON brut : ni le Pilot ID ni le nom du capitaine ne sont stockés. Pastille `OFP <indicatif> · <jj><MMM>` après celles du dossier et de la feuille.
- `js/data/ofp_map.js` : les deux tables, 39 et 79 entrées, chargeables par Node. Libellés recopiés des gabarits ; le test les relit dans `briefing.md` §2.5 et `page_A380-800_FMS.md` §15 et les compare à l'octet.
- Onglets : colonne OFP à côté de la colonne feuille (`__` sans feuille), mêmes trois styles avec un libellé `OFP`, `NIL` en style vide ; une ligne dont les deux valeurs diffèrent porte `ecart` (fond ambre léger). Sous la liste : origine de l'OFP, notes, boutons **Copier la section SAISIE FMS** et **Télécharger la section .md** (`saisie_fms_<indicatif>_<orig>-<dest>.md`).
- Nouveau vol efface l'OFP et sa pastille ; le Pilot ID reste.
- `.gitignore` : `exemples_simbrief/*` avec l'exception `!exemples_simbrief/README.md`. La forme `exemples_simbrief/` de la consigne exclut le dossier entier, et git ne laisse alors réinclure aucun fichier dedans : le README n'aurait pas été commité.
- Jeton de cache passé à `?v=47` (23 références : `js/data/ofp_map.js` après `js/data/fms_airbus.js`, `js/ofp.js` après `js/values.js`, donc après `state.js` et `dom.js`, et avant `briefing.js`).

### Consigne et dossier en désaccord : le dossier gagne

| Point | Consigne | Retenu, d'après le gabarit |
|---|---|---|
| Modes famille A320 | ZFW, BLOCK, V1, VR, V2, FLAPS/THS, FLEX TO TEMP, ILS, TRANS LVL, LDG CONF et CRS en saisie ; CRZ FL en contrôle | le §2.5 écrit « contrôle : » pour les onze premiers et pas pour CRZ FL : modes du gabarit, vérifiés par le test |
| Première action, famille A320 | `appuyer sur SIMBRIEF IMPORT` | texte du §2.5 : `importer le vol SimBrief, puis relire la vue de briefing (§2.1)` (la consigne renvoie elle-même au gabarit) |
| CRZ TEMP, famille A320 | cellule `FL###/<temp>` (§5 ligne 8) | format `-##` du §2.5, soit `-58`, valeur que le §8 de la consigne attend aussi |
| Coordonnées du TOC | exemple 46.58, 11.64 donne `4635N/01138E` | sur les vraies valeurs 46.579186, 11.641828 : `4635N/01139E` (38,51 minutes arrondies) |

### Tranché par la page, faute de règle

- TLR absent : toutes les lignes de performances en `NIL`, y compris PACKS, ANTI-ICE et CONF. Les défauts `ON`, `OFF` et `FULL` ne servent que si le TLR est là et le champ vide. Une note de prose le dit.
- Réponse 400 : le Pilot ID mémorisé est oublié et redemandé au clic suivant, sinon un identifiant faux bloquait l'import pour de bon. Autre statut : toast `SimBrief indisponible (HTTP n)`.
- OFP en livres (`params.units`) : masses converties en kg, avec une note. METAR : vent en MPS converti en kt, QNH en pouces converti en hPa, motifs ancrés sur un groupe entier (une RVR `R09/0600` n'est pas lue comme température).
- Composante de vent nulle : `TL000`. SID et STAR sans `general` : premier fix de procédure avant le TOC, dernier après le TOD. Route sans SID : le premier point compte parmi les points hors airway.
- Type sans gabarit : le message de la consigne, et la section de la feuille reste affichée si elle existe. OFP de l'autre famille : la feuille s'affiche comme avant, avec une ligne qui renvoie à l'autre onglet.
- Barres admises par le test : la liste de la consigne, plus `ddd/ff` (vent METAR, format du §4) et `OFF/APU` (valeur du §15).
- Export : sous le tableau, « Valeurs à confirmer à l'écran » avec les notes et leur marqueur (`[OFP]`, `[CALC]`, `[SIM]`), puis le paragraphe « Chargement dans IF » du gabarit, comme le demande le §A.6.

### Contrôles

Mesuré dans Chrome headless, page servie en local (`http://127.0.0.1`) depuis un export LF de l'index, identique à ce qui est poussé ; la même mesure sur HEAD pour le contrôle 7.

| Contrôle | Résultat |
|---|---|
| 1 · Import, page sans feuille | **passé** : `prompt` affiché, appel `userid=1312837&json=v2&client=saisie-vol-if` **non bloqué par le navigateur (CORS ouvert)**, OFP N388SB LFPG-DXXX importé, pastille `OFP N388SB · 29NOV`, onglet A380-800 FMS à 79 lignes depuis l'OFP seul. Repli fichier : `DLH860_EDDM-LFMN_A20N_v2.json`, 39 lignes dans FMS Airbus, deux boutons d'export. Aucune erreur console. SimBrief a reçu deux appels réels : un premier lancement a été coupé par le délai du shell après l'appel |
| 2 · Feuille du vol en plus | **passé** : feuille test dont deux cellules diffèrent de l'OFP ; 39 lignes, écart sur CRZ TEMP et ZFW seulement, les 37 autres sans marque |
| 3 · Nouveau vol | **passé** : OFP, pastille et clé de stockage effacés, Pilot ID gardé ; clic suivant sans `prompt` (réponse simulée, même URL). Réponse 400 simulée : toast « SimBrief a refusé : vérifier le Pilot ID », OFP inchangé. Appel bloqué simulé : toast « Appel bloqué par le navigateur : charger le fichier JSON » |
| 4 · Export recollé dans une feuille | **passé** : DLH860 relu à 39 lignes, N388SB à 79, aucun écart, aucun « attendu », bandeau identique à celui de la feuille sans section. Téléchargement nommé `saisie_fms_DLH860_EDDM-LFMN.md`. La copie est refusée en headless (pas de presse-papiers) et le toast renvoie vers Télécharger |
| 5 · `node tests/ofp_decode.test.js` | **passé** : 784 contrôles, 0 échec. Sur une copie volontairement faussée (arrondi des tonnes, un libellé), 16 échecs : le test échoue bien |
| 6 · `.json` par Charger | **passé** : badge REV, dossier, feuille, cases et bandeau identiques avant et après ; JSON illisible et JSON sans OFP refusés, rien ne bouge |
| 7 · Dossier et cartouches | **passé** : REV 37 reconnu, 32 renvois sur 32 ; deux feuilles REV 27 chargées sur HEAD puis sur ce commit : 140 lignes identiques (cases, cases non résolues, bandeau, badge, blocs aéroport). `git status` : seul `exemples_simbrief/README.md` est suivi dans le dossier |
| 8 · LF, tiret long | **passé** : `git ls-files --eol` donne `i/lf` pour les 14 fichiers ; aucun tiret long dans les lignes ajoutées |
| Rendu | captures à 500 px des deux onglets : aucun débordement (`scrollWidth` égal à `clientWidth`) |

### Points laissés ouverts

- **CORS** : constaté ouvert depuis `127.0.0.1` ; à confirmer au premier clic sur le site publié, la mécanique est la même.
- **Coordonnées dans IF** : tranché le 29/11/2026 sur les captures 49, 50 et 57 du tutoriel (navlog `N0934.4 E12422.7`, saisie `0911N/12434` acceptée, affichée `0911N/1243` avec sa contrainte FL340) : format `ddmmN/dddmm`, sans lettre de longitude est. `OFP_FMT.coord` écrit désormais `4635N/01139` ; une longitude ouest garde `W`, non vérifiée faute d'exemple. Correction hors Claude Code, tests relancés : 784 contrôles, 0 échec.
- **MAG WIND** : vent du METAR en direction vraie, non converti en magnétique ; une note le rappelle sous chaque section A388.
- Le Pilot ID ne se change qu'après un refus 400, ou en vidant le stockage du site : pas de bouton dédié.

## Onglet LIENS : aperçu et Agrandir

Consignes `consignes_claude_code_liens_apercu.md`. Ajout d'interface, sans nouvelle REV ; `briefing.md` reste en REV 37 et n'est pas modifié. Parseur, registre et `FIELDS` inchangés.

- Les quatre liens étaient écrits en dur dans `index.html` : ni module JS, ni fichier de données. Les deux sont créés : `js/data/liens.js` (nom, domaine, URL, `apercu`) et `js/liens.js` (rendu). La liste de `index.html` devient un conteneur vide, `liensListe`.
- Une carte par lien : nom, domaine, **Agrandir**, **Déplier/Replier**. Déplié, un lien `apercu: true` montre un cadre du site (`iframe`, largeur 100 %, hauteur `70vh`, `loading="lazy"`, `referrerpolicy="no-referrer-when-downgrade"`, `allow="clipboard-write; fullscreen"`, sans `sandbox`) et la ligne « Si le site te montre déconnecté ici, utilise Agrandir : la session est bien ouverte dans la fenêtre. » Un lien `apercu: false` montre « Ce site n'autorise pas l'affichage intégré. Ouvre-le dans une fenêtre. » et un Agrandir en ambre.
- Les cartes se construisent à la première ouverture de l'onglet. Un cadre ne se charge qu'au premier dépliage de sa carte, et reste chargé quand on la replie. Sans état gardé, seul le premier lien (Flightradar24) est déplié. L'état de chaque carte se garde à chaque clic dans `localStorage`, clé `if-checklist-liens-v1`.
- **Agrandir, écart à la consigne.** La consigne prévoit `window.open(url, '_blank', 'noopener,noreferrer,popup,width=1400,height=900')`, avec repli sur un nouvel onglet si l'appel rend `null`. Or, avec `noopener`, `window.open` rend **toujours** `null` : le repli se serait déclenché à chaque clic et aurait ouvert un onglet en plus de la fenêtre. La page ouvre donc la fenêtre vide (`popup,width=1400,height=900`), coupe son lien vers la page (`opener = null`), puis y charge le site. Si la fenêtre est bloquée, elle ouvre `window.open(url, '_blank', 'noopener')`. Conséquence : le site reçoit l'origine de la page en référent (`https://milan2505.github.io/`), l'adresse complète restant masquée par la règle par défaut du navigateur.
- Jeton de cache passé à `?v=49` (25 références : `js/data/liens.js` après `js/data/ofp_map.js`, `js/liens.js` après `js/fmsairbus.js`).

### Intégration, site par site

Testé dans Chrome headless le 29/11/2026 : chaque site chargé dans un cadre d'une page servie en local, console lue, capture faite ; puis le même site hors cadre pour comparer.

| Site | Résultat dans un cadre | `apercu` |
|---|---|---|
| Flightradar24 | **refusé** : « Refused to display 'https://www.flightradar24.com/' in a frame because it set 'X-Frame-Options' to 'sameorigin' ». L'en-tête n'apparaît pas dans une requête `curl`, seulement dans celle du navigateur | `false` (hypothèse de départ confirmée) |
| SimBrief Dispatch | **accepté**, aucun refus en console ; le cadre affiche l'écran de chargement de SimBrief et y reste après 60 s. Hors cadre, dans les mêmes conditions, la page de connexion s'affiche (avec le bandeau cookies). Une `DOMException` en console vient d'un accès à `window.parent.location`, que leur script intercepte : ce n'est pas elle qui bloque, la cause reste inconnue | `true` (hypothèse de départ gardée ; aperçu peu utile, à confirmer dans un Chrome connecté) |
| Waypoint Live | **refusé** : « Framing 'https://waypoint-live.app/' violates the following Content Security Policy directive: "frame-ancestors 'self'" » | `false` (la consigne supposait `true`) |
| Claude | **refusé** : « Refused to display 'https://claude.ai/' in a frame because it set 'X-Frame-Options' to 'sameorigin' » | `false` (hypothèse de départ confirmée) |

### Contrôles

Mesuré dans Chrome headless sur un export LF de l'index, identique à ce qui est poussé, page servie en local.

| Contrôle | Résultat |
|---|---|
| 1 · `node tests/ofp_decode.test.js` | **passé** : 784 contrôles, 0 échec |
| 2 · Onglet LIENS | **passé** : 4 cartes ; à l'ouverture, Flightradar24 déplié (bloc de refus), les trois autres repliés, aucun cadre chargé. Agrandir sur chaque carte : `window.open('', '_blank', 'popup,width=1400,height=900')`, `opener` à `null`, puis l'URL du site ; fenêtre refusée : repli `window.open(url, '_blank', 'noopener')`. Le headless bloque toute fenêtre ouverte sans geste de l'utilisateur : `window.open` a donc été simulé, l'ouverture réelle ne s'observe pas ici. Dépliage de SimBrief : un cadre créé, attributs conformes, sans `sandbox`, 634 px de haut pour une fenêtre de 905 px (70 %), pleine largeur ; repliage et redépliage sans recréer le cadre. État retrouvé au second lancement du même profil : `{"simbrief":true,"fr24":false,"waypoint":false}` |
| 3 · Autres onglets | **passé** : Valeurs du vol (64 cases), Charger le briefing (feuille REV 27 lue, 54 valeurs), Importer l'OFP (réponse SimBrief simulée, DLH860 importé), FMS Airbus (39 lignes, 11 bandeaux), A380-800 FMS (méthode chargée, renvoi vers FMS Airbus), Dernière REV (REV 37) ; un seul onglet ouvert à la fois ; aucune erreur console |
| Rendu | capture à 500 px : cartes lisibles, boutons alignés, aucun débordement (`scrollWidth` égal à `clientWidth`) |
| LF, tiret long | **passé** : fichiers en LF, aucun tiret long dans les lignes ajoutées |

### Points laissés ouverts

- **SimBrief dans le cadre** : à vérifier dans le Chrome de Milan, connecté. S'il reste sur l'écran de chargement, passer `apercu` à `false` dans `js/data/liens.js` (une valeur).
- **Session dans le cadre** : même un site qui s'affiche n'y reçoit pas forcément ses cookies de session (règles du navigateur sur les cookies tiers) ; Agrandir reste le chemin principal.
- **Ouverture réelle de la fenêtre** : vérifiée par simulation seulement ; à confirmer au premier clic sur le site publié.

## VALEURS DU VOL remplies par l'import OFP

Consignes `consignes_claude_code_valeurs_vol_et_tri.md`, lot 1 et lot 3. Ajout d'interface, sans nouvelle REV ; `briefing.md` reste en REV 37 et n'est pas modifié. Parseur, registre et `FIELDS` inchangés.

- L'import d'un OFP (bouton ou fichier `.json`) remplit aussi les cases du panneau Valeurs du vol. Table `js/data/ofp_valeurs_map.js` : 49 entrées `{ champ, v, src }`, chemin JSON vérifié sur les deux fixtures. Calcul pur dans `js/ofp.js` (`ofpValeurs`, `ofpFusionValeurs`), appliqué par `ofpRemplirValeurs` juste après l'adoption de l'OFP.
- Une case vide est remplie. Une case saisie à la main est conservée. Une case venue d'un OFP précédent est remplacée. Une case que SimBrief ne fournit pas n'est jamais touchée.
- Une case reprise de la feuille (marquée ⇠) n'est pas une saisie : l'OFP la remplace. Le bilan de la consigne n'a que trois catégories, et l'OFP est la donnée du temps 2.
- Une valeur d'un OFP précédent que le nouvel OFP ne fournit plus est effacée : sinon elle resterait, marquée OFP, avec la valeur d'un autre vol. Elle compte parmi les non fournis.
- Les cases remplies portent un badge `OFP` (style du badge « identité » des blocs aéroport). Le badge disparaît dès que la case est modifiée, et la case devient une saisie. Les marques sont gardées avec les valeurs (`state.ofpVals`, clé `if-checklist-v1`) et survivent au rechargement.
- Une feuille chargée ou relue après l'import n'écrase pas une case OFP : `fillFrom` la traite comme une saisie. Nouveau vol efface valeurs, marques et bilan.
- Ligne de bilan sous la barre de boutons, par exemple « VALEURS DU VOL : 45 champs remplis par l'OFP, 1 conservé (saisie manuelle), 18 non fournis par SimBrief ». Les trois nombres couvrent les 64 cases. La ligne vaut pour l'import qui vient d'avoir lieu : elle n'est pas gardée au rechargement.
- Le Pilot ID est lu dans `params.user_id` au moment de l'import, et n'entre pas dans l'objet OFP stocké.
- Formats : ceux que le parseur donne à la même case. Le test repasse chaque valeur dans `validate()` du registre et vérifie qu'elle en sort inchangée : masses en kg entiers, caps sur trois chiffres, Mach `.78`, niveau `350`.
- Jeton de cache passé à `?v=50` (26 références : `js/data/ofp_valeurs_map.js` après `js/data/ofp_map.js`).

### Consigne et JSON ou dossier en désaccord

| Case | Consigne | Retenu |
|---|---|---|
| BINGO | `fuel.min_takeoff` (5295 pour DLH860) | MIN DIV + 5 %, arrondi au kg supérieur (§3 du dossier) : 1987 et 13249 |
| MIN DIV | `fuel.alternate` + `fuel.reserve` | `fuel.alternate` n'existe pas : `fuel.alternate_burn` + `fuel.reserve`, 1892 et 12618 |
| Distance dégagement | `alternate[0].distance` (route, 119) | `alternate[0].gc_distance`, orthodromie depuis l'arrivée (§A.4) : 88 et 217 |
| Cap dégagement | `alternate[0].avg_track_true` | absent du JSON : `alternate[0].track_mag`, 258 et 000 |
| Altitude initiale | `general.initial_altitude` | non remplie : le §A.4 la définit comme la première altitude de la SID, absente de l'OFP. `initial_altitude` est le niveau de croisière (35000), déjà dans la case « Altitude (Pieds) », clé `fl` ; le dossier interdit de confondre les deux |
| Altitude (Pieds), clé `fl` | pieds entiers | `350`, la forme que le registre donne à cette case (35000 ft devient 350) |
| EOBT, taxi, bloc | epoch et secondes | le JSON v2 donne `2026-11-29T11:20:00Z` et `00:20:00` : HHMM `1120`, `20 / 8`, `1:40` |
| Facteur carburant | chercher dans `general`, `fuel`, `params` | absent des trois ; `aircraft.fuelfactor` vaut `1`, sans format `P00` vérifiable : non rempli |
| Code Mode-S | `aircraft.icao_hex` | absent du JSON : non rempli. SELCAL vide dans les deux fixtures : non rempli |
| Cap arrivée | `tlr.landing.runway[].magnetic_course` | aucune case Cap arrivée dans `FIELDS` : non rempli |
| Équipement OACI, Transpondeur, PBN | `aircraft.equip`, `atc.pbn`, seulement si vides | pas des cases de `FIELDS` : chaînes invariantes écrites en dur (§0.2 bis), jamais vides, donc non touchées |
| Numéro du vol, Compagnie (N388SB) | `general.flight_number`, `general.icao_airline` | `N388SB` n'est pas un numéro, et la compagnie est vide : non remplis |

### Lot 3 · SimBrief dans le cadre de l'onglet LIENS

Rejoué dans une fenêtre Chrome (non headless), profil vierge, piloté par le protocole DevTools, capture après 45 s : le cadre de `dispatch.simbrief.com/home` passe l'écran de chargement et affiche la page de connexion de SimBrief, bandeau cookies compris. Le blocage relevé à la livraison de l'onglet venait du mode headless. `apercu` reste à `true` ; le commentaire de `js/data/liens.js` est corrigé. Avec un profil connecté, la session peut rester absente du cadre (cookies tiers) : Agrandir la retrouve.

### Contrôles

| Contrôle | Résultat |
|---|---|
| 1 · `node tests/ofp_decode.test.js` | **passé** : 1103 contrôles, 0 échec. Ajouts : 54 valeurs attendues pour DLH860 et 47 pour N388SB, valeurs non fournies comprises ; chaque valeur validée par le parseur et inchangée ; règles de remplissage (saisie conservée, reprise de la feuille remplacée, OFP précédent remplacé ou effacé, champ non fourni intact, bilan sur 64 cases, second import identique) |
| 2 · Import N388SB sur la page locale | **passé** : feuille REV 27 chargée, deux saisies à la main (ZFW, DA), puis import par le bouton (réponse SimBrief simulée). Bilan « 45 champs remplis par l'OFP, 1 conservé (saisie manuelle), 18 non fournis par SimBrief » ; 45 badges ; ZFW `330000` conservé sans badge ; passagers de la feuille (158) remplacés par 392 avec badge ; porte `T2`, masse à vide IF, autobrake, compagnie et numéro de vol de la feuille intacts ; V1 corrigée à la main : badge retiré. Rechargement : 44 badges, valeurs et marques identiques, feuille relue sans rien écraser. Nouveau vol : tout effacé, bilan caché. Aucune erreur console |
| 3 · Onglets FMS | **passé** : A380-800 FMS à 79 lignes avant et après rechargement ; FMS Airbus renvoie vers l'onglet A380 pour un OFP A388 |
| 4 · `?v=50`, LF, tiret long | **passé** |

## Tri du dépôt

Consignes `consignes_claude_code_valeurs_vol_et_tri.md`, lot 2. Commit séparé, annulable seul : il ne touche aucun fichier de code, ni `index.html`.

Inventaire des 157 fichiers suivis (92 captures comprises) : tous les scripts et la feuille de style sont référencés par `index.html`, et les 92 captures de `img/fms-airbus/` par `js/data/fms_airbus.js`, sans manque ni surplus. La page ne charge que deux documents, `briefing.md` (`js/main.js`, `js/rev.js`) et `page_A380-800_FMS.md` (`js/fms.js`), plus `feuille.md` s'il existe. Les fichiers déplacés ne sont cités que dans deux commentaires (`.markdownlint.yaml`, `.vscode/settings.json`, à titre d'exemple), aucun lien de la page ne pointe vers eux.

### Déplacés dans `archives/`, contenu inchangé

| Fichiers | Motif |
|---|---|
| `briefing_prevol_IF_REV21.md` à `briefing_prevol_IF_REV36.md` (16) | archives du dossier, plus chargées par la page ; la REV courante reste `briefing.md` |
| `feuille_simbrief_EW9743_LSGG_EDDL_REV27.md`, `feuille_simbrief_U21703_LFMN_LEIB_REV27.md` | feuilles de vol REV 27, données de vol plus chargées par la page |

### Supprimés (l'historique git les garde)

| Fichier | Motif |
|---|---|
| `consignes_claude_code_FMS_Airbus.md` | appliquée, consignée ici (« Onglet FMS Airbus · tutoriel MCDU en 92 captures ») |
| `consignes_claude_code_decodeur_OFP.md` | appliquée, consignée ici (« Décodeur OFP SimBrief ») |
| `consignes_claude_code_liens_apercu.md` | appliquée, consignée ici (« Onglet LIENS : aperçu et Agrandir ») |
| `consignes_claude_code_valeurs_vol_et_tri.md` | appliquée, consignée ici (« VALEURS DU VOL remplies par l'import OFP » et cette section) |
| `gabarit_feuille_simbrief_REV32.md` | gabarit vierge REV 32, remplacé par `.claude/export/gabarit_feuille_simbrief_REV37.md` |

### Conservés

- Par consigne : `rapport_REV33.md`, `tests/`, `exemples_simbrief/README.md`, `.gitignore`, `.vscode/`.
- Utilisés : `index.html`, `css/`, `js/`, `img/`, `briefing.md`, `page_A380-800_FMS.md` ; `.nojekyll` (publication GitHub Pages) ; `.gitattributes` (`.md` en LF, sans quoi le dossier n'est plus reconnu) ; `.markdownlint.yaml` et `.cspell-mots.txt` (lus par `.vscode/settings.json`).
- `.claude/export/briefing_REV37.md` et `gabarit_feuille_simbrief_REV37.md` : la première est une copie octet pour octet de `briefing.md`, gardée sur décision de Milan (21/11/2026, REV courante seule dans `.claude/export/`).

### Conservés avec doute

- `.github/workflows/blank.yml` : le modèle de workflow par défaut de GitHub (`echo Hello, world!` à chaque push). Il ne publie rien et ne teste rien ; la publication passe par GitHub Pages sans lui. À supprimer si aucun usage n'est prévu, ou à remplacer par un workflow qui lance `node tests/ofp_decode.test.js`.

### Hors git, non touchés

`Claude outputs/` (paquets zip de l'autre session) et les fixtures de `exemples_simbrief/` sont ignorés par `.gitignore` : les supprimer serait définitif, sans historique. Laissés en place.

À noter pour la suite : l'autre session dépose l'archive d'une nouvelle REV à la racine (`briefing_prevol_IF_REVnn.md`) ; elle va désormais dans `archives/`.

### Contrôles

| Contrôle | Résultat |
|---|---|
| 1 · `node tests/ofp_decode.test.js` | **passé** : 1103 contrôles, 0 échec |
| 2 · Import N388SB sur la page locale, après le tri | **passé** : résultats identiques au lot 1 (bilan 45 / 1 / 18, saisie manuelle conservée, champs non fournis intacts, rechargement et Nouveau vol), dossier REV 37 chargé, aucune erreur console |
| 3 · Onglets FMS | **passé** : A380-800 FMS à 79 lignes |
| 4 · `index.html` | inchangé par ce commit, en `?v=50` |

## Remplissage en deux temps et FMS par type

Consignes `consignes_claude_code_remplissage_deux_temps.md`. Ajout d'interface, sans nouvelle REV ; `briefing.md` reste en REV 37 et n'est pas modifié. Parseur, registre et `FIELDS` inchangés.

### Valeurs du vol : la feuille REV d'abord, l'OFP ensuite

- La règle « l'OFP remplace la valeur de la feuille » du lot précédent est abandonnée. Désormais une case vide est remplie par l'OFP (badge `OFP`), une case REV ou saisie à la main est conservée. Une case venue d'un OFP précédent suit le nouvel OFP, ou s'efface s'il ne la fournit plus.
- Une case conservée dont l'OFP diffère porte sous elle un badge `OFP 82 881` (espace des milliers sur les masses). Un clic le reprend : la case prend la valeur de l'OFP, badge `OFP`.
- « Tout aligner sur l'OFP », à la suite du bilan, reprend d'un coup toutes les valeurs REV que l'OFP fournit. Les saisies à la main restent. Le lien n'apparaît que si au moins une valeur REV diffère de l'OFP.
- Bilan au format demandé, par exemple « VALEURS DU VOL : 6 remplis par l'OFP, 40 REV conservés dont 37 différents de l'OFP, 0 manuel, 18 non fournis ». Il est recalculé à chaque changement (clic sur un badge, Tout aligner, saisie) et reste affiché tant qu'un OFP est chargé, rechargement compris. Si le type de la feuille et celui de l'OFP diffèrent, il se termine par « type A320 sur la feuille, A20N sur l'OFP : FMS choisi sur l'OFP ».
- Bouton **Remplir le reste avec l'OFP**, sous les blocs DÉPART / ARRIVÉE : visible quand une feuille REV est chargée et qu'aucun OFP n'est importé. Il lance `ofpImporter`, le même import que IMPORTER L'OFP (même Pilot ID), puis disparaît. Nouveau vol efface l'OFP : le bouton revient tant que la feuille reste chargée.
- **Marque de l'OFP sur une case, à deux niveaux (choix de la page).** `1` : remplie faute de valeur REV ; une feuille chargée ensuite la remplace, puisque la REV prime. `2` : le pilote a choisi l'OFP (badge ou Tout aligner) ; rien ne l'écrase, ni la relecture de la feuille au démarrage, ni une autre feuille. Sans ce second niveau, la relecture automatique de la feuille au rechargement aurait annulé chaque alignement. Les marques `1` laissées par la version précédente rendent à la feuille ses valeurs à la prochaine relecture, ce qui applique la nouvelle priorité aux vols en cours.

### FMS selon le type d'avion

- `js/data/fms_types.js` : codes OACI par système FMS d'IF. **FMS Airbus** pour A318 à A21N et A332 à A346 (gabarit §2.5, 39 lignes) ; **FMS A380 / A350** pour A388, A359 et A35K (§15 de `page_A380-800_FMS.md`, 79 lignes). L'onglet A380-800 FMS est renommé « FMS A380 / A350 ».
- Type du vol : celui de l'OFP s'il y en a un, sinon la case Type (feuille REV ou saisie) ; l'OFP prime s'ils diffèrent.
- L'onglet du type passe en premier des deux onglets FMS, porte le type (« FMS Airbus · A21N », « FMS A380 / A350 · A35K ») et un contour cyan, et c'est lui que l'import remplit. L'autre affiche seulement « Ce FMS ne correspond pas au type du vol (A21N). ». Type inconnu ou non Airbus : les deux onglets comme avant, aucun mis en avant, et dans chacun « Type B738 : FMS non géré, choisis l'onglet à la main ».
- Les sections de feuille `## SAISIE FMS <type>` sont reconnues pour tous les codes de la table, A330, A340 et A350 compris. Une section exportée pour un A350 s'intitule `## SAISIE FMS A35K (§7.A)`.
- **Lignes « A380 uniquement » : aucune.** Les 79 lignes du §15 ont été relues : aucune n'est manifestement propre à l'A380 (pas de ligne de réservoirs, l'exemple de la consigne). La plus douteuse est JTSN GW (masse après vidange de carburant) : à vérifier à l'écran sur un A350 dans IF. Rien n'est marqué dans `OFP_MAP_A388` ; son en-tête le dit.
- `OFP_TYPES_A320` quitte `js/data/ofp_map.js` : le choix de la table passe par `fms_types.js`.

### Workflow GitHub

- `.github/workflows/blank.yml` (modèle vide) remplacé par `tests.yml` : à chaque push et pull request sur `main`, `actions/checkout@v4`, `actions/setup-node@v4` en Node 20, puis `node` sur chaque `tests/*.test.js`.
- Les fixtures de `exemples_simbrief/` sont hors git : sur GitHub, le test saute les contrôles sur les vols DLH860 et N388SB, et sa sortie l'écrit en toutes lettres (« SAUTÉS »). Les règles de remplissage et les types sont désormais testés sur des valeurs écrites dans le test, sans fixture : ils tournent aussi sur GitHub. Simulation sur un export du dépôt, donc sans fixtures : 424 contrôles passés, 0 échec, code de sortie 0.
- Le fichier YAML n'a pas été passé dans un validateur : le téléchargement de `js-yaml` par `npx` a été refusé dans cette session. Il a été relu à la main ; le premier push dira si GitHub l'accepte.

### Contrôles

| Contrôle | Résultat |
|---|---|
| 1 · `node tests/ofp_decode.test.js` | **passé** : 1126 contrôles, 0 échec. Ajouts : REV conservée et badge de comparaison quand l'OFP diffère, pas de badge quand ils sont égaux ; case vide remplie (marque 1) ; saisie conservée ; clic sur le badge et Tout aligner (marque 2), saisies et REV non fournies épargnées ; nouvel import sur une case alignée ; bilan sur 64 cases et conflit de type ; A21N et A333 vers FMS Airbus, A35K et A359 vers FMS A380 / A350, B738 et type vide non gérés ; sections A35K et A339 reconnues ; OFP A35K (copie de N388SB au type changé) : 79 lignes, titre `## SAISIE FMS A35K (§7.A)` |
| 2 · Page locale, feuille REV puis OFP | **passé** : feuille REV 27 chargée, bouton « Remplir le reste avec l'OFP » visible ; clic (réponse SimBrief simulée, DLH860) : aucune valeur REV écrasée, 6 cases vides remplies avec badge `OFP`, 37 badges de comparaison (la feuille est celle d'un autre vol), conflit de type A320 / A20N au bilan, bouton disparu. FMS Airbus · A20N rempli (39 lignes avec colonne OFP), FMS A380 / A350 : « Ce FMS ne correspond pas au type du vol (A20N). ». Clic sur le badge ZFW : 61657, badge `OFP`, marque 2. Tout aligner : 46 remplis, 0 REV. Rechargement : 46 badges, marque 2 conservée malgré la relecture de la feuille |
| 3 · Ordre des onglets | **passé** : import N388SB, « FMS A380 / A350 · A388 » en premier, 79 lignes avec colonne OFP, FMS Airbus avertit ; import DLH860, « FMS Airbus · A20N » en premier. Type B738 saisi sans OFP : ordre d'origine, aucun onglet mis en avant, « Type B738 : FMS non géré, choisis l'onglet à la main » dans les deux |
| 4 · `index.html` | `?v=51` (27 références : `js/data/fms_types.js` après `js/data/fms_airbus.js`) ; aucune erreur console sur l'ensemble des parcours |

## Registre, alertes et diagnostic

Consignes `consignes_claude_code_registre_alertes_diagnostic.md`, trois lots, trois commits. Sans nouvelle REV ; `briefing.md` reste en REV 37 et n'est pas modifié. Les trois commits sont poussés ensemble après le lot C, en `?v=52`. Poussés un par un en `?v=51`, ils auraient pu mêler dans un navigateur en cache l'ancien `ofp_map.js` et le nouveau registre, qui déclarent tous deux `OFP_NOTE` : la page aurait cessé de fonctionner jusqu'à expiration du cache.

### Lot A · registre unique des champs

- `js/data/registre_champs.js` : 184 entrées, une par case. 64 de Valeurs du vol, 39 lignes du FMS Airbus, 79 du FMS A380 / A350, et 2 entrées internes, les moitiés « Partir » et « Arriver » de « Partir → Arriver », lues par le parseur et jamais affichées (onglet `interne`, ajouté aux quatre de la consigne). Modèle de la consigne, plus `mode`, `fixe`, `defaut`, `note` pour les lignes FMS, `identite` pour les cases reprises par les blocs aéroport.
- Généré à partir de l'existant par un script, puis tenu à la main. Les cases d'identité ne sont pas des entrées à part : ce sont des cases de Valeurs affichées une seconde fois (§A.5 règle 3), elles portent `identite` avec leur libellé et leur rang.
- Branchements, sans supprimer les anciens fichiers : `fields.js` dérive `FIELDS` du registre (ses notes historiques sont gardées) ; `parser/registre.js` lit ses libellés par `alias('clé')` (genre, longueur et motifs restent chez lui) ; `ofp_map.js` et `ofp_valeurs_map.js` dérivent leurs tables ; `ports.js` dérive les lignes d'identité. Les FMS gardent `fms_types.js` pour le choix de la famille ; les lignes d'une famille sont celles dont `fms` la porte. `OFP_NOTE` vit désormais dans le registre.
- Lecture sans ponctuation : second essai après les trois égalités strictes, jamais à leur place (« Piste dep » sans point, « Indicatif d appel ATC »). Aucune collision entre alias sous cette forme ; une collision future serait refusée et signalée au démarrage.
- Lecture tolérante : `state.nonReconnues` relève chaque ligne de tableau dont le libellé n'est ni une case ni un réglage connu du formulaire, avec son numéro et sa section. Les 43 réglages du formulaire sans case (profils, unités, remarques…), relevés dans le gabarit REV 37 et les deux feuilles REV 27, sont inscrits comme connus (`LIBELLES_SANS_CASE`) : sans eux, chaque feuille conforme aurait remonté 42 lignes. `state.sectionsAbsentes` relève les sections attendues (§0.1 à §0.8, cartouches ① à ⑥) dont le titre manque, avec leurs cases restées vides.
- Un titre absent ne faisait pas échouer la lecture : le parseur ne regarde les sections qu'à un endroit, l'ignore contextuel d'« Altitude (Pieds) » dans le §0.8. Si ce titre-là disparaît, l'altitude du dégagement peut remplacer le niveau de croisière ; c'est désormais signalé (section absente, puis écart de niveau avec l'OFP au lot B), pas corrigé.

| Contrôle du lot A | Résultat |
|---|---|
| Tests Node | **passé** : `ofp_decode.test.js` 1126, 0 échec ; `registre.test.js` 759, 0 échec (identifiants uniques ; 64 cases et `FIELDS` dans le même ordre ; une entrée par ligne des deux gabarits FMS, dans l'ordre ; identité ; aucun alias en double, même sans ponctuation ; parseur et registre se répondent ; feuille conforme sans ligne non reconnue ; ligne mal écrite relevée avec ligne et section ; titre de cartouche modifié signalé, lecture intacte ; toutes les sources OFP appelées sans exception sur les deux fixtures) |
| Lecture inchangée | **passé** : les 25 documents `.md` du dépôt lus par le parseur avant et après : valeurs, cartouches et refus identiques ; libellés du parseur identiques octet pour octet ; `FIELDS` et lignes d'identité identiques |
| Page | **passé** : panneau Valeurs, bandeau, badge et blocs aéroport identiques à HEAD sur les deux feuilles REV 27 (140 lignes) ; parcours REV puis OFP, badges, Tout aligner, rechargement, onglets FMS par type et type B738 : résultats identiques à ceux du commit précédent ; aucune erreur console |
| Tiret long | un seul dans les lignes ajoutées : le libellé affiché de la case `fl`, recopié tel quel de `FIELDS`, qui en porte un ; le changer modifierait la page |

### Lot B · moteur de contrôles et onglet ALERTES

- Bouton **Alertes** après Liens, avec le compteur (« ALERTES · 3 ») : rouge s'il y a au moins une alerte bloquante, ambre sinon, sans couleur à zéro. Les alertes viennent dans l'ordre bloquant, avertissement, info.
- `js/data/controles.js` : les règles sont des données, une entrée par règle (`id`, `gravite`, `champs`, `si`, `test`, `message`, ou `alertes` pour une règle qui en lève plusieurs). `js/alertes.js` : le moteur (contexte, contrôles), testable sous Node, et l'onglet.
- Chaque alerte donne sa gravité, son message, et les cases concernées avec leur valeur et leur source (REV, OFP, manuel, vide), chacune avec **Aller à la case** : l'onglet s'ouvre (Valeurs, FMS Airbus ou FMS A380 / A350) et la case clignote en ambre. Les lignes FMS portent pour cela un repère `data-cle`.
- Recalcul à chaque changement de case, chargement de feuille ou import OFP (`refreshValues`), et au démarrage.
- Les valeurs lues dans la feuille sont gardées à part (`revValeurs`) : l'écart feuille / OFP reste visible même après « Tout aligner ».

**Règles livrées (27)**

| Règle | Gravité | Ce qu'elle vérifie |
|---|---|---|
| `lignes_non_reconnues` | info | lignes de la feuille sans case ni réglage connu, citées avec numéro et section |
| `section_absente` | avertissement | section attendue (§0.1 à §0.8, cartouches ① à ⑥) absente, avec ses cases encore vides ; section SAISIE FMS du type absente |
| `obligatoire_vide_fms` | bloquant | ligne obligatoire du FMS du type sans valeur (17 lignes FMS Airbus, 26 FMS A380 / A350 : identité du vol, CI, niveau, masses, carburant, pistes, vitesses, volets, poussée, transitions, VAPP, configuration) |
| `obligatoire_vide` | avertissement | case obligatoire de Valeurs du vol vide (les 49 cellules des cartouches), dès qu'un vol est chargé |
| `type_inconnu` | avertissement | type absent de `fms_types.js` |
| `rev_ofp_piste`, `rev_ofp_arrpiste`, `rev_ofp_degag`, `rev_ofp_fl`, `rev_ofp_type`, `rev_ofp_immat` | info | feuille REV et OFP différents, les deux valeurs montrées. Correctif du 29/11/2026 (`?v=55`) : calculé sur la valeur actuelle de la case. Depuis `?v=56` (priorité de l'OFP au temps 2, plus bas) : toujours une info, jamais un avertissement : « la feuille annonçait 22R, OFP 12 retenu », ou la valeur gardée (saisie, REV rétablie) face à celle de l'OFP |
| `v1_vr_v2` | bloquant | V1 ≤ VR ≤ V2 |
| `vapp_vref` | avertissement | VAPP entre VREF + 5 et VREF + 15 |
| `vitesse_bornes` | avertissement | vitesse hors des bornes du registre (V1, VR, V2, VREF, VAPP, vitesses du cartouche ⑥) |
| `plancher_type` | info | ajoutée en `?v=56` : Vref ou Vapp de l'OFP relevée au plancher observé du type (§5.1) |
| `tow_max`, `lw_max`, `zfw_max` | bloquant | TOW, LW, ZFW au-dessus des maxima de l'OFP (`weights.max_tow`, `max_ldw`, `max_zfw`) |
| `bloc_minimum` | bloquant | BLOC ≥ trip + MIN DIV (dégagement + réserve finale) |
| `lw_tow_trip` | avertissement | écart de plus de 500 kg entre LW et TOW − trip |
| `bingo_mindiv` | info | BINGO différent de MIN DIV + 5 % (à 1 kg près) |
| `reduction_acceleration` | avertissement | réduction au-dessous de l'accélération |
| `transition_ofp` | info | transition différente de `origin.trans_alt` (avertissement jusqu'à `?v=55`) |
| `niveau_parite` | info | parité du niveau selon la route magnétique au TOC (jusqu'au FL410) |
| `airac_perime` | avertissement | cycle AIRAC de l'OFP différent du cycle en vigueur |
| `ofp_ancien` | info | OFP généré il y a plus de 12 h |
| `eobt_passe` | info | EOBT de l'OFP passé de plus d'une heure |
| `coord_format` | bloquant | point en coordonnées hors du format `ddmmN/dddmm`. Correctif du 29/11/2026 (`?v=54`) : contrôlé seulement si la cellule ressemble à une coordonnée (chiffre en tête, N ou S) ou vient de l'OFP ; un texte d'attente de la feuille (« format 0911N/12434, sinon vide ») donne une info « en attente de l'OFP ». Toute règle de format sur une ligne FMS passe par `ctrlFmsCellule`. Feuille REV 37 SK2801 seule : 0 bloquante, 1 info |

**Choix faits sans la consigne**

- « Case obligatoire vide : bloquant si FMS, avertissement sinon » : bloquant pour une ligne d'un onglet FMS, avertissement pour une case de Valeurs. Les lignes FMS obligatoires sont celles que l'OFP fournit toujours ; ZFWCG, THS FOR, BARO, HOLD (lues au SD ou dans la feuille) ne le sont pas. Sans ce tri, un OFP importé seul aurait toujours levé une alerte bloquante.
- Les dépassements de masse et un BLOC insuffisant sont bloquants : la consigne ne donnait pas leur gravité.
- Cycle AIRAC en vigueur : cycles de 28 jours depuis l'AIRAC 2401 du 25/01/2024, numérotés dans l'année. Vérifié sur la feuille REV 27, qui donne le 2608 « 06Aug26 to 02Sep26 » : le calcul trouve 2608 le 06/08/2026 et 2607 la veille. Le 29/11/2026, le cycle en vigueur est le 2612 ; les deux OFP des fixtures sont en 2611.
- EOBT : celle de l'OFP (`times.sched_out`, date complète). Celle de la feuille (« 31 Aug 2026 - 17:25 ») n'est pas lue pour cette règle.
- Parité du niveau : route magnétique de la ligne TOC du navlog (`track_mag`), ajoutée à l'objet OFP normalisé avec les trois masses maximales.

| Contrôle du lot B | Résultat |
|---|---|
| Tests Node | **passé** : `controles.test.js` 73, 0 échec (les 27 règles déclenchées sur des cas construits, sans fixture ; valeurs et sources des cases citées ; AIRAC sur quatre dates ; zéro alerte bloquante sur DLH860 et N388SB importés seuls : DLH860 2 avertissements, 1 info, N388SB 2 avertissements) ; `ofp_decode` 1126 et `registre` 759, 0 échec |
| Page, feuille REV puis N388SB | **passé** : page vide « Alertes » sans couleur ; feuille REV 27 : 3 avertissements, compteur ambre ; import N388SB : 11 alertes (cartouche ⑥ absent avec ses 4 cases encore vides, SAISIE FMS A388 absente, 4 cases obligatoires vides, six écarts feuille / OFP avec les deux valeurs, AIRAC, EOBT) ; V1 tapée à 170 : alerte bloquante, compteur rouge. Aller à la case piste : Valeurs ouvert, case en surbrillance et focalisée |
| Ligne FMS obligatoire | **passé** : feuille avec section SAISIE FMS A20N, V1 à NIL, sans OFP : alerte bloquante ; Aller à la case : FMS Airbus ouvert, ligne V1 en surbrillance |
| Titre de section modifié | **passé** : « ③ Vitesses et trajectoire » renommé : la page tient, l'alerte « Section « Cartouche ③ · Vitesses et trajectoire » absente » apparaît |
| Onglets existants | **passé** : parcours REV puis OFP et FMS par type identiques au lot A ; onglet Liens identique ; un seul onglet ouvert à la fois ; aucune erreur console |

### Lot C · diagnostic à copier

- **Copier le diagnostic** en tête de l'onglet Alertes, et en petit en bas de chacun des six onglets (Valeurs du vol, FMS A380 / A350, FMS Airbus, Dernière REV, Liens, Alertes). Le bloc Markdown suit la forme de la consigne : page, vol, feuille REV, OFP, alertes avec valeurs et sources, lignes non reconnues, cases obligatoires vides, erreurs JavaScript, dernières actions, extrait OFP. Une section vide porte « aucune ».
- `js/diagnostic.js`, chargé en premier : il capte les erreurs (`error`, `unhandledrejection`) de tous les scripts suivants, les 20 dernières, en mémoire seulement. Journal des 10 dernières actions : charger une feuille, un dossier ou un OFP, importer l'OFP (Pilot ID, statut, taille), aligner sur l'OFP, reprendre une valeur OFP, modifier une case (son identifiant, jamais sa valeur), nouveau vol. Une même action répétée (une case tapée lettre à lettre) ne compte qu'une fois.
- `const VERSION = '52'` dans `js/main.js`, égale au jeton de cache ; le test le vérifie. Pas de commit court : la page publiée n'a aucun moyen de le connaître sans étape de construction, il est donc omis.
- Données : le Pilot ID et l'indicatif ; des valeurs de cases seulement dans les alertes ; de l'OFP, seulement les chemins des cases citées par les alertes (`origin.plan_rwy = "27L"`). Deux de ces « chemins » sont des calculs de la page (VAPP, niveau en FL) : la ligne le dit.
- Presse-papiers refusé : l'onglet Alertes s'ouvre et le bloc y est sélectionné dans une zone de texte, avec un toast « copier avec Ctrl+C ».
- **Ouvrir un ticket GitHub** : au clic, le bloc complet est copié et le lien reçoit `issues/new?title=...&body=...`, corps tronqué à 6 000 caractères avec la mention « diagnostic complet copié dans le presse-papiers ». Rien ne part vers GitHub sans ce clic. Encodé, un corps de 6 000 caractères dépasse souvent 10 000 caractères d'adresse : si GitHub refuse un jour une adresse trop longue, le bloc reste dans le presse-papiers.
- Jeton de cache passé à `?v=52` (31 références : `js/diagnostic.js` en premier, puis `js/data/controles.js` et `js/alertes.js` du lot B).

| Contrôle du lot C | Résultat |
|---|---|
| Tests Node | **passé** : `diagnostic.test.js` 38, 0 échec (en-tête et six sections ; Markdown réduit à des titres et des listes, sans HTML ; saisie à la main absente si aucune alerte ne la cite, présente seulement dans la ligne d'alerte sinon ; Pilot ID sur la ligne OFP et dans le journal seulement ; pas de METAR ni de route de l'OFP réel ; page vide ; 10 actions et 20 erreurs au plus ; ticket tronqué avec la mention ; `VERSION` égale au jeton) ; `controles` 73, `registre` 759, `ofp_decode` 1126, 0 échec |
| Page, feuille au titre modifié puis N388SB | **passé** : feuille REV 27 avec le cartouche ③ renommé et une ligne mal écrite, ZFW saisi à la main, import N388SB, erreur JavaScript provoquée. Bloc copié : 14 alertes (0 bloquante), la section ③ absente citée, la ligne non reconnue citée avec son numéro, l'erreur citée avec fichier et ligne, trois actions, dix chemins OFP ; ZFW saisi (330000) absent du bloc |
| Repli et ticket | **passé** : presse-papiers refusé depuis le bouton de l'onglet Valeurs : onglet Alertes ouvert, bloc entier sélectionné (2 935 caractères) ; ticket : adresse `github.com/Milan2505/checklist-IF/issues/new`, titre « Diagnostic checklist-IF · N388SB A388 · date UTC », corps commençant par le titre du bloc, nouvel onglet |
| Onglets existants | **passé** : parcours REV puis OFP et FMS par type identique au lot B ; onglet Liens identique ; panneau Valeurs, bandeau, badge et blocs aéroport identiques à `6ce11d3` sur les deux feuilles REV 27 ; aucune erreur console hors l'erreur provoquée |

## Priorité de l'OFP au temps 2

Consigne du 29/11/2026, conforme au §A.4 du dossier : « au temps 2, les cellules se réécrivent sur l'OFP ». Jeton de cache `?v=56`. Elle remplace le bouton « Tout aligner sur l'OFP · N » du commit local `71e6844`, qui n'a jamais été publié.

### Valeurs du vol et FMS

- À l'import, toute case que l'OFP fournit prend sa valeur, badge OFP, qu'elle vienne de la feuille REV, d'un OFP précédent ou qu'elle soit vide.
- Sous une case OFP dont la feuille annonçait autre chose, un badge gris « REV 22R ». Un clic rétablit la valeur de la feuille, badge REV, avec « OFP 08L » dessous pour revenir.
- Une case saisie à la main reste prioritaire, avec « OFP x » dessous si l'OFP diffère.
- Les cases que l'OFP ne fournit pas gardent la valeur REV, badge REV. Le reste d'un OFP précédent que le nouvel OFP ne fournit plus reprend la valeur de la feuille, ou s'efface.
- Une feuille chargée, rechargée ou relue au démarrage ne remplace plus une case de l'OFP (`fillFrom`). Les badges « REV x » se calculent sur les valeurs lues dans la feuille (`revValeurs`).
- Onglets FMS : déjà sur l'OFP (la feuille ne sert qu'en repli, ligne par ligne), rien à changer. La seule ligne qui lit une case de Valeurs (BARO, sur la DA) suit la case.
- Bouton « Tout aligner sur l'OFP » et lien du bilan supprimés. Bilan : « VALEURS DU VOL : 46 remplis par l'OFP dont 33 différents de la feuille REV, 1 manuel, 17 REV conservés (non fournis par SimBrief) ».

### Alertes

- Les six règles `rev_ofp_*` sont des infos : « Piste départ : la feuille annonçait 22R, OFP 08L retenu. », ou « 22R de la feuille REV gardé, 08L sur l'OFP. » après un clic sur le badge REV. L'AIRAC reste un avertissement.
- Plancher observé (§5.1, exception du §A.4) : `js/data/planchers_types.js`, une ligne par type. Seul le CRJX en a un au dossier : Plancher finale 138, Vapp au moins 143, Vref au moins 138 (vol ANE1279 du 23/10/2026). `ofpDerive` relève Vref et Vapp de l'OFP au plancher, ce qui vaut aussi pour la ligne VAPP du FMS. La règle `plancher_type` le dit en info : « Vapp : 133 kt sur l'OFP, relevée à 143 kt, plancher observé du CRJX dans IF (vol ANE1279 du 23/10/2026, §5.1). ». L'OFP ne donne pas de Plancher finale : la case garde celle de la feuille.

### Choix faits sans la consigne

- Badge REV : la flèche `⇠` des cases reprises de la feuille devient une pastille grise « REV », de même forme que la pastille OFP, avec ou sans OFP.
- `transition_ofp` (transition de la case contre celle de l'OFP) passe aussi en info : c'est une règle case contre OFP, et un écart restant est un choix du pilote.
- Bilan : « N REV préférés à l'OFP » quand une valeur REV est rétablie, « N cases vides » s'il en reste. Sans feuille chargée, ni « dont … de la feuille REV », ni « REV conservés ».
- Un nouvel import après un clic sur « REV x » rend la case à l'OFP, comme toute case REV (point 1 de la consigne).
- Vol enregistré avant la `v56` : en `v56`, rien n'était refusionné au démarrage, et il fallait réimporter l'OFP. Depuis la `v57`, une fusion unique se fait au démarrage (plus bas).
- Test demandé « feuille SK2801 + OFP importé » : il n'y a aucun OFP SK2801 dans `exemples_simbrief/`. Le test construit donc un OFP de ce vol (EKCH-LPPT, piste 12, FL380, V1 141, Vref 133), qui tourne aussi sur GitHub. Il passe aussi avec l'OFP DLH860 des fixtures, celui d'un autre vol, ce qui donne 33 cases différentes. Le chiffre de 28 ne se vérifie qu'avec le vrai OFP SK2801.

### Contrôles

| Contrôle | Résultat |
|---|---|
| Tests Node | **passé** : `ofp_decode` 1141 (fusion : REV réécrite, saisie gardée, reste d'un OFP précédent rendu à la feuille ou effacé ; badges REV et OFP ; bilan avec et sans feuille ; rétablir puis reprendre ; marque 2 d'une version précédente ; planchers CRJX, au-dessus du plancher, type sans plancher), `controles` 127 (règles REV / OFP en info, transition en info, `plancher_type` ; SK2801 puis l'OFP construit : piste 12, FL380 et vitesses de l'OFP avec badge OFP, un badge « REV x » par case différente, saisie ZFW conservée, zéro avertissement REV / OFP, AIRAC en avertissement ; même parcours avec DLH860, zéro bloquante), `registre` 759, `diagnostic` 38, 0 échec |
| Page, Chrome sans fenêtre | **passé** : feuille SK2801 (cases en pastille REV), ZFW tapé à 62000, import simulé de DLH860 : piste 08L, FL350, V1 162, Vref 135, Vapp 140 en OFP, 46 cases OFP, 17 REV, 33 badges « REV x », un « OFP 61 657 » sous le ZFW. Bilan au format demandé, plus de bouton ni de lien. Alertes REV / OFP : 5 infos ; seul avertissement : AIRAC ; aucune bloquante. Clic sur « REV 22R » : 22R, pastille REV, « OFP 08L » dessous, info « 22R de la feuille REV gardé ». Retour à l'OFP par « OFP 08L ». Relecture de la feuille et feuille rechargée : 46 cases OFP intactes, ZFW toujours manuel. Aucune erreur console. Captures à 1500 et 500 px vérifiées |

## Mettre à jour avec l'OFP, Pilot ID gardé

Consigne du 29/11/2026. Jeton de cache `?v=57`.

- Le bouton « Remplir le reste avec l'OFP » devient « Mettre à jour avec l'OFP » (affiché en capitales, comme les autres boutons). Même place, même style, même import. Il reste affiché après un import, puisqu'un OFP regénéré se réimporte souvent. Il disparaît seulement quand aucune feuille n'est chargée.
- Pilot ID : la clé `if-checklist-pilot-v1` existait déjà, et Nouveau vol ne l'effaçait pas. Elle est maintenant lue au démarrage (`state.pilote`) et sert partout où elle manquait :
  - l'import ne repose plus la question ;
  - les valeurs OFP du panneau (badges, bilan, fusion) remplissent la case Identifiant du pilote avec elle ;
  - un OFP chargé par fichier l'enregistre s'il n'y en a pas ;
  - par le bouton, le numéro renvoyé par SimBrief remplace l'alias qui a servi à l'appel.
- Ligne « Pilot ID 1312837 · modifier » sous la barre de boutons, toujours affichée. Sans Pilot ID enregistré, elle dit « Pilot ID non enregistré · saisir ». Le lien ouvre la même question que l'import. Vide : le Pilot ID est oublié et sera redemandé au prochain import. Un refus 400 de SimBrief l'oublie aussi, comme avant.
- Vol enregistré avant la `v56` : une seule fusion sur l'OFP au démarrage, avec le Pilot ID gardé. Si la clé est vide mais que la case porte un numéro venu de l'OFP, ce numéro entre dans la clé. La marque `temps2` part avec la sauvegarde : un vol fusionné ne l'est plus jamais au démarrage, et une valeur REV rétablie par son badge le reste.
- Choix fait sans la consigne : un vol enregistré par la `v56`, publiée une heure avant, n'a pas encore cette marque et passe aussi une fois par la fusion. Une valeur REV rétablie dans cette heure-là reviendrait donc à l'OFP. Le cas est rare, et la fusion est la même que celle de l'import.

| Contrôle | Résultat |
|---|---|
| Tests Node | **passé** : `ofp_decode` 1141, `controles` 127, `registre` 759, `diagnostic` 38 (jeton `?v=57` égal à `VERSION`), 0 échec |
| Page, Chrome sans fenêtre, trois chargements | **passé** : page vide, ligne « Pilot ID non enregistré · saisir », bouton caché. Feuille SK2801 : « METTRE À JOUR AVEC L'OFP » visible. « saisir » 1312837 : clé écrite. Import, réimport, Nouveau vol puis import : aucune question au pilote, bouton toujours visible, case Identifiant du pilote à 1312837 (OFP), ligne et clé gardées par Nouveau vol. Vol réécrit à l'ancien format (45 cases rendues à la REV, sans marque) puis page rechargée : piste 08L, FL350, Pilot ID en OFP, 47 cases OFP, bilan « 47 remplis par l'OFP dont 34 différents de la feuille REV, 0 manuel, 17 REV conservés (non fournis par SimBrief) », marque enregistrée. REV 22R choisi puis page rechargée : choix gardé, pas de seconde fusion. Clé vidée, fusion forcée : le numéro de la case entre dans la clé. « modifier » vide : Pilot ID oublié, message affiché. Aucune erreur console. Captures à 1500 et 500 px vérifiées |

## Diagnostic : repères OFP

Consigne du 29/11/2026. Jeton de cache `?v=58`.

- Nouvelle section fixe « ### Repères OFP » après l'extrait, présente dès qu'un OFP est importé, absente sinon. Dix lignes, toujours dans cet ordre : `general.route_distance`, `fuel.enroute_burn`, `fuel.plan_ramp`, `weights.est_zfw`, `weights.est_tow`, `weights.est_ldw`, `general.costindex`, `general.initial_altitude`, `origin.plan_rwy`, `destination.plan_rwy`.
- Valeur brute du JSON, écrite en JSON : `"473"` pour une chaîne, `46` pour un nombre, `{}` pour un objet vide, sans conversion (un OFP en livres garde ses livres). L'objet normalisé ne garde que des valeurs converties : les dix valeurs brutes sont donc relevées à la lecture du JSON (`OFP_REPERES`, `ofpReperes`, `js/ofp.js`) et enregistrées avec l'OFP, ce qui les garde après un rechargement.
- Chemin absent du JSON : « absent du JSON ». OFP enregistré avant la `v58`, sans ses repères : la section reste, chaque ligne dit « non gardé (OFP importé avant la v58, à réimporter) ».

| Contrôle | Résultat |
|---|---|
| Tests Node | **passé** : `diagnostic` 47 (section après l'extrait ; dix lignes dans l'ordre ; chaîne, nombre, objet vide, chemin absent ; aller-retour JSON du stockage ; OFP sans repères ; OFP en livres : repère brut 12180, masse convertie à part ; DLH860 et N388SB : chaque ligne égale à la valeur du JSON ; page vide : six sections, sans repères), `controles` 127, `ofp_decode` 1141, `registre` 759, 0 échec |
| Page, Chrome sans fenêtre | **passé** : sans OFP, section absente ; import DLH860 : dix lignes après l'extrait (`"473"`, `"2858"`, `"5525"`, `"61657"`, `"66952"`, `"64094"`, `"46"`, `"35000"`, `"08L"`, `"22R"`) ; page rechargée : identiques ; OFP enregistré sans repères puis page rechargée : dix lignes « non gardé ». Aucune erreur console |

## Grille de Valeurs du vol alignée

Consigne du 29/11/2026. Jeton de cache `?v=59`.

- Cause : chaque case était une colonne flex dont le champ était poussé vers le bas (`margin-top:auto`). Un badge « REV x » ou « OFP x » sous le champ le faisait remonter, et la rangée se décalait.
- Chaque case est désormais une grille à trois rangs fixes : libellé sur deux lignes (30 px, texte aligné en bas), champ, ligne de comparaison (17 px), réservée même vide. Les cellules de la grille sont alignées en haut (`align-items:start`). Les pastilles REV et OFP du libellé restent en ligne avec son texte. Leur hauteur de ligne passe à 11 px, sinon leur décalage d'1 px faisait déborder un libellé de deux lignes.
- Le badge de comparaison tient sur une ligne (texte coupé avec « … » s'il est trop long) ; sa valeur entière est dans son titre.
- La grille des chaînes d'équipement (§0.2 bis) prend la même structure.
- Onglets FMS : pas de badges de comparaison, et pas de grille de cases (listes par page MCDU en colonnes). Inchangés.

| Contrôle | Résultat |
|---|---|
| Page, Chrome sans fenêtre | Feuille SK2801, ZFW saisi à la main, import simulé de DLH860 : 33 badges « REV x », 1 « OFP x ». Avant (`v58`) : 9, 10, 8 et 11 rangées désalignées à 1920, 1440, 1200 et 900 px, cases de 57 à 93 px. Après : 0 rangée désalignée à ces quatre largeurs (7, 6, 4 et 5 colonnes), bas des libellés, haut et bas des champs identiques dans chaque rangée, toutes les cases à 93 px, aucun libellé au-delà de deux lignes, hauteur inchangée après un clic sur un badge, pas de défilement horizontal, aucune erreur console. Captures à 1440 et 900 px vérifiées |
| Tests Node | **passé** : `controles` 127, `diagnostic` 47, `ofp_decode` 1141, `registre` 759, 0 échec |

## Bandeau SAISIE VOL : pastilles alignées, version du site

Consigne du 29/11/2026. Jeton de cache `?v=60`.

- Cause du décalage : une collision de classes. La pastille de la feuille portait `rev-chip sheet`, et `.sheet` est aussi la classe des panneaux : elle en prenait la marge basse de 14 px (pastille 7 px plus haut que les autres) et le coin arrondi de 10 px. Les modificateurs des pastilles sont désormais préfixés : `chip-doc`, `chip-feuille`, `chip-ofp`, `chip-vide`, `chip-version`. Même collision trouvée sur le badge « REV x » de la `v56`, dont la classe `rev` était celle du conteneur des pastilles (il passait en `display:flex`) : il devient `cmp-rev`, et le conteneur `hdr-pastilles`.
- Bandeau en `flex`, `align-items:center`, espacement régulier : 12 px après le titre, 6 px entre pastilles. Toutes les pastilles ont la même boîte (22 px de haut, padding 0 8 px, police mono 11 px).
- Quatrième pastille, grise et discrète, tout à droite : la version du site, écrite au démarrage depuis la constante `VERSION` de `js/main.js` (« v60 »). Le test `diagnostic` vérifie déjà que `VERSION` égale le jeton de cache : la pastille suit donc chaque incrément.
- Sous 600 px : le titre et la version sur la première ligne, les pastilles du vol sur la suivante, alignées à gauche (choix pour la pastille de version, que la consigne ne plaçait pas sous 600 px).

| Contrôle | Résultat |
|---|---|
| Page, Chrome sans fenêtre | Feuille SK2801 et OFP DLH860 importé. Avant (`v59`), à 1920 px : centres des pastilles à 33,3 / 26,3 / 33,3 px pour un titre à 27,8 px. Après, à 1920 et 900 px : titre et quatre pastilles centrés à 25,0 px, pastilles de 22 px, padding 0 8 px, marge 0, écarts de 6 px, version au bord droit de la zone de contenu. À 500 px : titre et version sur la première ligne, trois pastilles sur la seconde au bord gauche du titre. Badge « REV x » toujours gris, grille de Valeurs du vol toujours alignée (0 rangée désalignée à 1200 px). Pas de défilement horizontal, aucune erreur console. Captures à 1920, 900 et 500 px vérifiées |
| Tests Node | **passé** : `diagnostic` 49 (pastille de version écrite depuis `VERSION` ; plus de modificateur `doc`, `sheet`, `vide`, `ofp` ni de règle `.rev`), `controles` 127, `ofp_decode` 1141, `registre` 759, 0 échec |

## Onglets FMS : une valeur par ligne

Consigne du 29/11/2026. Jeton de cache `?v=61`.

- Onglets FMS Airbus et FMS A380 / A350, avec un OFP importé : chaque ligne n'affiche plus qu'une valeur, comme VALEURS DU VOL depuis la `v56`. Avant, la valeur de la feuille et celle de l'OFP s'empilaient.
- Ligne fournie par l'OFP : la valeur de l'OFP, badge OFP. Si la feuille disait autre chose, sa valeur s'affiche dessous en petit badge gris « REV x ». Un clic rétablit la feuille, avec le badge REV et « OFP x » dessous pour revenir. Les lignes `contrôle : <valeur>` suivent la même règle.
- Ligne que l'OFP ne fournit pas (HOLD, textes fixes, NIL de l'OFP, APPR sans ILS) : la valeur de la feuille, badge REV. Sans feuille : le texte du gabarit, le défaut ou NIL, sans badge.
- Aucune ligne FMS ne se saisit dans la page. La seule valeur saisie à la main qui y arrive est BARO, lue dans la case DA de Valeurs du vol : elle est gardée, sans badge si elle diffère de la feuille. SimBrief ne donne pas de DA, il n'y a donc jamais de badge « OFP x » sur cette ligne.
- LDG CONF vient de l'analyse d'atterrissage de l'OFP (`ldgCond`) : la ligne est donc « fournie par l'OFP ». Elle porte le badge OFP quand l'analyse est présente, et REV seulement si l'OFP rend NIL.
- La résolution vit dans `ofpLignes` (`js/ofp.js`) : `cell` (valeur affichée), `src` (OFP, REV ou aucune), `cmp` (badge de comparaison). L'onglet, l'export et l'onglet ALERTES lisent la même valeur. Les alertes reçoivent la source réelle de chaque ligne : un texte d'attente gardé de la feuille reste « en attente », jamais bloquant.
- Les lignes rétablies sont gardées dans `state.fmsRetablis` (sauvegarde locale). Un nouvel import ou Nouveau vol les efface, comme dans VALEURS DU VOL.
- Inchangés : le compte de lignes (39 / 79, « attendu : N ») et la forme de la section SAISIE FMS exportée. L'export écrit la valeur affichée. Sur la feuille SK2801 REV 38 et l'OFP SAS2801 réel, il est identique octet pour octet à celui de la `v60`.

| Contrôle | Résultat |
|---|---|
| Page, Chrome sans fenêtre | Feuille SK2801 REV 38, puis l'OFP SAS2801 EKCH-LPPT réel (SimBrief, généré à 16:53 UTC, piste 22R). FMS Airbus : 39 lignes, une valeur chacune (deux avant, en `v60`) : 32 OFP et 7 REV (HOLD × 4, Première action, Validation × 2, toutes inchangées). 23 badges « REV x » : COST INDEX, CRZ TEMP, ZFW, BLOCK ; RWY (REV 12), V1, VR, V2, FLAPS/THS et FLEX TO TEMP de PERF TAKE OFF ; RWY, SID et TRANS de DEPARTURE ; Route, Points hors airway, Points en coordonnées, DIST, VIA, STAR, ALT CSTR, TRANS LVL, VAPP, VOR1/ILS. Pas de badge sous FROM, TO, FLT NBR, ALTN, CRZ FL, APPR, ILS, LDG CONF et CRS, égaux des deux côtés. Clic « REV 142 » sous V1 : « REV contrôle 142 », « OFP 159 » dessous, export V1 `contrôle : 142`. Page rechargée : V1 toujours rétablie. Clic « OFP 159 » : retour à l'OFP. Réimport et Nouveau vol : choix effacés. Alertes et Valeurs du vol identiques à la `v60`. FMS A380 / A350 (OFP N388SB, section A388 de test) : 79 lignes, une valeur chacune, « REV 140 » sous V1. Pas de défilement horizontal à 500 et 900 px, aucune erreur console. Captures à 1440 et 500 px vérifiées |
| Tests Node | **passé** : `ofp_decode` 1213 (72 nouveaux : une valeur et une source par ligne, règles 1 à 5 sur la feuille SK2801 REV 37 et un OFP construit, NIL de l'OFP, ligne rétablie, export, BARO, rendu d'une ligne), `controles` 127, `diagnostic` 49, `registre` 759, 0 échec |
