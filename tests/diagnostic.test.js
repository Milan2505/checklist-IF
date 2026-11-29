/* ============================================================
   TESTS DU DIAGNOSTIC A COPIER (lot C)
   node tests/diagnostic.test.js : sans dependance, sortie 1 au moindre
   echec. Le bloc contient toutes ses sections, est du Markdown simple,
   et ne porte aucune valeur saisie a la main hors des alertes.
============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '..');
const lire = f=> fs.readFileSync(path.join(RACINE, f), 'utf8');
const D = require(path.join(RACINE, 'js/diagnostic.js'));
const A = require(path.join(RACINE, 'js/alertes.js'));
const OFP = require(path.join(RACINE, 'js/ofp.js'));

let passes = 0, echecs = 0;
function ok(cond, msg){ if(cond){ passes++; return; } echecs++; console.log('  ÉCHEC · '+msg); }
function egal(a, b, msg){ ok(a === b, msg+' : attendu « '+b+' », obtenu « '+a+' »'); }

const MAINTENANT = new Date(Date.UTC(2026, 10, 29, 15, 40));
const OFP_MIN = { v:1, callsign:'DLH860', type:'A20N', orig:'EDDM', dest:'LFMN', rwyDep:'08L', rwyArr:'22R',
  altn:'LFML', initAlt:35000, reg:'N251SB', m:{}, airac:'2611', genere:'2026-11-29T11:16:40Z',
  depart:'2026-11-29T15:00:00Z', metar:'LFMN 291030Z 33011KT 9999 FEW033 BKN200 11/00 Q1026 NOSIG' };

/* un etat construit : une saisie a la main citee par une alerte (v1),
   une autre qui ne l'est pas (zfw), une feuille, un OFP */
function bloc(extra){
  const p = Object.assign({
    values:{ v1:'152', vr:'150', v2:'158', zfw:'60977', piste:'26R', type:'A20N', pilotid:'1312837' },
    auto:{ vr:1, v2:1, piste:1, type:1 }, ofpVals:{}, rev:{ piste:'26R', type:'A20N' },
    ofp:OFP_MIN, feuille:true, maintenant:MAINTENANT,
    nonReconnues:[{ ligne:48, section:'③ Vitesses et trajectoire', texte:'| Vitesse d\'aproche | 142 |' }]
  }, extra || {});
  const ctx = A.controleContexte(p), al = A.controler(ctx);
  const obl = al.filter(a=> /^obligatoire_vide/.test(a.regle));
  return D.diagnosticTexte({
    version:'52', maintenant:MAINTENANT, navigateur:'Chrome 142 / Windows',
    vol:{ indicatif:'DLH860', orig:'EDDM', dest:'LFMN', type:ctx.type, fms:'FMS Airbus' },
    feuille:{ rev:'REV 27', heure:'15:12 UTC', nonReconnues:p.nonReconnues.length },
    ofp:{ heure:'15:14 UTC', genere:'11:16 UTC', airac:'2611', pilote:'1312837',
          reperes:D.diagReperes(p.ofp, OFP.OFP_REPERES) },
    alertes:al, nonReconnues:p.nonReconnues,
    obligatoires:{ onglet:ctx.onglet, ids:[].concat.apply([], obl.map(a=> a.champs.map(c=> c.id))) },
    erreurs:[{ heure:'15:14:02', message:'TypeError: x is undefined', source:'js/ofp.js:212' }],
    actions:[{ heure:'15:12', texte:'charger feuille feuille_test.md' }, { heure:'15:14', texte:'importer OFP 1312837 (200, 165 ko)' }]
  });
}

console.log('· sections');
const t = bloc();
const lignes = t.split('\n');
egal(lignes[0], '## Diagnostic checklist-IF', 'titre');
['- Page : v52, 2026-11-29 15:40 UTC, Chrome 142 / Windows', '- Vol : DLH860, EDDM→LFMN, A20N, FMS Airbus',
 '- Feuille REV : REV 27, chargée 15:12 UTC, 1 ligne non reconnue',
 '- OFP : importé 15:14 UTC, généré 11:16 UTC, AIRAC 2611, Pilot ID 1312837']
  .forEach(l=> ok(lignes.indexOf(l) >= 0, 'ligne d\'en-tête : '+l));
['### Alertes (', '### Lignes de la feuille non reconnues', '### Cases obligatoires vides (FMS Airbus)',
 '### Erreurs JavaScript capturées', '### Dernières actions', '### Extrait OFP (chemins utilisés par les alertes)', '### Repères OFP']
  .forEach(s=> ok(lignes.some(l=> l.indexOf(s) === 0), 'section : '+s));
ok(lignes.some(l=> /^- \[BLOQUANT\] v1_vr_v2 : V1 152 \/ VR 150 \/ V2 158 : ordre incohérent\. \(v1=152 manuel, vr=150 REV, v2=158 REV\)$/.test(l)),
   'alerte bloquante avec valeurs et sources');
ok(lignes.some(l=> l === '- l.48 (section ③ Vitesses et trajectoire) : « | Vitesse d\'aproche | 142 | »'), 'ligne non reconnue citée');
ok(lignes.some(l=> l === '- 15:14:02 TypeError: x is undefined (js/ofp.js:212)'), 'erreur JavaScript citée');
ok(lignes.some(l=> l === '- 15:14 importer OFP 1312837 (200, 165 ko)'), 'action citée');
ok(lignes.some(l=> l === '- origin.plan_rwy = "08L"'), 'extrait OFP : chemin cité par l\'alerte de piste');

console.log('· repères OFP');
{
  egal(OFP.OFP_REPERES.length, 10, 'dix chemins fixes');
  /* JSON construit : chaine, nombre, objet vide, chemin absent (weights.est_ldw) */
  const J = { atc:{ callsign:'DLH860' }, general:{ route_distance:'473', costindex:46, initial_altitude:'35000' },
    fuel:{ enroute_burn:'2858', plan_ramp:'5525' }, weights:{ est_zfw:'61657', est_tow:'66952' },
    origin:{ icao_code:'EDDM', plan_rwy:'08L' }, destination:{ icao_code:'LFMN', plan_rwy:{} } };
  const n = OFP.ofpNormaliser(J);
  const tr = bloc({ ofp:n }).split('\n');
  const i = tr.indexOf('### Repères OFP'), e = tr.findIndex(l=> l.indexOf('### Extrait OFP') === 0);
  ok(i > e && e >= 0, 'section « Repères OFP » après l\'extrait');
  egal(tr.slice(i + 1).filter(Boolean).join('\n'), [
    '- general.route_distance = "473"', '- fuel.enroute_burn = "2858"', '- fuel.plan_ramp = "5525"',
    '- weights.est_zfw = "61657"', '- weights.est_tow = "66952"', '- weights.est_ldw : absent du JSON',
    '- general.costindex = 46', '- general.initial_altitude = "35000"', '- origin.plan_rwy = "08L"',
    '- destination.plan_rwy = {}'].join('\n'), 'dix lignes, valeur brute du JSON, dans l\'ordre');
  egal(D.diagReperes(JSON.parse(JSON.stringify(n)), OFP.OFP_REPERES).join('|'), D.diagReperes(n, OFP.OFP_REPERES).join('|'),
       'repères gardés avec l\'OFP enregistré (aller-retour JSON du stockage)');
  const ancien = lignes.slice(lignes.indexOf('### Repères OFP') + 1).filter(Boolean);
  ok(ancien.length === 10 && ancien.every(l=> / : non gardé \(OFP importé avant la v58, à réimporter\)$/.test(l)),
     'OFP gardé avant la v58 : la section reste, dix lignes « non gardé »');
  const lb = OFP.ofpNormaliser(Object.assign({}, J, { params:{ units:'lbs' }, fuel:{ plan_ramp:'12180' } }));
  ok(D.diagReperes(lb, OFP.OFP_REPERES).indexOf('fuel.plan_ramp = "12180"') >= 0 && Math.round(lb.m.ramp) === 5525,
     'OFP en livres : repère brut 12180, masse convertie à part');
}

console.log('· Markdown');
ok(lignes.filter(Boolean).every(l=> /^#{2,3} /.test(l) || /^- /.test(l)), 'chaque ligne est un titre ou un élément de liste');
ok(!/<[a-z][^>]*>/i.test(t), 'aucune balise HTML');
egal((t.match(/`/g) || []).length % 2, 0, 'accents graves appariés');
egal(t.charAt(t.length - 1), '\n', 'fin de ligne finale');

console.log('· données');
ok(t.indexOf('60977') < 0, 'saisie à la main non citée par une alerte (ZFW 60977) : absente');
ok(lignes.filter(l=> l.indexOf('152') >= 0).every(l=> /^- \[/.test(l)), 'saisie à la main citée (V1 152) : seulement dans les alertes');
egal(lignes.filter(l=> l.indexOf('1312837') >= 0 && !/^- (OFP :|15:14 importer)/.test(l)).length, 0, 'Pilot ID : ligne OFP et journal seulement');
ok(t.indexOf('Q1026') < 0 && t.indexOf('33011KT') < 0, 'pas d\'OFP complet : METAR absent');
const vide = D.diagnosticTexte({ version:'52', maintenant:MAINTENANT, navigateur:'', vol:{}, feuille:null, ofp:null,
  alertes:[], nonReconnues:[], obligatoires:{ onglet:'', ids:[] }, erreurs:[], actions:[] });
ok(/- Vol : aucun\n- Feuille REV : aucune\n- OFP : aucun\n### Alertes \(0 bloquante, 0 avertissement, 0 info\)\n- aucune/.test(vide), 'page vide : sections présentes, « aucune »');
egal(vide.split('\n').filter(l=> /^### /.test(l)).length, 6, 'page vide : les six sections');

const DOSSIER = path.join(RACINE, 'exemples_simbrief');
const fixtures = fs.existsSync(DOSSIER) ? fs.readdirSync(DOSSIER).filter(f=> /\.json$/i.test(f)) : [];
if(!fixtures.length) console.log('· exemples_simbrief/ sans fichier .json (fixtures hors git) : contrôle sur un OFP réel SAUTÉ');
fixtures.forEach(f=>{
  const n = OFP.ofpNormaliser(JSON.parse(fs.readFileSync(path.join(DOSSIER, f), 'utf8')));
  const j = JSON.parse(fs.readFileSync(path.join(DOSSIER, f), 'utf8'));
  const b = bloc({ ofp:n, rev:{ piste:'26R', type:n.type } });
  ok(b.indexOf(n.metar) < 0 && (!n.route || b.indexOf(n.route) < 0), f+' : ni METAR ni route de l\'OFP dans le bloc');
  const r = b.split('\n'), i = r.indexOf('### Repères OFP');
  egal(r.slice(i + 1, i + 11).join('|'), OFP.OFP_REPERES.map(c=>{ const p = c.split('.');
    return '- '+c+' = '+JSON.stringify(j[p[0]][p[1]]); }).join('|'), f+' : repères à la valeur brute du JSON');
  console.log('  '+f+' : '+r.slice(i + 1, i + 11).map(l=> l.replace(/^- [a-z]+\./, '')).join(', '));
});

console.log('· journal, erreurs, ticket, version');
D.diagActions.length = 0; D.diagErreurs.length = 0;
for(let i = 0; i < 14; i++) D.diagAction('modifier v'+i, MAINTENANT);
D.diagAction('modifier v13', MAINTENANT);
egal(D.diagActions.length, 10, 'journal : 10 dernières actions');
egal(D.diagActions[0].texte, 'modifier v4', 'journal : les plus anciennes sortent');
for(let i = 0; i < 25; i++) D.diagErreur('Erreur '+i, 'js/x.js:'+i, MAINTENANT);
egal(D.diagErreurs.length, 20, 'erreurs : 20 dernières en mémoire');
egal(D.diagErreurs[19].heure, '15:40:00', 'erreurs : heure à la seconde');
const long = '## Diagnostic checklist-IF\n'+'- '+'x'.repeat(9000)+'\n';
const u = D.diagTicket(long, 'Diagnostic checklist-IF · DLH860');
ok(u.indexOf('https://github.com/Milan2505/checklist-IF/issues/new?title=') === 0, 'ticket : adresse du dépôt');
const corps = decodeURIComponent(u.split('&body=')[1]);
ok(corps.length <= D.DIAG_TICKET_MAX + 80 && /diagnostic complet copié dans le presse-papiers\)$/.test(corps), 'ticket : tronqué à 6 000 caractères, avec la mention');
const court = decodeURIComponent(D.diagTicket(t, 'x').split('&body=')[1]);
egal(court, t, 'ticket : bloc court repris tel quel');
egal(D.diagNavigateur('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36'),
     'Chrome 142 / Windows', 'navigateur : Chrome sous Windows');
egal(D.diagNavigateur('Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'),
     'Safari 18 / iPad', 'navigateur : Safari sur iPad');
const version = (lire('js/main.js').match(/const VERSION = '(\d+)'/) || [])[1];
const jetons = new Set((lire('index.html').match(/\?v=(\d+)/g) || []).map(x=> x.slice(3)));
ok(jetons.size === 1 && jetons.has(version), 'VERSION de main.js ('+version+') égale au jeton de cache ('+[...jetons].join(',')+')');
ok(/id="versionTag"/.test(lire('index.html')) && /el\.versionTag\.textContent = 'v'\+VERSION;/.test(lire('js/main.js')),
   'pastille de version du bandeau écrite depuis VERSION');
ok(!/class="[^"]*\brev-chip (doc|sheet|vide|ofp)\b/.test(lire('index.html')+lire('js/briefing.js')+lire('js/ofp.js')) &&
   !/^\.rev\{|^\.rev-chip\.(doc|sheet|vide|ofp)\{/m.test(lire('css/style.css')),
   'pastilles du bandeau : modificateurs chip-, sans collision avec .sheet ni .rev');

console.log('\n'+passes+' contrôle'+(passes > 1 ? 's' : '')+' passé'+(passes > 1 ? 's' : '')+', '+
            echecs+' échec'+(echecs > 1 ? 's' : ''));
process.exit(echecs ? 1 : 0);
