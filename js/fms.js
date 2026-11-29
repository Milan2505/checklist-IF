/* ============================================================
   ONGLET FMS A380 / A350 (ex A380-800 FMS) · REV 33
   En tete, les valeurs FMS de la feuille chargee ; dessous, repliee,
   page_A380-800_FMS.md en lecture. Visible quel que soit le type du vol.
   Porte aussi le choix de l'onglet FMS selon le type (data/fms_types.js).
   Depend de : data/fms_types.js, state.js, dom.js, render.js (esc,
   normType), refs.js (md2html), ofp.js (ofpPourOnglet, ofpCle, ofpPiedHtml).
============================================================ */
/* ------------------------------------------------------------
   REV 33 · L'ONGLET EST VISIBLE EN PERMANENCE
   Il n'etait affiche que quand `Type` valait A388 ; il l'est desormais
   pour tous les types, et meme sans feuille chargee. Aucune cle au registre.

   Le fichier n'est PAS lu par le parseur. Il ne passe ni par applyDoc ni
   par extractValues : il ne remplit aucune case, ne leve aucun bandeau et
   ne touche ni au badge, ni au dossier, ni a la feuille. Il est demande au
   serveur au premier affichage, puis garde en memoire pour la session.
------------------------------------------------------------ */
const FMS_FICHIER = './page_A380-800_FMS.md';
let fmsTexte = null;

function fmsActif(){ return true; }

/* appele a chaque changement de valeur (refreshValues) */
function paintFms(){
  const on = fmsActif();
  el.btnFms.hidden = !on;
  if(!on) fermerOnglet(el.btnFms);
  paintFmsOnglets();
  paintFmsVol();
  paintFmsAirbusVol();               /* REV 37 : onglet FMS Airbus (fmsairbus.js) */
}

/* ------------------------------------------------------------
   EN TETE · CE QU'ON TAPE POUR CE VOL
   La feuille du vol porte une section « ## SAISIE FMS A388 » : un tableau
   Page FMS | Champ | Saisie, puis de la prose. Elle est lue ICI, dans le
   texte brut de la feuille, et nulle part ailleurs : ni registre, ni
   FIELDS, ni validation, ni bandeau. Le parseur des cartouches ignore deja
   ce tableau a trois colonnes, sans rien signaler.
------------------------------------------------------------ */
const FMS_SECTION = fmsSectionMotif('a380');   /* A388, A359, A35K (data/fms_types.js) */
let fmsSource;                      /* feuille deja rendue : on ne relit pas a chaque frappe */

function saisieFms(txt, motif){
  motif = motif || FMS_SECTION;
  if(!txt) return null;
  const lignes = txt.split('\n').map(l=> l.replace(/\r$/,''));
  const debut = lignes.findIndex(l=> motif.test(l));
  if(debut < 0) return null;
  let fin = lignes.length;
  for(let k = debut+1; k < lignes.length; k++){
    if(/^#{1,2}\s/.test(lignes[k])){ fin = k; break; }
  }
  const corps = lignes.slice(debut+1, fin);
  const cells = r => r.trim().replace(/^\||\|$/g,'').split('|').map(c=> c.trim());
  const t = corps.findIndex(l=> /^\s*\|/.test(l));
  if(t < 0) return null;
  const rows = [];
  let k = t + 2;                    /* en-tete, puis ligne de separation */
  while(k < corps.length && /^\s*\|/.test(corps[k])){
    const c = cells(corps[k]);
    if(c.length >= 3) rows.push({ page:c[0], champ:c[1], saisie:c[2] });
    k++;
  }
  const apres = corps.slice(k).filter(l=> !/^\s*---+\s*$/.test(l)).join('\n').trim();
  return rows.length ? { rows:rows, apres:apres } : null;
}

/* Trois styles, lus dans la cellule Saisie de CE tableau seulement :
   « contrôle : X » se compare sans se retaper, « vide » se laisse vide,
   tout le reste se tape et reste en evidence. */
const FMS_CONTROLE = /^contrôle\s*:\s*/;
function saisieDd(v, plus){
  const c = plus ? ' '+plus : '';
  if(FMS_CONTROLE.test(v))
    return '<dd class="ctl'+c+'"><span class="fms-tag">contrôle</span>'+esc(v.replace(FMS_CONTROLE,''))+'</dd>';
  if(v === 'vide') return '<dd class="vide'+c+'">laisser vide</dd>';
  return '<dd'+(plus ? ' class="'+plus+'"' : '')+'>'+esc(v)+'</dd>';
}

/* ------------------------------------------------------------
   AVEC UN OFP, UNE VALEUR PAR LIGNE (v61), comme VALEURS DU VOL
   La valeur retenue par ofpLignes (js/ofp.js), dans les trois styles de
   la feuille, avec son badge de source : OFP, ou REV la ou la feuille
   est gardee ; sans badge, le texte du gabarit. Dessous, le badge de
   comparaison : « REV x » gris sous une valeur OFP dont la feuille
   differe (un clic retablit la feuille), « OFP x » sous une valeur REV
   retablie (un clic reprend l'OFP). Clic : ofpClicFms (ofp.js).
------------------------------------------------------------ */
function ligneDd(l){
  const v = String(l.cell), ctl = FMS_CONTROLE.test(v), vide = v === 'vide' || v === 'NIL';
  const cls = ['fms-un', ctl ? 'ctl' : vide ? 'vide' : '', l.src ? 'src-'+l.src.toLowerCase() : '']
    .filter(Boolean).join(' ');
  const tag = [l.src || '', ctl ? 'contrôle' : ''].filter(Boolean).join(' ');
  const txt = v === 'vide' ? 'laisser vide' : ctl ? v.replace(FMS_CONTROLE,'') : v;
  let dessous = '';
  if(l.cmp){
    const rev = l.cmp.src === 'REV', cv = String(l.cmp.v).replace(FMS_CONTROLE,'');
    /* le titre porte la valeur entiere : un texte long de la feuille est coupe dans le badge */
    dessous = '<button type="button" class="fms-cmp'+(rev ? ' cmp-rev' : '')+'" data-cle="'+esc(ofpCle(l.page, l.champ))+'"'+
      ' data-src="'+l.cmp.src+'" title="'+esc((rev ? 'Valeur annoncée par la feuille REV' : 'Valeur calculée par SimBrief')+
      ' (« '+cv+' ») : toucher pour la '+(rev ? 'rétablir' : 'reprendre'))+'">'+esc(l.cmp.src+' '+cv)+'</button>';
  }else if(l.horsGabarit) dessous = '<span class="fms-hors">hors gabarit</span>';
  return '<dd class="'+cls+'"><span class="fms-val">'+(tag ? '<span class="fms-tag">'+tag+'</span>' : '')+esc(txt)+'</span>'+
    dessous+'</dd>';
}

/* REV 34 · nombre de lignes attendu, lu dans la phrase du §15 de la page de
   methode (« 79 lignes »), jamais ecrit ici. Page pas encore chargee, ou
   phrase introuvable : null, et aucun ecart n'est signale faute de reference. */
function fmsAttendu(){
  if(!fmsTexte) return null;
  const l = fmsTexte.split('\n');
  const d = l.findIndex(x=> /^##\s+15\./.test(x));
  if(d < 0) return null;
  for(let k = d+1; k < l.length && !/^#{1,2}\s/.test(l[k]); k++){
    const m = l[k].match(/(\d+)\s+lignes/);
    if(m) return +m[1];
  }
  return null;
}

function compteFms(n, att, ref){
  return '<div class="fms-compte">'+n+' ligne'+(n > 1 ? 's' : '')+
    (att !== null && n !== att ? ' <span class="fms-ecart">attendu : '+att+' ('+ref+')</span>' : '')+
    '</div>';
}

/* REV 37 · rendu commun aux onglets A380-800 FMS et FMS Airbus.
   o : lignes de l'OFP pour cet onglet (ofpLignes), ou rien. */
function htmlSaisie(s, att, ref, o){
  if(o) return htmlSaisieOfp(s, att, ref, o);
  const pages = [], parPage = {};
  s.rows.forEach(r=>{
    if(!parPage[r.page]){ parPage[r.page] = []; pages.push(r.page); }
    parPage[r.page].push(r);
  });
  return '<div class="fms-vol-t">À taper pour ce vol</div>'+
    compteFms(s.rows.length, att, ref)+
    /* fms-pages : les pages du MCDU passent en colonnes sur grand ecran (style.css) */
    '<div class="fms-pages">'+pages.map(p=>
      '<div class="fms-page"><div class="fms-page-t">'+esc(p)+'</div><dl class="fms-lignes">'+
      parPage[p].map(r=> '<dt data-cle="'+esc(ofpCle(r.page, r.champ))+'">'+esc(r.champ)+'</dt>'+saisieDd(r.saisie)).join('')+
      '</dl></div>').join('')+'</div>'+
    (s.apres ? '<div class="md fms-note">'+md2html(s.apres)+'</div>' : '');
}

/* Avec un OFP : l'ordre de la table de correspondance, une valeur par
   ligne (ligneDd), puis les lignes de la feuille hors gabarit, valeur de
   la feuille. Le compte reste celui de la feuille ; sans feuille, celui
   de la table, sans ecart. */
function htmlSaisieOfp(s, att, ref, o){
  const lignes = o.rows.slice(), vues = {};
  o.rows.forEach(r=>{ vues[ofpCle(r.page, r.champ)] = true; });
  if(s) s.rows.forEach(r=>{
    const k = ofpCle(r.page, r.champ);
    if(vues[k] === true){ vues[k] = 1; return; }            /* premiere occurrence : deja dans la table */
    lignes.push({ page:r.page, champ:r.champ, cell:r.saisie, src:'REV', cmp:null, horsGabarit:true });
  });
  const pages = [], parPage = {};
  lignes.forEach(l=>{
    if(!parPage[l.page]){ parPage[l.page] = []; pages.push(l.page); }
    parPage[l.page].push(l);
  });
  return '<div class="fms-vol-t">À taper pour ce vol</div>'+
    (s ? compteFms(s.rows.length, att, ref) : compteFms(o.rows.length, null, ref))+
    '<div class="fms-pages">'+pages.map(p=>
      '<div class="fms-page"><div class="fms-page-t">'+esc(p)+'</div><dl class="fms-lignes avec-ofp">'+
      parPage[p].map(l=> '<dt data-cle="'+esc(ofpCle(l.page, l.champ))+'">'+esc(l.champ)+'</dt>'+ligneDd(l)).join('')+
      '</dl></div>').join('')+'</div>'+
    (s && s.apres ? '<div class="md fms-note">'+md2html(s.apres)+'</div>' : '')+
    ofpPiedHtml(o);
}

/* ------------------------------------------------------------
   FMS SELON LE TYPE DU VOL
   Le type vient de l'OFP s'il y en a un, sinon de la case Type
   (feuille REV ou saisie) ; s'ils different, l'OFP prime et le bilan
   le dit (ofp.js). L'onglet du type passe en premier, son libelle porte
   le type, et c'est lui que l'import remplit ; l'autre affiche un
   avertissement et reste vide. Type inconnu ou non Airbus : les deux
   onglets comme avant, aucun mis en avant.
------------------------------------------------------------ */
function fmsTypeVol(){
  const o = state.ofp && state.ofp.type ? normType(state.ofp.type) : '';
  const f = normType(state.values.type);
  return { type:o || f, ofp:o, feuille:f, conflit:!!(o && f && o !== f) };
}

function paintFmsOnglets(){
  const t = fmsTypeVol(), fam = fmsFamille(t.type);
  el.btnFms.textContent = FMS_TYPES.a380.onglet+(fam === 'a380' ? ' · '+t.type : '');
  el.btnFmsAirbus.textContent = FMS_TYPES.airbus.onglet+(fam === 'airbus' ? ' · '+t.type : '');
  el.btnFms.classList.toggle('fms-type', fam === 'a380');
  el.btnFmsAirbus.classList.toggle('fms-type', fam === 'airbus');
  const premier = fam === 'airbus' ? el.btnFmsAirbus : el.btnFms;
  const second = premier === el.btnFms ? el.btnFmsAirbus : el.btnFms;
  if(premier.nextElementSibling !== second) second.parentNode.insertBefore(premier, second);
}

/* Commun aux deux onglets. onglet : 'a380' ou 'airbus', la famille de
   cet onglet. La feuille seule, la feuille et l'OFP, ou l'OFP seul. */
function fmsVolHtml(onglet, s, o, att, ref, aucune){
  const t = fmsTypeVol(), fam = fmsFamille(t.type);
  if(fam && fam !== onglet)
    return '<div class="fms-hors-type">Ce FMS ne correspond pas au type du vol ('+esc(t.type)+').</div>';
  const ligne = t.type && !fam
    ? '<div class="fms-hors-type">Type '+esc(t.type)+' : FMS non géré, choisis l\'onglet à la main</div>' : '';
  const feuille = s ? htmlSaisie(s, att, ref) : '<div class="empty-state">'+aucune+'</div>';
  if(!o || o.horsGabarit || o.autre) return ligne+feuille;
  return ligne+htmlSaisie(s, att, ref, o);
}

/* redessine quand la feuille, l'OFP, le type, la DA (ligne BARO) ou une
   ligne retablie sur la feuille (state.fmsRetablis) changent */
let fmsOfp, fmsDa, fmsType, fmsRetablis;
function paintFmsVol(){
  const ty = fmsTypeVol().type;
  if(fmsSource === state.sheet && fmsOfp === state.ofp && fmsDa === state.values.da && fmsType === ty &&
     fmsRetablis === state.fmsRetablis) return;
  fmsSource = state.sheet; fmsOfp = state.ofp; fmsDa = state.values.da; fmsType = ty; fmsRetablis = state.fmsRetablis;
  const s = saisieFms(state.sheet);
  el.fmsVol.innerHTML = fmsVolHtml('a380', s, ofpPourOnglet('A388', s), fmsAttendu(), 'gabarit §15',
                                   'Aucune valeur FMS dans la feuille chargée.');
}

/* a l'ouverture de l'onglet (ui.js) : la page est demandee une seule fois.
   L'ouverture, la fermeture et la surbrillance passent par ONGLETS, comme
   pour Valeurs du vol : aucun etat propre a cet onglet. */
async function fmsOuvert(){
  if(fmsTexte !== null) return;
  el.fmsBody.innerHTML = '<div class="empty-state">Chargement de la page A380-800…</div>';
  try{
    const r = await fetch(FMS_FICHIER, {cache:'no-store'});
    if(!r.ok) throw new Error('HTTP '+r.status);
    fmsTexte = await r.text();
    el.fmsBody.innerHTML = md2html(fmsTexte);
    fmsSource = undefined; paintFmsVol();   /* le compte attendu est maintenant connu */
  }catch(e){
    /* page ouverte hors serveur, ou fichier absent : le dire, ne rien inventer */
    el.fmsBody.innerHTML = '<div class="empty-state">Fichier '+esc(FMS_FICHIER.slice(2))+
      ' introuvable à côté de la page. Il se lit quand la page est servie en ligne.</div>';
  }
}
