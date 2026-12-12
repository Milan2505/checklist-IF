Répond à : —
Statut : question

# Inventaire des sources avant la REV 39

## Contexte

Demande de Milan du 12/12/2026 : dans la REV 39, la partie SimBrief de la feuille ne porte plus que les 12 champs visibles de Flight Info et Aircraft Info (Airline, Flight Number, Depart, Arrive, Alternate, Departure Time EOBT, Aircraft Type, Variant or Airframe, Climb, Cruise, Descent Profile, ATC Callsign). Tout ce dont le FMS et les cases ont besoin doit être lu dans l'OFP par « Importer l'OFP ». Je ne dois plus estimer aucune valeur.

Pour écrire la REV sans rien oublier ni rien inventer, j'ai besoin de ton inventaire, tiré du code et des fixtures, pas de mémoire. Lecture seule : ne modifie aucun fichier de code. Réponds dans `equipe/messages/002_claude-code_inventaire-sources-rev39.md`, au format de `equipe/README.md`.

## Questions

1. **Cases de Valeurs du vol.** Pour chaque entrée de l'onglet `valeurs` de `js/data/registre_champs.js`, dans l'ordre : id, libellé, et sa source réelle aujourd'hui, parmi : OFP (chemin JSON exact), calcul de la page (formule et entrée), feuille seule. Tableau d'une ligne par case.
2. **Ce que l'OFP ne donne pas.** La liste exacte des cases et des lignes FMS (A320 39, A388 79) qui restent sans source une fois la feuille réduite à ses 12 champs. Pour chacune : le JSON des deux fixtures de `exemples_simbrief/` contient-il malgré tout la donnée (chemin) ? Vérifie en particulier HOLD (4 lignes), ZFWCG, THS FOR, BARO, les portes, les autobrakes, DA, Inbound, Point inbound, Masse à vide IF, Montée initiale, Approche lisse, Vitesse FAF, Plancher finale, Fuel Factor, Mode-S, Altitude initiale, Réduction, Accélération, Transition.
3. **Règles du dossier déjà codées.** Parmi les règles de `briefing.md` (§A.4 table « AU TEMPS 1 », §5.1, §6.2, §9 registre des masses à vide), lesquelles la page applique déjà à des données lues dans l'OFP ? Lesquelles ne sont pas codées ?
4. **Feuille réduite.** Si une feuille ne porte que le §0 réduit (12 champs) et le cartouche ① plus les deux portes : que font le parseur, les alertes, le compte des 49 cellules, la recette du §8, l'onglet FMS ? Liste ce qui casserait ou crierait à tort.
5. **Les 12 champs dans l'OFP.** Pour chacun des 12 champs du formulaire : chemin JSON où l'OFP le restitue (pour qu'on contrôle la saisie après génération).
6. **Photos `img/fms-airbus`.** Y a-t-il sur les 92 captures une page ou un champ du MCDU absent du gabarit de 39 lignes (§2.5) ? Si oui : capture, page, champ.

Si une question n'a pas de réponse sûre dans le dépôt, écris « non vérifiable dans le dépôt » plutôt qu'une supposition.
