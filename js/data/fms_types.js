/* ============================================================
   TYPES D'AVION ET SYSTEME FMS D'INFINITE FLIGHT
   Deux systemes FMS Airbus dans IF ; un code OACI par ligne de codes,
   a completer ici et nulle part ailleurs. Chargeable par Node sans DOM.
   airbus : onglet FMS Airbus, gabarit §2.5 de briefing.md (39 lignes),
            table OFP_MAP_A320 ;
   a380   : onglet FMS A380 / A350, §15 de page_A380-800_FMS.md
            (79 lignes, les memes pour l'A350), table OFP_MAP_A388.
   Lu par : js/fms.js, js/fmsairbus.js, js/ofp.js.
============================================================ */
const FMS_TYPES = {
  airbus: { onglet:'FMS Airbus', table:'A320',
    codes:['A318','A319','A320','A321','A19N','A20N','A21N',
           'A332','A333','A338','A339','A342','A343','A345','A346'] },
  a380:   { onglet:'FMS A380 / A350', table:'A388',
    codes:['A388','A359','A35K'] }
};

/* 'airbus', 'a380', ou null pour un type inconnu ou non Airbus */
function fmsFamille(type){
  const t = String(type == null ? '' : type).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if(!t) return null;
  for(const f of Object.keys(FMS_TYPES)) if(FMS_TYPES[f].codes.indexOf(t) >= 0) return f;
  return null;
}

/* titre de section « ## SAISIE FMS <type> » d'une famille, dans une feuille */
function fmsSectionMotif(f){
  return new RegExp('^## SAISIE FMS ('+FMS_TYPES[f].codes.join('|')+')\\b');
}

if(typeof module !== 'undefined' && module.exports){
  module.exports = { FMS_TYPES, fmsFamille, fmsSectionMotif };
}
