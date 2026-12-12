/* ============================================================
   TESTS DU REGISTRE UNIQUE DES CHAMPS (lot A)
   node tests/registre.test.js : sans dependance, sortie 1 au moindre
   echec. Les controles sur les OFP des fixtures (exemples_simbrief/,
   hors git) sont sautes, et annonces, quand elles manquent.
============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RACINE = path.join(__dirname, '..');
const lire = f=> fs.readFileSync(path.join(RACINE, f), 'utf8').replace(/\r\n/g, '\n');
const R = require(path.join(RACINE, 'js/data/registre_champs.js'));
const OFP = require(path.join(RACINE, 'js/ofp.js'));

let passes = 0, echecs = 0;
function ok(cond, msg){ if(cond){ passes++; return; } echecs++; console.log('  ÉCHEC · '+msg); }
function egal(a, b, msg){ ok(a === b, msg+' : attendu « '+b+' », obtenu « '+a+' »'); }

/* parseur de la page, sans DOM : memes fichiers, meme ordre que index.html */
function parseur(){
  const bac = { console:{ log(){}, info(){}, warn(){}, error:(...a)=> bac.__err.push(a.join(' ')) }, window:{}, __err:[] };
  vm.createContext(bac);
  ['js/data/registre_champs.js', 'js/data/fields.js', 'js/parser/registre.js', 'js/parser/labels.js',
   'js/parser/validate.js', 'js/parser/tables.js', 'js/parser/extract.js']
    .forEach(f=> vm.runInContext(lire(f), bac, { filename:f }));
  vm.runInContext('this.api = { extractValues, normLabel, regFor, FIELDS, REGISTRE, REQUIRED, natureDocument, scanProse, '+
    'etat:()=>({ nonReconnues, sectionsAbsentes, cartouche, formatLu }) };', bac);
  return bac;
}
const P = parseur();

/* ------------------------------------------------------------
   1 · IDENTIFIANTS, ONGLETS, FORMES
------------------------------------------------------------ */
console.log('· identifiants et formes');
const C = R.REGISTRE_CHAMPS;
const ids = C.map(e=> e.id);
egal(new Set(ids).size, ids.length, 'identifiants uniques ('+ids.length+' entrées)');
ok(C.every(e=> ['valeurs','fms_airbus','fms_a380','interne'].indexOf(e.onglet) >= 0), 'onglet connu pour chaque entrée');
ok(C.every(e=> ['entier','decimal1','texte','heure','fl','coord','liste'].indexOf(e.type) >= 0), 'type connu pour chaque entrée');
ok(C.every(e=> Array.isArray(e.alias) && Array.isArray(e.fms) && Array.isArray(e.obligatoire) && e.sources), 'champs obligatoires du modèle');
ok(C.every(e=> e.fms.every(f=> f === 'airbus' || f === 'a380')), 'fms : airbus ou a380');
ok(C.every(e=> e.obligatoire.every(f=> ['airbus','a380','autre'].indexOf(f) >= 0)), 'obligatoire : airbus, a380 ou autre');
ok(C.every(e=> !e.bornes || (typeof e.bornes.min === 'number' && e.bornes.min < e.bornes.max)), 'bornes : min < max');
const sections = R.SECTIONS_REV.map(s=> s.id);
C.filter(e=> e.onglet === 'valeurs' || e.onglet === 'interne')
  .forEach(e=> ok(e.sources.rev === null || sections.indexOf(e.sources.rev) >= 0, e.id+' : section REV connue ('+e.sources.rev+')'));
C.filter(e=> /^fms_/.test(e.onglet)).forEach(e=> ok(e.sources.rev === 'fms' && e.alias.length === 0, e.id+' : ligne FMS, lue par page et champ'));

/* ------------------------------------------------------------
   2 · CHAQUE CASE AFFICHEE A SON ENTREE
------------------------------------------------------------ */
console.log('· cases affichées');
const valeurs = R.champsOnglet('valeurs').map(e=> e.id);
egal(valeurs.length, 64, 'Valeurs du vol : 64 cases');
egal(P.api.FIELDS.map(f=> f[0]).join(' '), valeurs.join(' '), 'FIELDS dérivé du registre, même ordre');
function gabarit(txt, titre){
  const l = txt.split('\n'), d = l.findIndex(x=> titre.test(x)), rows = [];
  let k = d + 1;
  while(k < l.length && !/^\s*\|/.test(l[k])) k++;
  for(k += 2; k < l.length && /^\s*\|/.test(l[k]); k++){
    const c = l[k].trim().replace(/^\||\|$/g, '').split('|').map(x=> x.trim());
    rows.push(c[0]+'|'+c[1]);
  }
  return rows;
}
[['airbus', gabarit(lire('briefing.md'), /^###\s+2\.5\b/), 40],
 ['a380', gabarit(lire('page_A380-800_FMS.md'), /^##\s+15\./), 79]].forEach(([f, rows, n])=>{
  const reg = R.champsFms(f).map(e=> e.section+'|'+e.libelle);
  egal(rows.length, n, f+' : lignes du gabarit');
  egal(reg.join('\n'), rows.join('\n'), f+' : une entrée par ligne du gabarit, dans l\'ordre');
});
const ident = C.filter(e=> e.identite);
egal(ident.map(e=> e.id).join(' '), 'airline fltnum type portedep portearr', 'identité : cases des blocs aéroport');
ok(ident.every(e=> e.onglet === 'valeurs'), 'identité : des cases de Valeurs affichées une seconde fois');

/* ------------------------------------------------------------
   3 · ALIAS ET PARSEUR
------------------------------------------------------------ */
console.log('· alias et parseur');
const vus = new Map(), vusSans = new Map();
C.forEach(e=> e.alias.forEach(a=>{
  ok(!vus.has(a) || vus.get(a) === e.id, 'alias « '+a+' » en double : '+vus.get(a)+' et '+e.id);
  vus.set(a, e.id);
  const s = R.registreNorm(a);
  ok(!vusSans.has(s) || vusSans.get(s) === e.id, 'alias « '+s+' » (sans ponctuation) en double : '+vusSans.get(s)+' et '+e.id);
  vusSans.set(s, e.id);
  egal(P.api.normLabel(a), a, e.id+' : alias écrit sous forme normalisée');
}));
P.api.REGISTRE.forEach(r=>{
  const e = R.champ(r.key);
  ok(!!e, 'parseur : '+r.key+' a son entrée au registre');
  if(e) egal(r.labels.join('|'), e.alias.join('|'), 'parseur : '+r.key+' lit les alias du registre');
});
C.filter(e=> e.alias.length).forEach(e=> ok(P.api.REGISTRE.some(r=> r.key === e.id), e.id+' : alias lus par le parseur'));
ok(P.__err.length === 0, 'aucune erreur au démarrage du parseur : '+P.__err.join(' | '));
egal((P.api.regFor('Piste dep') || {}).key, 'piste', 'lecture sans ponctuation : « Piste dep »');
egal((P.api.regFor('Indicatif d appel ATC') || {}).key, 'callsign', 'lecture sans ponctuation : « Indicatif d appel ATC »');
egal(P.api.regFor('Vitesse d aproche'), null, 'faute de frappe : aucune case');

/* ------------------------------------------------------------
   4 · LECTURE TOLERANTE D'UNE FEUILLE
------------------------------------------------------------ */
console.log('· lecture tolérante');
const FEUILLE = 'archives/feuille_simbrief_U21703_LFMN_LEIB_REV27.md';
const base = lire(FEUILLE);
const v0 = P.api.extractValues(base), e0 = P.api.etat();
egal(e0.nonReconnues.length, 0, 'feuille conforme : aucune ligne non reconnue');
ok(e0.sectionsAbsentes.map(s=> s.id).join(' ') === 'c6', 'feuille REV 27 : seul le cartouche ⑥ manque ('+e0.sectionsAbsentes.map(s=> s.id).join(' ')+')');
egal(e0.sectionsAbsentes[0] && e0.sectionsAbsentes[0].cases.length, 10, 'cartouche ⑥ absent : ses 10 cases signalées vides');

const avecFaute = base.replace('| Vapp |', '| Vitesse d\'aproche |');
ok(avecFaute !== base, 'feuille test : une ligne mal écrite');
const v1 = P.api.extractValues(avecFaute), e1 = P.api.etat();
egal(e1.nonReconnues.length, 1, 'ligne mal écrite : relevée');
const nr = e1.nonReconnues[0] || {};
ok(/Vitesse d'aproche/.test(nr.texte) && nr.ligne > 0 && /③/.test(nr.section), 'ligne relevée avec son numéro et sa section : l.'+nr.ligne+' ('+nr.section+')');
egal(v1.vapp, undefined, 'ligne mal écrite : la case reste vide');

const titre = base.replace('**③ Vitesses et trajectoire**', '**Trois · vitesses**');
ok(titre !== base, 'feuille test : titre de section modifié');
let v2, plante = null;
try{ v2 = P.api.extractValues(titre); }catch(err){ plante = err; }
ok(!plante, 'titre de section modifié : la lecture ne plante pas');
const e2 = P.api.etat();
ok(e2.sectionsAbsentes.some(s=> s.id === 'c3'), 'titre de section modifié : section ③ signalée absente');
egal(v2 && Object.keys(v2).length, Object.keys(v0).length, 'titre de section modifié : les valeurs se lisent quand même');

/* ------------------------------------------------------------
   4 bis · REV 39 : FEUILLE REDUITE, PROSE, NATURE DU DOCUMENT
   Feuille batie sur le gabarit REV 39 (douze champs SimBrief et deux
   portes) avec les valeurs de la feuille SK2801 REV 37 des archives.
------------------------------------------------------------ */
console.log('· feuille REV 39');
const REV37 = lire('archives/feuille_simbrief_SK2801_EKCH_LPPT_REV37.md');
const F39 = [
  '# FEUILLE SIMBRIEF : SAS2801 · EKCH → LPPT', '',
  '**REV 39** · Temps 1 · SK2801 Copenhague → Lisbonne',
  'Document de simulation. Aucune valeur opérationnelle réelle.', '',
  '## §0.1 · Informations sur le vol (Flight Info)', '',
  '| Champ | À taper |', '|---|---|',
  '| Compagnie aérienne (Airline) | SAS |', '| Numéro du vol (Flight Number) | 2801 |',
  '| Partir (Depart) | EKCH |', '| Arriver (Arrive) | LPPT |', '| Alterner (Alternate) | LPFR |',
  '| Heure de départ (EOBT) | 1035 |', '',
  'Source : horaire SAS.', '',
  '## §0.2 · Informations sur l\'avion (Aircraft Info), partie visible', '',
  '| Champ | À taper |', '|---|---|',
  '| Type d\'aéronef (Aircraft) | A20N |', '| Variante ou cellule (Airframe) | A20N CFM |',
  '| Profil d\'ascension (Climb) | 250/300/78 |', '| Profil de croisière (Cruise) | CI 19 |',
  '| Profil de descente (Descent) | 78/300/250 |', '| Indicatif d\'appel ATC (ATC Callsign) | SAS2801 |', '',
  '## ② Portes', '', '| Champ | Valeur |', '|---|---|', '| Porte départ | T3 |', '| Porte arrivée | T1 |', '',
  '---', '', '**FIN · REV 39 · Simulation uniquement**', ''].join('\n');
egal(R.formatFeuille(F39), 'rev39', 'format : feuille REV 39');
egal(R.formatFeuille(REV37), 'complete', 'format : feuille REV 37, complète');
const v39 = P.api.extractValues(F39), e39 = P.api.etat();
egal(e39.formatLu, 'rev39', 'REV 39 : format lu par le parseur');
egal(e39.cartouche && e39.cartouche.total, 14, 'REV 39 : la feuille se juge sur 14 valeurs');
egal(e39.cartouche && e39.cartouche.resolues, 14, 'REV 39 : 14/14 valeurs lues');
egal(e39.cartouche && e39.cartouche.unknown.length, 0, 'REV 39 : Variante et Profils ne sont pas des libellés inconnus ('+(e39.cartouche ? e39.cartouche.unknown.join(', ') : '')+')');
egal(e39.nonReconnues.length, 0, 'REV 39 : aucune ligne non reconnue');
egal(e39.sectionsAbsentes.map(s=> s.id).join(' '), '', 'REV 39 : aucune section absente (§0.1, §0.2, portes)');
egal([v39.airline, v39.fltnum, v39.route, v39.degag, v39.eobt, v39.type, v39.callsign, v39.portedep, v39.portearr].join(' '),
     'SAS 2801 EKCH → LPPT LPFR 1035 A20N SAS2801 T3 T1', 'REV 39 : valeurs lues');
const sansPorte = P.api.extractValues(F39.replace('| Porte arrivée | T1 |', '| Porte arrivée | |')
                                         .replace('| Profil de croisière (Cruise) | CI 19 |', '| Profil de croisière (Cruise) | |'));
const es = P.api.etat();
egal(es.cartouche.resolues+'/'+es.cartouche.total, '12/14', 'REV 39 : porte et profil vides, 12/14');
egal(es.cartouche.missing.join(', '), 'Profil de croisière, Porte arrivée', 'REV 39 : manques nommés');
egal(es.cartouche.missingKeys.join(', '), 'profil de croisiere, portearr', 'REV 39 : manques par clé');
egal(sansPorte.portearr, undefined, 'REV 39 : porte vide non remplie');
/* consigne 008 · AUTO est une valeur pour les trois Profils, et pour eux
   seuls (briefing §0) : forme de la feuille EZY1805 LFBD-LFML REV 39 */
const F39auto = F39.replace('| 250/300/78 |', '| AUTO |').replace('| CI 19 |', '| AUTO |')
                   .replace('| 78/300/250 |', '| AUTO |').replace('| Porte arrivée | T1 |', '| Porte arrivée | NIL |');
P.api.extractValues(F39auto);
const ea = P.api.etat();
egal(ea.cartouche.resolues+'/'+ea.cartouche.total, '14/14', 'REV 39 : trois Profils à AUTO, 14/14');
egal(ea.cartouche.missing.join(', '), '', 'REV 39 : Profils à AUTO, aucun manque');
egal(ea.cartouche.unknown.length + ea.nonReconnues.length, 0, 'REV 39 : Profils à AUTO, aucun libellé inconnu');
P.api.extractValues(F39auto.replace('| Profil de descente (Descent) | AUTO |', '| Profil de descente (Descent) | auto |'));
egal(P.api.etat().cartouche.resolues, 14, 'REV 39 : « auto » en minuscules accepté sur un Profil');
P.api.extractValues(F39auto.replace('| A20N CFM |', '| AUTO |'));
const ev = P.api.etat();
egal(ev.cartouche.resolues+'/'+ev.cartouche.total, '13/14', 'REV 39 : Variante à AUTO reste un manque, 13/14');
egal(ev.cartouche.missing.join(', '), 'Variante ou cellule', 'REV 39 : Variante à AUTO nommée en manque');
P.api.extractValues(F39auto.replace('| Profil de croisière (Cruise) | AUTO |', '| Profil de croisière (Cruise) | |'));
egal(P.api.etat().cartouche.missing.join(', '), 'Profil de croisière', 'REV 39 : Profil vide reste un manque');
P.api.extractValues(F39auto.replace('| Profil de croisière (Cruise) | AUTO |', '| Profil de croisière (Cruise) | — |'));
egal(P.api.etat().cartouche.missing.join(', '), 'Profil de croisière', 'REV 39 : Profil à « — » reste un manque');
/* la feuille réelle, quand elle est là (Claude outputs/, hors git) */
const FEZY = 'Claude outputs/feuille_EZY1805_LFBD-LFML_REV39.md';
if(fs.existsSync(path.join(RACINE, FEZY))){
  P.api.extractValues(lire(FEZY));
  const ez = P.api.etat();
  egal(ez.formatLu, 'rev39', 'EZY1805 REV 39 : format lu');
  egal(ez.cartouche.resolues+'/'+ez.cartouche.total, '14/14', 'EZY1805 REV 39 : 14/14 ('+ez.cartouche.missing.join(', ')+')');
} else console.log('· '+FEZY+' absente : contrôle sur la feuille réelle SAUTÉ');
const sansTitres = P.api.extractValues(F39.replace('## ② Portes', '## Portes'));
ok(P.api.etat().sectionsAbsentes.some(s=> s.id === 'c2' && s.cases.join(' ') === ''), 'REV 39 : titre des portes modifié, cartouche ② signalé');
/* une feuille REV 38 complète se charge comme avant (REV 37 des archives) */
const v37 = P.api.extractValues(REV37), e37 = P.api.etat();
egal(e37.formatLu, 'complete', 'REV 37 : format complet');
egal(e37.cartouche && e37.cartouche.total, P.api.REQUIRED.length, 'REV 37 : jugée sur les '+P.api.REQUIRED.length+' cases obligatoires');
egal(P.api.REQUIRED.length, 48, 'cases obligatoires : 48 (Fuel Factor ne l\'est plus)');
egal(e37.cartouche && e37.cartouche.resolues, 48, 'REV 37 : toutes les cases obligatoires lues');

/* scanProse : la troisième colonne d'un tableau n'est pas une valeur */
ok(/152° \/ 119 NM/.test(REV37), 'REV 37 : « Faro, 152° / 119 NM depuis LPPT » en colonne 3');
const sansCart = REV37.replace(/\| Cap dégagement \|[^\n]*\n/, '').replace(/\| Distance dégagement \|[^\n]*\n/, '');
ok(sansCart !== REV37, 'REV 37 sans cap ni distance de dégagement au cartouche');
/* la prose du §2 cite Porto « (008° / 150 NM) » : on la retire aussi, pour
   que seule la colonne 3 puisse encore fournir un cap */
const sansProse = sansCart.replace(/Porto \(008° \/ 150 NM\)/, 'Porto');
ok(sansProse !== sansCart, 'REV 37 : la prose « Porto (008° / 150 NM) » retirée');
const v37b = P.api.extractValues(sansProse);
ok(v37b.degcap === undefined && v37b.degdist === undefined, 'scanProse ne lit plus la colonne 3 : cap et distance restent vides ('+v37b.degcap+' / '+v37b.degdist+')');
const prose = {}; P.api.scanProse('Dégagement LPFR, 152° / 119 NM depuis LPPT.', prose);
ok(prose.degcap === '152' && prose.degdist === '119', 'scanProse lit toujours la prose hors tableau');
const prose2 = {}; P.api.scanProse('| A | B |\n|---|---|\n| x | y |\n\n| Champ | Valeur | Note |\n|---|---|---|\n| Alterner | LPFR | 152° / 119 NM |', prose2);
ok(prose2.degcap === undefined, 'scanProse : rien lu dans la 3e colonne');

/* nature du document : titre, puis signature, puis l'ancien seuil */
egal(P.api.natureDocument(lire('briefing.md'), 0).nature, 'dossier', 'briefing.md : dossier (titre « BRIEFING PRÉ-VOL »), même à 0 renvoi');
egal(P.api.natureDocument(F39, 40).nature, 'feuille', 'feuille REV 39 : feuille (titre), même à 40 renvois');
egal(P.api.natureDocument(REV37, 40).nature, 'feuille', 'feuille REV 37 : feuille (titre)');
const sansH1 = F39.replace(/^# .*\n/, '');
egal(P.api.natureDocument(sansH1, 40).motif, 'porte, compagnie et type lus', 'feuille REV 39 sans titre : reconnue à sa signature');
egal(P.api.natureDocument('## §1 · x\n', 25).nature, 'dossier', 'sans titre ni signature : ancien seuil (25 renvois, 0 cellule)');
egal(P.api.natureDocument('## §1 · x\n', 5).nature, 'feuille', 'sans titre ni signature : ancien seuil (5 renvois)');

/* sources REV 39 : genre, référence et motif de chaque case du registre */
/* autobrkarr : lu dans l'OFP depuis le correctif 005 (brake_setting), badge OFP */
ok(!R.champ('autobrkarr').sources.genre && typeof R.champ('autobrkarr').sources.ofp === 'function', 'autobrkarr : source OFP (correctif 005)');
const REGLES = { autobrkdep:'§4', altinit:'§A.4', thrred:'§4', accel:'§4', da:'§A.4',
  vapp:'§6.2', inbound:'§A.4 et §6.6', bingo:'§3', mindiv:'§3', oew:'§9', clbinit:'§5.1', applisse:'§5.1', vfaf:'§5.1', vplancher:'§6.4' };
Object.keys(REGLES).forEach(k=>{
  const e = R.champ(k);
  ok(e.sources.genre === 'regle' && e.sources.ref === REGLES[k] && typeof e.sources.ofp === 'function', k+' : règle '+REGLES[k]);
});
['inbwpt','fuelfactor','modes'].forEach(k=>{
  const e = R.champ(k);
  ok(e.sources.genre === 'nil' && !!e.sources.motif && typeof e.sources.ofp === 'function', k+' : NIL motivé');
});
egal(R.champsOnglet('valeurs').filter(e=> typeof e.sources.ofp !== 'function').map(e=> e.id).join(' '), 'portedep portearr',
     'REV 39 : seules les deux portes ne viennent jamais de l\'import');

/* ------------------------------------------------------------
   5 · SOURCES OFP SUR LES FIXTURES
------------------------------------------------------------ */
const DOSSIER = path.join(RACINE, 'exemples_simbrief');
const fixtures = fs.existsSync(DOSSIER) ? fs.readdirSync(DOSSIER).filter(f=> /\.json$/i.test(f)) : [];
if(!fixtures.length){
  console.log('· exemples_simbrief/ sans fichier .json (fixtures hors git) : sources OFP sur DLH860 et N388SB SAUTÉES');
}else{
  console.log('· sources OFP sur '+fixtures.join(', '));
  fixtures.forEach(f=>{
    const n = OFP.ofpNormaliser(JSON.parse(fs.readFileSync(path.join(DOSSIER, f), 'utf8')));
    const d = OFP.ofpDerive(n);
    let appels = 0;
    C.filter(e=> typeof e.sources.ofp === 'function').forEach(e=>{
      try{ e.sources.ofp(d, { values:{}, sheet:null }); appels++; }
      catch(err){ ok(false, f+' · '+e.id+' : exception '+err.message); }
    });
    egal(appels, C.filter(e=> typeof e.sources.ofp === 'function').length, f+' : chaque source OFP appelée sans exception');
  });
}

console.log('\n'+passes+' contrôle'+(passes > 1 ? 's' : '')+' passé'+(passes > 1 ? 's' : '')+', '+
            echecs+' échec'+(echecs > 1 ? 's' : ''));
process.exit(echecs ? 1 : 0);
