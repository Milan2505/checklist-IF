/* ============================================================
   CHARGEMENT DU BRIEFING ET INDEX DES SECTIONS
   Distingue le DOSSIER de la FEUILLE DU VOL, indexe les titres §,
   affiche le badge de revision, branche le bouton et le glisser-deposer.
   Depend de : state.js, dom.js, parser/*, alert.js, refs.js,
   ofp.js (ofpChip, ofpDepuisTexte).
============================================================ */
/* ============================================================
   CHARGEMENT DU BRIEFING + LECTURE DES SECTIONS
============================================================ */
/* Deux documents, deux roles, jamais confondus :
   - le DOSSIER porte la methode et les sections § ; son §0 est un gabarit,
     ses colonnes decrivent quoi taper et ne contiennent aucune valeur ;
   - la FEUILLE DU VOL porte les valeurs du jour.
   Trois issues : DOSSIER, FEUILLE, ou GABARIT VIERGE refuse (voir applyDoc). */
let docIdx = null, sheetIdx = null;

function buildIndex(txt){
  const lines = txt.split('\n'), heads = [];
  let inCode = false;
  lines.forEach((l,i)=>{
    if(/^```/.test(l)){ inCode = !inCode; return; }
    if(inCode) return;                        /* un # dans un bloc de code n'est pas un titre */
    const m = l.match(/^(#{1,4})\s+(.*)$/);
    /* REV 19 titre ses sous-sections « ### §0.5 · … » : le § fait partie du
       titre, pas du numero. On l'enleve a l'indexation, sinon le renvoi 0.5
       ne retrouve jamais sa section. */
    if(m) heads.push({lvl:m[1].length, txt:m[2].replace(/[`*]/g,'').replace(/^§\s*/,'').trim(), i:i});
  });
  return { lines:lines, heads:heads };
}
/* l'entete annonce ce qui est charge : dossier, feuille, ou les deux */
/* Deux pastilles distinctes : le dossier ne bouge qu'a un changement de
   protocole, la feuille se refait a chaque vol. Voir la paire d'un coup
   d'oeil evite de voler sur la feuille d'hier. */
function badgeRev(){
  const out = [];
  if(state.rev) out.push('<span class="rev-chip chip-doc" title="Dossier de référence">'+esc(state.rev)+'</span>');
  if(state.sheetRev){
    const cs = (state.sheetCallsign||'').trim();
    out.push('<span class="rev-chip chip-feuille" title="Feuille du vol">'+
             esc(state.sheetRev + (cs ? ' · '+cs : ''))+'</span>');
    /* 34 cases vides ne disent pas si le document n'en porte pas ou si la
       lecture a echoue : on leve l'ambiguite sans crier. Uniquement quand aucun
       cartouche n'est reconnu — anomalie et cellules vides ont leur propre
       traitement. */
    /* REV 39 · le compte suit les valeurs courantes (compteCourant,
       alert.js) : apres l'import, il dit d'ou vient chaque case obligatoire */
    const cc = compteCourant(cartouche);
    if(state.sheet && !cartouche){
      out.push('<span class="rev-note" title="Aucun des cinq cartouches du §A.4 n\'a été reconnu dans cette feuille">'+
               'feuille sans cartouche</span>');
    }else if(state.sheet && state.ofp){
      const cles = REQUIRED.map(e=> e.key);
      const c = ofpCompteSources(ofpEtat(), ofpSourcesCourantes(), cles);
      out.push('<span class="rev-note" title="Cases obligatoires par source : OFP, règle du dossier, feuille, NIL motivé, saisie, vide">'+
               esc(ofpCompteTexte(c, cles.length))+'</span>');
    }else if(state.sheet && cc && cc.resolues < cc.total){
      out.push(cc.rev39
        ? '<span class="rev-note" title="Valeurs de la feuille REV 39 (§0.1, §0.2, portes) lues ou remplies">'+
          cc.resolues+'/'+cc.total+' valeurs</span>'
        : '<span class="rev-note" title="Cellules des cinq cartouches résolues à la lecture">'+
          cc.resolues+'/'+cc.total+' cellules</span>');
    }
  }
  if(!out.length) out.push('<span class="rev-chip chip-vide">aucun briefing</span>');
  /* l'OFP importe n'est pas un briefing : sa pastille s'ajoute apres (ofp.js) */
  if(state.ofp) out.push(ofpChip());
  return out.join('');
}
function paintBadge(){
  el.revTag.innerHTML = badgeRev();
  ofpPaintRaccourci();             /* « Mettre à jour avec l'OFP » suit la feuille (ofp.js) */
}
function idxDoc(){   if(!docIdx   && state.doc)   docIdx   = buildIndex(state.doc);   return docIdx; }
function idxSheet(){ if(!sheetIdx && state.sheet) sheetIdx = buildIndex(state.sheet); return sheetIdx; }

/* "2" ne doit pas attraper "2.1" : apres le numero, un separateur est exige.
   Comparaison insensible a la casse : le dossier titre « 7.0 BIS » et ecrit
   « §7.0 bis » en prose. Un numero de section n'a pas de casse — la faire
   compter rendait le renvoi §7.0 bis introuvable, en silence. */
function findHead(idx, ref){
  if(!idx) return -1;
  const r = ref.toLowerCase();
  return idx.heads.findIndex(h=>{
    const t = h.txt.toLowerCase();
    return t === r || (t.slice(0,r.length) === r && /^[\s·:\-–—]/.test(t.slice(r.length)));
  });
}
function countRefs(idx){
  let n = 0;
  ALL_REFS.forEach(r=>{ if(findHead(idx, r) >= 0) n++; });
  return n;
}

/* ------------------------------------------------------------
   DOSSIER OU FEUILLE
   Compter les renvois § ne suffit plus. Depuis la REV 19, une feuille reprend
   les titres §0.1 a §0.11 du dossier : elle en resout douze, passait donc pour
   un dossier, et AUCUNE de ses valeurs n'etait extraite — la page se chargeait
   sans rien remplir, en silence.
   Ce qui separe reellement les deux, c'est que la feuille PORTE des valeurs :
   les cartouches du dossier sont des gabarits, cellule vide ou methode en
   prose, et rien n'y passe la validation. On compte donc les cellules du
   cartouche reellement resolues.
   readValues() ne touche a aucun global : la mesure est sans effet de bord.
------------------------------------------------------------ */
const CELLULES_FEUILLE = 8;
/* ------------------------------------------------------------
   SEUIL DE RENVOIS — MESURE, PAS ESTIMATION
   Un DOSSIER porte l'index complet de ses sections : 31 a 35 renvois §
   releves sur les REV 21 a 27. Une feuille et un gabarit n'en portent que
   DIX, ceux du §0 qu'ils recopient.
   Le seuil etait a 10 : le gabarit vierge l'atteignait tout juste, et un
   gabarit charge passait donc pour le dossier de reference — il ecrasait
   state.doc en silence. 20 laisse onze renvois de marge du cote dossier et
   dix du cote feuille.
------------------------------------------------------------ */
const RENVOIS_DOSSIER = 20;

/* ------------------------------------------------------------
   TROISIEME ISSUE — LE GABARIT VIERGE
   Structurellement, un gabarit et une feuille dont les cellules sont vides
   sont LE MEME DOCUMENT : memes tableaux, memes libelles, meme nombre de
   renvois. Mesure a l'appui — gabarit 66 libelles reconnus / 2 resolus,
   dossier 99 / 2. Compter les libelles RECONNUS ne les separe donc pas : ce
   critere ferait passer les sept dossiers du depot pour des gabarits.
   Ce qui les separe vraiment, c'est que le gabarit DIT ce qu'il est. On lit
   sa declaration, et on la corrobore par le nombre de cellules resolues :
   un fichier qui s'annonce gabarit mais porte les valeurs d'un vol est une
   feuille, et il est traite comme telle.
------------------------------------------------------------ */
const MARQUE_GABARIT = /^\s*\*\*GABARIT VIERGE\*\*\s*$/mi;

function compteCellules(txt){
  const vals = readValues(txt.split('\n')).vals;
  let n = 0;
  REQUIRED.forEach(e=>{ if(vals[e.key] !== undefined) n++; });
  return n;
}

function applyDoc(txt){
  const idx = buildIndex(txt);
  const cells = compteCellules(txt);
  const m = txt.match(/REV\s*(\d+)/i);
  const rev = m ? ('REV '+m[1]) : 'BRIEFING';

  /* GABARIT : on ne charge RIEN. state.doc, state.sheet, le badge et les
     cases restent ou ils sont — et le refus s'affiche, parce qu'un refus
     silencieux ressemblerait a un chargement reussi. */
  if(MARQUE_GABARIT.test(txt) && cells < CELLULES_FEUILLE){
    alertGabarit(rev, cells);
    return { refs:availableRefs().length, vals:0, dossier:false, gabarit:true,
             rev:rev, cells:cells, anomalies:0 };
  }

  /* REV 39 · titre, puis signature d'une feuille, puis l'ancien seuil
     (natureDocument, parser/extract.js) : une feuille reduite ne porte que
     six cases obligatoires et deux titres § */
  const dossier = natureDocument(txt, countRefs(idx), { cellules:CELLULES_FEUILLE, renvois:RENVOIS_DOSSIER })
                    .nature === 'dossier';
  if(dossier){ state.doc = txt;   state.rev = rev;      docIdx = idx;   docDirty = true; }
  else       { state.sheet = txt; state.sheetRev = rev; sheetIdx = idx; sheetDirty = true; }
  /* seule la feuille du vol alimente les cases : le gabarit du dossier remplirait
     "Compagnie" avec "OACI 3 lettres" */
  let vals = 0;
  if(!dossier){
    const got = extractValues(txt);        /* renseigne aussi le cartouche lu */
    state.sheetCallsign = got.callsign || '';
    vals = fillFrom(got);
    paintAlert();
  }
  paintBadge();
  save();
  const cc = dossier ? null : compteCourant(cartouche);
  return { refs:availableRefs().length, vals:vals, dossier:dossier, gabarit:false, rev:rev,
           rev39: !!(cc && cc.rev39), compte: cc,
           anomalies: cc ? (cartouche.bad.length + cartouche.unknown.length + cc.manques.length) : 0 };
}

/* le chargement doit se voir : nature du fichier, valeurs reprises, couverture */
function announceDoc(r){
  const tot = ALL_REFS.length;
  const b = r.refs === tot ? 'les '+tot+' renvois § sont lisibles'
                           : r.refs+' renvoi'+(r.refs>1?'s':'')+' § sur '+tot;
  if(r.gabarit){ toast(r.rev+' · gabarit vierge — rien chargé, voir le bandeau'); return; }
  if(r.dossier){ toast(r.rev+' · dossier chargé — '+b); return; }
  const a = r.vals ? r.vals+' valeur'+(r.vals>1?'s':'')+' reprise'+(r.vals>1?'s':'')
                   : 'aucune valeur reconnue';
  /* l'anomalie de cartouche passe devant le reste : elle se corrige avant de voler */
  if(r.anomalies){
    toast(r.rev+' · feuille du vol — '+a+(r.rev39 && r.compte ? ' · '+r.compte.resolues+'/'+r.compte.total+' valeurs, feuille à vérifier'
                                                              : ' · cartouche à vérifier'));
    return;
  }
  /* REV 39 · feuille complete : ses quatorze valeurs, le reste viendra de l'OFP */
  if(r.rev39){ toast(r.rev+' · feuille du vol — '+a+' · 14/14 valeurs, le reste vient de l\'OFP'); return; }
  toast(r.rev+' · feuille du vol — '+a+' · '+b);
}

async function readFile(f){
  if(!f) return false;
  if(!/\.(md|markdown|txt|json)$/i.test(f.name)){
    toast('Fichier ignoré : .md, .markdown, .txt ou .json attendu'); return false;
  }
  try{
    const txt = await f.text();
    /* OFP SimBrief en JSON (ofp.js) : ni applyDoc, ni parseur, ni badge REV */
    if(/\.json$/i.test(f.name) || txt.trim().charAt(0) === '{'){
      diagAction('charger OFP fichier '+f.name);                 /* diagnostic.js */
      return ofpDepuisTexte(txt);
    }
    const r = applyDoc(txt);
    diagAction('charger '+(r.gabarit ? 'gabarit' : r.dossier ? 'dossier' : 'feuille')+' '+f.name);
    if(!r.gabarit && !r.dossier) diagFeuilleHeure = new Date().toISOString().slice(11, 16)+' UTC';
    announceDoc(r);
    return true;
  }catch(e){
    toast('Lecture du fichier impossible'); return false;
  }
}

el.btnLoad.addEventListener('click', ()=> el.file.click());
el.file.addEventListener('change', async e=>{
  await readFile(e.target.files[0]);
  e.target.value = '';                        /* le meme fichier peut etre recharge */
});

/* on n'intercepte que les fichiers : le glisser-deposer de texte dans un champ reste possible */
const hasFiles = e => !!(e.dataTransfer && Array.from(e.dataTransfer.types||[]).indexOf('Files') >= 0);
document.addEventListener('dragover', e=>{ if(hasFiles(e)) e.preventDefault(); });
document.addEventListener('drop', async e=>{
  if(!hasFiles(e)) return;
  e.preventDefault();
  await readFile(e.dataTransfer.files[0]);
});
