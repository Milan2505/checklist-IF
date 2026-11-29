# Consigne Claude Code : remplissage en deux temps (REV puis OFP) et FMS selon le type d'avion

Dépôt : checklist-IF, branche `main`, un seul commit. Pas de questions intermédiaires. Jeton de cache `?v=50` vers `?v=51` dans `index.html`.

## 1. Remplissage en deux temps de VALEURS DU VOL

Ordre voulu par l'utilisateur :

1. **Temps 1, la feuille REV** (CHARGER LE BRIEFING) remplit tout ce qu'elle contient, comme aujourd'hui.
2. **Temps 2, l'OFP** remplit le reste. Dès qu'une feuille REV est chargée et qu'aucun OFP n'a encore été importé pour ce vol, afficher sous le bandeau DÉPART / ARRIVÉE un bouton raccourci **« Remplir le reste avec l'OFP »**. Il lance exactement l'import OFP actuel (même Pilot ID, même `ofpImporter`), donc il remplit en une fois : les cases vides de VALEURS DU VOL **et** le FMS (§2). Une fois l'OFP importé, le bouton disparaît et le bouton IMPORTER L'OFP habituel reste disponible pour réimporter.

Règles de priorité, qui remplacent la règle actuelle « l'OFP remplace la valeur de la feuille » :

- Case vide : remplie par l'OFP, badge `OFP`.
- Case remplie par la feuille REV : **valeur REV conservée**. Si l'OFP donne une valeur différente, afficher à côté un badge discret `OFP 82 881` (la valeur OFP) : l'utilisateur veut comparer ce que la feuille annonçait et ce que SimBrief calcule. Un clic sur ce badge remplace la valeur par celle de l'OFP (badge `OFP` alors).
- Case saisie à la main : conservée, même badge de comparaison si l'OFP diffère.
- Une ligne « Tout aligner sur l'OFP » à côté du bilan remplace d'un coup toutes les valeurs REV par celles de l'OFP (pas les saisies manuelles).
- Bilan mis à jour : « 31 remplis par l'OFP, 14 REV conservés dont 6 différents de l'OFP, 2 manuels, 18 non fournis ».

## 2. FMS adapté au type d'avion

Dans Infinite Flight, deux systèmes FMS existent pour Airbus. Le type vient de la feuille REV (type d'aéronef) ou, à défaut, de `aircraft.icao_code` de l'OFP ; l'OFP a priorité si les deux diffèrent (le signaler dans le bilan).

| Codes OACI | Onglet et gabarit |
|---|---|
| A318, A319, A320, A321, A19N, A20N, A21N, A332, A333, A338, A339, A342, A343, A345, A346 | **FMS Airbus**, gabarit §2.5 de `briefing.md` (39 lignes) |
| A388, A359, A35K | **A380-800 FMS**, §15 de `page_A380-800_FMS.md` (79 lignes) ; renommer l'onglet **« FMS A380 / A350 »** |

Comportement :

- L'onglet qui correspond au type est mis en avant (ordre des boutons : il passe en premier, libellé complété par le type, ex. « FMS Airbus · A21N », « FMS A380 / A350 · A35K ») et c'est lui que l'import remplit.
- L'autre onglet FMS reste accessible mais affiche en tête « Ce FMS ne correspond pas au type du vol (A21N). » et n'est pas rempli.
- Type inconnu ou non Airbus : comportement actuel, les deux onglets visibles, aucun mis en avant, et une ligne « Type XXX : FMS non géré, choisis l'onglet à la main ».
- Les 79 lignes servent telles quelles pour l'A350 : même système FMS dans IF. Si une ligne du gabarit A380 est manifestement propre à l'A380 (nombre de réservoirs, par exemple), la garder mais la marquer `A380 uniquement` dans la table `OFP_MAP_A388` et la laisser vide pour A359/A35K ; le noter dans le rapport.
- Stocker la table codes → FMS dans `js/data/fms_types.js` pour qu'elle soit facile à compléter.

## 3. Workflow GitHub

Remplacer `.github/workflows/blank.yml` par `tests.yml` : à chaque push et pull request sur `main`, `actions/checkout`, `actions/setup-node` (Node 20), puis la commande qui lance les tests du dossier `tests/`. Rien d'autre.

## 4. Fichiers

- `js/ofp.js` : règles de priorité du §1, bouton raccourci, bilan, « Tout aligner sur l'OFP ».
- `js/data/fms_types.js` (nouveau), `js/fms.js` / `js/fmsairbus.js` / module A380 : sélection et mise en avant de l'onglet.
- `css/style.css` : badge de comparaison, bouton raccourci, bandeau « ne correspond pas au type ».
- `tests/ofp_decode.test.js` : cas « REV conservé + badge OFP différent », cas « case vide remplie », cas A21N → FMS Airbus, cas A35K → FMS A380/A350, cas type inconnu.
- `rapport_REV33.md` : section « Remplissage en deux temps et FMS par type ».

## 5. Contrôles avant commit

1. Tests Node : tous passent.
2. Page locale : charger une feuille REV, le bouton « Remplir le reste avec l'OFP » apparaît ; cliquer, VALEURS DU VOL complété sans écraser les valeurs REV, badges de comparaison là où ça diffère, FMS du bon type rempli, l'autre onglet affiche l'avertissement.
3. Import N388SB : onglet « FMS A380 / A350 · A388 » en premier ; import DLH860 (fixture A20N) : « FMS Airbus · A20N » en premier.
4. `index.html` en `?v=51`, commit `Remplissage REV puis OFP, FMS par type (v51)`, push.
