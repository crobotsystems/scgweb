# scgweb

Static version of the Split City Guide React app for GitHub Pages: https://crobotsystems.github.io/scgweb/

**Enable once:** Settings → Pages → Build and deployment → Source: **GitHub Actions**, then run the
"Deploy to GitHub Pages" workflow (Actions tab). After that every push to `main` deploys.

- **Admin:** `/scgweb/admin`. Sign in with a fine-grained GitHub token (this repository only, Contents: read and write).
  Saving commits to `public/posts.json` or `public/tours.json` (images to `public/uploads/`) and the site redeploys in about a minute.
- Articles also load live from `splitcityguide.net` (WordPress REST API). A post saved in the admin replaces the WordPress post with the same address.
- The repository is public, so drafts can be read there.
- Weather comes from MET Norway (credit is shown on the widget). The hero photo is `public/hero.jpg`. Tile photos are linked from the WordPress uploads; keep copies before retiring WordPress.
- Tours are in `public/tours.json` and are added and edited in the admin. A Stripe Payment Link shows a "Pay online" button.
- Booking requests open the visitor's email app.
- `noindex` is set in `index.html` so this copy does not compete with the live site in search. Remove it if this becomes the live site,
  and set `base` in `vite.config.ts` to `/` when using a custom domain.

The full version with admin panel and Stripe Checkout is in `crobotsystems/splitcityguide` (needs Cloudflare).
