/* ============================================================
   MASSES A VIDE DANS IF, PAR TYPE (§9 du dossier, REV 39)
   Recopie a l'identique du registre « MASSES À VIDE : REGISTRE DE CE QUE
   MILAN A DONNÉ » de briefing.md, types a code OACI sur seulement. Les
   deux lignes A330 (type exact non precise, seconde variante) n'ont pas
   d'entree : sans code OACI sur, la page ne choisit pas a la place de
   Milan (§9 : « la ligne se choisit sur ce que Milan annonce »).
   L'A318 n'a pas d'entree non plus (equipe/messages/006) : sa valeur du
   registre est [CALC] (≈ 39 500), non relevee par Milan dans IF ; sa case
   sort en NIL motive (MASSES_VIDE_NON_RELEVEES).
   Un type absent d'ici : la case Masse a vide IF sort en NIL, et le
   dossier fait sortir l'alerte du §A.2. Une valeur se change au §9
   d'abord, ici ensuite (§A.3 regle 14).
   kg : masse a vide IF ; approx : valeur ecrite « ≈ » au registre ;
   source : colonne Source du registre ; mtow, mlw : colonne MTOW / MLW.
   Lu par : js/ofp.js (case oew, controle de ZFW). Chargeable par Node.
============================================================ */
const MASSES_VIDE = {
  A320: { kg:42100,  source:'[SIM], donné par Milan', mtow:78000, mlw:66500 },
  A321: { kg:43600,  source:'[SIM], donné par Milan', mtow:93800, mlw:77800 },
  A319: { kg:39600,  source:'[SIM], donné par Milan le 31/08/2026', mtow:75500, mlw:62500 },
  A21N: { kg:50100,  source:'[SIM], donné par Milan le 24/09/2026', mtow:101000, mlw:79200 },
  /* A350-900 du registre : code OACI A359 */
  A359: { kg:140011, source:'[SIM], donné par Milan le 06/09/2026, cellule ET-ATR', mtow:280000, mlw:207000 },
  BCS3: { kg:37154,  source:'[SIM], donné par Milan le 14/09/2026', mtow:70900, mlw:60600 },
  C208: { kg:2109,   source:'[SIM], donné par Milan le 12/09/2026, livrée TI-BDL', mtow:3969, mlw:3856 },
  CRJX: { kg:21069,  source:'[SIM], écran Poids et centrage tous postes à zéro, 23/10/2026', mtow:41640, mlw:36968 },
  A388: { kg:276630, source:'[SIM], écran Poids et centrage tous postes à zéro, 31/10/2026', mtow:575000, mlw:395000 },
  A20N: { kg:44300,  source:'[SIM], écran Poids et centrage tous postes à zéro, 31/10/2026, reconfirmé le 12/11/2026',
          mtow:79000, mlw:68400 }
};

/* types au registre §9 sans valeur relevee dans IF : motif du NIL */
const MASSES_VIDE_NON_RELEVEES = {
  A318: 'masse à vide A318 non relevée dans IF'
};

/* entree du type, ou null : code OACI en majuscules, sans separateur */
function masseVideType(type){
  const t = String(type == null ? '' : type).toUpperCase().replace(/[^A-Z0-9]/g, '');
  return t && Object.prototype.hasOwnProperty.call(MASSES_VIDE, t) ? MASSES_VIDE[t] : null;
}
/* motif du NIL d'un type du registre non releve dans IF, ou null */
function masseVideNonReleve(type){
  const t = String(type == null ? '' : type).toUpperCase().replace(/[^A-Z0-9]/g, '');
  return t && Object.prototype.hasOwnProperty.call(MASSES_VIDE_NON_RELEVEES, t) ? MASSES_VIDE_NON_RELEVEES[t] : null;
}

if(typeof module !== 'undefined' && module.exports){
  module.exports = { MASSES_VIDE, MASSES_VIDE_NON_RELEVEES, masseVideType, masseVideNonReleve };
}
