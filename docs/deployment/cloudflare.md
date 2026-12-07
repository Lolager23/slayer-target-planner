# Cloudflare browser deployment

The browser app and portable Windows app use the same calculation code. Hosting publishes only browser assets; Windows downloads and release notes stay in [GitHub Releases](https://github.com/Lolager23/slayer-target-planner/releases). A web deployment does not replace the Desktop installation or its character data.

## Build the public site

Run the normal build, affected tests and type checking. Review and commit the changes, including generated `dist` files, then run:

```text
npm run build:web
```

The command requires a clean checkout so the source link identifies the exact reviewed code. It prepares `.desktop-build/cloudflare/site/` from an explicit allowlist of browser files and licences, rejects links/unexpected output and checks the 25 MiB asset limit. It writes an audit manifest beside the site, outside the public upload. Never upload the project root, `.desktop-build/` itself, character data, RuneLite exports or credentials.

The public `source.html` page links the exact corresponding Git source and bundled dependency source. Push that commit before deploying. Cloudflare applies `_headers` to keep the existing blob-worker CSP, disallow framing and restrict browser permissions. Keep Pages' default ETag/revalidation, compression and CDN caching; assets have stable filenames and must not receive long immutable browser-cache lifetimes.

## Automatic deployment from GitHub

Production: **https://slayer-target-planner-web.pages.dev/**. Project: `slayer-target-planner-web`, connected to `Lolager23/slayer-target-planner`.

In Cloudflare **Workers & Pages → Create → Pages**, choose **Import an existing Git repository**. Install Cloudflare Workers and Pages for **only `Lolager23/slayer-target-planner`**, then select that repository. Use the free `pages.dev` address; no paid plan, custom domain, database or Functions are needed.

Configure the Git-connected project as follows:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Root directory | Repository root (leave blank) |
| Build command | `npm run build:web` |
| Build output directory | `.desktop-build/cloudflare/site` |
| Environment variable | `NODE_VERSION=24.22.3` |
| Environment variable | `ELECTRON_SKIP_BINARY_DOWNLOAD=1` |

Keep build dependencies enabled: esbuild and TypeScript are development dependencies. Electron's binary download is unnecessary for the web build. Do not add credentials to the repository or public output.

Every push to `main` automatically builds and publishes production. Other branches may receive preview deployments; those have separate browser storage. Review Cloudflare's deployment status and source commit before treating a push as published. Browser users receive the current assets on reload; Windows users continue to download stable packages from GitHub Releases and use the native updater.

A Direct Upload project cannot be converted to Git integration. The earlier unused `slayer-target-planner` Direct Upload project is separate; create a new Git-connected project rather than repeatedly uploading ZIP files or deleting an existing project to reuse its name.

## Verify the deployed site

Check the HTTPS production address, first-launch choices, manual file import/review, character persistence after reload, planner worker results, creature-guide gear calculations, Settings and the Windows/source links. Confirm JS/CSS/image MIME types and CSP headers, absence of runtime errors, and a genuine 404 for missing/private paths. Test only synthetic characters; browser imports must not create an upload request.

The browser saves characters and calculation caches for that site's origin. Windows data and other browsers are separate; use the sidebar Export/Import controls to move characters. Private browsing or clearing site data can remove them. RuneLite exports require choosing a folder/files; automatic discovery and the executable updater remain Windows features. Public hiscores may be blocked by RuneScape's browser CORS policy; imports and manual entry still work.

The web app calculates offline after its assets have loaded, but no service worker guarantees a fresh offline launch. Browser updates arrive on reload. Do not add sign-in, cloud sync, analytics, server-side calculations or billable services as part of a static redeploy.

Official references: [Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/), [Build image and environment](https://developers.cloudflare.com/pages/configuration/build-image/), [Direct Upload limitations](https://developers.cloudflare.com/pages/get-started/direct-upload/), [Headers](https://developers.cloudflare.com/pages/configuration/headers/), [Serving and caching](https://developers.cloudflare.com/pages/configuration/serving-pages/), [Limits](https://developers.cloudflare.com/pages/platform/limits/).
