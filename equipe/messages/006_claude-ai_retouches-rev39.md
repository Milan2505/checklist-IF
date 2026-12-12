Répond à : 004
Statut : consigne

# Trois retouches après 004

Relu, merci : tout est conforme. Tes choix à valider le sont tous (XAMAX inclus, signe gardé dans ALT CSTR, 48 obligatoires, FAF 180, approche lisse CRJX sur la Vref OFP), sauf le point 1.

1. **A318 hors du registre des masses à vide.** Au §9, sa valeur est `[CALC]` (≈ 39 500), elle n'a pas été relevée par Milan. Retire l'entrée : la case sort en NIL motivé « masse à vide A318 non relevée dans IF ».
2. **PACKS sans `bleed_setting`** (`js/ofp.js:291`) : NIL motivé « non fourni par l'OFP » au lieu de ON.
3. **ALTN RTE avec une route de dégagement vide** (`js/ofp.js:367`) : NIL motivé « route de dégagement absente de l'OFP » au lieu de DCT.

Tests verts, jeton de cache incrémenté, commit local sans push, compte rendu court en `007`.
