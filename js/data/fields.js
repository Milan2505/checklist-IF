/* ============================================================
   DONNEES · CHAMPS DU PANNEAU « VALEURS DU VOL »
   Definit FIELDS, derive du registre unique (data/registre_champs.js,
   lot A du 29/11/2026) : [id, libelle, section] des cases de Valeurs du vol,
   dans l'ordre du panneau. Depend de : data/registre_champs.js.
   Lu par : values.js (construction du panneau), alert.js (remplissage),
   parser/registre.js (controle de demarrage), ui.js (remise a zero).
============================================================ */
/* ============================================================
   CONTENU — tire du BRIEFING PRE-VOL INFINITE FLIGHT, REV 20
   t : ligne de checklist · d : detail · r : renvoi · w : point de vigilance
   wip : ligne dormante, tiree d'une capture du studio et jamais verifiee a
   l'ecran (REV 20, §A.3 regle 12). Elle s'affiche, elle ne conclut rien.
   {{cle}} : valeur du vol, saisie dans le panneau Valeurs
============================================================ */
/* [cle, libelle, groupe] — depuis la REV 19 : le panneau suit d'abord l'ORDRE DE LA PAGE
   SimBrief (§0.2 Vol → §0.3 Avion → §0.1 Plus d'options → §0.4 Sélections →
   §0.5 Facultatives → §0.6 Carburant → §0.7 Texte → §0.8 Itinéraire →
   §0.9 Alternatifs). Ce qui se tape dans le formulaire passe donc en premier,
   dans l'ordre ou on le tape ; les cartouches du §A.4 viennent derriere.
   Les libelles sont ceux du formulaire francais, pas des abreviations. */
const FIELDS = champsOnglet('valeurs').map(e=> [e.id, e.libelle, e.section]);

/* ------------------------------------------------------------
   NOTES DES CASES, ecrites quand le tableau vivait ici. Toujours
   valables : elles decrivent les entrees du registre unique.
------------------------------------------------------------ */
/* ---------- ce qui se tape dans SimBrief, dans l'ordre de la page ---------- */
/* ⚠ LIBELLE D'AFFICHAGE, PAS LIBELLE DE CELLULE. La parenthese vit dans le DOM
   et nulle part ailleurs. Recopiee comme libelle de ligne dans une feuille, elle
   rejoue le point ouvert de la regle 4 du §A.5 : le parseur la resoudrait par
   troncature a la parenthese, donc par le chemin que le dossier n'a justement
   pas tranche. Le libelle a ecrire dans un fichier reste « Compagnie aérienne ». */
/* §0.1 : les neuf de « Plus d'options ». Les quatre chaines d'equipement
   (SDFGHRWY, LB1, PBN, Article 18) sont invariantes : elles sont ecrites en
   clair dans la ligne de checklist, pas ici. */
/* ---------- cartouches du §A.4 : lus par la page, pas tapes dans le formulaire ---------- */
/* Les deux pistes restent en AUTO cote SimBrief (§0.5) : elles ne se tapent
   pas, elles se comparent : leur place est au cartouche ②. */
/* REV 26 · les deux crans d'autobrake ont quitte les « repères non lus » :
   ils sont declares au registre du parseur, donc ils remontent, donc leur
   place est dans un cartouche (§A.3 regle 11). Ils encadrent leur phase :
   depart apres la porte de depart, arrivee apres celle d'arrivee. */
/* REV 32 · cartouche ⑥ · vitesses en vol, 10. Declarees ici ET au registre
   du parseur dans le meme commit (§A.3 regle 10) : une cle inscrite d'un
   seul cote est lue puis jetee, sans case pour la recevoir et sans bandeau
   pour le dire. L'unite vit dans le libelle d'affichage, comme « Vref kt »
   et « DA ft » : elle est ajoutee par la page, jamais lue dans la cellule.
   Les trois Mach n'en portent aucune : un Mach est sans dimension. */
