# Mouquassin (Lyzane) — Quality Evaluation & Feature Roadmap

**Date:** 2026-12-16 · **Evaluator:** senior SWE review · **Scope:** frontend design, stack, backend
**Codebase:** `mouquassin/` (Next.js 16.2.10, React 19, MongoDB/Mongoose, NextAuth v5 beta, Tailwind v4, Zustand, Framer Motion, Ably chat, Cloudinary, Resend)

---

## Progress log

- **Phase A — DONE (2026-12-16).** All 7 items: API auth (`requireAdmin`/Zod on products, orders, upload, conversations, messages), `proxy.ts` with real cookie gate + fixed CORS, server-side order pricing + partial-schema PATCH, `/api/test-notify` deleted + `NTFY_TOPIC` required + email escaping + README scrub, `?search=` implemented + ObjectId validation + cart badge hydration + anchor fixes + `?category=` params, CI moved to repo-root `.github/workflows/ci-cd.yml`.
- **Phase B — DONE (2026-12-16).** B1 shared `lib/types.ts` + `lib/assets.ts` + Navbar/Footer lifted to `(shop)/layout.tsx`. B2 `loading.tsx`/`error.tsx`/`not-found.tsx` across shop + admin. B3 shared `ProductForm` (new/edit wrappers). B4 shared `useChatMessages` hook + `MessageList`. B5 RHF+Zod on checkout, login, product wizard (inline errors, translation-key messages). B6 dead-code purge (6 landing components, `models/`, `public/fonts/`, `ui/button`, `lib/utils.ts`; 16 dead deps uninstalled incl. MUI/three/emotion/CVA). B7 SSR shop + product pages (`generateMetadata`, `getServerT()`, `lib/shop-data.ts` with `React.cache`, `trackProductView`, Suspense-streamed grid, extracted `ProductDetail` client island, `next/image` on detail page).
  - Verified: `typecheck` clean · `lint` baseline 1 warning (ProductGallery exhaustive-deps) · `build` green · smoke: `/shop` SSR 200 with locale title `The Collection | Lyzane` + streamed product grid; `/shop/<id>` 200 with title `… | Lyzane`, JSON-LD, localized content. Removed stale `shop/layout.tsx` metadata that blocked the root title template on child segments.
  - Notes: product detail route uses `_id` as `[slug]` param (no `slug` field exists yet — Phase C.6); `fetchProductBySlug` name is legacy for an ObjectId lookup.
- **Phase C round 3 (C1–C5) — DONE (2026-12-16).** C1 URL-synced shop filters: shared `lib/product-filter.ts` (filter builder + sort whitelist used by API and SSR page), `sort`/`search`/`minPrice`/`maxPrice`/`size` params, filter bar (sort/size/price inputs/search chip/clear-all), SearchModal Enter + "View all results" → `/shop?search=`, SearchModal i18n. C3 real wishlist: persisted `stores/wishlist.ts` (localStorage, `useWishlistHydrated` sync pattern), like API gained `action: "like"|"unlike"` (unlike = pipeline `$max[0, …]` with `updatePipeline: true`), hearts on card+PDP store-backed with optimistic toggle + rollback, card heart moved out of `<Link>` (F8). C4 order confirmation: server page `/order/[id]` (guest lookup, exposes name/address/items/total/status only — no phone/email), localized status badges, checkout now `router.replace`s there after success. C5 admin polish: `AdminStates` (LoadingBlock/ErrorBlock+retry) on dashboard/orders/products/analytics, `res.ok` + `Array.isArray` guards everywhere, order status optimistic update with rollback + dismissible error + busy disabling, archive button busy states.
  - Verified: typecheck clean · lint baseline 1 warning · build green · smoke: `/shop` (+search/sort/price variants) SSR 200 with localized headings; product page title suffix OK; like/unlike API round-trip 52→53→52; order created via API → `/order/<id>` 200 (name+address+status, zero phone/email in HTML), bad id → 404; test data cleaned up.
  - Lint note: `react-hooks/set-state-in-effect` rejects `useCallback` loaders called from effects even when setState is after `await` — accepted pattern is module-scope pure fetcher + inline `.then` chain in the effect (setState only in callbacks), retry handlers do their own chain.
  - Removed: stale `shop/layout.tsx` static metadata (was blocking the root `title.template` on child segments).
- **Phase C round 4 (C6–C10) — DONE (2026-12-17).** C6 slugs: `lib/slug.ts` (`slugify` + `generateUniqueSlug`), `Product.slug` (unique sparse), generated on create / backfilled once on PATCH, `scripts/backfill-slugs.mjs` (`npm run db:backfill-slugs`, ran), shop links + `SHOP_FIELDS` + sitemap now use `/shop/<slug>`, legacy `_id` URLs redirect (Next 16 streaming emits a 1s client meta refresh, not a 307 — documented in page comment). C7 inventory: `Product.stock` Map per size (absent = untracked/unlimited), `orderSchema`/`Order` items gained `size`, checkout sends it, POST /api/orders validates then reserves via conditional `$inc` with rollback on partial failure (409 `OUT_OF_STOCK` code → localized checkout error), `hideOos` filter (`$expr`: missing stock or size-less or max(stock)>0) applied to SSR shop, related products, and `?hideOos=1` API (admin lists omit it so OOS stays manageable), PDP size/color availability + disabled CTAs + `OutOfStock` JSON-LD, ProductForm "Stock per size" inputs (safeSize regex blocks `.`/`$` in sizes/stock keys — they break Mongo paths), order confirmation shows size. C8 delivery map: `react-leaflet@5` + `leaflet` (peer-compatible with React 19), `DeliveryMap` client island (divIcon pin, click-to-pick, draggable, scroll-wheel disabled, OSM tiles), checkout dynamic `ssr:false` import + Casablanca default, real lat/lng now stored (was hardcoded 0,0). C9 analytics: new admin-gated `GET /api/analytics` (30-day daily `product_view` buckets + type totals), analytics page bar chart + counters; misnamed `whatsapp_redirect` order event renamed `order_placed` (legacy value kept in enum, counted toward orders). C10 hygiene: vitest@4 + 42 unit tests (product-filter/slug/validations/api-auth, `npm test`), `engines: node >=20.9.0` (matches Next's own constraint), `.prettierrc` + `format` script (baseline not bulk-applied — keeps diff reviewable), `db:seed` script (seed-admin.ts → `.mjs` with `ADMIN_EMAIL`/`ADMIN_PASSWORD` overrides), README Node 18+ → 20.9+, 4 dead deps removed (`@auth/mongodb-adapter`, `@react-email/components`, `postprocessing`, `shadcn` — its `tailwind.css` import in globals.css was unused accordion/scroll-fade/shimmer CSS, −157 packages total).
  - Verified: typecheck clean · lint baseline 1 warning · tests 42/42 · build green · smoke: all routes 200 (`/`, `/shop`, slug PDP, `/checkout`, `/admin/login`, sitemap, `hideOos` API), `/api/analytics` 401 without session, legacy id URL → meta refresh to slug, sitemap emits slug URLs, OOS product hidden from `hideOos`+SSR shop and shown in plain API, stock order flow (409 on insufficient with no decrement, 201 with decrement 2→0, size recorded), checkout map rendered in browser (marker moved on click, order stored real coords `33.5806,-7.5680`), admin login → analytics chart showed real data (232 views / 78 wishlist / 16 orders, 30 zero-filled bars), `order_placed` event written; all test data cleaned up.
  - Notes: local admin login needs `AUTH_TRUST_HOST=true` (Auth.js `UntrustedHost` on localhost); vitest@5 rejects `@types/node@20` — pinned `vitest@^4` (installed with `--legacy-peer-deps` after an npm `edgesOut` internal error; plain `npm install` verified consistent afterwards); `register(name, { value })` (not `defaultValue`) is this RHF version's per-field default and preserves existing form values; Next 16 `redirect()` inside `generateMetadata` also degrades to meta refresh and still renders the body — page-level redirect is smaller, kept there.

---

## Part 1 — Evaluation

### 1A. Frontend system design — **B− (good bones, uneven execution)**

**What's good**
- Clean folder taxonomy: `components/{layout,landing,shop,admin,chat,ui}` + route groups `(shop)`/`(admin)`.
- Design tokens centralized in `src/app/globals.css` (shadcn semantic tokens + brand cream/charcoal/burgundy/brass); components consistently use them.
- Zustand cart store is textbook: typed actions, composite key, persist, derived totals (`src/stores/cart.ts`).
- Product system with color variants, gallery/lightbox with keyboard support, careful fetch hygiene (AbortController, skeletons, retry) in `ShopContent`.
- SEO scaffolding present: metadata/OG/robots/sitemap/JSON-LD, `next/image` with Cloudinary, security headers.
- i18n/RTL plumbing (en/ar/fr, cookie locale, dir switching) and a complete Ably-powered chat feature.

**Key problems**
| # | Problem | Impact |
|---|---|---|
| F1 | **41/45 pages/components are `"use client"`** — shop, product detail, checkout, all admin fetch in `useEffect`; no SSR/ISR, no `loading.tsx`/`error.tsx`/`not-found.tsx` anywhere | SEO: crawlers see no product content; blank first paint; no streaming |
| F2 | **Search is broken** — `SearchModal` sends `?search=` but `api/products/route.ts` ignores it → returns first 8 products as "results" | Feature doesn't work; README lies |
| F3 | **Broken anchors** — navbar `/#journal`, footer `/#values` target nonexistent ids; footer category links no-op (params never read) | Navigation dead ends |
| F4 | **Hydration risk** — cart badge reads `totalItems()` during render with localStorage persist; spec required a hydration fix that was never built | React hydration errors for returning users |
| F5 | **RHF + Zod never used client-side** — all forms are manual `useState` (checkout 4 fields, product wizard 8+ fields, hand-rolled `canNext()`); server zod errors discarded | Validation drift, poor UX |
| F6 | **Duplication**: product new/edit pages ~95% identical (502 vs 553 lines); chat UI copy-pasted customer/admin; `statusConfig` ×2; `Product` interface ×6; Navbar/Footer re-mounted per page instead of lifted to `(shop)/layout.tsx` | Maintenance drag |
| F7 | **Dead code**: 6 unused landing components (~650 lines), `ui/button` never imported, 3D components (ShoeHero/DustParticles) orphaned; 8.8 MB unreferenced fonts; duplicate 6.4 MB `models/` at root | Repo bloat, confusion |
| F8 | **a11y gaps**: no labels/`htmlFor`, no focus traps/`role="dialog"` in cart/search/size-guide, no `prefers-reduced-motion` in live components, button-inside-link in ProductCard | Accessibility + HTML validity |
| F9 | **Wishlist is fake** (local state, resets); product detail renders garbage on 404 (no `res.ok` check); hardcoded English despite i18n system; fake `hreflang` | Broken/incomplete features |
| F10 | **z-index chaos** (`z-50`→`z-[100000]`), ad-hoc inline styles vs tokens, dark mode declared but unreachable, admin uses a parallel palette | Styling system drift |

**Verdict:** Strong visual/UX craft and good component instincts, but the architecture is "client-everything" — the single biggest structural flaw. Specs (`FRONTEND-SPEC.md`, `Landing-UI-UX.json`) are stale and should be archived or rewritten.

### 1B. Stack quality — **B (solid choices, notable dead weight & drift)**

**Aligned with plan / good**
- Next 16 App Router + TS strict + Tailwind v4 (CSS-first) + shadcn base-nova — modern, coherent.
- MongoDB/Mongoose 9, Zod 4 shared schemas, Zustand 5, Framer Motion 12, Cloudinary (plan's open decision resolved), Auth.js v5 JWT, Vercel deploy.
- `next.config.ts` security headers are excellent; `.env` properly gitignored and never tracked.

**Problems**
| # | Problem | Impact |
|---|---|---|
| S1 | **Plan is stale**: plan says Next 15 + Spline + MUI admin + RHF + map picker; reality is Next 16 + Three.js/OBJ + Tailwind admin + no RHF + textarea address | Future agents will re-implement obsolete things |
| S2 | **Dead deps**: 6 MUI/emotion packages (zero imports), `@auth/mongodb-adapter`, `@react-email/components`, RHF + resolvers (installed, unused), three/R3F only used by orphaned components | Install size, audit surface, confusion |
| S3 | **Dual mongodb driver**: root `mongodb@6.21.0` exists only as peer of unused adapter; `db.ts` imports it undeclared while mongoose uses 7.2.0 nested | Fragile — removing the dead adapter breaks build |
| S4 | **Next 16 deprecated `middleware.ts`** → should be `proxy.ts` (AGENTS.md warns about exactly this) | Forward-compat |
| S5 | **CI is dead**: workflow lives at `mouquassin/.github/` but repo root is `csshoe/` — GitHub never runs it; lint would fail anyway (3 errors) | No automated quality gate |
| S6 | No tests at all, no Prettier, no `engines` field (README says Node 18+, Next 16 needs ≥20.19), deps drift (next 16.2→16.5, framer-motion 12→15 available) | Engineering hygiene |
| S7 | In-memory rate limiter — no-op across Vercel serverless instances | Security control is advisory |

**Verdict:** Stack choices are appropriate for a luxury e-commerce MVP and mostly well-executed; the problems are accumulation (dead deps), doc/plan drift, and missing engineering infrastructure (real CI, tests).

### 1C. Backend quality — **C+ (decent patterns, critical auth holes)**

**What's good**
- Consistent try/catch → sanitized `{error}` responses; Zod `safeParse` on create paths; DB connection singleton done properly (global cache, promise reuse, failure reset).
- Schema design decent: enums, timestamps, sensible compound indexes, subdocs without `_id`.
- bcrypt cost 12, login rate-limited, security headers, `no-store` on APIs, secrets hygiene clean, upload MIME/size allowlist, cache headers on public reads.

**Critical problems**
| # | Problem | Location |
|---|---|---|
| B1 | **Almost no API authorization** — `auth()` called in exactly 1 route (ably-token). `GET /api/orders` dumps **all customer PII** to anyone; `PATCH /api/orders/[id]`, `POST/PATCH /api/products`, `POST /api/upload` (your Cloudinary!), conversations/messages all anonymous | `src/app/api/**` |
| B2 | **Middleware auth = cookie presence only** — never verifies JWT; `authjs.session-token=x` bypasses all `/admin/*` pages; matcher covers `/api` but admin check never runs there | `src/middleware.ts:42-56` |
| B3 | **Price tampering** — client sends `price`/`totalPrice`, server never recomputes from DB; no stock check, no qty cap | `api/orders/route.ts:47-55` |
| B4 | **Mass assignment on PATCH** — raw body passed to `findByIdAndUpdate` (can set `viewCount`, `totalPrice`, `isArchived`…) | `products/[id]`, `orders/[id]` |
| B5 | **CORS suffix bypass** — `origin.endsWith(hostname)` lets `notlyzane.ma` pass | `middleware.ts:16-21` |
| B6 | **`/api/test-notify` open** — pushes to ntfy topic, echoes topic name; default topic guessable → PII leak channel | `api/test-notify/route.ts` |
| B7 | HTML injection in emails (unescaped `customerName`); default admin creds published in README; `AdminUser` model dead (auth queries raw `users`); role never enforced server-side | `email.ts`, `README.md`, `auth.ts` |

**Other gaps:** `?search=` unimplemented; `limit` cap 50 silently truncates admin/sitemap requests; AnalyticsEvent write-only (never read); no slugs (detail route treats slug as `_id`); no DELETE endpoints; no tests; rate-limit coverage incomplete.

**Verdict:** Well-structured code with good idioms, but shipping as-is would expose customer PII and allow anyone to modify orders/products/uploads. Auth must be fixed before any public launch.

---

## Part 2 — Recommendations

### Guiding decisions (confirm before build)
1. **Keep the stack** — no framework/db changes. Next 16 + Mongo + Tailwind + Zustand is right for this project.
2. **Delete dead weight** — remove MUI/emotion, unused adapter, orphaned 3D/landing components, unreferenced fonts; fix `db.ts` mongodb import.
3. **Adopt RHF + Zod client-side** (deps already installed, plan calls for it) on checkout + admin forms.
4. **Server-render shop & product detail** (RSC fetch + `generateMetadata`) as the structural fix for F1/SEO.
5. **Archive stale specs** (`FRONTEND-SPEC.md`, `Landing-UI-UX.json`) or rewrite them to match reality.

### Phase A — Critical fixes (do first, ~before any feature work)
1. **API auth**: `auth()` + role check on all mutating/admin routes (products POST/PATCH, orders GET/PATCH, upload, conversations, messages).
2. **Real middleware verification** (verify session, not cookie presence) + fix CORS suffix match.
3. **Server-side order pricing** recompute from Product collection; validate PATCH bodies with Zod partial schemas (kill mass assignment).
4. **Delete/guard `/api/test-notify`**; add `NTFY_TOPIC` to `.env.example`; escape email HTML; scrub README credentials/keys.
5. Fix **search** (`?search=` regex on name/category), **`res.ok` guard** on product detail, **cart badge hydration** fix.
6. Fix **broken anchors/links**, wire footer categories to URL params in ShopContent.
7. Move CI workflow to repo root `.github/workflows/`, fix 3 ESLint errors so lint passes.

### Phase B — Structural quality (frontend architecture)
1. Convert `shop`, `shop/[slug]` to server components with client islands; add `loading.tsx`/`error.tsx`/`not-found.tsx`.
2. Lift Navbar/Footer into `(shop)/layout.tsx`; extract shared `types/product.ts`, `lib/assets.ts` (Cloudinary URLs), `statusConfig`.
3. Merge product new/edit into one `ProductForm`; merge duplicated chat message UI.
4. Adopt RHF+Zod on checkout/login/product wizard with `htmlFor` labels; map server field errors.
5. Delete dead code (6 landing components, orphan3D if unused, duplicate root `models/`, unreferenced fonts); prune dead deps.
6. i18n sweep for hardcoded strings; a11y sweep (focus traps, `aria-*`, reduced-motion); z-index scale.

### Phase C — Feature roadmap (build next, in order)
| # | Feature | Notes |
|---|---|---|
| 1 | **Search** (server `?search=` + URL-synced shop filters: category/price/size/sort) | Fixes F2/F3; high user value |
| 2 | **SSR/ISR shop + product pages** + `generateMetadata` per product | SEO backbone; part of Phase B.1 |
| 3 | **Real wishlist** — persist (localStorage or server), sync `likeCount`, PDP heart calls like API | Currently fake |
| 4 | **Checkout hardening** — RHF+zod, server pricing, order confirmation page with order id lookup | Trust + UX |
| 5 | **Admin polish** — loading/error states ×4 pages, session-guarded APIs, order status rollback on failure | Completes admin ~80%→95% |
| 6 | **Slugs** — add `slug` field, generate on create, redirect old `_id` URLs | Fixes dead code path + SEO URLs |
| 7 | **Inventory per size/color** + out-of-stock auto-hide (plan v1.5) | Blocks overselling |
| 8 | **Delivery location picker** (plan promised react-leaflet; currently textarea + lat/lng 0,0) | Plan gap |
| 9 | **Analytics that work** — either read `AnalyticsEvent` in admin dashboard or drop the writes; add ingestion endpoint | Write-only today |
| 10 | **Engineering hygiene** — vitest smoke tests for API auth/validation, `engines` field, Prettier, seed script in package.json | Sustainability |

**Deferred (v1.5+ per plan):** payments (currently COD/WhatsApp by design), customer accounts, multi-language next-intl migration, PWA, discounts, reviews, role-based owner/staff enforcement (schema exists — enforce when roles matter).

---

## Part 3 — Proposed execution order for "building features"

```
Round 1 (stabilize):  Phase A items 1-7   → secure + fix broken basics
Round 2 (structure):  Phase B items 1-6   → SSR, dedupe, forms, dead-code purge
Round 3 (features):   Phase C items 1-5   → search, SSR shop, wishlist, checkout, admin polish
Round 4 (features):   Phase C items 6-10  → slugs, inventory, maps, analytics, tests
```

Each round ends with: `npm run typecheck` + `npm run lint` green, manual smoke of landing → shop → product → cart → checkout → admin.

---

## Verification plan
- `npm run typecheck` and `npm run lint` must pass (lint currently fails with 3 errors — fixed in Phase A.7).
- `npm run build` succeeds.
- Auth tests: hit `GET /api/orders`, `PATCH /api/orders/[id]`, `POST /api/products` without session → expect 401.
- Search: `/api/products?search=mocassin` returns filtered results; SearchModal shows matches.
- SSR: view-source of `/shop/[id]` contains product name/JSON-LD without JS.
- Cart: add items, reload → badge matches without hydration warning in console.
