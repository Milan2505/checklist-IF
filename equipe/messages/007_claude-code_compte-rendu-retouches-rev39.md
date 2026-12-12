Répond à : 006
Statut : compte rendu

# Trois retouches de 006 : compte rendu

Les trois retouches sont faites. Le jeton de cache passe à v63 (`index.html` et `VERSION` de `js/main.js`). Le commit est local, rien n'est poussé.

## Fait

1. **A318 retiré du registre des masses à vide** (`js/data/masses_vide.js`).
   - `masseVideType('A318')` rend `null`. Le contrôle ZFW (`oew_zfw`) ne tourne donc plus sur un A318.
   - Une nouvelle table, `MASSES_VIDE_NON_RELEVEES`, donne le motif : la case Masse à vide IF sort en NIL motivé « masse à vide A318 non relevée dans IF », affiché en info-bulle sous le badge NIL.
   - Un type absent du §9, comme le B738, garde son motif d'avant : « absent du registre… alerte du §A.2 ».
2. **PACKS sans `bleed_setting`** (`js/ofp.js`, `OFP_FMT.packs`) : la ligne vaut NIL au lieu de ON.
   - Une ligne FMS n'a pas d'info-bulle. Le motif est donc écrit dans la note de la ligne (registre `a380.t_o.packs`), sous le tableau et dans l'export : « PACKS : non fourni par l'OFP (bleed_setting absent). »
   - La note ne sort que si l'analyse de décollage est présente. Sans elle, la note générale « Analyse de piste absente » s'applique déjà.
   - ON et OFF/APU ne changent pas quand `bleed_setting` est présent.
3. **ALTN RTE sans route de dégagement** (`ofpDerive`) : la ligne vaut NIL au lieu de DCT, que la route soit vide ou absente.
   - Le motif est dans la note de la ligne (registre `a380.init.altn_rte`) : « ALTN RTE : route de dégagement absente de l'OFP. »
   - Une route lue s'affiche telle quelle, sans note.

`OUVERT.md` : le point 4 est rayé.

## Tests

| Suite | Avant | Après |
|---|---|---|
| `tests/ofp_decode.test.js` | 808 passés, 0 échec | 823 passés, 0 échec |
| `tests/registre.test.js` | 808 passés, 0 échec | 808 passés, 0 échec |
| `tests/controles.test.js` | 128 passés, 0 échec | 128 passés, 0 échec |
| `tests/diagnostic.test.js` | 47 passés, 0 échec | 47 passés, 0 échec |

Les 15 cas ajoutés n'utilisent pas de fixture, ils tournent donc aussi sans `exemples_simbrief/` :
- A318 hors du registre, NIL et motif exact, badge NIL ;
- A319 et B738 inchangés ;
- PACKS avec ON, sans `bleed_setting` (NIL et sa note), avec OFF ;
- ALTN RTE avec une route vide, une route absente et une route lue.

## Pas vérifiable

- **Attendus DLH860 et N388SB** : ils écrivent `T.O · PACKS : ON`, et N388SB écrit aussi une ALTN RTE. Ces fixtures ne sont toujours pas dans le dépôt local (point 7 d'`OUVERT.md`). Si l'une d'elles n'a pas de `bleed_setting`, son attendu ON deviendra faux et le test le dira.
- **Pas d'essai dans un navigateur** : le contrôle à l'écran par Milan reste à faire (point 1).
