/* ============================================================
   PLANCHERS OBSERVES DANS IF, PAR TYPE (§5.1 du dossier)
   Plancher finale, Vapp et Vref sont des valeurs a voler : elles ne
   descendent jamais sous un plancher observe dans IF, quelle que soit
   la valeur de l'OFP (§A.4, exception au temps 2). Un type par ligne,
   a completer ici et nulle part ailleurs, sur un plancher pose au
   dossier. Une valeur de l'OFP plus basse est relevee au plancher
   (ofpDerive, js/ofp.js) et l'onglet ALERTES le dit (regle
   plancher_type, data/controles.js).
   Lu par : js/ofp.js. Chargeable par Node sans DOM.
============================================================ */
const PLANCHERS_TYPES = {
  /* vol ANE1279 du 23/10/2026, amorce de decrochage vers 600 ft :
     Plancher finale = decrochage observe + 10 kt, Vapp au moins
     Plancher finale + 5, Vref sans descendre sous 138 (§5.1, §6.2) */
  CRJX: { vplancher:138, vapp:143, vref:138, origine:'vol ANE1279 du 23/10/2026' }
};

/* plancher du type, ou null : code OACI en majuscules, sans separateur */
function plancherType(type){
  const t = String(type == null ? '' : type).toUpperCase().replace(/[^A-Z0-9]/g, '');
  return t && Object.prototype.hasOwnProperty.call(PLANCHERS_TYPES, t) ? PLANCHERS_TYPES[t] : null;
}

if(typeof module !== 'undefined' && module.exports){
  module.exports = { PLANCHERS_TYPES, plancherType };
}
