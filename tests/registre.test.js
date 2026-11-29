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
  vm.runInContext('this.api = { extractValues, normLabel, regFor, FIELDS, REGISTRE, '+
    'etat:()=>({ nonReconnues, sectionsAbsentes }) };', bac);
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
[['airbus', gabarit(lire('briefing.md'), /^###\s+2\.5\b/), 39],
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
