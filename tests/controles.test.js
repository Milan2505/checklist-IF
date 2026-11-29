/* ============================================================
   TESTS DU MOTEUR DE CONTROLES (lot B)
   node tests/controles.test.js : sans dependance, sortie 1 au moindre
   echec. 1 · chaque regle declenchee au moins une fois sur un cas
   construit, sans fixture ; 2 · zero alerte bloquante sur les deux OFP
   des fixtures importes proprement (sautes, et annonces, sans fixtures).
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

l = alertes({ feuille:true, ofp:OFP_MIN, values:{ type:'A320' },
  rev:{ piste:'26R', arrpiste:'04L', degag:'LFKJ', fl:'330', type:'A320', immat:'D-AINA' } });
['piste','arrpiste','degag','fl','type','immat'].forEach(k=>{
  const a = de(l, 'rev_ofp_'+k)[0];
  ok(a && a.gravite === 'avertissement', 'feuille et OFP diffèrent : '+k);
});
ok(/26R sur la feuille REV, 08L sur l'OFP/.test((de(l, 'rev_ofp_piste')[0] || {}).message), 'écart REV / OFP : les deux valeurs montrées');
l = alertes({ feuille:true, ofp:OFP_MIN, values:{}, rev:{ piste:'08L', fl:'350' } });
ok(!de(l, 'rev_ofp_piste').length && !de(l, 'rev_ofp_fl').length, 'feuille et OFP égaux : pas d\'alerte');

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
