# ASTT ST PERE COMPO

Application React + Vite connectée à Supabase.

## Configuration locale
1. Copier `.env.example` vers `.env.local`.
2. Garder l'URL Supabase et remplacer la valeur de `VITE_SUPABASE_ANON_KEY` par la clé Publishable.
3. Installer Node.js (version LTS), puis dans ce dossier lancer `npm install` et `npm run dev`.

## Déploiement Vercel
Importer le dépôt GitHub dans Vercel, puis ajouter ces variables dans Settings > Environment Variables :
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Puis redéployer.

La clé Publishable est prévue pour être utilisée dans le navigateur. Ne jamais mettre une clé `service_role` ou `secret` dans cette application.
