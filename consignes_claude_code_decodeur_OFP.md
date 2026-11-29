# CONSIGNES CLAUDE CODE · DÉCODEUR OFP SIMBRIEF POUR LES ONGLETS FMS

Ajout d'interface, **sans nouvelle REV** : `briefing.md`, le parseur des cartouches, le registre (`js/parser/registre.js`) et `FIELDS` ne changent pas. Aucune nouvelle clé au registre. Rien de ce qui est décrit ici ne touche au badge REV, au dossier ni à la feuille chargée.

Objet : la page lit l'OFP généré par SimBrief et remplit elle-même les deux sections **SAISIE FMS** (39 lignes famille A320 dans l'onglet FMS Airbus, 79 lignes A388 dans l'onglet A380-800 FMS), à côté de ce que la feuille du temps 1 annonçait. Milan n'a plus à recopier l'OFP à la main, et il compare d'un coup d'œil ce que SimBrief a calculé à ce que la feuille estimait.

Avant d'écrire une ligne de code : lire ce fichier en entier, puis `js/fms.js`, `js/fmsairbus.js`, le §15 de `page_A380-800_FMS.md` et le §2.5 du `briefing.md` (gabarits des deux sections), puis les fichiers de `exemples_simbrief/`. Ne pas lancer de tour de questions : tout ce qui n'est pas tranché ici se tranche par la règle du §4, puis se note au rapport.

---

## 1 · Source : le JSON SimBrief, pas le texte de l'OFP

Le texte de l'OFP change de mise en page selon le format choisi (LIDO, DLH, AFR...) et il tronque des colonnes : dans l'exemple DLH860, la ligne TAKEOFF DATA affiche `V1 62 VR 62 V2 63` là où le tableau DRY RWY donne `158 158 159`. Le JSON porte les mêmes données, non tronquées, avec la même structure quel que soit le format. Le lecteur du texte LIDO est un lot séparé (§10), à ne pas faire dans cette consigne.

Point de récupération, documenté par Navigraph (developers.navigraph.com/docs/simbrief/fetching-ofp-data et forum.navigraph.com/t/5297) :

```
https://www.simbrief.com/api/xml.fetcher.php?userid=<PILOT_ID>&json=v2&client=saisie-vol-if
```

- `userid` : le Pilot ID SimBrief (celui du §0.6 de la feuille, `1312837` pour Milan). `username=<alias>` marche aussi ; si ce qui est tapé n'est pas tout en chiffres, envoyer `username`.
- `json=v2` : format recommandé ; `json=1` reste accepté mais a des défauts de forme.
- `client` : identifie l'application, demandé par SimBrief.
- Réponse 200 : l'OFP le plus récent de ce pilote, en JSON. Réponse 400 : pilote inconnu ou erreur, corps XML court.
- **Règles SimBrief à respecter** : appel uniquement sur un clic de l'utilisateur, jamais de sondage périodique, jamais d'appel au chargement de la page. Un site qui appelle trop est banni par le pare-feu.
- CORS : l'appel direct depuis une page statique fonctionne (l'outil web Aerofly Missionsgerät, hébergé sur GitHub Pages, appelle exactement cette URL avec `json=v2` sans serveur intermédiaire). À vérifier malgré tout au premier essai depuis la page servie ; si le navigateur refuse, le repli par fichier du §2 couvre tout.

Le JSON contient le Pilot ID et le nom du capitaine. Il reste dans le navigateur (stockage local) et dans `exemples_simbrief/`, jamais dans un commit : voir §8.

---

## 2 · Entrée dans la page

Deux chemins, même résultat : un objet OFP normalisé en mémoire (§4).

**Bouton** : dans la barre `.tools`, après `btnLoad`, un bouton `btnOfp` libellé **Importer l'OFP**. Au clic :

1. Lire le Pilot ID mémorisé (clé `if-checklist-pilot-v1` du `store`). S'il manque, un `prompt()` « Pilot ID ou alias SimBrief », pré-rempli avec la valeur `Pilot ID` des valeurs du vol si la feuille en porte une (`state.values.pilotid`). La réponse se mémorise.
2. `fetch` de l'URL du §1, `Accept: application/json`, `cache:'no-store'`.
3. Succès : normaliser (§4), garder dans `state.ofp` (clé `if-checklist-ofp-v1`, même mécanique `dirty` que `sheet`), redessiner les deux onglets, toast « OFP <callsign> importé ». Un badge `rev-chip ofp` s'ajoute dans `#revTag` : `OFP <callsign> · <jj><MMM>` (jour et mois lus dans `times.sched_out`).
4. Échec réseau ou 400 : toast explicite (« SimBrief a refusé : vérifier le Pilot ID » ou « Appel bloqué par le navigateur : charger le fichier JSON ») et rien d'autre ne bouge.

**Fichier** : l'input `#file` accepte aussi `.json`. Dans `readFile` (`briefing.js`), si le texte lu commence par `{` après trim : `JSON.parse`, puis le même chemin qu'au point 3. Le fichier ne passe ni par `applyDoc` ni par le parseur.

**Nouveau vol** efface `state.ofp` avec les valeurs. Le Pilot ID mémorisé reste.

---

## 3 · Fichiers

| Fichier | Rôle |
|---|---|
| `js/ofp.js` (nouveau) | Import (bouton et fichier), normalisation du JSON, accès typés, formats, `state.ofp`, badge, export (§7) |
| `js/data/ofp_map.js` (nouveau) | Les deux tables de correspondance : `OFP_MAP_A320` (39 entrées) et `OFP_MAP_A388` (79 entrées), §5 et §6 |
| `js/fms.js`, `js/fmsairbus.js` | `htmlSaisie` affiche la colonne OFP et l'écart (§7) |
| `js/state.js` | `state.ofp`, `OFP_KEY`, `PILOT_KEY`, chargement et sauvegarde |
| `js/briefing.js` | Routage du `.json` dans `readFile` ; badge OFP dans `badgeRev` |
| `js/dom.js`, `js/ui.js`, `index.html`, `css/style.css` | Bouton, panneaux, styles |
| `tests/ofp_decode.test.js` (nouveau) | Tests Node, §8 |
| `exemples_simbrief/` | Fixtures locales, hors git |

Ordre des scripts dans `index.html` : `js/data/ofp_map.js` après `js/data/fms_airbus.js` ; `js/ofp.js` après `js/state.js` et avant `js/briefing.js`. Jeton de cache : `?v=46` devient `?v=47` sur la feuille de style et sur **tous** les scripts.

`js/data/ofp_map.js` doit rester chargeable par Node sans DOM (pas de référence à `el`, `state` ni `document` : les fonctions `src` reçoivent l'objet OFP normalisé et un objet `ctx` décrit au §5).

---

## 4 · Normalisation du JSON et formats

Tout accès au JSON passe par `js/ofp.js`. Noms de clés d'après la structure publiée de l'OFP SimBrief (paquet `mrlm-net/simbrief/pkg/types`, relevé le 29/11/2026). Rien n'est supposé : chaque accès tolère l'absence et rend `null`.

**Différences de forme à absorber**

| Point | Règle |
|---|---|
| `navlog` | Tableau en `json=v2` ; objet `{fix:[...]}` en `json=1`. `fixes(ofp)` rend toujours un tableau |
| `alternate` | Tableau dans le JSON `v2` du 29/11 même avec un seul dégagement ; objet possible dans d'autres réponses. `altn(ofp)` rend le premier élément, ou l'objet |
| Nombres | Souvent des chaînes, parfois avec zéro de tête (`trans_alt` vaut `"05000"`). `num(x)` rend un `Number` ou `null` |
| `tlr.takeoff.runway`, `tlr.landing.runway` | Tableaux ; `rwyTO(ofp)` et `rwyLDG(ofp)` rendent l'élément dont `identifier` égale `tlr.*.conditions.planned_runway`, sinon celui dont `identifier` égale `origin.plan_rwy` / `destination.plan_rwy`, sinon `null` |
| `tlr` absent | Analyse de piste désactivée dans SimBrief : toutes les lignes qui en dépendent rendent `null` (affichage NIL, §7) |
| SID / STAR | `general.sid_ident`, `general.sid_trans`, `general.star_ident`, `general.star_trans`. S'ils manquent : `via_airway` du premier fix avec `is_sid_star` vrai (SID) et du dernier (STAR). SimBrief les nomme sur 6 caractères (`TURB7Q`, `BORD8R`), comme la liste du MCDU d'IF (`JOFE3R` dans le tutoriel) ; le nom à 7 caractères (`TURBU7Q`) n'existe que dans `general.route_ifps` et le FPL OACI. On affiche le nom à 6 |
| TOC / TOD | Fix dont `ident` vaut `TOC` ou `TOD` |
| METAR destination | `destination.metar`, sinon `weather.dest_metar`. Vent `(\d{3})(\d{2,3})(G\d+)?KT` ; `VRB` donne direction `VRB` ; température `(M?\d{2})/` ; QNH `Q(\d{4})` (si `A(\d{4})`, convertir en hPa arrondi) |

**Formats de sortie** (ceux du §A.6 du dossier et de `page_A380-800_FMS.md`)

| Format | Règle | Exemple |
|---|---|---|
| tonnes | kg / 1000, une décimale, point décimal | 61657 donne `61.7` |
| FL | `FL` + altitude / 100 sur 3 chiffres | 35000 donne `FL350` |
| température | entier signé, `-` devant le négatif, rien devant le positif | -58 donne `-58` |
| CRZ FL/TEMP (A320 INIT) | `FL###/<temp>` | `FL350/-58` |
| composante de vent | `HD` si `avg_wind_comp` négatif, `TL` si positif, puis valeur absolue sur 3 chiffres | -6 donne `HD006` |
| réduction / accélération | élévation + 1500 et + 3000 ft, arrondies à la centaine | 1487 ft donne `3000` et `4500` |
| cap | trois chiffres | `224` |
| vent METAR | `ddd/ff` | `330/11` |
| coordonnées (F-PLN) | `ddmmN/dddmm` à partir de `pos_lat`, `pos_long` en degrés décimaux, minutes arrondies, latitude avec sa lettre, longitude est sans lettre (format relevé sur les captures 49, 50 et 57 du tutoriel : `0911N/12434`) ; longitude ouest avec `W`, non vérifiée | 46.579, 11.642 donne `4635N/01139` |
| VAPP | `VREF + arrondi(vent de face / 3)` borné entre `+5` et `+15` ; VREF = `tlr.landing.distance_dry.speeds_vref`, vent de face = `rwyLDG.headwind_component` (négatif ou absent : `+5`) | 135 et 5 kt donnent `140` |
| route AIRWAYS | `general.route` sans son premier mot s'il égale `sid_ident` et sans son dernier s'il égale `star_ident` ; puis paires `VIA/TO` pour chaque segment `A B C` où `B` n'est pas `DCT` | `Y107/TOBSO Z185/BORDI` |
| points hors airway | les points qui suivent un `DCT` dans la même route, séparés par une espace | `BAKOR ATPED LUSIL EVANO ENOBA` |
| paliers | `general.stepclimb_string` au format `ORIG/0350/FIX/0370...` (barre finale facultative) : chaque couple `FIX/FL` après le premier ; aucun couple : `vide` | `EVANO/FL370` |

**Deux modes par ligne** : `saisie` (valeur à taper) et `controle` (valeur importée ou calculée, à comparer sans retaper). La cellule rendue porte la convention existante : `contrôle : <valeur>` en mode `controle`, valeur nue en mode `saisie`, `vide` et les textes fixes tels quels.

**Règle quand une donnée manque** : la cellule OFP affiche `NIL` et jamais une estimation. La valeur de la feuille, si elle existe, reste affichée à côté. Aucun bandeau d'alerte : l'OFP ne passe pas par `validateSheet`.

---

## 5 · Table de correspondance famille A320 (39 lignes, ordre du §2.5)

`ctx` porte : `ctx.values` (les valeurs du vol, `state.values`), `ctx.sheet` (les 39 lignes de la feuille si la section existe). Mode `feuille` : la cellule reprend la ligne de la feuille ; sans feuille, la valeur par défaut indiquée, sinon `NIL`.

| # | Page FMS | Champ | Mode | Source |
|---|---|---|---|---|
| 1 | INIT | Première action | fixe | `appuyer sur SIMBRIEF IMPORT` (texte du gabarit §2.5, à reprendre mot pour mot du `briefing.md`) |
| 2 | INIT | FROM | controle | `origin.icao_code` |
| 3 | INIT | TO | controle | `destination.icao_code` |
| 4 | INIT | FLT NBR | controle | `atc.callsign` |
| 5 | INIT | ALTN | saisie | `altn.icao_code` |
| 6 | INIT | COST INDEX | controle | `general.costindex` |
| 7 | INIT | CRZ FL | controle | FL de `general.initial_altitude` |
| 8 | INIT | CRZ TEMP | saisie | `oat` du fix TOC, format température ; la cellule porte `FL###/<temp>` complet |
| 9 | INIT 2/2 | ZFW | saisie | tonnes de `weights.est_zfw` |
| 10 | INIT 2/2 | BLOCK | saisie | tonnes de `fuel.plan_ramp` |
| 11 | PERF TAKE OFF | RWY | controle | `origin.plan_rwy` |
| 12 | PERF TAKE OFF | V1 | saisie | `rwyTO.speeds_v1` |
| 13 | PERF TAKE OFF | VR | saisie | `rwyTO.speeds_vr` |
| 14 | PERF TAKE OFF | V2 | saisie | `rwyTO.speeds_v2` |
| 15 | PERF TAKE OFF | FLAPS/THS | saisie | `rwyTO.flap_setting` seul (le THS n'est pas dans l'OFP ; noter en prose sous le tableau « THS : non fourni par SimBrief ») |
| 16 | PERF TAKE OFF | FLEX TO TEMP | saisie | `rwyTO.flex_temperature` si `rwyTO.thrust_setting` contient `FLEX`, sinon `TOGA` |
| 17 | DEPARTURE | RWY | saisie | `origin.plan_rwy` |
| 18 | DEPARTURE | SID | saisie | SID (§4) |
| 19 | DEPARTURE | TRANS | saisie | `general.sid_trans`, sinon `NONE` |
| 20 | DEPARTURE | Validation | fixe | `INSERT*` |
| 21 | AIRWAYS | Route | saisie | route AIRWAYS (§4) ; aucune airway : `vide` |
| 22 | F-PLN | Points hors airway | saisie | points hors airway (§4) ; aucun : `vide` |
| 23 | F-PLN | Points en coordonnées | saisie | coordonnées du fix TOC (§4) ; TOC absent : `vide` |
| 24 | ARRIVAL | APPR | saisie | `ILS<piste>` si `rwyLDG.ils_frequency` non vide, sinon mode `feuille`, défaut `vide` |
| 25 | ARRIVAL | VIA | saisie | `general.star_trans`, sinon `NONE` |
| 26 | ARRIVAL | STAR | saisie | STAR (§4) |
| 27 | ARRIVAL | Validation | fixe | `INSERT*` |
| 28 | VERT REV | ALT CSTR | saisie | paliers (§4) ; aucun palier : FL de croisière sur le point TOC, écrit `TOC FL###` |
| 29 | F-PLN | DIST | controle | `general.route_distance` |
| 30 | PERF APPR | ILS | saisie | `rwyLDG.ils_frequency` ; vide : `vide` |
| 31 | PERF APPR | TRANS LVL | saisie | FL de `destination.trans_level` |
| 32 | PERF APPR | VAPP | controle | VAPP (§4) |
| 33 | PERF APPR | LDG CONF | saisie | `tlr.landing.conditions.flap_setting` (`FULL` ou `CONF3`) ; absent : `FULL` |
| 34 | HOLD | Point | feuille | défaut `vide` |
| 35 | HOLD | INB CRS | feuille | défaut `vide` |
| 36 | HOLD | TURN | feuille | défaut `vide` |
| 37 | HOLD | TIME/DIST | feuille | défaut `vide` |
| 38 | RAD NAV | VOR1/ILS | saisie | `rwyLDG.ils_frequency` ; vide : `vide` |
| 39 | RAD NAV | CRS | saisie | cap de `rwyLDG.magnetic_course` |

Les libellés de page et de champ sont **ceux du gabarit §2.5 du `briefing.md`, à l'octet** : la table se construit en relisant le gabarit, pas en recopiant ce tableau. Si le gabarit du dossier et ce tableau diffèrent sur un libellé, le dossier gagne et l'écart se note au rapport.

---

## 6 · Table de correspondance A388 (79 lignes, ordre du §15 de `page_A380-800_FMS.md`)

Mêmes conventions. Les lignes marquées `feuille` sont celles que SimBrief ne fournit pas.

| # | Page | Champ | Mode | Source |
|---|---|---|---|---|
| 1 | INIT | Première action | fixe | `appuyer sur SIMBRIEF REQUEST` |
| 2 | INIT | FLT NBR | controle | `atc.callsign` |
| 3 | INIT | FROM | controle | `origin.icao_code` |
| 4 | INIT | TO | controle | `destination.icao_code` |
| 5 | INIT | ALTN | saisie | `altn.icao_code` |
| 6 | INIT | CPNY RTE | controle | `NONE` |
| 7 | INIT | ALTN RTE | saisie | `altn.route` ; vide : `DCT` |
| 8 | INIT | CRZ FL | saisie | FL de `general.initial_altitude` |
| 9 | INIT | CRZ TEMP | saisie | température du fix TOC |
| 10 | INIT | CI | controle | `general.costindex` |
| 11 | INIT | TROPO | controle | `general.avg_tropopause` ; absent : `36090` |
| 12 | INIT | TRIP WIND | saisie | composante de `general.avg_wind_comp` |
| 13 | FUEL&LOAD | ZFW | saisie | tonnes de `weights.est_zfw` |
| 14 | FUEL&LOAD | ZFWCG | feuille | défaut `NIL` |
| 15 | FUEL&LOAD | BLOCK | saisie | tonnes de `fuel.plan_ramp` |
| 16 | FUEL&LOAD | TAXI | saisie | tonnes de `fuel.taxi` |
| 17 | FUEL&LOAD | PAX NBR | saisie | `weights.pax_count` |
| 18 | FUEL&LOAD | CI | controle | `general.costindex` |
| 19 | FUEL&LOAD | RTE RSV | saisie | tonnes de `fuel.contingency` |
| 20 | FUEL&LOAD | RTE RSV % | controle | `contingency / enroute_burn * 100`, une décimale |
| 21 | FUEL&LOAD | JTSN GW | fixe | `vide` |
| 22 | FUEL&LOAD | ALTN | saisie | tonnes de `fuel.alternate_burn` |
| 23 | FUEL&LOAD | FINAL | saisie | tonnes de `fuel.reserve` |
| 24 | FUEL&LOAD | MIN FUEL AT DEST | saisie | tonnes de `alternate_burn + reserve` |
| 25 | FUEL&LOAD | TRIP | controle | tonnes de `fuel.enroute_burn` |
| 26 | FUEL&LOAD | TOW | controle | tonnes de `weights.est_tow` |
| 27 | FUEL&LOAD | LW | controle | tonnes de `weights.est_ldw` |
| 28 | FUEL&LOAD | EXTRA | controle | tonnes de `fuel.extra` |
| 29 | DEPARTURE | RWY | saisie | `origin.plan_rwy` |
| 30 | DEPARTURE | SID | saisie | SID |
| 31 | DEPARTURE | TRANS | saisie | `general.sid_trans`, sinon `NONE` |
| 32 | DEPARTURE | EOSID | controle | `NONE` |
| 33 | DEPARTURE | Validation | fixe | `TMPY F-PLN` |
| 34 | ARRIVAL | APPR | saisie | comme la ligne 24 du §5 |
| 35 | ARRIVAL | STAR | saisie | STAR |
| 36 | T.O | CRZ FL (haut de page PERF) | controle | FL de `general.initial_altitude` |
| 37 | T.O | T.O SHIFT | fixe | `0` |
| 38 | T.O | V1 | controle | `rwyTO.speeds_v1` |
| 39 | T.O | VR | controle | `rwyTO.speeds_vr` |
| 40 | T.O | V2 | controle | `rwyTO.speeds_v2` |
| 41 | T.O | Poussée | saisie | `TOGA`, `FLEX` ou `DERATED` d'après `rwyTO.thrust_setting` |
| 42 | T.O | Température FLEX | saisie | `rwyTO.flex_temperature` si FLEX, sinon `vide` |
| 43 | T.O | FLAPS | saisie | `rwyTO.flap_setting` |
| 44 | T.O | THS FOR | feuille | défaut `NIL` |
| 45 | T.O | PACKS | saisie | `ON` si `rwyTO.bleed_setting` contient `ON`, sinon `OFF/APU` ; absent : `ON` |
| 46 | T.O | ANTI-ICE | saisie | `OFF` si `rwyTO.anti_ice_setting` vide ou contient `OFF` ; `ENG ONLY` si contient `ENG` ; `ENG + WING` si contient `WING` |
| 47 | T.O | THR RED | saisie | réduction sur `origin.elevation` |
| 48 | T.O | ACCEL | saisie | accélération sur `origin.elevation` |
| 49 | T.O | TRANS | saisie | `origin.trans_alt` |
| 50 | T.O | EO ACCEL | saisie | même valeur que la ligne 48 |
| 51 | CLB | CI | controle | `general.costindex` |
| 52 | CLB | DERATED CLB | fixe | `NONE` |
| 53 | CLB | PRESEL SPD | fixe | `vide` |
| 54 | CLB | CLB SPD LIM | controle | `250 / 10000` |
| 55 | CLB | TRANS | saisie | `origin.trans_alt` |
| 56 | CLB | PRED TO | fixe | `vide` |
| 57 | CRZ | CI | controle | `general.costindex` |
| 58 | CRZ | PRESEL MACH | fixe | `vide` |
| 59 | CRZ | PRESEL SPD | fixe | `vide` |
| 60 | CRZ | STEP ALTS | saisie | paliers (§4) |
| 61 | DES | CI | controle | `general.costindex` |
| 62 | DES | DES CABIN RATE | fixe | `-350` |
| 63 | DES | Mode | fixe | `MANAGED ECON` |
| 64 | DES | MACH | fixe | `vide` |
| 65 | DES | SPD | fixe | `vide` |
| 66 | DES | PRED TO | fixe | `vide` |
| 67 | DES | TRANS | saisie | FL de `destination.trans_level` |
| 68 | APPR | MAG WIND | saisie | vent du METAR destination (§4) ; le METAR donne le vent vrai : noter au rapport, ne pas corriger |
| 69 | APPR | OAT | saisie | température du METAR destination |
| 70 | APPR | QNH | saisie | QNH du METAR destination |
| 71 | APPR | BARO | feuille | `ctx.values.da` si présent, sinon la feuille, sinon `NIL` |
| 72 | APPR | RADIO | fixe | `vide` |
| 73 | APPR | CONF | saisie | `tlr.landing.conditions.flap_setting`, absent : `FULL` |
| 74 | APPR | VAPP | controle | VAPP (§4) |
| 75 | APPR | TRANS | controle | même valeur que la ligne 67 |
| 76 | GA | THR RED | saisie | réduction sur `destination.elevation` |
| 77 | GA | ACCEL | saisie | accélération sur `destination.elevation` |
| 78 | GA | TRANS | saisie | `destination.trans_alt` |
| 79 | GA | EO ACCEL | saisie | même valeur que la ligne 77 |

Même règle qu'au §5 : les libellés se relisent dans le §15 de `page_A380-800_FMS.md`, à l'octet.

**Choix de la table** : `aircraft.icaocode` du JSON. `A388` : table A388. `A318 A319 A320 A321 A19N A20N A21N` : table A320. Autre type : les onglets affichent « Type <code> : pas de gabarit FMS pour ce type », et rien d'autre.

---

## 7 · Affichage et export

**Dans `htmlSaisie`** (commun aux deux onglets), chaque ligne garde `<dt>` champ et `<dd>` feuille, et gagne un `<dd class="ofp">` quand `state.ofp` existe :

- valeur OFP rendue avec les mêmes trois styles (`contrôle`, `vide`, nue) et un petit libellé `OFP` ;
- `NIL` en style `vide`, libellé `NIL` ;
- si la feuille a une valeur et que l'OFP en a une autre (comparaison après retrait du préfixe `contrôle :`, des espaces et de la casse), la ligne porte la classe `ecart` : fond ambre très léger, comme `.fms-ecart` existant. Deux valeurs égales : pas de marque ;
- sans feuille chargée, la colonne feuille affiche `__` et la liste se construit depuis la table de correspondance seule : l'onglet n'affiche plus « Aucune valeur FMS dans la feuille chargée » dès qu'un OFP est là.

Le compte de lignes existant (`compteFms`) compte la table de correspondance quand il n'y a pas de feuille : 39 ou 79, jamais d'écart signalé dans ce cas.

Sous la liste, un bloc `fms-note` : « OFP <callsign> <orig>-<dest>, généré le <time_generated> UTC, AIRAC <params.airac>, <params.units> » puis les notes de prose produites par la table (THS non fourni, vent METAR vrai, piste sans ILS).

**Export** : sous la liste, deux boutons, `Copier la section SAISIE FMS` et `Télécharger la section .md`. Ils produisent la section complète au format exact du gabarit (`## SAISIE FMS <type>`, ligne d'avertissement, tableau à trois colonnes dans l'ordre, prose des notes), avec la valeur OFP dans la colonne Saisie et `NIL` où l'OFP n'a rien. Le fichier téléchargé s'appelle `saisie_fms_<callsign>_<orig>-<dest>.md`. Milan la colle dans sa feuille : ainsi la feuille du vol porte les valeurs de l'OFP et plus une estimation. La règle d'une valeur par cellule et de l'absence de barre (§A.6) s'applique à l'export : vérifier que la route AIRWAYS, les paliers et les coordonnées ne contiennent aucun `|`.

**Styles** : `.fms-lignes dd.ofp` et `.fms-lignes .ecart` dans le bloc « onglet A380-800 FMS » de `css/style.css`. Palette existante uniquement (`--cyan`, `--amber`, `--muted`). Aucune couleur nouvelle.

---

## 8 · Fixtures et tests

**Dossier `exemples_simbrief/`** à la racine, ajouté à `.gitignore` (`exemples_simbrief/`), avec un `README.md` d'une ligne commité (« fixtures locales, hors git ») via une exception `!exemples_simbrief/README.md`. Il contient déjà deux vols du 29/11/2026, chacun en JSON (réponse `json=v2` dont les clés `notams` et `text` ont été retirées pour la taille, tout le reste intact) et en OFP texte LIDO pour le lot 2 : `DLH860_EDDM-LFMN_A20N_v2.json` + `DLH860_EDDM-LFMN_LIDO.txt` (A20N, court, sans palier) et `N388SB_LFPG-DXXX_A388_v2.json` + `N388SB_LFPG-DXXX_LIDO.txt` (A388, 2681 NM, quatre paliers). Les JSON suivants s'y déposent par Ctrl+S sur l'URL du §1.

**`tests/ofp_decode.test.js`** (Node, sans dépendance, lancé par `node tests/ofp_decode.test.js`) :

1. charge `js/data/ofp_map.js` et les fonctions de `js/ofp.js` (les isoler dans un objet exportable quand `module` existe, sans casser le chargement par `<script>`) ;
2. pour chaque `exemples_simbrief/*.json` : décode, choisit la table d'après le type, vérifie **39 ou 79 lignes**, qu'aucune cellule n'est vide (`NIL`, `vide` et les textes fixes comptent comme remplies), qu'aucune cellule ne contient `|` ni deux valeurs séparées par `/` hors formats autorisés (`FL###/<temp>`, `VIA/TO`, `FIX/FL###`, coordonnées, `250 / 10000`), que les masses sont en tonnes à une décimale ;
3. pour le fichier dont `atc.callsign` vaut `DLH860` (vol EDDM-LFMN du 29/11/2026, A20N), vérifie ces valeurs, lues dans le texte LIDO du même vol :

| Ligne | Attendu |
|---|---|
| FROM / TO / ALTN | `EDDM` / `LFMN` / `LFML` |
| COST INDEX | `46` |
| CRZ FL | `FL350` |
| CRZ TEMP | `-58` (OAT au TOC) |
| ZFW | `61.7` (61657 kg) |
| BLOCK | `5.5` (5525 kg) |
| TAXI, TRIP, RTE RSV, ALTN, FINAL | `0.2`, `2.9`, `0.5`, `1.0`, `0.9` (230, 2858, 545, 994, 898 kg) |
| MIN FUEL AT DEST | `1.9` (994 + 898 = 1892, ligne FINRES+ALTN du bloc FMC INFO) |
| TOW / LW | `67.0` / `64.1` (66952, 64094 kg) |
| PAX NBR | `166` |
| RWY départ / arrivée | `08L` / `22R` |
| SID / STAR | `TURB7Q` / `BORD8R` (`sid_ident` et `star_ident` ; le FPL dit `TURBU7Q` et `BORDI8R`) |
| Route AIRWAYS | `Y107/TOBSO Z185/BORDI` |
| Points hors airway | `BAKOR ATPED LUSIL EVANO ENOBA` |
| STEP ALTS | `vide` (`EDDM/0350/`, aucun palier) |
| TRIP WIND | `HD006` |
| TROPO | `39713` |
| ALTN RTE | `LANK8X LANKO LANK1G` |
| V1 / VR / V2 (08L) | `162` / `162` / `163` |
| VREF / VAPP | VREF `135` (distance_dry, masse 65000) ; vent de face 22R `4` kt ; VAPP `140` |
| TRANS (T.O, CLB) / TRANS LVL | `5000` / `FL060` |
| THR RED / ACCEL départ | `3000` / `4500` (EDDM 1487 ft) |
| THR RED / ACCEL GA | `1500` / `3000` (LFMN 12 ft) |
| FLAPS | `1` ; Poussée `FLEX` ; FLEX `67` |
| PACKS | `ON` (BLEEDS ON) |
| ILS, VOR1/ILS | `vide` (la 22R de LFMN n'a pas d'ILS dans le rapport ; 04L 109.95 et 04R 110.70 n'y changent rien) |
| LDG CONF | `FULL` |
| MAG WIND / OAT / QNH | `330/11` / `11` / `1026` (METAR LFMN 291030Z) |
| DIST | `473` |

V1/VR/V2 viennent du JSON : le texte LIDO les tronque (`62 62 63`). Le test vérifie aussi `V1 <= VR <= V2` sur tout fichier.

4. pour le fichier dont `atc.callsign` vaut `N388SB` (vol LFPG-DXXX du 29/11/2026, A388, quatre paliers), vérifie :

| Ligne | Attendu |
|---|---|
| FLT NBR / FROM / TO / ALTN | `N388SB` / `LFPG` / `DXXX` / `DXNG` |
| ALTN RTE | `AMSO2S AMSOM UR983 PAMPA UB726 KILMO DCT` |
| CI | `200` ; CRZ FL `FL370` ; CRZ TEMP `-57` ; TROPO `45573` ; TRIP WIND `HD025` |
| ZFW / BLOCK / TAXI | `325.9` / `82.9` / `1.0` (325895, 82881, 998 kg) |
| RTE RSV / RTE RSV % | `3.3` / `5.0` (3298 kg, règle `5%`) |
| ALTN / FINAL / MIN FUEL AT DEST | `7.8` / `4.8` / `12.6` (7828, 4790, 12618 kg) |
| TRIP / TOW / LW / EXTRA | `66.0` / `407.8` / `341.8` / `0.0` |
| PAX NBR | `392` |
| RWY départ / arrivée | `27L` / `22` |
| SID / STAR / TRANS | `ERIX7A` / `ONVA1L` / `NONE` (le FPL dit `ERIXU7A` et `ONVAS1L`) |
| STEP ALTS | `ETAMO/FL390 CHE/FL380 EKRAK/FL400 PILTI/FL410` (chaîne `LFPG/0370/ETAMO/0390/CHE/0380/EKRAK/0400/PILTI/0410`) |
| V1 / VR / V2 (27L) | `137` / `155` / `158` |
| Poussée / FLEX / FLAPS | `FLEX` / `71` / `1` |
| PACKS / ANTI-ICE | `ON` / `ENG ONLY` (`bleed_setting` ON, `anti_ice_setting` ENG) |
| THR RED / ACCEL / TRANS départ | `1900` / `3400` / `5000` (LFPG 392 ft) |
| DES TRANS | `FL041` (`trans_level` 04100) |
| GA THR RED / ACCEL / TRANS | `1600` / `3100` / `3100` (DXXX 72 ft) |
| MAG WIND / OAT / QNH | `200/10` / `32` / `1013` (METAR DXXX 291100Z) |
| CONF / VAPP | `FULL` / `132` (VREF 127, vent de face 9 kt) |
| ARRIVAL APPR | `ILS22` (22 : 110.10) |

Les deux JSON sont dans le dossier : aucun test n'est à laisser en attente. Ne pas fabriquer de JSON à la main pour un autre type.

---

## 9 · Contrôles avant commit

1. Page servie en local, aucun fichier chargé : clic sur Importer l'OFP, prompt, import. Le badge OFP apparaît, les deux onglets affichent la liste depuis l'OFP seul (39 ou 79 lignes), sans erreur console. Noter au rapport si le navigateur a bloqué l'appel (CORS) et si le repli fichier a marché.
2. Avec la feuille du vol chargée en plus : lignes identiques sans marque, lignes différentes en `ecart`.
3. Nouveau vol efface l'OFP et le badge ; le Pilot ID est encore mémorisé au clic suivant.
4. Export : la section copiée, collée dans une feuille à la place de l'ancienne, est relue par la page avec le bon compte de lignes (39 ou 79) et sans bandeau.
5. `node tests/ofp_decode.test.js` passe.
6. Un `.json` chargé par le bouton Charger ne touche ni au badge REV, ni au dossier, ni à la feuille, ni aux cases.
7. Dossier REV 37 reconnu, cartouches et panneau Valeurs identiques à avant. `git status` ne montre aucun fichier de `exemples_simbrief/` hors le README.
8. Fichiers en LF, aucun tiret long dans les fichiers modifiés.

Commit : `Décodeur OFP SimBrief : import JSON, colonne OFP et export des sections SAISIE FMS A320 et A388`, puis push sur `main`. Ajouter une section au rapport, au format des précédentes, avec les points laissés ouverts (CORS constaté, format des coordonnées dans IF, vent METAR vrai).

---

## 10 · Lot 2, à ne pas faire dans cette consigne : lecteur du texte LIDO

Seulement si le JSON ne peut pas être obtenu. Il produirait le même objet normalisé qu'au §4 à partir du texte collé, en lisant uniquement des blocs à ancre stable du format LIDO :

| Bloc | Ancre | Ce qu'on y lit |
|---|---|---|
| En-tête | lignes 3 à 17 après `[ OFP ]` | callsign, date, orig-dest, type, immat, `CI`, `ESTIMATED TOW LAW ZFW`, `AVG W/C`, `ALTN`, `FL STEPS` |
| Carburant | `PLANNED FUEL` jusqu'à `BLOCK FUEL` | TRIP, CONT, ALTN, FINRES, EXTRA, T/OFF FUEL, TAXI, BLOCK |
| Route | `ROUTING:` jusqu'au tiret | `ROUTE ID`, `ORIG/RWY ... DEST/RWY` |
| Masses | `WEIGHTS` | PAX, ZFW, TOW, LAW en dixièmes de tonne |
| Navlog | lignes `T O C` et `T O D` | OAT, coordonnées, FL |
| Vents | `WIND INFORMATION` | tables par point |
| FPL | `(FPL-` jusqu'à `)` | tous les champs OACI |
| TLR | `/// TAKEOFF DATA ///` et `/// LANDING DATA ///` | piste, volets, flex, V (attention à la troncature), VREF, ILS des `ACARS RUNWAYS` |
| Météo | `Destination:` puis `SA` | METAR destination |

Il se fera sur une consigne séparée, avec les mêmes tests qu'au §8 pour comparer ce que le texte donne à ce que le JSON donnait sur le même vol.
