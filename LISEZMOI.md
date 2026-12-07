# Site Recto Verso — mise en ligne

Site statique prêt pour Cloudflare Pages. Aucun outil à installer, aucune construction :
le dossier se publie tel quel.

## Mise en ligne recommandée (GitHub + Cloudflare Pages)

C'est cette méthode qui permet ensuite à Bruno de dicter ses changements à Claude :
Claude modifie le site dans GitHub, et Cloudflare le republie tout seul.

1. Créer un dépôt GitHub vide (ex. `site-recto-verso`) et y déposer le contenu de ce dossier.
2. Dans Cloudflare : Workers et Pages > Créer > Pages > Connecter à Git, choisir le dépôt.
   Préréglage du framework : Aucun. Commande de construction : vide.
   Répertoire de sortie : `/`.
3. Vérifier le site sur l'adresse `*.pages.dev` que Cloudflare fournit.
4. Domaine personnalisé : dans le projet Pages, Domaines personnalisés > ajouter
   `rectoverso.ca` et `www.rectoverso.ca`.

## Avant de brancher le domaine

- Vérifier où est hébergé le courriel `info@rectoverso.ca` (GoDaddy?) pour ne pas le couper :
  les enregistrements MX doivent être recopiés dans Cloudflare.
- Le fichier `_redirects` renvoie les anciennes adresses (Joomla et WordPress) vers les
  nouvelles pages.
- Mettre à jour les liens de réservation sur Google, Facebook, Instagram et Libro :
  `https://rectoverso.ca/reserver/`.
