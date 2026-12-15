# Fire Station Newsagency — website

A single-file, animated website for Fire Station Newsagency (Darlinghurst, NSW) with a built-in admin panel.

## Quick start

Open `index.html` in any browser, or upload it to any static host (GitHub Pages, Netlify, cPanel…). No server is needed.

- **Staff login / admin:** click the ⚙️ gear icon in the top bar, or add `#admin` to the address. Default PIN: **1535** (change it in Admin → Data & publish).
- **Publishing changes:** edit in the admin panel → **Save changes** → **Data & publish → Download website**, then upload the new `index.html`.
- **Live editing (optional):** connect a free Firebase project in Admin → Data & publish. Edits then go live for every visitor, staff sign in with email and password, and the activity log is shared.

## Features

- Separate pages with breadcrumbs and a back button (`#/shop`, `#/shop/stationery`, `#/shop/stationery/pens`, `#/lotto`, `#/about` …)
- 21 shop aisles with about 200 products, each with an animated SVG illustration or a photo
- Lotto guide with flip cards, draw-day badges and a "coming up" list
- Opening-hours calendar (Sydney time) with live "Open now" status
- 3D hero (Three.js), a 3D drinks fridge and parcel box, a coverflow gallery and a scratch card
- 10 colour themes plus Auto, and site-wide search (Ctrl K)
- Admin panel: every text, image, product, service and menu item is editable. It also has a searchable illustration and icon library, an activity log and notifications.

## Source layout

```
index.html            ← the built website (deploy this file)
build.py              ← rebuilds index.html from src/
src/template.html     ← HTML + CSS shell
src/data.json         ← default content (everything the admin edits)
src/assets.js         ← embedded store photos
src/parts/*.js        ← JavaScript (core, icons, illustrations, pages, admin)
```

Rebuild after editing the source:

```bash
python3 build.py
```
