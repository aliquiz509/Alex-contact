# ALEX CONTACT

La page d'accueil affiche directement le formulaire. Le logo fourni est intégré tel quel dans `logo.png`. Les fichiers du site sont directement dans ce dossier; `api/` est conservé car Vercel exige ce dossier pour ses Serverless Functions.

## Firebase Web
La configuration Web fournie est dans `firebase-config.js`. Elle est publique par conception. Les opérations privées utilisent Firebase Admin côté API avec `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` et `FIREBASE_PRIVATE_KEY` dans Vercel. Ne publiez jamais la clé privée Admin.

## Vercel
Définir le Root Directory sur `ALEX-CONTACT/Alex` (chemin relatif à la racine du dépôt). L'API doit être accessible sous `/api`. Variables nécessaires : `ADMIN_ID`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` et `FIREBASE_PRIVATE_KEY`. Définir aussi `APP_ORIGIN` avec l’origine exacte du site en production (recommandé).

Le nom généré et exporté conserve les marqueurs demandés : `Nom 🔥AV1` suivi du symbole de catégorie (Femme 👧, Homme 👦, Lesbienne 🏳️‍🌈). Les emojis ne sont pas ajoutés comme décorations dans l'interface.
