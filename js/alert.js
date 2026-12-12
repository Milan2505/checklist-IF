/* ============================================================
   BANDEAU D'ANOMALIE ET REMPLISSAGE DES CASES
   Signale ce qui n'a pas ete lu, revalide la feuille restauree,
   remplit les champs sans jamais ecraser une saisie du pilote.
   Depend de : data/fields.js, state.js, dom.js, render.js, parser/extract.js.
============================================================ */
/* ------------------------------------------------------------
   BANDEAU DU GABARIT VIERGE
   Un refus silencieux ressemble a un chargement reussi : c'est exactement le
   defaut que tout le reste de cette page combat. Le gabarit refuse le DIT, et
   dit surtout ce qui n'a PAS bouge — le dossier, la feuille, le badge, les
   cases. Sans cette phrase, un chargement sans effet passerait pour un succes.
------------------------------------------------------------ */
function alertGabarit(rev, cells){
  el.alert.innerHTML =
    '<strong>Gabarit vierge — rien n\'a été chargé.</strong> '+
    esc(rev)+' · '+cells+' cellule'+(cells > 1 ? 's' : '')+' résolue'+(cells > 1 ? 's' : '')+
    ' sur '+REQUIRED.length+' : ce fichier est le MODÈLE des feuilles, pas une feuille. '+
    'Il ne porte aucune valeur de vol à reprendre.'+
    '<span class="alert-note">Le dossier et la feuille déjà chargés n\'ont pas bougé, '+
    'ni le badge, ni les cases. Chargez la feuille du vol remplie, ou le dossier de référence.</span>';
  el.alert.hidden = false;
}

/* ------------------------------------------------------------
   REV 39 · COMPTE VIVANT
   Le cartouche lu fige ce que la FEUILLE portait. Une case absente de la
   feuille mais remplie depuis (OFP, saisie) n'est plus un manque : le
   bandeau et la pastille se recalculent sur les valeurs courantes. Partir
   et Arriver se jugent sur « Partir → Arriver ». Un reglage sans case
   (Variante, Profils) ne se remplit que dans la feuille.
------------------------------------------------------------ */
function caseRemplie(cle){
  if(!cle) return false;
  if(cle === '_dep' || cle === '_arr') return !!(state.values.route || '').trim();
  return !!(state.values[cle] || '').trim();
}
function manquesCourants(c){
  if(!c) return [];
  const keys = c.missingKeys || [];
  return c.missing.map((nom, i)=> ({ nom:nom, cle:keys[i] })).filter(m=> !caseRemplie(m.cle));
}
function compteCourant(c){
  if(!c) return null;
  const m = manquesCourants(c);
  return { resolues:c.total - m.length, total:c.total, manques:m, rev39:c.format === 'rev39' };
}

/* bandeau d'anomalie : une case vide et signalee vaut mieux qu'une valeur fausse */
function paintAlert(){
  const c = cartouche, parts = [];
  const pluriel = (n,s,p)=> n > 1 ? p : s;
  const cc = compteCourant(c);
  if(c){
    if(c.bad.length) parts.push(
      c.bad.length+' '+pluriel(c.bad.length,'ligne ignorée','lignes ignorées')+
      ' (format de tableau non reconnu) : '+c.bad.join(', '));
    if(c.unknown.length) parts.push(
      pluriel(c.unknown.length,'libellé non reconnu','libellés non reconnus')+' : '+c.unknown.join(', '));
    if(c.rejected.length) parts.push(
      pluriel(c.rejected.length,'valeur refusée','valeurs refusées')+' : '+c.rejected.join(' · '));
    if(cc.manques.length) parts.push(
      pluriel(cc.manques.length,'champ absent','champs absents')+' : '+cc.manques.map(m=> m.nom).join(', '));
  }
  const horsCart = refus.map(r=> r.label+' (ligne '+r.line+') — '+r.reason);
  /* Une cellule simplement absente n'est pas un cartouche mal forme : le
     dossier admet le marqueur MANQUE, motive en prose. Ne crier au defaut de
     format que quand la forme est reellement en cause. */
  const malForme = !!(c && (c.bad.length || c.unknown.length || c.rejected.length));
  const titre = malForme ? (cc && cc.rev39 ? 'Feuille mal formée.' : 'Cartouche mal formé.')
              : (cc && cc.manques.length)
                ? (cc.rev39 ? 'Feuille incomplète — '+cc.resolues+'/'+cc.total+' valeurs.'
                            : 'Cartouche incomplet — '+cc.resolues+'/'+cc.total+' cellules.')
              : 'Valeur refusée à la lecture.';
  if(horsCart.length) parts.push(
    pluriel(horsCart.length,'hors cartouche','hors cartouche')+' : '+horsCart.join(' · '));
  if(!parts.length){ el.alert.hidden = true; el.alert.textContent = ''; return; }
  el.alert.innerHTML =
    '<strong>'+esc(titre)+'</strong> '+esc(parts.join(' · '))+
    '<span class="alert-note">Ces cases restent vides et non remplies : sur une feuille de vol, '+
    'une valeur fausse silencieuse est le pire cas.</span>';
  el.alert.hidden = false;
}

/* Au demarrage, la feuille restauree du stockage est RELUE, pas seulement
   revalidee : les valeurs sont re-derivees du document et reappliquees.
   Sans cela, une feuille chargee par une version anterieure du lecteur garde
   pour toujours les cases que cette version-la savait remplir — BLOC, BINGO,
   MIN DIV et LW sont restes vides plusieurs rechargements durant, sans qu'un
   rafraichissement puisse y changer quoi que ce soit. Le document est la
   source, le stockage n'en est qu'un cache.
   Les saisies manuelles restent protegees : fillFrom ne touche que l'auto. */
function validateSheet(){
  if(state.sheet){
    const got = extractValues(state.sheet);     /* renseigne cartouche, refus et trace */
    fillFrom(got);
    save();
  }else{
    cartouche = null; refus = []; trace = null;
    nonReconnues = []; sectionsAbsentes = []; revValeurs = {}; formatLu = 'complete';
    state.nonReconnues = []; state.sectionsAbsentes = []; state.formatFeuille = 'complete';
  }
  paintAlert();
  paintBadge();
  paintUnresolved();
  paintPorts();
}

/* Cles attendues au cartouche et non resolues a la lecture. Une seule definition :
   le panneau Valeurs et le panneau d'identite doivent marquer EXACTEMENT les
   memes champs, sinon un defaut visible d'un cote devient invisible de l'autre. */
function unresolvedKeys(){
  return ((cartouche && cartouche.unresolved) ? cartouche.unresolved : [])
         .concat(refus.map(r=>r.key));
}

/* champ attendu mais non resolu : etat visuel distinct d'une case simplement vide */
function paintUnresolved(){
  const ko = unresolvedKeys();
  FIELDS.forEach(([k])=>{
    const inp = document.getElementById('f-'+k);
    if(!inp) return;
    const nr = ko.indexOf(k) >= 0 && !(state.values[k]||'').trim();
    inp.parentElement.classList.toggle('unresolved', nr);
    if(nr) inp.title = 'Attendu au cartouche, non résolu à la lecture — voir le bandeau';
    /* REV 39 · une case de l'import garde son titre : source OFP, regle
       (§) ou motif du NIL (ofpPaintValeurs, ofp.js) */
    else if(!state.auto[k] && !(state.ofpVals && state.ofpVals[k])) inp.removeAttribute('title');
  });
}

/* ------------------------------------------------------------
   5 · REMPLISSAGE
   L'ancienne regle "ne pas ecraser une case non vide" protegeait aussi
   les reprises d'un briefing precedent : un 1100 faux survivait a tous
   les rechargements, y compris a la feuille corrigee. Desormais :
     saisie du pilote (non vide ET pas marquee auto) -> intouchable
     valeur de l'OFP (marque ofpVals, ofp.js)         -> intouchable
     reprise d'un briefing                            -> ecrasee
     reprise devenue absente ou refusee               -> EFFACEE
------------------------------------------------------------ */
function fillFrom(got){
  let n = 0;
  FIELDS.forEach(([k])=>{
    const inp   = document.getElementById('f-'+k);
    const neuf  = (got && got[k] != null) ? String(got[k]) : '';
    /* temps 2 (§A.4) : une case venue de l'OFP ne cede pas a une feuille
       chargee ou rechargee ; la feuille garde son badge « REV x » dessous */
    const plein = (state.values[k]||'').trim();
    if(plein && state.ofpVals[k]) return;               /* valeur de l'OFP : elle prime */
    if(plein && !state.auto[k]) return;                 /* saisie du pilote : intouchable */

    if(neuf){
      state.values[k] = neuf;
      state.auto[k] = 1;
      delete state.ofpVals[k];
      if(inp){
        inp.value = neuf;
        inp.parentElement.classList.remove('ofp');
        inp.parentElement.classList.add('auto');
        inp.parentElement.classList.remove('unresolved');
        inp.parentElement.classList.toggle('nil', estNil(neuf));
        inp.title = 'Valeur reprise du briefing — à confirmer sur l\'OFP';
      }
      n++;
    }else if(state.auto[k]){                            /* reprise qui n'a plus de source */
      delete state.values[k];
      delete state.auto[k];
      if(inp){
        inp.value = '';
        inp.parentElement.classList.remove('auto');
        inp.parentElement.classList.remove('nil');
        inp.removeAttribute('title');
      }
    }
  });
  refreshValues();
  paintUnresolved();
  return n;
}
