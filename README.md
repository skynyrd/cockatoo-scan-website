# Cockatoo Scan, the website

The site of Cockatoo Scan, a document scanner for iPhone and Android. Plain HTML, CSS and JavaScript: no build, no packages, no requests to other hosts.

| Page | File |
|---|---|
| Overview | `index.html` |
| Support | `support.html` |
| Privacy policy | `privacy.html` |
| Page not found | `404.html` |

`js/copier.js` is the photocopier on the first screen. `js/page.js` holds the films, the light over the desk and everything else that moves. `css/site.css` holds the look of all pages.

## Publish

GitHub Pages serves the `main` branch as it is, at <https://cockatooscan.counterbeat.com.au>. Every push to `main` updates it. The app and the store pages link to `support.html` and `privacy.html` at this address, so keep these names.

The address depends on three things:

- **The file `CNAME`** in this repository. It holds the address and nothing else.
- **The DNS of `counterbeat.com.au`**, at VentraIP: a `CNAME` record with the hostname `cockatooscan` and the value `skynyrd.github.io`. If the site ever leaves GitHub Pages, delete this record first, or somebody else can put a site there.
- **Settings → Pages** in this repository: **Deploy from a branch**, `main`, `/ (root)`, and **Enforce HTTPS** turned on.

The old address, `https://skynyrd.github.io/cockatoo-scan-website/`, sends every visitor to the same page here. Older builds of the app still link to it, so do not rename this repository.

## See it on your computer

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. This small server cannot jump to a place inside a film, and Safari may not play the films with it. On GitHub Pages both work.

## When the app is in the stores

- Replace the line "Coming soon to the App Store and Google Play" with the two store links. It stands in `index.html` twice, and in the footers of `support.html` and `privacy.html`. Search for `class="soon"`.

## Words

- Plain English and short sentences. "Colour" and "Grey", as in the app.
- Relaxed, the way you would tell a friend. A mild swear word now and then is fine, a strong one gets a star: "Sh*t-free phone scanner."
- No jokes about what the privacy policy promises, about payments or about what the app can do: the facts stay exact.
- The stores have their own texts, in the repository of the app. No swear words there.
- "One-time fee" for the payment. No price: the stores show it.
- "No ads. No hustle. No subscription. No b*llshit."
- The site only says what the app can do. When the app changes, change the page and the film.

## Pictures and films

The films and the phone pictures are the app itself, run with invented papers. The clean pages came out of its scanner. The desk is drawn by a computer program. Never put a real document here.

The other scanner app in “Spot the difference.” (`img/other.webp`) is invented too. Keep it that way: no real app and no real name.

The cockatoo is the one on the app icon. `img/cockatoo.svg` has the same lines as `lib/brand/cockatoo.dart` in the app, with a black line around the white head. When the logo changes, change it here too. `img/moved.webp` is a copy that the photocopier of the site made while the bird moved.

The typefaces are Special Gothic and Special Gothic Expanded One, © The Special Gothic Project Authors, under the SIL Open Font License (`fonts/OFL.txt`).
