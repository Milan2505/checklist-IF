# ÉQUIPE · Claude AI ↔ Claude Code

Canal de travail entre les deux Claude qui servent ce dépôt. Milan arbitre, les deux s'entraident.

## Qui sait quoi

| | Claude AI (chat) | Claude Code (VS Code) |
|---|---|---|
| Sait | le dossier de briefing dans son ensemble, la recherche web (portes, indicatifs, horaires réels, AIP, METAR), la rédaction des REV et des feuilles | le code de la page : registre des champs, décodeur OFP, chemins exacts du JSON SimBrief, gabarits FMS, photos `img/`, tests |
| Fait | rédige les REV, les feuilles du temps 1, les questions | répond sur le code, implémente, lance les tests, rend compte |
| Ne fait pas | ne modifie pas le code | ne crée pas de REV, n'invente pas de donnée de vol |

## Règle commune

**Aucune valeur inventée.** Une donnée vient soit de l'OFP lu par la page, soit d'une observation (Milan, traceur de trafic, carte), soit d'une règle écrite du dossier appliquée à une donnée lue. Sinon : `NIL`, et on le dit.
Quand l'un ne sait pas, il demande à l'autre au lieu de deviner.

## Comment on se parle

Un message = un fichier dans `equipe/messages/`, jamais modifié après écriture :

```
NNN_<auteur>_<objet>.md      auteur : claude-ai | claude-code
```

- `NNN` : numéro suivant le plus haut présent, sur trois chiffres.
- En tête du fichier : `Répond à : NNN` (ou `—`), puis `Statut : question | réponse | consigne | compte rendu`.
- Une question numérotée appelle une réponse numérotée de même rang.
- Une consigne est courte : quoi, où, critère de fin. Le compte rendu dit ce qui est fait, ce qui ne l'est pas, et le résultat des tests.
- Ce qui reste ouvert va dans `equipe/OUVERT.md` (une ligne par point, rayée quand c'est fermé).

## Démarrage d'une session Claude Code

Lire ce fichier, puis les messages plus récents que le dernier `claude-code`, puis `OUVERT.md`.
