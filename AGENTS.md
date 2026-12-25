# ParcourTime — consignes de projet

ParcourTime est un calendrier indépendant pour suivre les phases et échéances Parcoursup. Il n’est affilié ni à Parcoursup ni au ministère de l’Enseignement supérieur.

## Produit et invariants

- Conserver le DSFR et VueDsfr : ce sont des choix d’identité et d’accessibilité du service; Wissem UI ne les remplace pas automatiquement.
- Les campagnes sont versionnées dans `app/data/parcoursup/campaigns.json`. Suivre [`docs/update-campaign.md`](docs/update-campaign.md) pour les mises à jour annuelles.
- Les dates d’une campagne future restent des estimations jusqu’à publication officielle; les signaler comme telles et ne pas les présenter comme certaines.
- L’image de partage `public/og.png` est générée par `bun run images:og` à partir de la campagne la plus récente ; la relancer à chaque mise à jour de `campaigns.json`. Pas de logo ni de visuel Parcoursup dessus.
- Toutes les pages sont servies sans Vue (règle `noScripts`), y compris `app/error.vue`, qui n’a aucun script : la politique de sécurité refuse ceux de Nuxt et la page restait blanche. Nuxt rend le calendrier à la compilation avec toutes les campagnes, puis `light/main.ts` affiche la campagne demandée et met à jour compte à rebours, états et progression. Ce qui dépend de l’heure se calcule dans `app/utils/view.ts`, commun aux deux. Un composant ne peut donc ni écouter un événement ni changer après le rendu.
- `modules/dsfr.ts` ne garde que les règles DSFR dont les classes sont écrites dans `app/**/*.vue`. Une classe composée à l’exécution s’ajoute à sa liste.
- Une seule famille de police, `Marianne`, déclarée dans `app/assets/css/main.css` (400 et 700) ; `modules/dsfr.ts` retire celles du DSFR, plus lourdes. Le gras se demande par `font-weight`, jamais par un autre nom de famille.
- `bun run test:e2e` ouvre la version compilée dans Chromium (`e2e/`), à des dates choisies ; hors CI, `CHROMIUM_PATH` désigne le navigateur.
- Le premier écran, sur un téléphone de 360 × 640 comme sur un portable, montre la prochaine échéance et son compte à rebours (`e2e/page.e2e.ts`) : ne rien ajouter au-dessus sans le vérifier.
- Une heure affichée dit toujours « heure de Paris » (`statesHour`) ; `light/main.ts` la donne aussi à l’heure du visiteur quand elle diffère.
- Quand le script ne prend pas la main, l’avis `data-pt-outdated` paraît au bout de cinq secondes et donne le jour de l’état affiché.
- L’interface vise une utilisation mobile, au clavier et en français. Préserver les liens partageables, le choix de campagne et la navigation chronologique.
- Versions : SemVer, CHANGELOG tenu à chaque PR (section `Unreleased`), montée par `bun run release <x.y.z>`. Woodpecker valide push et PR ; le tag `vX.Y.Z` publie l’image GHCR et déclenche le webhook Dokploy.
- Cloudflare : `cloudflare/build.mjs` démarre la version compilée, demande chaque page et l’écrit en fichier avec ses en-têtes (`_headers`) ; `cloudflare/compare.mjs` refuse toute différence avec le serveur, et `WSM_TARGET=cloudflare bun run test:e2e` rejoue les essais sur le simulateur (d’abord `bun install` dans `cloudflare/`). Une page, une redirection ou une réponse du serveur nouvelle se déclare dans `cloudflare/sites.mjs` ou s’écrit dans `cloudflare/worker.ts`. `main` envoie une version à Cloudflare sans la publier ; le tag publie cette version (`cloudflare/deliver.mjs`). Le simulateur ne tourne pas sous Alpine : ces étapes ont une image Ubuntu.
- L’image est construite une seule fois, sur `main`, sous `sha-<commit>`. Le tag ne recompile rien : `promote-image.mjs` donne à cette image la version et `latest`, puis la pipeline attend que `/health` annonce cette version. Ne taguer qu’une fois la pipeline de `main` terminée.

## Stack et commandes

- Nuxt 4, Vue 3, TypeScript, Bun 1.5.x, Biome 2, Vitest et DSFR. Installer avec `bun install --frozen-lockfile`.
- `bun run check` exécute lint, tests, typecheck et build. TypeScript 7 : le typecheck passe par Golar avec Node (`node ./node_modules/nuxt/bin/nuxt.mjs typecheck --checker=golar`), `vue-tsc` ne fonctionne plus ; la CI installe `nodejs`. Utiliser les scripts existants plutôt que d’inventer une commande parallèle.
- Respecter les conventions communes de Wissem's Industries, notamment Alpine/Bun dans CI et les consignes de secrets.
- Mettre à jour ce fichier automatiquement pour toute règle durable propre à ParcourTime; reporter les règles partagées au dépôt central.
