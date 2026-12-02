# LIGHTKEEP (ex-PHARE) — brief du prototype 2

Nom choisi par Antonin le 2026-12-02. Noms proches existants : « The Lightkeeper » (Steam, horreur), « Lightkeeper » (jeux de game jam sur itch.io). Sur les portails, ajouter un sous-titre (ex. « Lightkeep: Beam Defense »).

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

## Contenu ajouté (top 5 de l'agent game design, 2026-12-02)
1. Carapace (losange blindé) : les faisceaux ne lui font que 15 % des dégâts, l'éclair 150 % → il faut maintenir puis relâcher. Dès 25 s, 12 % des apparitions.
   Spectre (rond pâle) : naît à 300, immunisé au faisceau large → il faut le faisceau étroit. Dès 15 s, 15 % des apparitions.
2. Écho (atelier, 40 pièces, max 3) : un 2e éclair 0,35 s après le premier (40 / 60 / 80 % des dégâts).
3. Vagues de 25 s ; à la fin d'une vague nettoyée : 1 carte bonus parmi 3, valable pour la partie (Lumière vive, Éclair fort, Grand éclair, Vent arrière, Pillage, Œil fixe, Pierre neuve rare). Le score affiché devient la vague atteinte.
4. Marée (prestige, dès la vague 6) : pièces et améliorations remises à zéro contre des Perles = floor(√(pièces du cycle / 50)) ; chaque perle +4 % dégâts et pièces pour toujours (max ×3). Deux touchers pour confirmer.
5. Son de concentration qui monte (180 → 600 Hz) et secousse d'éclair selon la charge ; plus effets de destruction (débris, onde, son en série).

Simulation (25 parties, robot qui choisit ses cartes au hasard) : niveau 0 → toujours large vague 1,4 / toujours étroit 1,0 / malin 2,1 ; niveau 6 → 3,1 / 2,6 / 5,9 ; niveau 10 → 3,7 / 2,6 / 7,0. La Marée (vague 6) arrive après quelques parties d'améliorations.
Plus tard (idées restantes) : boutique de Perles (Reprise, Prisme, Surcharge, départ vague 3), Sirène, Essaim, boss Kraken, succès, défis de partie.

## v0.6 (2026-12-02) : version PC + corrections du testeur + contenu
- PC : atelier en 2 colonnes au-delà de 900 px, tailles ×1 à ×1,45 selon l'écran, journal de bord (ennemis et faiblesses) et chiffres de la partie dans les marges en 16:9, curseur « main » et surbrillance au survol, clavier (Espace maintenir, Entrée jouer, 1-2-3 cartes, M son), clic droit ignoré, faisceau relâché si la fenêtre perd le focus, Espace resté enfoncé ne relance plus.
- Mobile : fiches qui ne débordent plus (texte coupé avec « … »), boutons ≥ 44 px, Marée à côté de « Jouer », confirmation qui dit ce qu'on perd ; un toucher ailleurs annule sans rien acheter.
- Contenu (top de l'agent) : méduse-mine (frappe 2 fois, explose en coulant et blesse ses voisins), bouée à éclairer 1,5 s (+pièces), brouillard aux vagues 4, 9, 14… (ennemis visibles seulement dans la lumière, +25 % de pièces), paliers du phare aux vagues record 10/20/35/50 (+5 % de dégâts et une galerie dessinée).
