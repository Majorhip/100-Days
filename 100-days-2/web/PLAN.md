# Plan: a web page for 100 Days 2 (24 December 2026)

**Goal:** a page on Cloudflare with a Play button that starts the game. The PC file stays as it is.

**What decides the design**

- Cloudflare takes at most **25 MiB (26.2 MB) in one file**, on Workers and on Pages, free or paid. The game is 24.0 MB now (the museum version) and growing.
- The free plan charges nothing for plain files (no Worker code runs here) and takes 20,000 files.
- Cloudflare says to use **Workers static assets** for new sites, so that is what `wrangler.jsonc` is set up for. The same folder
  can also be dropped onto Cloudflare Pages in the browser, with nothing to install.

**How it works**

1. `build.mjs` starts from the finished PC file (`release/100-Days-2.html`), so the web gets exactly the game that was tested.
2. It takes the big models and pictures out of that file (17 MB in about 55 files) and leaves the code (1.6 MB). No file is near the limit,
   and the game can grow a lot: a pretend 56 MB game was built this way too.
3. `play/` fetches the pieces, shows how far it has got, puts the same script back together and runs it. The game cannot tell the difference,
   so `game/` needs no changes. The build does the same join itself and stops if one letter differs.
4. Each piece is named after its contents, so browsers keep it for good. After an update, players only fetch what changed.
5. "Made for (a name)" is taken out of the web copy, on the title and in the credits. The build then looks through every file for names,
   email addresses and folders on the PC, and stops if it finds one.
6. The front page: a big Play button, pictures, the main keys, one line on moving a save, and the credits from `game/src/ui/about.js`.

**Not in it:** multiplayer, accounts, counting visitors, anything from another website.

**Before it goes online:** Simon says who may open it and at which address, and does everything with the Cloudflare account.
