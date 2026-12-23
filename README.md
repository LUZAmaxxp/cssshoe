# Lyzane (Mouquassin) — Repository Documentation

> Detailed technical documentation for the Lyzane storefront + admin platform.
> Repo folder: `mouquassin/` (Next.js App Router project)

---

## 1. Overview

Lyzane is a luxury footwear e-commerce web application for a Moroccan brand (handcrafted shoes). It includes:

- **Public storefront**: landing page, shop catalog, product detail, cart, checkout, order confirmation.
- **Admin dashboard**: product management, orders, customer chat/messages, landing media/content CMS, analytics.
- **Realtime chat**: customer-to-admin messaging with Ably realtime transport and DB-backed session/auth.
- **First-party analytics**: tracked page/product events stored in MongoDB, surfaced in admin analytics.
- **External analytics/marketing**: Google Analytics (GA4) and Meta Pixel.
- **Operational notifications**: ntfy push notifications for new orders and customer chat messages.

The app is built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **MongoDB/Mongoose**, and **Tailwind CSS v4**.

---

## 2. Tech Stack

### Frontend
- **Next.js 16.5.3** (App Router, server components + client components)
- **React 19.2.4**
- **TypeScript**
- **Tailwind CSS v4** + `tw-animate-css`
- **Framer Motion** (animations/transitions)
- **Lucide React** (icons)
- **Zustand** (cart/wishlist local state)
- **React Hook Form + Zod** (checkout form validation)
- **Leaflet + react-leaflet** (delivery map)

### Backend / Data
- **Next.js Route Handlers** (`src/app/api/**/route.ts`) as backend API
- **MongoDB + Mongoose** (data persistence)
- **NextAuth v5 (beta)** credentials auth for admin
- **Ably** realtime messaging tokens/channels
- **Cloudinary** media upload/storage
- **Resend** (dependency present; email capability)
- **Upstash Redis REST** (rate limit backend support)

### Analytics / Monitoring / Integrations
- **GA4** via `NEXT_PUBLIC_GA_ID`
- **Meta Pixel** via `NEXT_PUBLIC_META_PIXEL_ID`
- **Vercel Analytics** (`@vercel/analytics`)
- **ntfy** push notifications

### Tooling
- ESLint
- TypeScript typecheck
- Vitest
- Prettier
- Seed/backfill scripts (`scripts/`)

---

## 3. High-Level Architecture

### Architecture style
A **monolithic Next.js full-stack app**:
- UI rendering (RSC/client) and backend API routes in the same codebase.
- MongoDB as primary datastore.
- External services for realtime/media/notifications/analytics.

### Layers

```mermaid
flowchart TB
  U[Customer Browser] --> SF[Storefront UI
Next.js App Router]
  A[Admin Browser] --> AD[Admin UI
Next.js App Router]

  SF --> API[Route Handlers /api/*]
  AD --> API

  API --> DB[(MongoDB/Mongoose)]
  API --> CLD[Cloudinary]
  API --> ABLY[Ably]
  API --> NTFY[ntfy]
  API --> RL[Rate Limit
memory or Upstash]

  SF --> GA[GA4]
  SF --> META[Meta Pixel]
  SF --> VERCEL[Vercel Analytics]

  ABLY --> SF
  ABLY --> AD
```

### Runtime boundaries
- **Server Components**: page data fetch/composition (shop/product/order pages, layouts).
- **Client Components**: interactivity (cart drawer, forms, animations, maps, chat, trackers).
- **Route Handlers**: validation, auth, DB access, side effects (notifications/revalidation).
- **External services**: offloaded concerns (media, realtime, push, analytics).

---

## 4. Folder Structure (Key)

```text
mouquassin/
  src/
    app/
      (shop)/                 # Storefront routes (shop, checkout, order)
      (admin)/admin/...       # Admin dashboard routes
      api/                    # Backend route handlers
      layout.tsx              # Root layout (fonts/meta/providers/JSON-LD)
      page.tsx                # Landing page
      robots.ts / sitemap.ts  # SEO
    components/
      landing/                # Landing sections
      layout/                 # Navbar/Footer/providers
      shop/                   # Product/cart/checkout/order components
      admin/                  # Admin UI/components
      analytics/              # GA4, Meta pixel, trackers
      chat/                   # Customer chat
      motion/                 # Shared motion primitives
    lib/                      # DB/auth/cache/rate-limit/helpers/data fetch
    models/                   # Mongoose models
    stores/                   # Zustand stores (cart/wishlist)
    i18n/                     # i18n config/context/server helpers
    locales/                  # en/fr/ar translations
    hooks/                    # shared hooks
  scripts/                    # seed/backfill scripts
  public/                     # static assets
```

---

## 5. Routing Map

### Public (Storefront)
- `/` — Landing page (intro, hero, featured sections, footer)
- `/shop` — Product catalog with filters/search/sort
- `/shop/[slug]` — Product detail page (slug or legacy id; canonical slug redirect)
- `/checkout` — Checkout form + map + order placement
- `/order/[id]` — Public order confirmation (sanitized fields)

### Admin
- `/admin/login` (auth entry)
- `/admin/(dashboard)/...` — dashboard pages (orders, products, analytics, landing/images/messages etc.)

### API (Route Handlers)
- `/api/products` (GET list/create)
- `/api/products/categories`
- `/api/products/[id]`
- `/api/products/[id]/like`
- `/api/orders` (create/list)
- `/api/orders/[id]` (status update/cancel/restock)
- `/api/upload` (Cloudinary image/video upload)
- `/api/landing-content`
- `/api/landing-media`
- `/api/chat/session`
- `/api/auth/[...nextauth]`
- `/api/auth/ably-token`
- `/api/conversations`
- `/api/messages`, `/api/messages/[id]/read`
- `/api/analytics` (admin aggregate stats)
- `/api/analytics/track` (public page_view/page_duration events)

---

## 6. Data Model (MongoDB / Mongoose)

### Main models
- **Product**: name, description, price, coverImage, images, sizes, colors, category, slug, stock, likeCount, viewCount, isArchived.
- **Order**: customerName/email/phone, deliveryLocation (lat/lng/address), items, totalPrice, status timestamps.
- **AdminUser**: admin credentials/profile for NextAuth login.
- **Conversation**: chat thread metadata (customer/admin side linkage).
- **Message**: chat message content/sender/read state.
- **ChatSession**: signed/DB-backed customer chat session support.
- **LandingMedia**: landing slot media (image/video URL + type).
- **LandingContent**: localized landing text overrides by locale.
- **AnalyticsEvent**: event tracking (product_view, wishlist_add, order_placed, page_view, page_duration, legacy types).

### Data modeling notes
- Storefront product detail supports legacy IDs and slug URLs.
- Catalog cache keys use `products:...` prefix and are invalidated by tag.
- Analytics is anonymous/aggregate (path/referrerHost/duration), no PII intended.

---

## 7. Core User Flows

### 7.1 Landing -> Shop -> Product
```mermaid
flowchart LR
  L[Landing /] --> S[Shop /shop]
  S --> P[Product /shop/slug]
  P --> C[Add to Cart]
  P --> B[Buy Now]
  C --> D[Cart Drawer]
  D --> K[Checkout]
  B --> K
  K --> O[Order Confirmation /order/id]
```

### 7.2 Checkout / Order placement
```mermaid
sequenceDiagram
  participant U as Customer
  participant UI as Checkout UI
  participant API as /api/orders
  participant DB as MongoDB
  participant N as ntfy

  U->>UI: Fill contact + delivery + review
  UI->>UI: Zod + RHF validation
  UI->>API: POST /api/orders
  API->>API: Rate limit + validate payload
  API->>DB: Validate stock / create order / reserve-update
  API->>N: Send order notification (best effort)
  API-->>UI: Order created (_id)
  UI->>UI: Clear cart + redirect
  UI->>U: /order/[id] confirmation
```

### 7.3 Admin order status / cancel flow
```mermaid
flowchart TD
  A[Admin opens Orders page] --> B[Select order]
  B --> C{Action}
  C -->|Next status| D[PATCH /api/orders/:id]
  C -->|Cancel| E[Confirm cancel UI]
  E --> D
  D --> F{Allowed transition?}
  F -->|No| G[409/Error message]
  F -->|Yes| H[Update status]
  H --> I{Cancelled?}
  I -->|Yes| J[Restock tracked sizes]
  I -->|No| K[No restock]
  J --> L[Invalidate/revalidate product cache]
  K --> M[Return updated order]
  L --> M
```

### 7.4 Admin landing CMS flow
```mermaid
flowchart LR
  A[Admin uploads/selects media] --> U[/api/upload]
  U --> C[Cloudinary]
  C --> U
  U --> M[/api/landing-media POST]
  M --> DB[(LandingMedia)]
  M --> R[revalidatePath /]

  A2[Admin edits section text] --> T[/api/landing-content POST]
  T --> DB2[(LandingContent)]
  T --> R
```

### 7.5 Chat flow (customer <-> admin)
```mermaid
sequenceDiagram
  participant C as Customer
  participant CS as Chat UI
  participant API as Chat/Messages API
  participant DB as MongoDB
  participant AB as Ably
  participant AD as Admin UI
  participant N as ntfy

  C->>CS: Open chat/send message
  CS->>API: Ensure chat session (/api/chat/session)
  CS->>API: POST /api/messages
  API->>DB: Save conversation/message
  API->>AB: Publish realtime event
  API->>N: Notify admin (customer message, best effort)
  AB-->>AD: Realtime update
  AD->>API: Reply/read endpoints
  API->>DB: Persist reply/read state
  AB-->>CS: Realtime reply update
```

---

## 8. Storefront UX / Design System (Implemented)

### Global UI characteristics
- Luxury editorial visual language (cream/charcoal/brass/burgundy palette).
- Serif display headings + clean UI typography.
- Motion used for feedback/reveal/state transitions (reduced-motion support).
- Mobile-first layouts with sticky action bars/drawers where useful.

### Product page
- 2-column desktop PDP (gallery + sticky details), single-column mobile.
- Gallery: desktop thumbs + zoom/lightbox; mobile swipe carousel.
- Size/color/stock-aware purchase flow.
- Add-to-bag feedback, wishlist toggle, buy-now path.
- Sticky mobile CTA bar after inline CTA scroll.

### Cart
- Desktop right drawer / mobile bottom sheet.
- Qty controls, remove + undo, free-delivery progress, subtotal and checkout CTA.

### Checkout
- 3-step flow: Contact -> Delivery -> Review.
- RHF+Zod validation, inline errors.
- Leaflet map pin + geolocation assist.
- Sticky mobile action bar, desktop summary rail.

### Order confirmation
- Server-fetched sanitized order data.
- Animated success (DrawCheck) + staged reveal.
- Order summary, delivery address, next-steps timeline.

---

## 9. Admin Dashboard Features

- **Orders management**: list/filter/search, status progression, cancel with confirm, stock restock on cancel, hide cancelled from UI locally.
- **Products management**: CRUD, images, cover image, stock/variants, archive/delete flows.
- **Landing CMS**: media slot upload/assignment (image/video), localized text content editor.
- **Analytics dashboard**: totals, daily views chart, top products, referrers, top pages, longest time-on-page, most purchased.
- **Chat/admin messaging**: conversation list/messages, realtime updates.

---

## 10. Security, Validation, and Reliability

### Auth & authorization
- Admin routes protected by server-side auth checks (`requireAdmin`).
- NextAuth credentials flow for admin login.
- Ably token endpoint scoped to conversation/user permissions.

### Input validation
- Zod validation for checkout and API payloads (where implemented).
- ObjectId/field checks in route handlers.

### Abuse/rate limiting
- `rateLimiters` used across API routes.
- Supports in-memory fallback and Upstash REST-backed distributed limiting.

### Upload safety
- Cloudinary upload pipeline.
- File type/size/MIME/magic-byte checks (per existing hardening notes).

### Request hardening
- Origin/referer checks for mutating API routes (per project hardening).
- Sanitized notification headers (ntfy).
- Public order endpoint returns non-sensitive fields only.

### Reliability/performance
- Cache helper (`src/lib/cache.ts`) using `unstable_cache` + tags.
- Mutation routes invalidate tags / revalidate paths.
- Client-side dedupe/guards in trackers.

---

## 11. Caching & Revalidation Strategy

### Current strategy
- **Data cache** for catalog/shop data via `cached()` (`unstable_cache`) keyed by query/slug with `products` tag.
- **Invalidation** via `invalidate("products:")` on product/order mutations.
- **Path revalidation** on key mutations (`/`, `/shop`, product paths) and landing content/media updates.

### Why this fits
- Storefront content is read-heavy and changes mainly on admin actions.
- Tag invalidation keeps data fresh after admin updates.
- Avoids full dynamic rendering for every read when data can be cached.

### Remaining dynamic constraints
- Locale currently cookie-driven in server helpers (can force request-time rendering in some routes).
- Cart/auth/chat/admin are inherently dynamic.

---

## 12. Internationalization (i18n)

- Locales: `en`, `fr`, `ar`.
- Locale config/context in `src/i18n/`.
- Translation dictionaries in `src/locales/`.
- Server and client translation helpers used across pages/components.
- RTL support is part of the app design (Arabic locale).
- Landing content supports localized overrides via `LandingContent`.

---

## 13. Analytics & Tracking

### First-party (internal)
- `AnalyticsEvent` model stores event data.
- `/api/analytics/track` receives `page_view` and `page_duration` events.
- `SiteTracker` (client) sends page views/durations on route changes and visibility changes.
- `/api/analytics` aggregates stats for admin dashboard.

### External
- **GA4**: `GoogleAnalytics` component (route-change aware), enabled by `NEXT_PUBLIC_GA_ID`.
- **Meta Pixel**: product view/add-to-cart/purchase tracking.
- **Vercel Analytics** on landing page.

---

## 14. Notifications

### ntfy
- Order notifications and chat message notifications.
- Topic config supports:
  - `NTFY_ORDER_TOPIC`
  - `NTFY_CHAT_TOPIC`
  - `NTFY_TOPIC` (fallback)

### Behavior
- Best-effort sending (failures logged, core request flow not broken).
- Header sanitization to prevent invalid header values.

---

## 15. Environment Variables (Names)

> Configure in `.env` locally and in Vercel env settings per environment. Do not commit secrets.

### Core
- `MONGODB_URI`
- `NEXTAUTH_URL`
- `AUTH_SECRET` / NextAuth secret vars (as configured)
- `NEXT_PUBLIC_APP_URL`

### Media / services
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `ABLY_API_KEY`

### Notifications
- `NTFY_TOPIC`
- `NTFY_ORDER_TOPIC`
- `NTFY_CHAT_TOPIC`

### Analytics
- `NEXT_PUBLIC_GA_ID`
- `NEXT_PUBLIC_META_PIXEL_ID`

### Rate limiting (optional/distributed)
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

### Other project vars present
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`
- `NEXT_PUBLIC_WHATSAPP_NUMBER`

---

## 16. Local Development & Scripts

### Install / run
```bash
npm install
npm run dev
```

### Quality
```bash
npm run lint
npm run typecheck
npm test
```

### Build
```bash
npm run build
npm run start
```

### Data scripts
```bash
npm run db:seed
npm run db:backfill-slugs
```

---

## 17. Deployment Notes (Vercel)

- Recommended: `main` = production, `staging` branch = preview/staging environment.
- Set env vars per environment (Production / Preview / Development).
- Use separate staging DB (or at least separate DB name) to avoid polluting production data.
- Set correct `NEXTAUTH_URL` per environment.
- Re-deploy after changing `NEXT_PUBLIC_*` vars (build-time).

---

## 18. Known Constraints / Follow-ups

- Locale is cookie-based on server helpers; route-segment locales would improve static/ISR potential.
- Some UI strings may still be hardcoded in older areas (core checkout/product flow was localized).
- Analytics "time on page" is approximate (based on route change/visibility events).
- PPR is possible in Next 16 but would require route-level refactor around dynamic boundaries.
- No automated test coverage was added for all new UI flows in this session (typecheck/lint used).

---

## 19. Quick File Reference

- App entry/layout: `src/app/layout.tsx`, `src/app/page.tsx`
- Shop/product: `src/app/(shop)/shop/page.tsx`, `src/app/(shop)/shop/[slug]/page.tsx`, `src/components/shop/ProductDetail.tsx`
- Checkout: `src/app/(shop)/checkout/page.tsx`
- Order confirmation: `src/app/(shop)/order/[id]/page.tsx`, `src/components/shop/OrderConfirmation.tsx`
- Cart: `src/components/shop/CartDrawer.tsx`, `src/stores/cart.ts`
- Admin orders: `src/app/(admin)/admin/(dashboard)/orders/page.tsx`
- Caching: `src/lib/cache.ts`, `src/lib/shop-data.ts`
- Analytics: `src/app/api/analytics/route.ts`, `src/app/api/analytics/track/route.ts`, `src/components/analytics/SiteTracker.tsx`
- Notifications: `src/lib/notify.ts`
