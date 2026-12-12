/* ============================================================
   TESTS DU DECODEUR OFP SIMBRIEF
   node tests/ofp_decode.test.js : sans dependance, sortie 1 au moindre
   echec. Lit les fixtures locales de exemples_simbrief/ (hors git).
   1 · libelles et modes des deux tables, relus dans les gabarits ;
   2 · chaque *.json : nombre de lignes, cellules, barres, masses ;
   3 · DLH860 EDDM-LFMN (A20N) et N388SB LFPG-DXXX (A388) : valeurs
       relevees dans l'OFP texte LIDO du meme vol ;
   4 · tolerance de forme (json=1, degagement en objet, TLR absent),
       sur des copies modifiees des fixtures, jamais un JSON fabrique ;
   5 · la section exportee, relue par saisieFms de js/fms.js.
============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RACINE = path.join(__dirname, '..');
const MAP = require(path.join(RACINE, 'js/data/ofp_map.js'));
const OFP = require(path.join(RACINE, 'js/ofp.js'));

let passes = 0, echecs = 0;
function ok(cond, msg){
  if(cond){ passes++; return; }
  echecs++;
  console.log('  ÉCHEC · '+msg);
}
function egal(obtenu, attendu, msg){
  ok(obtenu === attendu, msg+' : attendu « '+attendu+' », obtenu « '+obtenu+' »');
}
const lire = f=> fs.readFileSync(path.join(RACINE, f), 'utf8').replace(/\r\n/g, '\n');
const sansControle = v=> String(v).replace(/^contrôle\s*:\s*/, '');
/* valeur d'une ligne, sans le prefixe « contrôle : » */
function val(L, page, champ){
  const r = L.rows.find(x=> x.page === page && x.champ === champ);
  return r ? sansControle(r.cell) : '(ligne absente : '+page+' · '+champ+')';
}

/* ------------------------------------------------------------
   1 · LES TABLES CONTRE LES GABARITS
   Tableau a trois colonnes sous le titre, lu tel quel. Mode : le
   gabarit dit « contrôle : » pour une valeur importee, « texte fixe : »
   pour un texte a reprendre mot pour mot.
------------------------------------------------------------ */
function gabarit(txt, titre){
  const l = txt.split('\n');
  const d = l.findIndex(x=> titre.test(x));
  const rows = [];
  if(d < 0) return rows;
  let k = d + 1;
  while(k < l.length && !/^\s*\|/.test(l[k])) k++;
  for(k += 2; k < l.length && /^\s*\|/.test(l[k]); k++){
    const c = l[k].trim().replace(/^\||\|$/g, '').split('|').map(x=> x.trim());
    rows.push({ p:c[0], c:c[1], cell:c[2] });
  }
  return rows;
}
function compareGabarit(nom, map, rows){
  console.log('· '+nom+' : '+map.length+' entrées, '+rows.length+' lignes au gabarit');
  egal(map.length, rows.length, nom+' : nombre de lignes');
  rows.forEach((g, i)=>{
    const e = map[i];
    if(!e){ ok(false, nom+' ligne '+(i+1)+' absente de la table'); return; }
    egal(e.p, g.p, nom+' ligne '+(i+1)+' : page');
    egal(e.c, g.c, nom+' ligne '+(i+1)+' : champ');
    if(/^contrôle\s*:/.test(g.cell))
      egal(e.m, 'controle', nom+' ligne '+(i+1)+' ('+g.c+') : mode');
    else
      ok(e.m !== 'controle', nom+' ligne '+(i+1)+' ('+g.c+') : le gabarit ne dit pas « contrôle : »');
    const fixe = g.cell.match(/^texte fixe\s*:\s*(.*)$/);
    if(fixe){
      egal(e.m, 'fixe', nom+' ligne '+(i+1)+' ('+g.c+') : mode');
      egal(e.v, fixe[1], nom+' ligne '+(i+1)+' ('+g.c+') : texte fixe');
    }
  });
}
compareGabarit('A320 · §2.5 de briefing.md', MAP.OFP_MAP_A320,
  gabarit(lire('briefing.md'), /^###\s+2\.5\b/));
compareGabarit('A388 · §15 de page_A380-800_FMS.md', MAP.OFP_MAP_A388,
  gabarit(lire('page_A380-800_FMS.md'), /^##\s+15\./));

/* ------------------------------------------------------------
   2 · CHAQUE FIXTURE
------------------------------------------------------------ */
/* « / » admis seulement dans ces formats, sur la valeur entiere */
const BARRE_OK = [
  /^FL\d{3}\/-?\d{1,2}$/,                                          /* FL###/<temp> */
  /^[A-Z]{1,3}\d{1,4}[A-Z]?\/[A-Z0-9]{2,5}( [A-Z]{1,3}\d{1,4}[A-Z]?\/[A-Z0-9]{2,5})*$/, /* VIA/TO */
  /^[A-Z0-9]{2,11}\/FL\d{3}( [A-Z0-9]{2,11}\/FL\d{3})*$/,            /* FIX/FL### */
  /^\d{4}[NS]\/\d{5}W?$/,                                           /* coordonnées */
  /^250 \/ 10000$/,                                                 /* CLB SPD LIM */
  /^(\d{3}|VRB)\/\d{2,3}$/,                                         /* vent METAR ddd/ff */
  /^OFF\/APU$/                                                      /* PACKS, valeur du gabarit §15 */
];
const MASSES = ['ZFW','BLOCK','TAXI','RTE RSV','FINAL','MIN FUEL AT DEST','TRIP','TOW','LW','EXTRA'];
const ctxVide = { values:{}, sheet:null };

const DOSSIER = path.join(RACINE, 'exemples_simbrief');
const fichiers = fs.existsSync(DOSSIER) ? fs.readdirSync(DOSSIER).filter(f=> /\.json$/i.test(f)).sort() : [];
/* exemples_simbrief/ est hors git (Pilot ID, noms) : sur GitHub, les
   controles sur les vols sont sautes, et la sortie le dit. En local, les
   deux fixtures sont exigees. */
const SANS_FIXTURES = fichiers.length === 0;
if(SANS_FIXTURES)
  console.log('· exemples_simbrief/ sans fichier .json (fixtures hors git) : contrôles sur les vols DLH860 et N388SB SAUTÉS');
const parIndicatif = {};

fichiers.forEach(f=>{
  const j = JSON.parse(fs.readFileSync(path.join(DOSSIER, f), 'utf8'));
  const n = OFP.ofpNormaliser(j);
  ok(!!n, f+' : OFP non reconnu');
  if(!n) return;
  const table = OFP.ofpTable(n.type);
  const L = OFP.ofpLignes(n, ctxVide);
  console.log('· '+f+' : type '+n.type+', table '+table+', '+(L ? L.rows.length : 0)+' lignes');
  ok(table === 'A320' || table === 'A388', f+' : type '+n.type+' sans gabarit');
  if(!L) return;
  egal(L.rows.length, table === 'A388' ? 79 : 40, f+' : nombre de lignes');
  L.rows.forEach((r, i)=>{
    const c = r.cell, v = sansControle(c), ou = f+' ligne '+(i+1)+' ('+r.page+' · '+r.champ+')';
    ok(typeof c === 'string' && c.trim() !== '' && v.trim() !== '', ou+' : cellule vide');
    ok(c.indexOf('|') < 0, ou+' : barre verticale dans « '+c+' »');
    if(v.indexOf('/') >= 0 && r.mode !== 'fixe')
      ok(BARRE_OK.some(re=> re.test(v)), ou+' : « / » hors format autorisé dans « '+v+' »');
    if(MASSES.indexOf(r.champ) >= 0 || (r.page === 'FUEL&LOAD' && r.champ === 'ALTN'))
      ok(v === 'NIL' || /^\d+\.\d$/.test(v), ou+' : masse hors tonnes à une décimale : « '+v+' »');
  });
  const d = OFP.ofpDerive(n);
  if(d.v1 && d.vr && d.v2)
    ok(+d.v1 <= +d.vr && +d.vr <= +d.v2, f+' : V1 <= VR <= V2 ('+d.v1+' '+d.vr+' '+d.v2+')');
  parIndicatif[n.callsign] = { n:n, j:j, d:d, L:L };
});

/* ------------------------------------------------------------
   3 · VALEURS RELEVEES DANS LE TEXTE LIDO DU MEME VOL
   Les lignes absentes du gabarit A320 (carburant detaille, GA, METAR...)
   se lisent par la table A388 appliquee au meme OFP : memes fonctions.
------------------------------------------------------------ */
function verifier(nom, L, attendus){
  Object.keys(attendus).forEach(k=>{
    const [page, champ] = k.split(' · ');
    egal(val(L, page, champ), attendus[k], nom+' · '+k);
  });
}

/* chaque fixture est exigee seulement si son fichier est la : le depot
   local peut n'en porter qu'une partie (12/12/2026 : seul l'OFP SK2801) */
const fixtureLa = re=> fichiers.some(f=> re.test(f));
const dlh = parIndicatif.DLH860;
if(!fixtureLa(/DLH860/i)) console.log('· fixture DLH860 absente (hors git) : contrôles DLH860 SAUTÉS');
ok(!fixtureLa(/DLH860/i) || !!dlh, 'fixture DLH860 présente mais illisible');
if(dlh){
  console.log('· DLH860 EDDM-LFMN, A20N : valeurs du LIDO');
  verifier('DLH860', dlh.L, {
    'INIT · FROM':'EDDM', 'INIT · TO':'LFMN', 'INIT · ALTN':'LFML', 'INIT · FLT NBR':'DLH860',
    'INIT · COST INDEX':'46', 'INIT · CRZ FL':'FL350', 'INIT · CRZ TEMP':'-58',
    'INIT 2/2 · ZFW':'61.7', 'INIT 2/2 · BLOCK':'5.5',
    'PERF TAKE OFF · RWY':'08L', 'PERF TAKE OFF · V1':'162', 'PERF TAKE OFF · VR':'162',
    'PERF TAKE OFF · V2':'163', 'PERF TAKE OFF · FLAPS/THS':'1', 'PERF TAKE OFF · FLEX TO TEMP':'67',
    'DEPARTURE · RWY':'08L', 'DEPARTURE · SID':'TURB7Q', 'DEPARTURE · TRANS':'NONE',
    'AIRWAYS · Route':'Y107/TOBSO Z185/BORDI',
    'F-PLN · Points hors airway':'BAKOR ATPED LUSIL EVANO ENOBA',
    'F-PLN · Points en coordonnées':'4635N/01139',
    'ARRIVAL · APPR':'vide', 'ARRIVAL · VIA':'NONE', 'ARRIVAL · STAR':'BORD8R',
    'F-PLN · DIST':'473',
    'PERF APPR · ILS':'vide', 'PERF APPR · TRANS LVL':'FL060', 'PERF APPR · VAPP':'140',
    'PERF APPR · LDG CONF':'FULL', 'RAD NAV · VOR1/ILS':'vide', 'RAD NAV · CRS':'223',
    'HOLD · Point':'vide'
  });
  const L388 = OFP.ofpLignes(dlh.n, ctxVide, 'A388');
  verifier('DLH860 (table A388)', L388, {
    'FUEL&LOAD · TAXI':'0.2', 'FUEL&LOAD · TRIP':'2.9', 'FUEL&LOAD · RTE RSV':'0.5',
    'FUEL&LOAD · ALTN':'1.0', 'FUEL&LOAD · FINAL':'0.9', 'FUEL&LOAD · MIN FUEL AT DEST':'1.9',
    'FUEL&LOAD · TOW':'67.0', 'FUEL&LOAD · LW':'64.1', 'FUEL&LOAD · PAX NBR':'166',
    'CRZ · STEP ALTS':'vide', 'INIT · TRIP WIND':'HD006', 'INIT · TROPO':'39713',
    'INIT · ALTN RTE':'LANK8X LANKO LANK1G',
    'T.O · TRANS':'5000', 'CLB · TRANS':'5000', 'T.O · THR RED':'3000', 'T.O · ACCEL':'4500',
    /* REV 39 : centaine superieure (§4) sur l'elevation de LFMN de l'OFP */
    'GA · THR RED':String(Math.ceil((dlh.n.destElev + 1500) / 100) * 100),
    'GA · ACCEL':String(Math.ceil((dlh.n.destElev + 3000) / 100) * 100),
    'T.O · FLAPS':'1', 'T.O · Poussée':'FLEX', 'T.O · Température FLEX':'67', 'T.O · PACKS':'ON',
    'APPR · MAG WIND':'330/11', 'APPR · OAT':'11', 'APPR · QNH':'1026'
  });
  ok(!/^TOC\b/.test(val(dlh.L, 'VERT REV', 'ALT CSTR')), 'DLH860 · ALT CSTR : plus de « TOC FL350 » (REV 39)');
  egal(dlh.d.rwyArr, '22R', 'DLH860 · piste arrivée');
  egal(dlh.d.vref, '135', 'DLH860 · VREF (distance_dry)');
  /* le LIDO tronque les vitesses : le JSON ne doit pas */
  ok(/^EDDM\s+08L\s.*\s62 62 63\s/m.test(lire('exemples_simbrief/DLH860_EDDM-LFMN_LIDO.txt')),
     'DLH860 · la ligne TAKEOFF DATA du LIDO tronque bien les vitesses (62 62 63)');
}

const n388 = parIndicatif.N388SB;
if(!fixtureLa(/N388/i)) console.log('· fixture N388SB absente (hors git) : contrôles N388SB SAUTÉS');
ok(!fixtureLa(/N388/i) || !!n388, 'fixture N388SB présente mais illisible');
if(n388){
  console.log('· N388SB LFPG-DXXX, A388 : valeurs du LIDO');
  verifier('N388SB', n388.L, {
    'INIT · FLT NBR':'N388SB', 'INIT · FROM':'LFPG', 'INIT · TO':'DXXX', 'INIT · ALTN':'DXNG',
    'INIT · ALTN RTE':'AMSO2S AMSOM UR983 PAMPA UB726 KILMO DCT',
    'INIT · CI':'200', 'INIT · CRZ FL':'FL370', 'INIT · CRZ TEMP':'-57', 'INIT · TROPO':'45573',
    'INIT · TRIP WIND':'HD025',
    'FUEL&LOAD · ZFW':'325.9', 'FUEL&LOAD · BLOCK':'82.9', 'FUEL&LOAD · TAXI':'1.0',
    'FUEL&LOAD · RTE RSV':'3.3', 'FUEL&LOAD · RTE RSV %':'5.0',
    'FUEL&LOAD · ALTN':'7.8', 'FUEL&LOAD · FINAL':'4.8', 'FUEL&LOAD · MIN FUEL AT DEST':'12.6',
    'FUEL&LOAD · TRIP':'66.0', 'FUEL&LOAD · TOW':'407.8', 'FUEL&LOAD · LW':'341.8',
    'FUEL&LOAD · EXTRA':'0.0', 'FUEL&LOAD · PAX NBR':'392',
    'DEPARTURE · RWY':'27L', 'DEPARTURE · SID':'ERIX7A', 'DEPARTURE · TRANS':'NONE',
    'ARRIVAL · STAR':'ONVA1L', 'ARRIVAL · APPR':'ILS22',
    'CRZ · STEP ALTS':'ETAMO/FL390 CHE/FL380 EKRAK/FL400 PILTI/FL410',
    'T.O · V1':'137', 'T.O · VR':'155', 'T.O · V2':'158',
    'T.O · Poussée':'FLEX', 'T.O · Température FLEX':'71', 'T.O · FLAPS':'1',
    'T.O · PACKS':'ON', 'T.O · ANTI-ICE':'ENG ONLY',
    'T.O · THR RED':'1900', 'T.O · ACCEL':'3400', 'T.O · TRANS':'5000', 'T.O · EO ACCEL':'3400',
    'DES · TRANS':'FL041', 'APPR · TRANS':'FL041',
    /* REV 39 : centaine superieure (§4) sur l'elevation d'arrivee de l'OFP */
    'GA · THR RED':String(Math.ceil((n388.n.destElev + 1500) / 100) * 100),
    'GA · ACCEL':String(Math.ceil((n388.n.destElev + 3000) / 100) * 100),
    'GA · TRANS':'3100', 'GA · EO ACCEL':String(Math.ceil((n388.n.destElev + 3000) / 100) * 100),
    'APPR · MAG WIND':'200/10', 'APPR · OAT':'32', 'APPR · QNH':'1013',
    'APPR · CONF':'FULL', 'APPR · VAPP':'132', 'APPR · BARO':'NIL',
    'FUEL&LOAD · ZFWCG':'NIL', 'T.O · THS FOR':'NIL'
  });
  egal(n388.d.rwyArr, '22', 'N388SB · piste arrivée');
  egal(n388.d.vref, '127', 'N388SB · VREF');
  /* BARO : la DA du panneau Valeurs passe avant la feuille */
  egal(val(OFP.ofpLignes(n388.n, { values:{ da:'280' }, sheet:null }), 'APPR', 'BARO'), '280', 'N388SB · BARO depuis ctx.values.da');
  egal(val(OFP.ofpLignes(n388.n, { values:{}, sheet:[{ page:'APPR', champ:'BARO', saisie:'350' }] }), 'APPR', 'BARO'),
       '350', 'N388SB · BARO depuis la feuille');
}

/* ------------------------------------------------------------
   4 · TOLERANCE DE FORME
------------------------------------------------------------ */
if(dlh){
  console.log('· tolérance de forme, sur copies de DLH860');
  const copie = ()=> JSON.parse(JSON.stringify(dlh.j));
  const ref = OFP.ofpLignes(dlh.n, ctxVide).rows.map(r=> r.cell).join('\n');

  let j = copie();
  j.navlog = { fix:j.navlog };                      /* json=1 */
  j.alternate = j.alternate[0];                     /* degagement en objet */
  j.tlr.takeoff.runway = j.tlr.takeoff.runway.find(r=> r.identifier === '08L');
  egal(OFP.ofpLignes(OFP.ofpNormaliser(j), ctxVide).rows.map(r=> r.cell).join('\n'), ref,
       'navlog en objet, alternate en objet, une seule piste : mêmes lignes');

  j = copie(); delete j.tlr;
  const sansTlr = OFP.ofpLignes(OFP.ofpNormaliser(j), ctxVide);
  ['V1','VR','V2','FLAPS/THS','FLEX TO TEMP'].forEach(c=> egal(val(sansTlr, 'PERF TAKE OFF', c), 'NIL', 'sans TLR · '+c));
  ['ILS','VAPP','LDG CONF'].forEach(c=> egal(val(sansTlr, 'PERF APPR', c), 'NIL', 'sans TLR · '+c));
  egal(val(sansTlr, 'INIT', 'COST INDEX'), '46', 'sans TLR · le reste ne bouge pas');
  ok(sansTlr.notes.some(t=> /Analyse de piste absente/.test(t)), 'sans TLR : note de prose');

  j = copie(); delete j.general.sid_ident; delete j.general.star_ident;
  const nav = OFP.ofpNormaliser(j);
  egal(nav.sid, 'TURB7Q', 'SID lue dans le navlog');
  egal(nav.star, 'BORD8R', 'STAR lue dans le navlog');

  j = copie(); j.params.units = 'lbs'; j.weights.est_zfw = '135935';
  egal(OFP.ofpDerive(OFP.ofpNormaliser(j)).zfw, '61.7', 'OFP en livres : 135935 lb donne 61.7 t');

  ok(OFP.ofpNormaliser({ fetch:{ status:'Error' } }) === null, 'JSON sans OFP : refusé');
  egal(OFP.ofpTable('B738'), null, 'type sans gabarit');
  egal(OFP.OFP_FMT.coord(46.9999, -0.5), '4700N/00030W', 'coordonnées : minute 60 reportée, ouest');
  egal(OFP.ofpMetar('KJFK 291051Z 00000KT 10SM M05/M10 A3002').qnh, '1017', 'QNH en pouces converti');
  egal(OFP.ofpMetar('XXXX 291051Z VRB02KT R09/0600 9999 07/02 Q1020').oat, '7', 'RVR R09/0600 ignorée');
  egal(OFP.ofpMetar('XXXX 291051Z VRB02KT 9999 07/02 Q1020').wind, 'VRB/02', 'vent variable');
}

/* ------------------------------------------------------------
   5 · EXPORT RELU PAR LA PAGE
   saisieFms est celle de js/fms.js, executee telle quelle.
------------------------------------------------------------ */
const bac = { console:console };
vm.createContext(bac);
vm.runInContext(lire('js/data/fms_types.js')+'\n;\n'+lire('js/fms.js'), bac);
Object.keys(parIndicatif).forEach(k=>{
  const { n, L } = parIndicatif[k];
  const txt = OFP.ofpSection(n, ctxVide);
  const motif = L.table === 'A388' ? /^## SAISIE FMS A388\b/ : /^## SAISIE FMS (A318|A319|A320|A321|A19N|A20N|A21N)\b/;
  const s = bac.saisieFms(txt, motif);
  ok(!!s, k+' · export : section non relue');
  if(!s) return;
  egal(s.rows.length, L.rows.length, k+' · export relu : nombre de lignes');
  egal(s.rows.map(r=> r.saisie).join('\n'), L.rows.map(r=> r.cell).join('\n'), k+' · export relu : cellules identiques');
  ok(txt.split('\n')[0] === L.titre, k+' · export : titre « '+L.titre+' »');
  ok(txt.indexOf('Valeurs à confirmer à l\'écran :') >= 0 && txt.indexOf('**Chargement dans IF.**') >= 0,
     k+' · export : prose sous le tableau');
  egal(OFP.ofpNomFichier(n), 'saisie_fms_'+n.callsign+'_'+n.orig+'-'+n.dest+'.md', k+' · nom du fichier');
});

/* ------------------------------------------------------------
   5 bis · ONGLETS FMS : UNE VALEUR PAR LIGNE (v61)
   Meme regle que VALEURS DU VOL : la ligne que l'OFP fournit prend sa
   valeur (badge « REV x » si la feuille differait), les autres gardent
   la feuille ; un clic sur « REV x » retablit la feuille. OFP SK2801
   construit ici (aucun OFP SK2801 dans exemples_simbrief/, et ce
   controle tourne aussi sur GitHub), feuille SK2801 REV 37 des archives.
------------------------------------------------------------ */
console.log('· onglets FMS : une valeur par ligne (feuille SK2801 REV 37, OFP SK2801 construit)');
vm.runInContext(lire('js/render.js'), bac);
bac.ofpCle = OFP.ofpCle;
const nSk = { v:1, callsign:'SAS2801', type:'A20N', orig:'EKCH', dest:'LPPT', altn:'LPFR',
  rwyDep:'12', rwyArr:'02', initAlt:38000, ci:27, sid:'LANG3B', star:'XAMA2A', routeDist:1459,
  route:'LANG3B WOODY N872 CIV UN872 ERIGA XAMA2A', toc:{ oat:-59, lat:54.57, lon:10.08 },
  origElev:17, origTransAlt:5000, destElev:374, destTransAlt:4000, destTransLvl:50,
  airac:'2611', genere:'2026-11-29T16:53:00Z', depart:'2026-11-29T17:30:00Z',
  m:{ zfw:57500, ramp:9900, taxi:200, trip:7400, cont:370, altn:1500, reserve:1100, extra:0, tow:67200, ldw:59800 },
  to:{ v1:143, vr:147, v2:148, flap:'1', thrust:'FLEX', flex:66, bleed:'ON', anti:'OFF', crs:118 },
  ldgCond:{ flap:'FULL', vref:131 }, ldg:{ id:'02', ils:'109.10', crs:25, hw:0 } };
const secSk = bac.saisieFms(lire('archives/feuille_simbrief_SK2801_EKCH_LPPT_REV37.md'), /^## SAISIE FMS A20N\b/);
ok(!!secSk && secSk.rows.length === 39, 'SK2801 REV 37 : section SAISIE FMS A20N de 39 lignes');
const ctxSk = { values:{}, sheet:secSk ? secSk.rows : null };
const Lsk = OFP.ofpLignes(nSk, ctxSk);
const ligneSk = (L, p, c)=> L.rows.find(r=> r.page === p && r.champ === c) || {};
/* la feuille REV 37 porte 39 lignes ; le gabarit REV 39 en a 40 (ARRIVAL ·
   TRANS) : la ligne absente de la feuille vient de l'OFP */
egal(Lsk.rows.length, 40, 'SK2801 + OFP : 40 lignes, celles du gabarit REV 39');
egal(ligneSk(Lsk, 'ARRIVAL', 'TRANS').cell, 'NONE', 'SK2801 + OFP · ARRIVAL · TRANS : NONE, ligne absente de la feuille REV 37');
ok(Lsk.rows.every(r=> typeof r.cell === 'string' && r.cell && ['OFP', 'REV', null].indexOf(r.src) >= 0),
   'SK2801 + OFP : une valeur et une source par ligne');
ok(Lsk.rows.every(r=> !r.cmp || (r.src === 'OFP' && r.cmp.src === 'REV' && !OFP.ofpMemeLigne(r.cmp.v, r.cell))),
   'SK2801 + OFP : badge « REV x » seulement sous une valeur OFP dont la feuille diffère');
/* regle 1 et 4 : l'OFP remplace la feuille, « contrôle : » compris */
[['PERF TAKE OFF', 'RWY', 'contrôle : 12', 'contrôle : 22R'], ['PERF TAKE OFF', 'V1', 'contrôle : 143', 'contrôle : 141'],
 ['PERF TAKE OFF', 'VR', 'contrôle : 147', 'contrôle : 143'], ['PERF TAKE OFF', 'V2', 'contrôle : 148', 'contrôle : 146'],
 ['PERF TAKE OFF', 'FLEX TO TEMP', 'contrôle : 66', 'contrôle : 58'], ['INIT', 'COST INDEX', 'contrôle : 27', 'contrôle : cost index de l\'OFP'],
 ['INIT', 'CRZ FL', 'FL380', 'FL360'], ['INIT', 'CRZ TEMP', '-59', null], ['DEPARTURE', 'SID', 'LANG3B', 'SID de l\'OFP'],
 ['ARRIVAL', 'STAR', 'XAMA2A', 'STAR de l\'OFP'], ['F-PLN', 'DIST', 'contrôle : 1459', null], ['PERF APPR', 'VAPP', 'contrôle : 136', null]
].forEach(([p, c, cell, rev])=>{
  const r = ligneSk(Lsk, p, c);
  egal(r.cell, cell, 'SK2801 + OFP · '+p+' · '+c+' : valeur OFP');
  egal(r.src, 'OFP', 'SK2801 + OFP · '+p+' · '+c+' : badge OFP');
  ok(r.cmp && r.cmp.src === 'REV' && (rev === null || r.cmp.v === rev), 'SK2801 + OFP · '+p+' · '+c+' : badge « REV '+(rev || 'feuille')+' » dessous');
});
ok(ligneSk(Lsk, 'AIRWAYS', 'Route').src === 'OFP' && ligneSk(Lsk, 'AIRWAYS', 'Route').cmp, 'SK2801 + OFP · Route : valeur OFP, badge « REV x »');
/* meme valeur des deux cotes : badge OFP, rien dessous */
['FROM', 'TO', 'FLT NBR', 'ALTN'].forEach(c=> ok(ligneSk(Lsk, 'INIT', c).src === 'OFP' && !ligneSk(Lsk, 'INIT', c).cmp,
   'SK2801 + OFP · INIT · '+c+' : même valeur, pas de badge « REV x »'));
egal(ligneSk(Lsk, 'PERF APPR', 'LDG CONF').cmp, null, 'SK2801 + OFP · LDG CONF : FULL des deux côtés, pas de badge');
/* regle 2 : l'OFP ne fournit pas la ligne, la feuille reste */
['Point', 'INB CRS', 'TURN', 'TIME/DIST'].forEach(c=>{
  const r = ligneSk(Lsk, 'HOLD', c), f = secSk.rows.find(x=> x.page === 'HOLD' && x.champ === c).saisie;
  ok(r.cell === f && r.src === 'REV' && !r.cmp, 'SK2801 + OFP · HOLD · '+c+' : valeur de la feuille, badge REV, inchangée');
});
['DEPARTURE', 'ARRIVAL'].forEach(p=> ok(ligneSk(Lsk, p, 'Validation').cell === 'INSERT*' && ligneSk(Lsk, p, 'Validation').src === 'REV',
   'SK2801 + OFP · '+p+' · Validation : texte fixe de la feuille, badge REV'));
ok(ligneSk(Lsk, 'INIT', 'Première action').src === 'REV', 'SK2801 + OFP · Première action : texte fixe de la feuille, badge REV');
/* sans feuille : l'OFP et le gabarit, aucun badge REV */
const LskSeul = OFP.ofpLignes(nSk, ctxVide);
ok(LskSeul.rows.every(r=> !r.cmp && r.src !== 'REV'), 'OFP seul : ni badge REV, ni badge de comparaison');
egal(ligneSk(LskSeul, 'HOLD', 'Point').cell, 'vide', 'OFP seul · HOLD · Point : défaut du gabarit');
egal(ligneSk(LskSeul, 'HOLD', 'Point').src, null, 'OFP seul · HOLD · Point : sans badge');
/* NIL de l'OFP (analyse de piste absente) : la feuille reste */
const nSkSansTlr = Object.assign({}, nSk, { to:null, ldgCond:null, ldg:null });
const LsT = OFP.ofpLignes(nSkSansTlr, ctxSk);
ok(ligneSk(LsT, 'PERF TAKE OFF', 'V1').cell === 'contrôle : 141' && ligneSk(LsT, 'PERF TAKE OFF', 'V1').src === 'REV',
   'sans TLR + feuille · V1 : valeur de la feuille, badge REV');
egal(ligneSk(OFP.ofpLignes(nSkSansTlr, ctxVide), 'PERF TAKE OFF', 'V1').cell, 'NIL', 'sans TLR, sans feuille · V1 : NIL');
ok(LsT.notes.some(t=> /gardent la valeur de la feuille REV/.test(t)), 'sans TLR + feuille : la note le dit');
/* badge « REV x » touche : la feuille revient, « OFP x » dessous */
const cleV1 = OFP.ofpCle('PERF TAKE OFF', 'V1');
const Lret = OFP.ofpLignes(nSk, { values:{}, sheet:ctxSk.sheet, retablis:{ [cleV1]:1 } });
const v1r = ligneSk(Lret, 'PERF TAKE OFF', 'V1');
ok(v1r.cell === 'contrôle : 141' && v1r.src === 'REV' && v1r.cmp && v1r.cmp.src === 'OFP' && v1r.cmp.v === 'contrôle : 143',
   'V1 rétablie : contrôle : 141 de la feuille, badge REV, « OFP 143 » dessous');
egal(ligneSk(Lret, 'PERF TAKE OFF', 'VR').cell, 'contrôle : 147', 'V1 rétablie : VR reste à l\'OFP');
/* regle 5 : l'export ecrit la valeur affichee, 40 lignes */
[['sans clic', ctxSk, Lsk], ['V1 rétablie', { values:{}, sheet:ctxSk.sheet, retablis:{ [cleV1]:1 } }, Lret]].forEach(([nom, cx, L])=>{
  const s = bac.saisieFms(OFP.ofpSection(nSk, cx), /^## SAISIE FMS A20N\b/);
  egal(s.rows.length, 40, 'export SK2801 + OFP, '+nom+' : 40 lignes');
  egal(s.rows.map(r=> r.saisie).join('\n'), L.rows.map(r=> r.cell).join('\n'), 'export SK2801 + OFP, '+nom+' : valeurs affichées');
});
/* BARO (table A388) : la DA du panneau Valeurs ; saisie a la main, elle reste, sans badge */
const baro = (vals, f)=> ligneSk(OFP.ofpLignes(nSk, { values:vals, sheet: f ? [{ page:'APPR', champ:'BARO', saisie:f }] : null }, 'A388'), 'APPR', 'BARO');
ok(baro({ da:'280' }, '280').src === 'REV' && baro({ da:'280' }, '280').cell === '280', 'BARO : DA égale à la feuille, badge REV');
ok(baro({ da:'280' }, '350').cell === '280' && baro({ da:'280' }, '350').src === null && !baro({ da:'280' }, '350').cmp,
   'BARO : DA saisie à la main gardée, sans badge');
ok(baro({}, '350').cell === '350' && baro({}, '350').src === 'REV', 'BARO : sans DA, la feuille, badge REV');
/* rendu d'une ligne (fms.js) : une valeur, son badge, le badge de comparaison */
const dd = bac.ligneDd(ligneSk(Lsk, 'PERF TAKE OFF', 'V1'));
ok((dd.match(/<dd\b/g) || []).length === 1 && /class="fms-un ctl src-ofp"/.test(dd) && /<span class="fms-tag">OFP contrôle<\/span>143/.test(dd),
   'rendu V1 : une seule valeur, badge « OFP contrôle », 143');
ok(/<button type="button" class="fms-cmp cmp-rev" data-cle="perf take off\|v1" data-src="REV"[^>]*>REV 141<\/button>/.test(dd),
   'rendu V1 : badge gris « REV 141 » cliquable');
ok(/src-rev/.test(bac.ligneDd(ligneSk(Lsk, 'HOLD', 'Point'))) && !/fms-cmp/.test(bac.ligneDd(ligneSk(Lsk, 'HOLD', 'Point'))),
   'rendu HOLD · Point : badge REV, aucun badge dessous');
ok(/>OFP 143<\/button>/.test(bac.ligneDd(v1r)) && /class="fms-cmp"/.test(bac.ligneDd(v1r)), 'rendu V1 rétablie : badge « OFP 143 »');

/* equipe/messages/006 · PACKS et ALTN RTE : plus de ON ni de DCT par
   defaut ; donnee absente de l'OFP, NIL motive par une note de la ligne */
{
  const L = n=> OFP.ofpLignes(n, ctxVide, 'A388');
  const lA = L(nSk);
  egal(ligneSk(lA, 'T.O', 'PACKS').cell, 'ON', '006 · PACKS : bleed_setting ON, ON');
  ok(!lA.notes.some(t=> /^PACKS/.test(t)), '006 · PACKS lu : pas de note');
  const lB = L(Object.assign({}, nSk, { to:Object.assign({}, nSk.to, { bleed:null }) }));
  egal(ligneSk(lB, 'T.O', 'PACKS').cell, 'NIL', '006 · PACKS sans bleed_setting : NIL, plus ON');
  ok(lB.notes.indexOf('PACKS : non fourni par l\'OFP (bleed_setting absent).') >= 0, '006 · PACKS sans bleed_setting : motif en note');
  egal(ligneSk(L(Object.assign({}, nSk, { to:Object.assign({}, nSk.to, { bleed:'OFF' }) })), 'T.O', 'PACKS').cell, 'OFF/APU',
       '006 · PACKS bleed_setting OFF : OFF/APU, inchangé');
  ['', null].forEach(rt=>{
    const l = L(Object.assign({}, nSk, { altnRoute:rt }));
    egal(ligneSk(l, 'INIT', 'ALTN RTE').cell, 'NIL', '006 · ALTN RTE route '+JSON.stringify(rt)+' : NIL, plus DCT');
    ok(l.notes.indexOf('ALTN RTE : route de dégagement absente de l\'OFP.') >= 0, '006 · ALTN RTE route '+JSON.stringify(rt)+' : motif en note');
  });
  const lR = L(Object.assign({}, nSk, { altnRoute:'LANK8X LANKO LANK1G' }));
  ok(ligneSk(lR, 'INIT', 'ALTN RTE').cell === 'LANK8X LANKO LANK1G' && !lR.notes.some(t=> /^ALTN RTE/.test(t)),
     '006 · ALTN RTE lue : la route de l\'OFP, pas de note');
}

/* ------------------------------------------------------------
   6 · PANNEAU VALEURS DU VOL REMPLI PAR L'OFP
   Valeurs attendues relevees dans le JSON et le LIDO du meme vol ;
   chaque valeur repasse par validate() du parseur (registre.js) et doit
   en sortir inchangee : meme format qu'une case lue dans une feuille.
------------------------------------------------------------ */
const parseur = { console:{ error:()=>{}, log:()=>{}, warn:()=>{} } };
vm.createContext(parseur);
vm.runInContext(['js/data/registre_champs.js', 'js/data/fields.js', 'js/parser/registre.js', 'js/parser/labels.js', 'js/parser/validate.js']
  .map(lire).join('\n;\n')+'\n;this.FIELDS = FIELDS; this.REGISTRE = REGISTRE;', parseur);
const CLES = parseur.FIELDS.map(f=> f[0]);
const MAPV = require(path.join(RACINE, 'js/data/ofp_valeurs_map.js')).OFP_VALEURS_MAP;
ok(MAPV.every(e=> CLES.indexOf(e.champ) >= 0), 'valeurs : toute entrée de la table est une clé de FIELDS');
ok(new Set(MAPV.map(e=> e.champ)).size === MAPV.length, 'valeurs : une seule entrée par clé');
/* REV 39 : seules les deux portes restent hors import (observations) */
['portedep','portearr']
  .forEach(k=> ok(!MAPV.some(e=> e.champ === k), 'valeurs : '+k+' n\'est jamais rempli par l\'OFP'));
ok(MAPV.some(e=> e.champ === 'autobrkarr' && e.genre === 'ofp'), 'valeurs : autobrkarr lu dans l\'OFP (brake_setting, correctif 005)');
['autobrkdep','da','inbound','oew','clbinit','applisse','vfaf','vplancher','altinit','thrred','accel','bingo','mindiv','vapp']
  .forEach(k=> ok(MAPV.some(e=> e.champ === k && e.genre === 'regle' && e.ref), 'valeurs : '+k+' rempli par une règle du dossier, § cité'));
['inbwpt','fuelfactor','modes']
  .forEach(k=> ok(MAPV.some(e=> e.champ === k && e.genre === 'nil' && e.motif), 'valeurs : '+k+' NIL motivé'));

function valeursDe(f){
  const { n, j } = parIndicatif[f];
  const d = OFP.ofpDerive(n);
  d.pilotId = j.params.user_id;
  return OFP.ofpValeurs(d);
}
const ATTENDU_V = {
  DLH860: { airline:'DLH', fltnum:'860', route:'EDDM → LFMN', eobt:'1120', type:'A20N', callsign:'DLH860',
    immat:'N251SB', finnum:'251', selcal:null, modes:'NIL', fuelfactor:'NIL', airac:'2611', taxitime:'20 / 8', blocktime:'1:40',
    fl:'350', pax:'166', fret:'4141', payload:'17318', zfw:'61657', extra:'0', pilotid:'1312837',
    rte:'TURB7Q TURBU Y107 TOBSO DCT BAKOR DCT ATPED DCT LUSIL DCT EVANO DCT ENOBA Z185 BORDI BORD8R',
    piste:'08L', capdep:'080', arrpiste:'22R', degag:'LFML', degcap:'258', degdist:'88',
    v1:'162', vr:'162', v2:'163', flex:'67', volets:'1', thrred:'3000', accel:'4500', trans:'5000',
    ils:null, vref:'135', vapp:'140', bloc:'5525', bingo:'1987', mindiv:'1892', trip:'2858', tow:'66952', lw:'64094',
    clbbas:'250', clbias:'300', clbmach:'.78', crzmach:'.79', desmach:'.78', desias:'300', portedep:null, oew:'44300' },
  /* REV 39 · OFP SK2801 EKCH-LPPT du 12/12/2026 (dernier_ofp_1312837.json) :
     une ligne par case de la table « SOURCE DE CHAQUE CASE » du §A.4.
     Valeurs relevees dans le JSON ; regles appliquees a la main :
     altinit  aucune contrainte sur RUBAT ni TOBIS (SID) : 17 + 3000, centaine sup.
     thrred   17 + 1500 = 1517 -> 1600 ; accel 17 + 3000 = 3017 -> 3100
     da       355 + 200 ; vapp 130 + max(5, 7/3) ; vplancher 135 - 5
     autobrkarr  surface_condition « wet » : distance_wet.brake_setting (005)
     bingo    2147 x 1,05 = 2254,35 -> 2255 ; mindiv 1291 + 856
     applisse 2 x 59,799 + 85 = 204,6 -> 205 ; clbinit 161 + 10 */
  SAS2801: { callsign:'SAS2801', airline:'SAS', type:'A20N', piste:'22R', capdep:'216', portedep:null,
    autobrkdep:'MAX', arrpiste:'02', portearr:null, autobrkarr:'MAX MAN', degag:'LPFR', degcap:'153', degdist:'119',
    v1:'159', vr:'160', v2:'161', volets:'1', flex:'71', altinit:'3100', thrred:'1600', accel:'3100', trans:'5000',
    ils:'109.10', da:'555', vref:'130', vapp:'135', inbound:'10', inbwpt:'NIL',
    bloc:'9752', mindiv:'2147', bingo:'2255', extra:'0', fuelfactor:'NIL', modes:'NIL',
    oew:'44300', payload:'12833', zfw:'57172', trip:'6895', tow:'66694', lw:'59799',
    clbinit:'171', clbbas:'250', clbias:'300', clbmach:'.78', crzmach:'.79', desmach:'.78', desias:'300',
    applisse:'205', vfaf:'180', vplancher:'130' },
  N388SB: { airline:null, fltnum:null, route:'LFPG → DXXX', eobt:'1150', type:'A388', callsign:'N388SB',
    immat:'N388SB', finnum:'388', airac:'2611', taxitime:'20 / 8', blocktime:'6:00', fl:'370',
    pax:'392', fret:'9779', payload:'40895', zfw:'325895', extra:'0', pilotid:'1312837',
    piste:'27L', capdep:'264', arrpiste:'22', degag:'DXNG', degcap:'000', degdist:'217',
    v1:'137', vr:'155', v2:'158', flex:'71', volets:'1', thrred:'1900', accel:'3400', trans:'5000',
    ils:'110.10', vref:'127', vapp:'132', bloc:'82881', bingo:'13249', mindiv:'12618', trip:'65967',
    tow:'407778', lw:'341811', clbbas:'250', clbias:'320', clbmach:'.84', crzmach:'.84', desmach:'.85', desias:'300',
    oew:'276630' }
};
Object.keys(ATTENDU_V).forEach(k=>{
  if(!parIndicatif[k]) return;
  console.log('· '+k+' : panneau Valeurs du vol');
  const v = valeursDe(k);
  const att = ATTENDU_V[k];
  ok(Object.keys(att).length >= 20, k+' · au moins 20 champs attendus');
  Object.keys(att).forEach(c=> egal(v[c] === undefined ? null : v[c], att[c], k+' · valeur '+c));
  /* meme format qu'une case lue dans une feuille */
  Object.keys(v).forEach(c=>{
    if(v[c] === null || c === 'route') return;              /* route : rebatie par le parseur depuis _dep/_arr */
    const e = parseur.REGISTRE.find(x=> x.key === c);
    if(!e){ ok(false, k+' · '+c+' absent du registre'); return; }
    const r = parseur.validate(e, v[c]);
    ok(r.ok, k+' · '+c+' refusé par le parseur : '+(r.reason || ''));
    if(r.ok) egal(String(e.xf ? e.xf(Number(r.value)) : r.value), v[c], k+' · '+c+' inchangé par le parseur');
  });
});

/* ------------------------------------------------------------
   6 bis · REV 39 SUR L'OFP SK2801 REEL : lignes nouvelles du §2.5,
   badges de source, controle de ZFW. Saute sans la fixture.
------------------------------------------------------------ */
const sk = parIndicatif.SAS2801;
if(!sk) console.log('· OFP SK2801 (dernier_ofp_1312837.json) absent : contrôles REV 39 sur l\'OFP réel SAUTÉS');
else{
  console.log('· SAS2801 : REV 39 sur l\'OFP réel');
  /* §2.5 : TRANS nouvelle, VIA ne lit plus star_trans, ALT CSTR en contraintes */
  egal(sk.j.general.star_trans, '', 'SAS2801 · general.star_trans vide dans le JSON');
  egal(val(sk.L, 'ARRIVAL', 'TRANS'), 'NONE', 'SAS2801 · ARRIVAL · TRANS : star_trans vide, NONE');
  egal(val(sk.L, 'ARRIVAL', 'VIA'), 'NONE', 'SAS2801 · ARRIVAL · VIA : NONE');
  const ordre = sk.L.rows.map(r=> r.page+' · '+r.champ);
  egal(ordre.indexOf('ARRIVAL · TRANS'), ordre.indexOf('ARRIVAL · STAR') + 1, 'SAS2801 · TRANS juste après STAR');
  egal(val(sk.L, 'VERT REV', 'ALT CSTR'),
       'XAMAX -FL290, MAZUK FL080, ERNIL FL080, RELKU FL080, ZEFFI FL080, PT842 FL080, PT840 FL080, PESEX 4000',
       'SAS2801 · ALT CSTR : contraintes du navlog, FL au-dessus du niveau de transition de LPPT');
  ok(!/TOC/.test(val(sk.L, 'VERT REV', 'ALT CSTR')), 'SAS2801 · ALT CSTR : plus de « TOC FL… »');
  const jt = JSON.parse(JSON.stringify(sk.j));
  jt.general.star_trans = 'ABC';
  egal(val(OFP.ofpLignes(OFP.ofpNormaliser(jt), ctxVide), 'ARRIVAL', 'TRANS'), 'ABC', 'copie avec star_trans ABC : TRANS ABC');
  egal(val(OFP.ofpLignes(OFP.ofpNormaliser(jt), ctxVide), 'ARRIVAL', 'VIA'), 'NONE', 'copie avec star_trans ABC : VIA reste NONE');
  /* navlog : tableau en json=v2, objet { fix:[...] } en json=1 */
  const fixesDe = j=> Array.isArray(j.navlog) ? j.navlog : (j.navlog && j.navlog.fix) || [];
  const jc = JSON.parse(JSON.stringify(sk.j));
  fixesDe(jc).forEach(x=>{ x.sid_star_altitude = ''; });
  egal(val(OFP.ofpLignes(OFP.ofpNormaliser(jc), ctxVide), 'VERT REV', 'ALT CSTR'), 'vide', 'copie sans contrainte : ALT CSTR vide');
  /* altitude initiale : premiere contrainte de SID en montee, si elle existe */
  const js = JSON.parse(JSON.stringify(sk.j));
  const tobis = fixesDe(js).find(x=> x.ident === 'TOBIS');
  ok(!!tobis && String(tobis.is_sid_star) === '1', 'SAS2801 · TOBIS, point de SID');
  if(tobis){
    tobis.sid_star_altitude = '+7000';
    const ds = OFP.ofpDerive(OFP.ofpNormaliser(js));
    egal(ds.r.altinit, '7000', 'copie avec TOBIS +7000 : altitude initiale 7000');
  }
  /* badges : source de chaque case */
  const ds = OFP.ofpDerive(sk.n), src = OFP.ofpSourcesValeurs(ds);
  egal(src.piste && src.piste.src, 'OFP', 'SAS2801 · badge Piste départ : OFP');
  ok(src.altinit && src.altinit.src === 'RÈGLE' && src.altinit.ref === '§A.4' && /élévation EKCH 17 ft/.test(src.altinit.detail),
     'SAS2801 · badge Altitude initiale : RÈGLE §A.4, détail ('+(src.altinit && src.altinit.detail)+')');
  ok(src.autobrkarr && src.autobrkarr.src === 'OFP' && /distance_wet.*wet/.test(src.autobrkarr.detail),
     'SAS2801 · badge Autobrake arrivée : OFP, distance_wet (surface wet) ('+(src.autobrkarr && src.autobrkarr.detail)+')');
  /* correctif 005 : piste seche, distance_dry ; freinage absent, NIL motive */
  const jd = JSON.parse(JSON.stringify(sk.j));
  jd.tlr.landing.conditions.surface_condition = 'dry'; jd.tlr.landing.distance_dry.brake_setting = 'LO';
  egal(OFP.ofpDerive(OFP.ofpNormaliser(jd)).r.autobrkarr, 'LO', 'copie piste sèche, distance_dry LO : autobrake arrivée LO');
  delete jd.tlr.landing.distance_dry.brake_setting;
  const dn = OFP.ofpDerive(OFP.ofpNormaliser(jd));
  ok(dn.r.autobrkarr === 'NIL' && /distance_dry\.brake_setting/.test(dn.motifs.autobrkarr), 'copie sans brake_setting : NIL motivé ('+dn.motifs.autobrkarr+')');
  ok(src.inbwpt && src.inbwpt.src === 'NIL' && /approche/.test(src.inbwpt.motif), 'SAS2801 · badge Point inbound : NIL motivé');
  ok(src.fuelfactor && src.fuelfactor.src === 'NIL' && /P00/.test(src.fuelfactor.motif), 'SAS2801 · badge Fuel Factor : NIL motivé');
  ok(src.oew && src.oew.src === 'RÈGLE' && src.oew.ref === '§9', 'SAS2801 · badge Masse à vide IF : RÈGLE §9');
  /* compte par source apres import sur une feuille REV 39 : 48 cases obligatoires */
  const REQ = parseur.REGISTRE.filter(e=> e.required).map(e=> e.key);
  egal(REQ.length, 48, 'cases obligatoires : 48');
  const vals = valeursDe('SAS2801');
  const rev = { airline:'SAS', type:'A20N', callsign:'SAS2801', degag:'LPFR', portedep:'T3', portearr:'T1' };
  const etat = { values:Object.assign({}, rev), auto:{ airline:1, type:1, callsign:1, degag:1, portedep:1, portearr:1 }, ofpVals:{} };
  const r = OFP.ofpFusionValeurs(etat, vals, CLES, rev);
  const c = OFP.ofpCompteSources(r, src, REQ);
  /* OFP 31 : identité 3, cartouche ② 7 (autobrake arrivée compris,
     correctif 005), ③ 8, ④ 2, ⑤ 5, ⑥ 6 ; règle 14 : autobrake départ 1,
     altinit thrred accel da vapp inbound 6, bingo mindiv 2, oew 1,
     clbinit applisse vfaf vplancher 4 ; feuille : les 2 portes ;
     NIL : Point inbound */
  egal(OFP.ofpCompteTexte(c, REQ.length), '48 cases : 31 OFP · 14 règle · 2 feuille · 1 NIL',
       'SAS2801 · compte par source après import');
}

/* ------------------------------------------------------------
   7 · REMPLISSAGE EN DEUX TEMPS : AU TEMPS 2, L'OFP REECRIT LES CASES
   (§A.4 du dossier). Valeurs OFP ecrites ici, sans fixture : ces
   controles tournent aussi sur GitHub, ou exemples_simbrief/ est absent.
------------------------------------------------------------ */
console.log('· remplissage en deux temps (au temps 2, l\'OFP réécrit les cases REV)');
{
  const v = { type:'A20N', pax:'166', zfw:'61657', immat:'N251SB', degag:'LFML', v1:'162', fl:'350', bloc:'82881' };
  const rev = { pax:'150', degag:'LFML', type:'A20N', portedep:'B12', eobt:'1150', piste:'26R' };  /* feuille REV */
  const avant = {
    values:{ zfw:'60000', immat:'OLD1',                        /* saisies a la main */
             pax:'150', degag:'LFML', type:'A20N', portedep:'B12',  /* feuille REV */
             v1:'150', selcal:'ABCD', eobt:'1200' },           /* OFP precedent */
    auto:{ pax:1, degag:1, type:1, portedep:1 },
    ofpVals:{ v1:1, selcal:1, eobt:1 }
  };
  const r = OFP.ofpFusionValeurs(avant, v, CLES, rev);
  egal(r.values.pax, '166', 'case REV que l\'OFP fournit : prend la valeur OFP');
  ok(r.ofpVals.pax === 1 && !r.auto.pax, 'case REV réécrite : badge OFP, plus une reprise de la feuille');
  ok(r.values.degag === 'LFML' && r.ofpVals.degag === 1, 'case REV égale à l\'OFP : badge OFP aussi');
  egal(r.values.zfw, '60000', 'saisie manuelle conservée, prioritaire sur l\'OFP');
  ok(!r.ofpVals.zfw && !r.auto.zfw, 'saisie manuelle : ni badge OFP, ni REV');
  egal(r.values.fl, '350', 'case vide remplie par l\'OFP');
  ok(r.ofpVals.fl === 1, 'case vide remplie : badge OFP');
  egal(r.values.v1, '162', 'valeur d\'un OFP précédent remplacée');
  egal(r.values.selcal, undefined, 'valeur d\'un OFP précédent que cet OFP ne fournit plus, absente de la feuille : effacée');
  ok(r.values.eobt === '1150' && r.auto.eobt === 1 && !r.ofpVals.eobt, 'valeur d\'un OFP précédent que cet OFP ne fournit plus : la feuille la reprend, badge REV');
  ok(r.values.portedep === 'B12' && r.auto.portedep === 1, 'case REV que l\'OFP ne fournit pas : garde la valeur REV, badge REV');
  ok(avant.values.pax === '150' && avant.ofpVals.selcal === 1 && !avant.values.fl, 'fusion sans effet sur l\'état reçu');
  egal(r.remplis.slice().sort().join(' '), 'bloc degag fl pax type v1', 'cases remplies par l\'OFP');
  egal(r.effaces.slice().sort().join(' '), 'eobt selcal', 'restes de l\'OFP précédent');

  const cmp = OFP.ofpComparaisons(r, v, rev);
  egal(Object.keys(cmp).sort().join(' '), 'immat pax zfw', 'badges de comparaison : OFP différent de la feuille, saisies différentes de l\'OFP');
  ok(cmp.pax.src === 'REV' && cmp.pax.v === '150', 'badge « REV 150 » sous la case OFP dont la feuille diffère');
  ok(cmp.zfw.src === 'OFP' && cmp.zfw.v === '61657', 'badge « OFP 61657 » sous la saisie qui diffère de l\'OFP');
  ok(!('degag' in cmp) && !('type' in cmp), 'pas de badge quand la REV égale l\'OFP');
  ok(!('portedep' in cmp), 'pas de badge sur une case que l\'OFP ne fournit pas');
  egal(OFP.ofpAffiche('bloc', '82881'), '82 881', 'badge : « OFP 82 881 », espace des milliers sur une masse');
  egal(OFP.ofpAffiche('eobt', '1150'), '1150', 'badge : pas d\'espace hors masse');

  const b = OFP.ofpBilan(r, v, CLES, rev);
  egal(b.remplis.length + b.rev.length + b.revRetablis.length + b.manuels.length + b.vides.length, CLES.length,
       'bilan : chaque case comptée une fois');
  egal(OFP.ofpBilanTexte(b), 'VALEURS DU VOL : 6 remplis par l\'OFP dont 1 différent de la feuille REV, 2 manuels, '+
       '2 REV conservés (non fournis par SimBrief), '+(CLES.length - 10)+' cases vides', 'ligne de bilan');
  ok(/ · type A20N sur la feuille/.test(OFP.ofpBilanTexte(b, 'type A20N sur la feuille, A388 sur l\'OFP : FMS choisi sur l\'OFP')),
     'bilan : le conflit de type s\'ajoute');
  const sans = OFP.ofpBilan(OFP.ofpFusionValeurs({ values:{}, auto:{}, ofpVals:{} }, v, CLES, {}), v, CLES, {});
  egal(OFP.ofpBilanTexte(sans), 'VALEURS DU VOL : 8 remplis par l\'OFP, 0 manuel, '+(CLES.length - 8)+' cases vides',
       'bilan sans feuille : ni « dont … de la feuille REV », ni REV conservés');

  /* badge « REV 150 » : la feuille revient, badge REV, et « OFP 166 » dessous */
  const re = OFP.ofpRetablir(r, rev, 'pax');
  ok(re.values.pax === '150' && re.auto.pax === 1 && !re.ofpVals.pax, 'clic sur « REV 150 » : valeur REV rétablie, badge REV');
  const cre = OFP.ofpComparaisons(re, v, rev);
  ok(cre.pax && cre.pax.src === 'OFP' && cre.pax.v === '166', 'REV rétablie : badge « OFP 166 » dessous pour revenir');
  ok(/1 REV préféré à l'OFP/.test(OFP.ofpBilanTexte(OFP.ofpBilan(re, v, CLES, rev))), 'bilan : la REV rétablie est comptée à part');
  egal(OFP.ofpRetablir(r, rev, 'fl').changes.length, 0, 'pas de valeur REV : rien à rétablir');
  const un = OFP.ofpReprendre(re, v, 'pax');
  ok(un.values.pax === '166' && un.ofpVals.pax === 1 && !un.auto.pax, 'clic sur « OFP 166 » : la case reprend la valeur OFP');
  const re2 = OFP.ofpFusionValeurs(re, Object.assign({}, v, { pax:'170' }), CLES, rev);
  ok(re2.values.pax === '170' && re2.ofpVals.pax === 1, 'nouvel import : la REV rétablie cède à l\'OFP, comme toute case REV');
  ok(re2.values.zfw === '60000', 'nouvel import : la saisie reste');
  const vieux = OFP.ofpFusionValeurs({ values:{ pax:'170' }, auto:{}, ofpVals:{ pax:2 } }, v, CLES, rev);
  ok(vieux.values.pax === '166' && vieux.ofpVals.pax === 1, 'marque 2 d\'une version précédente : traitée comme une case OFP');

  /* equipe/messages/006 : A318 hors du registre des masses a vide ([CALC],
     non relevee dans IF) : NIL motive, plus 39 500 */
  {
    const MV = require(path.join(RACINE, 'js/data/masses_vide.js'));
    egal(MV.masseVideType('A318'), null, '006 · A318 absent du registre des masses à vide');
    const d318 = OFP.ofpDerive({ v:1, type:'A318', m:{} });
    ok(d318.r.oew === 'NIL' && d318.motifs.oew === 'masse à vide A318 non relevée dans IF',
       '006 · A318 : Masse à vide IF NIL motivé ('+d318.motifs.oew+')');
    const s318 = OFP.ofpSourcesValeurs(d318).oew;
    ok(s318 && s318.src === 'NIL' && s318.motif === 'masse à vide A318 non relevée dans IF', '006 · A318 : badge NIL, motif en info-bulle');
    egal(OFP.ofpDerive({ v:1, type:'A319', m:{} }).r.oew, '39600', '006 · A319 : registre inchangé');
    ok(/absent du registre/.test(OFP.ofpDerive({ v:1, type:'B738', m:{} }).motifs.oew), '006 · B738 : motif « absent du registre » inchangé');
  }

  /* §A.4 et §5.1 : Vref et Vapp de l'OFP relevees au plancher observe du type */
  const P = require(path.join(RACINE, 'js/data/planchers_types.js'));
  ok(P.plancherType('crjx') && P.plancherType('CRJX').vapp === 143 && P.plancherType('A20N') === null, 'planchers : CRJX seul, casse indifférente');
  const crj = { v:1, type:'CRJX', m:{}, ldgCond:{ flap:'45', vref:128 }, ldg:{ hw:6 } };
  const dc = OFP.ofpDerive(crj);
  ok(dc.vref === '138' && dc.vapp === '143', 'CRJX : Vref 128 et Vapp 133 de l\'OFP relevées à 138 et 143');
  egal(dc.releves.map(x=> x.cle+' '+x.ofp+'>'+x.plancher).join(', '), 'vref 128>138, vapp 133>143', 'CRJX : les deux relèvements gardés');
  const dv = OFP.ofpValeurs(dc);
  ok(dv.vref === '138' && dv.vapp === '143', 'CRJX : cases Valeurs du vol au plancher');
  const haut = OFP.ofpDerive(Object.assign({}, crj, { ldgCond:{ flap:'45', vref:141 } }));
  ok(haut.vref === '141' && haut.vapp === '146' && !haut.releves.length, 'CRJX au-dessus du plancher : valeurs de l\'OFP, aucun relèvement');
  const a20 = OFP.ofpDerive(Object.assign({}, crj, { type:'A20N' }));
  ok(a20.vref === '128' && !a20.releves.length, 'type sans plancher observé : valeurs de l\'OFP');
  egal(OFP.ofpMinutes('01:40:00'), 100, 'durée HH:MM:SS en minutes');
  egal(OFP.ofpMinutes('1200'), 20, 'durée en secondes en minutes');
  egal(OFP.ofpMach('0.78'), '.78', 'Mach 0.78');
}

/* ------------------------------------------------------------
   8 · FMS SELON LE TYPE D'AVION (data/fms_types.js)
------------------------------------------------------------ */
console.log('· FMS selon le type');
{
  const T = require(path.join(RACINE, 'js/data/fms_types.js'));
  egal(T.fmsFamille('A21N'), 'airbus', 'A21N : FMS Airbus');
  egal(T.fmsFamille('A333'), 'airbus', 'A333 : FMS Airbus');
  egal(T.fmsFamille('A35K'), 'a380', 'A35K : FMS A380 / A350');
  egal(T.fmsFamille('A359'), 'a380', 'A359 : FMS A380 / A350');
  egal(T.fmsFamille('a388'), 'a380', 'A388, en minuscules : FMS A380 / A350');
  egal(T.fmsFamille('B738'), null, 'type non Airbus : non géré');
  egal(T.fmsFamille(''), null, 'type vide : non géré');
  egal(OFP.ofpTable('A21N'), 'A320', 'A21N : table de 39 lignes');
  egal(OFP.ofpTable('A35K'), 'A388', 'A35K : table de 79 lignes');
  egal(OFP.ofpTable('B738'), null, 'B738 : aucune table');
  ok(T.fmsSectionMotif('a380').test('## SAISIE FMS A35K (§7.A)'), 'section A35K reconnue par l\'onglet A380 / A350');
  ok(T.fmsSectionMotif('airbus').test('## SAISIE FMS A339 (§2.5)'), 'section A339 reconnue par l\'onglet FMS Airbus');
  ok(!T.fmsSectionMotif('airbus').test('## SAISIE FMS A388 (§7.A)'), 'section A388 refusée par l\'onglet FMS Airbus');
  const codes = T.FMS_TYPES.airbus.codes.concat(T.FMS_TYPES.a380.codes);
  egal(new Set(codes).size, codes.length, 'un code OACI dans une seule famille');
  if(parIndicatif.N388SB){
    const j = JSON.parse(JSON.stringify(parIndicatif.N388SB.j));
    j.aircraft.icaocode = j.aircraft.icao_code = 'A35K';
    const L = OFP.ofpLignes(OFP.ofpNormaliser(j), ctxVide);
    ok(L && L.table === 'A388' && L.rows.length === 79, 'OFP A35K (copie de N388SB) : 79 lignes');
    egal(L && L.titre, '## SAISIE FMS A35K (§7.A)', 'OFP A35K : titre de la section exportée');
  }
}

console.log('\n'+passes+' contrôle'+(passes > 1 ? 's' : '')+' passé'+(passes > 1 ? 's' : '')+', '+
            echecs+' échec'+(echecs > 1 ? 's' : ''));
process.exit(echecs ? 1 : 0);
