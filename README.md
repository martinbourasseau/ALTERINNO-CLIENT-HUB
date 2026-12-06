# Alterinno Client Hub

Espace privé des clients d'Alterinno : dossiers, documents, parcours d'accompagnement, plan d'action, rendez-vous et échanges avec le consultant.

> **Prototype de démonstration.** Les données sont fictives et stockées dans le navigateur (localStorage). Aucune authentification réelle, aucun envoi d'e-mail, aucun fichier transmis à un serveur.

Projet indépendant d'ALTERINNO AI HUB (dépôt et déploiement séparés).

## Lancer

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

Une seule adresse pour tous ; après connexion, chaque rôle est aiguillé vers son interface.

| Profil de démo | Rôle | Interface | Périmètre |
|---|---|---|---|
| Lucie | `super_admin` | `/admin` | Toutes les entreprises, utilisateurs, consultants, historique |
| Claire Morel | `consultant` | `/consultant` | Atelier Ravel, Coopérative Ondine (pas Maison Lisière) |
| Sophie Lemaire | `client_admin` | `/espace` | Atelier Ravel + gestion de son équipe |
| Marc Delorme | `client_member` | `/espace` | Atelier Ravel, sans gestion d'équipe ni suppression |

Google, Apple et e-mail ouvrent le profil choisi. Le menu de l'avatar permet de **changer de profil** et de **réinitialiser la démo**.

```bash
npm test   # tests d'isolation entre entreprises et entre rôles
```

Le schéma cible de production (tables, RLS, politiques Storage) est dans `supabase/migrations/0001_multi_roles.sql` — non appliqué dans la démo.

## Stack

Next.js 16 (App Router, Turbopack) · TypeScript · Tailwind CSS 4 · Framer Motion · Lucide · Zustand · Archivo & Manrope (auto-hébergées via Fontsource).

## Structure

```
app/
  connexion/            écran de connexion (Google / Apple / e-mail simulés)
  admin/…               interface administrateur (super_admin)
  espace/…              espace client (client_admin, client_member)
  consultant/…          espace consultant (entreprises attribuées)
proxy.ts                protection des routes privées (rôle client / consultant)
components/
  shell/                sidebar, header, recherche ⌘K, notifications, barre d'état
  files/                explorateur, dépôt, aperçus
  views/                écrans (partagés entre client et consultant)
  ui.tsx                primitives (boutons, champs, modales, toasts…)
lib/
  types.ts              modèle de données (contrat pour le futur backend)
  seed.ts               données fictives des deux clients
  store.ts              magasin local ; chaque mutation cible un workspaceId
  permissions.ts        règles d'accès centralisées
  auth.ts               interface AuthProvider + DemoAuthProvider
  files.ts              validation des fichiers (type, MIME, taille, quota)
```

## Sécurité et confidentialité — état actuel et cible

| Sujet | Prototype | Production (à faire) |
|---|---|---|
| Authentification | Compte de démo, cookie non signé `ach_session` | Auth.js / OIDC (Google, Apple), cookie httpOnly signé, MFA |
| Routes privées | `proxy.ts` + garde côté client | Vérification de session signée dans `proxy.ts` et dans chaque route API |
| Séparation des espaces | Filtrage par `workspaceId` (`lib/permissions.ts`) | Contrôle côté serveur + Row Level Security en base |
| Rôles | client / consultant, consultant limité à ses espaces | Idem, appliqué par l'API |
| Documents | Métadonnées locales, aperçus simulés | Stockage objet privé chiffré, URL signées à durée courte |
| Validation des fichiers | Extension, MIME, taille, quota (navigateur) | Revalidation serveur par signature binaire, antivirus |
| Journal | Fil d'activité local | Journal d'audit immuable |

Points de branchement : remplacer `DemoAuthProvider` (`lib/auth.ts`) et les actions de `lib/store.ts` par des appels API qui respectent les mêmes types (`lib/types.ts`).
