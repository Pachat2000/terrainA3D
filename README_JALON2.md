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

Comme demandé, nous avons apporté les différents modes d'option d'affichage pour nos vagues :
| Mode | Description | 
| :--- | :--- | 
| Rendu complet| Surface océanique finale avec vagues animées, réflexion et réfraction Fresnel. |
| Carte de normales (Normal Map) | Visualisation directe des normales de surface calculées. | 
| Carte de déplacement (Displacement Map) | Visualisation de l'amplitude du déplacement |

### Réflexion

Pour simuler le rebond des vagues sur un obstacle, nous avons placé une demi-barre sur le plan d'eau et transmis ses extrémités aux shaders ("uBarA" et "uBarB"). Lorsqu'une onde arrive sur la face avant du mur :

- Une seconde onde est ajoutée avec la direction réfléchie, en décalant la graine pour ne pas réutiliser les mêmes tuiles que l'onde incidente.
- Un masque progressif limite la réflexion devant la barre et jusqu'à son extrémité libre .

Un slider dans l'interface permet de régler la force de réflexion, et masquer l'obstacle désactive automatiquement l'effet pour laisser les vagues avancer librement.

### Diffraction

Afin de contourner l'obstacle, nous faisons varier localement deux champs :

- L'orientation est courbée autour du bout de la barre. Elle est calculé sur le centre de chaque tuile pour ne pas déformer, avec une vérification afin d'éviter que des tuiles ne débordent devant la barre.
- Le profil est atténué progressivement (selon l'angle et la distance au bout du mur) hors de la somme des tuiles, ce qui réduit petit à petit l'eau.