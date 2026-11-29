/* ============================================================
   DECODEUR OFP SIMBRIEF · CASES DU PANNEAU « VALEURS DU VOL »
   Une entree par cle de FIELDS que SimBrief fournit. Chargeable par
   Node sans DOM. v recoit la vue formatee de l'OFP (ofpDerive, js/ofp.js)
   et rend une chaine au format que le parseur donnerait a la meme case
   (registre.js) : masses en kg entiers, cap sur trois chiffres, Mach
   « .78 », niveau de croisiere en FL (35000 ft donne 350). null : non
   fourni, la case n'est pas touchee.
   src : chemin du JSON v2, verifie sur les deux fixtures du 29/11/2026.
   Les cles absentes d'ici ne sont jamais remplies par l'OFP : portes,
   autobrakes, DA, inbound, point inbound, masse a vide IF, montee
   initiale, approche lisse, vitesse FAF, plancher finale, et aussi :
     fuelfactor : absent de general, fuel et params ; aircraft.fuelfactor
                  vaut « 1 » sans format P00 verifiable ;
     modes      : aucun code Mode-S dans le JSON ;
     altinit    : « premiere altitude de la SID » (§A.4 du dossier), pas
                  le niveau de croisiere general.initial_altitude.
   Lu par : js/ofp.js (ofpValeurs, ofpRemplirValeurs).
============================================================ */
/* DEPUIS LE LOT A (29/11/2026) : chaque source OFP vit dans l'entree de
   sa case, au registre unique (sources.ofp, sources.ofpChemin). La table
   en derive, dans l'ordre du panneau. */
const OFP_VALEURS_REGISTRE = typeof champsOnglet === 'function'
  ? { champsOnglet:champsOnglet } : require('./registre_champs.js');
const OFP_VALEURS_MAP = OFP_VALEURS_REGISTRE.champsOnglet('valeurs')
  .filter(e=> typeof e.sources.ofp === 'function')
  .map(e=> ({ champ:e.id, v:e.sources.ofp, src:e.sources.ofpChemin || '' }));

if(typeof module !== 'undefined' && module.exports){
  module.exports = { OFP_VALEURS_MAP };
}
