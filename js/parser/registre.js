/* ============================================================
   LECTURE · 1 · REGISTRE DES CHAMPS LISIBLES
   Definit REGISTRE, IGNORE, IGNORE_EN_SECTION, REG_BY_LABEL, REQUIRED,
   et les controles de demarrage. Depend de : data/registre_champs.js
   (alias, registreNorm), data/fields.js.
   Depuis le lot A (29/11/2026), les libelles lus viennent du registre
   unique : `labels:alias('cle')`. Le genre, la longueur et les motifs de
   validation restent ici, avec leur historique.
============================================================ */
/* ------------------------------------------------------------
   1 · REGISTRE DES CHAMPS LISIBLES
   Une entree par champ, une seule source de verite. Remplace LABELS
   et CARTOUCHE, qui divergeaient : un champ declare dans l'un et pas
   dans l'autre restait vide sans que rien ne le signale.

   key       cle de FIELDS
   labels    libelles acceptes, EGALITE STRICTE apres normLabel()
   kind      'int' | 'dec' | 'cap' | 'code' | 'text'
   required  vrai pour les 49 cellules des six cartouches (REV 32 §A.4)
   max       longueur maximale de la cellule (defaut 60)
   display   libelle affiche dans le bandeau
   xf        transformation optionnelle du nombre valide
------------------------------------------------------------ */
/* REV 32 · forme d'un Mach de cartouche ⑥ : point en tete, deux decimales.
   Defini ici, et non dans validate.js, parce que les entrees du REGISTRE le
   referencent a l'evaluation du tableau — donc avant que tout autre fichier
   n'ait pu le poser. NIL est admis par le motif pour ne rien retirer : sans
   motif, une cle 'code' accepte NIL, et elle doit continuer. */
const MACH = /^(?:\.\d{2}|NIL)$/;

const REGISTRE = [
  /* ---- cartouche ① · identite — 3 ---- */
  { key:'callsign', labels:alias('callsign'), kind:'code', required:true, display:'Callsign' },
  { key:'airline',  labels:alias('airline'), kind:'code', required:true, display:'Compagnie' },
  /* REV 25 · `max:12` — la seule contrainte, et elle etait absente.
     'text' sans longueur laissait passer la ligne « Type » de la table
     « AU TEMPS 1 » du §A.4 : la cellule « donné par Milan, jamais déduit »
     etait RETENUE, et ecrasait le code du cartouche ① par la regle « la
     derniere l'emporte ». Les 28 autres lignes de cette table sont refusees
     avec motif ; celle-la passait, et c'est precisement la cellule dont
     depend l'affichage du bloc specifique §7.0.A.
     'text' et non 'code' : « A330-900neo » doit passer, et un jour un type
     ecrit avec un espace. 12 caracteres suffisent a tout code de type et
     refusent toute methode en prose. */
  { key:'type',     labels:alias('type'), kind:'text', max:12, required:true, display:'Type' },

  /* ---- cartouche ② · pistes, portes et degagement — 8 ---- */
  { key:'piste',    labels:alias('piste'), kind:'code', required:true, display:'Piste départ' },
  /* REV 28 · 'cap' et non 'int' : un cap s'ecrit sur trois chiffres et ne
     sert a aucun calcul ici. Le passage par parseFloat mangeait le zero
     initial — « 043 » ressortait « 43 » (voir validate.js). */
  { key:'capdep',   labels:alias('capdep'), kind:'cap', required:true, display:'Cap départ' },
  /* REV 23 · les deux portes. 'code' comme les pistes : A12, 24B, T2-15 passent,
     une phrase ne passe pas. NIL est un code valide — c'est voulu : une porte non
     observee sort en NIL, valeur nue et lisible, jamais en [MANQUE] (§A.5 regle 7).
     REV 27 · TROIS NIVEAUX, donc `max:6`. Une base de statut sert souvent le
     TERMINAL sans servir le poste : la cellule porte alors le terminal prefixe T
     — T2, TA, TIBZ. Six caracteres couvrent les deux formes, un poste (50-5,
     T2-15) comme un terminal, et refusent toute phrase. Sans ce `max`, la seule
     borne etait le motif 'code' a douze caracteres — assez large pour laisser
     passer une bribe de methode. Aucune cle Terminal n'est creee : le terminal
     n'existe que par defaut de la porte, il vit dans la meme cellule. */
  { key:'portedep', labels:alias('portedep'), kind:'code', max:6, required:true, display:'Porte départ' },
  /* REV 26 · les deux crans d'autobrake, sortis des « repères non lus ».
     'text' et non 'int' : les valeurs attendues sont MAX, MED, LOW autant que
     1, 2, 3 — un type numerique refuserait les trois premieres. max:4 refuse
     tout ce qui n'est pas un cran nu (« 3 (MED) », « MAX au départ »).
     Ils ont quitte IGNORE dans le meme mouvement : un libelle ignore l'emporte
     sur toute resolution, les declarer ici sans les en sortir n'aurait rien
     change et rien signale. */
  { key:'autobrkdep',labels:alias('autobrkdep'), kind:'text', max:4, required:true, display:'Autobrake départ' },
  { key:'arrpiste', labels:alias('arrpiste'), kind:'code', required:true, display:'Piste arrivée' },
  { key:'portearr', labels:alias('portearr'), kind:'code', max:6, required:true, display:'Porte arrivée' },
  /* REV 39 · max:8 : l'OFP recopie brake_setting tel quel (« MAX MAN » sur
     SK2801, equipe/messages/005) ; une valeur de l'OFP doit passer le meme
     controle qu'une cellule de feuille */
  { key:'autobrkarr',labels:alias('autobrkarr'), kind:'text', max:8, required:true, display:'Autobrake arrivée' },
  { key:'degag',    labels:alias('degag'), kind:'code', required:true, display:'Dégagement' },
  { key:'degcap',   labels:alias('degcap'), kind:'cap', required:true, display:'Cap dégagement' },
  { key:'degdist',  labels:alias('degdist'), kind:'int', required:true, display:'Distance dégagement' },

  /* ---- cartouche ③ · vitesses et trajectoire — 14 ---- */
  { key:'v1',       labels:alias('v1'), kind:'int', required:true, display:'V1' },
  { key:'vr',       labels:alias('vr'), kind:'int', required:true, display:'VR' },
  { key:'v2',       labels:alias('v2'), kind:'int', required:true, display:'V2' },
  { key:'flex',     labels:alias('flex'), kind:'code', required:true, display:'Flex' },
  { key:'volets',   labels:alias('volets'), kind:'code', required:true, display:'Volets' },
  /* REV 26 · premiere altitude apres decollage. AUCUNE PARENTE avec `fl` :
     'Altitude (Pieds)' du §0.5 porte le FL de croisiere, ce libelle-ci porte
     l'altitude initiale de la SID. Deux cles distinctes, deux libelles sans
     recouvrement — regFor() compare par egalite stricte, « altitude initiale »
     n'atteint jamais l'entree « altitude ». max:5 : une altitude nue tient en
     cinq caracteres, l'espace de milliers est deja interdit (§A.5 regle 1). */
  { key:'altinit',  labels:alias('altinit'), kind:'int', max:5, required:true, display:'Altitude initiale' },
  { key:'thrred',   labels:alias('thrred'), kind:'int', required:true, display:'Réduction' },
  { key:'accel',    labels:alias('accel'), kind:'int', required:true, display:'Accélération' },
  { key:'trans',    labels:alias('trans'), kind:'int', required:true, display:'Transition' },
  { key:'ils',      labels:alias('ils'), kind:'code', required:true, display:'ILS' },
  { key:'da',       labels:alias('da'), kind:'int', required:true, display:'DA' },
  { key:'vref',     labels:alias('vref'), kind:'int', required:true, display:'Vref' },
  { key:'vapp',     labels:alias('vapp'), kind:'int', required:true, display:'Vapp' },
  { key:'inbound',  labels:alias('inbound'), kind:'int', required:true, display:'Inbound' },
  /* "FAF 25R", "IAF STAR 26L" : un nom de point porte des espaces, donc 'text'
     et non 'code' — sinon les deux feuilles reelles seraient rejetees. */
  { key:'inbwpt',   labels:alias('inbwpt'), kind:'text', max:24, required:true, display:'Point inbound' },

  /* ---- cartouche ④ · carburant — 5 ---- */
  { key:'bloc',     labels:alias('bloc'), kind:'int', required:true, display:'BLOC' },
  { key:'bingo',    labels:alias('bingo'), kind:'int', required:true, display:'BINGO' },
  { key:'mindiv',   labels:alias('mindiv'), kind:'int', required:true, display:'MIN DIV' },
  { key:'extra',    labels:alias('extra'), kind:'int', required:true, display:'EXTRA' },
  /* REV 39 · plus obligatoire : hors feuille, et l'OFP ne le restitue pas au
     format P00 ; la case vaut NIL motive a l'import (consigne 003, §B) */
  { key:'fuelfactor',labels:alias('fuelfactor'), kind:'code', display:'FUEL FACTOR' },

  /* ---- cartouche ⑤ · masses — 6 ---- */
  { key:'oew',      labels:alias('oew'), kind:'int', required:true, display:'Masse à vide IF' },
  { key:'payload',  labels:alias('payload'), kind:'int', required:true, display:'Charge utile' },
  /* REV 19 a renomme ZFW en « Poids zéro carburant » : les deux formes restent
     acceptees, le §0.5 ecrit encore « Poids zéro carburant (ZFW, KG) ». */
  { key:'zfw',      labels:alias('zfw'), kind:'int', required:true, display:'Poids zéro carburant' },
  { key:'trip',     labels:alias('trip'), kind:'int', required:true, display:'Trip' },
  /* REV 28 · 'int' et non 'dec' : 'dec' convertissait les kilos en tonnes
     au-dessus de 1000 — une feuille portant « 62260 » faisait afficher
     « 62.3 ». C'etaient les deux SEULES cellules de cartouche dont le
     nombre affiche n'etait pas celui ecrit dans la feuille, alors que le
     controle avant envoi du §A.5 demande de comparer l'un a l'autre.
     La page ne calcule rien avec ces deux masses : elle les affiche. Elles
     sortent donc en kilos, comme la feuille les porte. La table Vref du
     §6.2 reste en tonnes — c'est une lecture humaine, pas une conversion
     que la page doit faire a la place du pilote. */
  { key:'tow',      labels:alias('tow'), kind:'int', required:true, display:'TOW' },
  { key:'lw',       labels:alias('lw'), kind:'int', required:true, display:'LW' },

  /* ---- cartouche ⑥ · vitesses en vol — 10 (REV 32) ----
     Declarees ICI et dans FIELDS dans le meme commit : une cle inscrite a un
     seul des deux endroits est lue puis jetee en silence (§A.3 regle 10).

     `max:3` sur les sept vitesses — c'est le controle de longueur, qui court
     AVANT le genre, qui refuse la soudure de deux nombres : « 180 160 » fait
     sept caracteres et part en « trop long » avant que digits() n'ait pu
     souder quoi que ce soit (§A.5 regle 1). Meme protection que `altinit`,
     et meme contrepartie : la tolerance d'unite finale ne joue plus sur ces
     sept cellules, « 290 kt » est refuse comme « 35000 ft » l'est deja sur
     l'altitude initiale. Le §A.5 demande une valeur nue, c'est tenu.

     Les trois Mach sont en 'code' et non en numerique : un entier refuse la
     decimale, et « .78 » doit traverser tel quel. 'code' seul accepterait
     aussi « 0.78 », « 78 » et « M.78 » — mesure faite — d'ou `motif`, qui ne
     s'applique qu'aux entrees qui le portent et ne change rien aux onze
     autres cles 'code'. NIL figure dans le motif pour ne RIEN retirer : une
     cle 'code' accepte NIL aujourd'hui, elle doit continuer. */
  { key:'clbinit',  labels:alias('clbinit'), kind:'int', max:3, required:true, display:'Montée initiale' },
  { key:'clbbas',   labels:alias('clbbas'), kind:'int', max:3, required:true, display:'Montée basse' },
  { key:'clbias',   labels:alias('clbias'), kind:'int', max:3, required:true, display:'Montée IAS' },
  { key:'clbmach',  labels:alias('clbmach'), kind:'code', required:true, display:'Montée Mach',
    motif:MACH, motifDit:'un Mach sur deux décimales, point en tête — « .78 »' },
  { key:'crzmach',  labels:alias('crzmach'), kind:'code', required:true, display:'Croisière Mach',
    motif:MACH, motifDit:'un Mach sur deux décimales, point en tête — « .78 »' },
  { key:'desmach',  labels:alias('desmach'), kind:'code', required:true, display:'Descente Mach',
    motif:MACH, motifDit:'un Mach sur deux décimales, point en tête — « .78 »' },
  { key:'desias',   labels:alias('desias'), kind:'int', max:3, required:true, display:'Descente IAS' },
  { key:'applisse', labels:alias('applisse'), kind:'int', max:3, required:true, display:'Approche lisse' },
  { key:'vfaf',     labels:alias('vfaf'), kind:'int', max:3, required:true, display:'Vitesse FAF' },
  { key:'vplancher',labels:alias('vplancher'), kind:'int', max:3, required:true, display:'Plancher finale' },

  /* ---- hors cartouche : formulaire, colonne « à taper » (§A.5) ---- */
  { key:'fltnum',   labels:alias('fltnum'), kind:'int',  display:'N° de vol' },
  /* 'route' n'est PAS un libelle lisible : le mot designe deux choses dans les
     fichiers (le trajet, et l'itineraire du degagement). Partir → Arriver se
     reconstruit systematiquement depuis _dep + _arr, qui sont sans ambiguite. */
  { key:'_dep',     labels:alias('_dep'), kind:'text', max:40, display:'Départ' },
  { key:'_arr',     labels:alias('_arr'), kind:'text', max:40, display:'Arrivée' },
  { key:'eobt',     labels:alias('eobt'), kind:'text', display:'EOBT UTC' },
  { key:'pilotid',  labels:alias('pilotid'), kind:'int', display:'Pilot ID' },
  { key:'airac',    labels:alias('airac'), kind:'int', display:'Cycle AIRAC' },
  { key:'pax',      labels:alias('pax'), kind:'int', display:'Passagers' },
  { key:'fret',     labels:alias('fret'), kind:'int', display:'Fret' },
  { key:'blocktime',labels:alias('blocktime'), kind:'text', max:20, display:'Bloc prévu' },
  { key:'taxitime', labels:alias('taxitime'), kind:'text', max:20, display:'Taxi' },
  { key:'fl',       labels:alias('fl'), kind:'int', display:'Croisière FL',
    xf:n => n > 1000 ? Math.round(n/100) : n },                    /* 35000 ft -> FL350 */
  { key:'rte',      labels:alias('rte'), kind:'text', max:400, display:'Selected Route' },

  /* ---- §0.1 · identification et equipement ----
     Le §A.5 ne declare toujours pas ces quatre libelles a la REV 20, et c'est
     l'ordre voulu : la regle 10 veut que le parseur passe EN PREMIER — « un
     libellé ne s'ajoute a un cartouche qu'une fois inscrit au registre du
     parseur, dans cet ordre, jamais l'inverse ». Ils sont inscrits ici pour que
     le §0.1 d'une feuille remplisse ses cases ; c'est au vocabulaire du §A.5 de
     les rattraper, pas a ce registre de les attendre.
     Aucun n'entre dans un calcul : une erreur y est cosmetique.
     ⚠ 'immatriculation' reste IGNORE et n'est PAS un libelle de `immat` : ce
     mot-la vit dans les « Repères non lus », et la regle 11 interdit qu'un
     libelle declare figure dans un bloc annonce comme non lu. Seuls les
     libelles du formulaire — Inscription / Registration — sont lus. */
  { key:'immat',    labels:alias('immat'), kind:'code', display:'Inscription' },
  { key:'finnum',   labels:alias('finnum'), kind:'code', display:'Numéro Fin' },
  { key:'selcal',   labels:alias('selcal'), kind:'code', display:'SELCAL' },
  { key:'modes',    labels:alias('modes'), kind:'code', display:'Code Mode-S' }
];

/* Libelles vus mais volontairement ignores : ils ne remontent ni en valeur,
   ni en "libellé non reconnu". Trois familles :
   — en-tetes et intitules de colonnes qui trainent en premiere cellule ;
   — les « repères non lus » du §A.4, en attente d'inscription au registre :
     immatriculation, route, date, MANQUE.
     Ils restent DEHORS du registre tant que la REV les y laisse : la regle 11
     interdit qu'un libelle declare figure dans un bloc annonce comme non lu ;
     ⚠ REV 26 · 'altitude initiale', 'autobrake depart' et 'autobrake arrivee'
     ont quitte cette liste : ils sont montes aux cartouches ② et ③ du §A.4 et
     sont declares au REGISTRE ci-dessus. Le bare 'autobrake' y reste, lui :
     ecrit seul il ne dit pas s'il s'agit du depart ou de l'arrivee, et le
     resoudre au hasard serait exactement le defaut que la regle 11 previent ;
   — les champs du formulaire qui n'ont pas de case et dont le libelle
     pourrait se resoudre par accident. */
const IGNORE = ['poste','champ','marqueur','config','annonce','repere','libelle',
                'itineraire','immatriculation','autobrake',
                'route','date','manque','piste','runway','compte alternatif',
                /* §A.5 : Compagnie porte le code OACI, « jamais le nom
                   commercial » — le libelle existe donc dans les vieilles
                   feuilles, mais il n'alimente rien. */
                'nom commercial'];

/* ------------------------------------------------------------
   IGNORE CONTEXTUEL — REV 19, correctif bloquant
   « Altitude (Pieds) » est porte DEUX fois par le formulaire : le FL de
   croisiere aux Entrees facultatives, et l'elevation du terrain de degagement
   aux Aeroports alternatifs. Le libelle est identique au caractere pres, donc
   seule la SECTION peut les separer. Sans ca, « la derniere l'emporte » faisait
   remonter l'elevation du degagement a la place du niveau de croisiere, en
   silence — exactement le cas que la REV 19 signale.
------------------------------------------------------------ */
/* « degagement n° 1 » et non le mot degagement seul : un cartouche qui parle de
   degagement ne doit pas, pour autant, perdre ses autres lignes. */
const SECTION_ALTERNATE = /alternatif|alternate|degagement n/;
const IGNORE_EN_SECTION = [
  { labels:['altitude','altitude (pieds)','altitude (feet)'], section:SECTION_ALTERNATE }
];

/* index libelle -> entree. Une collision est une faute de declaration : on
   refuse de demarrer plutot que de resoudre au hasard. */
const REG_BY_LABEL = new Map();
REGISTRE.forEach(e=>{
  e.labels.forEach(l=>{
    if(REG_BY_LABEL.has(l))
      throw new Error('REGISTRE : libellé en double « '+l+' » — '+REG_BY_LABEL.get(l).key+' contre '+e.key);
    REG_BY_LABEL.set(l, e);
  });
});
const REQUIRED = REGISTRE.filter(e=>e.required);

/* Second essai de lecture, sans ponctuation (registreNorm) : « Piste dep »
   sans point, « Indicatif d appel ATC » sans apostrophe. N'intervient que si
   l'egalite stricte a echoue (labels.js) : rien de ce qui se lisait ne
   change. Une collision est refusee, comme ci-dessus, mais sans bloquer la
   page : la forme ambigue n'est simplement pas toleree. */
const REG_BY_SANS = new Map();
(function(){
  const vues = new Map();
  REGISTRE.forEach(e=> e.labels.forEach(l=>{
    const k = registreNorm(l);
    if(vues.has(k) && vues.get(k) !== e){
      console.error('REGISTRE : « '+k+' » sans ponctuation désigne '+vues.get(k).key+' et '+e.key+' : forme non tolérée.');
      REG_BY_SANS.set(k, null);
      return;
    }
    vues.set(k, e);
    if(!REG_BY_SANS.has(k)) REG_BY_SANS.set(k, e);
  }));
})();

/* controle de demarrage : registre unique et registre du parseur se
   repondent. Une case qui porte des alias sans entree de lecture, ou une
   entree de lecture sans alias, ne lirait jamais rien, en silence. */
(function(){
  REGISTRE_CHAMPS.forEach(c=>{
    if(c.alias.length && !REGISTRE.some(e=> e.key === c.id))
      console.error('REGISTRE : la case « '+c.id+' » a des alias mais aucune règle de lecture : elle ne sera jamais lue.');
  });
  REGISTRE.forEach(e=>{
    if(!e.labels.length)
      console.error('REGISTRE : « '+e.key+' » n\'a aucun alias dans js/data/registre_champs.js : rien ne la lira.');
  });
})();

/* controle de demarrage : une cle du registre absente de FIELDS ne remplirait
   jamais rien, en silence. C'est exactement l'oubli qui a coute BINGO et MIN DIV. */
(function(){
  const connues = FIELDS.map(f=>f[0]);
  REGISTRE.forEach(e=>{
    if(e.key.charAt(0) === '_') return;                 /* cles internes */
    if(connues.indexOf(e.key) < 0)
      console.error('REGISTRE : la clé « '+e.key+' » n\'existe pas dans FIELDS — ce champ ne sera jamais rempli.');
  });
})();
