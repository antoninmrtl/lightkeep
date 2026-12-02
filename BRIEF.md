# PHARE — brief du prototype 2

QUESTION :   Défendre le phare en alternant « concentrer » (maintenir) et « éclair » (relâcher), avec des améliorations entre les parties, donne-t-il envie de rejouer ?
VERBE :      Maintenir / relâcher pendant que le faisceau tourne tout seul.
JETABLE :    oui (rendu gris). Seules les règles (`src/core/`) pourraient resservir.
ORIGINE :    v1 « sauver les bateaux » jouée par Antonin (2026-12-02) : « pas mal », mais il préfère une défense de tour incrémentale. Pivot demandé : détruire les ennemis, gagner des pièces, améliorer la tour, difficulté qui monte vite.

## Règles testées (v2)
- Le phare est au centre, le faisceau tourne en continu.
- Relâché : faisceau large, proche, rapide, dégâts faibles.
- Maintenu : faisceau étroit et lointain, lent ; ses dégâts montent de ×1 à ×3 en 1,5 s de maintien (concentration).
- Relâcher après au moins 0,35 s de maintien : éclair autour du phare, dégâts × charge.
- Ennemis : galions (lents, résistants, viennent du large) et barques (rapides, surgissent près du phare). Barres de vie. Un ennemi qui touche le phare lui enlève 1 de solidité (3 au départ).
- Difficulté exponentielle : vie des ennemis ×1,015 par seconde (×2 toutes les ~46 s), apparitions de 3 s à 0,55 s en 90 s.
- Pièces gagnées gardées entre les parties ; atelier : Puissance, Rotation, Portée, Éclair, Solidité, Butin (coût × 1,55 à 2,2 par niveau).
- Pas une copie : contrairement aux défenses de tour « idle », la tour ne tire pas seule ; tout passe par le geste maintenir / relâcher.

## Simulation (`node tools/simulate.js`, 25 à 30 parties par façon de jouer)
| Améliorations | Toujours large | Toujours étroit | Au hasard | Joueur malin |
|---|---|---|---|---|
| niveau 0 | 35 s | 21 s | 51 s | 50 s, ~20 pièces |
| niveau 5 | 75 s | 49 s | 100 s | 118 s, ~290 pièces |
| niveau 10 | 96 s | 51 s | 122 s | 148 s, ~790 pièces |

Aucune façon simple ne suffit, chaque palier d'améliorations fait tenir plus longtemps, et la difficulté exponentielle empêche de tenir indéfiniment. Première partie : ~20 pièces = 1 à 2 améliorations tout de suite.

## Signaux
GARDER SI : on comprend « maintenir = concentrer, relâcher = éclair » en moins d'une minute ; on a envie d'acheter puis de relancer ; plusieurs parties d'affilée.
JETER SI : le geste est pénible, ou l'atelier ne donne pas envie de revenir.
RÉGLER SI : trop dur ou trop facile au début : `src/core/config.js` (SPAWN_START, WIDE_DPS, SKIFF) ; progression trop lente : coûts dans `src/core/upgrades.js`.

## Résultat
RÉSULTAT : (à remplir après les parties)
