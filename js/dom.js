/* ============================================================
   ELEMENTS DE LA PAGE
   Definit el : tous les noeuds du document, resolus une seule fois.
   Ce fichier doit etre charge apres le HTML et avant tout le reste.
============================================================ */
/* ============================================================
   ELEMENTS
============================================================ */
const el = {
  revTag:   document.getElementById('revTag'),
  versionTag: document.getElementById('versionTag'),   /* « v60 » : VERSION (main.js) */
  toastEl:  document.getElementById('toast'),
  valGrid:  document.getElementById('valGrid'),
  valuesSheet: document.getElementById('valuesSheet'),
  alert:    document.getElementById('alert'),
  btnValues:document.getElementById('btnValues'),
  /* onglet A380-800 FMS (fms.js) */
  btnFms:   document.getElementById('btnFms'),
  fmsSheet: document.getElementById('fmsSheet'),
  fmsBody:  document.getElementById('fmsBody'),
  fmsVol:   document.getElementById('fmsVol'),
  /* onglet FMS Airbus (fmsairbus.js) : tutoriel en captures, statique */
  btnFmsAirbus:  document.getElementById('btnFmsAirbus'),
  fmsAirbusSheet:document.getElementById('fmsAirbusSheet'),
  fmsAirbusBody: document.getElementById('fmsAirbusBody'),
  fmsAirbusVol:  document.getElementById('fmsAirbusVol'),
  /* onglet Derniere REV (rev.js) */
  btnRev:   document.getElementById('btnRev'),
  revSheet: document.getElementById('revSheet'),
  revTitle: document.getElementById('revTitle'),
  revInfo:  document.getElementById('revInfo'),
  revCopy:  document.getElementById('revCopy'),
  revDl:    document.getElementById('revDl'),
  revBody:  document.getElementById('revBody'),
  /* onglet Liens (liens.js) : cartes construites a la premiere ouverture */
  btnLiens:  document.getElementById('btnLiens'),
  liensSheet:document.getElementById('liensSheet'),
  liensListe:document.getElementById('liensListe'),
  /* onglet Alertes (alertes.js) */
  btnAlertes:  document.getElementById('btnAlertes'),
  alertesSheet:document.getElementById('alertesSheet'),
  alertesBody: document.getElementById('alertesBody'),
  diagZone:    document.getElementById('diagZone'),   /* repli du presse-papiers (diagnostic.js) */
  btnLoad:  document.getElementById('btnLoad'),
  btnOfp:   document.getElementById('btnOfp'),   /* Importer l'OFP (ofp.js) */
  ofpBilan: document.getElementById('ofpBilan'), /* bilan du remplissage de Valeurs du vol */
  ofpRaccourci: document.getElementById('ofpRaccourci'), /* « Mettre à jour avec l'OFP » */
  btnOfpReste:  document.getElementById('btnOfpReste'),
  ofpPilote:    document.getElementById('ofpPilote'),    /* « Pilot ID 1312837 · modifier » */
  ofpPiloteId:  document.getElementById('ofpPiloteId'),
  btnPilote:    document.getElementById('btnPilote'),
  btnReset: document.getElementById('btnReset'),
  file:     document.getElementById('file'),
  /* blocs aeroport et panneau d'identite (ports.js) */
  ports:    document.getElementById('ports'),
  portDep:  document.getElementById('portDep'),
  portArr:  document.getElementById('portArr'),
  depIcao:  document.getElementById('depIcao'),
  arrIcao:  document.getElementById('arrIcao'),
  depRwy:   document.getElementById('depRwy'),
  arrRwy:   document.getElementById('arrRwy'),
  portPop:  document.getElementById('portPop'),
  portTitle:document.getElementById('portTitle'),
  portList: document.getElementById('portList'),
  portClose:document.getElementById('portClose'),
  portBack: document.getElementById('portBack')
};
