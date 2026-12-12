/* ============================================================
   TESTS DU MOTEUR DE CONTROLES (lot B)
   node tests/controles.test.js : sans dependance, sortie 1 au moindre
   echec. 1 · chaque regle declenchee au moins une fois sur un cas
   construit, sans fixture ; 1 bis · une cellule REV en texte d'attente
   sur une ligne FMS ne bloque jamais ; 1 ter · la feuille REV 37 SK2801
   (archives/) chargee seule : zero alerte bloquante ; puis un OFP au
   temps 2 (construit, et DLH860 si la fixture est la) : l'OFP reecrit
   les cases, la saisie reste, zero avertissement REV / OFP ; 2 · zero alerte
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
/* REV 39 · Fuel Factor n'est plus obligatoire (consigne 003, §B) : 48 */
ok(de(l, 'obligatoire_vide').length === 1 && de(l, 'obligatoire_vide')[0].champs.length === 48, 'feuille vide : 48 cases obligatoires vides, une alerte');
ok(!de(l, 'obligatoire_vide')[0].champs.some(c=> c.id === 'fuelfactor'), 'REV 39 : Fuel Factor hors des cases obligatoires');
egal((de(l, 'obligatoire_vide')[0] || {}).gravite, 'avertissement', 'case obligatoire de Valeurs vide : avertissement');

l = alertes({ feuille:true, values:{ type:'A20N' }, sectionsAbsentes:[{ id:'c3', titre:'Cartouche ③ · Vitesses et trajectoire', cases:['vapp'] }] });
egal(de(l, 'section_absente').length, 2, 'section absente : le cartouche ③, et la section SAISIE FMS du type');
ok(/Cartouche ③/.test(de(l, 'section_absente')[0].message) && de(l, 'section_absente')[0].champs[0].id === 'vapp', 'section absente : titre et case vide cités');

l = alertes({ feuille:true, values:{ type:'A20N' }, fmsFeuille:feuilleFms('airbus', { 'PERF TAKE OFF|V1':'NIL', 'F-PLN|Points en coordonnées':'4635N/01139E' }) });
const fv = de(l, 'obligatoire_vide_fms')[0] || { champs:[] };
ok(fv.gravite === 'bloquant' && fv.champs.length === 1 && fv.champs[0].id === 'airbus.perf_take_off.v1', 'ligne FMS obligatoire sans valeur : bloquant, V1 citée');
egal((de(l, 'coord_format')[0] || {}).gravite, 'bloquant', 'coordonnée avec lettre de longitude est : bloquant');
ok(!de(l, 'section_absente').length, 'section SAISIE FMS présente : pas d\'alerte');
/* REV 39 · feuille réduite : aucune section SAISIE FMS attendue */
l = alertes({ feuille:true, formatFeuille:'rev39', values:{ type:'A20N' } });
egal(de(l, 'section_absente').length, 0, 'feuille REV 39 sans SAISIE FMS : pas d\'alerte « section absente »');
l = alertes({ feuille:true, formatFeuille:'complete', values:{ type:'A20N' } });
egal(de(l, 'section_absente').length, 1, 'feuille REV 38 sans SAISIE FMS : alerte « section absente » gardée');

/* REV 39 · contrôle de ZFW (§A.4 « Masse à vide et ZFW ») : masse à vide
   de l'OFP contre masse à vide IF, seuil 500 kg */
l = alertes({ feuille:false, ofp:Object.assign({}, OFP_MIN, { m:{ oew:46000, payload:12833 } }), values:{} });
egal((de(l, 'oew_zfw')[0] || {}).gravite, 'avertissement', 'oew OFP 46 000, A20N IF 44 300 (registre §9) : avertissement');
ok(/Regénérer avec ZFW forcé à 57133 kg/.test((de(l, 'oew_zfw')[0] || {}).message || ''), 'ZFW à forcer : 44 300 + 12 833 = 57133 ('+((de(l, 'oew_zfw')[0] || {}).message)+')');
l = alertes({ feuille:false, ofp:Object.assign({}, OFP_MIN, { m:{ oew:44339, payload:12833 } }), values:{} });
egal(de(l, 'oew_zfw').length, 0, 'oew OFP 44 339, IF 44 300 : écart 39 kg, pas d\'alerte');
l = alertes({ feuille:false, ofp:Object.assign({}, OFP_MIN, { m:{ oew:44339, payload:12833 } }), values:{ oew:'43000' } });
ok(/forcé à 55833 kg/.test((de(l, 'oew_zfw')[0] || {}).message || ''), 'case Masse à vide IF saisie (43 000) : elle prime sur le registre');
l = alertes({ feuille:false, ofp:Object.assign({}, OFP_MIN, { type:'B738', m:{ oew:41000, payload:12000 } }), values:{} });
egal(de(l, 'oew_zfw').length, 0, 'type absent du registre §9 et case vide : pas de contrôle');

l = alertes({ feuille:true, values:{ type:'B738' } });
egal(de(l, 'type_inconnu').length, 1, 'type B738 : inconnu de fms_types.js');

/* coherence REV / OFP : toujours des infos (§A.4, l'OFP gagne d'office a
   l'import), calculees sur la valeur ACTUELLE de la case */
const REV6 = { piste:'26R', arrpiste:'04L', degag:'LFKJ', fl:'330', type:'A320', immat:'D-AINA' };
const AUTO6 = { piste:1, arrpiste:1, degag:1, fl:1, type:1, immat:1 };
const OFP6 = { piste:'08L', arrpiste:'22R', degag:'LFML', fl:'350', type:'A20N', immat:'N251SB' };
l = alertes({ feuille:true, ofp:OFP_MIN, values:OFP6, ofpVals:{ piste:1, arrpiste:1, degag:1, fl:1, type:1, immat:1 }, rev:REV6 });
['piste','arrpiste','degag','fl','type','immat'].forEach(k=>{
  const a = de(l, 'rev_ofp_'+k)[0];
  ok(a && a.gravite === 'info', 'case réécrite sur l\'OFP, feuille différente : info '+k);
});
egal((de(l, 'rev_ofp_piste')[0] || {}).message, 'Piste départ : la feuille annonçait 26R, OFP 08L retenu.', 'info qui rappelle la feuille');
/* valeur REV retablie par son badge, ou saisie a la main : info, jamais avertissement */
l = alertes({ feuille:true, ofp:OFP_MIN, values:Object.assign({}, OFP6, { piste:'26R' }), auto:{ piste:1 }, ofpVals:{ arrpiste:1 }, rev:REV6 });
egal((de(l, 'rev_ofp_piste')[0] || {}).message, 'Piste départ : 26R de la feuille REV gardé, 08L sur l\'OFP.', 'REV rétablie : info qui le dit');
egal((de(l, 'rev_ofp_piste')[0] || {}).gravite, 'info', 'REV rétablie : info');
l = alertes({ feuille:true, ofp:OFP_MIN, values:{ piste:'26L' }, rev:REV6 });
egal((de(l, 'rev_ofp_piste')[0] || {}).message, 'Piste départ : 26L saisi à la main, 08L sur l\'OFP.', 'saisie à la main différente de l\'OFP : message');
egal((de(l, 'rev_ofp_piste')[0] || {}).gravite, 'info', 'saisie à la main différente de l\'OFP : info');
l = alertes({ feuille:true, ofp:OFP_MIN, values:Object.assign({}, REV6), auto:AUTO6, rev:REV6 });
egal(l.filter(a=> /^rev_ofp_/.test(a.regle) && a.gravite !== 'info').length, 0, 'six cases REV différentes de l\'OFP : aucun avertissement');
/* feuille et OFP egaux, ou case vide : rien */
l = alertes({ feuille:true, ofp:OFP_MIN, values:{ piste:'08L', fl:'350' }, ofpVals:{ piste:1, fl:1 }, rev:{ piste:'08L', fl:'350' } });
ok(!de(l, 'rev_ofp_piste').length && !de(l, 'rev_ofp_fl').length, 'feuille et OFP égaux : pas d\'alerte');
l = alertes({ feuille:true, ofp:OFP_MIN, values:{}, rev:REV6 });
egal(l.filter(a=> /^rev_ofp_/.test(a.regle)).length, 0, 'case vide : pas d\'alerte REV / OFP');
l = alertes({ feuille:true, ofp:Object.assign({}, OFP_MIN, { origTransAlt:5000 }), values:{ trans:'6000' } });
egal((de(l, 'transition_ofp')[0] || {}).gravite, 'info', 'transition différente de l\'OFP : info');

/* plancher observe du type (§5.1) : Vref et Vapp de l'OFP relevees, une info */
l = alertes({ feuille:false, ofp:Object.assign({}, OFP_MIN, { type:'CRJX', ldgCond:{ flap:'45', vref:128 }, ldg:{ hw:6 } }), values:{} });
egal(de(l, 'plancher_type').map(a=> a.gravite+' '+a.champs[0].id).join(', '), 'info vref, info vapp', 'CRJX : Vref et Vapp relevées, deux infos');
egal((de(l, 'plancher_type')[1] || {}).message, 'Vapp : 133 kt sur l\'OFP, relevée à 143 kt, plancher observé du CRJX dans IF (vol ANE1279 du 23/10/2026, §5.1).',
     'plancher : message');
l = alertes({ feuille:false, ofp:Object.assign({}, OFP_MIN, { ldgCond:{ flap:'FULL', vref:128 }, ldg:{ hw:6 } }), values:{} });
egal(de(l, 'plancher_type').length, 0, 'A20N : aucun plancher observé, aucune info');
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
egal((de(l, 'reduction_acceleration')[0] || {}).gravite, 'avertissement', 'reduction_acceleration');
egal((de(l, 'transition_ofp')[0] || {}).gravite, 'info', 'transition_ofp : case contre OFP, info');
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

  /* temps 2 sur la feuille SK2801 (§A.4) : l'OFP reecrit les cases qu'il
     fournit, une saisie a la main faite avant l'import reste, la feuille
     reste visible en badge « REV x » sous chaque case qui differe, et
     aucune regle REV / OFP n'avertit ; l'AIRAC, si. */
  const CLES_V = R.champsOnglet('valeurs').map(e=> e.id);
  const ctxDe = (e, n)=> ({ values:e.values, auto:e.auto, ofpVals:e.ofpVals, rev:vals, ofp:n, feuille:true,
    fmsFeuille:etat.s ? etat.s.rows : null, nonReconnues:etat.nonReconnues, sectionsAbsentes:etat.sectionsAbsentes });
  const avantImport = ()=>{                 /* feuille chargee, puis ZFW tape a la main */
    const e = { values:Object.assign({}, vals, { zfw:'62000' }), auto:Object.assign({}, auto), ofpVals:{} };
    delete e.auto.zfw;
    return e;
  };
  const temps2 = (n, d, nom)=>{
    const ofpV = OFP.ofpValeurs(d);
    const r = OFP.ofpFusionValeurs(avantImport(), ofpV, CLES_V, vals);
    const cmp = OFP.ofpComparaisons(r, ofpV, vals);
    const sousRev = Object.keys(cmp).filter(k=> cmp[k].src === 'REV');
    const b = OFP.ofpBilan(r, ofpV, CLES_V, vals);
    const la = alertes(ctxDe(r, n)), ro = la.filter(a=> /^(rev_ofp_|transition_ofp)/.test(a.regle));
    console.log('  '+OFP.ofpBilanTexte(b));
    console.log('  REV / OFP : '+ro.map(a=> a.regle.replace('rev_ofp_', '')+' '+a.gravite).join(', ')+
                ' · '+A.ctrlCompte(la).bloquant+' bloquante(s), '+A.ctrlCompte(la).avertissement+' avertissement(s) · '+
                la.filter(a=> a.gravite === 'avertissement').map(a=> a.regle).join(' '));
    ok(Object.keys(ofpV).every(k=> ofpV[k] === null || k === 'zfw' || (r.values[k] === ofpV[k] && r.ofpVals[k])),
       nom+' : chaque case fournie par l\'OFP porte sa valeur et le badge OFP, sauf la saisie');
    ok(r.values.zfw === '62000' && !r.ofpVals.zfw && !r.auto.zfw, nom+' : saisie à la main préalable conservée');
    ok(CLES_V.every(k=> ofpV[k] !== null || !vals[k] || (r.values[k] === String(vals[k]).trim() && r.auto[k])),
       nom+' : cases non fournies par l\'OFP, valeur et badge REV');
    egal(sousRev.length, b.revDiff.length, nom+' : un badge « REV x » par case OFP différente de la feuille');
    ok(sousRev.length > 0 && sousRev.every(k=> cmp[k].v === String(vals[k]).trim()), nom+' : badges « REV x » à la valeur de la feuille');
    ok(Object.keys(cmp).every(k=> (cmp[k].src === 'REV') === !!r.ofpVals[k]), nom+' : « REV x » sous les cases OFP seulement, « OFP x » sous les autres');
    egal(ro.filter(a=> a.gravite !== 'info').length, 0, nom+' : aucun avertissement REV / OFP');
    ok(ro.some(a=> /la feuille annonçait .+, OFP .+ retenu\.$/.test(a.message)), nom+' : infos « la feuille annonçait …, OFP … retenu »');
    egal((de(la, 'airac_perime')[0] || {}).gravite, 'avertissement', nom+' : l\'AIRAC reste un avertissement');
    return { r:r, la:la, b:b, sousRev:sousRev };
  };

  /* un OFP du meme vol, construit ici : aucun OFP SK2801 dans
     exemples_simbrief/, et ce controle tourne aussi sur GitHub. Piste 12
     et FL380 la ou la feuille dit 22R et FL360 */
  console.log('· SK2801 chargée, OFP SK2801 construit (piste 12, FL380) importé');
  const nSk = { v:1, callsign:'SAS2801', type:'A20N', orig:'EKCH', dest:'LPPT', altn:'LPFR', reg:'LN-RGN',
    rwyDep:'12', rwyArr:'02', initAlt:38000, ci:25, pax:162, airline:'SAS', flightNumber:'2801',
    origElev:17, origTransAlt:5000, destElev:374, destTransAlt:4000, destTransLvl:60,
    cruiseMach:'0.78', climbProfile:'250/300/0.78', descentProfile:'0.78/290/250',
    airac:'2611', genere:'2026-11-29T10:00:00Z', depart:'2026-11-29T12:30:00Z',
    m:{ zfw:62500, ramp:11500, taxi:200, trip:7600, cont:380, altn:1500, reserve:1100, extra:720,
        tow:73800, ldw:66200, cargo:1800, payload:15100 },
    to:{ v1:141, vr:143, v2:147, flap:'1', thrust:'FLEX', flex:52, bleed:'ON', anti:'OFF', crs:124 },
    ldgCond:{ flap:'FULL', vref:133 }, ldg:{ id:'02', ils:'109.10', crs:23, hw:9 } };
  const sk = temps2(nSk, OFP.ofpDerive(nSk), 'SK2801 + OFP SK2801');
  ok(String(vals.piste).trim() === '22R' && sk.r.values.piste === '12' && sk.r.ofpVals.piste, 'SK2801 : piste 22R de la feuille, 12 de l\'OFP retenu, badge OFP');
  ok(Number(vals.fl) !== 380 && sk.r.values.fl === '380' && sk.r.ofpVals.fl, 'SK2801 : FL380 de l\'OFP retenu, badge OFP');
  ok(['v1','vr','v2','vref','vapp'].every(k=> sk.r.ofpVals[k]) && sk.r.values.v1 === '141' && sk.r.values.vref === '133' && sk.r.values.vapp === '138',
     'SK2801 : V1, VR, V2, Vref et Vapp de l\'OFP, badge OFP');
  ok(sk.sousRev.indexOf('piste') >= 0 && sk.sousRev.indexOf('fl') >= 0, 'SK2801 : badges « REV 22R » et « REV 360 » sous la piste et le niveau');
  egal((de(sk.la, 'rev_ofp_piste')[0] || {}).message, 'Piste départ : la feuille annonçait 22R, OFP 12 retenu.', 'SK2801 : info de la piste');

  /* meme parcours avec l'OFP DLH860 des fixtures (un autre vol, meme famille) */
  const fx = path.join(RACINE, 'exemples_simbrief/DLH860_EDDM-LFMN_A20N_v2.json');
  if(!fs.existsSync(fx)){
    console.log('· SK2801 + OFP DLH860 : fixture absente (hors git), contrôle SAUTÉ');
  }else{
    console.log('· SK2801 chargée, OFP DLH860 importé');
    const j = JSON.parse(fs.readFileSync(fx, 'utf8'));
    const n = OFP.ofpNormaliser(j), dd = OFP.ofpDerive(n);
    dd.pilotId = j.params.user_id;
    const dl = temps2(n, dd, 'SK2801 + OFP DLH860');
    egal(A.ctrlCompte(dl.la).bloquant, 0, 'SK2801 + OFP DLH860 : aucune alerte bloquante');
  }
}

/* ------------------------------------------------------------
   2 · LES DEUX FIXTURES, IMPORTEES PROPREMENT
------------------------------------------------------------ */
const OFP_MASSE_IF = t=>{ const e = require(path.join(RACINE, 'js/data/masses_vide.js')).masseVideType(t); return e ? e.kg : null; };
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
  ok(ctx.fms.length === (n.type === 'A388' ? 79 : 40), f+' : lignes FMS du type dans le contexte ('+ctx.fms.length+')');
  egal(de(la, 'oew_zfw').length, n.m && typeof n.m.oew === 'number' && Math.abs(n.m.oew - (OFP_MASSE_IF(n.type) || n.m.oew)) > 500 ? 1 : 0,
       f+' : contrôle de ZFW selon l\'écart réel');
  /* REV 39 · OFP SK2801 réel : oew 44 339, A20N IF 44 300, pas d'alerte ;
     copie à 46 000 : alerte, ZFW à forcer 44 300 + 12 833 = 57 133 */
  if(n.callsign === 'SAS2801'){
    egal(n.m.oew, 44339, f+' : weights.oew lu');
    egal(de(la, 'oew_zfw').length, 0, f+' : écart de 39 kg, pas d\'alerte ZFW');
    const j2 = JSON.parse(JSON.stringify(j)); j2.weights.oew = '46000';
    const n2 = OFP.ofpNormaliser(j2);
    const la2 = A.controler(A.controleContexte({ values:r.values, auto:{}, ofpVals:r.ofpVals, ofp:n2, feuille:false, maintenant:MAINTENANT }));
    ok(/Regénérer avec ZFW forcé à 57133 kg/.test((de(la2, 'oew_zfw')[0] || {}).message || ''),
       f+' : copie à oew 46 000, alerte « ZFW forcé à 57133 kg »');
  }
});

console.log('\n'+passes+' contrôle'+(passes > 1 ? 's' : '')+' passé'+(passes > 1 ? 's' : '')+', '+
            echecs+' échec'+(echecs > 1 ? 's' : ''));
process.exit(echecs ? 1 : 0);
