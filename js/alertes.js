/* ============================================================
   MOTEUR DE CONTROLES ET ONGLET ALERTES (lot B, 29/11/2026)
   Applique les regles de data/controles.js a l'etat de la page : cases
   de Valeurs du vol (avec leur source : REV, OFP, manuel, vide), lignes
   FMS du type du vol, feuille REV et OFP. Recalcule a chaque changement
   de case, chargement de feuille ou import OFP (refreshValues).
   Partie pure (contexte, controles) chargeable par Node ; la partie
   navigateur ne s'execute que si la page est la.
   Depend de : data/registre_champs.js, data/fms_types.js,
   data/controles.js, ofp.js (ofpDerive, ofpValeurs, ofpLignes, ofpTable,
   ofpCle) ; dans la page, state.js, dom.js, render.js (esc, normType),
   fms.js (saisieFms), ui.js (ONGLETS, activerOnglet, toast).
============================================================ */
const CTRL = typeof CONTROLES !== 'undefined'
  ? { CONTROLES:CONTROLES, champ:champ, champsOnglet:champsOnglet, champsFms:champsFms, FMS_TYPES:FMS_TYPES,
      fmsFamille:fmsFamille, ofpDerive:ofpDerive, ofpValeurs:ofpValeurs, ofpLignes:ofpLignes, ofpTable:ofpTable,
      ofpCle:ofpCle, masseVideType:masseVideType }
  : Object.assign({}, require('./data/controles.js'), require('./data/registre_champs.js'),
                  require('./data/fms_types.js'), require('./ofp.js'), require('./data/masses_vide.js'));
const CTRL_ORDRE = { bloquant:0, avertissement:1, info:2 };
const ctrlBrin = x=> String(x == null ? '' : x).trim();
const ctrlType = x=> ctrlBrin(x).toUpperCase().replace(/[^A-Z0-9]/g, '');

/* ------------------------------------------------------------
   CONTEXTE. p : { values, auto, ofpVals, rev (valeurs lues dans la
   feuille), ofp (OFP normalise), fmsFeuille (lignes de la section SAISIE
   FMS du type dans la feuille, ou null), fmsRetablis (lignes FMS ou le
   pilote a retabli la feuille, ofp.js), feuille (une feuille est
   chargee), formatFeuille ('rev39' | 'complete'), nonReconnues,
   sectionsAbsentes, maintenant (Date) }
------------------------------------------------------------ */
function controleContexte(p){
  const values = p.values || {}, auto = p.auto || {}, ofpVals = p.ofpVals || {};
  const n = p.ofp || null;
  const d = n ? CTRL.ofpDerive(n) : null;
  const vals = d ? CTRL.ofpValeurs(d) : {};
  const typeOfp = n && n.type ? ctrlType(n.type) : '', typeF = ctrlType(values.type);
  const type = typeOfp || typeF, famille = CTRL.fmsFamille(type);
  const champsValeurs = CTRL.champsOnglet('valeurs');
  const source = id=>{
    if(!ctrlBrin(values[id])) return 'vide';
    if(ofpVals[id]) return 'OFP';
    if(auto[id]) return 'REV';
    return 'manuel';
  };
  /* valeurs des cases : nombre pour une case entiere ou un niveau, chaine
     sinon, null si vide ou illisible comme nombre */
  const v = {};
  champsValeurs.forEach(e=>{
    const s = ctrlBrin(values[e.id]);
    if(!s){ v[e.id] = null; return; }
    if(e.type === 'entier' || e.type === 'fl') v[e.id] = /^-?\d+$/.test(s) ? Number(s) : null;
    else v[e.id] = s;
  });
  /* lignes FMS du type : celles de l'OFP s'il est de ce type, sinon celles
     de la section de la feuille. Avec l'OFP, la valeur affichee par
     l'onglet (v61) et sa source : OFP, ou REV la ou la feuille est gardee */
  let fms = [], onglet = '';
  if(famille){
    onglet = CTRL.FMS_TYPES[famille].onglet;
    let rows = null, src = '';
    if(n && CTRL.ofpTable(n.type) === CTRL.FMS_TYPES[famille].table){
      const L = CTRL.ofpLignes(n, { values:values, sheet:p.fmsFeuille || null, retablis:p.fmsRetablis || {} });
      if(L){ rows = L.rows.map(r=>({ page:r.page, champ:r.champ, cell:r.cell, src:r.src })); src = 'OFP'; }
    }else if(p.fmsFeuille){
      rows = p.fmsFeuille.map(r=>({ page:r.page, champ:r.champ, cell:r.saisie })); src = 'REV';
    }
    if(rows){
      const par = new Map(rows.map(r=> [CTRL.ofpCle(r.page, r.champ), r]));
      fms = CTRL.champsFms(famille).map(e=>{
        const r = par.get(CTRL.ofpCle(e.section, e.libelle));
        const cell = r ? r.cell : null;
        return { id:e.id, page:e.section, champ:e.libelle, cell:cell,
                 obligatoire:e.obligatoire.indexOf(famille) >= 0,
                 source: cell && cell !== 'NIL' ? (r.src || src) : 'vide' };
      });
    }
  }
  return {
    values:values, auto:auto, ofpVals:ofpVals, rev:p.rev || {}, ofp:n, vals:vals, v:v,
    releves: d ? d.releves : [],
    type:type, typeOfp:typeOfp, typeFeuille:typeF, famille:famille, onglet:onglet, fms:fms,
    sectionFms:!!p.fmsFeuille, feuille:!!p.feuille, vol:!!p.feuille || !!n,
    /* REV 39 · format de la feuille ('rev39' : pas de section SAISIE FMS
       attendue) et masse a vide IF du registre du §9 pour le type */
    formatFeuille:p.formatFeuille || 'complete',
    masseVide: type ? CTRL.masseVideType(type) : null,
    nonReconnues:p.nonReconnues || [], sectionsAbsentes:p.sectionsAbsentes || [],
    maintenant:p.maintenant || new Date(), champsValeurs:champsValeurs, source:source
  };
}

/* une case citee par une alerte : valeur, source, valeur et chemin OFP */
function ctrlCase(ctx, id){
  const e = CTRL.champ(id);
  const l = ctx.fms.find(x=> x.id === id);
  if(l) return { id:id, libelle:l.page+' · '+l.champ, valeur:l.cell || '', source:l.source };
  return { id:id, libelle:e ? e.libelle : id, valeur:ctrlBrin(ctx.values[id]), source:ctx.source(id),
           ofp: ctx.vals[id] === undefined ? null : ctx.vals[id],
           chemin: e && e.sources.ofpChemin ? e.sources.ofpChemin : null };
}

/* toutes les regles : liste d'alertes, les bloquantes d'abord */
function controler(ctx){
  const out = [];
  CTRL.CONTROLES.forEach(r=>{
    let liste = [];
    try{
      if(r.alertes) liste = r.alertes(ctx);
      else if((!r.si || r.si(ctx, ctx.v)) && r.test(ctx.v, ctx))
        liste = [{ message:r.message(ctx.v, ctx), champs:r.champs || [] }];
    }catch(err){
      liste = [{ message:'Règle '+r.id+' en erreur : '+err.message, champs:[], gravite:'info' }];
    }
    liste.forEach(a=> out.push({
      regle:r.id, gravite:a.gravite || r.gravite, message:a.message, lignes:a.lignes || [],
      champs:(a.champs || []).map(id=> ctrlCase(ctx, id))
    }));
  });
  return out.sort((a, b)=> CTRL_ORDRE[a.gravite] - CTRL_ORDRE[b.gravite]);
}
function ctrlCompte(alertes){
  const c = { bloquant:0, avertissement:0, info:0 };
  alertes.forEach(a=> c[a.gravite]++);
  return c;
}

if(typeof module !== 'undefined' && module.exports){
  module.exports = { controleContexte, controler, ctrlCompte };
}

/* ============================================================
   DANS LA PAGE
============================================================ */
let alertesCourantes = [];
let alertesContexte = null;

function contexteCourant(){
  const t = fmsTypeVol(), fam = fmsFamille(t.type);
  const s = fam && state.sheet ? saisieFms(state.sheet, fmsSectionMotif(fam)) : null;
  return controleContexte({
    values:state.values, auto:state.auto, ofpVals:state.ofpVals, rev:state.sheet ? revValeurs : {},
    ofp:state.ofp, fmsFeuille: s ? s.rows : null, fmsRetablis:state.fmsRetablis || {}, feuille:!!state.sheet,
    formatFeuille:state.sheet ? (state.formatFeuille || 'complete') : 'complete',
    nonReconnues:state.sheet ? (state.nonReconnues || []) : [],
    sectionsAbsentes:state.sheet ? (state.sectionsAbsentes || []) : [],
    maintenant:new Date()
  });
}

const AL_NOM = { bloquant:'Bloquant', avertissement:'Avertissement', info:'Info' };
function alertesHtml(alertes){
  if(!alertes.length) return '<div class="empty-state">Aucune alerte.</div>';
  return alertes.map(a=>
    '<div class="al al-'+a.gravite+'">'+
      '<div class="al-tete"><span class="al-grav">'+AL_NOM[a.gravite]+'</span>'+
      '<span class="al-msg">'+esc(a.message)+'</span></div>'+
      (a.champs.length ? '<ul class="al-cases">'+a.champs.map(c=>
        '<li><span class="al-lib">'+esc(c.libelle)+'</span> '+
        (c.valeur ? '<span class="al-val">'+esc(c.valeur)+'</span> ' : '')+
        '<span class="al-src">'+esc(c.source)+'</span>'+
        '<button type="button" class="al-aller" data-aller="'+esc(c.id)+'">Aller à la case</button></li>').join('')+'</ul>' : '')+
      (a.lignes.length ? '<ul class="al-lignes">'+a.lignes.map(l=> '<li>'+esc(l)+'</li>').join('')+'</ul>' : '')+
    '</div>').join('');
}

/* compteur de l'onglet et liste ; appele par refreshValues (render.js) */
function paintAlertes(){
  alertesContexte = contexteCourant();
  alertesCourantes = controler(alertesContexte);
  const c = ctrlCompte(alertesCourantes), n = alertesCourantes.length;
  el.btnAlertes.textContent = 'Alertes'+(n ? ' · '+n : '');
  el.btnAlertes.classList.toggle('al-rouge', c.bloquant > 0);
  el.btnAlertes.classList.toggle('al-ambre', !c.bloquant && n > 0);
  el.btnAlertes.title = c.bloquant+' bloquante(s), '+c.avertissement+' avertissement(s), '+c.info+' info(s)';
  el.alertesBody.innerHTML = alertesHtml(alertesCourantes);
}
function alertesOuvert(){ paintAlertes(); }

/* « Aller à la case » : ouvre l'onglet de la case et la met en surbrillance */
function allerALaCase(id){
  const e = champ(id);
  if(!e) return;
  let btn, trouver;
  if(e.onglet === 'valeurs'){
    btn = el.btnValues;
    trouver = ()=>{ const i = document.getElementById('f-'+id); return i ? i.parentElement : null; };
  }else{
    const air = e.fms.indexOf('airbus') >= 0;
    btn = air ? el.btnFmsAirbus : el.btnFms;
    const cont = air ? el.fmsAirbusVol : el.fmsVol, cle = ofpCle(e.section, e.libelle);
    trouver = ()=> Array.from(cont.querySelectorAll('dt[data-cle]')).find(d=> d.getAttribute('data-cle') === cle) || null;
  }
  const o = ONGLETS.find(x=> x.btn === btn);
  if(o) activerOnglet(o);
  const cible = trouver();
  if(!cible){ toast('Case absente de l\'onglet (FMS d\'un autre type ?)'); return; }
  cible.scrollIntoView({ block:'center' });
  cible.classList.remove('flash'); void cible.offsetWidth; cible.classList.add('flash');
  const inp = cible.querySelector && cible.querySelector('input');
  if(inp) inp.focus({ preventScroll:true });
}

if(typeof document !== 'undefined' && typeof el !== 'undefined' && el.alertesBody){
  el.alertesBody.addEventListener('click', e=>{
    const b = e.target && e.target.closest ? e.target.closest('[data-aller]') : null;
    if(b) allerALaCase(b.getAttribute('data-aller'));
  });
}
