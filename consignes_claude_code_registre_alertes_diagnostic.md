# Consigne Claude Code : registre unique, alertes, diagnostic à copier

Dépôt : checklist-IF, branche `main`. **Trois lots, trois commits séparés**, dans l'ordre (le lot A est le socle des deux autres). Aucun changement de comportement visible pour l'utilisateur à la fin du lot A, à part des erreurs qui deviennent visibles au lieu d'être silencieuses. Pas de questions intermédiaires. Jeton de cache : `?v=51` vers `?v=52` au dernier commit (si la consigne précédente n'est pas encore passée en v51, enchaîner les numéros).

Objectif général : le briefing ne doit plus casser en silence. Toute ligne non comprise, toute case attendue et vide, toute incohérence entre feuille REV, OFP et saisie doit remonter dans un onglet ALERTES, et l'utilisateur doit pouvoir copier un diagnostic complet en un clic pour le coller à Claude.

## Lot A : registre unique des champs (`js/data/registre_champs.js`)

Aujourd'hui la connaissance des cases est répartie entre `registre.js`, `fields.js`, `labels.js`, `ofp_map.js`, `ofp_valeurs_map.js`, `fms_types.js` et les parseurs. Regrouper dans **un seul fichier de données**, une entrée par case, sans supprimer encore les anciens fichiers (lot A = construction et branchement, pas nettoyage).

Modèle d'une entrée :

```js
{
  id: 'vapp',                       // identifiant stable, unique
  onglet: 'valeurs',                // valeurs | fms_airbus | fms_a380 | identite
  section: 'Cartouche 3',           // titre de section tel qu'affiché
  libelle: 'VAPP KT',
  alias: ['Vapp', 'VAPP', 'vitesse d approche'],  // écritures tolérées dans la feuille REV (comparaison sans accents, casse ni ponctuation)
  unite: 'kt', type: 'entier',      // entier | decimal1 | texte | heure | fl | coord | liste
  sources: { rev: '§A.4', ofp: d => d.vapp, manuel: true },
  fms: ['airbus', 'a380'],          // onglets FMS où la case apparaît, sinon []
  obligatoire: ['airbus', 'a380'],  // contextes où la case doit être remplie avant le vol
  bornes: { min: 100, max: 180 },   // plausibilité, optionnel
  aide: 'VREF + max(5, min(15, vent de face / 3)).'
}
```

Travail :

1. Générer le registre à partir de l'existant (toutes les cases de VALEURS DU VOL, des deux FMS, de l'identité du vol). Chaque case existante doit avoir une entrée, aucune case ne doit disparaître de l'affichage.
2. Brancher dessus : rendu des onglets (libellés, sections, ordre), parseur de feuille REV (reconnaissance par `alias`), import OFP (`sources.ofp`), sélection FMS (`fms` + `fms_types.js`), état sauvegardé (clé = `id`).
3. **Parseur tolérant** : une ligne de la feuille qui ne correspond à aucun alias n'est plus ignorée, elle est stockée dans `state.nonReconnues` avec son numéro de ligne et sa section. Un titre de section absent ne fait plus échouer la lecture : les cases de cette section restent vides et sont signalées.
4. Test : `tests/registre.test.js` : identifiants uniques, chaque case affichée a une entrée, chaque entrée avec `sources.ofp` est couverte par les fixtures (DLH860, N388SB) sans exception JavaScript, aucun alias en double entre deux cases.

Commit : `Registre unique des champs (lot A)`.

## Lot B : moteur de contrôles et onglet ALERTES

Nouveau bouton d'onglet **ALERTES** avec un compteur dans le libellé (« ALERTES · 3 »), rouge s'il y a au moins une alerte bloquante, ambre sinon, discret à zéro.

Les règles sont **des données**, dans `js/data/controles.js`, une entrée par règle :

```js
{ id: 'v1_vr_v2', gravite: 'bloquant', champs: ['v1','vr','v2'],
  test: v => !(v.v1 <= v.vr && v.vr <= v.v2),
  message: v => `V1 ${v.v1} / VR ${v.vr} / V2 ${v.v2} : ordre incohérent.` }
```

Trois gravités : `bloquant` (ne pas voler avec ça), `avertissement` (à vérifier), `info`. Règles de départ, à compléter avec ce que le dossier (`briefing.md`, `page_A380-800_FMS.md`) impose déjà :

- Structure : lignes de feuille non reconnues (info, avec les lignes) ; section attendue absente (avertissement) ; case `obligatoire` pour le FMS du type vide (bloquant si FMS, avertissement sinon) ; type d'avion inconnu de `fms_types.js` (avertissement).
- Cohérence REV / OFP : piste départ, piste arrivée, dégagement, niveau de croisière, type d'avion, immatriculation différents entre feuille et OFP (avertissement, montrer les deux valeurs).
- Vitesses : V1 ≤ VR ≤ V2 ; VAPP = VREF + 5 à 15 ; vitesses hors `bornes` du registre.
- Masses et carburant : TOW ≤ MTOW, LW ≤ MLW, ZFW ≤ MZFW en prenant les maxima de l'OFP (`weights.max_tow`, `max_ldw`, `max_zfw`) ; bloc ≥ trip + réserve + dégagement ; LW ≈ TOW − trip (écart > 500 kg = avertissement) ; BINGO = MIN DIV + 5 % (écart = info).
- Trajectoire : réduction < accélération ; transition cohérente avec `origin.trans_alt` ; niveau de croisière pair/impair selon la route magnétique (info seulement, les régions diffèrent).
- Temps : cycle AIRAC de l'OFP différent du cycle courant (avertissement) ; OFP généré il y a plus de 12 h (info) ; EOBT passé de plus d'une heure (info).
- Coordonnées : format `ddmmN/dddmm` respecté sur chaque point (bloquant si non).

Chaque alerte affichée donne : gravité, message, cases concernées avec leur valeur et leur **source** (REV, OFP, manuel, vide), et un bouton « Aller à la case » qui ouvre l'onglet et met la case en surbrillance. Les contrôles se recalculent à chaque changement de case, chargement de feuille ou import OFP.

Test : `tests/controles.test.js` : chaque règle déclenchée au moins une fois sur un cas construit, et zéro alerte bloquante sur les deux fixtures importées proprement.

Commit : `Moteur de controles et onglet ALERTES (lot B)`.

## Lot C : « Copier le diagnostic »

Dans l'onglet ALERTES, un bouton **Copier le diagnostic** (et le même en bas de chaque onglet, petit). Il copie dans le presse-papiers un bloc Markdown, pensé pour être collé tel quel à Claude :

```
## Diagnostic checklist-IF
- Page : v52, commit abc1234, 2026-11-29 15:40 UTC, Chrome 142 / Windows
- Vol : N388SB LFPG→DXXX, A388, FMS A380/A350
- Feuille REV : REV 37, chargée 15:12 UTC, 3 lignes non reconnues
- OFP : importé 15:14 UTC, généré 11:16 UTC, AIRAC 2611, Pilot ID 1312837
### Alertes (2 bloquantes, 3 avertissements, 4 infos)
- [BLOQUANT] v1_vr_v2 : V1 152 / VR 150 / V2 158 : ordre incohérent. (v1=152 OFP, vr=150 manuel, v2=158 OFP)
- ...
### Lignes de la feuille non reconnues
- l.48 (section Cartouche 3) : « Vitesse d'aproche : 142 »
### Cases obligatoires vides (FMS A380/A350)
- da, inbound_nm
### Erreurs JavaScript capturées
- 15:14:02 TypeError: ... (js/ofp.js:212)
### Dernières actions
- 15:12 charger feuille briefing_prevol_IF_REV37.md
- 15:14 importer OFP 1312837 (200, 48 ko)
### Extrait OFP (chemins utilisés par les alertes)
- tlr.takeoff.runway[27L].speeds_v1 = "152"
```

Pour l'alimenter :

- `window.addEventListener('error')` et `unhandledrejection` : garder les 20 dernières erreurs en mémoire (pas dans `localStorage`).
- Journal des 10 dernières actions utilisateur (charger feuille, importer OFP, aligner sur l'OFP, modifier une case : seulement l'identifiant, pas la valeur).
- Version de la page : constante `VERSION` dans `js/main.js` égale au jeton de cache, et le commit court si disponible (sinon omettre).
- Jamais de données personnelles au-delà du Pilot ID et de l'indicatif. Pas d'OFP complet : seulement les chemins cités par les alertes.
- Repli si le presse-papiers est refusé : ouvrir le bloc dans une zone de texte sélectionnée.
- En plus du bouton, un lien **« Ouvrir un ticket GitHub »** : `https://github.com/Milan2505/checklist-IF/issues/new?title=...&body=...` avec le même bloc (tronqué à 6 000 caractères avec la mention « diagnostic complet copié dans le presse-papiers »).

Test : `tests/diagnostic.test.js` : le bloc contient toutes les sections, est valide Markdown, ne contient aucune valeur de case modifiée à la main hors des alertes.

Commit : `Diagnostic a copier (lot C, v52)`, après passage du jeton de cache.

## Contrôles avant chaque commit

1. Tous les tests Node passent (anciens et nouveaux).
2. Page locale : charger une feuille REV 37, importer N388SB, onglet ALERTES cohérent, « Aller à la case » fonctionne, « Copier le diagnostic » produit le bloc attendu.
3. Charger volontairement une feuille avec un titre de section modifié : la page ne casse pas, l'alerte « section absente » apparaît, le diagnostic la cite.
4. Les onglets existants (VALEURS DU VOL, FMS AIRBUS, FMS A380 / A350, LIENS) se comportent comme avant.
5. `rapport_REV33.md` : section « Registre, alertes et diagnostic », avec la liste des règles livrées.
