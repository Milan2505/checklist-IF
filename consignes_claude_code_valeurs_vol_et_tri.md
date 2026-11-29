# Consigne Claude Code : VALEURS DU VOL remplies par l'OFP, puis tri du dépôt

Dépôt : checklist-IF, branche `main`. Deux lots, **deux commits séparés** (le second doit pouvoir être annulé seul). Pas de questions intermédiaires, pas de tours de vérification au-delà du §5. Jeton de cache : `?v=49` vers `?v=50` dans `index.html`.

## Lot 1 : l'import OFP remplit aussi l'onglet VALEURS DU VOL

### 1.1 Principe

Quand l'utilisateur importe l'OFP (bouton IMPORTER L'OFP, déjà en place dans `js/ofp.js`, données normalisées par `ofpNormaliser` / `ofpDerive`), remplir en même temps les champs de l'onglet VALEURS DU VOL que SimBrief fournit. Règles :

- Un champ **vide** est rempli par l'OFP.
- Un champ **déjà saisi à la main** est conservé (la page promet déjà « une case corrigée à la main le reste pour tout le vol »). Une valeur venue d'un import OFP précédent n'est pas une saisie manuelle : elle est remplacée par le nouvel import.
- Marquer visuellement les champs remplis par l'OFP (petit badge `OFP`, même style que les badges existants `IDENTITÉ`), badge retiré dès que l'utilisateur modifie la case.
- Après l'import, une ligne de bilan sous le bouton : « VALEURS DU VOL : 31 champs remplis par l'OFP, 2 conservés (saisie manuelle), 9 non fournis par SimBrief ».
- Un champ que SimBrief ne fournit pas n'est **jamais** touché ni inventé.

### 1.2 Correspondances

Chemins JSON v2 (fixtures locales : `exemples_simbrief/*_v2.json`). **Vérifie chaque chemin sur les deux fixtures avant de coder** ; si un chemin ci-dessous est faux ou absent, prends le bon et note l'écart dans le rapport. Formats : ceux déjà définis dans `OFP_FMT` (tonnes, FL, HHMM, etc.) ; les masses de cet onglet sont en **kg entiers**, comme les libellés l'indiquent.

| Champ VALEURS DU VOL | Source JSON v2 | Remarque |
|---|---|---|
| Compagnie aérienne (code OACI) | `general.icao_airline` | |
| Numéro du vol | `general.flight_number` | |
| Partir → Arriver | `origin.icao_code` + `destination.icao_code` | format `LFPG → DXXX` |
| Heure de départ (EOBT) | `times.sched_out` (epoch) | `HHMM` UTC |
| Type d'aéronef | `aircraft.icao_code` | |
| Indicatif d'appel ATC | `atc.callsign` | |
| Facteur carburant | chercher dans `general` / `fuel` / `params` | ne rien mettre si absent |
| Inscription | `aircraft.reg` | |
| Numéro fin | `aircraft.fin` | |
| SELCAL | `aircraft.selcal` | |
| Code mode-S | `aircraft.icao_hex` ou équivalent | vérifier |
| Cycle AIRAC | `params.airac` | |
| Taxi sortie / entrée | `times.taxi_out` / `times.taxi_in` (secondes) | minutes, format `20 / 8` |
| Bloc horaire prévu | `times.sched_block` (secondes) | `H:MM` |
| Altitude (pieds) | `general.initial_altitude` | pieds entiers |
| Passagers | `weights.pax_count` | |
| Fret kg | `weights.cargo` | |
| Charge utile kg | `weights.payload` | |
| Poids zéro carburant kg | `weights.est_zfw` | |
| Extra kg | `fuel.extra` | |
| Identifiant du pilote | `params.user_id` ou la clé pilote `if-checklist-pilot-v1` | |
| Selected route | `general.route` | |
| Piste départ / arrivée | `origin.plan_rwy` / `destination.plan_rwy` | |
| Cap départ / arrivée | `tlr.takeoff.runway[].magnetic_course` / `tlr.landing.runway[].magnetic_course` | piste planifiée uniquement |
| Dégagement | `alternate[0].icao_code` | |
| Cap dégagement | `alternate[0].avg_track_true` ou champ cap du dégagement | vérifier le nom exact |
| Distance dégagement NM | `alternate[0].distance` | |
| V1 / VR / V2 / Flex | `tlr.takeoff.runway[]` piste planifiée : `speeds_v1`, `speeds_vr`, `speeds_v2`, `flex_temperature` | déjà extraits par `ofpDerive` |
| Volets | `tlr.takeoff.runway[].flap_setting` | |
| Altitude initiale ft | `general.initial_altitude` | |
| Réduction ft / Accélération ft | dérivées existantes (élévation +1500 / +3000) | réutiliser `ofpDerive` |
| Transition ft | `origin.trans_alt` | |
| ILS | `tlr.landing.runway[].ils_frequency` | |
| Vref kt / Vapp kt | `tlr.landing.distance_dry.speeds_vref` / `d.vapp` existant | |
| Bloc kg | `fuel.plan_ramp` | |
| Bingo kg | `fuel.min_takeoff` | |
| Min div kg | `fuel.alternate` + `fuel.reserve` | somme |
| Trip kg | `fuel.enroute_burn` | |
| TOW kg / LW kg | `weights.est_tow` / `weights.est_ldw` | |
| Montée IAS kt / Montée Mach | `general.climb_profile` (ex. `250/300/78`) | 2e et 3e valeurs ; la 1re va dans « Montée basse kt » |
| Croisière Mach | `general.cruise_mach` ou `general.cruise_profile` | |
| Descente Mach / Descente IAS kt | `general.descent_profile` (ex. `78/300/250`) | 1re et 2e valeurs |
| Équipement OACI / Transpondeur / PBN | `aircraft.equip`, `aircraft.transponder`, `atc.pbn` ou équivalent | seulement si vides |

**Non fournis par SimBrief, à laisser intacts** : Porte départ, Porte arrivée, Autobrake départ/arrivée, DA ft, Inbound NM, Point inbound, Masse à vide IF (celle d'Infinite Flight, différente de l'OEW SimBrief), Montée initiale kt, Approche lisse kt, Vitesse FAF kt, Plancher finale kt, Article 18.

### 1.3 Code

- Ajouter `js/data/ofp_valeurs_map.js` sur le modèle de `js/data/ofp_map.js` : une entrée par champ `{ champ, v: d => ..., src: 'chemin JSON' }`.
- Dans `js/ofp.js`, après `ofpAdopter`, appeler une fonction `ofpRemplirValeurs(d)` qui applique la table en respectant les règles du §1.1 et met à jour l'état de l'onglet (même mécanisme que la saisie manuelle, pour que la sauvegarde locale et l'export restent cohérents).
- Tests : ajouter à `tests/ofp_decode.test.js` les valeurs attendues pour les deux fixtures (DLH860 A20N et N388SB A388) sur au moins 20 champs, dont la règle « champ manuel conservé ».

## Lot 2 : tri du dépôt

Commit séparé, message `Tri du depot : fichiers obsoletes`. Méthode :

1. Inventaire : pour chaque fichier, est-il référencé par `index.html`, un module JS, un test, ou le README ? Lister les non référencés.
2. **Supprimer** (git garde l'historique) : modules JS/CSS/images non référencés, fichiers `consignes_claude_code_*.md` dont le contenu est déjà appliqué et consigné dans un rapport, fichiers de travail temporaires, doublons.
3. **Ne pas toucher** : les feuilles de vol `briefing_prevol_IF_REV*.md` et toute donnée de vol (déplace-les dans `archives/` si elles ne sont plus chargées par la page, sans les supprimer), `rapport_REV*.md`, `tests/`, `exemples_simbrief/README.md`, `.gitignore`, `.vscode/`.
4. Lister dans `rapport_REV33.md` (section « Tri du dépôt ») : supprimés, déplacés, conservés avec doute. Si un fichier te semble inutile mais que tu n'es pas sûr, conserve-le et mets-le dans « conservés avec doute ».

## Lot 3 : SimBrief dans le cadre (onglet LIENS)

Si tu peux le vérifier en 2 minutes avec un vrai navigateur : SimBrief Dispatch reste-t-il sur son écran de chargement dans l'iframe ? Si oui, passer `apercu: false` dans `js/data/liens.js`. Sinon, laisser et le noter.

## 5. Contrôles avant chaque commit

1. Tests Node : tous passent.
2. Import OFP N388SB sur la page locale : VALEURS DU VOL remplies, badge `OFP`, ligne de bilan, champs non fournis intacts, une saisie manuelle préalable conservée.
3. Les onglets FMS AIRBUS et A380-800 FMS se remplissent toujours.
4. `index.html` en `?v=50`, commit, push.
