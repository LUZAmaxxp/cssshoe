# Lyzane Storefront — UI/UX Documentation

> Current-state reference for the customer-facing storefront. Everything here is extracted from the live source in `mouquassin/src` (Next.js App Router, Tailwind CSS v4, `motion/react`, Zustand, React Hook Form + Zod). The admin dashboard shares global tokens/utilities (`globals.css`) but has its own motion grammar and is out of scope except where noted.

---

## 1. Product & Visual Direction

Lyzane sells handcrafted tuxedo and moccasin shoes made in Fez, Morocco. The storefront reads as an **editorial luxury catalogue** rather than a generic e-commerce theme:

- Warm cream paper background, charcoal ink, brass accents, burgundy for primary purchase actions.
- Square cards, square inputs, thin hairline borders, almost no rounded corners on content surfaces. Rounded shapes are reserved for pills, circular icon buttons, and mobile bottom sheets.
- Playfair Display serif for headings, Inter for body/UI, Tenor Sans for the brand wordmark (`.font-brand`), Noto Sans Arabic for RTL.
- Generous whitespace, small uppercase tracked labels (`text-[10px]`–`text-[11px]`, `tracking-[0.14em]`–`[0.30em]`), ghost numerals (`01`, `02`, `03`).
- Photography/video-led hero and landing sections; UI chrome stays quiet.
- Honest commerce: no fabricated reviews, ratings, or demand signals. Proof data comes from real recorded events and submitted reviews, with visibility thresholds.

The wordmark and logo are image assets (`src/lib/assets.ts`), with a few literal text wordmarks in the review flow and checkout header.

---

## 2. Design Tokens

### 2.1 Color

Defined in `src/app/globals.css` (Tailwind v4 `@theme inline` + `:root`).

#### Brand palette (Tailwind utilities available)

| Token | Hex | Tailwind class examples | Role |
|---|---|---|---|
| Cream | `#f2ede6` | `bg-cream`, `text-cream` | Page background; light text on dark |
| Charcoal | `#0d0c0a` | `bg-charcoal`, `text-charcoal` | Primary ink, dark surfaces, primary buttons |
| Burgundy | `#722f37` | `bg-burgundy`, `text-burgundy` | Primary conversion CTA, wishlist/active accents, error-adjacent emphasis |
| Brass | `#c9a876` | `text-brass`, `border-brass`, `bg-brass` | Accent lines, focus rings, stars, progress, hover fill |
| Brass dark | `#7d6238` | `text-brass-dark`, `hover:bg-brass-dark` | Brass text on cream for legibility; charcoal CTA hover |

#### Semantic / shadcn-style tokens

| Token | Value | Usage |
|---|---|---|
| `--background` | `#f2ede6` | Body background |
| `--foreground` | `#1a1a1a` | Default text |
| `--card` / `--popover` | `#ffffff` | Cards/menus (storefront often uses warm ivory instead, see below) |
| `--primary` | `#0d0c0a` | Primary dark |
| `--primary-foreground` | `#f2ede6` | Text on primary |
| `--secondary` / `--muted` | `#e9e3da` | Muted surfaces, skeletons, image-placeholder bg |
| `--muted-foreground` | `#5c574f` | Secondary copy, labels, metadata |
| `--accent` | `#722f37` | Accent (burgundy) |
| `--accent-foreground` | `#f2ede6` | Text on accent |
| `--destructive` | `#dc2626` | Validation and error text |
| `--border` / `--input` | `#d8d0c4` | Hairline borders |
| `--ring` | `#c9a876` | Focus ring accent |

Other tokens: `--radius: 0.5rem` (base; most storefront rectangles use no rounding), `--sidebar-*`, `--chart-1..5` (`#722f37`, `#c9a876`, `#0d0c0a`, `#6b6b6b`, `#f2ede6`).

#### Hard-coded surface values used repeatedly

| Value | Where |
|---|---|
| `#faf7f2` | Warm ivory card surface: review cards, checkout cards, cart/order panels, size helper, review form product card, summaries; also glass utility base |
| `#f5f2ed` | Product gallery and related-product image placeholder background |
| `#ece7df` | Cart/checkout/order line-item thumbnail placeholder background |
| `#e8e2d8` | Landing arrival/category image container background |
| `#e3dbcd` | Art of Shoe image container background |
| `#e6dfd3` | Free-delivery progress track |
| `#5a4524` | VerifiedChip text on light surfaces |
| `#25D366` | WhatsApp floating button (third-party brand green) |
| `#7b1e3b` | Delivery map pin fill |

#### Shared CSS utilities / effects (`globals.css`)

- `.font-brand`: Tenor Sans uppercase, `letter-spacing: 0.35em`, stylistic sets `ss01`/`ss02`; Arabic override uses Noto Sans Arabic, `0.05em`.
- `.press`: press squash/stretch — on `:active` scales `1.05, 0.94` with a 0.24s overshoot curve; also transitions color/background.
- `.lift`: hover raises `translate3d(0, -3px, 0)` over 0.4s.
- `.glass` / `.glass-active`: frosted panel with inset highlight and soft shadow (`backdrop-filter: blur(28px) saturate(180%)`), reduced blur on mobile, solid `#faf7f2` fallback under `prefers-reduced-transparency: reduce` or unsupported `backdrop-filter`. Used mainly by admin/glass surfaces; storefront drawers use their own solid/translucent backgrounds.
- Keyframes: `fadeInUp` (language picker), plus admin-only `admin-rise`, `admin-arc`, `admin-late`, `admin-chart-grow`, `admin-draw`.
- `.category-img`: grayscale-at-rest to color-on-hover rule under `@media (hover: hover)`. Currently not referenced by a component.
- Reduced motion: admin shell kills all animation/transition durations; `.category-img` transition disabled. Component-level guards are handled in JS (see §5).

### 2.2 Typography

Loaded via `next/font/google` in `src/app/layout.tsx`, all `display: "swap"`:

| Variable | Family | Weights | Use |
|---|---|---|---|
| `--font-playfair` | Playfair Display | 400, 500 | Headings (`h1`–`h6` default), `font-heading` |
| `--font-inter` | Inter | variable | Body/UI (`--font-sans`, `html`) |
| `--font-tenor` | Tenor Sans | 400 | `.font-brand` wordmark treatment |
| `--font-arabic` | Noto Sans Arabic | 400, 500, 600 | RTL heading/body overrides |
| `--font-geist-mono` | (theme reference) | — | Declared in theme as mono; not loaded in root layout |

Rules:

- All headings default to Playfair in the base layer.
- `[dir="rtl"] h1..h6` switch to Noto Sans Arabic first (`var(--font-arabic), var(--font-playfair), serif`) and right-align.
- `[dir="rtl"] .font-brand` switches to Arabic with tighter tracking.
- Type recipes repeated across the UI:
  - Eyebrow: `text-[11px] uppercase tracking-[0.24em] text-brass-dark` (or `tracking-[0.2em]`–`[0.3em]`).
  - Primary heading: `font-heading text-4xl md:text-5xl` (landing/PDP) or `text-3xl md:text-4xl`.
  - Section heading: `font-heading text-2xl md:text-3xl`.
  - Body / secondary: `text-sm leading-6/7 text-muted-foreground`.
  - CTA button: `text-[11px] uppercase tracking-[0.2em]`, height `52px`.
  - Micro labels/meta: `text-[10px]`–`text-[11px] uppercase tracking-[0.12em]`–`[0.18em]`.

### 2.3 Layout, Spacing, Breakpoints

Standard Tailwind breakpoints (mobile-first): `sm 640px`, `md 768px`, `lg 1024px`, `xl 1280px`.

Recurring containers:

- Landing / PDP / navbar: `max-w-[1400px]` with `px-6 md:px-12` (sections) or `px-4 md:px-8 lg:px-12`.
- Checkout: `max-w-[1200px]`.
- Hero copy / Craft: `max-w-7xl`.
- Review form / order confirmation: `max-w-2xl` / `max-w-3xl`.
- Shop page: `container mx-auto px-4`.

Vertical rhythm: landing sections `py-20 md:py-28`; PDP top padding `pt-24 md:pt-28`; shop `pt-20 md:pt-24`; footer `py-16 md:py-24`; card padding `p-5`–`p-8`.

Primary structural breakpoints:

- Navbar switches desktop bar ↔ floating mobile pill at `md`.
- PDP becomes two-column (`[minmax(0,1.2fr)_minmax(0,1fr)]`, gap `lg:gap-16`) at `lg`; right column sticks at `top-28`.
- Reviews become sidebar (`320px`) + list at `lg`; review cards 2-col at `md`; mobile filter sheet only below `md`.
- Shop grid: 2 cols base, 3 at `md`, 4 at `lg`, gaps `gap-3 md:gap-5`.
- Checkout: form + sticky `420px` summary at `lg`; mobile sticky action bar below `md`.
- Footer: 1/2/4 columns at base/`sm`/`md`.
- Touch/mobile features: cart becomes bottom sheet below `md`; PDP sticky add-to-bag bar below `md`; review form submit bar fixed bottom on mobile, inline at `md`.

Safe areas: `env(safe-area-inset-top)` on mobile nav positioning; `env(safe-area-inset-bottom)` on cart/checkout/PDP/review mobile bars and bottom sheets.

### 2.4 Elevation, Borders, Shape

- Borders: 1px `border-border` (`#d8d0c4`) almost everywhere; featured quote uses `border-s-2 border-brass`; active category tab uses `border-b-2 border-brass`.
- Shadows: drawers/sheets `shadow-2xl`; nav mobile glass soft custom shadow; product heart chip `bg-white/80 backdrop-blur-sm`; most cards are flat (no shadow).
- Square aesthetic: product images `aspect-square` in shop cards; `aspect-[4/5]` in gallery/landing/related/recently viewed; review/checkout/order/accordion/buttons use sharp corners.
- Rounded exceptions: cards in chat widget (`rounded-xl`), mobile cart/review sheets (`rounded-t-3xl`), pill selects/pills (`rounded-full`), circular icon buttons, skeleton placeholders (`rounded`).

---

## 3. Design Laws / Rules Implemented

These are the behavioral rules actually expressed in code, with concrete locations.

1. **Editorial restraint / aesthetic-usability effect** — one warm palette, serif/sans pairing, hairline borders, sparse brass accents, dark video/image sections. No gradients-as-decoration; gradients only for image legibility scrims (hero, category card bottom, intro desktop).
2. **Fitts's law (target size)** — primary CTAs are `h-[52px]`; size buttons `h-[52px]`; review stars `52×52`; rating/filter pills `min-h-11` (44px); icon actions commonly `h-11 w-11` (HeartButton, cart close, gallery controls, lightbox, mobile dots). *Exceptions exist* (see §12).
3. **Hick's law (reduce choices)** — mobile sort/filter collapses into one bottom sheet; sort has only 3 options; arrivals capped at 5; search overlay previews max 8 results before “view all”; PDP shows one primary buy path (`Add to bag`) plus a secondary `Buy now`; accordions show one panel at a time; reviews switch from early layout (<3 reviews) to full filterable layout at 3+.
4. **Miller's law / chunking** — two-step checkout (Information → Review & confirm) with visible progress; 3 category tiles; 6 reviews per page; max 4 recently viewed shown (6 stored); PDP grid splits media/details ~55/45.
5. **Jakob's law (familiar patterns)** — fixed top navigation, slide-in cart drawer (from inline-end / bottom sheet on mobile), full-screen search overlay with live suggestions, lightbox with arrows/Escape, mobile sheet drag handle, native selects and range input.
6. **Von Restorff (isolation)** — burgundy is reserved for the main conversion action (cart checkout, place order, submit review) and active wishlist/destructive emphasis; charcoal is the default dark action/dark surface; `TopReview` inverts to a charcoal block inside a cream section; `FeaturedQuote` is marked with a brass start-border.
7. **Peak–end rule** — highest-effort moments are deliberately designed: order confirmation with drawn check, staged fade-up and numbered “What happens next”; review thank-you with drawn check, submitted snippet, WhatsApp share; add-to-bag label swap + fly-to-bag animation; cart undo toast.
8. **Feedback & system status** — every async/validation state has feedback: size error text + shake + focus/scroll to size grid, `aria-live` quantity updates, button loading spinners on order submit, review filter announcement live region, status `aria-busy`, disabled/loading opacity, optimistic wishlist with rollback.
9. **Doherty threshold / perceived speed** — immediate local state for cart, wishlist, filters; `LazyMotion` with `domAnimation` for feature bundles; CSS-only hover/active; drawer spring; search debounce 300ms with searching state; review list keeps old cards at 60% opacity during refetch; live view counts poll in background every 60s.
10. **Goal-gradient (conditional)** — `FreeDeliveryProgress` animates width toward threshold with `aria-live` label and cart cross-sell suggestion logic exists, but both are currently dormant because `FREE_DELIVERY_THRESHOLD = 0` makes the component return `null` and remaining amount zero. They re-activate automatically if the threshold is raised.
11. **Gestalt grouping** — common-region cards (review cards, checkout blocks, order card), consistent square shapes, brass bullet dots for reassurance lists, sticky sidebars visually group summary/actions, category/detail proximity.
12. **Consistency & RTL-correctness** — logical spacing/positioning (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`, `border-s-*`), mirrored arrows (`rtl:rotate-180`), `dir="ltr"` on prices, counters, stars, pagination markers and phone numbers.
13. **Honesty / no dark patterns** — proof hooks hidden below thresholds; JSON-LD `aggregateRating` only at 3+ reviews; no fake countdowns/stock; low-stock message only from real inventory `<= 3`; policy claims driven by owner-confirmed flags in `store-config.ts`.
14. **Progressive disclosure** — website nav “more” via mobile dropdown; PDP details/delivery/care accordions; mobile checkout order summary collapsible; size helper expands into suggestion card; review full layout only once enough data exists.

---

## 4. Application Shell & Global Chrome

### 4.1 Root layout (`src/app/layout.tsx`)

- `<html lang="en" dir="ltr">` initially; `I18nProvider` updates `lang`/`dir` from the `locale` cookie on the client.
- Fonts + `antialiased overflow-x-hidden`; body `min-h-full flex flex-col overflow-x-hidden`.
- Metadata: title template `"%s | Lyzane"`, description, OpenGraph/Twitter, canonical + language alternates all pointing at `https://lyzane.ma`, robots config, `theme-color #0d0c0a`.
- JSON-LD: `ShoeStore` (Fez, MA; social links) and `WebSite` with `SearchAction` to `/shop?search={search_term_string}`.

### 4.2 Client providers (`src/components/layout/client-providers.tsx`)

Wraps all routes with:

1. `SessionProvider` (next-auth)
2. `I18nProvider`
3. `LanguageSelector` (onboarding overlay, storefront only)
4. `VideoAutoplay` (global helper that calls `.play()` on all `<video>` elements and retries on DOM mutations; failure ignored)
5. `MetaPixel`, `GoogleAnalytics`
6. App content
7. `CustomerChat` (floating support widget, hidden on `/admin`)

### 4.3 Landing Intro (`IntroReveal`) — `/` only

- Full-screen fixed `z-[100]` charcoal overlay, shown initially and removed after **1200ms**.
- Desktop: `/images/intro.PNG` full-bleed `object-cover`, `quality={100}`, scale `1.04→1` + opacity fade over 1.2s `cubic-bezier(0.25,0.1,0.25,1)`, dark gradient scrim.
- Mobile: centered logo + title wordmark image fade-up (1s).
- Exit: whole panel slides up `y: 0 → -100%` over 1.2s `cubic-bezier(0.76,0,0.24,1)`.
- No reduced-motion branch (see §12).

### 4.4 Navbar (`Navbar.tsx`)

Fixed `z-50`. Two layouts:

**Desktop (`md+`)**
- `h-20`, container `max-w-[1400px]` (or full width on landing with centered container), `px-8`.
- Transparent over the landing hero; a charcoal background + bottom border fades in (`duration-500`) after scrolling past `innerHeight - 72` (with exit hysteresis at `innerHeight - 140`) to avoid flicker.
- Left: logo + wordmark images (height 32/24px) linking `/`.
- Center links (11px uppercase, tracking 0.15em, cream/70 → cream hover): Shop `/shop`, Our Story `/#philosophy`, Craft `/#craft`, Journal `/shop`.
- Right: search (opens modal), account icon button (currently no click handler), language dropdown (globe + `EN/AR/FR`; click-outside closes; dropdown anchored `right-0` in LTR, not mirrored), cart button with count badge.
- Badge: burgundy circular count (h-4 w-4, 9px), re-hydrated via `useSyncExternalStore` so SSR never flashes; pops from scale 1.4 → 1 over 0.3s (`EASE`) when count changes (skipped for reduced motion or initial hydration).

**Mobile (`< md`)**
- Floating rounded-full pill, `h-14`, outer padding `px-3 pt-[max(0.75rem,env(safe-area-inset-top))]`.
- Glass state: translucent `bg-charcoal/35` over hero; solid `bg-charcoal/88` when scrolled, menu open, or when `alwaysSolid` prop is used. 500ms transition on background/border/shadow.
- Left logo + wordmark (wordmark hidden under 360px). Right: cart button with badge (`h-10 w-10`, badge `min-w-4`), menu toggle (`h-10 w-10`, `aria-expanded`).
- Dropdown panel below pill: animated max-height/opacity over 300ms `cubic-bezier(0.22,1,0.36,1)`; `rounded-[24px]`, `bg-charcoal/72`, `backdrop-blur-md`; contains `SearchModal` trigger, stacked nav links, and language pills (`min-h-10`). Closes on link click, language pick, Escape, or pointer-down outside the nav.

`ShopLayout` (`/shop`, PDP, checkout, order, review) renders `<Navbar alwaysSolid />`; `/` renders the scroll-aware navbar.

### 4.5 Footer (`Footer.tsx`)

- Mobile: charcoal background; desktop (`md+`): cream background; top border.
- 4-column grid (`1 / 2 / 4` cols): brand (logo, tagline, description), Shop links (`/shop`, `?category=loafers`, `?category=oxfords`), Help (`/#philosophy`, `/checkout`, shipping text), Stay Connected (email input + subscribe button, Instagram, Facebook).
- Bottom bar: copyright + Privacy/Terms links (`href="#"` placeholders).
- Newsletter form has no submit handler/state.
- Text color adapts per breakpoint (`text-cream/*` → `md:text-muted-foreground`).

### 4.6 Language Onboarding Overlay (`LanguageSelector.tsx`)

- Shown once when no `locale` cookie exists; never on `/admin`. Fixed full-screen `z-[200]` charcoal.
- Centered logo/wordmark, “Choose your language”, three large bordered rows (flag emoji, localized name, English label, chevron `›`) for `en`, `ar`, `fr` (config order: en, ar, fr).
- Rows stagger in with `fadeInUp` at 0.4 + i×0.1s; brand block at 0.2s for 0.6s.
- Selecting sets the locale cookie (365 days via `I18nProvider.setLocale`), fades overlay (`opacity-0` over 400ms), unmounts after 400ms.
- Switching in-session is also available in the navbar (desktop dropdown / mobile pills).

### 4.7 Search (`SearchModal.tsx`)

- Trigger button opens a full-screen `z-[150]` charcoal/95 overlay with `backdrop-blur-sm`.
- Locks body scroll; focuses input after 150ms.
- Input row with search icon, underline border, close X (`w-8 h-8`).
- Debounced (300ms) fetch `/api/products?search=…&limit=8&hideOos=1`; handles stale responses with cancel flag.
- States: idle hint (“type to search”), searching, no results, results list (thumbnail/placeholder monogram, name, category, price, hover row), “View all” footer → closes and navigates `/shop?search=…`; Enter also navigates.
- No Escape handler/focus trap/backdrop-click close in current implementation (close via X or navigation).

### 4.8 Customer Chat (`CustomerChat.tsx`, `MessageList.tsx`)

- Fixed bottom-right `z-50`, storefront only (hidden if pathname starts `/admin`).
- Closed state: vertical stack of WhatsApp round green button (`p-3`, links to `wa.me/<NEXT_PUBLIC_WHATSAPP_NUMBER>`) and chat round charcoal button (`p-4`, `aria-label="Open chat"`).
- Session bootstrap: `GET /api/chat/session` → `customerId`; conversation id `conv_<customerId>`.
- First open without saved name: compact 320px card (`rounded-xl`, charcoal header) asking for name; saved to cookie `chat_customer_name` (365 days, `SameSite=Lax`). Previous conversation count notice from `/api/conversations`.
- Open chat: 320×450 panel, rounded-xl, shadow; header shows “Chat with us”, connection dot (burgundy when connected, brass otherwise), minimize (collapses body) and close.
- Bubbles 80% max width, radius 2xl: own charcoal/cream right-aligned, other muted left-aligned with sender name in brass-dark; timestamps; last own message shows `Delivered`/`Seen`.
- Composer: auto-growing textarea (max-h-20), send button disabled when empty/sending; Enter handling via `useChatMessages`.
- Strings are English-only and layout is physical right/bottom (not RTL-adapted).

---

## 5. Motion & Animation System

### 5.1 Shared motion tokens (`src/lib/motion.ts`)

| Constant | Value |
|---|---|
| `EASE` | `cubic-bezier(0.25, 0.1, 0.25, 1)` |
| `durations.feedback` | `0.25s` |
| `durations.hover` | `0.35s` |
| `durations.reveal` | `0.9s` |
| `durations.progress` | `0.6s` |
| `durations.draw` | `0.7s` |
| `durations.fly` | `0.6s` |
| `STAGGER` | `0.1s` |
| `drawerSpring` | spring `{ damping: 30, stiffness: 300 }` |
| `tiltSpring` | `{ stiffness: 150, damping: 20 }` |

Landing components also define local `EASE = [0.22, 1, 0.36, 1]` (soft ease-out) for scroll reveals and image zooms. `motion/react` is used with `LazyMotion features={domAnimation}` and `MotionConfig reducedMotion="user"` in `ProductDetail`, `CartDrawer`, and `OrderConfirmation`; `ProductDetail` adds `strict` to enforce `m.*` usage.

### 5.2 Motion inventory

| Surface | Behavior | Timing / easing |
|---|---|---|
| Intro overlay | Panel slide-up; desktop image zoom/fade; mobile logo fade-up; exits after 1.2s | 1.2s `[0.76,0,0.24,1]` / 1.2s `EASE` / 1s `EASE` |
| Hero (`HeroCarousel`) | Title image fades up; CTA fades in after 1s; arrow nudges on hover | 1.2s `EASE`; 1s + 1s delay |
| Navbar scroll | Background/border opacity; mobile pill bg/border/shadow | `duration-500` |
| Navbar cart badge | Scale pop | 1.4→1, 0.3s `EASE` |
| Mobile menu | max-height + opacity expand/collapse | 0.3s `cubic-bezier(0.22,1,0.36,1)` |
| Landing scroll reveals | `whileInView` y/opacity, `once: true` | 0.7–1s, stagger 0.08–0.12s, margin −80/−100px |
| New Arrivals | Active card scale/opacity/y on desktop; progress rule width; image hover zoom; auto-advance every 6s while in view | 1.1s container / 900ms image / 1s progress |
| Category tiles | Image zoom `1 → 1.045`, charcoal tint fade, text lift, rule grows, arrow slides | 700–1100ms |
| Art of Shoe / Craft copy | y 30 → 0, opacity on once-in-view | 1s / 0.8s (+0.2 delay) |
| Craft video | Lazy source attach at 200px rootMargin; play/pause by visibility; off for reduced motion | — |
| Language overlay | `fadeInUp`, staggered options, 400ms fade-out | CSS keyframes |
| Product gallery tilt | Pointer-driven rotateX/rotateY ±6°, scale 1.01, radial glare follows cursor; custom RAF spring | stiffness 150, damping 20, mass 0.5 |
| Gallery mobile scroll | CSS snap; dots animate width | 300ms |
| Star rating fill | Bars animate width from 0 when in view | 750ms `EASE` |
| Accordion | Height + opacity | 0.3s `EASE` |
| Size validation | Horizontal shake `[0,6,-6,4,-4,0]` | 0.3s |
| Wishlist heart | Tap scale 0.96, heart pop 1→1.25→1, border ring expands/fades | 0.4s / 0.45s `EASE` |
| Add to bag | Label crossfade/slide | 0.25s `EASE` |
| Fly-to-bag | Image clone flies from PDP main image to cart target along a curved-ish path, scales down | 600ms `EASE` |
| Cart drawer (desktop) | Slide from inline-end (`x: 100% → 0`), backdrop fade | `drawerSpring`; backdrop 0.25s |
| Cart sheet (mobile) | Slide up from bottom, drag-to-dismiss handle | `drawerSpring`; close if offset >120px or velocity >500 |
| Cart item enter/exit | Fade + y shift, stagger capped at 0.2s | 0.25s `EASE`, delay i×0.05 |
| Review filter sheet | Backdrop fade + panel slide-up y 48/opacity; close y 32 | `drawerSpring`; 0.2s backdrop / 0.18s exit |
| Review list refetch | Grid opacity 0.6 while pending | `duration-200` |
| Free-delivery progress | Width transition | 0.6s `EASE` (inactive at threshold 0) |
| Order confirmation | Blocks fade-up at delays 0.3, 0.4, 0.5, 0.6, 0.75, 0.95; steps stagger 0.1s after 0.85 | 0.5–0.63s `EASE` |
| Draw check | Circle draws, then check draws with delay | 0.7s then 0.5s (+0.45s) |
| Review thank-you | `DrawCheck` on completion/already | same |
| `Reveal` helper | Scroll reveal y 24 → 0 | 0.9s `EASE` |
| CSS interactions | `.press` active squash, `.lift` hover raise, thumbnail opacity/scale hovers | 0.24–0.7s |

### 5.3 Reduced-motion contract

- `MotionConfig reducedMotion="user"` applies to motion transitions inside PDP, cart, order confirmation.
- Explicit `useReducedMotion()` checks: hero intro, navbar badge, review summary bars, review list/filter sheet, cart drawer/drag, PDP accordion/shake/tilt/fly-to-bag/scroll behavior, gallery scroll/tilt, landing sections, `Reveal`, `DrawCheck`, `AddToBagButton`, `HeartButton`, `FreeDeliveryProgress`, chat auto-scroll (`instant` vs `smooth`).
- Some CSS hover effects carry `motion-reduce:*` classes (`transition-none`, `scale-100`, arrow translation).
- Not guarded: `IntroReveal` (full 1.2s overlay), `CraftSection` text reveal animation, CSS keyframe entrances in `LanguageSelector`, and ordinary color transitions (acceptable). Admin has a global reduced-motion kill switch.

---

## 6. Route-by-Route Anatomy

### 6.1 Landing page `/` (`src/app/page.tsx`)

Composition:

```
IntroReveal (1200ms overlay, homepage only)
  Navbar (transparent over hero → solid on scroll)
  main
    HeroCarousel
    LandingSections
      NewArrivals
      ArtOfShoe (#philosophy)
      CategoryTriptych
      CraftSection (#craft)
  Footer
  Analytics (Vercel)
  SiteTracker
```

#### HeroCarousel
- Single full-viewport `h-[100dvh]` muted looping autoplay hero video (Cloudinary MP4, poster frame), `object-cover object-[center_70%]`, picture-in-picture disabled.
- Horizontal dark scrim left-to-right; centered content: sr-only `h1`, title image (height 40 / 80 / 120px responsive), brass-outlined “Explore collection” button → `/shop` with arrow slide on hover.
- CTA delay 1s so intro reveal clears.

#### NewArrivals (`#new-arrivals`)
- Fetches newest 5 in-stock products (`/api/products?sort=newest&limit=5&hideOos=1`) and landing media slots `arrivals-01..05` from `/api/landing-media`.
- Only renders media-backed slots; hides section entirely once media has loaded with zero renderable items. `aria-busy` while loading.
- 5-card carousel:
  - Mobile: horizontal snap row (`78vw` cards, gap 4), dots (`h-10 w-10` touch targets), manual swipe updates active via scroll position.
  - Desktop (`md+`): all cards in one flex row (`flex-1`, gap 6); active card full scale/opacity, neighbors recede (`0.985/0.82`, then `0.97/0.62`, y 6/10px); arrows in header; thin progress rule with brass fill; `01 / 05` counter; ghost active index `01`.
- Auto-advances every 6000ms only when in view (IntersectionObserver 0.35), not reduced motion, not paused; pauses on hover, focus-within, touch.
- Card: `aspect-[4/5]` image with 900ms hover zoom, hover bottom gradient; name (Playfair 1.35rem), price `DH` (`dir="ltr"`), links to product page or `/shop` if no product match.
- Uses `useLandingText` so admin/cms copy overrides apply per locale (falls back to i18n).
- CTA “View all” underlined text link → `/shop`.

#### ArtOfShoe (`#philosophy`)
- Two-column (`lg`) editorial block: left copy (max 420px) with eyebrow, large serif headline, body, outlined CTA; right `aspect-[4/5]` image (max 460px) with layered fallbacks: `/api/landing-media` slot `art-of-shoe` → deterministic Cloudinary slot URL → `/images/artoftheshoe.jpeg` → monogram `M`.
- Copy reveal on scroll (once).

#### CategoryTriptych (`#categories`)
- Three category tiles from `LANDING_CATEGORIES`: Tuxedo (`/shop?category=tuxedo`), Moccasin (`/shop?category=moccasin`), Accessories (`/shop?category=accessories`).
- Mobile snap carousel (`82vw` cards) with dots; desktop 3-col grid.
- Tile: `aspect-[4/5]`, media from `category-<id>` slot or fallback slot image, hover zoom + dark tint, bottom gradient scrim, number `01–03` top-left, serif label, hairline rule expanding and arrow sliding on hover.
- Staggered reveal (0.12s).

#### CraftSection (`#craft`)
- Full-bleed dark media section, `min-h-[70vh] md:min-h-[80vh]`, ghost numeral `03` top-right, charcoal/60 overlay.
- Media from `craft-poster` slot; defaults to Cloudinary craft video. Optimizes Cloudinary URLs with `ac_none,vc_auto,q_auto:eco,w_720/1280,fps_24` and mobile/desktop `<source>` variants; sources only attached after intersecting (rootMargin 200px); plays only when in view and not reduced motion, pauses otherwise; if media is an image renders `<Image>`.
- Copy: serif heading, cream/55 body, underlined CTA → `/shop` with hover brass/arrow motion.

### 6.2 Shop / Collection `/shop` (`shop/page.tsx`, `ShopContent.tsx`)

- Server page reads URL `searchParams` (`category`, `search`, `sort`, `minPrice`, `maxPrice`, `size`), resolves server locale for heading/subtitle metadata, wraps grid in `<Suspense fallback={ShopSkeleton}>` keyed by filter JSON (re-renders server content on URL change).
- Header: collection title (Playfair `text-2xl md:text-3xl`), subtitle or `Search results “query”`.
- **Category tabs**: horizontal wrap row with bottom hairline; active tab charcoal with 2px brass underline (`-mb-[1px]`), inactive muted → charcoal hover. Categories come from DB distinct values (sorted alphabetically).
- **Filter/sort row**:
  - Active search chip: charcoal pill with query and X clear button (`aria-label`).
  - Sort select (newest / price asc / price desc), styled rounded-full pill with uppercase 12px label; change updates URL (`sort=""` for newest).
  - Size select when sizes exist, with “Any size”.
  - Price min/max numeric inputs (`w-24`, rounded-full pills), “Apply” submits both after normalizing non-negative finite values; invalid input clears.
  - “Clear filters” underlined link appears if any filter/sort/search active.
- URL sync uses `router.replace(..., { scroll: false })`, omitting empty params; server refetch then re-renders.
- **Grid**: 2 / 3 / 4 cols, gap `3 md:5`, 24 products per page.
  - Empty state: centered muted copy.
  - Sparse state (<4 products): dashed-border placeholder card with package icon and “more arriving / new styles” copy.
  - “Load More” button: bordered charcoal uppercase, appends next page from `/api/products?page=…&limit=24&hideOos=1`, disabled/opacity-50 while loading. Errors are silent and keep the button to retry.
- Meta `Search` event fires once per query value change.
- ProductCard (`ProductCard.tsx`):
  - Square (`aspect-square`) image, coverImage → first image → monogram fallback; whole image is link; hover zoom 105% 500ms.
  - Wishlist heart chip top-right (`bg-white/80 backdrop-blur-sm`), visible always on mobile, hidden until hover on desktop; optimistic toggle with server sync and rollback on failure; `aria-pressed`.
  - Content: uppercase category, name (1 line clamp, hover brass), price + like count.
  - Add-to-cart: if product has sizes, shows size chip picker first; otherwise direct add. Desktop hover reveals actions block. Button label swaps to “Added” with green background for 2s; fires Meta `AddToCart`; uses `ensureItem` (idempotent add of one unit; never increments existing line).
  - All sizes/selected state are local to card; clicking buttons stops propagation so card link isn’t followed.

### 6.3 Product Detail `/shop/[slug]` (`shop/[slug]/page.tsx`, `ProductDetail.tsx`)

- Legacy ObjectId URLs redirect to canonical slug URL. `trackProductView` fires server-side (fire-and-forget) to record a real `product_view` event.
- Server loads product, same-category related products, proof (`viewsLastHour`, `views24h`, `sold30d`), review stats, first review page, and top review in parallel. `ReviewsSection` streams inside Suspense with a pulse skeleton.
- `ProductDetail` wraps with `LazyMotion strict` + `MotionConfig reducedMotion="user"`.

#### Layout & content
- `main bg-cream pb-28 md:pb-16`; container `max-w-[1400px] px-4 pt-24 md:px-8 md:pt-28 lg:px-12`.
- Breadcrumb: Shop / category / product, 11px uppercase, muted, links hover charcoal.
- Two-column grid `lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-8 lg:gap-16`:
  - **Left:** ProductGallery (desktop thumbnails + tilt main; mobile snap carousel), with mobile-only wishlist heart overlaid top-right of gallery. (`right-4 top-4` physical).
  - **Right (sticky `lg:top-28`):**
    - Eyebrow category in brass-dark + `RatingLink` (shown if count ≥ 1; fractional stars, average, count; scrolls to `#reviews`).
    - Product name `font-heading text-4xl lg:text-5xl`.
    - Price `text-xl` + sold-out label in burgundy uppercase if unavailable.
    - `FeaturedQuote` if top review exists and count ≥ 3 (truncated 120 chars, brass start border, link to `#reviews`).
    - Delivery/returns strip: free delivery claim + returns days (owner flags), 10px uppercase, hairline top/bottom.
    - **Proof strip** (real data only):
      - `viewsLastHour > 0` → pulsing brass dot + localized `viewedLastHour` (refreshed every 60s from `/api/products/[id]/views`, also on tab becoming visible).
      - else lifetime `viewCount` only if ≥ 20 (`PROOF_MIN_LIFETIME_VIEWS`).
      - saves only if `likeCount` ≥ 5 (`PROOF_MIN_SAVES`).
      - sold30d only if ≥ 3 (`PROOF_MIN_SOLD_30D`).
      - If no item passes threshold, strip omitted entirely.
    - “Hand-stitched in Fez” microcopy.
    - **Color swatches** (when product has >1 colors): circular swatches (40px) filled with color hex; active ring charcoal offset cream; disabled/unavailable colors dimmed with diagonal slash; selecting resets size + size error; `aria-pressed`, title/name.
    - **Size selection**:
      - Header label + “Size guide” underlined button.
      - `SizeHelper` card (`#faf7f2` border): slider 25.5–28.5cm step 0.1 (min/max derived from `FOOT_LENGTH_TO_EU_SIZE`), brass accent; shows selected foot length, suggested EU size, availability status (burgundy if unavailable), and “Select size EU X” action if available. Picking a product size snaps slider to that size’s representative cm; manual slider override is scoped to that selected size.
      - Owner-confirmed mapping: EU 40 → 25.5–26.4cm (click 26.0), EU 41 → 26.5–27.0 (26.8), EU 42 → 27.1–27.8 (27.4), EU 43 → 27.9–28.5 (28.3). Out-of-range lengths resolve to nearest available numeric size; if the exact size is unavailable, nearest available numeric size is recommended.
      - Size grid `grid-cols-5 sm:grid-cols-6 gap-2`, each `h-[52px]`; unavailable: muted bg, 30% text, line-through, disabled; selected: charcoal border + subtle wash; if size error pending, unselected buttons get burgundy/50 border. Error shakes grid and scrolls it into view on mobile; `aria-live` region states “select a size” or low-stock warning (≤3 units for selected size/size).
    - **CTAs**: row with `AddToBagButton` (charcoal `h-[52px]`, label swap to “Added” for 2s, `aria-live`) + desktop-only `HeartButton` (52px square, burgundy filled/outline when liked, tap/pop/burst motion). Below: full-width outlined “Buy now” (`h-[52px]`) → adds item and routes `/checkout`. Sold-out disables both.
    - WhatsApp question link; if selected size exists but unavailable, a burgundy “Notify me on WhatsApp” link with prefilled size request.
    - Reassurance box (`#faf7f2`, border): bullet list (brass dots) of owner-confirmed policies: pay on delivery, 14-day returns, free delivery claim, delivery window, WhatsApp confirmation.
    - Accordions (single-open, default “Details”): Details (description + category), Delivery & Returns, Care. Button `min-h-[52px]`, `aria-expanded`/`aria-controls`, chevron rotates 180°; panel animated height/opacity with `role="region"`.
- **Reviews section** injected after the grid, followed by Related products (4-col, `aspect-[4/5]`, hover zoom + name brass) and RecentlyViewed.
- **Recently viewed**: product writes current item to localStorage `lyzane_recently_viewed` (max 6, deduped, newest first); section displays up to 4 other recent items in 2/4 grid, hidden if none or feature flag off. Not shown in related grid.
- **Mobile sticky bar** (`md:hidden`, z-40): appears when inline CTA is out of view (IntersectionObserver threshold 0.15) AND scrollY > 35% of viewport height; hidden while size guide is open. Shows price + selected size (or “select a size” prompt) + Add to bag button action and label state. Slides translate-y with 300ms transition. Safe-area bottom padding. `aria-hidden` when off.
- **Size guide modal**: `z-[100]` centered dialog, backdrop button, close button, Escape closes and restores focus to trigger; focus trap (Tab cycling). Body scroll is not locked while open. Displays static `/images/guide_size.PNG`.
- **Fly-to-bag**: on add (not reduced motion), clones main image, animates via Web Animations API 600ms `EASE` to visible `[data-cart-target]` (desktop or mobile cart button), scaling down and fading, then removes clone.
- **Structured data**: Product JSON-LD with offers (MAD, InStock/OutOfStock); `aggregateRating` + up to 5 reviews only when review count ≥ 3 (`REVIEW_MIN_COUNT`).

#### ProductGallery (`ProductGallery.tsx`)
- Desktop: thumbnail rail 72px wide (`aspect-[4/5]`, active charcoal border, inactive 60% opacity) + main `aspect-[4/5]` image.
  - Main image is a click target opening fullscreen; zoom icon top-right (44px); counter pill bottom-left `1 / N` (`dir="ltr"`).
  - Cursor tilt on main image (`(hover: hover) and (pointer: fine)` and not reduced): rotate ±6°, scale 1.01, radial highlight follows pointer using custom RAF spring (stiffness 150, damping 20, mass 0.5, dt capped at 0.032s). On leave settles back to center.
- Mobile: horizontal snap carousel (`snap-x snap-mandatory`, hidden scrollbar), full-width `aspect-[4/5]` slides, tap opens fullscreen; dot buttons `h-11 w-11` with active pill widening to 18px.
- Fullscreen lightbox portal to `document.body`: z-[100] black/95, top-right close (44px), left/right 44px arrows when multiple, bottom counter, `Escape`/`ArrowLeft`/`ArrowRight` keyboard controls, body scroll locked while open. No focus trap.

### 6.4 Reviews on PDP (`src/components/reviews/*`)

Thresholds (all in `store-config.ts`): full layout at **3+** reviews (`REVIEW_FULL_LAYOUT_MIN`), rating link at **1+**, fit meter at **3+ fit responses**, tag chips only for tags with **2+** occurrences (`TAG_MIN_COUNT`), page size **6** (`REVIEWS_PAGE_SIZE`).

- **Section container** (`ReviewsSection.tsx`): `mt-16 border-t pt-14`, `[content-visibility:auto]` with `contain-intrinsic-size: auto 900px`, scroll margin `96px`, `id="reviews"`.
- **0 reviews**: centered box (`#faf7f2`) with 5 muted brass stars, empty title/body, no fake score.
- **1–2 reviews (early layout)**: eyebrow “early reviews”, heading, 2-col simple `ReviewCard` grid, note that more reviews are coming. No average, no filters, no sidebar.
- **3+ reviews (full layout)**:
  - Header: eyebrow, serif title with product name, trust line with shield icon (“only verified buyers / no incentives” style copy from locales).
  - Layout: sidebar `320px` sticky (`lg:top-28`) + main list (`lg:gap-16`); on mobile the summary sits as a bordered card above the list.
  - **ReviewSummary**: giant average (Playfair 6xl/7xl), fractional brass `Stars`, “based on N reviews”; distribution rows 5→1 stars as buttons (`min-h-11`) that toggle rating filter; row is a mini bar chart `[1.25rem_1fr_2rem]` with brass fill animating from 0% to pct when in view (750ms `EASE`, instant for reduced motion); pressed row gets brass/15 wash; screen-reader label per row.
  - **FitMeter**: only when enough responses; horizontal axis with center band (30–70%) shaded brass/15, marker at `((true*0.5 + large)/total)*100` positioned with logical `insetInlineStart` and RTL-aware transform; labels “Runs small / True to size / Runs large”; sentence with count; `role="img"` aria label.
  - **TagChips**: tags with count ≥ 2 shown as horizontal scrollable row on mobile, wrapping on desktop; buttons `min-h-11` with label + localized count; click toggles tag filter; active charcoal.
  - **ReviewList**:
    - Top row: showing count text + active filter chips (rating `N ★`, tag label; each removable, `min-h-11`, charcoal background), and desktop sort select (pill, Recent / Highest / Lowest).
    - Mobile actions row: two equal buttons “Sort” and “Filter” with icons (`min-h-11`), filter button shows active-count badge and is the focus return target after sheet closes.
    - Live region announces current listing state (all / by rating / by tag / both).
    - List grid 1/2 cols, gap 5; refetch on sort/rating/tag change uses `useTransition` fetch `/api/reviews?…`, keeping old cards at 60% opacity until resolved; abort on unmount/change; error state with retry; no-match empty state with “clear filters” if active.
    - Top review (if any) is rendered above the grid via `TopReview` (charcoal card, large serif blockquote, quote watermark, brass label, dark VerifiedChip).
    - “Show more (6)” full-width on mobile / inline on desktop, `min-h-[52px]`; appends deduped reviews, focuses first newly loaded card (id `review-<id>`, tabIndex -1) without scroll jump beyond nearest.
    - `ReviewCard`: ivory card border p-6; top row fractional stars + relative date; text 15px/leading-7, clamped to 4 lines on mobile only when >150 chars with `aria-expanded` Read more/less (desktop shows full); tag chips; merchant reply block with brass start border on cream; footer name + `city · Size N`; light `VerifiedChip` (shield icon, brass tint, `#5a4524` text).
    - **Mobile sort/filter sheet**: rendered via `createPortal` to `document.body` (z-[80], `md:hidden`) to escape `content-visibility` clipping on iOS. Backdrop `bg-charcoal/35` full screen; panel bottom sheet `rounded-t-3xl`, `max-h-[85dvh]`, `overflow-y-auto`, `overscroll-contain`, `touch-pan-y`, safe-area bottom padding, drag handle bar. Sections: Sort (3 pill buttons), Rating (All + 5→1 stars), Tags (All + 5 tags), Done button (burgundy, 52px). Locks both body and documentElement overflow; traps Tab; Escape/backdrop/close/Done close; on close returns focus to filter button. Spring slide-up / quick 0.18s exit; reduced motion uses opacity.
- Formatting helpers in `review-utils.ts` use `Intl` with active locale (`formatNumber`, `formatOneDecimal`, `formatRelativeDate`).

### 6.5 Write a Review `/review` (`src/app/(shop)/review/page.tsx`)

Mobile-first, shell-free (still inside shop layout, so navbar/footer present; page itself is max-w-2xl with its own small `LYZANE` wordmark).

- Token comes from `?token=…`; calls `GET /api/reviews/context?token=…` with abort; phases:
  - `loading` (skeleton blocks + status live text)
  - `invalid` (error box with title + alert)
  - `form`
  - `done` / `already` (thank-you / already submitted)
- Focus moves to the heading on phase change (`tabIndex=-1`).
- **Form phase**:
  - Heading, intro copy, product summary card (thumbnail, product name, ordered size/date line localized, Verified purchase chip).
  - **Rating** (required): radiogroup of five 52×52 square star buttons, brass active fill; roving tabindex (`aria-checked`, arrows/Home/End with RTL-aware horizontal arrows); live word feedback under group + `aria-describedby`; validation error.
  - **Fit** (optional): radiogroup of 3 equal buttons (Runs small / True to size / Runs large), `min-h-12`, charcoal selected; roving tabindex arrows/Home/End; clicking selected clears selection; hidden input; sr-only live echo.
  - **Tags** (optional multi-select): 5 toggle chips (`aria-pressed`), `min-h-11`, charcoal selected, hint shows count (5).
  - **Review text** (required): textarea min 5 / max 1200, rows 5, min-h 140px, live character counter `count / 1200` localized, error handling, `aria-invalid`/`aria-describedby`.
  - **Name** (required, 2–80, prefilled from order suggestion) + **City** (optional, max 80) side-by-side at `sm`; autocomplete attributes.
  - Reassurance bullet line.
  - Submit area: single block that is fixed bottom on mobile (`z-30`, translucent cream/95 blur, safe-area padding) and inline/static at `md+`; burgundy 52px button with submitting label/disabled state; form-level error alert above button.
  - Client validation on submit; focuses first invalid field (stars / name / textarea).
- **Done screen**: centered ivory card with `DrawCheck` (80px), serif thank-you with first name, body, submitted review snippet card (stars, first line truncated at 140 chars, name), two stacked buttons: WhatsApp share (outlined, prefilled product + URL) and Browse collection (charcoal → brass-dark hover).
- **Already screen**: same structure with `DrawCheck`, “already submitted” copy, share/browse actions, no snippet.
- Reuses global stars/verified components; full responsive padding with bottom padding reserved for mobile submit bar.

### 6.6 Cart Drawer (`CartDrawer.tsx`)

- Triggered from navbar desktop/mobile cart buttons (also target of fly-to-bag via `[data-cart-target]`).
- Backdrop `z-50 bg-charcoal/50` fades 0.25s; click closes. Locks body scroll while open; Escape closes; focus moves to close button on open; Tab trap cycles within the visible panel (`[data-cart-panel]`), handling dual desktop/mobile panels by choosing visible `offsetParent`.
- **Desktop** (`md+`): right/inline-end drawer, `w-full max-w-[460px]`, `inset-y-0 end-0`, ivory `#faf7f2`, shadow-2xl, spring slide from `x: 100%`.
- **Mobile** (`<md`): bottom sheet `h-[92dvh]`, `rounded-t-3xl`, top drag handle (10×1 rounded bar), drag-to-dismiss via pointer on handle (`drag="y"`, elastic bottom 0.5, closes if offset >120px or velocity >500), spring slide from `y: 100%`. Safe-area bottom padding in footer.
- Header: count title `Your bag (N)` (11px uppercase) + close button `h-11 w-11`.
- Body:
  - `FreeDeliveryProgress` + upsell suggestion (currently dormant at threshold 0; suggestion fetched from newest 24 products excluding cart IDs, prefers items near/adjusting remaining amount; shows thumbnail/name/price/view or add button).
  - Undo banner after removal (`remove · item`, “Undo” underlined), 4s auto-dismiss; removal is immediate and restorable with original quantity.
  - Empty state: serif “Your bag is empty”, outlined 52px “Browse collection” link, quick category links (Tuxedo/Moccasin/Accessories).
  - Items list (animated enter/exit): 80×100 thumbnail or `M` monogram on `#ece7df`; name, size, price; quantity stepper bordered group with minus/plus (`h-8 w-8` buttons, `aria-live` count); remove link `min-h-11`; qty clamped 1..50, going below 1 removes; keyed by `productId-size`.
- Footer: subtotal row, free delivery note (with threshold number substitution), WhatsApp confirmation note if enabled; full-width 52px burgundy checkout button (`Checkout · total DH`) → `/checkout` and closes; secondary “Continue shopping” closes. Button disabled? no, just link.
- Persistence: Zustand store `lyzane-cart` (localStorage), `syncPrices` helper exists in store.

### 6.7 Checkout `/checkout` (`checkout/page.tsx`)

- `main bg-cream pb-28 md:pb-16`; custom slim header (back to bag link with arrow `rtl:rotate-180`, centered “Lyzane”, WhatsApp link) rather than the global navbar actions (global navbar/footer still wrap the route via shop layout, so visual context includes it; the page adds its own header strip inside).
- Meta `InitiateCheckout` fires once when items exist.
- Empty-cart state: centered title, message, burgundy “Browse shop” button.
- Redirecting state: centered spinner + loading text.
- **Progress indicator**: two-step track (1 Information, 2 Review & confirm). Active step outlined circle with number; completed step filled charcoal with check; connector line charcoal when passed; step 1 clickable to go back; mobile-only text `Step X of 2 — label`. Labels 11px uppercase tracked.
- **Mobile order summary**: bordered ivory collapsible button (min-h 52px) showing total + chevron rotates; expands item list + totals.
- Form (`noValidate`, grid 1 col, `lg:[minmax(0,1fr)_420px] gap-14`):
  - **Step 1**:
    - Card `border-charcoal bg-[#faf7f2] p-5 md:p-6`, step badge + “Information”.
    - Fields: Full name (required), Phone (required, pattern `^\+?[\d\s()-]{6,}$`, `dir=ltr` on review display), Email (optional, validated if present), Address textarea (required, min 5 chars). Inputs `h-12`, white bg, base 16px on mobile / 14px desktop to avoid iOS zoom, focus ring brass, error border red with inline alert under field, `aria-invalid` + `aria-describedby`.
    - Delivery map: dynamically imported Leaflet map (`ssr: false`, pulse skeleton), 180px mobile / 256px desktop, custom burgundy SVG pin, default center Casablanca `33.5731, -7.5898`, click-to-drop pin, “Use my location” button (`min-h-11`, top-left over map, geolocation high accuracy 8s timeout, errors silent) re-centers map animated.
    - Actions: 52px charcoal “Continue to review” (→ validates name/phone/email/address then step 2, scrolls top smooth) + no-payment note. Desktop sidebar also has continue button.
  - **Step 2**:
    - Card step badge “Review & confirm” + Edit link (back to step 1). Contact card and delivery address card (white/60). Order summary + FreeDeliveryProgress; error alert; reassurance bullet list (policies + no payment); Edit outlined button + burgundy Place order button (desktop inline; mobile in sticky bar).
  - **Desktop sidebar** (`lg:block`, sticky `top-28`): ivory bordered card with order summary (items thumbnail 56×72, size · qty, line total; subtotal, total), progress, step action button, reassurance list, error.
  - **Mobile sticky bottom bar** (`md:hidden`, z-40): translucent cream/96 blur, total label/amount + 52px primary button (charcoal continue on step 1, burgundy place order on step 2) + inline error on step 2; safe-area padding.
  - **Submission**: POST `/api/orders` with contact, delivery location `{lat,lng,address}`, items; handles `OUT_OF_STOCK`, `SIZE_REQUIRED`, generic 400 error message, network failure localized error; On success clears cart, sets redirecting, `router.replace('/order/<id>')`.
- Validation messages are translation keys resolved at render time.

### 6.8 Order Confirmation `/order/[id]` (`order/[id]/page.tsx`, `OrderConfirmation.tsx`)

- Server fetches sanitized public order fields (including phone), calls `notFound()` if invalid/missing; `PurchaseTracker` fires purchase analytics; renders `OrderConfirmation` with locale.
- Layout: centered `max-w-3xl px-4 pt-28 md:pt-32`, cream background.
- Hero: `DrawCheck` (72px SVG, circle then brass check drawing), staged blocks:
  - Eyebrow “Order received · #SHORTID” (`last 6 of _id`, uppercase) at 0.3s
  - Serif “Thank you, {firstName}” at 0.4s
  - WhatsApp confirmation note at 0.5s (`checkout.confirmBeforeShipping`)
- Order card (ivory border, p-6/8, delay 0.6s):
  - Header: “Order” label, `#SHORTID`, localized full date, status pill using `statusConfig[status].color` and localized `order.status.<status>`.
  - Line items: 56×72 thumbnail or monogram, name, `Size: X · Qty: N`, line total.
  - Totals: subtotal, total.
  - Delivery address block.
- “What happens next” heading + ordered list of 3 numbered circles, each slide-up staggered 0.1s starting 0.85s.
- WhatsApp order-confirmation flow (automatic, no admin intervention):
  - Store number comes from `NEXT_PUBLIC_WHATSAPP_NUMBER` (`.env` / `.env.local` / `.env.example`).
  - Helper: `src/lib/whatsapp.ts` (`getWhatsAppNumber`, `buildOrderConfirmationMessage`, `buildWhatsAppOrderUrl`).
  - The page builds a prefilled `https://wa.me/<STORE_NUMBER>?text=...` message with: order short ID, customer name, phone, delivery address, item lines (name, size, qty, line total), total.
  - On mount it auto-opens that WhatsApp URL once per order (`window.open`, 700ms delay), guarded by `sessionStorage` key `lyzane_whatsapp_confirm_<orderId>`.
  - Primary CTA: burgundy **“Confirm order on WhatsApp”** (`order.confirmOnWhatsApp`) opens the same prefilled chat. Secondary CTA: outlined “Continue shopping” → `/shop`. No-payment note remains.
  - Current implementation is a `wa.me` prefill flow (customer presses Send in WhatsApp). It is not server-side WhatsApp Business API delivery.
- All motion skipped for reduced motion; `MotionConfig reducedMotion="user"`.

### 6.9 Loading / Error / Empty States

- Shop route `loading.tsx`: title/subtitle pulses + 8 square card skeletons.
- Shop Suspense `ShopSkeleton`: 8 pulsing square cards.
- PDP `[slug]/loading.tsx`: breadcrumb bar, 4/5 image pulse, text/size/button skeletons.
- Reviews `ReviewsSectionSkeleton`: sr-only loading label, pulses matching sidebar + list grid, `aria-busy`.
- Shop `error.tsx`: generic message + “Try again” (`reset`) and “Back home” buttons (English).
- Global `error.tsx`: inline-styled minimal HTML fallback (cream/charcoal, Try again + Home), English.
- `not-found.tsx`: 404 in brass serif, message, charcoal “Browse the collection” → `/shop`, English.
- Empty states: cart empty (serif + browse + category quick links), checkout empty, shop no products, reviews zero/no-match/error, recently viewed hidden when empty, Hidden sections: proof strip and fit meter when thresholds unmet; New Arrivals hidden when no media-backed items.
- Button loading states: checkout/review submit spinners or label swap + disabled opacity.

---

## 7. Component Inventory (storefront)

Paths relative to `mouquassin/src/`.

| Component | Path | Responsibility |
|---|---|---|
| Root layout | `app/layout.tsx` | Fonts, metadata, JSON-LD, global providers, theme color |
| Global CSS | `app/globals.css` | Tokens, base styles, keyframes, press/lift, glass, reduced-motion |
| Home page | `app/page.tsx` | Landing composition + analytics |
| ClientProviders | `components/layout/client-providers.tsx` | Session, i18n, language overlay, chat, analytics, video autoplay |
| IntroReveal | `components/landing/IntroReveal.tsx` | Timed intro curtain |
| Navbar | `components/layout/Navbar.tsx` | Desktop/mobile nav, cart badge, language menu, search trigger, cart drawer |
| Footer | `components/layout/Footer.tsx` | 4-col footer, newsletter (visual), socials, legal |
| LanguageSelector | `components/layout/LanguageSelector.tsx` | First-visit language modal |
| SearchModal | `components/layout/SearchModal.tsx` | Full-screen debounced product search |
| VideoAutoplay | `components/layout/VideoAutoplay.tsx` | Ensures muted videos play across route changes |
| CustomerChat | `components/chat/CustomerChat.tsx` | Floating WhatsApp/chat widget with name gate |
| MessageList | `components/chat/MessageList.tsx` | Chat bubbles, timestamps, read receipts |
| ChatPanel | `components/chat/ChatPanel.tsx` | Admin-side conversation panel (uses glass quick replies) |
| HeroCarousel | `components/landing/HeroCarousel.tsx` | Full-viewport video hero |
| LandingSections | `components/landing/LandingSections.tsx` | Orders NewArrivals → ArtOfShoe → CategoryTriptych → Craft |
| NewArrivals | `components/landing/NewArrivals.tsx` | 5-item product/media carousel with autoplay + progress |
| ArtOfShoe | `components/landing/ArtOfShoe.tsx` | Editorial split section with media fallback chain |
| CategoryTriptych | `components/landing/CategoryTriptych.tsx` | 3 category tiles (snap on mobile, grid on desktop) |
| CraftSection | `components/landing/CraftSection.tsx` | Lazy video/image craft banner |
| LandingImage | `components/landing/LandingImage.tsx` | Image with error fallback to `M` monogram; exports `Monogram` |
| LandingPreview | `components/landing/LandingPreview.tsx` | Admin preview helper; plus legacy landing components (`BrandGrid`, `Promise`, `SplitFeature`, `TheLook`) exist but are not mounted on current `/` |
| Shop page | `app/(shop)/shop/page.tsx` | Server search-param parsing, metadata, Suspense skeleton |
| ShopContent | `app/(shop)/shop/ShopContent.tsx` | Filters, category tabs, sort/size/price, grid, load more |
| ProductCard | `components/shop/ProductCard.tsx` | Square card, wishlist, quick size + add |
| Campaign page shell | `app/(shop)/layout.tsx` | Solid navbar + footer + analytics tracker |
| Product page | `app/(shop)/shop/[slug]/page.tsx` | Product data/proof/reviews fetch + sections assembly |
| ProductDetail | `components/shop/ProductDetail.tsx` | PDP layout, proof, colors, sizes, CTAs, accordions, sticky bar, size modal, JSON-LD |
| ProductGallery | `components/shop/ProductGallery.tsx` | Desktop tilt gallery + thumbnails, mobile snap, portal lightbox |
| SizeHelper | `components/product/SizeHelper.tsx` | Foot-length slider + size mapping + selection |
| RecentlyViewed | `components/product/RecentlyViewed.tsx` | LocalStorage recent products + section |
| TiltFrame | `components/product/TiltFrame.tsx` | Shared tilt wrapper helper |
| Cart store | `stores/cart.ts` | Persisted cart (`lyzane-cart`), max qty 50, idempotent add |
| Wishlist store | `stores/wishlist.ts` | Persisted wishlist ids (`lyzane-wishlist`) + hydration hook |
| CartDrawer | `components/shop/CartDrawer.tsx` | Desktop drawer / mobile drag sheet, undo removal, checkout |
| Checkout page | `app/(shop)/checkout/page.tsx` | 2-step checkout, map picker, summary, submit |
| DeliveryMap | `components/shop/DeliveryMap.tsx` | Leaflet map with click picker, recenter, custom pin |
| Order page | `app/(shop)/order/[id]/page.tsx` | Public order lookup + PurchaseTracker |
| OrderConfirmation | `components/shop/OrderConfirmation.tsx` | Staged confirmation reveal, order card, next steps, share |
| Review page | `app/(shop)/review/page.tsx` | Tokenized review form + done/already states |
| ReviewsSection | `components/reviews/ReviewsSection.tsx` | Threshold branching (empty/early/full), skeleton |
| ReviewFiltersContext | `components/reviews/ReviewFiltersContext.tsx` | Rating/tag/sort filter state |
| ReviewSummary | `components/reviews/ReviewSummary.tsx` | Average, fractional stars, clickable distribution bars |
| FitMeter | `components/reviews/FitMeter.tsx` | Fit distribution marker with RTL handling |
| TagChips | `components/reviews/TagChips.tsx` | Tag filter chips (count ≥2) |
| ReviewList | `components/reviews/ReviewList.tsx` | Sort/filter, pagination, optimistic transitions, mobile filter sheet portal |
| ReviewCard | `components/reviews/ReviewCard.tsx` | Review card with clamp/expand, tags, reply, verified chip |
| TopReview | `components/reviews/TopReview.tsx` | Dark featured review block |
| FeaturedQuote | `components/reviews/FeaturedQuote.tsx` | PDP inline quote (requires 3+ reviews) |
| RatingLink | `components/reviews/RatingLink.tsx` | PDP rating anchor to `#reviews` |
| Stars | `components/reviews/Stars.tsx` | Fractionally filled brass stars, `dir="ltr"` |
| VerifiedChip | `components/reviews/VerifiedChip.tsx` | Verified-purchase badge (light/dark) |
| Motion tokens | `lib/motion.ts` | Shared easing, durations, stagger, springs |
| FreeDeliveryProgress | `components/motion/FreeDeliveryProgress.tsx` | Animated threshold bar (hidden at threshold ≤0) |
| DrawCheck | `components/motion/DrawCheck.tsx` | Drawn circle + brass check SVG |
| AddToBagButton | `components/motion/AddToBagButton.tsx` | Label-swapping 52px charcoal CTA |
| HeartButton | `components/motion/HeartButton.tsx` | Animated wishlist button |
| Reveal | `components/motion/Reveal.tsx` | Generic in-view fade-up wrapper |
| useAddFeedback | `components/motion/useAddFeedback.ts` | Timed `isAdded` feedback state |
| Store config | `lib/store-config.ts` | Thresholds, policy flags, size chart, review vocabulary |
| Review utils | `lib/review-utils.ts` | Types, parsing, formatting, stats helpers |
| Landing text | `lib/useLandingText.ts` | Per-locale CMS copy overrides with i18n fallback |
| Landing media/content | `lib/landing-images.ts`, `lib/landing-content.ts` | Admin-managed slot definitions and defaults |
| i18n | `i18n/config.ts`, `i18n/context.tsx`, `i18n/server.ts` | Locale list/dir metadata, client provider/cookie sync, server `t` |
| Locales | `locales/en.json`, `fr.json`, `ar.json` | Translation dictionaries |

---

## 8. Interaction & State Patterns

### URL as state (Shop)
- Filters, search, sort, size, price live in query params; updates use `router.replace` without scroll; server component re-renders content with Suspense fallback; `ShopContent` is keyed by filters so local state resets cleanly.
- Product/related links use `slug || _id`; legacy `_id` URLs redirect to slug.

### Optimistic vs confirmed actions
- Cart and wishlist: immediate local updates; wishlist calls API and rolls back local toggle on non-OK/network error; like count updates from API response.
- Reviews filter/pagination: network-confirmed with visual pending state and error recovery; no silent fake results.
- Size selection: must select size before add/buy if product has sizes; missing choice triggers error message + shake + scroll on mobile instead of blocking silently.
- Add-to-bag is idempotent (`ensureItem`): repeated clicks don’t inflate quantity; quantity changes happen only in the cart drawer stepper (1–50).
- Remove item in cart: immediate removal with 4-second Undo banner preserving original quantity; leaving/closing clears pending removal.

### Overlay & focus rules
- Cart drawer / mobile sheet: `role="dialog" aria-modal="true"`, focus close button, Escape close, Tab trap, body scroll lock, restores body overflow.
- Review sheet: portal to body, locks `body` and `html` scroll, focus close button, Trap + Escape, returns focus to Filter trigger; backdrop button labeled close.
- Size guide: dialog semantics, Escape close + focus return to trigger, Tab trap, backdrop click close.
- Gallery lightbox: portal to body, scroll lock, Escape/arrow keys, labeled controls.
- Mobile nav dropdown: closes on outside pointerdown and Escape; focus stays on toggle/links.
- Search overlay: scroll lock and autofocus (no Escape/trap currently).

### Persistence keys
| Key | Type | Purpose |
|---|---|---|
| `locale` | cookie (365d, path /) | Selected language; also read server-side by `getServerLocale` for server-rendered copy |
| `lyzane-cart` | localStorage (Zustand persist) | Cart items (productId, name, price, size, quantity, image) |
| `lyzane-wishlist` | localStorage (Zustand persist) | Liked product IDs |
| `lyzane_recently_viewed` | localStorage | Last 6 viewed products (deduped, newest first) |
| `chat_customer_name` | cookie (365d, SameSite=Lax) | Chat display name |
| `lyzane_whatsapp_confirm_<orderId>` | sessionStorage | Prevents auto-opening WhatsApp confirmation more than once per order on the confirmation page |
| Module cache (`useLandingText`) | in-memory | `/api/landing-content` overrides shared across landing components; invalidated by admin helper |

### Forms & validation
- Checkout: Zod schema with translation-key messages; validate on blur + explicit `trigger` on step 1; phone regex, optional email, address ≥5 chars; errors linked via `aria-describedby` and `role="alert"`; base 16px inputs on mobile prevent zoom.
- Review: client-side rules (rating 1–5, name ≥2, text ≥5, max 1200/80) with focus-to-first-error and live counters; server can return already-submitted; browser required/minLength/maxLength as progressive guard.
- Search: 300ms debounce; stale request cancellation; Enter or View all navigates with URL query.

---

## 9. Accessibility Contract

- **Semantics**: landmarks (`nav`, `main`, `footer`, `section` with `aria-labelledby`), breadcrumb `<nav aria-label>`, ordered steps in confirmation, articles for reviews, blockquotes for featured quote.
- **Keyboard**: all interactive elements are native buttons/links/inputs/selects; custom radio groups implement roving tabindex + Arrow/Home/End (with RTL direction awareness); dialogs handle Escape/Tab traps (except search overlay and lightbox focus trap); lightbox arrows; accordions use `aria-expanded`/`aria-controls`.
- **Labels & state**: icon buttons have localized labels (some hardcoded English remain), toggles use `aria-pressed`, tabs/options use `aria-current`/`aria-checked`, errors `aria-invalid` + `aria-describedby`, live regions for cart count, filter results, size guidance, form counters/words, chat connection.
- **Focus visibility**: consistent `focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2` (PDP, reviews, buttons, language overlay rows rely on browser default? Language overlay buttons no explicit ring class; cart has custom focus ring; inputs often use border/focus ring).
- **Images**: product images use names as alt; decorative gallery thumbnails use empty alt; icon-only SVGs are `aria-hidden`; monogram fallback keeps `role="img"` with original label in `LandingImage`; lightbox close/arrow labels localized.
- **Motion & transparency**: honors `prefers-reduced-motion` broadly (see §5.3) and `prefers-reduced-transparency` for glass; no flashing content; animations are short and non-looping except slow hero/craft video and subtle pulsing proof dot.
- **Touch/zoom**: mobile inputs `text-base` (16px), viewport not disabled, sheets scroll safely (`overscroll-contain`), safe-area padding.

---

## 10. Internationalization & RTL

- Locales: `en` (LTR, default), `ar` (RTL), `fr` (LTR). Config: `i18n/config.ts`.
- Client state: `I18nProvider` reads `locale` cookie on mount, updates `<html lang dir>` via effect, exposes `{ locale, setLocale, t, tArray, dir }`; missing keys fall back to the key string.
- Server components: `getServerLocale()` / `getServerT()` read the same cookie for metadata and server-rendered headings.
- Cookie set `path=/`, 365 days. First visit shows full-screen language picker; subsequent visits go straight to cookie locale.
- RTL styling: logical properties everywhere (`ps/pe`, `ms/me`, `start/end`, `inset-inline`, `border-s-*`, `text-start/end`); arrows mirrored with `rtl:rotate-180` or RTL-specific hover transforms; `dir="ltr"` forced on fractions/counters/prices/dates where needed (`1 / N`, `01 / 05`, `N / M`, stars, phone display). Arabic font override for headings/brand; `FitMeter` marker flips transform and uses inline-start position.
- Locale-aware formatting: prices remain `DH` latin numerals by design; numbers, one-decimal ratings, counts, relative dates and month/day dates use `Intl` with the active locale; checkout phone shown `dir="ltr"`.
- Client components call `useLocale()` directly (including review components) so switching language updates rendered copy immediately without reload.

### Known English-only or physical-direction areas
- Navbar aria labels (`Account`, `Shopping cart`, `Open/Close menu`, `Language`, `Search products` in SearchModal), some gallery sr-only text (`Open image gallery`), mobile checkout “WhatsApp”, footer brand labels/social names, error pages (`shop/error.tsx`, global `error.tsx`, `not-found.tsx`).
- Shop load-more button (`Loading...`, `Load More`) is hardcoded English; `ProductCard` uses `t()`.
- Customer chat widget is entirely English and anchored `bottom-6 right-6` (physical), with `text-left` etc. in its name gate.
- Some uppercase tracking is tuned for Latin and can look wide in Arabic (mitigated on headings/brand via overrides, but not every micro-label).

---

## 11. Trust, Proof & Policy Rules

- **Proof thresholds** (`store-config.ts`): `PROOF_MIN_VIEWS_24H = 20` (defined; current UI uses rolling hourly + lifetime), `PROOF_MIN_LIFETIME_VIEWS = 20`, `PROOF_MIN_SAVES = 5`, `PROOF_MIN_SOLD_30D = 3`, `REVIEW_MIN_COUNT = 3`, `REVIEW_FULL_LAYOUT_MIN = 3`, `REVIEW_RATING_LINK_MIN = 1`, `FIT_MIN_RESPONSES = 3`, `TAG_MIN_COUNT = 2` (UI TagChips also filters ≥2 independently).
- **Live views**: server records `product_view` on PDP render; PDP gets initial rolling 1-hour count from `AnalyticsEvent` aggregation and polls `GET /api/products/[id]/views` every 60s (only when document visible; also on `visibilitychange` to visible). Rate-limited, `Cache-Control: no-store`, real counts only (empty shown only as absence of proof label, never padded).
- **Reviews**: only orders with valid review token can open the review form; review context supplies product, size, order date, suggested name; verified-purchase badge is derived server-side; public reviews serialize only safe fields; rating/star data hidden until enough reviews; distribution/fit/tags hidden until thresholds; no seeded/placeholder reviews.
- **Policy flags** (owner-confirmed): `PAY_ON_DELIVERY = true`, `RETURN_DAYS = 14`, `WHATSAPP_CONFIRM_BEFORE_SHIP = true`, `SHOW_DELIVERY_WINDOW = true`, `SHOW_FREE_DELIVERY_CLAIM = true`, `SHOW_SIZE_HELPER = true`, `SHOW_RECENTLY_VIEWED = true`. `FREE_DELIVERY_THRESHOLD = 0` means “free delivery on every order”; the numeric threshold copy interpolates the number.
- **Stock**: `LOW_STOCK_THRESHOLD = 3`; low-stock text only for selected size with stock 1–3; sold-out when no size in active color has stock > 0; OOS products hidden in shop/search/new arrivals via `hideOos=1`.
- **SEO/JSON-LD**: aggregateRating/review array gated at 3+ real reviews; canonical slug redirects; sitemap/robots routes exist.

---

## 12. Known Gaps & Maintenance Notes

1. **Static size-guide image mismatch**: `public/images/guide_size.PNG` still shows older measurements; the interactive `SizeHelper` uses the owner-confirmed `FOOT_LENGTH_TO_EU_SIZE` ranges. Update the image or replace with rendered table when possible.
2. **Dormant free-delivery progress**: `FREE_DELIVERY_THRESHOLD = 0` short-circuits `FreeDeliveryProgress` and the cart upsell suggestion (`remainingForFreeDelivery` always 0). Raising the threshold re-enables both without code changes.
3. **Reduced motion gaps**: `IntroReveal` always plays its 1.2s curtain; `CraftSection` copy reveal lacks a `useReducedMotion` branch; `LanguageSelector` keyframe entrances and some hover/pill transitions don’t check reduced motion. CSS global reduced-motion kill only targets `.admin-shell` plus `.category-img`.
4. **Target-size exceptions**: cart quantity buttons (`h-8 w-8`), navbar icon buttons (`p-2`/`h-10`), SearchModal close (`w-8 h-8`), ProductCard quick-add/size chips, and some footer links fall below 44px despite the general 44–52px practice.
5. **Overlay a11y**: SearchModal has no Escape handler, focus trap, or backdrop-click close; gallery lightbox has Escape/arrows/scroll-lock but no focus trap or focus restore; size guide lacks body scroll lock. Review sheet and cart drawer implement full dialog handling.
6. **Inert/placeholder UI**: desktop/mobile account icon has no behavior; footer newsletter form is visual only; footer Privacy/Terms `href="#"`; `Journal` nav link points to `/shop`; `Account`/`Cart` labels are English.
7. **Unused style**: `.category-img` grayscale hover rule in `globals.css` is not applied by `CategoryTriptych`; legacy landing components (`BrandGrid`, `Promise`, `SplitFeature`, `TheLook`) and `LandingPreview` remain in the repo but are not part of the current `/` composition.
8. **SSR locale flash**: root `<html lang="en" dir="ltr">` is static; `I18nProvider` sets cookie locale/direction in a client effect, so Arabic/French visitors may see a brief English/LTR state before hydration. Server components that call `getServerLocale()` are already cookie-aware.
9. **Hardcoded English**: see §10 list; most prominent in chat, error pages, nav labels, and shop load-more.
10. **Admin boundary**: `globals.css` includes admin tokens/keyframes/glass utilities and a global reduced-motion kill scoped to `.admin-shell`; storefront pages shouldn't rely on admin-only classes (`admin-rise`, `admin-arc`, `admin-late`, `admin-chart-*`) or `--radius-admin-card`.
11. **WhatsApp confirmation is prefill-only**: order confirmation auto-opens a `wa.me` chat to the store number with prefilled order details (env: `NEXT_PUBLIC_WHATSAPP_NUMBER`). This has no admin step but still requires the customer to press Send in WhatsApp. Fully automatic server-side sending to the customer's WhatsApp inbox requires WhatsApp Cloud API/BSP credentials, an approved template, and a server sender wired into `POST /api/orders`.

---

## 13. Quick Source Map

- **Tokens / CSS**: `src/app/globals.css`
- **Fonts / root metadata / JSON-LD**: `src/app/layout.tsx`
- **Landing**: `src/app/page.tsx`, `src/components/landing/*`, `src/lib/useLandingText.ts`, `src/lib/landing-content.ts`, `src/lib/landing-images.ts`
- **Navigation & shell**: `src/components/layout/*`, `src/app/(shop)/layout.tsx`
- **Shop & PDP**: `src/app/(shop)/shop/*`, `src/components/shop/*`, `src/components/product/*`
- **Reviews**: `src/components/reviews/*`, `src/app/(shop)/review/page.tsx`, `src/lib/review-utils.ts`
- **Cart / checkout / order**: `src/stores/cart.ts`, `src/components/shop/CartDrawer.tsx`, `src/app/(shop)/checkout/page.tsx`, `src/components/shop/DeliveryMap.tsx`, `src/app/(shop)/order/[id]/page.tsx`, `src/components/shop/OrderConfirmation.tsx`, `src/lib/whatsapp.ts`
- **Motion**: `src/lib/motion.ts`, `src/components/motion/*`
- **i18n**: `src/i18n/*`, `src/locales/*.json`
- **Business/UI thresholds & policy flags**: `src/lib/store-config.ts`
