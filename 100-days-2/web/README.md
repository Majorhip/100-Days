# The web page for 100 Days 2

A page with a Play button that runs the game in the browser, made for Cloudflare. **It is not online.** It goes online only when Simon
says so. How it works and why: `PLAN.md`.

## Build it

Make the game first (`npm run ship` in `../game`). Then, in this folder:

```
node build.mjs          builds dist/ from ../release/100-Days-2.html (read only, never changed)
node tools/check.mjs    plays the site in a test Chrome, computer and phone sizes; pictures go to shots/
node tools/serve.mjs    shows it on this PC at http://localhost:8102
```

Nothing needs installing: the packages come from game 1's `node_modules`. To build from another copy of the game:
`node build.mjs path/to/100-Days-2.html`. Only `dist/` goes online. It is not in Git.

The build stops if a file is near Cloudflare's limit, if the pieces do not go back into exactly the same game, or if a name, an email
address or a private file is in there.

## Put it online

The account, signing in, the terms and any password or token are Simon's to do. There are two ways. Pick one and stay with it.

**A. In the browser, nothing to install (Cloudflare Pages)**
1. In the Cloudflare dashboard: Workers & Pages > Create application > Get started > drag and drop your files.
2. Give the project a name. The address is `name.pages.dev`.
3. Drop in the `dist` folder.

**B. With Wrangler, Cloudflare's own tool (Workers, which Cloudflare suggests for new sites)**
1. Wrangler is a download from npm: ask Simon first.
2. Set `name` in `wrangler.jsonc`. The address is `name.<account>.workers.dev`, and Simon picks the `<account>` part once.
3. In this folder: `npx wrangler deploy`. It opens a page to sign in.

## Only for the family

Cloudflare Access asks for an email address and lets in only the ones on the list. It is free for up to 50 people. Setting it up asks for
payment details even on the free plan, which does not charge.

- **B, Workers (easier):** Workers & Pages > the Worker > Access > Protect this Worker behind Access > All traffic > Apply. Then edit that
  application in Zero Trust, so its policy allows only the family's email addresses.
- **A, Pages:** the project > Settings > Enable access policy covers only previews. Follow "Enable Access on your `*.pages.dev` domain" on
  https://developers.cloudflare.com/pages/platform/known-issues/ to cover the real address.

Do this before giving anyone the address, and check it in a private window. Without Access, anyone with the link can play. The site asks
search engines not to list it (`noindex`), but that is not a lock.

## Update it

Ship the game, `node build.mjs`, `node tools/check.mjs`, then put `dist` online the same way as before. Players get the new game the next
time they open the page, and fetch only the pieces that changed.

**Saves stay as long as the address stays.** A browser keeps saves per address, under `days100two_v1`. If the address changes, every save
has to be moved with Export save and Load a save file, the same way as from the PC file. An iPhone or iPad may delete a site's saves
after 7 days without a visit, so export now and then.

## Cloudflare's limits (their documentation, read on 24 December 2026)

| | Free plan |
|---|---|
| One file | 25 MiB (26.2 MB), and the same on paid plans |
| Files | 20,000; 1,000 when dropped in the browser |
| Plain files served | free, no limit on requests |

https://developers.cloudflare.com/workers/platform/limits/ ·
https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ ·
https://developers.cloudflare.com/pages/get-started/direct-upload/

## The files

| | |
|---|---|
| `build.mjs` | builds `dist/` |
| `site/index.html`, `style.css` | the front page (the credits come from `../game/src/ui/about.js`) |
| `site/play.js`, `play.css` | fetches the pieces and starts the game |
| `site/_headers` | tells browsers to keep the pieces, and search engines to stay away |
| `tools/pictures.mjs` | takes the front page's pictures in the built game |
