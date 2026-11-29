/* ============================================================
   DECODEUR OFP SIMBRIEF · CASES DU PANNEAU « VALEURS DU VOL »
   Une entree par cle de FIELDS que SimBrief fournit. Chargeable par
   Node sans DOM. v recoit la vue formatee de l'OFP (ofpDerive, js/ofp.js)
   et rend une chaine au format que le parseur donnerait a la meme case
   (registre.js) : masses en kg entiers, cap sur trois chiffres, Mach
   « .78 », niveau de croisiere en FL (35000 ft donne 350). null : non
   fourni, la case n'est pas touchee.
   src : chemin du JSON v2, verifie sur les deux fixtures du 29/11/2026.
   Les cles absentes d'ici ne sont jamais remplies par l'OFP : portes,
   autobrakes, DA, inbound, point inbound, masse a vide IF, montee
   initiale, approche lisse, vitesse FAF, plancher finale, et aussi :
     fuelfactor : absent de general, fuel et params ; aircraft.fuelfactor
                  vaut « 1 » sans format P00 verifiable ;
     modes      : aucun code Mode-S dans le JSON ;
     altinit    : « premiere altitude de la SID » (§A.4 du dossier), pas
                  le niveau de croisiere general.initial_altitude.
   Lu par : js/ofp.js (ofpValeurs, ofpRemplirValeurs).
============================================================ */
const OFP_VALEURS_MAP = [
  { champ:'airline',  v:d=> d.airline,   src:'general.icao_airline' },
  { champ:'fltnum',   v:d=> d.fltnum,    src:'general.flight_number (chiffres seulement)' },
  { champ:'route',    v:d=> d.trajet,    src:'origin.icao_code → destination.icao_code' },
  { champ:'eobt',     v:d=> d.eobt,      src:'times.sched_out (ISO, HHMM UTC)' },
  { champ:'type',     v:d=> d.type,      src:'aircraft.icaocode' },
  { champ:'callsign', v:d=> d.callsign,  src:'atc.callsign' },
  { champ:'immat',    v:d=> d.immat,     src:'aircraft.reg' },
  { champ:'finnum',   v:d=> d.fin,       src:'aircraft.fin' },
  { champ:'selcal',   v:d=> d.selcal,    src:'aircraft.selcal' },
  { champ:'airac',    v:d=> d.airac,     src:'params.airac' },
  { champ:'taxitime', v:d=> d.taxiTime,  src:'times.taxi_out / times.taxi_in (HH:MM:SS, en minutes)' },
  { champ:'blocktime',v:d=> d.blockTime, src:'times.sched_block (HH:MM:SS, en H:MM)' },
  { champ:'fl',       v:d=> d.flNum,     src:'general.initial_altitude (pieds / 100, comme le parseur)' },
  { champ:'pax',      v:d=> d.pax,       src:'weights.pax_count' },
  { champ:'fret',     v:d=> d.kg.cargo,  src:'weights.cargo' },
  { champ:'payload',  v:d=> d.kg.payload,src:'weights.payload' },
  { champ:'zfw',      v:d=> d.kg.zfw,    src:'weights.est_zfw' },
  { champ:'extra',    v:d=> d.kg.extra,  src:'fuel.extra' },
  { champ:'pilotid',  v:d=> d.pilotId,   src:'params.user_id, sinon fetch.userid' },
  { champ:'rte',      v:d=> d.rte,       src:'general.route' },
  { champ:'piste',    v:d=> d.rwyDep,    src:'origin.plan_rwy' },
  { champ:'capdep',   v:d=> d.capDep,    src:'tlr.takeoff.runway[piste prévue].magnetic_course' },
  { champ:'arrpiste', v:d=> d.rwyArr,    src:'destination.plan_rwy' },
  { champ:'degag',    v:d=> d.altn,      src:'alternate[0].icao_code' },
  { champ:'degcap',   v:d=> d.altnCap,   src:'alternate[0].track_mag' },
  { champ:'degdist',  v:d=> d.altnDist,  src:'alternate[0].gc_distance (orthodromie, §A.4)' },
  { champ:'v1',       v:d=> d.v1,        src:'tlr.takeoff.runway[piste prévue].speeds_v1' },
  { champ:'vr',       v:d=> d.vr,        src:'tlr.takeoff.runway[piste prévue].speeds_vr' },
  { champ:'v2',       v:d=> d.v2,        src:'tlr.takeoff.runway[piste prévue].speeds_v2' },
  { champ:'flex',     v:d=> d.flexOuToga,src:'tlr.takeoff.runway[piste prévue].flex_temperature, TOGA sans FLEX' },
  { champ:'volets',   v:d=> d.flaps,     src:'tlr.takeoff.runway[piste prévue].flap_setting' },
  { champ:'thrred',   v:d=> d.thrRedDep, src:'origin.elevation + 1500 ft' },
  { champ:'accel',    v:d=> d.accelDep,  src:'origin.elevation + 3000 ft' },
  { champ:'trans',    v:d=> d.transAltDep, src:'origin.trans_alt' },
  { champ:'ils',      v:d=> d.ilsFreq,   src:'tlr.landing.runway[piste prévue].ils_frequency' },
  { champ:'vref',     v:d=> d.vref,      src:'tlr.landing.distance_dry.speeds_vref' },
  { champ:'vapp',     v:d=> d.vapp,      src:'VREF + tiers du vent de face (ofpDerive)' },
  { champ:'bloc',     v:d=> d.kg.ramp,   src:'fuel.plan_ramp' },
  { champ:'bingo',    v:d=> d.kg.bingo,  src:'MIN DIV + 5 % (§3 du dossier)' },
  { champ:'mindiv',   v:d=> d.kg.minDiv, src:'fuel.alternate_burn + fuel.reserve' },
  { champ:'trip',     v:d=> d.kg.trip,   src:'fuel.enroute_burn' },
  { champ:'tow',      v:d=> d.kg.tow,    src:'weights.est_tow' },
  { champ:'lw',       v:d=> d.kg.ldw,    src:'weights.est_ldw' },
  { champ:'clbbas',   v:d=> d.clbBas,    src:'general.climb_profile, 1re valeur' },
  { champ:'clbias',   v:d=> d.clbIas,    src:'general.climb_profile, 2e valeur' },
  { champ:'clbmach',  v:d=> d.clbMach,   src:'general.climb_profile, 3e valeur' },
  { champ:'crzmach',  v:d=> d.crzMach,   src:'general.cruise_mach' },
  { champ:'desmach',  v:d=> d.desMach,   src:'general.descent_profile, 1re valeur' },
  { champ:'desias',   v:d=> d.desIas,    src:'general.descent_profile, 2e valeur' }
];

if(typeof module !== 'undefined' && module.exports){
  module.exports = { OFP_VALEURS_MAP };
}
