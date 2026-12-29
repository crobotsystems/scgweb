# scgweb

Static version of the Split City Guide React app for GitHub Pages: https://crobotsystems.github.io/scgweb/

**Enable once:** Settings → Pages → Build and deployment → Source: **GitHub Actions**, then run the
"Deploy to GitHub Pages" workflow (Actions tab). After that every push to `main` deploys.

- Articles load live from `splitcityguide.net` (WordPress REST API). Write and edit them in WordPress.
- Tours are in `src/tours.json`. Put a Stripe Payment Link URL in `payment_link` to show a "Pay online" button.
- Booking requests open the visitor's email app.
- `noindex` is set in `index.html` so this copy does not compete with the live site in search. Remove it if this becomes the live site,
  and set `base` in `vite.config.ts` to `/` when using a custom domain.

The full version with admin panel and Stripe Checkout is in `crobotsystems/splitcityguide` (needs Cloudflare).
