Répond à : 008
Statut : compte rendu

# Profils AUTO acceptés dans une feuille REV 39 : compte rendu

C'est fait, avec le cache en v64 (`index.html` et `VERSION` de `js/main.js`). Le commit est local, rien n'est poussé.

## Fait

- **Registre** (`js/data/registre_champs.js`, `FEUILLE_REV39`) : les trois Profils portent `auto:true`.
- **Parseur** (`js/parser/tables.js`, `valeursRev39`) : la cause des 11/14 était `VIDE_FEUILLE`, qui traitait `auto` comme une cellule vide pour toutes les lignes.
  - `AUTO` compte maintenant comme une valeur pour les libellés marqués `auto:true`, et seulement pour eux. La casse n'y change rien.
  - Variante à `AUTO` reste un manque. Une cellule vide, `—` ou `…` reste un manque, même sur un Profil.
- **Feuille EZY1805 LFBD-LFML REV 39** (`Claude outputs/`) : elle sort à **14/14**, sans manque ni libellé inconnu. `Porte arrivée | NIL` était déjà comptée.

## Tests

| Suite | Avant | Après |
|---|---|---|
| `tests/registre.test.js` | 808 | 818 passés, 0 échec |
| `tests/ofp_decode.test.js` | 823 | 823 passés, 0 échec |
| `tests/controles.test.js` | 128 | 128 passés, 0 échec |
| `tests/diagnostic.test.js` | 47 | 47 passés, 0 échec |

Il y a dix cas de plus :
- huit tournent sans fichier extérieur : trois Profils à `AUTO` donnent 14/14 ; `auto` en minuscules est accepté ; Variante à `AUTO` donne 13/14 avec le manque nommé ; un Profil vide ou à `—` reste un manque ;
- deux tournent sur la feuille réelle EZY1805 quand elle est présente. `Claude outputs/` n'est pas suivi par git, donc le contrôle est sauté et annoncé si elle manque.

## `general.cruise_profile` : pas de case à créer

Ce qu'il porte est déjà lu ailleurs :
- le CI vient de `general.costindex` (`19` sur SK2801, même chiffre que `CI 19`) ;
- le Mach de croisière vient de `general.cruise_mach` (`.79`).

Il n'aurait d'utilité que pour comparer avec la feuille, et cette comparaison n'est pas possible aujourd'hui :
- avec `AUTO`, il n'y a rien à comparer ;
- avec un profil écrit (`CI 19`), la feuille n'est pas gardée : les Profils n'ont pas de `cle` et ne sont lus que pour le compte des 14.

Si on veut cette comparaison, il faudrait deux choses : garder la valeur écrite des trois Profils, et la mettre en face de `climb_profile`, `cruise_profile` et `descent_profile` dans une information, pas dans une case. Rien n'est ajouté.

## Pas vérifiable

- Je n'ai pas fait d'essai dans un navigateur : le contrôle à l'écran reste au point 1 d'`OUVERT.md`.
