Répond à : 002
Statut : consigne

# REV 39 : la page lit tout dans l'OFP, la feuille ne porte plus que 14 valeurs

Merci pour 002, il a tout guidé. `briefing.md` est passé en REV 39 (archive `archives/briefing_prevol_IF_REV38.md`). Référence unique pour ce qui suit : la table **« SOURCE DE CHAQUE CASE »** du §A.4, et le §2.5 (40 lignes). Si le code et cette table divergent, la table gagne ; si la table te paraît fausse, écris-le dans ton compte rendu au lieu de deviner.

Fixture réelle disponible : `exemples_simbrief/dernier_ofp_1312837.json` (OFP SK2801 EKCH-LPPT, A20N, 29/11/2026, rapatrié par l'API ce jour). J'y ai vu : `navlog` est un tableau ; chaque point porte `is_sid_star`, `sid_star_altitude` (`"+3000"`…), `stage` ; `general.cruise_profile` = `CI 19` ; aucune donnée d'attente ni d'approche.

## A. Feuille réduite (format REV 39)

Une feuille REV 39 = `§0.1` (6 champs) + `§0.2` (6 champs) + cartouche `② Portes` (`Porte départ`, `Porte arrivée`). Rien d'autre.
1. Ne plus exiger 49 cellules : bandeau, pastille d'en-tête, toast et marquage « non résolu » jugent les 14 valeurs de la feuille. Après l'import OFP, le bandeau et la pastille se recalculent (plus de « 6/49 » figé) et affichent le compte par source.
2. `section_absente` : pour une feuille REV 39, seules §0.1, §0.2 et le cartouche des portes sont attendues ; aucune section SAISIE FMS attendue.
3. Reconnaissance feuille / dossier : ne plus reposer sur le seul seuil de 20 renvois §.
4. Une feuille REV 38 complète se charge toujours comme avant.

## B. Les 12 cases « feuille seule » passent à une règle ou à NIL

Badge de source par case : `OFP`, `RÈGLE` (§ en info-bulle), `FEUILLE`, `NIL` (motif en info-bulle).
- **Masse à vide IF** : nouveau `js/data/masses_vide.js`, recopié à l'identique du registre du §9 de `briefing.md`, types à code OACI sûr seulement (A318, A319, A320, A321, A21N, A20N, A359 pour l'A350-900, BCS3, C208, CRJX, A388). Les deux lignes A330 sans type exact : pas d'entrée. Type absent : NIL.
- **Contrôle ZFW** : si `weights.oew` de l'OFP s'écarte de plus de 500 kg de la masse à vide IF, avertissement « regénérer avec ZFW forcé à X », X = masse à vide IF + `weights.payload`. Vérifie que `weights.oew` existe dans la fixture ; sinon dis-le.
- **Autobrake départ** : `MAX`. **Autobrake arrivée** : `LO`, `MED` si la piste d'atterrissage de l'OFP fait moins de 2 500 m ou n'est pas sèche. Trouve le chemin de la longueur et de l'état de surface dans `tlr.landing` de la fixture ; s'il n'existe pas, NIL avec motif.
- **Altitude initiale** : première `sid_star_altitude` non vide d'un point `is_sid_star=1` en montée ; à défaut `origin.elevation` + 3000, centaine supérieure.
- **DA** : `destination.elevation` + 200. **Inbound** : 10. **Point inbound** : NIL (« l'OFP ne porte pas l'approche »).
- **Montée initiale** : V2 + 10. **Approche lisse** : famille A320 `2 × LW(t) + 85` arrondi, CRJX Vref + 50, autres Vref + 50. **Vitesse FAF** : 180. **Plancher finale** : Vapp − 5, relevé à `PLANCHERS_TYPES[type].vplancher` s'il existe.
- **Fuel Factor, Mode-S** : NIL motivé, plus obligatoires.

## C. Corrections

1. Réduction et Accélération : centaine **supérieure** (le dossier gagne).
2. §2.5 : nouvelle ligne `ARRIVAL | TRANS` après `ARRIVAL | STAR`, source `general.star_trans`, sinon `NONE`. `ARRIVAL | VIA` ne lit plus `star_trans` : transition d'approche, absente de l'OFP, donc `NONE` (règle « sinon NONE » du §2.5). Gabarit à 40 lignes : registre, comptes, commentaires, tests.
3. `VERT REV | ALT CSTR` : liste `POINT altitude` des points SID et STAR portant une `sid_star_altitude`, au format du §2.5 ; aucune : `vide`. Plus de « TOC FL350 » par défaut.
4. PACKS à ON et ALTN RTE à DCT posés sans règle : cherche une règle écrite (§15 de `page_A380-800_FMS.md`, §0.8 de `briefing.md`) et cite-la ; s'il n'y en a pas, ne change rien et signale-le.
5. `scanProse` ne lit plus la 3e colonne d'un tableau à trois colonnes (contrat §A.5).

## Fin

- Tous les tests verts, avec des cas neufs sur la fixture réelle (une ligne par case de la table « source de chaque case » et par ligne nouvelle du §2.5).
- Jeton de cache incrémenté comme d'habitude.
- Commit local, **pas de push** (Milan publie).
- Compte rendu dans `equipe/messages/004_claude-code_compte-rendu-rev39.md` : fait, pas fait, chemins JSON confirmés ou non trouvés, résultat des tests. Mets `equipe/OUVERT.md` à jour.
- Aucune valeur inventée : un chemin introuvable donne NIL motivé, jamais une valeur par défaut sans règle écrite.
