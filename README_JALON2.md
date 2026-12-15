# Jalon 2 - Océan dynamique

## Auteurs

- Eloise RULLAC
- Ryan ELSEGAHY

## Travaux effectués

### Création d'un maillage 

Nous avons défini une grille de sommets qui représente nos « waves » et ensuite envoyée au shader.

Les paramètres physiques de cette dernière sont aussi envoyés aux shaders (les longueurs d'ondes, les orientations, le profil delta, le nombre de pavés, le temps, le type d'affichage et la création de la profile map).

Chacun de ces paramètres est définissable dans l'interface utilisateur (hormis le temps et la profile map, bien sûr).

### Shaders

Avec tous ses paramètres envoyés dans les shaders, nous définissons les autres paramètres cruciaux afin de réaliser ce projet :
- La fréquence 
- La vélocité

Ces deux paramètres, intrinsèquement liés à la longueur d'onde, sont créés à ce moment-là.

#### Vertex shader

À chaque sommet, le but est de calculer sa hauteur (O(u, t)). Afin de réaliser cela, nous avons appliqué différentes étapes expliquées dans l'article :
- Faire la somme des hauteurs de O selon les différentes longueurs d'onde.
- Mais pour cela, il nous faut calculer H à partir du champ gaussien selon la longueur d'onde.
- Mais pour cela, il faut multiplier le profil delta par la somme des poids multipliés par la texture gaussienne à la position selon le produit de matrices (additionné par un décalage hi).
- Avec G en poche, nous pouvons en déduire deux paramètres qui nous serviront de coordonnées afin de récupérer la texture de la profile map générée selon le modèle de Grenier (phi et thêta).

Avec cet ensemble d'étapes, nous avons le nécessaire pour calculer la hauteur du sommet afin de constituer une vague.

#### Fragment shader 

Pour calculer la normale en chaque pixel, il est nécessaire de savoir la hauteur du sommet précédemment calculé. Puis, avec la hauteur du sommet, l'utiliser comme paramètre afin de faire la Jacobienne inverse.

### Options de visualisation et débogage
Conformément au cahier des charges, un sélecteur de mode d'affichage (contrôlé via l'interface / le clavier `[préciser la touche ou le bouton, ex. touche M / case à cocher]`) permet d'inspecter les étapes intermédiaires du pipeline :

| Mode | Description | Encodage visuel |
| :--- | :--- | :--- |
| Rendu complet| Surface océanique finale avec vagues animées, réflexion et réfraction Fresnel. | Couleur RGB finale |
| Carte de normales (Normal Map) | Visualisation directe des normales de surface calculées. | $\text{RGB} = \mathbf{N} \times 0.5 + 0.5$ (ramène $[-1, 1]$ vers $[0, 1]$) |
| Carte de déplacement (Displacement Map) | Visualisation de l'amplitude du déplacement géométrique $\Delta \mathbf{P}$ par rapport au plan au repos. | Intensité / composantes $( \Delta x, \Delta y, \Delta z )$ normalisées |

## Travaux non effectués 

- Réflexion
- Diffraction

Les concepts n'étaient pas clairement expliqués et le manque de temps ne nous a pas permis de finaliser ces deux dernières étapes.
