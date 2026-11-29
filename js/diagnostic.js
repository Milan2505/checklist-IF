/* ============================================================
   DIAGNOSTIC A COPIER (lot C, 29/11/2026)
   Un bloc Markdown a coller tel quel a Claude : page, vol, feuille, OFP,
   alertes, lignes non reconnues, cases obligatoires vides, erreurs
   JavaScript, dernieres actions, chemins OFP cites par les alertes.
   Premier script charge : il capte aussi les erreurs des suivants.
   Rien n'est garde dans le stockage du navigateur : erreurs et actions
   vivent en memoire, le temps de la session.
   Jamais de donnees personnelles au-dela du Pilot ID et de l'indicatif ;
   les valeurs de cases n'y figurent que dans les alertes ; de l'OFP, les
   chemins cites par les alertes, et les dix « Repères OFP » fixes
   (OFP_REPERES, ofp.js : distance, carburant, masses, CI, niveau,
   pistes), a leur valeur brute du JSON.
   Partie pure (diagnosticTexte, diagTicket) chargeable par Node.
============================================================ */
const DIAG_ERREURS_MAX = 20, DIAG_ACTIONS_MAX = 10, DIAG_TICKET_MAX = 6000;
const DIAG_DEPOT = 'https://github.com/Milan2505/checklist-IF/issues/new';
const diagErreurs = [], diagActions = [];
const diagHeure = (d, sec)=> d.toISOString().slice(11, sec ? 19 : 16);

/* ------------------------------------------------------------
   BLOC MARKDOWN. d : { version, maintenant, navigateur,
   vol:{ indicatif, orig, dest, type, fms }, feuille:{ rev, heure, nonReconnues }
   ou null, ofp:{ heure, genere, airac, pilote, reperes (diagReperes) } ou null, alertes (moteur
   de controles), nonReconnues, obligatoires:{ onglet, ids }, erreurs,
   actions }
------------------------------------------------------------ */
function diagnosticTexte(d){
  const L = [], liste = (t, a)=>{ L.push('### '+t); if(a.length) a.forEach(x=> L.push('- '+x)); else L.push('- aucune'); };
  const pl = (n, s, p)=> n+' '+(n > 1 ? p : s);
  const m = d.maintenant;
  L.push('## Diagnostic checklist-IF');
  L.push('- Page : v'+d.version+', '+m.toISOString().slice(0, 10)+' '+diagHeure(m)+' UTC'+(d.navigateur ? ', '+d.navigateur : ''));
  const v = d.vol || {};
  L.push('- Vol : '+([v.indicatif, v.orig && v.dest ? v.orig+'→'+v.dest : '', v.type, v.fms].filter(Boolean).join(', ') || 'aucun'));
  L.push('- Feuille REV : '+(d.feuille ? d.feuille.rev+', chargée '+(d.feuille.heure || 'avant le rechargement')+', '+
    pl(d.feuille.nonReconnues, 'ligne non reconnue', 'lignes non reconnues') : 'aucune'));
  L.push('- OFP : '+(d.ofp ? 'importé '+(d.ofp.heure || 'avant le rechargement')+
    (d.ofp.genere ? ', généré '+d.ofp.genere : '')+(d.ofp.airac ? ', AIRAC '+d.ofp.airac : '')+
    (d.ofp.pilote ? ', Pilot ID '+d.ofp.pilote : '') : 'aucun'));
  const c = { bloquant:0, avertissement:0, info:0 };
  d.alertes.forEach(a=> c[a.gravite]++);
  liste('Alertes ('+pl(c.bloquant, 'bloquante', 'bloquantes')+', '+pl(c.avertissement, 'avertissement', 'avertissements')+', '+
    pl(c.info, 'info', 'infos')+')',
    d.alertes.map(a=> '['+a.gravite.toUpperCase()+'] '+a.regle+' : '+a.message+
      (a.champs.length ? ' ('+a.champs.map(x=> x.id+'='+(x.valeur || '')+' '+x.source).join(', ')+')' : '')));
  liste('Lignes de la feuille non reconnues', d.nonReconnues.map(l=> 'l.'+l.ligne+(l.section ? ' (section '+l.section+')' : '')+' : « '+l.texte+' »'));
  liste('Cases obligatoires vides ('+(d.obligatoires.onglet || 'aucun FMS')+')', d.obligatoires.ids.length ? [d.obligatoires.ids.join(', ')] : []);
  liste('Erreurs JavaScript capturées', d.erreurs.map(e=> e.heure+' '+e.message+(e.source ? ' ('+e.source+')' : '')));
  liste('Dernières actions', d.actions.map(a=> a.heure+' '+a.texte));
  /* de l'OFP, les seuls chemins que citent les alertes */
  const chemins = [], vus = new Set();
  d.alertes.forEach(a=> a.champs.forEach(x=>{
    if(!x.chemin || x.ofp === null || x.ofp === undefined) return;
    const t = x.chemin+' = "'+x.ofp+'"';
    if(!vus.has(t)){ vus.add(t); chemins.push(t); }
  }));
  liste('Extrait OFP (chemins utilisés par les alertes)', chemins);
  /* toujours la, des qu'un OFP est importe : dix lignes fixes */
  if(d.ofp) liste('Repères OFP', d.ofp.reperes || []);
  return L.join('\n')+'\n';
}

/* lignes de « Repères OFP » : n, l'OFP normalise ; chemins, OFP_REPERES
   (ofp.js). Valeur brute du JSON, ecrite en JSON : "473" pour une
   chaine, 46 pour un nombre, {} pour un objet vide. Un OFP garde avant
   la v58 n'a pas ses reperes : il faut le reimporter. */
function diagReperes(n, chemins){
  return chemins.map(c=>{
    if(!n || !n.reperes || typeof n.reperes !== 'object') return c+' : non gardé (OFP importé avant la v58, à réimporter)';
    if(!Object.prototype.hasOwnProperty.call(n.reperes, c)) return c+' : absent du JSON';
    const s = JSON.stringify(n.reperes[c]);
    return c+' = '+(s.length > 80 ? s.slice(0, 80)+'…' : s);
  });
}

/* ticket GitHub : le meme bloc, tronque a 6 000 caracteres */
function diagTicket(texte, titre){
  let corps = texte;
  if(corps.length > DIAG_TICKET_MAX)
    corps = corps.slice(0, DIAG_TICKET_MAX)+'\n\n(tronqué : diagnostic complet copié dans le presse-papiers)';
  return DIAG_DEPOT+'?title='+encodeURIComponent(titre)+'&body='+encodeURIComponent(corps);
}

/* « Chrome 142 / Windows » */
function diagNavigateur(ua){
  ua = String(ua || '');
  const n = ua.match(/Edg\/(\d+)/) ? 'Edge '+ua.match(/Edg\/(\d+)/)[1]
    : ua.match(/Firefox\/(\d+)/) ? 'Firefox '+ua.match(/Firefox\/(\d+)/)[1]
    : ua.match(/Chrome\/(\d+)/) ? 'Chrome '+ua.match(/Chrome\/(\d+)/)[1]
    : ua.match(/Version\/(\d+).*Safari/) ? 'Safari '+ua.match(/Version\/(\d+).*Safari/)[1] : 'navigateur inconnu';
  const s = /iPad/.test(ua) ? 'iPad' : /iPhone/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android'
    : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '';
  return n+(s ? ' / '+s : '');
}

/* journal : la derniere action identique n'est pas repetee (une case
   modifiee lettre a lettre compte une fois) */
function diagAction(texte, quand){
  const h = diagHeure(quand || new Date());
  const der = diagActions[diagActions.length - 1];
  if(der && der.texte === texte){ der.heure = h; return; }
  diagActions.push({ heure:h, texte:texte });
  while(diagActions.length > DIAG_ACTIONS_MAX) diagActions.shift();
}
function diagErreur(message, source, quand){
  diagErreurs.push({ heure:diagHeure(quand || new Date(), true), message:String(message), source:source || '' });
  while(diagErreurs.length > DIAG_ERREURS_MAX) diagErreurs.shift();
}

if(typeof module !== 'undefined' && module.exports){
  module.exports = { diagnosticTexte, diagReperes, diagTicket, diagNavigateur, diagAction, diagErreur, diagActions, diagErreurs,
                     DIAG_TICKET_MAX };
}

/* ============================================================
   DANS LA PAGE
============================================================ */
/* capture des erreurs JavaScript, des le premier script */
if(typeof window !== 'undefined' && typeof document !== 'undefined'){
  window.addEventListener('error', e=>{
    /* chemin relatif a la page, sans origine ni jeton de cache */
    const f = e.filename ? e.filename.replace(/^[a-z]+:\/\/[^/]+\//i, '').replace(/[?#].*$/, '') : '';
    /* Chrome ecrit deja « Uncaught TypeError: ... » : le nom n'est ajoute que s'il manque */
    const nom = e.error && e.error.name ? e.error.name : '';
    const msg = String(e.message || (e.error && e.error.message) || 'erreur');
    diagErreur(nom && msg.indexOf(nom) < 0 ? nom+': '+msg : msg, f ? f+':'+e.lineno : '');
  });
  window.addEventListener('unhandledrejection', e=>{
    const r = e.reason;
    diagErreur('Promesse rejetée : '+(r && r.message ? (r.name ? r.name+': ' : '')+r.message : String(r)), '');
  });
}

let diagFeuilleHeure = null, diagOfpHeure = null, diagPilote = null;

/* les donnees du bloc, lues dans l'etat de la page */
function diagDonnees(){
  const maintenant = new Date();
  const ctx = typeof alertesContexte !== 'undefined' && alertesContexte ? alertesContexte : contexteCourant();
  const al = controler(ctx);
  const n = state.ofp, val = state.values;
  const route = String(val.route || '').split(/→|->|>/).map(x=> x.trim());
  const obl = al.filter(a=> /^obligatoire_vide/.test(a.regle));
  return {
    version:VERSION, maintenant:maintenant, navigateur:diagNavigateur(navigator.userAgent),
    vol:{ indicatif:(n && n.callsign) || val.callsign || '', orig:(n && n.orig) || route[0] || '',
          dest:(n && n.dest) || route[1] || '', type:ctx.type,
          fms: ctx.famille ? FMS_TYPES[ctx.famille].onglet : (ctx.type ? 'FMS non géré' : '') },
    feuille: state.sheet ? { rev:state.sheetRev || 'REV ?', heure:diagFeuilleHeure,
                             nonReconnues:(state.nonReconnues || []).length } : null,
    ofp: n ? { heure:diagOfpHeure, genere:n.genere ? String(n.genere).slice(11, 16)+' UTC' : '',
               airac:n.airac, pilote:diagPilote || String(val.pilotid || '').trim(),
               reperes:diagReperes(n, OFP_REPERES) } : null,
    alertes:al, nonReconnues:state.sheet ? (state.nonReconnues || []) : [],
    obligatoires:{ onglet:ctx.onglet || (ctx.vol ? 'Valeurs du vol' : ''),
                   ids:[].concat.apply([], obl.map(a=> a.champs.map(c=> c.id))) },
    erreurs:diagErreurs.slice(), actions:diagActions.slice()
  };
}
function diagTexte(){ return diagnosticTexte(diagDonnees()); }

/* presse-papiers ; refus : le bloc s'ouvre selectionne dans l'onglet Alertes */
async function diagCopier(){
  const t = diagTexte();
  try{
    await navigator.clipboard.writeText(t);
    toast('Diagnostic copié : à coller tel quel à Claude');
    return true;
  }catch(e){}
  const o = ONGLETS.find(x=> x.btn === el.btnAlertes);
  if(o) activerOnglet(o);
  el.diagZone.value = t;
  el.diagZone.hidden = false;
  el.diagZone.focus();
  el.diagZone.select();
  toast('Presse-papiers refusé : bloc sélectionné, copier avec Ctrl+C');
  return false;
}
function diagOuvrirTicket(lien){
  const t = diagTexte(), d = diagDonnees();
  diagCopier();
  lien.href = diagTicket(t, 'Diagnostic checklist-IF · '+([d.vol.indicatif, d.vol.type].filter(Boolean).join(' ') || 'sans vol')+
    ' · '+d.maintenant.toISOString().slice(0, 16).replace('T', ' ')+' UTC');
}

/* boutons : appele par main.js, une fois el et ONGLETS en place */
function diagBrancher(){
  document.addEventListener('click', e=>{
    const b = e.target && e.target.closest ? e.target.closest('[data-diag]') : null;
    if(!b) return;
    if(b.getAttribute('data-diag') === 'ticket') diagOuvrirTicket(b);
    else diagCopier();
  });
}
