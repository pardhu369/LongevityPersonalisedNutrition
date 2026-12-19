# Nutrisign clickable screen demo

A static, clickable demo of the consumer app and the admin web console, built from the screen designs.
No build step: open `index.html` through any static server, or let GitHub Pages serve it.

| Page | What it shows |
|---|---|
| `index.html` | Hub with links to every screen |
| `app.html` | Consumer app in a phone frame, 25 screens, deep links like `app.html#/cart` |
| `admin.html` | Admin console, 18 pages, deep links like `admin.html#/orders` |
| `product.html` | Public, indexable product page |
| `overview.html` | Design overview |

Screens live in `dc/*.dc.html`; `assets/dc-runtime.js` renders them with Preact (`assets/preact.min.js`, MIT).

Run locally: `python3 -m http.server -d docs 8000`, then open http://localhost:8000.

Served by GitHub Pages from the `docs/` folder on `main`.
Set **Settings › Pages › Build and deployment** to **Deploy from a branch**, branch `main`, folder `/docs`.
