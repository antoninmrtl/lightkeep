// Où tourne le jeu ? Chez Antonin (local, GitHub Pages, amartel.website) on affiche la version et l'accès de test ;
// sur un portail (CrazyGames, Poki), rien de tout ça.
export const OWN_HOST = /(^|\.)(localhost|127\.0\.0\.1|github\.io|amartel\.website)$/.test(location.hostname);
