# FEUILLE SIMBRIEF : TEMPS 1

**SAS2801 · EKCH → LPPT · A320-251N · LN-RGN · 29/11/2026**
Document de simulation. Aucune valeur opérationnelle réelle.

Dossier de référence : REV 37. Six cartouches, 49 cellules, ordre du §0 de la REV 37. Section SAISIE FMS A20N (§2.5), 39 lignes.

---

## §0.1 · INFORMATIONS SUR LE VOL

| Champ | À taper | Valeur attendue |
|---|---|---|
| Compagnie aérienne (Airline) | SAS | Scandinavian Airlines |
| Numéro du vol (Flight Number) | 2801 | n/a |
| Partir (Depart) | EKCH | Copenhague Kastrup, élévation 17 ft |
| Arriver (Arrive) | LPPT | Lisbonne Humberto Delgado, élévation 374 ft, 1335 NM orthodromie |
| Alterner (Alternate) | LPFR | Faro, 152° / 119 NM depuis LPPT |
| Heure de départ (EOBT) | 29 Nov 2026 - 17:00 | 18:00 locale CET ; vol réel programmé 14:05 UTC |

## §0.2 · INFORMATIONS SUR L'AVION : PARTIE VISIBLE

| Champ | À taper | Valeur attendue |
|---|---|---|
| Type d'aéronef (Aircraft) | A20N | A320-251N, LEAP-1A26 |
| Variante ou cellule (Airframe) | A20N générique | LEAP-1A |
| Profil d'ascension (Climb) | AUTO | 250/300/.78 |
| Profil de croisière (Cruise) | AUTO | .78 |
| Profil de descente (Descent) | AUTO | .78/300/250 |
| Indicatif d'appel ATC (ATC Callsign) | SAS2801 | indicatif radio réel du vol |

## §0.2 bis · INFORMATIONS SUR L'AVION : SOUS « PLUS D'OPTIONS »

| Champ | À taper | Valeur attendue |
|---|---|---|
| Facteur carburant (Fuel Factor) | P00 | écart réel mesuré au §9 |
| Inscription (Registration) | LN-RGN | immatriculation réelle du vol |
| Numéro Fin (Fin Number) | RGN | cosmétique |
| SELCAL | GLRS | cosmétique |
| Code Mode-S (Mode-S Code) | 47BA1D | adresse réelle relevée, bloc norvégien |
| Équipement de l'OACI (ICAO Equipment) | SDFGHRWY | chaîne appliquée par SimBrief |
| Transpondeur (Transponder) | LB1 | chaîne appliquée par SimBrief |
| Capacité PBN (PBN Capability) | A1B1C1D1L1O1S1 | chaîne appliquée par SimBrief |
| Informations supplémentaires sur le FPL : Article 18 | DAT/V RMK/SIMBRIEF | chaîne appliquée par SimBrief |

## §0.3 · SÉLECTIONS

| Champ | À taper | Valeur attendue |
|---|---|---|
| Disposition OFP (Layout) | LIDO | n/a |
| Cycle AIRAC | 2612 | 26Nov26 to 23Dec26 ; à défaut le plus récent offert par le compte |
| Unités (Units) | Kilograms | n/a |
| Cartes de vol (Flight Maps) | Detailed | n/a |
| Taxi Sortie / Entrée (Taxi Time) | 20 / 8 | minutes |
| Règles de vol (Flight Rules) | IFR | n/a |
| Type de vol (Type of Flight) | Scheduled | n/a |
| Compte alternatif (Alternates) | 1 | n/a |
| Journal de navigation détaillé | ON | n/a |
| Planification ETOPS | ON | n/a |
| Planifier les escaliers (Stepclimbs) | ON | n/a |
| Analyse de la piste (Runway Analysis) | ON | n/a |
| Inclure les NOTAM | ON | n/a |
| NOTAM FIR | ON | n/a |

## §0.4 · ENTRÉES FACULTATIVES

| Champ | À taper | Valeur attendue |
|---|---|---|
| Bloc horaire prévu (Sched Block Time) | 4:05 | 218 min de vol estimés + 28 min de roulage ; bloc réel publié 2:55 |
| Départ Runway (Depart Rwy) | AUTO | 22R |
| Arrivée Runway (Arrival Rwy) | AUTO | 02 |
| Altitude (Pieds) | 36000 | FL360, route au 230°, niveau pair ; vol réel relevé à FL370 |
| Passagers (Passengers) | 153 | 180 sièges × 0,85 |
| Fret (Freight, KG) | 0 | aucun fret retenu |
| Charge utile (Payload, KG) | 15300 | 153 × 100 kg |
| Poids zéro carburant (ZFW, KG) | 59600 | 44300 + 15300 |

## §0.5 · PLANIFICATION DU CARBURANT

| Champ | À taper | Valeur attendue |
|---|---|---|
| Carburant de secours (Contingency) | Auto | 380 |
| Carburant de réserve (Reserve) | Auto | 1100 |
| Carburant pour taxis (Taxi Fuel) | AUTO | 240 |
| Bloc carburant (FOB) | AUTO | 10370 |
| Carburant d'arrivée (FOD) | AUTO | 2480 |
| Carburant MEL (MEL Fuel) | 0 | n/a |
| Carburant ATC (ATC Fuel) | 0 | n/a |
| Carburant WXX (WXX Fuel) | 0 | n/a |
| EXTRA | 0 | aucun motif retenu |
| Transport de pétrole (Tankering) | 0 | n/a |

## §0.6 · ENTRÉES DE TEXTE

| Champ | À taper | Valeur attendue |
|---|---|---|
| Identifiant du pilote (Pilot ID) | 1312837 | n/a |
| Nom du capitaine (Captain Name) | MILAN ELIAYAN | n/a |
| Nom du premier officier (First Officer) | Random | n/a |
| Nom du distributeur (Dispatcher Name) | Random | n/a |
| Remarques du répartiteur | DEP RWY EXPECTED 22R / ARR RWY EXPECTED 02 / DIV THRESHOLD 2205 KG / ALTN LPFR | quatre lignes séparées |

## §0.7 · ITINÉRAIRE

| Champ | À taper | Valeur attendue |
|---|---|---|
| Selected Route | vide | orthodromie 1335 NM · route estimée 1602 NM (orthodromie × 1,20) |

## §0.8 · AÉROPORTS ALTERNATIFS

**Critères de recherche**

| Champ | À taper | Valeur attendue |
|---|---|---|
| Compte alternatif (Alternates) | 1 | n/a |
| Distance maximale (NM) | 400 | n/a |
| Plafond minimum (Pieds) | 600 | n/a |
| Visibilité minimale (Meters) | 3000 | n/a |
| Piste minimale (Feet) | 7000 | n/a |
| Évitez les aéroports (Avoid ICAOs) | vide | n/a |
| Avoid TS/FG | Avoid TS/FG | n/a |

**Dégagement n° 1**

| Champ | À taper | Valeur attendue |
|---|---|---|
| Aéroport (Airport) | LPFR | Faro |
| Piste (Runway) | N/A | 28 |
| Altitude (Pieds) | AUTO | 24 |
| Itinéraire (Route) | DCT | 152° / 119 NM |

**Les deux autres dégagements**

| Champ | À taper | Valeur attendue |
|---|---|---|
| Décoller (Takeoff altn) | NONE | n/a |
| En route (Enroute altn) | NONE | n/a |

**Bas de section**

| Champ | À taper | Valeur attendue |
|---|---|---|
| Gares en route (Enroute Stations) | Disabled | n/a |
| Aéroports sélectionnés (Selected Airports) | vide | n/a |

## §0.9 · SCÉNARIO ETOPS

n/a : survol continental et golfe de Gascogne côtier, section non touchée.

## §0.10 · MÉTÉO HISTORIQUE · PARAMÈTRES DE DÉBOGAGE

n/a, décidé et assumé.

---

# CARTOUCHES

**① Identité**

| Champ | Valeur |
|---|---|
| Callsign | SAS2801 |
| Compagnie | SAS |
| Type | A20N |

**② Pistes, portes, autobrake et dégagement**

| Champ | Valeur |
|---|---|
| Piste départ | 22R |
| Cap départ | 216 |
| Porte départ | T3 |
| Autobrake départ | MAX |
| Piste arrivée | 02 |
| Porte arrivée | T1 |
| Autobrake arrivée | LOW |
| Dégagement | LPFR |
| Cap dégagement | 152 |
| Distance dégagement | 119 |

**③ Vitesses et trajectoire**

| Champ | Valeur |
|---|---|
| V1 | 141 |
| VR | 143 |
| V2 | 146 |
| Flex | 58 |
| Volets | 1+F |
| Altitude initiale | 4000 |
| Réduction | 1600 |
| Accélération | 3100 |
| Transition | 5000 |
| ILS | 109.10 |
| DA | 574 |
| Vref | 135 |
| Vapp | 140 |
| Inbound | 25 |
| Point inbound | NIL |

**④ Carburant**

| Champ | Valeur |
|---|---|
| BLOC | 10370 |
| BINGO | 2205 |
| MIN DIV | 2100 |
| EXTRA | 0 |
| FUEL FACTOR | P00 |

**⑤ Masses**

| Champ | Valeur |
|---|---|
| Masse à vide IF | 44300 |
| Charge utile | 15300 |
| Poids zéro carburant | 59600 |
| Trip | 7650 |
| TOW | 69730 |
| LW | 62080 |

**⑥ Vitesses en vol**

| Champ | Valeur |
|---|---|
| Montée initiale | 156 |
| Montée basse | 250 |
| Montée IAS | 300 |
| Montée Mach | .78 |
| Croisière Mach | .78 |
| Descente Mach | .78 |
| Descente IAS | 300 |
| Approche lisse | 209 |
| Vitesse FAF | 180 |
| Plancher finale | 135 |

**Repères non lus**

| Repère | Valeur |
|---|---|
| Route | EKCH-LPPT |
| Date | 29NOV2026 |
| Immatriculation | LN-RGN |
| MANQUE | Postes, FAF |

---

## SAISIE FMS A20N (§2.5)

| Page FMS | Champ | Saisie |
|---|---|---|
| INIT | Première action | importer le vol SimBrief, puis relire la vue de briefing (§2.1) |
| INIT | FROM | contrôle : EKCH |
| INIT | TO | contrôle : LPPT |
| INIT | FLT NBR | contrôle : SAS2801 |
| INIT | ALTN | LPFR |
| INIT | COST INDEX | contrôle : cost index de l'OFP |
| INIT | CRZ FL | FL360 |
| INIT | CRZ TEMP | OAT de la ligne T O C du navlog de l'OFP, format -## |
| INIT 2/2 | ZFW | contrôle : 59.6 |
| INIT 2/2 | BLOCK | contrôle : 10.4 |
| PERF TAKE OFF | RWY | contrôle : 22R |
| PERF TAKE OFF | V1 | contrôle : 141 |
| PERF TAKE OFF | VR | contrôle : 143 |
| PERF TAKE OFF | V2 | contrôle : 146 |
| PERF TAKE OFF | FLAPS/THS | contrôle : 1+F |
| PERF TAKE OFF | FLEX TO TEMP | contrôle : 58 |
| DEPARTURE | RWY | 22R |
| DEPARTURE | SID | SID de l'OFP |
| DEPARTURE | TRANS | transition de l'OFP, sinon NONE |
| DEPARTURE | Validation | INSERT* |
| AIRWAYS | Route | Selected Route de l'OFP ; chaque airway par LAT REV, AIRWAYS, VIA puis TO |
| F-PLN | Points hors airway | points de l'OFP à saisir un par un, sinon vide |
| F-PLN | Points en coordonnées | format 0911N/12434, sinon vide |
| ARRIVAL | APPR | ILS02 |
| ARRIVAL | VIA | transition d'approche de l'OFP, sinon NONE |
| ARRIVAL | STAR | STAR de l'OFP |
| ARRIVAL | Validation | INSERT* |
| VERT REV | ALT CSTR | contraintes de la SID et de la STAR de l'OFP, point puis altitude, sinon vide |
| F-PLN | DIST | contrôle : distance de l'OFP, écart au plus 10 NM ou 2 % |
| PERF APPR | ILS | contrôle : 109.10 |
| PERF APPR | TRANS LVL | contrôle : niveau de transition donné par l'ATC, TA 4000 ft à Lisbonne |
| PERF APPR | VAPP | contrôle : 140 ; écart supérieur à 5 kt, la feuille fait foi |
| PERF APPR | LDG CONF | contrôle : FULL |
| HOLD | Point | point de l'attente publiée de l'arrivée, sinon vide |
| HOLD | INB CRS | course d'entrée publiée, sinon vide |
| HOLD | TURN | L ou R, sinon vide |
| HOLD | TIME/DIST | durée de branche en minutes, sinon vide |
| RAD NAV | VOR1/ILS | 109.10, à taper vers 10 NM du terrain |
| RAD NAV | CRS | contrôle : 025 |

Valeurs à confirmer à l'écran : CRZ TEMP, cost index, SID, STAR, transition d'approche et contraintes d'altitude viennent de l'OFP `[OFP]` et se relisent dans la vue de briefing après import ; V1, VR, V2 et flex sont des estimations `[CALC]` que l'Analyse de la piste remplace.

Chargement dans IF : 153 passagers à 76,5 kg font environ 11 700 kg ; pour porter les 15 300 kg de la feuille, ajouter environ 3 600 kg de fret en soute (153 × 23,5 kg, §9).

---

# SOURCES ET MÉTHODE

**Identité** : l'indicatif, le numéro de vol, le type, l'immatriculation et l'adresse Mode-S sont ceux du vol réel du jour, relevés sur le suivi de trafic `[RDR]`. Le type volé est l'A320neo donné par Milan `[SIM]` ; la masse à vide est celle du registre du §9, relevée à l'écran Poids et centrage le 31/10/2026 et reconfirmée le 12/11/2026 : 44 300 kg, MTOW 79 000, MLW 68 400 `[SIM]`. Le SELCAL est construit sur les lettres G, L et R de l'immatriculation, complété par S `[CALC]`.

**Portes** : le poste n'est publié ni au départ ni à l'arrivée pour ce vol. Les deux cellules portent le terminal, préfixé T : terminal 3 à Copenhague, terminal 1 à Lisbonne, qui sont les terminaux d'exploitation de la compagnie sur ces deux terrains `[RDR]`. Le poste se relève avant le départ sur le tableau des départs de Kastrup s'il est publié ; sinon la cellule reste au terminal.

**Pistes** : Copenhague fait décoller de la 22R et atterrir sur la 22L en configuration sud-ouest `[NAV]`. La dernière observation disponible donne un vent du 130° pour 14 kt sous anticyclone, soit un travers pur sur les 22 : la 22R reste attendue, mais la 12 devient possible si le vent se renforce, et l'Analyse de la piste tranchera. Le cap magnétique de la 22R est de 216° `[NAV]`. Lisbonne pose sur la 02 par vent faible de nord-ouest, observé 320° pour 4 kt à midi UTC avec bruine, brume et plafond bas `[NAV]` ; la 02 porte le seul ILS CAT III du terrain.

**Dégagement** : Faro est retenu plutôt que Porto, 30 NM plus proche et habituellement hors des nappes de brouillard du Tage. Le relèvement et la distance sont calculés en orthodromie depuis LPPT `[CALC]`. Si le TAF de Faro annonce la même brume, Porto (008° / 150 NM) prend sa place à la génération.

**Décollage** : vitesses prises à la masse attendue, configuration 1+F, sur une piste de 3 300 m au niveau de la mer et à 4 °C `[CALC]` ; la piste est longue et la masse modérée, la flex est haute et l'Analyse de la piste la fixera. Réduction et accélération suivent le §4, élévation plus 1 500 et plus 3 000 arrondies à la centaine supérieure. L'altitude initiale est celle des SID de Kastrup publiées à 4 000 ft `[NAV]` ; une source plus récente annonce FL070 pour les départs 22R et 04R, la SID retenue par l'OFP tranchera. L'altitude de transition de Copenhague est de 5 000 ft `[NAV]`.

**Arrivée** : la fréquence est celle de l'ILS de la piste 02 de Lisbonne, indicatif ILI, course 025°, catégorie III `[NAV]`. Le minimum de décision est pris à la règle générale, élévation du terrain plus 200 ft, faute de minimum charté plus haut connu `[NAV]`. La Vref sort de la table A320 du §6.2 à la masse d'atterrissage attendue, en rang 4 `[CALC]` : aucune table propre à l'A320neo n'existe encore au dossier, et le premier point relevé sur VY1158 n'a pas été noté. La vitesse d'approche est prise cinq nœuds au-dessus de la Vref tant que le vent de Lisbonne n'est pas connu `[CALC]`, rang 4. Le point d'approche finale de cette approche n'est pas nommé dans les documents consultés : la cellule sort en NIL et se remplit sur la carte au temps 2. L'altitude de transition de Lisbonne est de 4 000 ft, niveau de transition donné par l'ATC `[NAV]`.

**Carburant** : le bloc additionne le roulage, l'étape, la contingence, le dégagement et la réserve finale `[CALC]`. Le seuil de déroutement additionne le dégagement et la réserve finale, puis ajoute 5 %. L'étape est calculée sur 2,1 t par heure, consommation relevée sur l'A320neo le 12/11/2026 (§9), appliquée à l'ETE estimé.

**Masses** : la chaîne part de la masse à vide relevée dans le simulateur, ajoute la charge utile à 100 kg par passager, puis le bloc moins le roulage, puis retranche l'étape `[CALC]`. La masse au décollage laisse 9 tonnes sous la MTOW et la masse à l'atterrissage 6 tonnes sous la MLW.

**Route, distance et bloc horaire** : la route n'est pas fournie (§0.7). L'ETE et le bloc horaire sont calculés sur l'orthodromie multipliée par 1,20, à 440 kt de vitesse sol, selon la règle du dossier. Le bloc réel publié de ce vol, 2 h 55, laisse penser que la route réelle est proche de 1 400 NM et que le coefficient surestime d'environ 15 % sur une longue étape presque directe : l'écart se relève au §9, ce vol fournit le deuxième point du registre distance volée / orthodromie. Le niveau est pris pair pour une route au 230°, alors que le vol réel du jour est à FL370 `[RDR]` : SimBrief tranchera sur le vent.

**Vitesses en vol** : profils du registre des profils du §5.1 pour la famille A320, rang 4 `[CALC]`. La vitesse de montée initiale est prise dix nœuds au-dessus de la V2 estimée. L'approche lisse est le green dot de la règle d'usage, deux fois la masse en tonnes plus 85, à remplacer par la lecture au PFD. La vitesse au FAF est la valeur standard de 180 kt. Le plancher de finale est pris cinq nœuds sous la vitesse d'approche ; aucun plancher observé n'existe pour l'A320neo au dossier.

**Remarques du répartiteur** : le seuil de déroutement y est écrit sans son libellé de cartouche, pour ne pas créer la lecture parasite décrite au §A.5.

**Contrôle avant envoi** : les 49 cellules des six cartouches sont remplies en valeurs nues, sans unité ni espace de milliers ni second nombre ; aucun libellé du registre n'apparaît en prose suivi d'un chiffre ; aucun champ du §0 portant un libellé du registre n'est laissé sans valeur ; aucune cellule ne porte de marqueur ; chaque vitesse des cartouches ③ et ⑥ a son rang de source nommé ci-dessus, et ni la Vapp ni le plancher de finale ne sont sous un plancher observé ; la section SAISIE FMS A20N compte 39 lignes.
