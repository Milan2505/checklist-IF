/* ============================================================
   LECTURE · EXTRACTION ET MODE DEBUG
   extractValues() est l'entree unique du lecteur ; cartouche, trace et
   refus portent le dernier releve. window.debugBriefing() les affiche.
   Depend de : parser/tables.js, parser/labels.js,
   data/registre_champs.js (SECTIONS_REV, FEUILLE_REV39, sansCaseConnu,
   formatFeuille).
============================================================ */
let cartouche = null;      /* dernier relevé de completude, pour le bandeau */
let trace = null;          /* dernier relevé de lecture, pour le mode debug */
let refus = [];            /* valeurs refusées hors des 34 du cartouche */
/* Lot A · lecture tolerante : rien ne se perd plus en silence.
   nonReconnues : lignes de tableau dont le libelle n'est ni une case, ni
   un reglage connu du formulaire (LIBELLES_SANS_CASE) ;
   sectionsAbsentes : sections attendues d'une feuille (SECTIONS_REV) dont
   le titre manque, avec leurs cases restees vides.
   Copies dans state.nonReconnues et state.sectionsAbsentes quand la page
   est la ; affichees par l'onglet ALERTES. */
let nonReconnues = [];
let sectionsAbsentes = [];
/* lot B · valeurs lues dans la feuille, telles quelles : l'onglet ALERTES
   les compare a l'OFP meme quand une case a ete alignee sur lui */
let revValeurs = {};
/* REV 39 · format de la derniere feuille lue : 'rev39' (feuille reduite aux
   quatorze valeurs) ou 'complete' (REV 38 et avant) */
let formatLu = 'complete';

/* titres de la feuille : titres markdown et lignes en gras isolees */
function titresFeuille(lines){
  const t = [];
  let inCode = false;
  lines.forEach(l=>{
    if(/^```/.test(l)){ inCode = !inCode; return; }
    if(inCode) return;
    const h = l.match(/^#{1,6}\s+(.*)$/) || l.match(/^\s*\*\*(.+?)\*\*\s*:?\s*$/);
    if(h) t.push(normLabel(h[1]));
  });
  return t;
}
/* REV 39 · une feuille reduite n'attend que §0.1, §0.2 et le cartouche ②
   (portes) ; ses cases sont celles de FEUILLE_REV39, pas celles du registre
   rangees dans la section. Aucune section SAISIE FMS. */
function sectionsManquantes(lines, vals, format){
  const titres = titresFeuille(lines);
  const rev39 = format === 'rev39';
  const attendues = rev39 ? SECTIONS_REV.filter(s=> s.id === '0.1' || s.id === '0.2' || s.id === 'c2') : SECTIONS_REV;
  return attendues.filter(s=> !titres.some(t=> s.motif.test(t))).map(s=>({
    id:s.id, titre:s.titre,
    cases: rev39
      ? FEUILLE_REV39.filter(f=> f.section === s.id && f.cle && vals[f.cle] === undefined).map(f=> f.cle)
      : REGISTRE_CHAMPS.filter(e=> e.onglet === 'valeurs' && e.sources.rev === s.id && vals[e.id] === undefined)
                       .map(e=> e.id)
  }));
}

/* ------------------------------------------------------------
   REV 39 · DOSSIER OU FEUILLE, SANS LE SEUL SEUIL DE RENVOIS
   Une feuille REV 39 ne porte que six cases obligatoires et deux titres § :
   le seuil de cellules resolues ne la distingue plus d'un dossier. Dans
   l'ordre :
   1. le titre H1 : « FEUILLE SIMBRIEF » (feuille), « BRIEFING PRÉ-VOL »
      (dossier) ; ce sont les titres des gabarits du depot ;
   2. la signature d'une feuille : une porte, la compagnie et le type lus ;
   3. a defaut, l'ancien critere : moins de 8 cellules et au moins 20
      renvois § resolus font un dossier.
   nRefs : renvois § resolus (countRefs, briefing.js) ; seuils : { cellules,
   renvois } de briefing.js (CELLULES_FEUILLE, RENVOIS_DOSSIER), 8 et 20 par
   defaut. Fonction pure.
------------------------------------------------------------ */
function natureDocument(txt, nRefs, seuils){
  const sc = (seuils && seuils.cellules) || 8, sr = (seuils && seuils.renvois) || 20;
  const lines = String(txt).split('\n');
  let h1 = null, inCode = false;
  for(let i = 0; i < lines.length && h1 === null; i++){
    if(/^```/.test(lines[i])){ inCode = !inCode; continue; }
    if(inCode) continue;
    const m = lines[i].match(/^#\s+(.*)$/);
    if(m) h1 = normLabel(m[1]);
  }
  if(h1 && /^feuille simbrief\b/.test(h1)) return { nature:'feuille', motif:'titre « FEUILLE SIMBRIEF »' };
  if(h1 && /^briefing pre[\s-]?vol\b/.test(h1)) return { nature:'dossier', motif:'titre « BRIEFING PRÉ-VOL »' };
  const vals = readValues(lines).vals;
  if((vals.portedep !== undefined || vals.portearr !== undefined) && vals.airline !== undefined && vals.type !== undefined)
    return { nature:'feuille', motif:'porte, compagnie et type lus' };
  let cells = 0;
  REQUIRED.forEach(e=>{ if(vals[e.key] !== undefined) cells++; });
  return cells < sc && nRefs >= sr ?{ nature:'dossier', motif:nRefs+' renvois § et '+cells+' cellules' }
                                   : { nature:'feuille', motif:cells+' cellules lues' };
}

function extractValues(txt){
  const lines = txt.split('\n');
  const read = readValues(lines);
  const out = Object.assign({}, read.vals);
  /* Partir → Arriver se reconstruit toujours depuis les deux lignes atomiques :
     aucun libellé « Route » n'est lu, le mot est trop ambigu (voir REGISTRE) */
  if(out._dep && out._arr) out.route = out._dep+' → '+out._arr;
  /* REV 30 · les cles qu'une cellule a tentees et ratees ne repassent pas par
     la prose : un refus doit rester visible, donc la case reste vide. */
  const refusees = new Set(read.rows
    .filter(r => r.key && !r.ok && r.reason !== 'non fourni')
    .map(r => r.key));
  scanProse(txt, out, refusees);                         /* cles encore absentes uniquement */
  formatLu = formatFeuille(txt);
  cartouche = readCartouche(lines, read, formatLu);
  /* Un rejet disparaissait en silence : la case restait vide sans rien dire,
     exactement le defaut que la lecture stricte doit supprimer. Une cellule
     VIDE ou en AUTO n'est pas un rejet — elle n'a rien tenté ; une cellule
     refusee, si. Les 34 sont deja rapportees par readCartouche : ne restent
     ici que les champs de formulaire, pour ne rien compter deux fois. */
  refus = read.rows.filter(r=>{
    if(!(r.key && !r.ok && r.reason !== 'non fourni')) return false;
    if(out[r.key] !== undefined) return false;
    return !(regFor(r.label) || {}).required;
  }).map(r=>({ key:r.key, label:cleanCell(r.label) || ('ligne '+r.line), line:r.line, reason:r.reason }));
  trace = read.rows;
  nonReconnues = read.rows
    .filter(r=> r.unknown && !sansCaseConnu(r.label))
    .map(r=>({ ligne:r.line, section:r.titre || '', texte:(lines[r.line-1] || '').trim() }));
  sectionsAbsentes = sectionsManquantes(lines, out, formatLu);
  revValeurs = Object.assign({}, out);
  if(typeof state !== 'undefined'){
    state.nonReconnues = nonReconnues; state.sectionsAbsentes = sectionsAbsentes; state.formatFeuille = formatLu;
  }
  return out;
}

/* ------------------------------------------------------------
   5 · MODE DEBUG — window.debugBriefing()
   Pour chaque champ : libelle cherche, ligne retenue, cellule brute,
   valeur apres normalisation. Et les rejets, avec leur motif.
------------------------------------------------------------ */
function debugBriefing(){
  if(!trace){ console.log('Aucun briefing lu dans cette session.'); return; }
  const ok = trace.filter(r=>r.ok).map(r=>({
    champ:r.key, libellé:r.label, ligne:r.line, brut:r.raw, valeur:r.value, forme:r.forme }));
  const ko = trace.filter(r=>!r.ok && (r.key || r.unknown)).map(r=>({
    champ:r.key || '—', libellé:r.label, ligne:r.line, brut:r.raw || '', motif:r.reason }));
  console.log('%c'+ok.length+' valeur(s) retenue(s)', 'font-weight:bold');
  console.table(ok);
  console.log('%c'+ko.length+' ligne(s) écartée(s)', 'font-weight:bold');
  console.table(ko);
  /* Le point ouvert du §A.5 se ferme ici, en une lecture : la colonne « forme »
     dit quelle ecriture du libelle a effectivement resolu chaque ligne. */
  const formes = {};
  trace.forEach(r=>{ if(r.ok && r.forme) formes[r.forme] = (formes[r.forme]||0)+1; });
  const resume = Object.keys(formes).map(f=> f+' × '+formes[f]).join(' · ') || 'aucune';
  console.log('%cForme des libellés retenue (§A.5 point ouvert) : '+resume,
              'font-weight:bold;color:#9D8CFF');
  console.log('Le parseur accepte les deux écritures : « Passagers » comme '+
              '« Passagers (Passengers) ». Reporter cette ligne au §9 ferme le point.');
  return { retenues:ok, ecartees:ko, formes:formes };
}
window.debugBriefing = debugBriefing;
