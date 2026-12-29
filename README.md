# Portail sport

Un carnet personnel, au crayon : repas et macros, eau, séances de sport avec minuteurs et vidéos, et un assistant Claude qui propose sans jamais rien appliquer sans un appui.

React 19, Vite, Tailwind 4, Motion et Rough.js pour l'interface. Quatre fonctions Vercel, et un fichier JSON privé dans Vercel Blob pour les données.

## Lancer

```sh
npm install
npm run build
npx vercel dev
```

Variables d'environnement, à créer soi-même et à ne jamais mettre dans le dépôt :

| Nom | Rôle |
| --- | --- |
| `ANTHROPIC_API_KEY` | appels à Claude, côté serveur seulement |
| `REPAS_MDP` | mot de passe du site |
| `BLOB_READ_WRITE_TOKEN` | ajoutée par Vercel avec le stockage Blob |
| `HELLO_KETTA` | facultative, la police manuscrite en base64 |

## Les polices ne sont pas dans ce dépôt

Leur licence n'autorise pas forcément à les redistribuer. `police.mjs` les prépare avant la construction :

- **General Sans** est téléchargée chez Fontshare, son éditeur.
- **Hello Ketta** (gratuite pour un usage non commercial) est lue dans `HELLO_KETTA` ou dans un dossier local `police/`.

Si l'une manque, la construction réussit quand même avec une police de secours.

## Organisation

- `src/` : l'interface. `Repas.tsx`, `Seance.tsx` et `Questions.tsx` sont les trois pages.
- `api/` : les fonctions (`etat` pour les données, `assistant`, `idees` et `bilan` pour Claude).
- `serveur/` : mot de passe, stockage, appels à Claude, programme de départ.
- `partage/ops.js` : les opérations sur les données, les mêmes dans le navigateur et sur le serveur. Elles peuvent être rejouées sans risque, ce qui permet de noter hors ligne.
