/* ============================================================
   DECODEUR OFP SIMBRIEF
   Lit l'OFP SimBrief au format JSON (bouton Importer l'OFP, ou fichier
   .json par Charger le briefing) et remplit les deux sections SAISIE
   FMS a cote de ce que la feuille du vol annoncait.
   L'OFP ne passe ni par applyDoc ni par le parseur : il ne touche ni au
   badge REV, ni au dossier, ni a la feuille, ni aux cases. Aucune cle au
   registre, rien dans FIELDS.
   Tout acces au JSON passe par ce fichier. Les fonctions pures (lecture,
   formats, lignes, export) se chargent aussi sous Node, pour
   tests/ofp_decode.test.js ; la partie navigateur ne s'execute que si
   la page est la.
   Depend de : data/ofp_map.js, data/planchers_types.js ; dans la page, state.js, dom.js,
   render.js (esc), ui.js (toast), fms.js (saisieFms, FMS_SECTION,
   fmsTypeVol), fmsairbus.js (FA_SECTION), briefing.js (paintBadge) ;
   data/fms_types.js (FMS_TYPES, fmsFamille) pour le choix de la table.
============================================================ */
/* ------------------------------------------------------------
   POINT DE RECUPERATION (doc Navigraph, fetching-ofp-data)
   Regles SimBrief : un appel par clic de l'utilisateur, jamais au
   chargement de la page, jamais de sondage periodique. Un site qui
   appelle trop est banni par le pare-feu.
------------------------------------------------------------ */
const OFP_URL = 'https://www.simbrief.com/api/xml.fetcher.php';
const OFP_CLIENT = 'saisie-vol-if';
/* version de l'objet normalise garde en stockage : un objet d'une autre
   version est ignore au chargement, il faut reimporter.
   2 (REV 39) : masse a vide, etat de surface et freinage de l'analyse
   d'atterrissage, contraintes SID et STAR du navlog */
const OFP_VERSION = 2;
const OFP_MOIS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
/* diagnostic (diagnostic.js, section « Repères OFP ») : dix chemins fixes,
   gardes avec l'objet normalise a la valeur brute du JSON, sans
   conversion (livres, chaines, objet vide compris) */
const OFP_REPERES = ['general.route_distance', 'fuel.enroute_burn', 'fuel.plan_ramp', 'weights.est_zfw',
  'weights.est_tow', 'weights.est_ldw', 'general.costindex', 'general.initial_altitude',
  'origin.plan_rwy', 'destination.plan_rwy'];

/* ============================================================
   1 · LECTURE TOLERANTE DU JSON
   Rien n'est suppose : chaque acces tolere l'absence et rend null.
============================================================ */
/* nombre, meme ecrit en chaine avec zero de tete (« 05000 ») ; sinon null */
function ofpNum(x){
  if(x === null || x === undefined) return null;
  if(typeof x === 'number') return isFinite(x) ? x : null;
  if(typeof x !== 'string') return null;
  const s = x.trim();
  return /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(s) ? Number(s) : null;
}
/* texte non vide, sinon null */
function ofpTxt(x){
  if(typeof x === 'number') return String(x);
  if(typeof x !== 'string') return null;
  const s = x.trim();
  return s ? s : null;
}
/* texte, vide compris : '' dit « SimBrief ne donne rien », null « champ absent » */
function ofpBrut(x){
  if(typeof x === 'number') return String(x);
  return typeof x === 'string' ? x.trim() : null;
}
function ofpListe(x){
  if(Array.isArray(x)) return x;
  return (x && typeof x === 'object') ? [x] : [];
}
/* { chemin: valeur brute } des chemins d'OFP_REPERES presents dans le
   JSON ; un chemin absent n'y figure pas */
function ofpReperes(j){
  const out = {};
  OFP_REPERES.forEach(c=>{
    const p = c.split('.'), o = j[p[0]];
    if(o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, p[1])) out[c] = o[p[1]];
  });
  return out;
}
/* navlog : tableau en json=v2, objet { fix:[...] } en json=1 */
function ofpFixes(j){
  const nl = j && j.navlog;
  if(Array.isArray(nl)) return nl;
  return nl && typeof nl === 'object' ? ofpListe(nl.fix) : [];
}
/* alternate : tableau en json=v2 meme avec un seul degagement, objet ailleurs */
function ofpAltn(j){
  const a = ofpListe(j && j.alternate)[0];
  return a && typeof a === 'object' ? a : null;
}
/* la piste prevue dans la liste du TLR : celle des conditions, sinon plan_rwy */
function ofpPiste(bloc, planRwy){
  if(!bloc || typeof bloc !== 'object') return null;
  const liste = ofpListe(bloc.runway);
  const ids = [ofpTxt(bloc.conditions && bloc.conditions.planned_runway), ofpTxt(planRwy)];
  for(const id of ids){
    if(!id) continue;
    const r = liste.find(x=> x && ofpTxt(x.identifier) === id);
    if(r) return r;
  }
  return null;
}
function ofpVrai(x){ return x === true || ofpNum(x) === 1; }
/* duree en minutes : « HH:MM:SS » en json=v2, secondes ailleurs */
function ofpMinutes(x){
  if(typeof x === 'string'){
    const m = x.trim().match(/^(\d+):(\d{2})(?::(\d{2}))?$/);
    if(m) return Number(m[1]) * 60 + Number(m[2]) + Math.round(Number(m[3] || 0) / 60);
  }
  const s = ofpNum(x);
  return s === null ? null : Math.round(s / 60);
}
/* Mach au format du registre : « .78 » (« 78 », « .78 », « 0.78 », « M78 ») */
function ofpMach(x){
  const m = String(x == null ? '' : x).trim().match(/^(?:M|0)?\.?(\d{2})$/i);
  return m ? '.'+m[1] : null;
}

/* ------------------------------------------------------------
   NORMALISATION : un objet plat de valeurs typees, sans le Pilot ID ni
   le nom du capitaine. C'est lui qui se garde dans state.ofp.
   Masses en kg : un OFP en lb (params.units) est converti.
------------------------------------------------------------ */
function ofpNormaliser(j){
  if(!j || typeof j !== 'object') return null;
  const g = j.general || {}, or = j.origin || {}, de = j.destination || {};
  const al = ofpAltn(j), at = j.atc || {}, ac = j.aircraft || {}, pa = j.params || {};
  const fu = j.fuel || {}, we = j.weights || {}, ti = j.times || {}, wx = j.weather || {};
  const callsign = ofpTxt(at.callsign) ||
    ((ofpTxt(g.icao_airline) || '') + (ofpTxt(g.flight_number) || '')) || null;
  const orig = ofpTxt(or.icao_code), dest = ofpTxt(de.icao_code);
  if(!callsign && !orig && !dest) return null;          /* ce n'est pas un OFP */

  const lb = /^lb/i.test(ofpTxt(pa.units) || '');
  const kg = x=>{ const v = ofpNum(x); return v === null ? null : (lb ? v * 0.45359237 : v); };

  const fixes = ofpFixes(j);
  const toc = fixes.find(f=> f && ofpTxt(f.ident) === 'TOC') || null;
  const iToc = fixes.indexOf(toc);
  const iTod = fixes.findIndex(f=> f && ofpTxt(f.ident) === 'TOD');
  /* SID et STAR : general, sinon via_airway du premier fix de procedure avant
     le TOC et du dernier apres le TOD */
  const proc = fixes.map((f,i)=> ({ f:f, i:i })).filter(x=> x.f && ofpVrai(x.f.is_sid_star));
  const sidNav = proc.find(x=> iToc < 0 || x.i < iToc);
  const starNav = proc.slice().reverse().find(x=> iTod < 0 || x.i > iTod);

  /* route : general.route ; a defaut celle de l'ATC, sans son groupe vitesse/niveau */
  let route = ofpTxt(g.route) || ofpTxt(g.route_navigraph);
  if(!route && ofpTxt(at.route)) route = ofpTxt(at.route).replace(/^[NKM]\d{3,4}[FASM]\d{3,4}\s+/, '');

  const tlr = j.tlr && typeof j.tlr === 'object' ? j.tlr : null;
  const rTo = tlr ? ofpPiste(tlr.takeoff, or.plan_rwy) : null;
  const rLd = tlr ? ofpPiste(tlr.landing, de.plan_rwy) : null;
  const lnd = tlr && tlr.landing && typeof tlr.landing === 'object' ? tlr.landing : null;

  /* REV 39 · contraintes SID et STAR : chaque point du navlog qui porte une
     sid_star_altitude (« +3000 », « -29000 », « 8000 » ; [] quand vide).
     montee : stage CLB, ou, sans stage, avant le TOC */
  const cstr = [];
  fixes.forEach((f, i)=>{
    const alt = f ? ofpTxt(f.sid_star_altitude) : null;
    if(!alt) return;
    const st = ofpTxt(f.stage);
    cstr.push({ id:ofpTxt(f.ident), alt:alt, sidStar:ofpVrai(f.is_sid_star),
                montee: st ? /^CLB$/i.test(st) : (iToc < 0 || i < iToc) });
  });

  return {
    v: OFP_VERSION,
    reperes: ofpReperes(j),                               /* diagnostic : valeurs brutes */
    callsign: callsign,
    type: ofpTxt(ac.icaocode) || ofpTxt(ac.icao_code),
    orig: orig, dest: dest,
    altn: al ? ofpTxt(al.icao_code) : null,
    altnRoute: al ? ofpBrut(al.route) : null,
    ci: ofpNum(g.costindex),
    initAlt: ofpNum(g.initial_altitude),
    tropo: ofpNum(g.avg_tropopause),
    windComp: ofpNum(g.avg_wind_comp),
    routeDist: ofpNum(g.route_distance),
    route: route,
    sid: ofpTxt(g.sid_ident) || (sidNav ? ofpTxt(sidNav.f.via_airway) : null),
    sidTrans: ofpTxt(g.sid_trans),
    star: ofpTxt(g.star_ident) || (starNav ? ofpTxt(starNav.f.via_airway) : null),
    starTrans: ofpTxt(g.star_trans),
    steps: ofpBrut(g.stepclimb_string),
    navlog: fixes.length > 0,                             /* REV 39 : sans navlog, ALT CSTR en NIL */
    cstr: cstr,
    toc: toc ? { lat:ofpNum(toc.pos_lat), lon:ofpNum(toc.pos_long), oat:ofpNum(toc.oat) } : null,
    /* lot B · controles : route magnetique au TOC, masses maximales */
    tocTrackMag: toc ? ofpNum(toc.track_mag) : null,
    max: { tow:kg(we.max_tow), ldw:kg(we.max_ldw), zfw:kg(we.max_zfw) },
    lb: lb,
    m: {
      zfw:kg(we.est_zfw), ramp:kg(fu.plan_ramp), taxi:kg(fu.taxi), trip:kg(fu.enroute_burn),
      cont:kg(fu.contingency), altn:kg(fu.alternate_burn), reserve:kg(fu.reserve),
      extra:kg(fu.extra), tow:kg(we.est_tow), ldw:kg(we.est_ldw),
      cargo:kg(we.cargo), payload:kg(we.payload),
      oew:kg(we.oew)                                      /* REV 39 : controle de ZFW */
    },
    /* panneau Valeurs du vol (data/ofp_valeurs_map.js) */
    airline: ofpTxt(g.icao_airline), flightNumber: ofpTxt(g.flight_number),
    reg: ofpTxt(ac.reg), fin: ofpTxt(ac.fin), selcal: ofpTxt(ac.selcal),
    taxiOut: ofpMinutes(ti.taxi_out), taxiIn: ofpMinutes(ti.taxi_in), blockMin: ofpMinutes(ti.sched_block),
    altnDist: al ? ofpNum(al.gc_distance) : null, altnCap: al ? ofpNum(al.track_mag) : null,
    climbProfile: ofpTxt(g.climb_profile), descentProfile: ofpTxt(g.descent_profile),
    cruiseMach: ofpTxt(g.cruise_mach),
    pax: ofpNum(we.pax_count),
    rwyDep: ofpTxt(or.plan_rwy),
    rwyArr: ofpTxt(de.plan_rwy) || (lnd && lnd.conditions ? ofpTxt(lnd.conditions.planned_runway) : null),
    origElev: ofpNum(or.elevation), origTransAlt: ofpNum(or.trans_alt),
    destElev: ofpNum(de.elevation), destTransAlt: ofpNum(de.trans_alt), destTransLvl: ofpNum(de.trans_level),
    to: rTo ? {
      v1:ofpNum(rTo.speeds_v1), vr:ofpNum(rTo.speeds_vr), v2:ofpNum(rTo.speeds_v2),
      flap:ofpTxt(rTo.flap_setting), thrust:ofpTxt(rTo.thrust_setting),
      flex:ofpNum(rTo.flex_temperature), bleed:ofpBrut(rTo.bleed_setting), anti:ofpBrut(rTo.anti_ice_setting),
      crs:ofpNum(rTo.magnetic_course)
    } : null,
    ldgCond: lnd ? {
      flap: lnd.conditions ? ofpBrut(lnd.conditions.flap_setting) : null,
      vref: lnd.distance_dry ? ofpNum(lnd.distance_dry.speeds_vref) : null,
      /* REV 39 · autobrake arrivee (equipe/messages/005) : etat de surface
         prevu (« dry », « wet ») et freinage de l'analyse d'atterrissage
         sur piste seche et mouillee, tel quel (« MAX MAN » sur SK2801) */
      surface: lnd.conditions ? ofpTxt(lnd.conditions.surface_condition) : null,
      freinSec: lnd.distance_dry ? ofpTxt(lnd.distance_dry.brake_setting) : null,
      freinMouille: lnd.distance_wet ? ofpTxt(lnd.distance_wet.brake_setting) : null
    } : null,
    ldg: rLd ? {
      id:ofpTxt(rLd.identifier), ils:ofpBrut(rLd.ils_frequency),
      crs:ofpNum(rLd.magnetic_course), hw:ofpNum(rLd.headwind_component)
    } : null,
    metar: ofpTxt(de.metar) || ofpTxt(wx.dest_metar),
    genere: ofpTxt(pa.time_generated),
    airac: ofpTxt(pa.airac),
    units: ofpTxt(pa.units),
    depart: ofpTxt(ti.sched_out)
  };
}
function ofpValide(o){ return !!(o && typeof o === 'object' && o.v === OFP_VERSION && o.m); }

/* ============================================================
   2 · FORMATS (§A.6 du dossier, page_A380-800_FMS.md)
============================================================ */
const OFP_FMT = {
  entier: x=> x === null || x === undefined ? null : String(Math.round(x)),
  /* tonnes, une decimale, point decimal : 61657 kg donne 61.7 */
  t: kg=> kg === null || kg === undefined ? null : (Math.round(kg / 100) / 10).toFixed(1),
  /* FL sur trois chiffres : 35000 ft donne FL350 */
  fl: ft=> ft === null || ft === undefined ? null : 'FL'+String(Math.round(ft / 100)).padStart(3,'0'),
  /* entier signe, rien devant le positif : -58 */
  temp: x=> x === null || x === undefined ? null : String(Math.round(x) + 0),
  /* composante moyenne : HD si negative, TL sinon, trois chiffres */
  vent: c=> c === null || c === undefined ? null : (c < 0 ? 'HD' : 'TL')+String(Math.abs(Math.round(c))).padStart(3,'0'),
  /* reduction et acceleration : elevation + 1500 / + 3000 ft, a la centaine
     SUPERIEURE (§4 et §A.4 du dossier ; REV 39, la centaine la plus proche
     donnait 1500 / 3000 a EKCH, 17 ft, au lieu de 1600 / 3100) */
  red: e=> e === null || e === undefined ? null : String(Math.ceil((e + 1500) / 100) * 100),
  acc: e=> e === null || e === undefined ? null : String(Math.ceil((e + 3000) / 100) * 100),
  cap: x=> x === null || x === undefined ? null : String(Math.round(x)).padStart(3,'0'),
  /* ddmmN/dddmm, minutes arrondies : 46.579, 11.642 donne 4635N/01139.
     Format releve sur le tutoriel (etapes 49, 50 et 57 : 0911N/12434 tape,
     accepte par le MCDU d'IF, affiche 0911N/1243) : latitude avec sa lettre,
     longitude est SANS lettre. Une longitude ouest garde W, faute d'exemple. */
  coord: (lat, lon)=>{
    if(lat === null || lon === null || lat === undefined || lon === undefined) return null;
    const p = (v, w, pos, neg)=>{
      const a = Math.abs(v);
      let deg = Math.floor(a), min = Math.round((a - deg) * 60);
      if(min === 60){ deg++; min = 0; }
      return String(deg).padStart(w,'0')+String(min).padStart(2,'0')+(v < 0 ? neg : pos);
    };
    return p(lat, 2, 'N', 'S')+'/'+p(lon, 3, '', 'W');
  },
  /* « ORIG/0350/FIX/0370... » : chaque couple FIX/FL apres le premier */
  paliers: s=>{
    if(s === null || s === undefined) return null;
    const t = String(s).split('/').map(x=> x.trim()).filter(Boolean);
    const out = [];
    for(let i = 2; i + 1 < t.length; i += 2){
      const n = ofpNum(t[i+1]);
      if(n !== null) out.push(t[i]+'/FL'+String(Math.round(n)).padStart(3,'0'));
    }
    return out.length ? out.join(' ') : 'vide';
  },
  poussee: s=>{
    if(!s) return null;
    if(/FLEX/i.test(s)) return 'FLEX';
    if(/DERAT|^D-?TO|^D\d/i.test(s)) return 'DERATED';
    if(/TOGA|^TO$|MAX/i.test(s)) return 'TOGA';
    return s.toUpperCase();
  },
  /* bleed_setting absent : NIL, motif en note de la ligne (equipe/messages/006) */
  packs: s=> s === null || s === undefined ? null : (/\bON\b/i.test(s) ? 'ON' : 'OFF/APU'),
  antiGivre: s=>{
    if(!s || /OFF/i.test(s)) return 'OFF';
    if(/WING/i.test(s)) return 'ENG + WING';
    if(/ENG/i.test(s)) return 'ENG ONLY';
    return s.toUpperCase();
  },
  /* FULL ou CONF3 ; absent : FULL */
  conf: s=>{
    if(!s || /FULL/i.test(s)) return 'FULL';
    if(/3/.test(s)) return 'CONF3';
    return s.toUpperCase();
  }
};

/* METAR : vent ddd/ff (VRB garde), temperature, QNH en hPa */
function ofpMetar(m){
  const r = { wind:null, oat:null, qnh:null };
  if(!m) return r;
  const v = m.match(/(?:^|\s)(\d{3}|VRB)(\d{2,3})(?:G\d{2,3})?(KT|MPS)(?=\s|$)/);
  if(v){
    const f = v[3] === 'MPS' ? Math.round(Number(v[2]) * 1.943844) : Number(v[2]);
    r.wind = v[1]+'/'+String(f).padStart(2,'0');
  }
  const t = m.match(/(?:^|\s)(M?\d{2})\/(?:M?\d{2})?(?=\s|$)/);
  if(t) r.oat = String(Number(t[1].replace('M','-')) + 0);
  const q = m.match(/(?:^|\s)Q(\d{4})(?=\s|$)/);
  if(q) r.qnh = String(Number(q[1]));
  else{
    const a = m.match(/(?:^|\s)A(\d{4})(?=\s|$)/);
    if(a) r.qnh = String(Math.round(Number(a[1]) / 100 * 33.8639));
  }
  return r;
}

/* ------------------------------------------------------------
   ROUTE : general.route sans la SID en tete ni la STAR en fin, puis
   VIA/TO pour chaque airway et la liste des points qui suivent un DCT.
   Sans SID, le premier point se saisit a la main : il compte parmi les
   points hors airway.
------------------------------------------------------------ */
const OFP_PROC = /^[A-Z]{2,5}\d[A-Z]$/;          /* TURB7Q, BORD8R, ONVA1L */
function ofpRoute(route, sid, star){
  if(!route) return null;
  let t = route.split(/\s+/).map(x=> x.replace(/\/.*$/, '')).filter(Boolean);
  let via = 'DCT';
  if(t.length && (t[0] === sid || OFP_PROC.test(t[0]))){ t = t.slice(1); via = null; }
  if(t.length && (t[t.length-1] === star || OFP_PROC.test(t[t.length-1]))) t = t.slice(0, -1);
  const aw = [], dct = [];
  let attendPoint = true;
  t.forEach(x=>{
    if(attendPoint){
      if(x === 'DCT'){ via = 'DCT'; return; }
      if(via === 'DCT') dct.push(x); else if(via) aw.push(via+'/'+x);
      via = null; attendPoint = false;
    }else if(x === 'DCT' || /\d/.test(x)){
      via = x; attendPoint = true;
    }else{
      dct.push(x);                                 /* deux points de suite : DCT implicite */
    }
  });
  return { airways:aw, dct:dct };
}

/* ------------------------------------------------------------
   VUE FORMATEE : ce que les tables de ofp_map.js lisent. Chaine,
   'vide', ou null (donnee absente : NIL). undefined pour APPR sans ILS :
   la ligne se replie sur la feuille.
------------------------------------------------------------ */
function ofpPlancherType(type){
  return (typeof plancherType !== 'undefined' ? plancherType : require('./data/planchers_types.js').plancherType)(type);
}
function ofpDerive(n){
  const F = OFP_FMT, m = n.m || {}, to = n.to, ld = n.ldg, lc = n.ldgCond;
  const d = {
    callsign:n.callsign, orig:n.orig, dest:n.dest, altn:n.altn, type:n.type,
    /* route de degagement absente ou vide : NIL, motif en note (equipe/messages/006) */
    altnRoute: n.altnRoute || null,
    ci:F.entier(n.ci), crzFl:F.fl(n.initAlt), crzTemp:F.temp(n.toc ? n.toc.oat : null),
    tropo: n.tropo === null ? '36090' : F.entier(n.tropo),
    tripWind:F.vent(n.windComp),
    zfw:F.t(m.zfw), block:F.t(m.ramp), taxi:F.t(m.taxi), trip:F.t(m.trip),
    rteRsv:F.t(m.cont), altnFuel:F.t(m.altn), final:F.t(m.reserve), extra:F.t(m.extra),
    tow:F.t(m.tow), lw:F.t(m.ldw),
    minFuelDest: m.altn === null || m.reserve === null || m.altn === undefined || m.reserve === undefined
      ? null : F.t(m.altn + m.reserve),
    rteRsvPct: m.cont === null || m.cont === undefined || !m.trip ? null : (m.cont / m.trip * 100).toFixed(1),
    pax:F.entier(n.pax),
    rwyDep:n.rwyDep, rwyArr:n.rwyArr,
    sid:n.sid, star:n.star,
    sidTrans:n.sidTrans || 'NONE', starTrans:n.starTrans || 'NONE',
    routeDist:F.entier(n.routeDist),
    tocCoord: n.toc ? F.coord(n.toc.lat, n.toc.lon) : 'vide',
    steps:F.paliers(n.steps),
    v1: to ? F.entier(to.v1) : null, vr: to ? F.entier(to.vr) : null, v2: to ? F.entier(to.v2) : null,
    flaps: to ? to.flap : null,
    thrust: to ? F.poussee(to.thrust) : null,
    packs: to ? F.packs(to.bleed) : null,
    /* analyse de decollage presente, bleed_setting absent : note de la ligne PACKS */
    packsSansBleed: !!to && (to.bleed === null || to.bleed === undefined),
    antiIce: to ? F.antiGivre(to.anti) : null,
    thrRedDep:F.red(n.origElev), accelDep:F.acc(n.origElev), transAltDep:F.entier(n.origTransAlt),
    thrRedArr:F.red(n.destElev), accelArr:F.acc(n.destElev), transAltArr:F.entier(n.destTransAlt),
    transLvlArr:F.fl(n.destTransLvl),
    ils: ld ? (ld.ils || 'vide') : null,
    magCrs: ld ? F.cap(ld.crs) : null,
    ldgSansIls: !!(ld && !ld.ils),
    ldgConf: lc ? F.conf(lc.flap) : null,
    vref: lc ? F.entier(lc.vref) : null
  };
  const flex = !!(to && /FLEX/i.test(to.thrust || ''));
  d.flexOuToga = to ? (flex ? F.entier(to.flex) : 'TOGA') : null;
  d.flexOuVide = to ? (flex ? F.entier(to.flex) : 'vide') : null;
  d.apprIls = !ld ? null : (ld.ils && ld.id ? 'ILS'+ld.id : undefined);
  /* VAPP : VREF + tiers du vent de face, borne entre +5 et +15 ;
     vent de face negatif ou absent : +5 */
  if(lc && lc.vref !== null){
    const hw = ld && ld.hw !== null ? ld.hw : 0;
    d.vapp = String(Math.round(lc.vref) + Math.min(15, Math.max(5, Math.round(hw / 3))));
  }else d.vapp = null;
  /* §A.4, exception au temps 2 : Vref et Vapp ne descendent jamais sous le
     plancher observe du type (data/planchers_types.js, §5.1) ; la valeur
     de l'OFP est relevee, et d.releves le garde pour l'onglet ALERTES.
     L'OFP ne donne pas de Plancher finale : la feuille REV le porte. */
  d.releves = [];
  const pl = ofpPlancherType(n.type);
  if(pl) ['vref', 'vapp'].forEach(k=>{
    if(d[k] === null || d[k] === undefined || !pl[k] || Number(d[k]) >= pl[k]) return;
    d.releves.push({ cle:k, ofp:d[k], plancher:String(pl[k]), type:String(n.type).toUpperCase(), origine:pl.origine });
    d[k] = String(pl[k]);
  });
  /* REV 39 · §2.5 : VERT REV · ALT CSTR lit les contraintes SID et STAR du
     navlog, sans valeur par defaut (plus de « TOC FL350 ») ; ARRIVAL · VIA
     est la transition d'approche, absente de l'OFP : « sinon NONE » */
  d.altCstr = ofpAltCstr(n);
  d.viaAppr = 'NONE';
  const r = ofpRoute(n.route, n.sid, n.star);
  d.airways = r ? (r.airways.length ? r.airways.join(' ') : 'vide') : null;
  d.pointsDct = r ? (r.dct.length ? r.dct.join(' ') : 'vide') : null;
  const w = ofpMetar(n.metar);
  d.metarWind = w.wind; d.metarOat = w.oat; d.metarQnh = w.qnh;

  /* ---- panneau Valeurs du vol : formats du parseur (registre.js) ---- */
  const kgInt = x=> x === null || x === undefined ? null : String(Math.round(x));
  const minDiv = m.altn === null || m.altn === undefined || m.reserve === null || m.reserve === undefined
    ? null : m.altn + m.reserve;
  d.kg = {
    cargo:kgInt(m.cargo), payload:kgInt(m.payload), zfw:kgInt(m.zfw), extra:kgInt(m.extra),
    ramp:kgInt(m.ramp), trip:kgInt(m.trip), tow:kgInt(m.tow), ldw:kgInt(m.ldw),
    minDiv:kgInt(minDiv),
    /* §3 du dossier : BINGO = MIN DIV + 5 %, arrondi au kg superieur */
    bingo: minDiv === null ? null : String(Math.ceil(minDiv * 1.05 - 1e-9))
  };
  d.airline = n.airline || null;
  d.fltnum = n.flightNumber && /^\d{1,5}$/.test(n.flightNumber) ? String(Number(n.flightNumber)) : null;
  d.trajet = n.orig && n.dest ? n.orig+' → '+n.dest : null;
  const hm = String(n.depart || '').match(/T(\d{2}):(\d{2})/);
  d.eobt = hm ? hm[1]+hm[2] : null;
  d.immat = n.reg || null; d.fin = n.fin || null; d.selcal = n.selcal || null;
  d.airac = n.airac || null;
  d.taxiTime = n.taxiOut === null || n.taxiOut === undefined || n.taxiIn === null || n.taxiIn === undefined
    ? null : n.taxiOut+' / '+n.taxiIn;
  d.blockTime = n.blockMin === null || n.blockMin === undefined
    ? null : Math.floor(n.blockMin / 60)+':'+String(n.blockMin % 60).padStart(2,'0');
  d.flNum = n.initAlt == null ? null : String(Math.round(n.initAlt / 100));   /* 35000 ft -> 350 */
  d.rte = n.route || null;
  d.capDep = to && to.crs !== null && to.crs !== undefined ? F.cap(to.crs) : null;
  d.altnCap = n.altnCap === null || n.altnCap === undefined ? null : F.cap(n.altnCap);
  d.altnDist = n.altnDist === null || n.altnDist === undefined ? null : F.entier(n.altnDist);
  d.ilsFreq = ld && ld.ils ? ld.ils : null;                /* pas d'ILS : case laissee */
  const cp = String(n.climbProfile || '').split('/'), dp = String(n.descentProfile || '').split('/');
  const vit = x=> /^\d{3}$/.test(String(x || '').trim()) ? String(Number(x)) : null;
  d.clbBas = cp.length === 3 ? vit(cp[0]) : null;
  d.clbIas = cp.length === 3 ? vit(cp[1]) : null;
  d.clbMach = cp.length === 3 ? ofpMach(cp[2]) : null;
  d.crzMach = ofpMach(n.cruiseMach);
  d.desMach = dp.length === 3 ? ofpMach(dp[0]) : null;
  d.desIas = dp.length === 3 ? vit(dp[1]) : null;
  d.pilotId = null;                                        /* pose par ofpAdopter, jamais garde */
  /* REV 39 · cases tenues par une regle du dossier ou NIL motive */
  const R = ofpReglesRev39(n, d);
  d.r = R.r; d.motifs = R.motifs; d.details = R.details;
  return d;
}

/* ------------------------------------------------------------
   REV 39 · TABLE « SOURCE DE CHAQUE CASE » DU §A.4
   Les cases que la feuille ne porte plus et que l'OFP ne donne pas tel
   quel : une regle ecrite du dossier appliquee a une donnee de l'OFP, ou
   NIL avec son motif. Jamais une valeur par defaut sans regle : une donnee
   d'entree absente donne NIL, et le motif dit laquelle.
   Rend { r: { cle: valeur }, motifs: { cle: motif du NIL },
          details: { cle: d'ou vient la valeur, pour l'info-bulle } }.
------------------------------------------------------------ */
/* §5.1, APPROCHE LISSE PAR TYPE : « A318 à A21N » */
const OFP_FAMILLE_A320 = ['A318','A319','A320','A321','A19N','A20N','A21N'];
function ofpMasseVide(type){
  return (typeof masseVideType !== 'undefined' ? masseVideType : require('./data/masses_vide.js').masseVideType)(type);
}
function ofpMasseVideNonReleve(type){
  return (typeof masseVideNonReleve !== 'undefined' ? masseVideNonReleve : require('./data/masses_vide.js').masseVideNonReleve)(type);
}
/* altitude d'une contrainte du navlog : « +3000 », « -29000 », « 8000 »,
   « FL070 » ; rend { signe, ft }, ou null si illisible */
function ofpCstrAlt(s){
  const m = String(s == null ? '' : s).trim().match(/^([+-]?)\s*(?:FL\s*(\d{2,3})|(\d{3,5}))$/i);
  if(!m) return null;
  return { signe:m[1], ft: m[2] ? Number(m[2]) * 100 : Number(m[3]) };
}
/* §2.5, VERT REV · ALT CSTR : « point puis altitude au format 5000 ou
   FL350 ». FL au-dessus de l'altitude de transition du depart (montee) ou
   a partir du niveau de transition de l'arrivee (descente) ; le signe de
   l'OFP (+ au-dessus, - au-dessous) est garde. Navlog absent : null (NIL) ;
   aucune contrainte : « vide » */
function ofpAltCstr(n){
  if(!n || !n.navlog) return null;
  const out = [];
  (n.cstr || []).forEach(c=>{
    const a = ofpCstrAlt(c.alt);
    const t = c.montee ? n.origTransAlt : n.destTransLvl;
    let v = c.alt;                                   /* illisible : tel que l'OFP l'ecrit */
    if(a){
      const fl = typeof t === 'number' && (c.montee ? a.ft > t : a.ft >= t);
      v = a.signe+(fl ? 'FL'+String(Math.round(a.ft / 100)).padStart(3,'0') : String(a.ft));
    }
    out.push((c.id || 'NIL')+' '+v);
  });
  return out.length ? out.join(', ') : 'vide';
}
function ofpReglesRev39(n, d){
  const r = {}, motifs = {}, details = {}, m = n.m || {};
  const nil = (k, motif)=>{ r[k] = 'NIL'; motifs[k] = motif; };
  const type = String(n.type || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

  /* §4 : MAX au decollage, c'est ce que le memo T.O attend */
  r.autobrkdep = 'MAX';
  /* equipe/messages/005 (remplace la regle LO / MED de 003) : freinage de
     l'analyse d'atterrissage, distance_wet si la surface prevue est « wet »,
     sinon distance_dry, recopie tel quel ; absent : NIL motive */
  {
    const lc = n.ldgCond;
    const mouille = !!(lc && lc.surface && /^wet$/i.test(lc.surface));
    const v = lc ? (mouille ? lc.freinMouille : lc.freinSec) : null;
    const ch = 'tlr.landing.'+(mouille ? 'distance_wet' : 'distance_dry')+'.brake_setting';
    if(v){
      r.autobrkarr = v;
      details.autobrkarr = ch+(lc.surface ? ' (surface '+lc.surface+')' : '');
    }else nil('autobrkarr', 'absent de l\'OFP : '+(lc ? ch : 'analyse d\'atterrissage (tlr.landing)'));
  }
  /* §A.4 : premiere contrainte de la SID en montee, a defaut elevation de
     depart + 3 000 ft, centaine superieure */
  {
    const c = (n.cstr || []).find(x=> x.sidStar && x.montee);
    if(c){
      const a = ofpCstrAlt(c.alt);
      if(a){ r.altinit = String(a.ft); details.altinit = 'contrainte de SID au point '+c.id+' (« '+c.alt+' »)'; }
      else nil('altinit', 'contrainte de SID illisible au point '+c.id+' : « '+c.alt+' »');
    }else if(typeof n.origElev === 'number'){
      r.altinit = String(Math.ceil((n.origElev + 3000) / 100) * 100);
      details.altinit = 'aucune contrainte de SID dans le navlog : élévation '+(n.orig || 'de départ')+' '+n.origElev+' ft + 3 000, centaine supérieure';
    }else nil('altinit', 'ni contrainte de SID dans le navlog, ni élévation de départ (origin.elevation)');
  }
  /* §A.4 : elevation d'arrivee + 200 ft, CAT I */
  if(typeof n.destElev === 'number'){
    r.da = String(Math.round(n.destElev) + 200);
    details.da = 'élévation '+(n.dest || 'd\'arrivée')+' '+n.destElev+' ft + 200, CAT I ; un minimum charté plus haut l\'emporte';
  }else nil('da', 'élévation d\'arrivée absente de l\'OFP (destination.elevation)');
  /* §A.4 et §6.6 : 10 NM du seuil ; le point, l'OFP ne le porte pas */
  r.inbound = '10';
  nil('inbwpt', 'l\'OFP ne porte pas l\'approche : le FAF se lit au F-PLN une fois l\'approche insérée');
  /* §9 : registre des masses a vide */
  {
    const mv = ofpMasseVide(type);
    if(mv){
      r.oew = String(mv.kg);
      details.oew = 'registre du §9, '+type+(mv.approx ? ', valeur écrite « ≈ » au registre' : '')+' : '+mv.source;
    }else if(ofpMasseVideNonReleve(type)) nil('oew', ofpMasseVideNonReleve(type));   /* equipe/messages/006 */
    else nil('oew', type ? 'type '+type+' absent du registre des masses à vide (§9) : masse à donner par Milan (alerte du §A.2)'
                         : 'type absent de l\'OFP (aircraft.icaocode)');
  }
  /* §5.1 : V2 de l'OFP + 10 */
  if(d.v2 !== null && d.v2 !== undefined) r.clbinit = String(Number(d.v2) + 10);
  else nil('clbinit', 'V2 absente de l\'OFP (analyse de piste)');
  /* §5.1, approche lisse par type, sur le LW de l'OFP */
  if(OFP_FAMILLE_A320.indexOf(type) >= 0){
    if(typeof m.ldw === 'number'){
      r.applisse = String(Math.round(2 * m.ldw / 1000 + 85));
      details.applisse = 'famille A320 : 2 × LW '+(m.ldw / 1000).toFixed(1)+' t + 85';
    }else nil('applisse', 'LW absente de l\'OFP (weights.est_ldw)');
  }else if(d.vref !== null && d.vref !== undefined){
    r.applisse = String(Number(d.vref) + 50);
    details.applisse = (type === 'CRJX' ? 'CRJX : Vref volets 45' : 'autres types : Vref')+' '+d.vref+' + 50';
  }else nil('applisse', 'Vref absente de l\'OFP (analyse de piste)');
  /* §5.1 : 180 */
  r.vfaf = '180';
  /* §6.4 : Vapp - 5, relevee au plancher observe du type (§5.1) */
  if(d.vapp !== null && d.vapp !== undefined){
    let v = Number(d.vapp) - 5;
    const pl = ofpPlancherType(n.type);
    if(pl && pl.vplancher && v < pl.vplancher){
      d.releves.push({ cle:'vplancher', ofp:String(v), plancher:String(pl.vplancher), type:type, origine:pl.origine });
      v = pl.vplancher;
    }
    r.vplancher = String(v);
  }else nil('vplancher', 'Vapp absente : Vref absente de l\'OFP (analyse de piste)');
  /* hors feuille depuis la REV 39, et l'OFP ne les porte pas */
  nil('fuelfactor', 'hors feuille depuis la REV 39 : réglage enregistré du §0.2 bis, non restitué par l\'OFP au format P00');
  nil('modes', 'aucun code Mode-S dans l\'OFP SimBrief');
  return { r:r, motifs:motifs, details:details };
}

/* ------------------------------------------------------------
   PANNEAU VALEURS DU VOL : REMPLISSAGE EN DEUX TEMPS (§A.4 du dossier)
   Temps 1, la feuille REV ; temps 2, les cases se reecrivent sur l'OFP.
   Fonctions pures, testees sous Node. A l'import, une case :
   - que l'OFP fournit : prend la valeur OFP, qu'elle vienne de la
     feuille REV, d'un OFP precedent, ou qu'elle soit vide ; badge OFP ;
   - saisie a la main : conservee, elle prime sur l'OFP ;
   - que l'OFP ne fournit pas : garde la valeur REV, badge REV ; le
     reste d'un OFP precedent, qui serait la valeur d'un autre vol,
     reprend la valeur de la feuille, ou s'efface.
   Badges de comparaison sous la case : « REV 22R » sous une case OFP
   dont la feuille annoncait autre chose (un clic retablit la REV),
   « OFP 12 » sous une case REV ou saisie dont l'OFP differe (un clic
   reprend l'OFP). rev : valeurs lues dans la feuille (revValeurs).
   Marque ofpVals : valeur de l'OFP ; une feuille rechargee ne
   l'ecrase pas (fillFrom, alert.js).
------------------------------------------------------------ */
const ofpBrin = x=> String(x == null ? '' : x).trim();
function ofpMemeValeur(a, b){
  const n = x=> String(x == null ? '' : x).replace(/\s+/g, '').toLowerCase();
  return n(a) === n(b);
}
function ofpValeurs(d){
  const out = {};
  ofpMaps().valeurs.forEach(e=>{
    const v = e.v(d);
    const s = v === null || v === undefined ? '' : String(v).trim();
    out[e.champ] = s ? s : null;
  });
  return out;
}
/* REV 39 · source de chaque valeur que l'import ecrit : { cle: { src, ref,
   motif, detail } }. src : 'OFP' (lue dans l'OFP), 'RÈGLE' (regle du
   dossier appliquee a l'OFP, § dans ref), 'NIL' (motif). Les genres
   viennent du registre (sources.genre, sources.ref, sources.motif) ;
   un NIL rendu par une regle prend le motif de ofpReglesRev39. */
function ofpSourcesValeurs(d){
  const out = {};
  ofpMaps().valeurs.forEach(e=>{
    const v = e.v(d);
    const s = v === null || v === undefined ? '' : String(v).trim();
    if(!s) return;
    if(/^nil$/i.test(s))
      out[e.champ] = { src:'NIL', ref:e.ref || null, motif:(d.motifs && d.motifs[e.champ]) || e.motif || null };
    else
      out[e.champ] = { src:e.genre === 'regle' ? 'RÈGLE' : 'OFP', ref:e.ref || null, motif:null,
                       detail:(d.details && d.details[e.champ]) || null, chemin:e.src || null };
  });
  return out;
}
/* REV 39 · compte des cases par source, pour la pastille d'en-tete :
   cases venues de l'import (OFP, RÈGLE ou NIL selon sources), reprises de
   la feuille (FEUILLE), saisies a la main (manuel), vides */
function ofpCompteSources(etat, sources, cles){
  const c = { OFP:0, 'RÈGLE':0, NIL:0, FEUILLE:0, manuel:0, vide:0 };
  cles.forEach(k=>{
    if(!ofpBrin(etat.values[k])){ c.vide++; return; }
    if(etat.ofpVals && etat.ofpVals[k]){ c[(sources[k] && sources[k].src) || 'OFP']++; return; }
    if(etat.auto && etat.auto[k]){ c.FEUILLE++; return; }
    c.manuel++;
  });
  return c;
}
function ofpCompteTexte(c, total){
  const p = [];
  [['OFP','OFP'], ['RÈGLE','règle'], ['FEUILLE','feuille'], ['NIL','NIL'], ['manuel','manuel'], ['vide','vide']]
    .forEach(([k, nom])=>{ if(c[k]) p.push(c[k]+' '+nom+(k === 'manuel' || k === 'vide' ? (c[k] > 1 ? 's' : '') : '')); });
  return total+' cases : '+p.join(' · ');
}

/* etat : { values, auto, ofpVals } ; cles : toutes les cles du panneau.
   Rend le nouvel etat et les cles touchees, sans modifier etat. */
function ofpCopie(etat){
  return { values:Object.assign({}, etat.values), auto:Object.assign({}, etat.auto),
           ofpVals:Object.assign({}, etat.ofpVals) };
}
const ofpSaisie = (etat, k)=> !!ofpBrin(etat.values[k]) && !(etat.auto && etat.auto[k]) &&
                               !(etat.ofpVals && etat.ofpVals[k]);
function ofpFusionValeurs(etat, vals, cles, rev){
  const r = ofpCopie(etat);
  rev = rev || {};
  r.remplis = []; r.effaces = [];
  cles.forEach(k=>{
    const v = vals[k] === undefined ? null : vals[k];
    if(ofpSaisie(r, k)) return;                    /* saisie a la main : elle prime */
    if(v === null){
      if(!r.ofpVals[k]) return;                    /* REV ou vide, non fourni : intact */
      delete r.ofpVals[k];                         /* reste d'un OFP precedent */
      const f = ofpBrin(rev[k]);
      if(f){ r.values[k] = f; r.auto[k] = 1; } else delete r.values[k];
      r.effaces.push(k);
      return;
    }
    r.values[k] = v; delete r.auto[k]; r.ofpVals[k] = 1;
    r.remplis.push(k);
  });
  return r;
}
/* badges de comparaison : { cle: { src, v } }. src 'REV' sous une case
   OFP dont la feuille differe ; src 'OFP' sous une case REV ou saisie
   dont l'OFP differe */
function ofpComparaisons(etat, vals, rev){
  const out = {};
  rev = rev || {};
  Object.keys(vals).forEach(k=>{
    const v = vals[k], actuel = ofpBrin(etat.values[k]);
    if(v === null || !actuel) return;
    if(etat.ofpVals && etat.ofpVals[k]){
      const f = ofpBrin(rev[k]);
      if(f && !ofpMemeValeur(f, actuel)) out[k] = { src:'REV', v:f };
    }else if(!ofpMemeValeur(actuel, v)) out[k] = { src:'OFP', v:v };
  });
  return out;
}
/* bilan de l'etat courant : il suit les clics sur les badges. remplis :
   cases OFP, dont revDiff differentes de la feuille ; rev : REV que
   l'OFP ne fournit pas ; revRetablis : REV gardees la ou l'OFP fournit
   une valeur (badge « REV x » touche, ou vol enregistre avant la v56,
   quand la REV primait) ; vides : ni valeur, ni OFP */
function ofpBilan(etat, vals, cles, rev){
  const b = { remplis:[], revDiff:[], manuels:[], rev:[], revRetablis:[], vides:[],
              feuille: !!rev && Object.keys(rev).length > 0 };
  const cmp = ofpComparaisons(etat, vals, rev);
  cles.forEach(k=>{
    const v = vals[k] === undefined ? null : vals[k];
    if(!ofpBrin(etat.values[k])){ if(v === null) b.vides.push(k); return; }
    if(etat.ofpVals && etat.ofpVals[k]){ b.remplis.push(k); if(cmp[k]) b.revDiff.push(k); return; }
    if(etat.auto && etat.auto[k]){ (v === null ? b.rev : b.revRetablis).push(k); return; }
    b.manuels.push(k);
  });
  return b;
}
/* « 47 remplis par l'OFP dont 28 différents de la feuille REV, 0 manuel,
   17 REV conservés (non fournis par SimBrief) » */
function ofpBilanTexte(b, conflit){
  const p = (n, s, pl)=> n+' '+(n > 1 ? pl : s);
  return 'VALEURS DU VOL : '+p(b.remplis.length, 'rempli', 'remplis')+' par l\'OFP'+
    (b.feuille ? ' dont '+p(b.revDiff.length, 'différent', 'différents')+' de la feuille REV' : '')+
    ', '+p(b.manuels.length, 'manuel', 'manuels')+
    (b.revRetablis.length ? ', '+b.revRetablis.length+' REV '+(b.revRetablis.length > 1 ? 'préférés' : 'préféré')+' à l\'OFP' : '')+
    (b.feuille ? ', '+b.rev.length+' REV '+(b.rev.length > 1 ? 'conservés' : 'conservé')+' (non fournis par SimBrief)' : '')+
    (b.vides.length ? ', '+p(b.vides.length, 'case vide', 'cases vides') : '')+
    (conflit ? ' · '+conflit : '');
}
/* badge « OFP 12 » : la case reprend la valeur de l'OFP */
function ofpReprendre(etat, vals, k){
  const r = ofpCopie(etat);
  r.changes = [];
  const v = vals[k] === undefined ? null : vals[k];
  if(v === null) return r;
  r.values[k] = v; delete r.auto[k]; r.ofpVals[k] = 1;
  r.changes.push(k);
  return r;
}
/* badge « REV 22R » : la case retrouve la valeur de la feuille (choix du
   pilote, cas rare) ; badge REV, et « OFP 12 » dessous pour revenir */
function ofpRetablir(etat, rev, k){
  const r = ofpCopie(etat);
  r.changes = [];
  const f = ofpBrin((rev || {})[k]);
  if(!f) return r;
  r.values[k] = f; r.auto[k] = 1; delete r.ofpVals[k];
  r.changes.push(k);
  return r;
}
/* masses en kg : espace des milliers dans le badge, « OFP 82 881 » */
const OFP_MASSES = ['fret','payload','zfw','extra','bloc','bingo','mindiv','trip','tow','lw','oew'];
function ofpAffiche(k, v){
  return OFP_MASSES.indexOf(k) >= 0 && /^\d{4,}$/.test(v) ? v.replace(/\B(?=(\d{3})+$)/g, ' ') : v;
}

/* ============================================================
   3 · LIGNES DE LA SECTION SAISIE FMS
============================================================ */
function ofpMaps(){
  if(typeof OFP_MAP_A320 !== 'undefined')
    return { A320:OFP_MAP_A320, A388:OFP_MAP_A388, valeurs:OFP_VALEURS_MAP, types:FMS_TYPES, famille:fmsFamille };
  const M = require('./data/ofp_map.js'), V = require('./data/ofp_valeurs_map.js'),
        T = require('./data/fms_types.js');
  return { A320:M.OFP_MAP_A320, A388:M.OFP_MAP_A388, valeurs:V.OFP_VALEURS_MAP, types:T.FMS_TYPES, famille:T.fmsFamille };
}
/* table d'apres le type (data/fms_types.js) : FMS Airbus -> A320,
   FMS A380 / A350 -> A388 ; type inconnu ou non Airbus : null */
function ofpTable(type){
  const M = ofpMaps(), f = M.famille(type);
  return f ? M.types[f].table : null;
}
function ofpCle(p, c){ return (String(p)+'|'+String(c)).toLowerCase().replace(/\s+/g,' ').trim(); }

/* une valeur par cellule : jamais de barre, mode controle prefixe */
function ofpCellule(v, mode){
  if(v === null || v === undefined) return 'NIL';
  const s = String(v).replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();
  if(!s) return 'NIL';
  if(s === 'vide' || s === 'NIL') return s;
  return mode === 'controle' ? 'contrôle : '+s : s;
}

/* meme valeur sur une ligne FMS : sans « contrôle : », sans espaces, sans casse */
function ofpMemeLigne(a, b){
  const n = v=> String(v == null ? '' : v).replace(/^contrôle\s*:\s*/, '').replace(/\s+/g, '').toLowerCase();
  return n(a) === n(b);
}

/* ------------------------------------------------------------
   UNE VALEUR PAR LIGNE (v61) : meme regle que VALEURS DU VOL (§A.4).
   Chaque ligne de la table porte UNE valeur, cell, celle que l'onglet
   affiche et que l'export ecrit, et sa source, src :
   - l'OFP fournit la ligne (une valeur, « vide » compris) : elle
     remplace celle de la feuille, src 'OFP' ; si la feuille disait autre
     chose, cmp { src:'REV', v } donne le badge gris « REV x » dessous ;
   - ligne retablie par ce badge (ctx.retablis, cle ofpCle) : valeur de
     la feuille, src 'REV', et cmp { src:'OFP', v } pour revenir a l'OFP ;
   - l'OFP ne la fournit pas (texte fixe, ligne « feuille » comme HOLD,
     NIL de l'OFP, APPR sans ILS) : valeur de la feuille, src 'REV' ;
     sans feuille, le texte du gabarit, le defaut ou NIL, src null ;
   - BARO : la DA du panneau Valeurs passe avant la feuille ; src 'REV'
     si elle egale la feuille, null sinon (DA saisie a la main, gardee).
   Aucune ligne FMS ne se saisit dans la page : une saisie a la main n'y
   arrive que par une case du panneau Valeurs (BARO).
------------------------------------------------------------ */
/* ctx : { values: state.values, sheet: lignes de la section de la feuille,
   retablis: lignes ou le pilote a retabli la feuille }.
   force : 'A320' ou 'A388' pour appliquer une table quel que soit le type. */
function ofpLignes(n, ctx, force){
  const table = force || (n && ofpTable(n.type));
  if(!n || !table) return null;
  const M = ofpMaps()[table], d = ofpDerive(n);
  ctx = ctx || {};
  const feuille = {}, retablis = ctx.retablis || {};
  (ctx.sheet || []).forEach(r=>{
    const k = ofpCle(r.page, r.champ);
    if(!(k in feuille)) feuille[k] = r.saisie;
  });
  const notes = [];
  let parFeuille = false;                      /* une ligne NIL de l'OFP reprise de la feuille */
  const rows = M.map(e=>{
    const k = ofpCle(e.p, e.c);
    const fb = feuille[k];
    const f = fb !== undefined && String(fb).trim() ? String(fb).trim() : null;
    let ofp, page, gabarit = e.d !== undefined ? e.d : 'NIL';
    if(typeof e.v !== 'function'){
      if(e.v !== undefined) gabarit = ofpCellule(e.v, e.m);        /* texte fixe du gabarit */
    }else{
      const v = e.v(d, ctx);
      if(v !== undefined){
        const c = ofpCellule(v, e.m === 'feuille' ? 'saisie' : e.m);
        if(e.m === 'feuille') page = c;                              /* BARO : DA du panneau */
        else if(c !== 'NIL') ofp = c;
        else{ gabarit = 'NIL'; if(f !== null) parFeuille = true; }
      }
    }
    let cell, src = null, cmp = null;
    if(ofp !== undefined){
      const diff = f !== null && !ofpMemeLigne(f, ofp);
      if(diff && retablis[k]){ cell = f; src = 'REV'; cmp = { src:'OFP', v:ofp }; }
      else{ cell = ofp; src = 'OFP'; if(diff) cmp = { src:'REV', v:f }; }
    }else if(page !== undefined){
      cell = page; src = f !== null && ofpMemeLigne(f, page) ? 'REV' : null;
    }else if(f !== null){ cell = f; src = 'REV'; }
    else cell = gabarit;
    const t = e.n ? e.n(d) : null;
    if(t && notes.indexOf(t) < 0) notes.push(t);
    return { page:e.p, champ:e.c, mode:e.m, cell:cell, src:src, cmp:cmp };
  });
  if(!n.to || !n.ldgCond)
    notes.push('Analyse de piste absente de l\'OFP (désactivée dans SimBrief) : les lignes de performances restent en NIL'+
               (parFeuille ? ', ou gardent la valeur de la feuille REV.' : '.'));
  if(n.lb) notes.push('Masses de l\'OFP en livres, converties en kg puis en tonnes `[CALC]`.');
  return {
    table:table, type:n.type, rows:rows, notes:notes,
    titre: table === 'A388'
      ? '## SAISIE FMS '+(ofpTable(n.type) === 'A388' ? n.type : 'A388')+' (§7.A)'
      : '## SAISIE FMS '+n.type+' (§2.5)'
  };
}

/* ------------------------------------------------------------
   EXPORT : la section complete, au format du gabarit, a coller dans la
   feuille a la place de l'ancienne (§A.6 : titre, avertissement,
   tableau a trois colonnes, valeurs a confirmer, chargement dans IF).
------------------------------------------------------------ */
function ofpDate(iso){
  let s = iso;
  if(s && /^\d+$/.test(s)) s = new Date(Number(s) * 1000).toISOString();   /* json=1 : horodatage */
  const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  return m ? m[3]+'/'+m[2]+'/'+m[1]+' à '+m[4]+':'+m[5] : null;
}
function ofpSection(n, ctx){
  const L = ofpLignes(n, ctx);
  if(!L) return null;
  const quand = ofpDate(n.genere);
  const gab = L.table === 'A388' ? 'du gabarit §15 de `page_A380-800_FMS.md`' : 'du gabarit §2.5 du dossier';
  const out = [
    L.titre, '',
    '⚠ Section produite par la page depuis l\'OFP SimBrief '+(n.callsign || '')+' '+
      (n.orig || '')+'-'+(n.dest || '')+(quand ? ', généré le '+quand+' UTC' : '')+' (§A.6). '+
      'Une valeur par cellule, au format de saisie du FMS (tonnes à une décimale) ; '+
      '`contrôle : <valeur>` pour ce qui est importé ou calculé ; `vide` pour ce qui reste vide ; '+
      '`NIL` pour ce que l\'OFP ne fournit pas. Les '+L.rows.length+' lignes ci-dessous sont celles '+gab+', dans cet ordre.',
    '',
    '| Page FMS | Champ | Saisie |',
    '|---|---|---|'
  ];
  L.rows.forEach(r=> out.push('| '+r.page+' | '+r.champ+' | '+r.cell+' |'));
  out.push('', 'Valeurs à confirmer à l\'écran :', '');
  L.notes.forEach(t=> out.push('- '+t));
  out.push('', '**Chargement dans IF.** Passagers à environ 77 kg chacun dans IF : fret à ajouter en soute pour retrouver la charge utile de SimBrief.');
  return out.join('\n')+'\n';
}
function ofpNomFichier(n){
  const s = x=> String(x || 'NIL').replace(/[^A-Za-z0-9]/g, '');
  return 'saisie_fms_'+s(n.callsign)+'_'+s(n.orig)+'-'+s(n.dest)+'.md';
}

if(typeof module !== 'undefined' && module.exports){
  module.exports = { ofpNum, ofpFixes, ofpAltn, ofpNormaliser, ofpValide, ofpDerive, ofpRoute, ofpMetar,
                     ofpTable, ofpLignes, ofpCellule, ofpCle, ofpMemeLigne, ofpSection, ofpNomFichier, OFP_FMT, OFP_VERSION,
                     ofpMinutes, ofpMach, ofpValeurs, ofpFusionValeurs, ofpComparaisons, ofpBilan,
                     ofpBilanTexte, ofpReprendre, ofpRetablir, ofpAffiche, OFP_REPERES, ofpReperes,
                     ofpSourcesValeurs, ofpCompteSources, ofpCompteTexte, ofpAltCstr, ofpCstrAlt };
}

/* ============================================================
   4 · DANS LA PAGE
============================================================ */
/* « OFP DLH860 · 29NOV » : jour et mois lus dans times.sched_out */
function ofpChip(){
  const n = state.ofp;
  if(!n) return '';
  const m = String(n.depart || '').match(/^\d{4}-(\d{2})-(\d{2})/);
  const jour = m ? m[2]+OFP_MOIS[Number(m[1]) - 1] : '';
  return '<span class="rev-chip chip-ofp" title="OFP SimBrief importé">'+
    esc('OFP '+(n.callsign || '?')+(jour ? ' · '+jour : ''))+'</span>';
}

/* meme resultat par le bouton et par le fichier : rien ne bouge si le JSON
   n'est pas un OFP */
function ofpAdopter(j, parBouton){
  const n = ofpNormaliser(j);
  if(!n){ toast('JSON non reconnu : pas un OFP SimBrief'); return false; }
  state.ofp = n;
  state.fmsRetablis = {};          /* onglets FMS : le nouvel OFP reprend chaque ligne qu'il fournit */
  ofpDirty = true;
  diagOfpHeure = new Date().toISOString().slice(11, 16)+' UTC';     /* diagnostic.js */
  /* state.ofp ne garde pas le Pilot ID : il vit dans PILOT_KEY. Celui de
     l'OFP y entre s'il n'y en a pas, ou, par le bouton, a la place de
     l'alias qui a servi a l'appel */
  const d = ofpDerive(n);
  const id = ofpTxt(j.params && j.params.user_id) || ofpTxt(j.fetch && j.fetch.userid);
  d.pilotId = id && /^\d+$/.test(id) ? id : null;
  if(d.pilotId && (!state.pilote || (parBouton && state.pilote !== d.pilotId))) ofpPiloteGarder(d.pilotId);
  ofpRemplirValeurs(d);
  save();
  paintBadge();
  paintFms();
  toast('OFP '+(n.callsign || '')+' importé');
  return true;
}

/* ------------------------------------------------------------
   VALEURS DU VOL : meme chemin qu'une saisie, pour que la sauvegarde
   locale reste coherente. state.ofpVals marque les cases venues de
   l'OFP : badge OFP, retire des que la case est modifiee (values.js).
   fillFrom (alert.js) ne laisse une feuille rechargee remplacer ni une
   case de l'OFP, ni une saisie.
------------------------------------------------------------ */
const ofpCles = ()=> FIELDS.map(f=> f[0]);
function ofpEtat(){ return { values:state.values, auto:state.auto, ofpVals:state.ofpVals || {} }; }
/* valeurs lues dans la feuille chargee (extract.js), pour les badges REV */
function ofpRev(){ return state.sheet && typeof revValeurs !== 'undefined' ? revValeurs : {}; }

/* Pilot ID SimBrief : garde dans PILOT_KEY entre deux vols (Nouveau vol
   ne le touche pas) et entre deux sessions (load, state.js) ; vide :
   oublie, il sera demande au prochain import */
function ofpPiloteGarder(id){
  id = ofpBrin(id);
  state.pilote = id || null;
  (async ()=>{ try{ if(id) await store.set(PILOT_KEY, id); else await store.remove(PILOT_KEY); }catch(e){} })();
  ofpPaintPilote();
}
/* l'OFP derive de state.ofp, avec le Pilot ID garde : la case
   Identifiant du pilote ne se perd pas a la fusion d'un vol enregistre */
function ofpDeriveCourant(){
  const d = ofpDerive(state.ofp);
  d.pilotId = state.pilote && /^\d+$/.test(state.pilote) ? state.pilote : null;
  return d;
}

/* valeurs OFP du panneau, recalculees seulement quand l'OFP ou le Pilot ID change */
let ofpValsCache = { ofp:null, pilote:null, vals:null, sources:null };
function ofpValsMaj(){
  if(ofpValsCache.ofp !== state.ofp || ofpValsCache.pilote !== state.pilote){
    const d = ofpDeriveCourant();
    ofpValsCache = { ofp:state.ofp, pilote:state.pilote, vals:ofpValeurs(d), sources:ofpSourcesValeurs(d) };
  }
}
function ofpValsCourantes(){
  if(!state.ofp) return null;
  ofpValsMaj();
  return ofpValsCache.vals;
}
/* REV 39 · source de chaque valeur de l'import : OFP, RÈGLE ou NIL */
function ofpSourcesCourantes(){
  if(!state.ofp) return {};
  ofpValsMaj();
  return ofpValsCache.sources;
}

/* reporte dans les cases l'etat calcule par les fonctions pures */
function ofpAppliquer(r, cles){
  state.values = r.values; state.auto = r.auto; state.ofpVals = r.ofpVals;
  cles.forEach(k=>{
    const inp = document.getElementById('f-'+k);
    if(!inp) return;
    const v = state.values[k] || '';
    inp.value = v;
    const c = inp.parentElement.classList;
    c.remove('unresolved');
    c.toggle('nil', estNil(v));
    c.toggle('ofp', !!state.ofpVals[k]);
    c.toggle('auto', !state.ofpVals[k] && !!state.auto[k] && !!v.trim());
    if(state.ofpVals[k]) inp.title = 'Valeur importée de l\'OFP SimBrief';
    else if(c.contains('auto')) inp.title = 'Valeur reprise de la feuille REV';
    else inp.removeAttribute('title');
  });
  refreshValues();                 /* badges de comparaison et bilan (ofpPaintValeurs) */
  paintUnresolved();
  /* REV 39 · bandeau et pastille se recalculent sur les valeurs courantes :
     une case remplie par l'OFP n'est plus un manque de la feuille */
  paintAlert();
  paintBadge();
}

function ofpRemplirValeurs(d){
  const r = ofpFusionValeurs(ofpEtat(), ofpValeurs(d), ofpCles(), ofpRev());
  ofpAppliquer(r, r.remplis.concat(r.effaces));
  return r;
}

/* badges de comparaison « REV 22R » et « OFP 82 881 », et ligne de bilan ;
   appele par refreshValues (render.js) a chaque changement de valeur */
function ofpPaintValeurs(){
  const vals = ofpValsCourantes(), rev = ofpRev();
  const cmp = vals ? ofpComparaisons(ofpEtat(), vals, rev) : {};
  const srcs = ofpSourcesCourantes();
  ofpCles().forEach(k=>{
    const inp = document.getElementById('f-'+k);
    if(!inp) return;
    const fld = inp.parentElement;
    /* REV 39 · badge de la case : OFP, RÈGLE (§ en titre) ou NIL (motif) */
    const s = state.ofpVals && state.ofpVals[k] ? srcs[k] : null;
    if(s && s.src === 'RÈGLE'){
      fld.setAttribute('data-src', 'regle');
      inp.title = 'Règle '+(s.ref || 'du dossier')+(s.detail ? ' : '+s.detail : s.chemin ? ' : '+s.chemin : '');
    }else if(s && s.src === 'NIL'){
      fld.setAttribute('data-src', 'nil');
      inp.title = 'NIL : '+(s.motif || 'aucune source');
    }else{
      fld.removeAttribute('data-src');
      if(s) inp.title = 'Valeur importée de l\'OFP SimBrief'+(s.chemin ? ' ('+s.chemin+')' : '');
    }
    let b = fld.querySelector('.fld-cmp');
    if(cmp[k] === undefined){ if(b) b.remove(); return; }
    if(!b){
      b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-cle', k);
      fld.appendChild(b);
    }
    const r = cmp[k].src === 'REV';
    b.className = 'fld-cmp'+(r ? ' cmp-rev' : '');
    b.setAttribute('data-src', cmp[k].src);
    b.textContent = cmp[k].src+' '+ofpAffiche(k, cmp[k].v);
    /* le badge tient sur une ligne (style.css) : la valeur entiere est dans le titre */
    b.title = b.textContent+(r ? ' : valeur annoncée par la feuille REV, toucher pour la rétablir'
                               : ' : valeur calculée par SimBrief, toucher pour la reprendre');
  });
  if(!vals){ el.ofpBilan.hidden = true; el.ofpBilan.textContent = ''; return; }
  const b = ofpBilan(ofpEtat(), vals, ofpCles(), rev);
  const t = fmsTypeVol();
  const conflit = t.conflit ? 'type '+t.feuille+' sur la feuille, '+t.ofp+' sur l\'OFP : FMS choisi sur l\'OFP' : '';
  el.ofpBilan.textContent = ofpBilanTexte(b, conflit);
  el.ofpBilan.hidden = false;
}

/* clic sur un badge : « OFP x » reprend l'OFP, « REV x » retablit la feuille */
function ofpClicComparaison(e){
  const b = e.target && e.target.closest ? e.target.closest('.fld-cmp') : null;
  const vals = ofpValsCourantes();
  if(!b || !vals) return;
  const k = b.getAttribute('data-cle'), rev = b.getAttribute('data-src') === 'REV';
  const r = rev ? ofpRetablir(ofpEtat(), ofpRev(), k) : ofpReprendre(ofpEtat(), vals, k);
  ofpAppliquer(r, r.changes);
  save();
  diagAction((rev ? 'rétablir la valeur REV de ' : 'reprendre la valeur OFP de ')+k);
}

/* bouton « Mettre à jour avec l'OFP » : des qu'une feuille REV est chargee,
   avant comme apres un premier import (un OFP regenere se reimporte
   souvent). Appele par paintBadge (briefing.js). */
function ofpPaintRaccourci(){
  el.ofpRaccourci.hidden = !state.sheet;
}

/* ligne « Pilot ID 1312837 · modifier » sous la barre de boutons */
function ofpPaintPilote(){
  if(typeof el === 'undefined' || !el.ofpPilote) return;
  el.ofpPiloteId.textContent = state.pilote || 'non enregistré';
  el.btnPilote.textContent = state.pilote ? 'modifier' : 'saisir';
  el.ofpPilote.hidden = false;
}
/* changer le Pilot ID sans attendre un refus de SimBrief ; vide : oublie */
function ofpClicPilote(){
  const r = window.prompt('Pilot ID ou alias SimBrief (vide : l\'oublier)', state.pilote || '');
  if(r === null) return;
  const id = r.trim();
  if(id === (state.pilote || '')) return;
  ofpPiloteGarder(id);
  if(state.ofp) refreshValues();                   /* la case Identifiant du pilote compare au nouveau */
  diagAction(id ? 'modifier le Pilot ID ('+id+')' : 'oublier le Pilot ID');
  toast(id ? 'Pilot ID '+id+' enregistré' : 'Pilot ID oublié : il sera demandé au prochain import');
}

/* vol enregistre avant la v56, quand la feuille REV primait : une seule
   fusion au demarrage, sur l'OFP garde et le Pilot ID garde, pour que
   le temps 2 s'applique sans reimporter. La marque state.temps2 part avec
   la sauvegarde ; un vol fusionne n'est plus refusionne. Appele par
   main.js apres la relecture de la feuille. */
function ofpTemps2Enregistre(){
  if(state.temps2) return;
  state.temps2 = true;
  if(state.ofp){
    /* Pilot ID absent de PILOT_KEY mais pose par cet OFP dans sa case : il y entre */
    const p = ofpBrin(state.values.pilotid);
    if(!state.pilote && state.ofpVals.pilotid && /^\d+$/.test(p)) ofpPiloteGarder(p);
    const r = ofpRemplirValeurs(ofpDeriveCourant());
    diagAction('fusion du vol enregistré sur l\'OFP ('+r.remplis.length+' cases)');
  }
  save();
}

/* fichier .json passe par Charger le briefing (briefing.js) */
function ofpDepuisTexte(txt){
  let j;
  try{ j = JSON.parse(txt); }
  catch(e){ toast('JSON illisible : rien chargé'); return false; }
  return ofpAdopter(j);
}

function ofpUrl(id){
  return OFP_URL+'?'+(/^\d+$/.test(id) ? 'userid=' : 'username=')+encodeURIComponent(id)+
    '&json=v2&client='+OFP_CLIENT;
}

let ofpEnCours = false;
async function ofpImporter(){
  if(ofpEnCours) return;
  let id = state.pilote;                           /* PILOT_KEY, lu par load (state.js) */
  if(!id){
    const r = window.prompt('Pilot ID ou alias SimBrief', String(state.values.pilotid || '').trim());
    if(r === null || !r.trim()) return;
    id = r.trim();
    ofpPiloteGarder(id);
  }
  ofpEnCours = true;
  el.btnOfp.disabled = el.btnOfpReste.disabled = true;
  try{
    let r;
    diagPilote = id;
    try{ r = await fetch(ofpUrl(id), { headers:{ 'Accept':'application/json' }, cache:'no-store' }); }
    catch(e){
      diagAction('importer OFP '+id+' (appel bloqué)');
      toast('Appel bloqué par le navigateur : charger le fichier JSON'); return;
    }
    if(r.status === 400){
      /* pilote inconnu : l'identifiant est oublie, il sera redemande au prochain clic */
      diagAction('importer OFP '+id+' (400)');
      ofpPiloteGarder(null);
      toast('SimBrief a refusé : vérifier le Pilot ID');
      return;
    }
    if(!r.ok){ diagAction('importer OFP '+id+' ('+r.status+')'); toast('SimBrief indisponible (HTTP '+r.status+')'); return; }
    let j, t = '';
    try{ t = await r.text(); j = JSON.parse(t); }
    catch(e){ diagAction('importer OFP '+id+' ('+r.status+', illisible)'); toast('Réponse SimBrief illisible : rien chargé'); return; }
    diagAction('importer OFP '+id+' ('+r.status+', '+Math.round(t.length / 1024)+' ko)');
    ofpAdopter(j, true);
  }finally{
    ofpEnCours = false;
    el.btnOfp.disabled = el.btnOfpReste.disabled = false;
  }
}

/* l'OFP pour un onglet : ses lignes, ou la raison de n'en montrer aucune */
function ofpPourOnglet(onglet, s){
  const n = state.ofp;
  if(!n) return null;
  const t = ofpTable(n.type);
  if(!t) return { horsGabarit:n.type || 'inconnu' };
  if(t !== onglet) return { autre:t, callsign:n.callsign, type:n.type };
  return ofpLignes(n, ofpCtxFms(s));
}
/* contexte des lignes FMS : panneau Valeurs, section de la feuille, et
   lignes ou le pilote a retabli la feuille (badge « REV x ») */
function ofpCtxFms(s){
  return { values:state.values, sheet: s ? s.rows : null, retablis:state.fmsRetablis || {} };
}

/* sous la liste : origine de l'OFP, notes de la table, export */
function ofpPiedHtml(o){
  const n = state.ofp;
  const g = ofpDate(n.genere);
  const tete = 'OFP '+(n.callsign || '')+' '+(n.orig || '')+'-'+(n.dest || '')+
    (g ? ', généré le '+g.replace(' à ', ' ')+' UTC' : '')+
    (n.airac ? ', AIRAC '+n.airac : '')+(n.units ? ', '+n.units : '');
  return '<div class="md fms-note"><p>'+esc(tete)+'</p>'+
    (o.notes.length ? '<ul>'+o.notes.map(t=> '<li>'+esc(t.replace(/`/g, ''))+'</li>').join('')+'</ul>' : '')+
    '</div>'+
    '<div class="ofp-export">'+
    '<button type="button" class="btn" data-ofp="copier">Copier la section SAISIE FMS</button>'+
    '<button type="button" class="btn" data-ofp="dl">Télécharger la section .md</button></div>';
}

async function ofpCopier(txt){
  try{
    await navigator.clipboard.writeText(txt);
    toast('Section SAISIE FMS copiée');
    return;
  }catch(e){}
  const ta = document.createElement('textarea');
  ta.value = txt;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try{ ok = document.execCommand('copy'); }catch(e){}
  ta.remove();
  toast(ok ? 'Section SAISIE FMS copiée' : 'Copie refusée par le navigateur : utiliser Télécharger');
}

function ofpTelecharger(txt, nom){
  const url = URL.createObjectURL(new Blob([txt], { type:'text/markdown;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = nom;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=> URL.revokeObjectURL(url), 1000);
  toast(nom+' téléchargé');
}

/* la section exportee ecrit la valeur affichee de chaque ligne : celle de
   l'OFP, ou de la feuille la ou l'OFP ne fournit rien ou la ou le pilote
   l'a retablie */
function ofpExportTexte(){
  const n = state.ofp;
  if(!n) return null;
  const s = saisieFms(state.sheet, ofpTable(n.type) === 'A388' ? FMS_SECTION : FA_SECTION);
  return ofpSection(n, ofpCtxFms(s));
}

/* badge sous une ligne FMS : « REV x » retablit la feuille, « OFP x »
   reprend l'OFP. Le choix part avec la sauvegarde ; un nouvel import
   l'efface, comme pour VALEURS DU VOL */
function ofpClicFms(e){
  const b = e.target && e.target.closest ? e.target.closest('.fms-cmp') : null;
  if(!b || !state.ofp) return;
  const k = b.getAttribute('data-cle'), rev = b.getAttribute('data-src') === 'REV';
  const r = Object.assign({}, state.fmsRetablis);
  if(rev) r[k] = 1; else delete r[k];
  state.fmsRetablis = r;
  refreshValues();                 /* onglets FMS et ALERTES */
  save();
  const neuf = Array.from(e.currentTarget.querySelectorAll('.fms-cmp')).find(x=> x.getAttribute('data-cle') === k);
  if(neuf) neuf.focus({ preventScroll:true });
  diagAction((rev ? 'rétablir la valeur REV de la ligne FMS ' : 'reprendre la valeur OFP de la ligne FMS ')+k);
}

function ofpExportClic(e){
  const b = e.target && e.target.closest ? e.target.closest('[data-ofp]') : null;
  if(!b) return;
  const txt = ofpExportTexte();
  if(!txt) return;
  if(b.getAttribute('data-ofp') === 'copier') ofpCopier(txt);
  else ofpTelecharger(txt, ofpNomFichier(state.ofp));
}

if(typeof document !== 'undefined' && typeof el !== 'undefined' && el.btnOfp){
  el.btnOfp.addEventListener('click', ofpImporter);
  el.btnOfpReste.addEventListener('click', ofpImporter);      /* meme import, meme Pilot ID */
  el.fmsVol.addEventListener('click', ofpExportClic);
  el.fmsAirbusVol.addEventListener('click', ofpExportClic);
  el.fmsVol.addEventListener('click', ofpClicFms);
  el.fmsAirbusVol.addEventListener('click', ofpClicFms);
  el.valGrid.addEventListener('click', ofpClicComparaison);
  el.btnPilote.addEventListener('click', ofpClicPilote);
}
