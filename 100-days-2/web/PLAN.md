# Plan: a web page for 100 Days of Fishing (24 December 2026)

(Simon named the game on 24 December 2026. It was called 100 Days 2, and its folder still is.)

**Goal:** a page on Cloudflare with a Play button that starts the game. The PC file stays as it is.

**What decides the design**

- Cloudflare takes at most **25 MiB (26.2 MB) in one file**, on Workers and on Pages, free or paid. The game is 24.0 MB now (the museum version) and growing.
- The free plan charges nothing for plain files (no Worker code runs here) and takes 20,000 files.
- Cloudflare says to use **Workers static assets** for new sites.
- Only family and friends may open it, fewer than 50 people (Simon, 24 December 2026). Workers has the simpler lock: one setting covers
  every address the site gets. On Pages it takes two, and the first covers only previews.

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

**The lock** (Cloudflare Access, free for 50 people)

1. An empty page goes up first, because there has to be something to lock. Then the lock, then the game.
2. `tools/golive.mjs` is the only way the game goes up. It visits the address without signing in, sends nothing if that works, looks again
   afterwards, and puts the empty page back if anything is open.
3. There are no preview addresses (`preview_urls` is off), and the lock covers them as well.
4. The list of email addresses is only ever in Cloudflare. No file here may hold one.
5. The pieces are marked `private`, so a shared cache on the way (a school's, say) may not keep them.

**Not in it:** multiplayer, accounts of our own, counting visitors, anything from another website.

**Before it goes online:** Simon picks the account's part of the address, does everything with the Cloudflare account, and says yes.
Still open: nobody from the First Nations peoples named in the museum and the credits has checked the wording.
