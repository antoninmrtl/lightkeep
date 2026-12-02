# PHARE — brief du prototype 2

QUESTION :   Alterner faisceau large (rapide, proche) et faisceau étroit (lent, lointain) est-il une vraie décision amusante, sans mode dominant ?
VERBE :      Maintenir (étroit) / relâcher (large) pendant que le faisceau tourne tout seul.
JETABLE :    oui (rendu gris). Seules les règles (`src/core/`) pourraient resservir.
TEMPS :      une session de construction, puis des parties d'Antonin et de 2-3 amis.

## Règles testées
- Le phare est au centre, le faisceau tourne en continu.
- Relâché = faisceau large : éclaire près (0 à 170), tourne vite.
- Maintenu = faisceau étroit : éclaire seulement le large (150 à 400), tourne lentement.
- Navires : arrivent du bord. Éclairés 0,45 s par le faisceau étroit, ils sont sauvés et rentrent au port (+10). Sinon ils s'échouent sur la ceinture de récifs (−1 vie).
- Barques : naissent près des récifs. Éclairées 0,2 s par le faisceau large en moins de 5 s : sauvées (+5). Sinon : −1 vie.
- 3 vies, les apparitions s'accélèrent pendant 150 s.

## Simulation avant le rendu (`node tools/simulate.js`, 100 parties par façon de jouer)
| Façon de jouer | Score | Durée |
|---|---|---|
| Toujours large | 18 | 29 s |
| Toujours étroit | 21 | 27 s |
| Au hasard | 34 | 36 s |
| Joueur malin (vise le plus urgent : tourne vite vers un navire, maintient dessus) | 148 | 78 s |

Résultat : aucun mode ne domine seul ; alterner donne ×7 à ×8 de score. Réglages après essais : navires 26 → 18, apparitions 2,4→1,0 s devenues 3,6→1,3 s, barques 3,2 → 5 s, vitesses 3,2/0,7 → 3,8/0,9 rad/s.

## Signaux
GARDER SI : sans explication, on comprend en 30 s que maintenir change le faisceau ; on rate parce qu'on a « mal choisi » (pas par malchance) ; on relance.
JETER SI : le geste « relâcher pour tourner vite puis maintenir » est frustrant ou illisible ; ou une stratégie simple suffit chez un humain.
RÉGLER SI : trop dur ou trop facile : une ligne de `src/core/config.js`.

## Résultat
RÉSULTAT : (à remplir après les parties)
