Répond à : 001
Statut : réponse

# Inventaire des sources avant la REV 39

Lecture seule : aucun fichier de code modifié. Sources : `js/data/registre_champs.js`, `js/ofp.js`, `js/data/controles.js`, `js/alertes.js`, `js/alert.js`, `js/briefing.js`, `js/parser/*`, `js/fms.js`, les tests, `briefing.md` (REV 38), `rapport_REV33.md`. Les 92 captures ont été regardées une à une.

## ⚠ À lire d'abord : les fixtures ne sont pas sur le disque

`exemples_simbrief/` ne contient que `README.md`. Les deux JSON (DLH860 EDDM-LFMN A20N, N388SB LFPG-DXXX A388) sont hors git (`.gitignore`) et absents de cette copie. Les quatre suites de tests le confirment : « fixtures hors git : contrôles SAUTÉS ».

Donc, pour la colonne « la fixture contient-elle la donnée ? » de la question 2, je ne peux pas ouvrir les JSON. J'écris seulement ce que le dépôt **a consigné** sur eux :
- `js/data/ofp_valeurs_map.js` l. 9-17 ;
- `rapport_REV33.md` l. 549-564 ;
- les valeurs attendues de `tests/ofp_decode.test.js` l. 150-213 et l. 398-413.

Tout le reste est marqué « non vérifiable dans le dépôt ». Pour le fermer : Milan remet les deux JSON dans `exemples_simbrief/`, et je refais la colonne.

Tests de référence lancés ce jour, sans fixtures : registre 757, ofp_decode 511, controles 113, diagnostic 45. 0 échec.

---

## 1. Cases de Valeurs du vol : source réelle aujourd'hui

64 entrées `onglet:'valeurs'`, dans l'ordre du registre :
- 49 ont une source OFP (`sources.ofp` est une fonction), lue telle quelle ou mise en forme ;
- 15 sont « feuille seule » (`sources.ofp: null`), relevé par `node` sur le registre.

Toutes les masses : si `params.units` commence par « lb », la page multiplie par 0,45359237 (`ofp.js` l. 129-130).

« Piste prévue au décollage » signifie `tlr.takeoff.conditions.planned_runway`, à défaut `origin.plan_rwy`. « Piste prévue à l'atterrissage » signifie `tlr.landing.conditions.planned_runway`, à défaut `destination.plan_rwy`. Voir `ofpPiste`, `ofp.js` l. 87-97.

| # | id | Libellé | Source | Chemin JSON ou formule |
|---|---|---|---|---|
| 1 | airline | Compagnie aérienne (code OACI) | OFP | `general.icao_airline` |
| 2 | fltnum | Numéro du vol | OFP | `general.flight_number`, retenu seulement s'il fait 1 à 5 chiffres, sans zéro de tête |
| 3 | route | Partir → Arriver | OFP | `origin.icao_code` + « → » + `destination.icao_code` |
| 4 | eobt | Heure de départ (EOBT) | OFP | `times.sched_out` (ISO), réduit à HHMM |
| 5 | type | Type d'aéronef | OFP | `aircraft.icaocode`, à défaut `aircraft.icao_code` |
| 6 | callsign | Indicatif d'appel ATC | OFP | `atc.callsign`, à défaut `general.icao_airline` + `general.flight_number` |
| 7 | fuelfactor | Facteur carburant | feuille seule | — |
| 8 | immat | Inscription | OFP | `aircraft.reg` |
| 9 | finnum | Numéro Fin | OFP | `aircraft.fin` |
| 10 | selcal | SELCAL | OFP | `aircraft.selcal` |
| 11 | modes | Code Mode-S | feuille seule | — |
| 12 | airac | Cycle AIRAC | OFP | `params.airac` |
| 13 | taxitime | Taxi Sortie / Entrée | OFP | `times.taxi_out` / `times.taxi_in` (HH:MM:SS), en minutes : « 20 / 8 » |
| 14 | blocktime | Bloc horaire prévu | OFP | `times.sched_block`, mis en H:MM |
| 15 | fl | Altitude (Pieds) — FL | OFP | `general.initial_altitude` / 100, arrondi |
| 16 | pax | Passagers | OFP | `weights.pax_count` |
| 17 | fret | Fret kg | OFP | `weights.cargo` |
| 18 | payload | Charge utile kg | OFP | `weights.payload` |
| 19 | zfw | Poids zéro carburant kg | OFP | `weights.est_zfw` |
| 20 | extra | EXTRA kg | OFP | `fuel.extra` |
| 21 | pilotid | Identifiant du pilote | OFP | `params.user_id`, à défaut `fetch.userid` ; lu à l'import puis gardé dans le navigateur, jamais dans l'objet OFP |
| 22 | rte | Selected Route | OFP | `general.route`, à défaut `general.route_navigraph`, à défaut `atc.route` sans son groupe vitesse/niveau |
| 23 | piste | Piste départ | OFP | `origin.plan_rwy` |
| 24 | capdep | Cap départ | OFP | `tlr.takeoff.runway[piste prévue].magnetic_course`, sur trois chiffres |
| 25 | portedep | Porte départ | feuille seule | — |
| 26 | autobrkdep | Autobrake départ | feuille seule | — |
| 27 | arrpiste | Piste arrivée | OFP | `destination.plan_rwy`, à défaut `tlr.landing.conditions.planned_runway` |
| 28 | portearr | Porte arrivée | feuille seule | — |
| 29 | autobrkarr | Autobrake arrivée | feuille seule | — |
| 30 | degag | Dégagement | OFP | `alternate[0].icao_code` (tableau en json=v2, objet sinon) |
| 31 | degcap | Cap dégagement | OFP | `alternate[0].track_mag`, sur trois chiffres |
| 32 | degdist | Distance dégagement NM | OFP | `alternate[0].gc_distance`, arrondi |
| 33 | v1 | V1 | OFP | `tlr.takeoff.runway[piste prévue].speeds_v1` |
| 34 | vr | VR | OFP | `…speeds_vr` |
| 35 | v2 | V2 | OFP | `…speeds_v2` |
| 36 | flex | Flex | calcul | `…flex_temperature` si `thrust_setting` contient FLEX ; sinon « TOGA » |
| 37 | volets | Volets | OFP | `…flap_setting` |
| 38 | altinit | Altitude initiale ft | feuille seule | — |
| 39 | thrred | Réduction ft | calcul | `origin.elevation` + 1500, arrondi à la centaine **la plus proche** (`ofp.js` l. 230) |
| 40 | accel | Accélération ft | calcul | `origin.elevation` + 3000, même arrondi (l. 231) |
| 41 | trans | Transition ft | OFP | `origin.trans_alt` |
| 42 | ils | ILS | OFP | `tlr.landing.runway[piste prévue].ils_frequency` ; si vide, la case n'est pas touchée |
| 43 | da | DA ft | feuille seule | — (alimente aussi la ligne BARO de l'A388) |
| 44 | vref | Vref kt | OFP + calcul | `tlr.landing.distance_dry.speeds_vref`, relevée au plancher du type s'il existe (`planchers_types.js`, CRJX seul) |
| 45 | vapp | Vapp kt | calcul | Vref OFP + max(5, min(15, arrondi(`tlr.landing.runway[piste prévue].headwind_component` / 3))) ; vent absent : + 5 ; puis plancher du type (`ofp.js` l. 377-393) |
| 46 | inbound | Inbound NM | feuille seule | — |
| 47 | inbwpt | Point inbound | feuille seule | — |
| 48 | bloc | BLOC kg | OFP | `fuel.plan_ramp` |
| 49 | bingo | BINGO kg | calcul | (`fuel.alternate_burn` + `fuel.reserve`) × 1,05, arrondi au kg supérieur |
| 50 | mindiv | MIN DIV kg | calcul | `fuel.alternate_burn` + `fuel.reserve` |
| 51 | oew | Masse à vide IF kg | feuille seule | — |
| 52 | trip | Trip kg | OFP | `fuel.enroute_burn` |
| 53 | tow | TOW kg | OFP | `weights.est_tow` |
| 54 | lw | LW kg | OFP | `weights.est_ldw` |
| 55 | clbinit | Montée initiale kt | feuille seule | — |
| 56 | clbbas | Montée basse kt | OFP | `general.climb_profile` découpé sur « / », 1re valeur ; seulement si trois valeurs et trois chiffres |
| 57 | clbias | Montée IAS kt | OFP | `general.climb_profile`, 2e valeur |
| 58 | clbmach | Montée Mach | OFP | `general.climb_profile`, 3e valeur, mise en « .78 » |
| 59 | crzmach | Croisière Mach | OFP | `general.cruise_mach`, mis en « .78 » |
| 60 | desmach | Descente Mach | OFP | `general.descent_profile`, 1re valeur, mise en « .78 » |
| 61 | desias | Descente IAS kt | OFP | `general.descent_profile`, 2e valeur |
| 62 | applisse | Approche lisse kt | feuille seule | — |
| 63 | vfaf | Vitesse FAF kt | feuille seule | — |
| 64 | vplancher | Plancher finale kt | feuille seule | — |

Hors panneau, deux entrées `interne` que le parseur lit et qui servent à rebâtir la case 3 : `_dep` (Partir) et `_arr` (Arriver).

---

## 2. Ce que l'OFP ne donne pas, une fois la feuille réduite aux 12 champs

### 2.a Cases de Valeurs du vol

**Sans aucune source OFP : 15 cases.** Ce sont celles du registre à `ofp:null`. `tests/ofp_decode.test.js` l. 389 en verrouille 13.

| Case | Source après REV 39 | Donnée dans les fixtures ? |
|---|---|---|
| Porte départ, Porte arrivée | feuille (observation `[RDR]`), à défaut NIL | non vérifiable dans le dépôt |
| Autobrake départ, Autobrake arrivée | aucune | non vérifiable dans le dépôt |
| DA | aucune | non vérifiable dans le dépôt |
| Inbound, Point inbound | aucune | non vérifiable dans le dépôt |
| Masse à vide IF | aucune (le registre du §9 n'est pas dans le code) | non vérifiable dans le dépôt |
| Montée initiale, Approche lisse, Vitesse FAF, Plancher finale | aucune | non vérifiable dans le dépôt |
| Fuel Factor | aucune | consigné : absent de `general`, `fuel` et `params` ; `aircraft.fuelfactor` vaut « 1 », sans format P00 vérifiable (`ofp_valeurs_map.js` l. 13-14, `rapport_REV33.md` l. 560) |
| Mode-S | aucune | consigné : `aircraft.icao_hex` absent, aucun code Mode-S dans le JSON (`ofp_valeurs_map.js` l. 15, rapport l. 561) |
| Altitude initiale | aucune | consigné : `general.initial_altitude` est le niveau de croisière (35000), pas la première altitude de la SID (rapport l. 557). La présence de contraintes de SID dans le navlog n'est pas vérifiable dans le dépôt |

**Ont une source** (cités dans la question 2) :
- Réduction et Accélération : calcul de la page sur `origin.elevation` (cases 39-40) ;
- Transition : `origin.trans_alt` (case 41).

**Source OFP prévue, mais vide selon le vol.** Valeurs consignées pour les fixtures par les tests :
- ILS : null pour DLH860 (aucune fréquence pour LFMN 22R dans le TLR) ;
- SELCAL : null dans les deux fixtures (`aircraft.selcal` vide) ;
- Compagnie et Numéro du vol : null pour N388SB (compagnie vide, `N388SB` n'est pas un numéro) ;
- Cap départ, V1, VR, V2, Flex, Volets, Vref, Vapp : null si l'analyse de piste est désactivée dans SimBrief (test « sans TLR », l. 235-240).

### 2.b Lignes FMS Airbus (39)

| Ligne | Source OFP | Remarque |
|---|---|---|
| HOLD · Point, INB CRS, TURN, TIME/DIST | **aucune** (mode `feuille`, défaut `vide`) | sans feuille, la cellule vaut `vide`, sans badge (test l. 337-338). Dans les fixtures : non vérifiable dans le dépôt |
| PERF TAKE OFF · FLAPS/THS | partielle | les volets viennent du TLR ; la partie THS n'est jamais fournie (note « THS : non fourni par SimBrief ») |
| INIT · Première action, DEPARTURE · Validation, ARRIVAL · Validation | texte fixe | ce ne sont pas des données |
| ARRIVAL · APPR, PERF APPR · ILS, RAD NAV · VOR1/ILS | vide si pas d'ILS | DLH860 : `vide` (test l. 160-163) |
| ARRIVAL · VIA | `general.star_trans` | écart avec l'écran, voir question 6 |

### 2.c Lignes FMS A380 / A350 (79)

| Ligne | Source OFP | Remarque |
|---|---|---|
| FUEL&LOAD · ZFWCG | **aucune** (mode `feuille`, défaut `NIL`) | note du code : « à lire au SD après chargement `[SIM]` ». N388SB : `NIL` (test l. 210). JSON : non vérifiable dans le dépôt |
| T.O · THS FOR | **aucune** (mode `feuille`, défaut `NIL`) | même chose |
| APPR · BARO | **aucune** dans l'OFP | prend la case DA du panneau, sinon la feuille, sinon `NIL`. DA étant feuille seule, BARO est `NIL` sans saisie (N388SB : `NIL`, test l. 209) |
| 15 lignes `fixe` et 3 lignes `controle` à texte fixe (CPNY RTE NONE, EOSID NONE, CLB SPD LIM 250 / 10000) | texte du gabarit | pas des données |

---

## 3. Règles du dossier déjà codées

Distinction faite ci-dessous : « lu » veut dire que la page recopie une valeur de l'OFP ; « codé » veut dire que la page applique la règle écrite à une donnée lue.

### 3.a Table « AU TEMPS 1 » du §A.4, ligne par ligne

| Ligne | Ce que fait la page avec l'OFP |
|---|---|
| Callsign | **codé** pour le repli : `atc.callsign`, à défaut OACI + numéro (`ofp.js` l. 124-125) |
| Compagnie, Type | lu |
| Piste départ, Piste arrivée | lu (`plan_rwy`) ; la règle « au vent du METAR » n'est pas codée |
| Cap départ | lu (TLR) |
| Porte départ, Porte arrivée | non codable (observation) |
| Dégagement | lu |
| Cap dégagement (relèvement `[CALC]`), Distance dégagement (orthodromie `[CALC]`) | lus (`track_mag`, `gc_distance`), pas recalculés |
| V1 · VR · V2, Volets | lus (TLR) |
| Flex | lu, avec « TOGA » si la poussée retenue n'est pas FLEX |
| Altitude initiale | **non codée**. L'entrée de la règle « à défaut élévation + 3 000 » est pourtant lue (`origin.elevation`) |
| Réduction, Accélération | **codées, avec un écart** : la page arrondit à la centaine la plus proche (`Math.round`), le §A.4 et le §4 disent « supérieure ». Mesuré avec `OFP_FMT` : EKCH (17 ft, élévation écrite dans la feuille SK2801) donne 1500 / 3000 au lieu de 1600 / 3100 ; LPPT (374 ft) donne 1900 / 3400 dans les deux cas |
| Transition | lu (`origin.trans_alt`) |
| ILS | lu (TLR) |
| DA | **non codée**. `destination.elevation` est lu (`destElev`), mais « sauf minimum charté plus haut » demande la carte |
| Vref | **non** : lue dans l'OFP ; les tables du §6.2 ne sont pas codées. Seul le plancher du §5.1 s'applique |
| Vapp | au temps 2, **codée selon le §6.2** (voir 3.b) ; la règle du temps 1 (Vref + 5) n'a pas lieu d'être |
| Inbound, Point inbound | **non codées** |
| BLOC | lu. La règle `bloc_minimum` (bloquante) vérifie BLOC ≥ trip + MIN DIV, sans le taxi ni la contingence |
| BINGO · MIN DIV (§3) | **codées**. L'arrondi au kg supérieur du BINGO vient du code, il n'est pas écrit au §3 |
| EXTRA | lu |
| FUEL FACTOR (P00) | **non codé** |
| Masse à vide IF (registre §9) | **non codée** : aucune table du §9 dans `js/` |
| Charge utile, Poids zéro carburant, Trip, TOW, LW | lus, pas recalculés. Contrôles qui en dépendent : `lw_tow_trip` (écart > 500 kg) et `tow_max`, `lw_max`, `zfw_max` (sur `weights.max_*` de l'OFP) |
| Autobrake départ (MAX sauf motif), Autobrake arrivée | **non codées** |
| Montée initiale (V2 + 10) | **non codée**. V2 est lue |
| Montée basse | lue (1re valeur du profil) ; la règle « 250 sauf SID » n'est pas codée |
| Montée IAS · Mach, Croisière Mach, Descente Mach · IAS | lues dans les profils de l'OFP, comme le veut le §5.1 au temps 2 |
| Approche lisse | **non codée**. LW et Vref sont lus |
| Vitesse FAF | **non codée** |
| Plancher finale | **non codé**. `PLANCHERS_TYPES.CRJX.vplancher` (138) existe mais rien ne le lit : `ofpDerive` ne relève que Vref et Vapp |

### 3.b §5.1, §6.2 et §9

- **§5.1, codé** :
  - priorité des sources : saisie manuelle, puis OFP, puis feuille (`ofpFusionValeurs`) ;
  - plancher observé (rang 1) appliqué à la Vref et à la Vapp de l'OFP, avec une info dans ALERTES (`plancher_type`). Un seul type a un plancher : CRJX.
- **§5.1, non codé** :
  - « écart de plus de 5 kt nommé en sortie » : aucune alerte sur les vitesses ; seuls le badge « REV x » et les infos `rev_ofp_*` (pistes, dégagement, niveau, type, immatriculation) signalent un écart ;
  - méthode « Approche lisse par type » ;
  - registre des profils, qui ne sert qu'au temps 1.
- **§6.2, codé** :
  - Vapp = Vref + tiers du vent de face, au moins + 5, au plus + 15 ;
  - plancher CRJX (Vref 138, Vapp 143) ;
  - avertissement `vapp_vref` si la Vapp sort de Vref + 5 à 15.
- **§6.2, non codé** :
  - incrément de rafale : `ofpMetar` ignore le groupe G ;
  - tables Vref A320, A321, A21N, A20N et CRJX.
- **§9, non codé** :
  - registre des masses à vide ;
  - MTOW et MLW du registre : les contrôles utilisent ceux de l'OFP ;
  - masse par passager dans IF : seulement une phrase fixe de l'export, « environ 77 kg » (`ofp.js` l. 710).

### 3.c Valeurs posées par le code quand l'OFP ne dit rien (pour l'audit « aucune valeur inventée »)

| Défaut posé par le code | Règle écrite qui le couvre |
|---|---|
| TROPO 36090 | §15 de `page_A380-800_FMS.md` |
| Transitions SID et STAR à NONE | §2.5, « sinon NONE » |
| CONF à FULL | §15, « FULL sauf choix CONF3 » |
| Vapp + 5 sans vent | §6.2, minimum Vref + 5 |
| PACKS à ON si `bleed_setting` est absent (`ofp.js` l. 266) | **aucune règle écrite trouvée** |
| ALT CSTR à « TOC FL350 » sans paliers (`ofp.js` l. 395) | **aucune** ; le §2.5 dit « contraintes de la SID et de la STAR… sinon vide » |
| ALTN RTE à `DCT` si la route du dégagement est vide | **aucune règle écrite trouvée** |

---

## 4. Feuille réduite (§0.1 et §0.2, 12 champs, plus le cartouche ① et les deux portes)

**Méthode.** Simulation sous Node, sans écrire de fichier. La feuille est bâtie en mémoire à partir de la feuille SK2801 REV 37 des archives :
- lignes 1-30 (§0.1 et §0.2) ;
- cartouche ① ;
- les deux portes, sous un titre ②.

Elle passe ensuite par le vrai parseur, puis par `controleContexte` et `controler`. Ensuite, fusion avec l'OFP construit de `tests/controles.test.js` l. 249-257. Cet OFP construit n'a ni navlog, ni route, ni SID, ni TOC, ni `altnCap` : les NIL qui en découlent dans l'onglet FMS ne sont pas représentatifs et je ne les compte pas.

**Ce qui ne casse pas.**
- Aucune erreur JavaScript, aucun refus.
- Zéro ligne non reconnue : « Variante ou cellule » et les trois profils sont dans `LIBELLES_SANS_CASE`.
- La feuille est bien classée « feuille » : 6 cellules requises (le §0.1 « Alterner » remplit Dégagement) et 2 renvois §.
- Les 12 champs remplissent leurs cases : airline, fltnum, `_dep` et `_arr` (donc route), degag, eobt, type, callsign.

**Ce qui crie à tort ou se fige** (constaté par la simulation, sauf mention) :

1. **Bandeau d'anomalie** « Cartouche incomplet — 6/49 cellules », qui liste 43 « champs absents » (`alert.js` l. 46). Il est calculé une seule fois, au chargement de la feuille : `paintAlert` n'est appelé que par `applyDoc` (`briefing.js` l. 156) et `validateSheet` (`alert.js` l. 76). Il reste donc affiché après l'import, alors que 31 de ces 43 cases sont remplies une fois l'import fait (dans la simulation, deux d'entre elles par la prose, voir le point 8). *Lu dans le code, non simulé (DOM).*
2. **Pastille d'en-tête** « 6/49 cellules » (`briefing.js` l. 50) : figée de la même façon. *Lu dans le code.*
3. **Toast au chargement** « feuille du vol — … · cartouche à vérifier » : `anomalies` compte les 43 cases manquantes (`briefing.js` l. 161, 174). *Lu dans le code.*
4. **Cases marquées « non résolu »** (`alert.js` l. 91-100), avec le titre « Attendu au cartouche, non résolu à la lecture — voir le bandeau » : 43 avant l'import, puis les 12 cases que rien ne remplit. *Lu dans le code.*
5. **ALERTES `section_absente`** : 11 avertissements « Section … absente de la feuille (titre modifié ?) », pour §0.2 bis, §0.3 à §0.8 et cartouches ③ à ⑥. S'y ajoute « Section « SAISIE FMS A20N » absente de la feuille ». Les 12 restent après l'import. Trois disent même « aucune case vide » (§0.5, §0.6, §0.8) et restent quand même en avertissement, car la règle n'écarte pas une section sans case vide (`controles.js` l. 65-79).
6. **ALERTES `obligatoire_vide`** : 41 cases avant l'import, 12 après. Les 12 : fuelfactor, autobrkdep, autobrkarr, altinit, da, inbound, inbwpt, oew, clbinit, applisse, vfaf, vplancher. Plus aucune feuille ne les remplissant, l'avertissement devient permanent.
7. **Recette du §8.**
   - Tenu : « zéro ligne non reconnue » et « zéro bloquante ».
   - « Cases obligatoires du FMS remplies » : avant l'import, la règle `obligatoire_vide_fms` n'a aucune ligne à juger, faute de section FMS dans la feuille. Elle passe donc à vide. Après l'import, les lignes sont remplies.
   - Échoue toujours : « aucun bandeau d'anomalie, aucune case marquée non résolue » et « 49 cellules renseignées ». Au mieux 37/49 après l'OFP.
8. **La 3e colonne remplit des cases.** `scanProse` (`tables.js` l. 191-193) lit tout le texte, y compris la « Valeur attendue » de la ligne Alterner (« Faro, 152° / 119 NM depuis LPPT »). Résultat : Cap dégagement 152 et Distance dégagement 119 entrent en REV, contre le §A.5 (« la troisième colonne n'est jamais lue »). L'OFP les remplace ensuite si `alternate[0]` les porte. Ce n'est pas propre à la REV 39 ; la feuille réduite le rend seulement plus visible.
9. **Feuille ou dossier.** Avec 6 cellules (moins que `CELLULES_FEUILLE` = 8), la feuille n'est plus reconnue comme telle par ses valeurs ; elle l'est seulement parce qu'elle a moins de 20 renvois § (`briefing.js` l. 146). Rien ne casse, mais ce seul critère tient désormais. Une feuille réduite qui recopierait 20 titres § ou plus serait prise pour le dossier.
10. **Onglet FMS** (`fms.js` l. 204-213).
    - Avant l'import : « Aucune valeur FMS dans la feuille chargée. »
    - Après l'import : les 39 ou 79 lignes viennent de l'OFP. Le compte affiché est celui de la table, sans comparaison au gabarit. Les lignes sans source prennent leur défaut : HOLD `vide`, ZFWCG et THS FOR `NIL`, BARO `NIL` sauf si la DA est saisie.
    - OFP sans analyse de piste : les lignes de performances passent en `NIL` et `obligatoire_vide_fms` devient **bloquant**, sans repli possible sur la feuille. *Déduit du code et du test « sans TLR ».*
11. **EOBT.** La feuille écrit « 29 Nov 2026 - 17:00 », l'OFP donne HHMM : un badge « REV … » s'affiche sous la case. C'est cosmétique.
12. **Diagnostic.** Toutes les alertes ci-dessus partent dans « Copier le diagnostic ».

Bilan de la simulation après l'import : « 42 remplis par l'OFP dont 1 différent de la feuille REV, 0 manuel, 4 REV conservés, 18 cases vides ». Les 18 se répartissent ainsi :
- les 12 obligatoires du point 6 ;
- Mode-S, qu'aucun OFP ne fournit ;
- cinq cases vides seulement parce que l'OFP construit n'a pas ces clés : finnum, selcal, taxitime, blocktime, rte. SELCAL est pourtant vide aussi dans les deux vraies fixtures.

---

## 5. Les 12 champs du formulaire dans l'OFP

| Champ | Chemin JSON lu par la page | Remarque |
|---|---|---|
| Airline | `general.icao_airline` | vide pour N388SB |
| Flight Number | `general.flight_number` | « N388SB » pour N388SB |
| Depart | `origin.icao_code` | |
| Arrive | `destination.icao_code` | |
| Alternate | `alternate[0].icao_code` | |
| Departure Time (EOBT) | `times.sched_out` | ISO, par exemple `2026-11-29T11:20:00Z` |
| Aircraft Type | `aircraft.icaocode`, à défaut `aircraft.icao_code` | |
| Variant or Airframe | **non vérifiable dans le dépôt** | le décodeur ne lit aucun champ de cellule |
| Climb | `general.climb_profile` | par exemple `250/300/78` |
| Cruise | `general.cruise_mach` | c'est le Mach. Le profil choisi (CI, LRC…) n'est lu par aucun code : son chemin n'est pas vérifiable dans le dépôt |
| Descent | `general.descent_profile` | |
| ATC Callsign | `atc.callsign` | |

---

## 6. Photos `img/fms-airbus` contre le gabarit de 39 lignes

Les 92 captures ont été regardées. Chaque capture n est liée à l'étape n de `js/data/fms_airbus.js`. J'ai vérifié moi-même les captures 54 et 90.

**Pages absentes du gabarit** :
- MCDU MENU (01, 67, 88) ;
- LAT REV FROM… (40, 70), qui sert de passage vers AIRWAYS et HOLD.

**Champs absents sur une page présente** :

| Capture | Page | Champ |
|---|---|---|
| 02-03, 12-14 | INIT | CO RTE (la moitié droite de « ALTN/CO RTE ») |
| 15-17, 20-21 | TAKEOFF PERF | TO THRUST (affiché `---`) |
| 52-54 | ARRIVAL | **TRANS**, la transition de STAR : un champ distinct de VIA. Vérifié sur la capture 54 : APPR I24, VIA NONE, STAR `------`, TRANS `------` |
| 56 | VERT REV | CURRENT ALT (affichage seul) |
| F-PLN, plusieurs captures | F-PLN | colonnes TIME et SPD/ALT ; `APPROACH MISSED>` ; ligne HOLD et `IMM EXIT*` (74-75) |
| 26-28, 53-54, 71-73 | DEPARTURE, ARRIVAL, HOLD | `<ERASE` |
| 89-91 | RADIO NAV | VOR2/ILS et son CRS, ILS1 STATUS (`LOC/GS` en 90-91), ILS2 STATUS, ADF1, ADF2, NAV1, NAV2 BRG/D. Vérifié sur la capture 90 |

**Conséquence pour le registre : ARRIVAL · VIA.** La ligne `airbus.arrival.via` prend `general.star_trans` (`d.starTrans`), c'est-à-dire la transition de **STAR**. À l'écran, cette transition est le champ **TRANS** ; VIA est la transition d'**approche**, ce que dit aussi le §2.5. La valeur de STAR va donc dans la mauvaise case. Je n'y touche pas sans consigne.

**Noms à l'écran différents du gabarit** :
- TAKEOFF PERF au lieu de PERF TAKE OFF ;
- TO RUNWAY au lieu de RWY ;
- RADIO NAV au lieu de RAD NAV (RAD NAV est le nom de la touche) ;
- l'approche s'affiche `I24` une fois choisie dans la liste, alors que le gabarit écrit `ILS24`.

**Jamais montrées sur les 92 captures** : INIT 2/2 et PERF APPR. C'est cohérent avec le point ouvert du §2.5 (`briefing.md` l. 968).

**Captures illisibles ou d'un autre vol** :
- 61 : MCDU au bord de l'image ;
- 04-11, 34-38, 45-47 : MCDU flouté derrière les incrustations ;
- 68-75 : un autre vol (destination GCRR) ;
- 81-84 : le TLR d'un autre vol (RPLL-RPVE).

---

## Points ouverts proposés (non inscrits dans `OUVERT.md`, ma consigne était de n'écrire que ce message)

1. Remettre les deux fixtures dans `exemples_simbrief/`, puis refaire la colonne « fixture » de la question 2 (HOLD, ZFWCG, THS, DA, portes…).
2. Arrondi de Réduction et d'Accélération : centaine la plus proche dans le code, centaine supérieure dans le dossier. À trancher.
3. ARRIVAL · VIA alimenté par la transition de STAR (question 6). À trancher avant la REV 39.
4. Avec une feuille réduite : bandeau 6/49 figé, `section_absente` × 12, et le « 49 cellules » du §8. Ces trois points demandent une consigne de code si la REV 39 garde la feuille réduite.
