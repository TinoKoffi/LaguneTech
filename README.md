# Lagune Tech

Démonstration e-commerce de matériel informatique en Côte d’Ivoire. L’application React/Vite utilise actuellement `localStorage` pour le catalogue, les comptes, les commandes, le stock et l’administration. **Elle ne doit pas être utilisée en production dans cet état** : les données ne sont pas partagées et la session superadmin de démonstration n’est pas sécurisée.

## Démarrage

```bash
npm ci
npm run dev
```

`npm run lint` vérifie TypeScript et `npm run build` construit l’application. La CLI Supabase est installée localement et disponible via `npx supabase`.

## État de Supabase

Le projet Supabase `rcfbeomzwragpziqnzxm` existe déjà. La migration `supabase/migrations/20261220160639_catalog_foundation.sql` a été appliquée sur sa base : catégories, marques, produits, images, caractéristiques et zones de livraison. La RLS est activée et seuls les accès publics en lecture sont prévus ; les écritures client ne sont pas autorisées.

Le client `src/lib/supabase/client.ts` est configuré à partir des variables ci-dessous, mais **les écrans et opérations métier utilisent encore le dépôt local**, pas Supabase. La base n’est pas initialisée avec les produits de démonstration. La création des comptes, commandes, paiement à la livraison, stock, suivi, CMS et administration côté serveur reste à réaliser et à tester avant mise en production.

Copier `.env.example` vers `.env.local`, puis renseigner la clé **publishable** du projet dans `VITE_SUPABASE_ANON_KEY`. Ne jamais exposer la clé secrète ou `service_role` dans une variable `VITE_`, le dépôt ou le navigateur. Le fichier `.env.local` est ignoré par Git et doit être configuré dans chaque environnement de déploiement.

Pour lier la CLI, l’utilisateur doit s’authentifier dans son propre terminal (`npx supabase login`), puis lancer `npx supabase link --project-ref rcfbeomzwragpziqnzxm`. Ne pas communiquer de jeton dans une conversation. Les migrations distantes ont été appliquées ici via le connecteur Supabase, indépendamment de la liaison CLI.

Le schéma historique `supabase/reference/001_schema.sql` est conservé comme référence uniquement : il n’est **pas** une migration prête pour la production. Le seed historique dépend de tables qui ne sont pas encore migrées et son exécution automatique est désactivée. Ne pas l’exécuter sans l’adapter et le vérifier.

## Étapes restantes indispensables

- Concevoir les migrations sécurisées pour Auth, profils, adresses, commandes, stocks, CMS et administration, avec RLS et tests des droits.
- Remplacer les opérations `localStorage` par des requêtes Supabase et des opérations serveur transactionnelles ; recalculer prix et stock côté serveur.
- Supprimer l’accès administrateur de démonstration en production, créer un premier administrateur de manière sécurisée et tester les parcours complets.
- Configurer les redirections Auth et les données réelles, puis tester les migrations et la sauvegarde/restauration avant déploiement.
