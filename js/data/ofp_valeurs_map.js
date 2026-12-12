/* ============================================================
   DECODEUR OFP SIMBRIEF · CASES DU PANNEAU « VALEURS DU VOL »
   Une entree par cle de FIELDS que SimBrief fournit. Chargeable par
   Node sans DOM. v recoit la vue formatee de l'OFP (ofpDerive, js/ofp.js)
   et rend une chaine au format que le parseur donnerait a la meme case
   (registre.js) : masses en kg entiers, cap sur trois chiffres, Mach
   « .78 », niveau de croisiere en FL (35000 ft donne 350). null : non
   fourni, la case n'est pas touchee.
   src : chemin du JSON v2, verifie sur les deux fixtures du 29/11/2026,
   puis sur l'OFP SK2801 (exemples_simbrief/dernier_ofp_1312837.json) le
   12/12/2026.
   REV 39 · seules les deux portes ne sont jamais remplies par l'import :
   ce sont des observations de la feuille. Les douze autres cases que la
   feuille portait seule passent a une regle du dossier (autobrakes, DA,
   inbound, altitude initiale, masse a vide IF, montee initiale, approche
   lisse, vitesse FAF, plancher finale) ou a NIL motive :
     fuelfactor : aircraft.fuelfactor vaut « 1 » sans format P00 ;
     modes      : aucun code Mode-S dans le JSON ;
     inbwpt     : l'OFP ne porte pas l'approche.
   Lu par : js/ofp.js (ofpValeurs, ofpRemplirValeurs).
============================================================ */
/* DEPUIS LE LOT A (29/11/2026) : chaque source OFP vit dans l'entree de
   sa case, au registre unique (sources.ofp, sources.ofpChemin). La table
   en derive, dans l'ordre du panneau. */
const OFP_VALEURS_REGISTRE = typeof champsOnglet === 'function'
  ? { champsOnglet:champsOnglet } : require('./registre_champs.js');
/* REV 39 · genre de la source (table « SOURCE DE CHAQUE CASE » du §A.4) :
   'ofp' lue telle quelle, 'regle' regle du dossier (ref : son §), 'nil'
   jamais fournie (motif). Badge de la case : js/ofp.js, ofpSourcesValeurs. */
const OFP_VALEURS_MAP = OFP_VALEURS_REGISTRE.champsOnglet('valeurs')
  .filter(e=> typeof e.sources.ofp === 'function')
  .map(e=> ({ champ:e.id, v:e.sources.ofp, src:e.sources.ofpChemin || '',
              genre:e.sources.genre || 'ofp', ref:e.sources.ref || null, motif:e.sources.motif || null }));

if(typeof module !== 'undefined' && module.exports){
  module.exports = { OFP_VALEURS_MAP };
}
