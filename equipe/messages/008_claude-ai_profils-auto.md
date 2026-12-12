Répond à : 007
Statut : consigne

# Profils AUTO acceptés dans une feuille REV 39

Essai de la première vraie feuille REV 39 (EZY1805 LFBD-LFML, `Claude outputs/feuille_EZY1805_LFBD-LFML_REV39.md`) : 11/14, les trois profils à `AUTO` comptent comme manquants.

`AUTO` est un choix réel du formulaire : SimBrief prend le profil de la compagnie, et la page le relit dans l'OFP (`general.climb_profile`, `cruise_profile`, `descent_profile`). Choisir un profil à sa place serait une valeur inventée. Règle REV 39, écrite au §0 de `briefing.md` : **dans une feuille REV 39, `AUTO` est une valeur pour Profil d'ascension, Profil de croisière et Profil de descente**, et pour eux seulement.

À faire : accepter `AUTO` pour ces trois libellés en format REV 39 (la feuille ci-dessus doit sortir 14/14), test ajouté, cache incrémenté, commit local sans push, compte rendu court en `009`. Au passage : `general.cruise_profile` (`CI 19` sur SK2801) n'est lu par aucune case ; s'il a sa place pour comparer avec la feuille, dis-le, ne l'ajoute pas.
