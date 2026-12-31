# Site du Recto Verso — guide de modification

Site statique (HTML, CSS, JavaScript, sans outil de construction) du restaurant Recto Verso,
814, ch. Pierre-Péladeau, Sainte-Adèle. En ligne à https://rectoverso.ca (et www). Hébergé sur Cloudflare (projet Workers « site-recto-verso », adresse de test
https://site-recto-verso.marc-cb2.workers.dev) : chaque changement
poussé sur la branche `main` est publié automatiquement en environ une minute.

Les demandes viennent surtout de Bruno Léger (chef propriétaire) et de Marc Brunelle, souvent
dictées. Écrire en français québécois, ton chaleureux et simple, comme le reste du site.

## Ce qui ne se modifie PAS ici

- **Menu du moment, À boire, Carte des vins** : le contenu vient des Google Sheets du restaurant.
  Pour changer un plat, un prix ou un vin, on modifie le Google Sheet, pas le site.
  Les changements apparaissent sur le site en environ 5 minutes.
- Les réservations (Libro), les cartes cadeaux (Square) et l'infolettre (Mailchimp) sont des
  services externes. Leurs liens sont dans `assets/js/config.js`.

## Où se trouve quoi

| Élément | Fichier |
| --- | --- |
| Accueil (héros, présentation, menu, chef, amis et collaborateurs, pour emporter, contact) | `index.html` |
| Page À boire | `a-boire/index.html` |
| Carte des vins | `carte-des-vins/index.html` |
| Page Réserver (Libro en pleine page) | `reserver/index.html` |
| Politique de confidentialité | `politique-de-confidentialite/index.html` |
| Liens Google Sheets, Libro, Mailchimp, Square, téléphone | `assets/js/config.js` |
| Couleurs, polices, mise en page | `assets/css/site.css` (section « Réglages » en haut) |
| Photos | `photos/` |
| Redirections des anciennes adresses | `_redirects` |
| Réglages Cloudflare (page 404) | `wrangler.jsonc` |
| Pages pour Google | `sitemap.xml`, `robots.txt` (ajouter toute nouvelle page au sitemap) |
| Résumé pour les IA (ChatGPT, Claude, etc.) | `llms.txt` |
| Pré-affichage des menus pour les robots | `worker/index.js` |

**Attention :** l'en-tête, le menu de navigation, l'infolettre, le pied de page (heures, adresse)
et la fenêtre de réservation sont répétés dans chaque page HTML. Un changement d'heures,
d'adresse ou de menu de navigation se fait dans **toutes** les pages (`index.html`, `404.html`
et les `index.html` de chaque dossier). Les heures apparaissent aussi dans la section Nous joindre de l'accueil.

## Changer une photo

1. Mettre la nouvelle photo dans `photos/` avec un nom simple, sans accents ni espaces
   (ex. `hiver-plat-1.jpg`).
2. Format : JPEG, environ 1600 px de large au maximum pour une grande photo, 800 px pour une
   petite, moins de 300 Ko si possible. Réduire au besoin avant de l'ajouter.
3. Remplacer le chemin dans le `src` de l'image et mettre à jour le texte `alt`
   (description courte de la photo, en français).
4. Garder les anciennes photos tant qu'aucune page ne les utilise plus, puis les retirer.

Emplacements des photos sur l'accueil : héros (`petoncles.jpg` sur ordinateur, `petoncles-mobile.jpg` sur cellulaire, dans une balise `<picture>`), présentation (grande photo `table-partage.jpg` sous le bouton « Découvrir le menu »), tuiles À boire (`cocktail.jpg`) et Carte des vins (`cave.jpg`),
chef (`chef-truite.jpg`, et la photo d'équipe `equipe.jpg` sous les distinctions), Nous joindre (`facade.jpg`). Non utilisées pour l'instant :
`bruno.jpg`, `plat-1.jpg`, `plat-2.jpg`, `huitres.jpg`. `plat-3.jpg` sert seulement d'image de partage (Facebook, etc.) des autres pages.

## Visibilité (Google et IA)

- `worker/index.js` insère d'avance le menu du moment, la carte À boire et la carte des vins dans le
  HTML, pour que les moteurs de recherche et les IA, qui n'exécutent pas toujours le JavaScript,
  voient les plats et les vins. Il lit les liens des Sheets dans `assets/js/config.js`. Si on change
  l'affichage d'un menu dans `carte.js` ou `cave.js`, faire le même changement dans `worker/index.js`.
  En cas de pépin avec Google Sheets, il sert la page telle quelle.
- Les données structurées (bloc `application/ld+json` en haut de `index.html`) décrivent le restaurant
  pour Google : nom, adresse, téléphone, chef, distinctions. Un changement d'adresse, de téléphone,
  d'heures ou de distinction se fait aussi là, et dans `llms.txt`.
- Le nom, l'adresse et le téléphone doivent être écrits exactement pareil partout (site, fiche
  Google, Bing, Apple, Facebook, annuaires).

## Ajouter un événement ou une annonce

Ajouter une section sur l'accueil juste après le héros (photo du haut), sur le modèle de
la section Pour emporter (`.takeout`) : titre, date, courte description, bouton. Retirer la
section quand l'événement est passé. Si l'événement a une billetterie Libro, mettre le lien
Libro fourni sur le bouton.

## Menu spécial d'un soir (ex. Saint-Sylvestre)

`assets/menu-special.json` remplace tout le menu du moment sur l'accueil jusqu'à la date et l'heure de
`jusqua` (heure de l'Est : `-05:00` l'hiver, `-04:00` l'été). Ensuite, le menu ordinaire du Google Sheet revient tout seul.
Pour un nouveau menu spécial : changer les plats, les titres et `jusqua`. C'est `worker/index.js` qui l'affiche.

## Offres datées (ex. menus des Fêtes)

Un élément qui porte `data-jusqua="AAAA-MM-JJTHH:MM:SS-05:00"` disparaît tout seul du site à cette
date et heure (heure de l'Est). La section `.fetes` de l'accueil disparaît quand elle n'a plus
aucune carte. Les boutons « Commander » mènent à la boutique Square
(`recto-verso-restaurant-traiteur-emporter.square.site/s/order?item=<identifiant de l'article>`).
Une fois la période passée, retirer la section du code et les photos `fetes-*`.
Si une offre est épuisée avant la date : remplacer son bouton « Commander » par
`<p class="fete__vendu"><strong>Tout vendu!</strong> …</p>` et ajouter la classe `fete--vendu` à l'`article`.
Le masquage sur le site ne retire pas l'article de la boutique Square : il faut aussi le retirer
du canal en ligne ou mettre son stock à 0 dans Square.

## Règles

- Pas de section d'avis clients sur le site : Bruno préfère que les gens les consultent sur Google.
  Un bouton « Lire nos avis sur Google » est à côté de « Réserver une table » dans Nous joindre.
- Ne jamais inventer de prix, d'heures, de plats, d'avis ou de distinctions : demander si
  l'information manque.
- Après une modification, vérifier que la page s'affiche bien sur cellulaire (le site est très
  consulté sur téléphone, surtout la carte des vins, en salle).
- Message de commit court et en français, qui dit ce qui a changé
  (ex. « Photos d'hiver sur l'accueil »).
- Après une modification de `assets/css/site.css` ou d'un fichier `assets/js/`, augmenter le numéro
  `?v=` dans les liens vers ce fichier, dans **toutes** les pages HTML (sinon les navigateurs gardent
  l'ancienne version en mémoire jusqu'à une heure).

## Amis et collaborateurs (fournisseurs et partenaires)

Section `#artisans` de l'accueil, entre le chef et Pour emporter. La liste est cachée dans un accordéon (`<details>`) qui s'ouvre avec le bouton « Voir nos amis et collaborateurs ». Deux listes : « À la cuisine » et
« Vignobles et microbrasseries ». Pour ajouter ou retirer un nom, ajouter ou retirer une ligne
`<li>` dans la bonne liste de `index.html`.

## Normes graphiques

Couleurs officielles (dans `:root` de `assets/css/site.css`) : Farine #FDFAF0 (fond), Ardoise #222526
(texte et sections foncées), Bordeaux #7F0E12 (boutons), Gamay #D1121D (rouge du logo : survol,
petits filets sous les titres), Champagne #B79765 (petits titres sur fond foncé). Polices : Josefin Sans (titres),
Quicksand (textes), Alex Brush (petits titres décoratifs, classe `.eyebrow` : Bordeaux sur fond clair, Champagne sur fond foncé).

## Carte des vins (filtrage)

`assets/js/cave.js` : une barre de recherche (mots dans le nom, la description, le pays, la région,
les mentions) et des boutons par type de vin (sur plusieurs lignes, sans défilement horizontal), tirés des sections du Google Sheet
(onglet Sections, colonne Ordre). « Au verre seulement » s'affiche seulement si au moins un vin
a un prix au verre. Après une modification de `cave.js`, augmenter le `?v=` de son lien dans
`carte-des-vins/index.html`.
