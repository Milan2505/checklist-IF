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

/* ------------------------------------------------------------
   DEPUIS LE LOT A (29/11/2026) : les lignes et les notes vivent dans le
   registre unique (data/registre_champs.js, onglets fms_airbus et
   fms_a380). Ce fichier n'en derive plus que la forme lue par js/ofp.js :
   p page, c champ, m mode, v texte fixe ou fonction, d defaut, n note.
------------------------------------------------------------ */
const OFP_REGISTRE = typeof champsFms === 'function'
  ? { champsFms:champsFms, OFP_NOTE:OFP_NOTE }
  : require('./registre_champs.js');
function ofpMapDepuisRegistre(famille){
  return OFP_REGISTRE.champsFms(famille).map(e=>{
    const l = { p:e.section, c:e.libelle, m:e.mode };
    if(e.fixe !== undefined) l.v = e.fixe;
    else if(e.sources.ofp) l.v = e.sources.ofp;
    if(e.defaut !== undefined) l.d = e.defaut;
    if(e.note) l.n = e.note;
    return l;
  });
}
const OFP_MAP_A320 = ofpMapDepuisRegistre('airbus');
const OFP_MAP_A388 = ofpMapDepuisRegistre('a380');

if(typeof module !== 'undefined' && module.exports){
  module.exports = { OFP_MAP_A320, OFP_MAP_A388, OFP_NOTE:OFP_REGISTRE.OFP_NOTE };
}
