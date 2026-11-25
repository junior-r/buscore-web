# Intentionally empty

Next.js treats a root `pages/` folder as the Pages Router. Keeping this folder (empty, Pages Router
unused) makes Next.js ignore `src/pages`, which is the Feature-Sliced Design **pages layer**.
Routes live in the root `app/` folder (thin files that re-export from `src/pages/*`).
