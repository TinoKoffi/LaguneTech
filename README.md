# Lagune Tech — Plateforme E-Commerce de Matériel Informatique (Côte d’Ivoire)

Application e-commerce complète dédiée à la vente de matériel informatique, composants PC et équipements réseau en Côte d’Ivoire.

- **Devise unique** : Franc CFA (`FCFA`, stocké en entiers sans flottants).
- **Paiement** : **Espèces à la livraison uniquement (Cash on Delivery)** — aucun paiement en ligne intégré.
- **Langue** : Français.
- **Cahier des charges** : Voir [`ROADMAP.md`](./ROADMAP.md).

## Architecture

- **Boutique publique** : Accueil (5 sections administrables via CMS : Hero, Features, Categories, Testimonials, Newsletter + Footer), Catalogue filtrable/triable/paginé, Fiche produit avec caractéristiques techniques structurées, Catégories, Panier persistant, Tunnel de commande adapté à la Côte d’Ivoire (`+225`, communes/quartiers, point de repère), Confirmation, Suivi de commande, Espace client (profil, adresses, commandes, favoris), À propos, Contact, FAQ, CGV et Confidentialité.
- **Superadmin (`/superadmin`)** : Dashboard analytique (12 KPIs dont chiffre d’affaires encaissé strictement séparé des commandes en attente + 6 graphiques Recharts + filtres de période), CRUD Produits, CRUD Catégories, Gestion des Commandes (statuts + confirmation manuelle d’encaissement + restauration automatique du stock en cas d’annulation), Gestion des Clients, CMS Accueil en direct (brouillon/publication, ordre et visibilité, modération des avis), Newsletter (export CSV), Paramètres généraux & Zones de livraison FCFA, Journal d’activité.
- **Persistance locale** : Les données sont persistées dans `localStorage` via `src/services/storeRepository.ts` afin de permettre une utilisation immédiate et complète sans base cloud externe.
- **Schéma PostgreSQL / Supabase prêt à l’emploi** : Voir [`supabase/migrations/001_schema.sql`](./supabase/migrations/001_schema.sql) (tables normalisées UUID, montants `BIGINT`, politiques Row Level Security RBAC `customer` / `admin` / `superadmin`) et [`.env.example`](./.env.example).

## Installation & Démarrage

```bash
npm install
npm run dev
```

## Déploiement avec Supabase (Production)

1. Créez un projet Supabase PostgreSQL.
2. Exécutez `supabase/migrations/001_schema.sql` dans l’éditeur SQL Supabase.
3. Renseignez les variables de `.env.example` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`).
4. Créez le premier compte `superadmin` directement via script sécurisé ou SQL (jamais via l’inscription publique).
5. Remplacez les méthodes de `src/services/storeRepository.ts` par vos requêtes Supabase / routes serveur sécurisées.
