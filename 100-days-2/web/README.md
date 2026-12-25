# The web page for 100 Days of Fishing

A page with a Play button that runs the game in the browser, made for Cloudflare. (The game was called 100 Days 2, so its folder and file
still are.) **It went online on 25 December 2026**, behind a lock. Each new upload needs Simon's yes. The lock lets in only family and friends, fewer than 50
people, each signing in with an email address on Simon's list. How it works and why: `PLAN.md`.

**Never put an email address, a password or a token in these files.** Simon types the list into Cloudflare.

## Going online the first time: what Simon does

The game goes up last, after the lock is on. Until step 6 there is only an empty page at the address.

1. **Make a free Cloudflare account** at https://dash.cloudflare.com/sign-up
2. **Turn on Zero Trust** (in the menu on the left) and pick the **Free** plan, for up to 50 people. It asks for payment details, but
   Cloudflare says the free plan is not charged. Everybody sees the team name when they sign in, so leave your surname out of it.
3. **Let people sign in with a code by email:** Zero Trust > Integrations > Identity providers > Add new identity provider > **One-time PIN**.
4. **Put the empty page up:** run `node tools/golive.mjs empty` in this folder. A Cloudflare page opens: sign in and allow Wrangler. It may
   ask for a name for your account. That is part of the address, so leave your surname out of it too.
   The address is `https://100-days-of-fishing.100-days-of-fishing.workers.dev` (Simon chose the second part on 24 December 2026).
5. **Put the lock on:**
   - Workers & Pages > `100-days-of-fishing` > **Security** > Policies > **Enable access** > **All traffic** > policy "Cloudflare
     account" > Apply Access. Now nobody but you gets in.
   - Zero Trust > Access controls > Applications > the same name. Change its policy to Allow, Include, **Emails**, and type the list. Take
     "Cloudflare account" out, and add nothing else under Include: "Everyone" or "Login Methods" there would let anyone in.
     Set the session to **1 month**, so nobody needs a new code every day.
   - In the same application, under **Login methods** (or Authentication), tick **One-time PIN**. Enable access leaves only
     "Cloudflare" ticked, which family and friends can't use.
   - Open the address in a private window. It must ask for an email address.
6. **Say yes to the game going up.** (Simon said yes on 25 December 2026, for the list only, before the First Nations wording had been
   checked by a Traditional Owner. The release of 8402c4d went up that day.) Then `node tools/golive.mjs game https://100-days-of-fishing.100-days-of-fishing.workers.dev`

`golive.mjs` looks at the address first, without signing in. If it can get in, it sends nothing. After sending the game it looks again, at
the page, the game, one of its pieces and the spare address of that version. If any is open, it puts the empty page back.
**Don't run `wrangler deploy` by hand:** it skips all that.

## What the lock covers

"All traffic" covers the main address, preview and version addresses, and any address added later (Cloudflare's Access page for Workers).
`preview_urls` is off in `wrangler.jsonc` as well, so there should be no spare addresses at all. Cloudflare's pages don't say whether the
lock stays on after each update, so `golive.mjs` checks every time.

## Signing in, for family and friends

Open the address, type your email address, and type in the code that comes by email. It works once and for 10 minutes. An address that is
not on the list gets no code, though the page still says one was sent. A child can use a parent's address: the parent reads out the code.

Everyone who has signed in counts as one of the 50. To let somebody go, take them off the list **and** remove them under Zero Trust's users.

## Build it

Make the game first (`npm run ship` in `../game`). Then, in this folder:

```
node build.mjs          builds dist/ from ../release/100-Days-2.html (read only, never changed)
node tools/check.mjs    plays the site in a test Chrome, computer and phone sizes; pictures go to shots/
node tools/serve.mjs    shows it on this PC at http://localhost:8102
```

To build from another copy of the game: `node build.mjs path/to/100-Days-2.html`. Only `dist/` goes online. It is not in Git.
The build and the checks use the packages in game 1's `node_modules`. Wrangler (Cloudflare's tool, 4.177.0, about 190 MB with what it needs)
is only for going online: `npm ci` in this folder gets it from npm. Its usage reports to Cloudflare are off (`send_metrics`).

The build stops if a file is near Cloudflare's limit, if the pieces do not go back into exactly the same game, or if a name, an email
address or a private file is in there.

## Update it

Ship the game, `node build.mjs`, `node tools/check.mjs`, then `node tools/golive.mjs game ADDRESS`. Players get the new game the next time
they open the page, and fetch only the pieces that changed.

**Saves stay as long as the address stays.** A browser keeps saves per address, under `days100two_v1`. If the address changes, every save
has to be moved with Export save and Load a save file, the same way as from the PC file. An iPhone or iPad may delete a site's saves
after 7 days without a visit, so export now and then.

## Cloudflare's rules (its own pages, read on 24 December 2026)

| | Free plan |
|---|---|
| One file | 25 MiB (26.2 MB), and the same on paid plans |
| Files | 20,000 |
| Plain files served | free, no limit on requests |
| People who can sign in (Access) | 50; a 51st is blocked |
| Payment details | asked for when Zero Trust is turned on; "you will not be charged" |

- https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ and https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/workers/configuration/cloudflare-access/ (the lock)
- https://developers.cloudflare.com/cloudflare-one/setup/ and https://www.cloudflare.com/plans/zero-trust-services/ (the free plan)

## The files

| | |
|---|---|
| `build.mjs` | builds `dist/` |
| `site/index.html`, `style.css` | the front page (the credits come from `../game/src/ui/about.js`) |
| `site/play.js`, `play.css` | fetches the pieces and starts the game |
| `site/_headers` | tells browsers to keep the pieces, and search engines to stay away |
| `empty/` | the page that holds the address until the lock is on |
| `wrangler.jsonc`, `tools/golive.mjs` | the address, and going online behind the lock |
| `tools/pictures.mjs` | takes the front page's pictures in the built game |
