/* ============================================================
   DEMARRAGE
   Charge le briefing publie a cote de la page, puis monte l'interface.
   Doit etre le dernier script charge.
============================================================ */
/* ============================================================
   DEMARRAGE
============================================================ */
/* le briefing publie a cote de la page se charge seul, sans rien toucher */
async function tryFetch(nom){
  try{
    const r = await fetch(nom, {cache:'no-store'});
    if(!r.ok) return null;
    const txt = await r.text();
    return /BRIEFING/i.test(txt) ? txt : null;
  }catch(e){ return null; }   /* page ouverte hors serveur : le bouton reste la */
}
async function autoLoad(){
  /* Noms canoniques, sans numero de revision : la revision se lit DANS le
     document (le badge l'affiche), pas dans le nom du fichier. Un seul nom
     stable evite de sonder une dizaine de variantes a chaque ouverture. */
  if(!state.doc){
    const t = await tryFetch('./briefing.md');
    if(t) announceDoc(applyDoc(t));
  }
  if(!state.sheet){
    const t = await tryFetch('./feuille.md');
    if(t) announceDoc(applyDoc(t));
  }
}

/* version de la page : egale au jeton de cache ?v=NN de index.html (diagnostic.js) ;
   la pastille « v60 » du bandeau la lit, elle suit donc chaque increment du jeton */
const VERSION = '60';

(async function(){
  el.versionTag.textContent = 'v'+VERSION;   /* pastille grise, a droite du bandeau */
  diagBrancher();           /* boutons Copier le diagnostic et ticket GitHub */
  await load();
  paintBadge();
  buildValues();
  paintPorts();
  paintFms();
  ofpPaintValeurs();        /* OFP garde en memoire : badges et bilan */
  paintAlertes();           /* onglet ALERTES (alertes.js) */
  ofpPaintPilote();         /* « Pilot ID 1312837 · modifier » (ofp.js) */
  validateSheet();          /* la feuille restaurée du stockage se revalide */
  ofpTemps2Enregistre();    /* vol enregistré avant la v56 : une fusion sur l'OFP (ofp.js) */
  await autoLoad();
})();
