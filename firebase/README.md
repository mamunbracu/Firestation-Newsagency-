# Fire Station Newsagency — Firebase setup & database

The website works without Firebase: everything is saved in the browser you edit in.
With Firebase ("live mode") every change goes live for every visitor straight away, staff sign in
with their own email + password, and all staff devices share the same orders, finance, shift sheets,
suppliers and paperwork.

## 1. Create the project (about 10 minutes)

1. Go to <https://console.firebase.google.com> → **Add project** → name it (e.g. `firestation-newsagency`). Google Analytics is optional.
2. **Build → Authentication → Get started → Email/Password → Enable.**
   Then **Users → Add user** for each staff member.
   Firebase passwords must be **at least 6 characters** (so the old local password `1535` can't be used — pick a new one).
3. **Build → Firestore Database → Create database** → choose the **Sydney (australia-southeast1)** location → *Production mode*.
4. **Firestore → Rules** → delete what is there, paste everything from [`firestore.rules`](firestore.rules) → **Publish**.
5. **Project settings (⚙) → General → Your apps → Web (`</>`)** → register an app (no hosting needed) and copy the
   `firebaseConfig` object (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).
6. **Authentication → Settings → Authorized domains** → add the domain the site runs on
   (e.g. `mamunbracu.github.io` and `firestationnewsagency.com.au`).

## 2. Connect the website

The project **firestation-newsagency** is already built into `index.html` (live mode is on for every visitor).
After step 1 is finished:

1. Open the website → user icon → sign in with the staff email you added in Firebase (`niloy.fall16@gmail.com`) and its password (6+ characters).
2. **Admin → Data & publishing → Copy this browser's data to Firebase** — do this on the computer/browser where you have been editing,
   so your products, prices, finance, shift sheets, suppliers and paperwork are uploaded. Safe to run twice.
3. From then on every change saves to Firebase and shows instantly for every customer and staff device.

If Firebase can't be reached (no internet, or setup not finished) the website still works from its built-in content,
and online orders are kept in the customer's browser.

## 3. Database (tables)

The first time staff sign in, the website creates every table from its current content automatically.
After that the website **always loads from the database** (with a loading screen), and every change in the admin
is saved straight to the database and appears for everyone at once.

| Table (collection) | One row per | Who can read / write |
|---|---|---|
| `settings` | website section — `brand`, `meta`, `topbar`, `nav`, `hero`, `ticker`, `contact`, `hours`, `footer`, `lotto`, `services`, `about`, `news`, `gallery`, `glance`, `specials`, `shop` (shop titles & checkout settings)… | everyone reads · staff write |
| `categories` | shop aisle (title, icon, colour, order) | everyone reads · staff write |
| `products` | product (`category`, `order`, name, price, offer, image…) | everyone reads · staff write |
| `deliveryAreas` | suburb or whole postcode you deliver to (`s`, `pc`, `st`, `fee`) | everyone reads · staff write |
| `orders` | online order | customers create · staff read/update |
| `finance` | income / expense entry | staff |
| `cashups` | till shift sheet | staff |
| `activity` | activity-log entry | staff |
| `suppliers` | supplier | staff |
| `supplierOrders` | one-off / repeating supplier order | staff |
| `supplierOrderLog` | "Ordered" tick for a supplier on a date | staff |
| `paperwork` | receipt, invoice, quote, docket… | staff |
| `counters` | `docNumbers` — next number per document type | staff |
| `staff` | staff profile (by Firebase user id) | staff read · owner writes |

The admin top bar shows a **database badge** (green *Live*, amber *Syncing*, red *Error/Offline*). Click it to see
the connection, the signed-in staff member and how many rows each table has.

### Field reference

**orders/{id}**

| field | type | example |
|---|---|---|
| `id` | string | `FS-K3J9Q2` |
| `date` | number (ms) | `1766391120000` |
| `customer` | map | `{ name, phone, email }` |
| `fulfilment` | map | `{ type: "pickup" }` or `{ type: "delivery", address: "37 Normanby Road, Auburn 2144" }` |
| `items` | array of maps | `[{ name, cat, qty, price, key }]` |
| `subtotal`, `delivery`, `total`, `gst` | number | `24.5` |
| `notes` | string | |
| `payment` | map | `{ method: "paypal" \| "store" \| "bank", status: "paid" \| "unpaid", ref }` |
| `status` | string | `new` → `preparing` → `ready` → `completed` (or `cancelled`) |
| `history` | array | `[{ t, status, by }]` |

**finance/{id}** — `id, t (ms), date (YYYY-MM-DD), type ("income"|"expense"), category, desc, amount, method, auto?`

**cashups/{id}** — `id, date, staff, shift, timeFrom, timeTo, status ("draft"|"submitted"), den {note/coin counts}, eft {bank, prev, mail}, float, zsales, paidOuts [{d,a}], lotto {...}, epay {...}, eftpos {...}, notes, created, submittedAt`

**activity/{id}** — `id, t (ms), type, msg, who`

**suppliers/{id}** — `{ id, name, items, days [0-6], time "HH:MM", freq ("weekly"|"fortnightly"|"monthly"), start, delivery, contact, phone, email, color, notes, active }`

**supplierOrders/{id}** — `{ id, sid (supplier id), title, note, date, time, repeat ("once"|"weekly"|"fortnightly"|"monthly"), until }`

**supplierOrderLog/{YYYY-MM-DD|supplierId}** — `{ key, by, at }`

**paperwork/{id}** — `{ id, type, no, date, to { name, company, address, email, phone }, items [{ d, q, p }], notes, ref, created, … }`

**deliveryAreas/{id}** — `{ s: "Auburn" | "*", pc: "2144", st: "NSW", fee: "" | "10", order }`
(`s: "*"` = every suburb in that postcode; blank fee = standard delivery fee).

## 4. Security notes

* Only signed-in staff can read orders, finance, shift sheets, paperwork or the activity log.
* Customers can only **create** an order (with an id, date, customer, items and a numeric total) — they can't read anyone else's.
* The Firebase `apiKey` in the website is not a secret; the rules above are what protect the data.
* Free (Spark) plan limits: 50,000 reads / 20,000 writes per day — far more than a newsagency needs.
