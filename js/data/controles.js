/* ============================================================
   CONTROLES · LES REGLES, EN DONNEES (lot B, 29/11/2026)
   Une entree par regle. Le moteur (js/alertes.js) les applique a chaque
   changement de case, chargement de feuille ou import OFP, et l'onglet
   ALERTES les affiche. Chargeable par Node sans DOM.
------------------------------------------------------------
   id        identifiant stable
   gravite   bloquant (ne pas voler avec ca) | avertissement (a verifier)
             | info
   champs    cases concernees (id du registre unique)
   si(ctx)   la regle s'applique-t-elle ? (optionnel)
   test(v, ctx)     vrai : l'alerte est levee. v : valeurs des cases,
                    nombre pour une case entiere, chaine sinon, null vide
   message(v, ctx)  texte de l'alerte
   alertes(ctx)     a la place de test et message : liste d'alertes
                    { message, champs, lignes, gravite } pour une regle
                    qui en leve plusieurs ou dont les cases varient
   ctx : voir controleContexte (js/alertes.js) : values, auto, ofpVals,
   rev (valeurs lues dans la feuille), ofp (OFP normalise), vals (cases
   que l'OFP fournit), releves (vitesses de l'OFP relevees au plancher
   du type), famille, type, fms (lignes FMS du type), feuille,
   vol, nonReconnues, sectionsAbsentes, sectionFms, maintenant,
   formatFeuille ('rev39' | 'complete'), masseVide (registre du §9).
------------------------------------------------------------
   REGLE DE FORMAT SUR UNE LIGNE FMS : toujours par ctrlFmsCellule.
   Une cellule de la feuille REV peut porter un texte d'attente du
   gabarit (« format 0911N/12434, sinon vide », « SID de l'OFP ») : elle
   n'est ni validee ni bloquante, au plus une info « en attente de
   l'OFP ». Seule une cellule qui ressemble a la valeur attendue, ou une
   valeur venue de l'OFP, est controlee.
============================================================ */
/* cycle AIRAC en vigueur a une date : cycles de 28 jours depuis
   l'AIRAC 2401 (25/01/2024) ; numero dans l'annee de mise en vigueur */
function cycleAirac(date){
  const J = 86400000, base = Date.UTC(2024, 0, 25);
  const k = Math.floor((date.getTime() - base) / (28 * J));
  const an = k2=> new Date(base + k2 * 28 * J).getUTCFullYear();
  let k0 = k;
  while(an(k0 - 1) === an(k)) k0--;
  return String(an(k) % 100).padStart(2, '0')+String(k - k0 + 1).padStart(2, '0');
}
const ctrlKg = n=> n === null || n === undefined ? '?' : String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ')+' kg';
const CTRL_COORD = /^\d{4}[NS]\/\d{5}W?$/;

/* Etat d'une ligne FMS pour une regle de format.
   l : ligne de ctx.fms ; ressemble(v) : la valeur a-t-elle la forme de
   ce que la regle controle ? Rend { etat, valeur } :
     'vide'    rien, « vide » ou NIL : rien a controler ;
     'valeur'  valeur de l'OFP, ou cellule REV qui ressemble : a controler ;
     'attente' cellule REV qui ne ressemble pas : texte d'attente. */
function ctrlFmsCellule(l, ressemble){
  const v = String(l && l.cell != null ? l.cell : '').replace(/^contrôle\s*:\s*/, '').trim();
  if(!v || v === 'vide' || v === 'NIL') return { etat:'vide', valeur:v };
  if(l.source === 'OFP' || ressemble(v)) return { etat:'valeur', valeur:v };
  return { etat:'attente', valeur:v };
}

const CONTROLES = [
  /* ---------- structure ---------- */
  { id:'lignes_non_reconnues', gravite:'info',
    alertes: ctx=> ctx.nonReconnues.length ? [{
      message: ctx.nonReconnues.length+' ligne'+(ctx.nonReconnues.length > 1 ? 's' : '')+
        ' de la feuille sans case ni réglage connu : libellé mal écrit ?',
      champs: [], lignes: ctx.nonReconnues.map(l=> 'l.'+l.ligne+(l.section ? ' ('+l.section+')' : '')+' : « '+l.texte+' »')
    }] : [] },
  { id:'section_absente', gravite:'avertissement',
    alertes: ctx=>{
      /* cases encore vides maintenant : l'OFP ou une saisie a pu en remplir */
      const out = ctx.sectionsAbsentes.map(s=>{
        const vides = s.cases.filter(id=> ctx.source(id) === 'vide'), n = vides.length;
        return {
          message: 'Section « '+s.titre+' » absente de la feuille (titre modifié ?) : '+
            (n ? n+' case'+(n > 1 ? 's' : '')+' restée'+(n > 1 ? 's' : '')+' vide'+(n > 1 ? 's' : '')+'.' : 'aucune case vide.'),
          champs: vides
        };
      });
      /* REV 39 · la feuille reduite ne porte plus de SAISIE FMS : la page la
         remplit depuis l'OFP */
      if(ctx.feuille && ctx.famille && !ctx.sectionFms && ctx.formatFeuille !== 'rev39')
        out.push({ message: 'Section « SAISIE FMS '+ctx.type+' » absente de la feuille.', champs: [] });
      return out;
    } },
  { id:'obligatoire_vide_fms', gravite:'bloquant',
    alertes: ctx=>{
      const vides = ctx.fms.filter(l=> l.obligatoire && (!l.cell || l.cell === 'NIL'));
      return vides.length ? [{ message: vides.length+' ligne'+(vides.length > 1 ? 's' : '')+
        ' obligatoire'+(vides.length > 1 ? 's' : '')+' du '+ctx.onglet+' sans valeur.', champs: vides.map(l=> l.id) }] : [];
    } },
  { id:'obligatoire_vide', gravite:'avertissement',
    alertes: ctx=>{
      if(!ctx.vol) return [];
      const c = ctx.famille || 'autre';
      const vides = ctx.champsValeurs.filter(e=> e.obligatoire.indexOf(c) >= 0 && ctx.source(e.id) === 'vide');
      return vides.length ? [{ message: vides.length+' case'+(vides.length > 1 ? 's' : '')+
        ' obligatoire'+(vides.length > 1 ? 's' : '')+' vide'+(vides.length > 1 ? 's' : '')+' dans Valeurs du vol.', champs: vides.map(e=> e.id) }] : [];
    } },
  { id:'type_inconnu', gravite:'avertissement', champs:['type'],
    test: (v, ctx)=> !!ctx.type && !ctx.famille,
    message: (v, ctx)=> 'Type '+ctx.type+' inconnu de js/data/fms_types.js : FMS à choisir à la main.' },

  /* ---------- coherence feuille REV / OFP ----------
     Toujours des infos (§A.4) : a l'import, l'OFP gagne d'office (ofp.js) ;
     un ecart restant est un choix du pilote, saisie a la main ou valeur
     REV retablie par son badge. Calculee sur la valeur ACTUELLE de la
     case : si elle porte celle de l'OFP, l'info rappelle ce que la feuille
     annoncait ; sinon, elle donne la valeur de la case, sa source, et
     celle de l'OFP. */
  ...[['piste','Piste départ'], ['arrpiste','Piste arrivée'], ['degag','Dégagement'], ['fl','Niveau de croisière'],
      ['type','Type d\'avion'], ['immat','Immatriculation']].map(([k, nom])=>({
    id:'rev_ofp_'+k, gravite:'info',
    alertes: ctx=>{
      const meme = (a, b)=> String(a).replace(/\s+/g, '').toUpperCase() === String(b).replace(/\s+/g, '').toUpperCase();
      const ofp = ctx.vals[k], rev = ctx.rev[k], actuel = String(ctx.values[k] == null ? '' : ctx.values[k]).trim();
      if(!ofp || !actuel) return [];
      if(meme(actuel, ofp))
        return rev && !meme(rev, ofp)
          ? [{ message: nom+' : la feuille annonçait '+rev+', OFP '+ofp+' retenu.', champs:[k] }] : [];
      const src = ctx.source(k);
      return [{ message: nom+' : '+actuel+(src === 'REV' ? ' de la feuille REV gardé' : src === 'manuel' ? ' saisi à la main' : ' dans la case')+
        ', '+ofp+' sur l\'OFP.', champs:[k] }];
    }
  })),

  /* ---------- vitesses ---------- */
  /* §A.4, exception au temps 2 : Vref et Vapp de l'OFP sous le plancher
     observe du type, relevees par ofpDerive (data/planchers_types.js) */
  { id:'plancher_type', gravite:'info',
    alertes: ctx=> (ctx.releves || []).map(r=>({
      message: r.cle === 'vplancher'
        ? 'Plancher finale : Vapp − 5 donne '+r.ofp+' kt, relevé à '+r.plancher+
          ' kt, plancher observé du '+r.type+' dans IF ('+r.origine+', §5.1 et §6.4).'
        : (r.cle === 'vref' ? 'Vref' : 'Vapp')+' : '+r.ofp+' kt sur l\'OFP, relevée à '+r.plancher+
          ' kt, plancher observé du '+r.type+' dans IF ('+r.origine+', §5.1).',
      champs:[r.cle] })) },
  { id:'v1_vr_v2', gravite:'bloquant', champs:['v1','vr','v2'],
    si: (ctx, v)=> v.v1 !== null && v.vr !== null && v.v2 !== null,
    test: v=> !(v.v1 <= v.vr && v.vr <= v.v2),
    message: v=> 'V1 '+v.v1+' / VR '+v.vr+' / V2 '+v.v2+' : ordre incohérent.' },
  { id:'vapp_vref', gravite:'avertissement', champs:['vref','vapp'],
    si: (ctx, v)=> v.vref !== null && v.vapp !== null,
    test: v=> v.vapp - v.vref < 5 || v.vapp - v.vref > 15,
    message: v=> 'VAPP '+v.vapp+' = VREF '+v.vref+(v.vapp - v.vref >= 0 ? ' + ' : ' − ')+Math.abs(v.vapp - v.vref)+' : hors de VREF + 5 à 15.' },
  { id:'vitesse_bornes', gravite:'avertissement',
    alertes: ctx=> ctx.champsValeurs.filter(e=> e.bornes && typeof ctx.v[e.id] === 'number' &&
        (ctx.v[e.id] < e.bornes.min || ctx.v[e.id] > e.bornes.max))
      .map(e=>({ message: e.libelle+' '+ctx.v[e.id]+' hors de la plage plausible '+e.bornes.min+' à '+e.bornes.max+'.', champs:[e.id] })) },

  /* ---------- masses et carburant ---------- */
  ...[['tow','tow','TOW','MTOW'], ['lw','ldw','LW','MLW'], ['zfw','zfw','ZFW','MZFW']].map(([k, m, nom, max])=>({
    id:k+'_max', gravite:'bloquant', champs:[k],
    si: (ctx, v)=> v[k] !== null && !!(ctx.ofp && ctx.ofp.max && ctx.ofp.max[m]),
    test: (v, ctx)=> v[k] > ctx.ofp.max[m],
    message: (v, ctx)=> nom+' '+ctrlKg(v[k])+' au-dessus de la '+max+' de l\'OFP ('+ctrlKg(ctx.ofp.max[m])+').'
  })),
  /* REV 39 · §A.4 « Masse à vide et ZFW » : le ZFW reste en AUTO dans
     SimBrief ; la masse a vide de l'OFP (weights.oew) se compare a la masse a
     vide IF (case Masse a vide IF, a defaut registre du §9 pour le type).
     Plus de 500 kg d'ecart : regenerer avec le ZFW force a la masse a vide
     IF plus la charge utile de l'OFP (weights.payload). */
  { id:'oew_zfw', gravite:'avertissement', champs:['oew','zfw'],
    alertes: ctx=>{
      const m = ctx.ofp && ctx.ofp.m;
      if(!m || typeof m.oew !== 'number') return [];
      const mIF = typeof ctx.v.oew === 'number' ? ctx.v.oew : ctx.masseVide ? ctx.masseVide.kg : null;
      if(mIF === null) return [];
      const ecart = Math.abs(m.oew - mIF);
      if(ecart <= 500) return [];
      const x = typeof m.payload === 'number' ? mIF + Math.round(m.payload) : null;
      return [{ message: 'Masse à vide de l\'OFP '+ctrlKg(m.oew)+', masse à vide IF '+ctrlKg(mIF)+' : écart de '+
        ctrlKg(ecart)+' (plus de 500 kg). '+
        (x !== null ? 'Regénérer avec ZFW forcé à '+x+' kg (masse à vide IF + charge utile de l\'OFP '+ctrlKg(m.payload)+').'
                    : 'Regénérer avec ZFW forcé à masse à vide IF + charge utile : charge utile absente de l\'OFP.'),
        champs:['oew','zfw'] }];
    } },
  { id:'bloc_minimum', gravite:'bloquant', champs:['bloc','trip','mindiv'],
    si: (ctx, v)=> v.bloc !== null && v.trip !== null && v.mindiv !== null,
    test: v=> v.bloc < v.trip + v.mindiv,
    message: v=> 'BLOC '+ctrlKg(v.bloc)+' sous trip + dégagement + réserve finale ('+ctrlKg(v.trip + v.mindiv)+').' },
  { id:'lw_tow_trip', gravite:'avertissement', champs:['lw','tow','trip'],
    si: (ctx, v)=> v.lw !== null && v.tow !== null && v.trip !== null,
    test: v=> Math.abs(v.lw - (v.tow - v.trip)) > 500,
    message: v=> 'LW '+ctrlKg(v.lw)+' loin de TOW − trip ('+ctrlKg(v.tow - v.trip)+') : écart de '+ctrlKg(Math.abs(v.lw - (v.tow - v.trip)))+'.' },
  { id:'bingo_mindiv', gravite:'info', champs:['bingo','mindiv'],
    si: (ctx, v)=> v.bingo !== null && v.mindiv !== null,
    test: v=> Math.abs(v.bingo - Math.ceil(v.mindiv * 1.05 - 1e-9)) > 1,
    message: v=> 'BINGO '+ctrlKg(v.bingo)+' : MIN DIV + 5 % donne '+ctrlKg(Math.ceil(v.mindiv * 1.05 - 1e-9))+' (§3).' },

  /* ---------- trajectoire ---------- */
  { id:'reduction_acceleration', gravite:'avertissement', champs:['thrred','accel'],
    si: (ctx, v)=> v.thrred !== null && v.accel !== null,
    test: v=> v.thrred >= v.accel,
    message: v=> 'Réduction '+v.thrred+' ft au-dessus de l\'accélération '+v.accel+' ft.' },
  /* case contre OFP : info, comme la coherence REV / OFP (l'OFP a gagne a
     l'import, un ecart restant est un choix du pilote) */
  { id:'transition_ofp', gravite:'info', champs:['trans'],
    si: (ctx, v)=> v.trans !== null && !!(ctx.ofp && ctx.ofp.origTransAlt),
    test: (v, ctx)=> v.trans !== ctx.ofp.origTransAlt,
    message: (v, ctx)=> 'Transition '+v.trans+' ft ; l\'OFP donne '+ctx.ofp.origTransAlt+' ft pour '+(ctx.ofp.orig || 'le départ')+'.' },
  { id:'niveau_parite', gravite:'info', champs:['fl'],
    si: (ctx, v)=> v.fl !== null && v.fl <= 410 && !!(ctx.ofp && typeof ctx.ofp.tocTrackMag === 'number'),
    test: (v, ctx)=> (ctx.ofp.tocTrackMag % 360 < 180) !== (Math.round(v.fl / 10) % 2 === 1),
    message: (v, ctx)=> 'FL'+v.fl+' '+(Math.round(v.fl / 10) % 2 ? 'impair' : 'pair')+' pour une route au '+
      String(ctx.ofp.tocTrackMag).padStart(3, '0')+'° au TOC ; la règle semi-circulaire veut '+
      (ctx.ofp.tocTrackMag % 360 < 180 ? 'impair' : 'pair')+' (les régions diffèrent).' },

  /* ---------- temps ---------- */
  { id:'airac_perime', gravite:'avertissement',
    alertes: ctx=>{
      if(!(ctx.ofp && ctx.ofp.airac)) return [];
      const c = cycleAirac(ctx.maintenant);
      return ctx.ofp.airac !== c ? [{ message: 'Cycle AIRAC '+ctx.ofp.airac+' de l\'OFP ; cycle en vigueur : '+c+'.', champs:['airac'] }] : [];
    } },
  { id:'ofp_ancien', gravite:'info',
    alertes: ctx=>{
      const g = ctx.ofp && ctx.ofp.genere ? Date.parse(ctx.ofp.genere) : NaN;
      if(isNaN(g)) return [];
      const h = (ctx.maintenant.getTime() - g) / 3600000;
      return h > 12 ? [{ message: 'OFP généré il y a '+Math.floor(h)+' h : à régénérer avant le vol ?', champs:[] }] : [];
    } },
  { id:'eobt_passe', gravite:'info', champs:['eobt'],
    alertes: ctx=>{
      const t = ctx.ofp && ctx.ofp.depart ? Date.parse(ctx.ofp.depart) : NaN;
      if(isNaN(t)) return [];
      const h = (ctx.maintenant.getTime() - t) / 3600000;
      return h > 1 ? [{ message: 'EOBT de l\'OFP ('+ctx.ofp.depart.slice(11, 16)+' UTC) passé de '+Math.floor(h)+' h.', champs:['eobt'] }] : [];
    } },

  /* ---------- coordonnees ---------- */
  /* controlee seulement si la cellule ressemble a une coordonnee (chiffre
     en tete, N ou S) ou vient de l'OFP ; un texte d'attente de la feuille
     (« format 0911N/12434, sinon vide ») donne au plus une info */
  { id:'coord_format', gravite:'bloquant',
    alertes: ctx=>{
      const l = ctx.fms.find(x=> /coordonn/i.test(x.champ));
      if(!l) return [];
      const c = ctrlFmsCellule(l, v=> /^\d/.test(v) && /[NS]/.test(v));
      if(c.etat === 'vide') return [];
      if(c.etat === 'attente')
        return [{ gravite:'info', message:'Points en coordonnées : en attente de l\'OFP (« '+c.valeur+' »).', champs:[l.id] }];
      const faux = c.valeur.split(/\s+/).filter(p=> !CTRL_COORD.test(p));
      return faux.length ? [{ message: 'Point'+(faux.length > 1 ? 's' : '')+' en coordonnées hors du format ddmmN/dddmm : '+faux.join(' ')+'.', champs:[l.id] }] : [];
    } }
];

if(typeof module !== 'undefined' && module.exports){
  module.exports = { CONTROLES, cycleAirac, ctrlFmsCellule };
}
