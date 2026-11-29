/* ============================================================
   ONGLET LIENS · DONNEES
   Un lien par carte, dans l'ordre d'affichage. Rendu par js/liens.js.
   apercu : le site accepte-t-il d'etre affiche dans un cadre de la page ?
   Mesure dans Chrome le 29/11/2026, voir rapport_REV33.md :
     Flightradar24     refuse  (X-Frame-Options: sameorigin)
     SimBrief Dispatch accepte (aucun refus ; dans une fenetre Chrome,
                       le cadre atteint la page de connexion ; seul le
                       mode headless restait sur l'ecran de chargement)
     Waypoint Live     refuse  (CSP frame-ancestors 'self')
     Claude            refuse  (X-Frame-Options: sameorigin)
   Un refus ne se contourne pas (ni proxy, ni service tiers) : la carte
   propose alors Agrandir, une fenetre du navigateur.
============================================================ */
const LIENS = [
  { id:'fr24',     nom:'Flightradar24',     domaine:'flightradar24.com',
    url:'https://www.flightradar24.com/',     apercu:false },
  { id:'simbrief', nom:'SimBrief Dispatch', domaine:'dispatch.simbrief.com',
    url:'https://dispatch.simbrief.com/home', apercu:true },
  { id:'waypoint', nom:'Waypoint Live',     domaine:'waypoint-live.app',
    url:'https://waypoint-live.app/',         apercu:false },
  { id:'claude',   nom:'Claude',            domaine:'claude.ai · nouvelle conversation',
    url:'https://claude.ai/new',              apercu:false }
];
