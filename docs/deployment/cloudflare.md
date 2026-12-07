# Cloudflare browser deployment

The browser app and portable Windows app use the same calculation code. Hosting publishes only browser assets; Windows downloads and release notes stay in [GitHub Releases](https://github.com/Lolager23/slayer-target-planner/releases). A web deployment does not replace the Desktop installation or its character data.

## Build a public upload

Run the normal build, affected tests and type checking. Review and commit the changes, including generated `dist` files, then run:

```text
npm run build:web
```

The command requires a clean checkout so the source link identifies the exact reviewed code. It prepares `.desktop-build/cloudflare/site/` from an explicit allowlist of browser files and licences, rejects links/unexpected output and checks the 25 MiB asset limit. It writes an audit manifest beside the site, outside the public upload. Never upload the project root, `.desktop-build/` itself, character data, RuneLite exports or credentials.

The public `source.html` page links the exact corresponding Git source and bundled dependency source. Push that commit before deploying. Cloudflare applies `_headers` to keep the existing blob-worker CSP, disallow framing and restrict browser permissions. Keep Pages' default ETag/revalidation, compression and CDN caching; assets have stable filenames and must not receive long immutable browser-cache lifetimes.

## Publish on the free address

In Cloudflare **Workers & Pages**, create a **Pages** project with **Direct Upload**. Use `slayer-target-planner` if available, with the free `pages.dev` address. Upload the contents of the prepared `site` folder, with `index.html` at the archive root. Do not select a paid plan, custom domain, database or Functions.

For a ZIP upload on Windows:

```powershell
Compress-Archive -Path '.desktop-build/cloudflare/site/*' -DestinationPath '.desktop-build/cloudflare/site.zip' -Force
```

For later CLI deployments, authenticate the official Wrangler CLI, then use:

```text
npx wrangler pages deploy .desktop-build/cloudflare/site --project-name slayer-target-planner --branch main
```

Use the actual project name if Cloudflare assigned a different one. Direct Upload keeps publishing deliberate; pushing a small Git change alone does not publish it. Cloudflare recommends Workers Static Assets for new CLI projects, but Pages Direct Upload remains a supported static deployment method. Neither requires an application server here.

## Verify the deployed site

Check the HTTPS production address, first-launch choices, manual file import/review, character persistence after reload, planner worker results, creature-guide gear calculations, Settings and the Windows/source links. Confirm JS/CSS/image MIME types and CSP headers, absence of runtime errors, and a genuine 404 for missing/private paths. Test only synthetic characters; browser imports must not create an upload request.

The browser saves characters and calculation caches for that site's origin. Windows data and other browsers are separate; use the sidebar Export/Import controls to move characters. Private browsing or clearing site data can remove them. RuneLite exports require choosing a folder/files; automatic discovery and the executable updater remain Windows features. Public hiscores may be blocked by RuneScape's browser CORS policy; imports and manual entry still work.

The web app calculates offline after its assets have loaded, but no service worker guarantees a fresh offline launch. Browser updates arrive on reload. Do not add sign-in, cloud sync, analytics, server-side calculations or billable services as part of a static redeploy.

Official references: [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/), [Headers](https://developers.cloudflare.com/pages/configuration/headers/), [Serving and caching](https://developers.cloudflare.com/pages/configuration/serving-pages/), [Limits](https://developers.cloudflare.com/pages/platform/limits/).
