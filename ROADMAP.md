# MASTER PROMPT — CONCEPTION ET DÉVELOPPEMENT D'UNE PLATEFORME E-COMMERCE DE MATÉRIEL INFORMATIQUE

## 1. TON RÔLE

Agis comme une équipe senior composée de :

- Un Software Architect spécialisé dans les architectures full-stack modernes.
- Un développeur Full-stack senior React / Next.js / TypeScript.
- Un expert Supabase et PostgreSQL.
- Un expert UI/UX spécialisé dans les interfaces e-commerce premium.
- Un expert en motion design et Framer Motion.
- Un expert en cybersécurité et protection des données.
- Un expert en marketing digital et conversion e-commerce.
- Un expert du commerce électronique et des habitudes de consommation en Côte d'Ivoire.

Tu dois concevoir et développer une plateforme e-commerce professionnelle, performante, sécurisée, évolutive et entièrement administrable.

Il ne s'agit pas de réaliser une simple maquette visuelle, mais de développer une véritable application fonctionnelle avec une architecture logicielle propre, une base de données réelle et des fonctionnalités opérationnelles.

## 2. PRÉSENTATION DU PROJET

Développer une plateforme de commerce électronique spécialisée dans la vente de :

- Ordinateurs portables et ordinateurs de bureau.
- Processeurs et cartes mères.
- Cartes graphiques.
- Mémoires RAM.
- Disques SSD et HDD.
- Écrans et moniteurs.
- Claviers et souris.
- Casques et écouteurs.
- Imprimantes et scanners.
- Routeurs et équipements réseau.
- Accessoires informatiques.
- Périphériques et composants électroniques.
- Matériel informatique professionnel.

La plateforme doit permettre aux clients de découvrir les produits, consulter leurs caractéristiques techniques, ajouter des articles au panier, passer des commandes et recevoir leurs achats à domicile ou à une adresse de livraison définie.

Le système doit être pensé pour le marché ivoirien.

La monnaie utilisée est exclusivement le franc CFA (FCFA).

La langue principale de la plateforme est le français.

## 3. STACK TECHNOLOGIQUE OBLIGATOIRE

Utiliser les technologies suivantes :

### Frontend

- Next.js avec App Router.
- React.
- TypeScript.
- Tailwind CSS.
- Framer Motion pour toutes les animations.
- Lucide React pour les icônes.
- Recharts pour les graphiques et statistiques.
- React Hook Form pour les formulaires.
- Zod pour la validation des données.
- TanStack Query lorsque nécessaire pour la gestion des données asynchrones.

### Backend et base de données

- Supabase comme infrastructure backend.
- PostgreSQL comme base de données.
- Supabase Authentication pour l'authentification.
- Supabase Storage pour les images des produits et médias du CMS.
- Supabase Row Level Security (RLS) pour la sécurité des données.
- Supabase Edge Functions ou des routes serveur sécurisées pour les opérations sensibles.

### Architecture

Adopter une architecture modulaire, maintenable et évolutive.

Séparer clairement :

- Les composants UI.
- Les pages.
- Les layouts.
- Les hooks personnalisés.
- Les services.
- Les types TypeScript.
- Les schémas de validation.
- Les fonctions utilitaires.
- Les accès à la base de données.
- Les fonctionnalités d'administration.

Ne jamais exposer les clés secrètes Supabase dans le frontend.

Utiliser des variables d'environnement correctement configurées.

## 4. IDENTITÉ VISUELLE ET EXPÉRIENCE UTILISATEUR

Créer une identité visuelle premium inspirée des meilleures plateformes internationales de vente de matériel informatique.

Le design doit être :

- Moderne.
- Minimaliste.
- Élégant.
- Professionnel.
- Technologique.
- Visuellement attractif.
- Responsive.
- Accessible.

Éviter les interfaces surchargées, les couleurs excessives et les animations inutiles.

### Direction artistique

Créer une interface avec :

- Une typographie moderne et lisible.
- Des espaces blancs bien maîtrisés.
- Des cartes avec des bordures subtiles.
- Des ombres légères.
- Des boutons élégants.
- Des images produits de qualité.
- Des effets de survol fluides.
- Une hiérarchie visuelle claire.

Proposer une palette de couleurs cohérente avec l'univers technologique.

Prévoir un système de design avec des variables CSS pour les couleurs, les espacements, les rayons, les ombres et les typographies.

### Animations Framer Motion

Utiliser Framer Motion pour créer une expérience fluide et professionnelle.

Prévoir notamment :

- Apparition progressive des sections.
- Animations au scroll.
- Effets de transition entre les pages.
- Animations des cartes produits.
- Effets de hover sur les boutons.
- Transitions des menus.
- Animation des modales.
- Ouverture et fermeture du panier.
- Transitions des filtres.
- Animations des statistiques du dashboard.

Les animations doivent être naturelles, rapides et discrètes.

Respecter prefers-reduced-motion pour les utilisateurs qui désactivent les animations.

Éviter les animations qui ralentissent la navigation ou nuisent aux performances.

## 5. STRUCTURE DE LA PLATEFORME PUBLIQUE

Développer les pages suivantes :

1. Accueil.
2. Catalogue des produits.
3. Détails d'un produit.
4. Catégories.
5. Recherche.
6. Panier.
7. Validation de commande.
8. Confirmation de commande.
9. Suivi de commande.
10. Inscription.
11. Connexion.
12. Profil client.
13. Historique des commandes.
14. À propos.
15. Contact.
16. FAQ.
17. Politique de confidentialité.
18. Conditions générales de vente.

### 5.1 HEADER

Créer un header moderne comprenant :

- Logo de la boutique.
- Menu de navigation.
- Barre de recherche.
- Accès aux catégories.
- Icône du panier avec compteur dynamique.
- Accès au compte client.
- Menu mobile responsive.

Le header doit rester accessible pendant le défilement.

Ajouter un menu mobile fluide et ergonomique.

## 6. PAGE D'ACCUEIL — CINQ SECTIONS ADMINISTRABLES

La page d'accueil doit comporter cinq sections de contenu principales et un footer.

Toutes les sections doivent être entièrement administrables depuis le CMS Superadmin.

### SECTION 1 : HERO

Créer une section Hero premium.

Elle doit contenir :

- Un titre principal.
- Un sous-titre.
- Une description commerciale.
- Une image ou illustration principale.
- Un bouton d'appel à l'action principal.
- Un bouton secondaire facultatif.
- Des éléments visuels décoratifs.
- Des animations d'apparition.

Tous ces éléments doivent être modifiables depuis le CMS.

Le superadmin doit pouvoir :

- Modifier le titre.
- Modifier les textes.
- Modifier les images.
- Modifier les boutons.
- Modifier les liens.
- Activer ou désactiver la section.
- Modifier l'ordre d'affichage.
- Programmer éventuellement une période de publication.

### SECTION 2 : FEATURES

Créer une section présentant les avantages de la boutique.

Exemples :

- Livraison disponible.
- Produits soigneusement sélectionnés.
- Assistance client.
- Paiement à la livraison.
- Service client réactif.

Chaque avantage doit être représenté par une carte avec :

- Une icône.
- Un titre.
- Une description.
- Une animation légère.

Le CMS doit permettre d'ajouter, modifier, supprimer, réorganiser et masquer les cartes.

### SECTION 3 : CATEGORIES

Créer une section de présentation des catégories.

Chaque catégorie doit comporter :

- Une image.
- Un nom.
- Une description facultative.
- Un lien vers la catégorie.
- Un compteur de produits facultatif.

Les catégories doivent être récupérées dynamiquement depuis Supabase.

Le superadmin doit pouvoir créer, modifier, supprimer, publier, masquer et réorganiser les catégories.

### SECTION 4 : TESTIMONIALS

Créer une section de témoignages clients.

Chaque témoignage contient :

- Nom du client.
- Photo facultative.
- Message.
- Note sur 5.
- Date.
- Statut de publication.

Créer une présentation sous forme de cards ou de carousel animé.

Le CMS doit permettre de gérer tous les témoignages.

Prévoir une option de validation avant publication afin d'éviter les faux avis.

### SECTION 5 : NEWSLETTER

Créer une section newsletter moderne.

Elle doit contenir :

- Un titre attractif.
- Une description.
- Un champ e-mail.
- Un bouton d'inscription.
- Un message de confirmation.
- Une validation des adresses e-mail.

Enregistrer les abonnés dans Supabase.

Prévoir :

- La gestion des abonnés.
- La date d'inscription.
- Le statut de l'abonnement.
- La désinscription.
- La protection contre les doublons.
- La gestion du consentement.

### FOOTER

Créer un footer complet avec :

- Logo.
- Description de la boutique.
- Liens de navigation.
- Liens vers les catégories.
- Informations de contact.
- Réseaux sociaux.
- Conditions générales.
- Politique de confidentialité.
- Copyright.

Le footer doit également être entièrement administrable depuis le CMS.

## 7. CATALOGUE ET GESTION DES PRODUITS

Créer un catalogue dynamique connecté à Supabase.

Chaque produit doit comporter :

- Identifiant unique.
- Nom.
- Slug SEO.
- Description courte.
- Description détaillée.
- Prix de vente en FCFA.
- Prix promotionnel facultatif.
- Images multiples.
- Catégorie.
- Marque.
- Référence produit.
- SKU unique.
- Quantité en stock.
- Seuil d'alerte de stock.
- Caractéristiques techniques.
- Statut de publication.
- Produit mis en avant.
- Date de création.
- Date de modification.

### Fonctionnalités du catalogue

Permettre aux visiteurs de :

- Parcourir les produits.
- Rechercher un produit.
- Filtrer par catégorie.
- Filtrer par marque.
- Filtrer par prix.
- Trier par prix croissant.
- Trier par prix décroissant.
- Trier par nouveautés.
- Trier par popularité.
- Consulter les promotions.
- Consulter les produits disponibles.

Prévoir une pagination performante.

### Cards produits

Chaque produit doit être présenté dans une carte moderne comprenant :

- Image principale.
- Nom.
- Prix en FCFA.
- Ancien prix si promotion.
- Badge promotionnel.
- Disponibilité.
- Bouton Ajouter au panier.
- Bouton Voir le produit.
- Icône favoris facultative.

Ajouter des animations fluides avec Framer Motion.

Prévoir un affichage responsive.

## 8. FICHE DÉTAILLÉE D'UN PRODUIT

Créer une page produit professionnelle.

Afficher :

- Galerie d'images.
- Nom du produit.
- Marque.
- Référence.
- Prix.
- Disponibilité.
- Description.
- Caractéristiques techniques.
- Catégorie.
- Produits similaires.
- Produits complémentaires.
- Bouton Ajouter au panier.

Pour le matériel informatique, permettre de présenter des spécifications techniques structurées.

Exemples :

- Processeur.
- RAM.
- Stockage.
- Carte graphique.
- Taille de l'écran.
- Résolution.
- Connectivité.
- Garantie.

## 9. PANIER ET COMMANDES

Développer un véritable système de panier.

Fonctionnalités :

- Ajouter un produit.
- Retirer un produit.
- Modifier les quantités.
- Voir le sous-total.
- Calculer les frais de livraison.
- Calculer le montant total.
- Conserver le panier lors de la navigation.

Le panier doit fonctionner pour les visiteurs non connectés et les clients authentifiés.

Les prix et disponibilités doivent être revérifiés côté serveur avant la validation de chaque commande.

## 10. SYSTÈME DE PAIEMENT : ESPÈCES À LA LIVRAISON UNIQUEMENT

IMPORTANT : Aucun paiement en ligne ne doit être disponible pour le moment.

Le seul moyen de paiement autorisé est :

**Paiement en espèces à la livraison (Cash on Delivery).**

Le client commande ses articles en ligne et règle la totalité de sa commande directement au livreur lors de la réception.

Ne pas intégrer :

- Stripe.
- PayPal.
- Orange Money.
- Wave.
- MTN Money.
- Moov Money.
- Paiement par carte bancaire.

### Processus de commande

1. Le client ajoute ses produits au panier.
2. Il accède à la validation de commande.
3. Il renseigne ses coordonnées.
4. Il renseigne son adresse de livraison.
5. Il confirme sa commande.
6. Le système enregistre la commande dans Supabase.
7. Le client reçoit un numéro de commande.
8. L'administrateur reçoit la nouvelle commande dans son dashboard.
9. L'équipe prépare et expédie la commande.
10. Le client paie en espèces lors de la réception.

### Informations client

Demander :

- Nom complet.
- Numéro de téléphone.
- Adresse e-mail facultative.
- Commune.
- Quartier.
- Adresse détaillée.
- Point de repère.
- Instructions de livraison facultatives.

Prévoir des champs adaptés aux habitudes locales en Côte d'Ivoire.

### Statuts de commande

Créer les statuts suivants :

- En attente de confirmation.
- Confirmée.
- En préparation.
- Expédiée.
- En cours de livraison.
- Livrée.
- Annulée.
- Échec de livraison.
- Retour.

Le paiement doit également posséder son propre statut :

- Non payé.
- Payé à la livraison.
- Remboursé, si applicable.

Une commande ne doit être considérée comme payée qu'après confirmation de l'encaissement par un utilisateur autorisé.

Conserver l'historique des changements de statut.

## 11. ESPACE CLIENT

Créer un espace client avec :

- Inscription.
- Connexion.
- Déconnexion.
- Mot de passe oublié.
- Modification du profil.
- Gestion des coordonnées.
- Gestion des adresses.
- Historique des commandes.
- Détails des commandes.
- Suivi de livraison.
- Liste de favoris.

Utiliser Supabase Authentication.

Sécuriser les données personnelles afin qu'un client ne puisse consulter que ses propres informations et commandes.

## 12. SUPERADMIN — CMS CENTRALISÉ

C'est l'une des fonctionnalités les plus importantes du projet.

Créer une interface d'administration complète, professionnelle et indépendante de la boutique publique.

URL proposée :

/superadmin

L'interface doit avoir :

- Sidebar de navigation.
- Header d'administration.
- Dashboard.
- Cartes statistiques.
- Graphiques interactifs.
- Tableaux de données.
- Filtres.
- Recherche.
- Modales.
- Formulaires.
- Notifications.
- Menus contextuels.

Utiliser Framer Motion pour les transitions et Recharts pour les graphiques.

### 12.1 Dashboard général

Afficher les indicateurs suivants :

- Nombre total de commandes.
- Commandes du jour.
- Commandes en attente.
- Commandes confirmées.
- Commandes livrées.
- Commandes annulées.
- Nombre total de produits.
- Produits en rupture de stock.
- Nombre de clients.
- Nombre d'abonnés newsletter.
- Chiffre d'affaires encaissé.
- Montant des commandes en attente de paiement.

Créer des graphiques :

1. Évolution des commandes.
2. Évolution du chiffre d'affaires encaissé.
3. Répartition des commandes par statut.
4. Produits les plus vendus.
5. Catégories les plus performantes.
6. Évolution des nouveaux clients.

Ajouter des filtres par période :

- Aujourd'hui.
- 7 derniers jours.
- 30 derniers jours.
- 3 derniers mois.
- 12 derniers mois.
- Période personnalisée.

IMPORTANT :

Le chiffre d'affaires doit être calculé à partir des commandes effectivement livrées et dont le paiement en espèces a été confirmé.

Ne pas confondre les commandes passées avec les revenus réellement encaissés.

### 12.2 Gestion des produits

Créer un module complet permettant :

- D'ajouter un produit.
- De modifier un produit.
- De supprimer un produit.
- De publier un produit.
- De dépublier un produit.
- De gérer les images.
- De gérer les prix.
- De gérer les stocks.
- De gérer les promotions.
- De gérer les caractéristiques techniques.
- De mettre en avant un produit.

Prévoir une interface de création et modification ergonomique.

### 12.3 Gestion des catégories

Permettre :

- Création.
- Modification.
- Suppression.
- Gestion des images.
- Gestion des descriptions.
- Gestion du slug.
- Activation et désactivation.
- Réorganisation.

### 12.4 Gestion des commandes

Créer un tableau de bord des commandes avec :

- Numéro de commande.
- Client.
- Téléphone.
- Montant total.
- Date.
- Mode de paiement.
- Statut de paiement.
- Statut de livraison.

Permettre :

- Consulter une commande.
- Confirmer une commande.
- Modifier son statut.
- Confirmer l'encaissement.
- Annuler une commande.
- Ajouter des notes internes.
- Consulter l'historique.

Toute modification importante doit être enregistrée dans un journal d'activité.

### 12.5 Gestion des clients

Permettre :

- Consulter les clients.
- Rechercher un client.
- Consulter ses coordonnées.
- Consulter ses commandes.
- Consulter son historique d'achat.
- Désactiver un compte si nécessaire.

Ne jamais afficher les mots de passe des utilisateurs.

### 12.6 Gestion du CMS

Créer un véritable gestionnaire de contenu.

Le superadmin doit pouvoir administrer :

- Hero.
- Features.
- Categories.
- Testimonials.
- Newsletter.
- Footer.

Pour chaque section, prévoir :

- Création et modification des contenus.
- Suppression.
- Activation/désactivation.
- Gestion des images.
- Gestion des textes.
- Gestion des boutons.
- Gestion des liens.
- Réorganisation.
- Prévisualisation.
- Publication.

Les modifications effectuées dans le CMS doivent apparaître sur la boutique publique sans intervention dans le code.

Prévoir un système de brouillon et de publication.

### 12.7 Gestion des paramètres généraux

Créer un module Settings.

Le superadmin doit pouvoir modifier :

- Nom de la boutique.
- Logo.
- Favicon.
- Description.
- Coordonnées.
- Numéro de téléphone.
- Adresse e-mail.
- Adresse physique.
- Réseaux sociaux.
- Devise.
- Frais de livraison.
- Zones de livraison.
- Conditions générales.
- Politique de confidentialité.
- Paramètres SEO.

Prévoir la possibilité de définir des frais de livraison différents selon les zones.

### 12.8 Gestion de la newsletter

Afficher :

- Liste des abonnés.
- Adresse e-mail.
- Date d'inscription.
- Statut.
- Possibilité d'exporter les abonnés.
- Gestion des désinscriptions.

## 13. ARCHITECTURE DE LA BASE DE DONNÉES SUPABASE

Concevoir un schéma PostgreSQL propre, normalisé et évolutif.

Prévoir au minimum les tables suivantes :

### Utilisateurs

- profiles
- user_addresses

### Catalogue

- categories
- brands
- products
- product_images
- product_specifications
- product_variants si nécessaire.

### Commerce

- carts
- cart_items
- orders
- order_items
- order_status_history
- delivery_zones
- inventory_movements

### CMS

- site_settings
- homepage_sections
- hero_contents
- features
- testimonials
- newsletter_subscribers
- footer_links

### Administration

- admin_roles
- admin_permissions
- admin_activity_logs

Prévoir les relations, clés étrangères, index, contraintes d'intégrité et politiques de suppression appropriées.

Utiliser des UUID pour les identifiants.

Les montants financiers doivent être stockés dans des types numériques adaptés et ne jamais être calculés avec des nombres flottants imprécis.

Créer les migrations SQL nécessaires.

## 14. SÉCURITÉ

La sécurité est obligatoire.

Mettre en place :

- Supabase RLS.
- Contrôle d'accès basé sur les rôles (RBAC).
- Validation côté serveur.
- Protection des routes administratives.
- Protection contre les injections SQL.
- Protection contre les modifications non autorisées.
- Vérification des permissions.
- Contrôle des fichiers téléversés.
- Limitation des tentatives abusives.
- Journalisation des actions sensibles.

### Rôles

Prévoir au minimum :

- Customer.
- Admin.
- Superadmin.

Le superadmin possède tous les droits d'administration.

Un client ne peut jamais accéder aux interfaces administratives.

Un administrateur ne peut effectuer que les opérations autorisées par ses permissions.

Ne jamais se fier uniquement à la présence d'un bouton masqué ou d'une route protégée côté frontend.

Toutes les autorisations doivent être vérifiées côté serveur et dans les politiques RLS.

Le premier superadmin doit être créé par une procédure sécurisée de bootstrap, jamais par une inscription publique libre.

## 15. SEO ET MARKETING DIGITAL

La plateforme doit être conçue pour attirer du trafic organique et maximiser les conversions.

Implémenter :

- URLs propres.
- Métadonnées dynamiques.
- Balises Open Graph.
- Sitemap XML.
- Robots.txt.
- Données structurées Schema.org.
- SEO des catégories.
- SEO des produits.
- Images optimisées.
- Pages rapides.

Prévoir des fonctionnalités marketing :

- Produits en promotion.
- Nouveautés.
- Produits populaires.
- Produits recommandés.
- Mise en avant de certaines catégories.
- Codes promotionnels pour une évolution future.
- Newsletter.
- Témoignages clients.

Ne pas afficher de faux avis, de faux compteurs ou de fausses promotions.

## 16. ADAPTATION AU MARCHÉ IVOIRIEN

L'expérience doit être adaptée aux habitudes des consommateurs en Côte d'Ivoire.

Prendre en compte :

- Devise FCFA.
- Numéros de téléphone avec indicatif +225.
- Communes et quartiers.
- Livraison à domicile.
- Points de repère pour les adresses.
- Paiement en espèces.
- Navigation mobile prioritaire.
- Connexions Internet parfois instables.
- Images optimisées pour limiter la consommation de données.

Prévoir une expérience particulièrement fluide sur smartphone.

Le parcours de commande doit être simple et ne pas imposer la création d'un compte pour acheter.

## 17. PERFORMANCE ET QUALITÉ

Respecter les bonnes pratiques de développement :

- Composants réutilisables.
- Chargement différé des images.
- Optimisation des images avec Next.js.
- Pagination côté serveur.
- Requêtes Supabase optimisées.
- Gestion des états de chargement.
- Gestion des erreurs.
- Pages 404 et erreurs personnalisées.
- Skeleton loaders.
- Notifications toast.
- Empty states.
- Responsive design.
- Accessibilité.

Éviter les requêtes inutiles et les chargements massifs de données.

## 18. STRUCTURE ET ORGANISATION DU CODE

Organiser le projet avec une structure claire et modulaire.

Exemple :

src/
  app/
    (store)/
      page.tsx
      products/
      categories/
      cart/
      checkout/
      account/
    (auth)/
      login/
      register/
    superadmin/
      dashboard/
      products/
      categories/
      orders/
      customers/
      cms/
      newsletter/
      settings/
    api/
  components/
    ui/
    layout/
    store/
    admin/
    cms/
  hooks/
  lib/
    supabase/
    validations/
    utils/
  services/
  types/
  constants/

supabase/
  migrations/
  seed.sql

Adapter cette structure si nécessaire, tout en conservant une architecture cohérente.

## 19. LIVRABLES ATTENDUS

Produire :

1. Architecture technique complète.
2. Arborescence du projet.
3. Schéma de base de données.
4. Migrations SQL Supabase.
5. Configuration Supabase.
6. Système d'authentification.
7. Interface publique complète.
8. Interface Superadmin complète.
9. CMS dynamique.
10. Système de gestion des produits.
11. Système de panier.
12. Système de commandes.
13. Paiement en espèces à la livraison.
14. Dashboard avec graphiques Recharts.
15. Animations Framer Motion.
16. Système de sécurité RLS.
17. Données de démonstration réalistes.
18. Documentation d'installation.
19. Fichier .env.example.
20. Instructions de déploiement.

## 20. MÉTHODOLOGIE DE DÉVELOPPEMENT

Ne développe pas toute l'application dans un seul fichier.

Travaille progressivement par phases.

### Phase 1 — Architecture et conception

- Définir l'architecture.
- Concevoir la base de données.
- Définir les relations.
- Définir les rôles et permissions.
- Définir les composants principaux.
- Définir le design system.

### Phase 2 — Interface publique

- Header.
- Hero.
- Features.
- Categories.
- Testimonials.
- Newsletter.
- Footer.
- Catalogue.
- Fiche produit.
- Panier.
- Checkout.

### Phase 3 — Backend Supabase

- Configuration.
- Authentification.
- Tables.
- Relations.
- RLS.
- Storage.
- Services.
- Gestion des commandes.

### Phase 4 — Superadmin

- Dashboard.
- Produits.
- Catégories.
- Commandes.
- Clients.
- CMS.
- Newsletter.
- Paramètres.

### Phase 5 — Sécurité et optimisation

- Vérifications des permissions.
- Tests des fonctionnalités.
- Optimisation des performances.
- Tests responsive.
- Tests du parcours d'achat.
- Tests de sécurité.

### Phase 6 — Déploiement

- Configuration de production.
- Variables d'environnement.
- Déploiement.
- Documentation.
- Vérifications finales.

## 21. RÈGLES DE DÉVELOPPEMENT NON NÉGOCIABLES

- Ne jamais utiliser de fausses données statiques pour simuler des fonctionnalités censées être connectées à Supabase en production.
- Les données affichées doivent provenir de la base de données.
- Ne pas créer de boutons purement décoratifs.
- Chaque formulaire doit fonctionner.
- Chaque action administrative doit avoir un véritable effet.
- Chaque section du CMS doit être reliée à la page publique.
- Ne jamais laisser une fonctionnalité essentielle inachevée.
- Ne jamais exposer de secrets.
- Ne pas inventer des résultats commerciaux.
- Ne pas sacrifier la sécurité au profit de la rapidité de développement.
- Utiliser TypeScript avec des types explicites.
- Gérer les erreurs et les états de chargement.
- Écrire un code lisible, maintenable et documenté.

À chaque phase, présenter les fichiers créés, les fonctionnalités réalisées et les étapes de configuration nécessaires.

Ne passe pas à une phase suivante en laissant des erreurs critiques dans la précédente.

## 22. CRITÈRES DE VALIDATION FINALE

Le projet sera considéré comme fonctionnel lorsque :

- Un visiteur pourra consulter le catalogue.
- Un visiteur pourra rechercher et filtrer les produits.
- Un visiteur pourra ajouter des produits au panier.
- Un client pourra passer une commande sans paiement en ligne.
- Une commande sera réellement enregistrée dans Supabase.
- Le superadmin pourra consulter cette commande.
- Le superadmin pourra modifier son statut.
- Le paiement pourra être confirmé après encaissement.
- Le stock sera correctement mis à jour.
- Le superadmin pourra gérer les produits.
- Le superadmin pourra gérer les catégories.
- Le superadmin pourra administrer les cinq sections de la page d'accueil.
- Les changements du CMS seront visibles sur le site public.
- Les graphiques du dashboard afficheront des données réelles.
- Les rôles et permissions seront correctement sécurisés.
- La plateforme fonctionnera sur ordinateur, tablette et smartphone.

OBJECTIF FINAL :

Livrer une plateforme e-commerce premium, moderne, animée, sécurisée et entièrement fonctionnelle, spécialisée dans la vente de matériel informatique et d'accessoires en Côte d'Ivoire.

Le résultat doit avoir la qualité d'une véritable plateforme commerciale professionnelle, et non celle d'un simple projet étudiant ou d'une maquette générée automatiquement.

Commence par la Phase 1 : architecture technique, conception de la base de données, organisation du projet et définition du design system.

Présente d'abord les décisions techniques importantes et leurs justifications avant de commencer à générer les fichiers du projet.
