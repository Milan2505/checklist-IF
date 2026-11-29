/* ============================================================
   TESTS DU MOTEUR DE CONTROLES (lot B)
   node tests/controles.test.js : sans dependance, sortie 1 au moindre
   echec. 1 · chaque regle declenchee au moins une fois sur un cas
   construit, sans fixture ; 1 bis · une cellule REV en texte d'attente
   sur une ligne FMS ne bloque jamais ; 1 ter · la feuille REV 37 SK2801
   (archives/) chargee seule : zero alerte bloquante ; 2 · zero alerte
   bloquante sur les deux OFP des fixtures importes proprement (sautes,
   et annonces, sans fixtures).
============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '..');
const C = require(path.join(RACINE, 'js/data/controles.js'));
const R = require(path.join(RACINE, 'js/data/registre_champs.js'));
const OFP = require(path.join(RACINE, 'js/ofp.js'));
const A = require(path.join(RACINE, 'js/alertes.js'));

let passes = 0, echecs = 0;
function ok(cond, msg){ if(cond){ passes++; return; } echecs++; console.log('  ÉCHEC · '+msg); }
function egal(a, b, msg){ ok(a === b, msg+' : attendu « '+b+' », obtenu « '+a+' »'); }

const MAINTENANT = new Date(Date.UTC(2026, 10, 29, 12, 0));
const CLES = R.champsOnglet('valeurs').map(e=> e.id);
const declenchees = new Set();
function alertes(p){
  const ctx = A.controleContexte(Object.assign({ maintenant:MAINTENANT }, p));
  const l = A.controler(ctx);
  l.forEach(a=> declenchees.add(a.regle));
  return l;
}
const de = (l, id)=> l.filter(a=> a.regle === id);

/* lignes FMS d'une feuille, construites sur le gabarit : toutes remplies,
   sauf celles qu'on veut tester */
function feuilleFms(famille, change){
  return R.champsFms(famille).map(e=> ({ page:e.section, champ:e.libelle,
    saisie: change[e.section+'|'+e.libelle] !== undefined ? change[e.section+'|'+e.libelle] : 'x' }));
}
/* un OFP normalise minimal, ecrit a la main (pas un JSON SimBrief) */
const OFP_MIN = { v:1, type:'A20N', orig:'EDDM', dest:'LFMN', rwyDep:'08L', rwyArr:'22R', altn:'LFML',
  initAlt:35000, reg:'N251SB', m:{}, airac:'2612', genere:'2026-11-29T11:00:00Z', depart:'2026-11-29T12:30:00Z' };

/* ------------------------------------------------------------
   1 · CHAQUE REGLE SUR UN CAS CONSTRUIT
------------------------------------------------------------ */
console.log('· règles sur des cas construits');
egal(C.cycleAirac(new Date(Date.UTC(2026, 7, 6))), '2608', 'AIRAC du 06/08/2026 (feuille REV 27 : « 06Aug26 to 02Sep26 »)');
egal(C.cycleAirac(new Date(Date.UTC(2026, 7, 5))), '2607', 'AIRAC du 05/08/2026');
egal(C.cycleAirac(MAINTENANT), '2612', 'AIRAC du 29/11/2026');
egal(C.cycleAirac(new Date(Date.UTC(2026, 0, 21))), '2513', 'AIRAC du 21/01/2026, dernier cycle de 2025');

let l = alertes({ feuille:true, values:{}, nonReconnues:[{ ligne:48, section:'③ Vitesses et trajectoire', texte:'| Vitesse d\'aproche | 142 |' }] });
ok(de(l, 'lignes_non_reconnues').length === 1 && /l\.48 \(③/.test(de(l, 'lignes_non_reconnues')[0].lignes[0]), 'ligne non reconnue : citée avec ligne et section');
egal((de(l, 'lignes_non_reconnues')[0] || {}).gravite, 'info', 'ligne non reconnue : info');
ok(de(l, 'obligatoire_vide').length === 1 && de(l, 'obligatoire_vide')[0].champs.length === 49, 'feuille vide : 49 cases obligatoires vides, une alerte');
egal((de(l, 'obligatoire_vide')[0] || {}).gravite, 'avertissement', 'case obligatoire de Valeurs vide : avertissement');

l = alertes({ feuille:true, values:{ type:'A20N' }, sectionsAbsentes:[{ id:'c3', titre:'Cartouche ③ · Vitesses et trajectoire', cases:['vapp'] }] });
egal(de(l, 'section_absente').length, 2, 'section absente : le cartouche ③, et la section SAISIE FMS du type');
ok(/Cartouche ③/.test(de(l, 'section_absente')[0].message) && de(l, 'section_absente')[0].champs[0].id === 'vapp', 'section absente : titre et case vide cités');

l = alertes({ feuille:true, values:{ type:'A20N' }, fmsFeuille:feuilleFms('airbus', { 'PERF TAKE OFF|V1':'NIL', 'F-PLN|Points en coordonnées':'4635N/01139E' }) });
const fv = de(l, 'obligatoire_vide_fms')[0] || { champs:[] };
ok(fv.gravite === 'bloquant' && fv.champs.length === 1 && fv.champs[0].id === 'airbus.perf_take_off.v1', 'ligne FMS obligatoire sans valeur : bloquant, V1 citée');
egal((de(l, 'coord_format')[0] || {}).gravite, 'bloquant', 'coordonnée avec lettre de longitude est : bloquant');
ok(!de(l, 'section_absente').length, 'section SAISIE FMS présente : pas d\'alerte');

l = alertes({ feuille:true, values:{ type:'B738' } });
egal(de(l, 'type_inconnu').length, 1, 'type B738 : inconnu de fms_types.js');

/* coherence REV / OFP : sur la valeur ACTUELLE de la case */
const REV6 = { piste:'26R', arrpiste:'04L', degag:'LFKJ', fl:'330', type:'A320', immat:'D-AINA' };
const AUTO6 = { piste:1, arrpiste:1, degag:1, fl:1, type:1, immat:1 };
l = alertes({ feuille:true, ofp:OFP_MIN, values:Object.assign({}, REV6), auto:AUTO6, rev:REV6 });
['piste','arrpiste','degag','fl','type','immat'].forEach(k=>{
  const a = de(l, 'rev_ofp_'+k)[0];
  ok(a && a.gravite === 'avertissement', 'case REV différente de l\'OFP : avertissement '+k);
});
egal((de(l, 'rev_ofp_piste')[0] || {}).message, 'Piste départ : 26R sur la feuille REV, 08L sur l\'OFP.', 'écart REV / OFP : les deux valeurs montrées');
/* cases alignees sur l'OFP (Tout aligner : marque 2) : plus d'avertissement, une info */
const ALIGNE = { piste:'08L', arrpiste:'22R', degag:'LFML', fl:'350', type:'A20N', immat:'N251SB' };
l = alertes({ feuille:true, ofp:OFP_MIN, values:ALIGNE, ofpVals:{ piste:2, arrpiste:2, degag:2, fl:2, type:2, immat:2 }, rev:REV6 });
egal(l.filter(a=> /^rev_ofp_/.test(a.regle) && a.gravite !== 'info').length, 0, 'cases alignées sur l\'OFP : aucun avertissement REV / OFP');
egal((de(l, 'rev_ofp_piste')[0] || {}).message, 'Piste départ : la feuille REV annonçait 26R, OFP 08L retenu.', 'case alignée : info qui rappelle la feuille');
egal((de(l, 'rev_ofp_piste')[0] || {}).gravite, 'info', 'case alignée : info');
/* une seule case alignee par son badge : les autres restent en avertissement */
l = alertes({ feuille:true, ofp:OFP_MIN, values:Object.assign({}, REV6, { piste:'08L' }), auto:Object.assign({}, AUTO6, { piste:0 }), ofpVals:{ piste:2 }, rev:REV6 });
ok((de(l, 'rev_ofp_piste')[0] || {}).gravite === 'info' && (de(l, 'rev_ofp_arrpiste')[0] || {}).gravite === 'avertissement', 'badge cliqué sur la piste seule : piste en info, arrivée en avertissement');
/* saisie a la main differente de l'OFP : avertissement qui le dit */
l = alertes({ feuille:true, ofp:OFP_MIN, values:{ piste:'26L' }, rev:REV6 });
egal((de(l, 'rev_ofp_piste')[0] || {}).message, 'Piste départ : 26L saisi à la main, 08L sur l\'OFP.', 'saisie à la main différente de l\'OFP : avertissement');
/* feuille et OFP egaux, ou case vide : rien */
l = alertes({ feuille:true, ofp:OFP_MIN, values:{ piste:'08L', fl:'350' }, auto:{ piste:1, fl:1 }, rev:{ piste:'08L', fl:'350' } });
ok(!de(l, 'rev_ofp_piste').length && !de(l, 'rev_ofp_fl').length, 'feuille et OFP égaux : pas d\'alerte');
l = alertes({ feuille:true, ofp:OFP_MIN, values:{}, rev:REV6 });
egal(l.filter(a=> /^rev_ofp_/.test(a.regle)).length, 0, 'case vide : pas d\'alerte REV / OFP');

l = alertes({ feuille:true, values:{ v1:'152', vr:'150', v2:'158', vref:'135', vapp:'160' } });
egal((de(l, 'v1_vr_v2')[0] || {}).message, 'V1 152 / VR 150 / V2 158 : ordre incohérent.', 'V1 > VR : message');
egal((de(l, 'v1_vr_v2')[0] || {}).gravite, 'bloquant', 'V1 > VR : bloquant');
egal(de(l, 'vapp_vref').length, 1, 'VAPP = VREF + 25');
l = alertes({ feuille:true, values:{ v1:'140', vr:'150', v2:'300' } });
ok(de(l, 'vitesse_bornes').some(a=> a.champs[0].id === 'v2'), 'V2 300 hors bornes');
ok(!de(l, 'v1_vr_v2').length, 'V1 ≤ VR ≤ V2 : pas d\'alerte d\'ordre');

l = alertes({ feuille:true, ofp:Object.assign({}, OFP_MIN, { max:{ tow:70000, ldw:60000, zfw:50000 } }),
  values:{ tow:'71000', lw:'61000', zfw:'51000', bloc:'3000', trip:'2858', mindiv:'1892', bingo:'2500' } });
['tow_max','lw_max','zfw_max','bloc_minimum'].forEach(id=> egal((de(l, id)[0] || {}).gravite, 'bloquant', id));
egal(de(l, 'lw_tow_trip').length, 1, 'LW loin de TOW − trip');
egal((de(l, 'bingo_mindiv')[0] || {}).gravite, 'info', 'BINGO différent de MIN DIV + 5 % : info');
l = alertes({ feuille:true, values:{ bingo:'1987', mindiv:'1892', lw:'64094', tow:'66952', trip:'2858' } });
ok(!de(l, 'bingo_mindiv').length && !de(l, 'lw_tow_trip').length, 'valeurs cohérentes de DLH860 : pas d\'alerte');

l = alertes({ feuille:true, ofp:Object.assign({}, OFP_MIN, { origTransAlt:5000, tocTrackMag:239, airac:'2611',
  genere:'2026-11-28T10:00:00Z', depart:'2026-11-29T08:00:00Z' }),
  values:{ thrred:'4500', accel:'3000', trans:'6000', fl:'350' } });
['reduction_acceleration','transition_ofp'].forEach(id=> egal((de(l, id)[0] || {}).gravite, 'avertissement', id));
egal((de(l, 'niveau_parite')[0] || {}).gravite, 'info', 'FL350 impair au 239° : info');
ok(/2611 de l'OFP ; cycle en vigueur : 2612/.test((de(l, 'airac_perime')[0] || {}).message), 'AIRAC 2611 périmé le 29/11/2026');
egal((de(l, 'ofp_ancien')[0] || {}).gravite, 'info', 'OFP généré il y a 26 h : info');
egal((de(l, 'eobt_passe')[0] || {}).gravite, 'info', 'EOBT passé de 4 h : info');

C.CONTROLES.forEach(r=> ok(declenchees.has(r.id), 'règle déclenchée au moins une fois : '+r.id));
ok(!declenchees.has('undefined'), 'aucune règle sans identifiant');

/* chaque case citee porte sa valeur et sa source */
l = alertes({ feuille:true, values:{ v1:'152', vr:'150', v2:'158' }, auto:{ v1:1 }, ofpVals:{ v2:1 } });
const cs = (de(l, 'v1_vr_v2')[0] || { champs:[] }).champs;
egal(cs.map(c=> c.id+'='+c.valeur+' '+c.source).join(', '), 'v1=152 REV, vr=150 manuel, v2=158 OFP', 'cases citées : valeur et source');

/* ------------------------------------------------------------
   1 bis · TEXTES D'ATTENTE DE LA FEUILLE REV SUR LES LIGNES FMS
   Une cellule REV qui ne ressemble pas a la valeur attendue n'est ni
   validee ni bloquante : au plus une info « en attente de l'OFP ».
------------------------------------------------------------ */
console.log('· textes d\'attente de la feuille sur les lignes FMS');
const coord = cell=> de(alertes({ feuille:true, values:{ type:'A20N' },
  fmsFeuille:feuilleFms('airbus', { 'F-PLN|Points en coordonnées':cell }) }), 'coord_format');
[['vide', 0, null], ['NIL', 0, null], ['format 0911N/12434, sinon vide', 1, 'info'], ['points de l\'OFP à saisir un par un, sinon vide', 1, 'info'],
 ['sinon vide', 1, 'info'], ['contrôle : coordonnées de l\'OFP', 1, 'info'], ['4635N/01139', 0, null], ['0911N/12434 4635N/01139', 0, null],
 ['4635N/01139E', 1, 'bloquant'], ['4635N/0113', 1, 'bloquant']].forEach(([cell, n, g])=>{
  const a = coord(cell);
  ok(a.length === n && (!g || a[0].gravite === g), 'cellule « '+cell+' » : '+(n ? g : 'aucune alerte')+' (obtenu '+a.map(x=> x.gravite).join(',')+')');
});
ok(/en attente de l'OFP \(« format 0911N\/12434, sinon vide »\)/.test((coord('format 0911N/12434, sinon vide')[0] || {}).message), 'info : « en attente de l\'OFP », texte cité');
egal(C.ctrlFmsCellule({ cell:'abc', source:'OFP' }, ()=> false).etat, 'valeur', 'valeur venue de l\'OFP : toujours contrôlée');
egal(C.ctrlFmsCellule({ cell:'abc', source:'REV' }, ()=> false).etat, 'attente', 'cellule REV qui ne ressemble pas : en attente');
egal(C.ctrlFmsCellule({ cell:'contrôle : vide', source:'REV' }, ()=> true).etat, 'vide', 'cellule « vide » : rien à contrôler');

/* toutes les lignes FMS des deux gabarits remplies de leur texte de methode
   (colonne « Contenu de la cellule Saisie ») : aucune regle ne bloque */
function gabaritTextes(fichier, titre){
  const l = fs.readFileSync(path.join(RACINE, fichier), 'utf8').replace(/\r\n/g, '\n').split('\n');
  const d = l.findIndex(x=> titre.test(x)), out = {};
  let k = d + 1;
  while(k < l.length && !/^\s*\|/.test(l[k])) k++;
  for(k += 2; k < l.length && /^\s*\|/.test(l[k]); k++){
    const c = l[k].trim().replace(/^\||\|$/g, '').split('|').map(x=> x.trim());
    out[c[0]+'|'+c[1]] = c[2];
  }
  return out;
}
[['airbus', 'A20N', gabaritTextes('briefing.md', /^###\s+2\.5\b/)], ['a380', 'A388', gabaritTextes('page_A380-800_FMS.md', /^##\s+15\./)]]
  .forEach(([f, type, textes])=>{
    const la = alertes({ feuille:true, values:{ type:type }, fmsFeuille:feuilleFms(f, textes) });
    const b = la.filter(a=> a.gravite === 'bloquant' && a.champs.some(c=> /^(airbus|a380)\./.test(c.id)));
    egal(b.length, 0, f+' : lignes FMS en texte d\'attente du gabarit, aucune alerte bloquante ('+b.map(a=> a.regle).join(' ')+')');
  });

/* ------------------------------------------------------------
   1 ter · FEUILLE REV 37 SK2801 CHARGEE SEULE
   Lue par le parseur et la section SAISIE FMS de la page, sans OFP.
------------------------------------------------------------ */
{
  console.log('· feuille SK2801 EKCH-LPPT (REV 37) chargée seule');
  const vm = require('vm');
  const bac = { console:{ log(){}, info(){}, warn(){}, error(){} }, window:{} };
  vm.createContext(bac);
  ['js/data/registre_champs.js', 'js/data/fields.js', 'js/data/fms_types.js', 'js/parser/registre.js', 'js/parser/labels.js',
   'js/parser/validate.js', 'js/parser/tables.js', 'js/parser/extract.js', 'js/fms.js']
    .forEach(f=> vm.runInContext(fs.readFileSync(path.join(RACINE, f), 'utf8'), bac));
  bac.__t = fs.readFileSync(path.join(RACINE, 'archives/feuille_simbrief_SK2801_EKCH_LPPT_REV37.md'), 'utf8');
  const vals = vm.runInContext('extractValues(__t)', bac);
  const etat = vm.runInContext('({ nonReconnues, sectionsAbsentes, s:saisieFms(__t, fmsSectionMotif("airbus")) })', bac);
  const auto = {}; Object.keys(vals).forEach(k=> auto[k] = 1);
  ok(etat.s && etat.s.rows.length === 39, 'SK2801 : section SAISIE FMS A20N lue, 39 lignes');
  const la = alertes({ values:vals, auto:auto, rev:vals, feuille:true, fmsFeuille:etat.s ? etat.s.rows : null,
                       nonReconnues:etat.nonReconnues, sectionsAbsentes:etat.sectionsAbsentes });
  const c = A.ctrlCompte(la);
  console.log('  '+c.bloquant+' bloquante(s), '+c.avertissement+' avertissement(s), '+c.info+' info(s) · '+la.map(a=> a.regle).join(' '));
  egal(c.bloquant, 0, 'SK2801 chargée seule : aucune alerte bloquante');
  egal((de(la, 'coord_format')[0] || {}).gravite, 'info', 'SK2801 : « format 0911N/12434, sinon vide » en info, en attente de l\'OFP');

  /* SK2801 chargee, OFP importe (DLH860, meme famille A320), Tout aligner :
     plus aucun avertissement REV / OFP ; l'AIRAC reste un avertissement */
  const fx = path.join(RACINE, 'exemples_simbrief/DLH860_EDDM-LFMN_A20N_v2.json');
  if(!fs.existsSync(fx)){
    console.log('· SK2801 + OFP + Tout aligner : fixture DLH860 absente (hors git), contrôle SAUTÉ');
  }else{
    console.log('· SK2801 chargée, OFP DLH860 importé, puis Tout aligner');
    const j = JSON.parse(fs.readFileSync(fx, 'utf8'));
    const n = OFP.ofpNormaliser(j), dd = OFP.ofpDerive(n);
    dd.pilotId = j.params.user_id;
    const ofpV = OFP.ofpValeurs(dd), cles = R.champsOnglet('valeurs').map(e=> e.id);
    const ctxDe = e=> ({ values:e.values, auto:e.auto, ofpVals:e.ofpVals, rev:vals, ofp:n, feuille:true,
      fmsFeuille:etat.s ? etat.s.rows : null, nonReconnues:etat.nonReconnues, sectionsAbsentes:etat.sectionsAbsentes });
    const importe = OFP.ofpFusionValeurs({ values:Object.assign({}, vals), auto:auto, ofpVals:{} }, ofpV, cles);
    const avant = alertes(ctxDe(importe)).filter(a=> /^rev_ofp_/.test(a.regle));
    console.log('  après import : '+avant.map(a=> a.regle.replace('rev_ofp_', '')+' '+a.gravite.slice(0, 5)).join(', '));
    ok(avant.some(a=> a.gravite === 'avertissement'), 'après import, avant alignement : écarts REV / OFP en avertissement');
    const aligne = OFP.ofpAligner(importe, ofpV, cles);
    const apres = alertes(ctxDe(aligne));
    const ro = apres.filter(a=> /^rev_ofp_/.test(a.regle));
    console.log('  après Tout aligner : '+ro.map(a=> a.regle.replace('rev_ofp_', '')+' '+a.gravite).join(', ')+
                ' · '+A.ctrlCompte(apres).bloquant+' bloquante(s)');
    egal(ro.filter(a=> a.gravite !== 'info').length, 0, 'SK2801 + OFP + Tout aligner : aucun avertissement REV / OFP');
    ok(ro.length > 0 && ro.every(a=> /la feuille REV annonçait .+, OFP .+ retenu\.$/.test(a.message)), 'après alignement : des infos « la feuille REV annonçait …, OFP … retenu »');
    egal((de(apres, 'airac_perime')[0] || {}).gravite, 'avertissement', 'après alignement : l\'AIRAC reste un avertissement');
    egal(A.ctrlCompte(apres).bloquant, 0, 'après alignement : aucune alerte bloquante');
  }
}

/* ------------------------------------------------------------
   2 · LES DEUX FIXTURES, IMPORTEES PROPREMENT
------------------------------------------------------------ */
const DOSSIER = path.join(RACINE, 'exemples_simbrief');
const fixtures = fs.existsSync(DOSSIER) ? fs.readdirSync(DOSSIER).filter(f=> /\.json$/i.test(f)).sort() : [];
if(!fixtures.length){
  console.log('· exemples_simbrief/ sans fichier .json (fixtures hors git) : contrôles sur DLH860 et N388SB SAUTÉS');
}else fixtures.forEach(f=>{
  const j = JSON.parse(fs.readFileSync(path.join(DOSSIER, f), 'utf8'));
  const n = OFP.ofpNormaliser(j), d = OFP.ofpDerive(n);
  d.pilotId = j.params.user_id;
  const r = OFP.ofpFusionValeurs({ values:{}, auto:{}, ofpVals:{} }, OFP.ofpValeurs(d), CLES);
  const ctx = A.controleContexte({ values:r.values, auto:{}, ofpVals:r.ofpVals, ofp:n, feuille:false, maintenant:MAINTENANT });
  const la = A.controler(ctx), c = A.ctrlCompte(la);
  console.log('· '+f+' : '+c.bloquant+' bloquante(s), '+c.avertissement+' avertissement(s), '+c.info+' info(s) · '+
              la.map(a=> a.regle).join(' '));
  egal(c.bloquant, 0, f+' : aucune alerte bloquante');
  ok(ctx.fms.length === (n.type === 'A388' ? 79 : 39), f+' : lignes FMS du type dans le contexte');
});

console.log('\n'+passes+' contrôle'+(passes > 1 ? 's' : '')+' passé'+(passes > 1 ? 's' : '')+', '+
            echecs+' échec'+(echecs > 1 ? 's' : ''));
process.exit(echecs ? 1 : 0);
