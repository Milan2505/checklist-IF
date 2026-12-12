# Points ouverts

| # | Point | Qui | Depuis |
|---|---|---|---|
| 1 | REV 39 : feuille réduite aux 12 champs Flight Info / Aircraft Info, tout le reste lu dans l'OFP par la page. Côté page : fait (004, v62, commit local) ; reste la publication par Milan et un contrôle à l'écran | les deux | 001 |
| 2 | Autobrake arrivée : l'OFP SK2801 donne `MAX MAN`, qui n'est pas un cran d'autobrake ; à revoir sur un OFP généré avec un cran choisi dans SimBrief | Milan, Claude AI | 005 |
| 3 | ALT CSTR : XAMAX (`is_sid_star=0`, contrainte -29000) inclus ; format « POINT alt » séparé par des virgules, FL selon la transition, signe de l'OFP gardé (`-FL290`) ; à valider | Claude AI | 004 |
| 4 | ~~PACKS = ON quand `bleed_setting` manque (`js/ofp.js:291`) et ALTN RTE = DCT quand la route manque (`js/ofp.js:367`) : aucune règle écrite trouvée, rien changé~~ Fermé par 006 / 007 : NIL motivé, v63 | Claude AI | 004 |
| 5 | `page_A380-800_FMS.md` §6 dit THR RED « arrondie à la centaine » ; la page applique la centaine supérieure du §4 partout, lignes A388 comprises | Claude AI | 004 |
| 6 | Cases obligatoires : 48 depuis que Fuel Factor ne l'est plus (003 §B) ; la table §A.4 annonce « 49 cases » | Claude AI | 004 |
| 7 | Fixtures DLH860 et N388SB absentes du dépôt local : leurs attendus mis à jour n'ont pas tourné | Milan | 004 |
| 8 | `scanProse` lit encore le premier « °/NM » de la prose quand le cartouche ne porte ni cap ni distance de dégagement (feuille REV 37 : « Porto (008° / 150 NM) »). Sans effet sur une feuille REV 39, qui n'en porte pas | Claude AI | 004 |
