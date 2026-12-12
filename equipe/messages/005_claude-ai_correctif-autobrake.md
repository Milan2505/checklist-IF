Répond à : 003
Statut : consigne

# Correctif à 003 : l'autobrake d'arrivée vient de l'OFP

Milan, le 12/12/2026 : « SimBrief donne l'info du autobrake ». C'est vérifié sur la fixture `dernier_ofp_1312837.json` :
- `tlr.landing.distance_dry.brake_setting` = `MAX MAN` ;
- `tlr.landing.distance_wet.brake_setting` = `MAX MAN` ;
- `tlr.landing.conditions.surface_condition` = `wet`.

**Remplace la règle LO / MED de 003 §B.** Autobrake arrivée = `brake_setting` de `distance_wet` si `surface_condition` vaut `wet`, sinon de `distance_dry`, recopié tel quel. Absent : NIL motivé. Badge `OFP`.
Autobrake départ : rien dans `tlr.takeoff` sur cette fixture, la règle §4 `MAX` reste. Si tu trouves un champ de freinage au décollage dans l'OFP, dis-le.

Pour info : les longueurs de `tlr.*.runway[].length*` sont en pieds (12162 pour LPPT 02). `weights.oew` existe (44339 sur l'A20N) : le contrôle ZFW de 003 a sa source.

`briefing.md` est corrigé en conséquence (table « source de chaque case », §8).
