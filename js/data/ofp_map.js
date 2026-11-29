/* ============================================================
   DECODEUR OFP SIMBRIEF · TABLES DE CORRESPONDANCE
   Une entree par ligne de la section SAISIE FMS, dans l'ordre du
   gabarit : OFP_MAP_A320 (39 lignes, §2.5 du dossier) et OFP_MAP_A388
   (79 lignes, §15 de page_A380-800_FMS.md).
   Quel type prend quelle table : data/fms_types.js. OFP_MAP_A320 sert
   aussi les A330 et A340, OFP_MAP_A388 les A350 (A359, A35K) : meme
   systeme FMS dans IF. Aucune des 79 lignes n'est propre a l'A380 (pas
   de ligne de reservoirs) : aucune n'est marquee « A380 uniquement ».
   Libelles de page et de champ recopies des deux gabarits, a l'octet :
   tests/ofp_decode.test.js les relit dans les fichiers et compare.
   Chargeable par Node sans DOM : aucune reference a el, state ni
   document. Les fonctions recoivent la vue formatee de l'OFP (d,
   construite par ofpDerive dans js/ofp.js) et le contexte ctx
   ({ values, sheet }).
============================================================ */
/* ------------------------------------------------------------
   CHAMPS D'UNE ENTREE
   p, c : page et champ du gabarit.
   m : mode de la cellule.
     'saisie'   valeur a taper, ecrite nue ;
     'controle' valeur importee ou calculee, ecrite « contrôle : X » ;
     'fixe'     texte du gabarit, ecrit tel quel ;
     'feuille'  SimBrief ne la fournit pas : la cellule de la feuille,
                a defaut la valeur d, a defaut NIL.
   v : texte fixe, ou fonction (d, ctx). Elle rend une chaine, null
       (donnee absente : NIL, jamais une estimation) ou undefined
       (repli sur la feuille, puis sur d).
   n : note de prose sous le tableau, fonction (d) rendant une chaine ou null.
   Mode : celui que le gabarit donne a la cellule (« contrôle : » ou
   « texte fixe : »). Ou la consigne et le gabarit different, le
   gabarit gagne, comme pour les libelles.
------------------------------------------------------------ */

const OFP_NOTE = {
  /* sans fréquence ILS sur la piste prévue, l'approche reste au choix du pilote */
  sansIls: d=> d.ldgSansIls ? d.rwyArr+' de '+d.dest+' : aucune fréquence ILS dans l\'analyse de piste `[OFP]` ; approche à choisir à l\'écran.' : null,
  vapp:    d=> d.vapp ? 'VAPP : VREF de l\'analyse de piste `[OFP]` plus le tiers du vent de face, borné entre 5 et 15 kt `[CALC]`.' : null,
  ventVrai:d=> d.metarWind ? 'MAG WIND : vent du METAR de destination `[OFP]`, en direction vraie, non converti en magnétique.' : null
};

const OFP_MAP_A320 = [
  { p:'INIT', c:'Première action', m:'fixe', v:'importer le vol SimBrief, puis relire la vue de briefing (§2.1)' },
  { p:'INIT', c:'FROM', m:'controle', v:d=> d.orig },
  { p:'INIT', c:'TO', m:'controle', v:d=> d.dest },
  { p:'INIT', c:'FLT NBR', m:'controle', v:d=> d.callsign },
  { p:'INIT', c:'ALTN', m:'saisie', v:d=> d.altn },
  { p:'INIT', c:'COST INDEX', m:'controle', v:d=> d.ci },
  { p:'INIT', c:'CRZ FL', m:'saisie', v:d=> d.crzFl },
  { p:'INIT', c:'CRZ TEMP', m:'saisie', v:d=> d.crzTemp },
  { p:'INIT 2/2', c:'ZFW', m:'controle', v:d=> d.zfw },
  { p:'INIT 2/2', c:'BLOCK', m:'controle', v:d=> d.block },
  { p:'PERF TAKE OFF', c:'RWY', m:'controle', v:d=> d.rwyDep },
  { p:'PERF TAKE OFF', c:'V1', m:'controle', v:d=> d.v1 },
  { p:'PERF TAKE OFF', c:'VR', m:'controle', v:d=> d.vr },
  { p:'PERF TAKE OFF', c:'V2', m:'controle', v:d=> d.v2 },
  { p:'PERF TAKE OFF', c:'FLAPS/THS', m:'controle', v:d=> d.flaps,
    n:()=> 'THS : non fourni par SimBrief.' },
  { p:'PERF TAKE OFF', c:'FLEX TO TEMP', m:'controle', v:d=> d.flexOuToga },
  { p:'DEPARTURE', c:'RWY', m:'saisie', v:d=> d.rwyDep },
  { p:'DEPARTURE', c:'SID', m:'saisie', v:d=> d.sid },
  { p:'DEPARTURE', c:'TRANS', m:'saisie', v:d=> d.sidTrans },
  { p:'DEPARTURE', c:'Validation', m:'fixe', v:'INSERT*' },
  { p:'AIRWAYS', c:'Route', m:'saisie', v:d=> d.airways },
  { p:'F-PLN', c:'Points hors airway', m:'saisie', v:d=> d.pointsDct },
  { p:'F-PLN', c:'Points en coordonnées', m:'saisie', v:d=> d.tocCoord,
    n:d=> d.tocCoord && d.tocCoord !== 'vide'
      ? 'Points en coordonnées : TOC de l\'OFP `[OFP]`, au format du tutoriel (étapes 49, 50 et 57 : 0911N/12434), sans lettre de longitude est ; longitude ouest avec W, non vérifiée à l\'écran.' : null },
  { p:'ARRIVAL', c:'APPR', m:'saisie', v:d=> d.apprIls, d:'vide', n:OFP_NOTE.sansIls },
  { p:'ARRIVAL', c:'VIA', m:'saisie', v:d=> d.starTrans },
  { p:'ARRIVAL', c:'STAR', m:'saisie', v:d=> d.star },
  { p:'ARRIVAL', c:'Validation', m:'fixe', v:'INSERT*' },
  { p:'VERT REV', c:'ALT CSTR', m:'saisie', v:d=> d.altCstr },
  { p:'F-PLN', c:'DIST', m:'controle', v:d=> d.routeDist },
  { p:'PERF APPR', c:'ILS', m:'controle', v:d=> d.ils },
  { p:'PERF APPR', c:'TRANS LVL', m:'controle', v:d=> d.transLvlArr },
  { p:'PERF APPR', c:'VAPP', m:'controle', v:d=> d.vapp, n:OFP_NOTE.vapp },
  { p:'PERF APPR', c:'LDG CONF', m:'controle', v:d=> d.ldgConf },
  { p:'HOLD', c:'Point', m:'feuille', d:'vide' },
  { p:'HOLD', c:'INB CRS', m:'feuille', d:'vide' },
  { p:'HOLD', c:'TURN', m:'feuille', d:'vide' },
  { p:'HOLD', c:'TIME/DIST', m:'feuille', d:'vide' },
  { p:'RAD NAV', c:'VOR1/ILS', m:'saisie', v:d=> d.ils },
  { p:'RAD NAV', c:'CRS', m:'controle', v:d=> d.magCrs }
];

const OFP_MAP_A388 = [
  { p:'INIT', c:'Première action', m:'fixe', v:'appuyer sur SIMBRIEF REQUEST' },
  { p:'INIT', c:'FLT NBR', m:'controle', v:d=> d.callsign },
  { p:'INIT', c:'FROM', m:'controle', v:d=> d.orig },
  { p:'INIT', c:'TO', m:'controle', v:d=> d.dest },
  { p:'INIT', c:'ALTN', m:'saisie', v:d=> d.altn },
  { p:'INIT', c:'CPNY RTE', m:'controle', v:'NONE' },
  { p:'INIT', c:'ALTN RTE', m:'saisie', v:d=> d.altnRoute },
  { p:'INIT', c:'CRZ FL', m:'saisie', v:d=> d.crzFl },
  { p:'INIT', c:'CRZ TEMP', m:'saisie', v:d=> d.crzTemp },
  { p:'INIT', c:'CI', m:'controle', v:d=> d.ci },
  { p:'INIT', c:'TROPO', m:'controle', v:d=> d.tropo },
  { p:'INIT', c:'TRIP WIND', m:'saisie', v:d=> d.tripWind },
  { p:'FUEL&LOAD', c:'ZFW', m:'saisie', v:d=> d.zfw },
  { p:'FUEL&LOAD', c:'ZFWCG', m:'feuille', d:'NIL',
    n:()=> 'ZFWCG : non fourni par SimBrief, à lire au SD après chargement `[SIM]`.' },
  { p:'FUEL&LOAD', c:'BLOCK', m:'saisie', v:d=> d.block },
  { p:'FUEL&LOAD', c:'TAXI', m:'saisie', v:d=> d.taxi },
  { p:'FUEL&LOAD', c:'PAX NBR', m:'saisie', v:d=> d.pax },
  { p:'FUEL&LOAD', c:'CI', m:'controle', v:d=> d.ci },
  { p:'FUEL&LOAD', c:'RTE RSV', m:'saisie', v:d=> d.rteRsv },
  { p:'FUEL&LOAD', c:'RTE RSV %', m:'controle', v:d=> d.rteRsvPct },
  { p:'FUEL&LOAD', c:'JTSN GW', m:'fixe', v:'vide' },
  { p:'FUEL&LOAD', c:'ALTN', m:'saisie', v:d=> d.altnFuel },
  { p:'FUEL&LOAD', c:'FINAL', m:'saisie', v:d=> d.final },
  { p:'FUEL&LOAD', c:'MIN FUEL AT DEST', m:'saisie', v:d=> d.minFuelDest,
    n:d=> d.minFuelDest ? 'MIN FUEL AT DEST : carburant de dégagement plus réserve finale de l\'OFP `[CALC]`.' : null },
  { p:'FUEL&LOAD', c:'TRIP', m:'controle', v:d=> d.trip },
  { p:'FUEL&LOAD', c:'TOW', m:'controle', v:d=> d.tow },
  { p:'FUEL&LOAD', c:'LW', m:'controle', v:d=> d.lw },
  { p:'FUEL&LOAD', c:'EXTRA', m:'controle', v:d=> d.extra },
  { p:'DEPARTURE', c:'RWY', m:'saisie', v:d=> d.rwyDep },
  { p:'DEPARTURE', c:'SID', m:'saisie', v:d=> d.sid },
  { p:'DEPARTURE', c:'TRANS', m:'saisie', v:d=> d.sidTrans },
  { p:'DEPARTURE', c:'EOSID', m:'controle', v:'NONE' },
  { p:'DEPARTURE', c:'Validation', m:'fixe', v:'TMPY F-PLN' },
  { p:'ARRIVAL', c:'APPR', m:'saisie', v:d=> d.apprIls, d:'vide', n:OFP_NOTE.sansIls },
  { p:'ARRIVAL', c:'STAR', m:'saisie', v:d=> d.star },
  { p:'T.O', c:'CRZ FL (haut de page PERF)', m:'controle', v:d=> d.crzFl },
  { p:'T.O', c:'T.O SHIFT', m:'fixe', v:'0' },
  { p:'T.O', c:'V1', m:'controle', v:d=> d.v1 },
  { p:'T.O', c:'VR', m:'controle', v:d=> d.vr },
  { p:'T.O', c:'V2', m:'controle', v:d=> d.v2 },
  { p:'T.O', c:'Poussée', m:'saisie', v:d=> d.thrust },
  { p:'T.O', c:'Température FLEX', m:'saisie', v:d=> d.flexOuVide },
  { p:'T.O', c:'FLAPS', m:'saisie', v:d=> d.flaps },
  { p:'T.O', c:'THS FOR', m:'feuille', d:'NIL',
    n:()=> 'THS FOR : non fourni par SimBrief, à lire au SD après chargement `[SIM]`.' },
  { p:'T.O', c:'PACKS', m:'saisie', v:d=> d.packs },
  { p:'T.O', c:'ANTI-ICE', m:'saisie', v:d=> d.antiIce },
  { p:'T.O', c:'THR RED', m:'saisie', v:d=> d.thrRedDep,
    n:d=> d.thrRedDep ? 'THR RED, ACCEL et EO ACCEL : élévation du terrain plus 1 500 et 3 000 ft, arrondie à la centaine `[CALC]`.' : null },
  { p:'T.O', c:'ACCEL', m:'saisie', v:d=> d.accelDep },
  { p:'T.O', c:'TRANS', m:'saisie', v:d=> d.transAltDep },
  { p:'T.O', c:'EO ACCEL', m:'saisie', v:d=> d.accelDep },
  { p:'CLB', c:'CI', m:'controle', v:d=> d.ci },
  { p:'CLB', c:'DERATED CLB', m:'fixe', v:'NONE' },
  { p:'CLB', c:'PRESEL SPD', m:'fixe', v:'vide' },
  { p:'CLB', c:'CLB SPD LIM', m:'controle', v:'250 / 10000' },
  { p:'CLB', c:'TRANS', m:'saisie', v:d=> d.transAltDep },
  { p:'CLB', c:'PRED TO', m:'fixe', v:'vide' },
  { p:'CRZ', c:'CI', m:'controle', v:d=> d.ci },
  { p:'CRZ', c:'PRESEL MACH', m:'fixe', v:'vide' },
  { p:'CRZ', c:'PRESEL SPD', m:'fixe', v:'vide' },
  { p:'CRZ', c:'STEP ALTS', m:'saisie', v:d=> d.steps },
  { p:'DES', c:'CI', m:'controle', v:d=> d.ci },
  { p:'DES', c:'DES CABIN RATE', m:'fixe', v:'-350' },
  { p:'DES', c:'Mode', m:'fixe', v:'MANAGED ECON' },
  { p:'DES', c:'MACH', m:'fixe', v:'vide' },
  { p:'DES', c:'SPD', m:'fixe', v:'vide' },
  { p:'DES', c:'PRED TO', m:'fixe', v:'vide' },
  { p:'DES', c:'TRANS', m:'saisie', v:d=> d.transLvlArr },
  { p:'APPR', c:'MAG WIND', m:'saisie', v:d=> d.metarWind, n:OFP_NOTE.ventVrai },
  { p:'APPR', c:'OAT', m:'saisie', v:d=> d.metarOat },
  { p:'APPR', c:'QNH', m:'saisie', v:d=> d.metarQnh },
  /* DA du cartouche ③ : la case du panneau Valeurs, sinon la feuille, sinon NIL */
  { p:'APPR', c:'BARO', m:'feuille', d:'NIL',
    v:(d, ctx)=>{ const v = String((ctx && ctx.values && ctx.values.da) || '').trim();
                  return v && !/^nil$/i.test(v) ? v : undefined; } },
  { p:'APPR', c:'RADIO', m:'fixe', v:'vide' },
  { p:'APPR', c:'CONF', m:'saisie', v:d=> d.ldgConf },
  { p:'APPR', c:'VAPP', m:'controle', v:d=> d.vapp, n:OFP_NOTE.vapp },
  { p:'APPR', c:'TRANS', m:'controle', v:d=> d.transLvlArr },
  { p:'GA', c:'THR RED', m:'saisie', v:d=> d.thrRedArr },
  { p:'GA', c:'ACCEL', m:'saisie', v:d=> d.accelArr },
  { p:'GA', c:'TRANS', m:'saisie', v:d=> d.transAltArr },
  { p:'GA', c:'EO ACCEL', m:'saisie', v:d=> d.accelArr }
];

if(typeof module !== 'undefined' && module.exports){
  module.exports = { OFP_MAP_A320, OFP_MAP_A388, OFP_NOTE };
}
