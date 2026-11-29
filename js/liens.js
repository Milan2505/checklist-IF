/* ============================================================
   ONGLET LIENS · APERCU INTEGRE ET BOUTON AGRANDIR
   Une carte par lien (data/liens.js) : nom, domaine, Agrandir, et
   Deplier/Replier pour l'apercu. L'apercu est un cadre du site quand le
   site l'autorise, sinon un bloc qui renvoie vers Agrandir.
   Construit une seule fois, a la premiere ouverture de l'onglet. Un
   cadre ne se charge qu'au premier depliage de sa carte : jamais quatre
   sites lourds en parallele.
   Aucune donnee du vol n'est envoyee aux sites. Jamais lu par le
   parseur : ne touche ni au badge, ni au dossier, ni a la feuille.
   Depend de : data/liens.js, dom.js, render.js (esc).
============================================================ */
/* etat plie/deplie par lien ; sans etat garde, seul le premier lien est
   deplie. Stockage local du navigateur uniquement : une preference
   d'affichage, pas une donnee du vol. */
const LIENS_KEY = 'if-checklist-liens-v1';
let liensConstruit = false;

function liensEtat(){
  try{
    const o = JSON.parse(window.localStorage.getItem(LIENS_KEY) || '{}');
    return o && typeof o === 'object' ? o : {};
  }catch(e){ return {}; }
}
function liensGarder(id, ouvert){
  try{
    const o = liensEtat();
    o[id] = ouvert;
    window.localStorage.setItem(LIENS_KEY, JSON.stringify(o));
  }catch(e){ /* stockage indisponible : l'etat vaut pour cette session */ }
}
function lienOuvertParDefaut(i){ return i === 0; }

/* ------------------------------------------------------------
   AGRANDIR : une fenetre du navigateur, pas un onglet de plus.
   Avec « noopener » dans les options, window.open rend toujours null :
   on ne saurait plus si la fenetre a ete bloquee, et le repli ouvrirait
   un second onglet a chaque clic. La fenetre s'ouvre donc vide, perd
   son lien vers la page (opener = null), puis charge le site. Bloquee :
   repli sur un nouvel onglet.
------------------------------------------------------------ */
function liensAgrandir(url){
  let w = null;
  try{ w = window.open('', '_blank', 'popup,width=1400,height=900'); }catch(e){ w = null; }
  if(w){
    try{ w.opener = null; }catch(e){}
    w.location.href = url;
    return 'fenetre';
  }
  window.open(url, '_blank', 'noopener');
  return 'onglet';
}

function liensCorps(l){
  if(!l.apercu)
    return '<div class="lien-refus"><p>Ce site n\'autorise pas l\'affichage intégré. Ouvre-le dans une fenêtre.</p>'+
      '<button type="button" class="btn lien-vif" data-lien="agrandir">Agrandir</button></div>';
  /* le cadre lui-meme se cree au premier depliage (liensCharger) */
  return '<div class="lien-cadre-place"></div>'+
    '<p class="lien-note">Si le site te montre déconnecté ici, utilise Agrandir : la session est bien ouverte dans la fenêtre.</p>';
}

/* pas d'attribut sandbox : il casserait les connexions */
function liensCharger(carte, l){
  const place = carte.querySelector('.lien-cadre-place');
  if(!place || place.firstChild) return;
  const f = document.createElement('iframe');
  f.className = 'lien-cadre';
  f.title = 'Aperçu '+l.nom;
  f.setAttribute('loading', 'lazy');
  f.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
  f.setAttribute('allow', 'clipboard-write; fullscreen');
  f.src = l.url;
  place.appendChild(f);
}

function liensMontrer(carte, l, ouvert){
  const corps = carte.querySelector('.lien-corps');
  const b = carte.querySelector('[data-lien="plier"]');
  corps.hidden = !ouvert;
  b.textContent = ouvert ? 'Replier' : 'Déplier';
  b.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
  carte.classList.toggle('ouvert', ouvert);
  if(ouvert && l.apercu) liensCharger(carte, l);
}

/* a l'ouverture de l'onglet (ui.js) */
function liensOuvert(){
  if(liensConstruit) return;
  liensConstruit = true;
  const etat = liensEtat();
  el.liensListe.innerHTML = LIENS.map(l=>
    '<li class="lien" data-id="'+esc(l.id)+'">'+
      '<div class="lien-tete">'+
        '<div class="lien-nom"><b>'+esc(l.nom)+'</b><span>'+esc(l.domaine)+'</span></div>'+
        '<button type="button" class="btn" data-lien="agrandir">Agrandir</button>'+
        '<button type="button" class="btn ghost" data-lien="plier" aria-controls="lien-corps-'+esc(l.id)+'"></button>'+
      '</div>'+
      '<div class="lien-corps" id="lien-corps-'+esc(l.id)+'">'+liensCorps(l)+'</div>'+
    '</li>').join('');
  LIENS.forEach((l, i)=>{
    const carte = el.liensListe.querySelector('[data-id="'+l.id+'"]');
    liensMontrer(carte, l, typeof etat[l.id] === 'boolean' ? etat[l.id] : lienOuvertParDefaut(i));
  });
}

el.liensListe.addEventListener('click', e=>{
  const b = e.target && e.target.closest ? e.target.closest('[data-lien]') : null;
  if(!b) return;
  const carte = b.closest('.lien');
  const l = LIENS.find(x=> x.id === carte.getAttribute('data-id'));
  if(!l) return;
  if(b.getAttribute('data-lien') === 'agrandir'){ liensAgrandir(l.url); return; }
  const ouvert = carte.querySelector('.lien-corps').hidden;
  liensMontrer(carte, l, ouvert);
  liensGarder(l.id, ouvert);
});
