Répond à : 003, 005
Statut : compte rendu

# REV 39 dans la page : compte rendu

Consigne 003 exécutée, avec le correctif 005 arrivé en cours de travail (autobrake arrivée lu dans l'OFP). Commit local, rien n'est poussé. Jeton de cache : v62.

Référence suivie : la table « SOURCE DE CHAQUE CASE » du §A.4 et le §2.5 à 40 lignes de `briefing.md`, dans leur version corrigée par 005.

## Fait

### A. Feuille réduite REV 39

1. **Quatorze valeurs jugées.** La liste est dans `FEUILLE_REV39` (`js/data/registre_champs.js`) : six champs au §0.1, six au §0.2 (Variante et les trois Profils compris) et les deux portes.
   - Le format est lu par `formatFeuille` : une feuille marquée REV 39 ou plus est une feuille réduite.
   - Le bandeau titre « Feuille incomplète — r/14 valeurs ». La pastille affiche « r/14 valeurs » et le toast « 14/14 valeurs, le reste vient de l'OFP ».
   - Bandeau et pastille se recalculent sur les valeurs courantes (`compteCourant`, `js/alert.js`). Une case remplie après la lecture, par l'OFP ou à la main, ne compte plus comme manquante.
   - `ofpAppliquer` rappelle `paintAlert` et `paintBadge`, donc le compte n'est plus figé après un import.
   - Avec un OFP chargé, la pastille donne le compte par source. Sur SK2801 : « 48 cases : 31 OFP · 14 règle · 1 feuille · 1 NIL · 1 vide » (porte d'arrivée vide).
2. **`section_absente`.** En REV 39, seules §0.1, §0.2 et le cartouche ② sont attendus. Aucune section SAISIE FMS n'est réclamée (`ctx.formatFeuille`).
3. **Reconnaissance feuille ou dossier** : `natureDocument` (`js/parser/extract.js`), appelée par `applyDoc`. Trois critères, dans l'ordre :
   - le titre H1 : « FEUILLE SIMBRIEF » donne une feuille, « BRIEFING PRÉ-VOL » un dossier ;
   - à défaut, la signature d'une feuille : une porte, la compagnie et le type lus ;
   - à défaut, l'ancien seuil (moins de 8 cellules et au moins 20 renvois).
4. **Une feuille REV 37/38 complète se charge comme avant.** Essai sur l'archive SK2801 REV 37 : 48/48 cases, aucun bandeau, aucune section absente.

### B. Les douze cases qui ne venaient que de la feuille

Chaque case du registre porte maintenant `sources.genre` (`regle` ou `nil`), avec `ref` (le §) ou `motif`. Le badge de la case affiche OFP, RÈGLE ou NIL ; le § ou le motif est dans l'info-bulle. Le badge des cases reprises de la feuille s'appelle FEUILLE (il s'appelait REV).

Les badges de comparaison sous les cases, « REV x » et « OFP x », gardent leur nom.

Valeurs calculées dans `ofpReglesRev39` (`js/ofp.js`) :

| Case | Source | Résultat sur SK2801 |
|---|---|---|
| Autobrake départ | règle §4 : MAX | MAX |
| Autobrake arrivée | **OFP (005)** : `brake_setting` de `distance_wet` si la surface est `wet`, sinon de `distance_dry` ; absent : NIL motivé | MAX MAN |
| Altitude initiale | règle §A.4 : première `sid_star_altitude` d'un point SID en montée, sinon élévation + 3000 à la centaine supérieure | 3100 (RUBAT et TOBIS n'ont pas de contrainte) |
| DA | règle §A.4 : élévation d'arrivée + 200 | 555 |
| Inbound | règle §A.4 et §6.6 : 10 | 10 |
| Point inbound | NIL : l'OFP ne porte pas l'approche | NIL |
| Masse à vide IF | registre §9 (`js/data/masses_vide.js`) ; type absent : NIL | 44300 |
| Montée initiale | règle §5.1 : V2 + 10 | 171 |
| Approche lisse | règle §5.1 : famille A320 2 × LW (t) + 85, autres types Vref + 50 | 205 |
| Vitesse FAF | règle §5.1 : 180 | 180 |
| Plancher finale | règle §6.4 : Vapp − 5, relevé au plancher du type | 130 |
| Fuel Factor | NIL motivé ; n'est plus obligatoire | NIL |
| Mode-S | NIL motivé | NIL |

Réduction, Accélération, BINGO, MIN DIV et Vapp portent aussi le badge RÈGLE, avec le § de la table.

**Contrôle ZFW** : nouvelle règle `oew_zfw`, de niveau avertissement.
- Elle compare `weights.oew` à la masse à vide IF : la case si elle est remplie, sinon le registre du §9.
- Au-delà de 500 kg d'écart : « Regénérer avec ZFW forcé à X kg », avec X = masse à vide IF + `weights.payload`.
- Sur SK2801 : 44339 contre 44300, soit 39 kg, pas d'alerte. Sur une copie avec oew = 46000, l'alerte sort avec X = 57133.

### C. Corrections

1. **Arrondis.** Réduction et Accélération passent à la centaine supérieure, partout, lignes A388 T.O et GA comprises.
2. **Nouvelle ligne `ARRIVAL | TRANS`**, juste après STAR, lue dans `general.star_trans`, sinon NONE. VIA vaut NONE et ne lit plus `star_trans`. Le gabarit fait 40 lignes dans le registre, les commentaires et les tests.
3. **`VERT REV | ALT CSTR`** : liste « POINT altitude » des contraintes du navlog. Sans aucune contrainte, la ligne vaut `vide` ; sans navlog, NIL. « TOC FL… » a disparu.
   - Sur SK2801 : `XAMAX -FL290, MAZUK FL080, ERNIL FL080, RELKU FL080, ZEFFI FL080, PT842 FL080, PT840 FL080, PESEX 4000`.
4. **PACKS=ON et ALTN RTE=DCT : aucune règle écrite trouvée, rien n'a changé.**
   - `briefing.md` et `page_A380-800_FMS.md` (§6 et §15) disent « ON ou OFF/APU » pour PACKS. Pour ALTN RTE, ils disent « route réelle la plus déposée ; à défaut, celle de l'OFP ».
   - Aucun texte ne dit « bleed absent → ON » (`js/ofp.js:291`) ni « route vide → DCT » (`js/ofp.js:367`).
   - Le seul « DCT » du dossier est la saisie du formulaire SimBrief au §0.8, sous un libellé ignoré.
5. **`scanProse`** retire les colonnes 3 et suivantes des tableaux avant de lire la prose. « Faro, 152° / 119 NM » en colonne 3 n'est plus lu.

### Hors consigne

- **Info-bulles des cases importées.** `paintUnresolved` effaçait le titre de toute case qui ne venait pas de la feuille. L'info-bulle « Valeur importée de l'OFP » disparaissait donc déjà avant la REV 39. Une case importée garde maintenant son titre.
- **Format accepté pour l'autobrake arrivée.** Le parseur l'accepte jusqu'à 8 caractères au lieu de 4, pour laisser passer « MAX MAN » tel que l'OFP l'écrit.
- **Version de l'OFP stocké.** `OFP_VERSION` passe à 2 : un OFP enregistré par la v61 est ignoré, il faut le réimporter.

## Chemins JSON (OFP SK2801, `dernier_ofp_1312837.json`, json=v2)

**Confirmés**, avec la valeur lue :
- Identité : `atc.callsign` (SAS2801), `general.icao_airline` (SAS), `aircraft.icaocode` (A20N).
- Pistes : `origin.plan_rwy` (22R), `destination.plan_rwy` (02).
- Décollage, `tlr.takeoff.runway[22R]` : `magnetic_course` (216), `speeds_v1/vr/v2` (159/160/161), `flap_setting` (1), `flex_temperature` (71).
- Dégagement : `alternate[0].icao_code/track_mag/gc_distance` (LPFR, 153, 119).
- Altitudes : `origin.elevation` (17), `origin.trans_alt` (5000), `destination.elevation` (355).
- Atterrissage :
  - `tlr.landing.runway[02].ils_frequency` (109.10) et `headwind_component` (7) ;
  - `tlr.landing.distance_dry.speeds_vref` (130) ;
  - `tlr.landing.conditions.surface_condition` (wet) ;
  - `tlr.landing.distance_dry.brake_setting` et `distance_wet.brake_setting` (MAX MAN, MAX MAN).
- Carburant : `fuel.plan_ramp/alternate_burn/reserve/extra/enroute_burn`.
- Masses : `weights.payload/est_zfw/est_tow/est_ldw/oew` (12833, 57172, 66694, 59799, 44339).
- Profils : `general.climb_profile/cruise_mach/descent_profile`.
- Navlog et procédures : `general.star_trans` (vide), `navlog.fix[].sid_star_altitude` et `is_sid_star`.

**Non trouvés :**
- code Mode-S ;
- facteur carburant au format P00 (`aircraft.fuelfactor` vaut « 1 ») ;
- approche et FAF ;
- **réglage de freinage au décollage** : `tlr.takeoff.runway[]` et `tlr.takeoff.conditions` n'ont aucun champ « brake » (réponse à la question de 005, la règle §4 MAX reste) ;
- contrainte d'altitude sur la SID de cet OFP (RUBAT et TOBIS ont `sid_star_altitude` vide).

## Choix faits, à valider

- **XAMAX dans ALT CSTR.** Le point est inclus alors que `is_sid_star=0`. C'est l'entrée de la STAR et il porte une contrainte (-29000). La liste prend tout point du navlog dont `sid_star_altitude` est rempli.
- **Format de ALT CSTR.**
  - FL au-dessus de l'altitude de transition du départ en montée, et à partir du niveau de transition de l'arrivée en descente.
  - Le signe de l'OFP est gardé (`-FL290`), et les points sont séparés par une virgule.
- **Cases obligatoires : 48 et non 49.** Fuel Factor n'est plus obligatoire (003 §B), alors que la table §A.4 annonce « 49 cases ». La pastille compte les 48 obligatoires.
- **Vitesse FAF.** La case vaut toujours 180. L'alternative « VFE du cran sorti − 10 » n'est pas dans l'OFP ; elle est citée dans l'info-bulle.
- **Approche lisse du CRJX.** La règle dit « Vref volets 45 + 50 ». La page prend la Vref de l'OFP, quel que soit le cran de volets de l'analyse d'atterrissage.
- **A318 dans le registre des masses à vide.** Il est repris malgré le « ≈ » du registre. L'info-bulle le signale.
- **Autobrake arrivée = MAX MAN** sur SK2801. Ce n'est pas un cran d'autobrake ; §8 le dit déjà.

## Pas fait, ou pas vérifiable

- **Fixtures DLH860 et N388SB absentes** du dépôt local : seul l'OFP SK2801 est là.
  - Leurs tests sont sautés et annoncés comme tels.
  - Leurs attendus sont mis à jour mais n'ont pas tourné : fuelfactor et modes à NIL, oew, plus de « TOC FL350 », GA THR RED et ACCEL calculés depuis l'élévation à la centaine supérieure.
- **Pas d'essai dans un vrai navigateur** : lancer Edge sans écran demandait une approbation que je n'avais pas.
  - À la place, essai de la page entière dans un bac Node avec un DOM factice : feuille REV 39, puis OFP SK2801, puis dossier, puis feuille REV 37.
  - Bandeau, pastille, toasts, badges et info-bulles se sont affichés comme décrit plus haut, sans aucune erreur.
  - Un contrôle à l'écran par Milan reste à faire.

## Tests

| Suite | Avant | Après |
|---|---|---|
| `tests/ofp_decode.test.js` | 578 passés, 27 échecs | 808 passés, 0 échec |
| `tests/registre.test.js` | 756 passés, 2 échecs | 808 passés, 0 échec |
| `tests/controles.test.js` | 115 passés, 0 échec | 128 passés, 0 échec |
| `tests/diagnostic.test.js` | 47 passés, 0 échec | 47 passés, 0 échec |

Cas ajoutés :
- **OFP SK2801 réel.**
  - Une ligne par case de la table : ses 49 cases (Fuel Factor compris) plus Mode-S.
  - Les nouvelles lignes du §2.5 : TRANS, VIA, ALT CSTR, plus une copie avec `star_trans` et une copie sans contrainte.
  - L'altitude initiale sur une copie dont TOBIS porte +7000.
  - Les badges de source et le compte par source.
  - L'autobrake d'arrivée en `distance_dry` et sans `brake_setting`.
  - Le contrôle ZFW réel et sur une copie à 46000.
- **Feuille REV 39** bâtie sur le gabarit avec les valeurs de SK2801 : 14/14, aucun libellé inconnu, aucune section absente. Une variante à 12/14 nomme les manques.
- **Feuille REV 37** : 48/48.
- **`scanProse`** ne lit plus la colonne 3 mais lit toujours la prose.
- **`natureDocument`** sur `briefing.md`, la feuille REV 39, la feuille REV 37, une feuille sans titre et l'ancien seuil.
- **`oew_zfw`** : registre, case saisie, type absent du registre.
- **`section_absente`** en REV 39 et en REV 38.

Points ouverts ajoutés à `equipe/OUVERT.md` : 2 à 8.
