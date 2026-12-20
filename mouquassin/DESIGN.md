# Lyzane — Design System & UI/UX Documentation

**Handoff document for Claude Design**
Version 1.0 · Source of truth: `mouquassin/` codebase (Next.js 16 · React 19 · Tailwind CSS v4 · Framer Motion 12)

> **How to read this document.** This is not a mood board — it is the *specification of a living system*. Every token, class, duration, and rule below is extracted from production code running on [lyzane.ma](https://www.lyzane.ma). When you propose new UI (a component, a page, a redesign, a variant), it must be expressible in this system: same tokens, same type recipes, same motion grammar, same interaction contracts. Deviate only when you explicitly flag it as a *system extension* and justify why.

---

## 1. Brand Foundation

### 1.1 Who we are

**Lyzane** — handcrafted tuxedo & mocassin shoes, atelier in **Fez, Morocco**. Premium Italian leather, classic silhouettes, sold to a Moroccan + diaspora audience at mid-luxury price points (roughly 12–239 **DH**). The product is *craft*: the design language must feel like an editorial lookbook for an atelier, not a marketplace.

### 1.2 Design principles (in priority order)

1. **Editorial restraint over decoration.** Big serif headlines, generous whitespace, thin rules, ghost numerals, small tracked-out labels. No gradients-as-ornament, no drop-shadow soup, no rounded-everything consumer-app look. If a screen feels "busy", remove chrome — don't add color.
2. **Photography and video carry the emotion; UI is the frame.** Product and campaign media are full-bleed or framed with hairline brass marks. UI chrome stays monochrome (charcoal/cream) so leather tones win every screen.
3. **One accent at a time.** Brass (gold) = *attention/focus/hover*. Burgundy = *commitment/actions that matter (purchase, likes)*. Never both fighting in the same cluster.
4. **Typography is the identity.** Playfair Display for headings, tiny uppercase Inter labels at wide tracking for everything utilitarian. The contrast between a 48px serif and a 10px `0.3em`-tracked eyebrow *is* the brand.
5. **Motion = confident, unhurried.** Entrances drift up ~20–40px over 0.8–1.2s with soft easing; hovers snap at 300–500ms. Nothing bounces, nothing spins for attention. Luxury moves slowly and lands precisely.
6. **Three languages, one design.** EN (LTR), AR (RTL, Morocco), FR (LTR). Any layout you propose must survive `dir="rtl"` without redesign — mirrored, not reinterpreted.
7. **Mobile is the primary storefront.** Breakpoint thinking starts at 360px and grows. Desktop is the *expansion*, not the reference.
-l
### 1.3 Voice & copy conventions

- Headlines: short, declarative, sentence case in serif ("The Collection", "Thank you for your order!").
- Utility copy (buttons, tabs, labels): **uppercase + letter-spacing**, never sentence case.
- Currency is always **`{amount} DH`** — never "DH {amount}", never a currency symbol, never "MAD" in UI (MAD appears only in structured data / JSON-LD).
- Editorial italic lines are allowed as texture: e.g. *"Handcrafted with pure Italian leather…"* (`text-xs italic text-muted-foreground`).
- Placeholder/empty-state voice is calm, never apologetic: "Your cart is empty", "No products found. Check back soon.", "More arriving soon".

---

## 2. Design Tokens

All tokens live in `src/app/globals.css` under `@theme inline` (Tailwind v4 — **there is no `tailwind.config.js`**; do not invent one).

### 2.1 Color

#### Brand palette (the only colors that matter)

| Token | Hex | Role | Usage rules |
|---|---|---|---|
| `cream` | `#f2ede6` | Light surface / inverted text | Page background, text on dark surfaces, "paper" sections. Warm, not white — never replace with `#fff` for large surfaces. |
| `charcoal` | `#0d0c0a` | Dark surface / primary ink | Dark sections, primary text on cream, solid buttons, navbar solid state, admin sidebar, `theme-color`. Near-black with a warm cast — never pure `#000`. |
| `brass` | `#c9a876` | Focus & flourish (gold) | Hover accents, eyebrows, active nav/underlines, focus rings, ghost numerals' frame marks, admin active rail. **Never a large fill.** |
| `burgundy` | `#722f37` | Commitment accent | Checkout submit, cart badge, filled wishlist heart, product-form primary, map pin. **Never for body text or decoration.** |

#### Semantic tokens (shadcn-style, mapped to the palette)

| Token | Value | Notes |
|---|---|---|
| `--background` / `--foreground` | `#f2ede6` / `#1a1a1a` | Body |
| `--primary` / `--primary-foreground` | `#0d0c0a` / `#f2ede6` | Solid CTAs |
| `--accent` / `--accent-foreground` | `#722f37` / `#f2ede6` | Burgundy accent |
| `--muted` / `--muted-foreground` | `#e9e3da` / `#5c574f` | Warm skeletons & secondary text (never cool gray) |
| `--border` / `--input` | `#d8d0c4` | Warm hairline — *not* gray-200 |
| `--ring` | `#c9a876` | Focus ring = brass |
| `--destructive` | `#dc2626` | Errors only |
| `--color-admin-card` | `#f7f2ea` | Admin card surface — warm paper, never pure white |
| `--color-admin-muted` | `#5c574f` | Admin secondary text |
| `--radius` | `0.5rem` | Base radius; scale = ×0.6 / ×0.8 / ×1 / ×1.4 … (Tailwind `rounded-lg` ≈ default) |

#### Status palette (orders, admin)

Pills are inline styles (`color` + `backgroundColor`) so Tailwind never has to generate them from runtime strings:

| Status | Dot | Background | Text |
|---|---|---|---|
| New | `bg-charcoal` | `rgba(13,12,10,0.06)` | `#0d0c0a` |
| Contacted | `bg-brass` | `rgba(201,168,118,0.20)` | `#7d6238` |
| Confirmed | `bg-burgundy` | `rgba(114,47,55,0.12)` | `#722f37` |
| Shipped | `bg-cream` | `#0d0c0a` (inverted) | `#f2ede6` |
| Cancelled | `bg-destructive` | `rgba(220,38,38,0.10)` | `#dc2626` — the only red in the admin, semantic (`--destructive`) |
| Product Active | `bg-charcoal` | `rgba(13,12,10,0.06)` | `#0d0c0a` |
| Product Archived | `bg-brass` | `rgba(201,168,118,0.20)` | `#7d6238` |
| Success feedback | — | `bg-charcoal` toast, `text-cream` | — |

Charts (admin analytics): `chart-1` burgundy = current line + `rgba(114,47,55,0.10)` area fill, `chart-2` brass = dashed previous period, `chart-3` charcoal, `chart-4` `#6b6b6b`, `chart-5` cream.

#### Opacity recipes (use these, don't improvise)

- Dark-surface body text: `text-cream/55`–`/60`
- Dark-surface inactive: `text-cream/40`–`/45`
- Dark-surface placeholder/ghost: `text-cream/20`–`/30`
- Hairlines on dark: `border-cream/10` (dropdowns: `/15`)
- Scrim on dark media: `bg-charcoal/60` (craft), hero gradient `rgba(13,12,10,0.75 → 0.2 → transparent)` L→R
- Ghost numerals: `rgba(13,12,10,0.04)` on cream, `rgba(242,237,230,0.05)` on charcoal

### 2.2 Typography

#### Font stack (loaded via `next/font/google`, zero layout shift, `display: swap`)

| Variable | Family | Tailwind access | Role |
|---|---|---|---|
| `--font-playfair` | **Playfair Display** 400/500 | `font-heading` | All `h1–h6` get this by default (base layer). Editorial display. |
| `--font-inter` | **Inter** (variable) | `font-sans` | Body, UI, prices, forms. Applied on `html`. |
| `--font-tenor` | **Tenor Sans** 400 | `.font-brand` (custom class) | Admin brandmark only. Uppercase, `letter-spacing: 0.35em`, features `ss01 ss02`. |
| `--font-arabic` | **Noto Sans Arabic** 400/500/600 | forced under `[dir="rtl"]` | Replaces Playfair for headings and Tenor for `.font-brand` in Arabic (tracking drops to `0.05em`). |

> **Rule:** The storefront wordmark/logo is an *image asset*, not type. `.font-brand` currently appears only in the admin sidebar and admin login. Do not start setting headlines in Tenor Sans.

#### Type recipes (reuse verbatim)

| Role | Recipe |
|---|---|
| Display H1 (landing/PDP/page titles) | `font-heading` + `text-2xl md:text-3xl` (pages) → `text-3xl lg:text-4xl xl:text-5xl` (editorial sections), `leading-[1.05]`–`leading-[1.1]` |
| Section eyebrow | `text-[11px] tracking-[0.3em] uppercase text-brass` (mobile `text-[10px]`) |
| Nav link / tab | `text-[11px] tracking-[0.15em] uppercase` (shop tabs: `text-xs tracking-[0.1em]`) |
| Button — landing | `text-[11px] tracking-[0.2em] uppercase` |
| Button — shop CTA | `text-xs tracking-widest uppercase` |
| Button — admin | `text-sm tracking-wider uppercase` |
| Micro meta (badges, counters, captions) | `text-[9px|10px|11px]` + `tracking-wide(r)` + often `uppercase` |
| Body copy | `text-sm md:text-base leading-relaxed`, color `text-charcoal/60` (light) or `rgba(242,237,230,0.55)` (dark) |
| Prices | `{n} DH`, `font-medium`; totals `text-lg`+`font-medium` |
| Card title | `text-sm font-medium line-clamp-1`, hover `hover:text-brass` |

**Tracking vocabulary:** `0.3em` = editorial eyebrow · `0.2em` = landing CTA · `0.15em` = nav/footer labels · `0.1em` = shop utility · `wider`/`widest` = Tailwind defaults for buttons/pills. Uppercase is applied to *utility* text only — never to headlines or body.

### 2.3 Spacing, grid & breakpoints

- **Breakpoints:** Tailwind defaults — `sm 640` / `md 768` / `lg 1024` / `xl 1280`. Product photography sizes use `sizes="(max-width: 768px) 50vw, 25vw"` patterns.
- **Page gutters:** storefront `px-4` (inside `container mx-auto`); editorial/landing sections `px-6 md:px-16 lg:px-24` inside `max-w-7xl`; navbar `px-4 md:px-8`; admin `p-4 md:p-8`.
- **Fixed-navbar offset:** every page under the fixed navbar uses `pt-20 md:pt-24` (navbar is `h-16 md:h-20` → 64/80px). PDP main uses `pt-16 md:pt-20`. *If you change navbar height, this offset changes with it — treat them as one spec.*
- **Section rhythm:** landing sections are `min-h-[65vh|70vh|80vh]` or `h-[100dvh]` (hero). Content blocks use `py-12 md:py-16` (footer), `py-6 md:py-8` (shop pages), `py-16` (related products).
- **Grids:**
  - Shop product grid: `grid-cols-2 md:grid-cols-3 lg:4`… precisely `grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5`
  - Related products: `grid-cols-2 md:grid-cols-4 gap-4`
  - BrandGrid: `grid-cols-2 md:grid-cols-4` **gap-0** (edge-to-edge tiles, `aspect-[3/4]`)
  - Admin KPI: `grid-cols-1 sm:grid-cols-3 gap-4`
  - Footer: `grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 md:gap-12`
- **Radius vocabulary:** cards/panels `rounded-lg` (`--radius`0.5rem); pills/chips `rounded-full`; admin KPI icon tiles `rounded-xl`; chat window `rounded-xl`. Inputs on storefront checkout are **square** (`border` only, no radius) — deliberate contrast with admin's rounded inputs.

### 2.4 Elevation

Almost flat. Shadows exist only where something *floats*:
- Cart drawer panel: `shadow-2xl`
- Chat window/dropdowns: `shadow-2xl` / `shadow-lg`
- Gallery round controls: `shadow-md` (on `bg-white/80 backdrop-blur-sm`)
- Everything else: hairline borders `border border-border` on white cards over cream, or `border-cream/10` on dark.

---

## 3. Component Library (storefront)

### 3.1 Buttons — five archetypes (exhaustive)

| # | Archetype | Spec | Used for |
|---|---|---|---|
| 1 | **Landing outline-gold** | `inline-flex items-center gap-2 px-6 py-3 border border-brass text-brass text-[11px] tracking-[0.2em] uppercase hover:bg-brass hover:text-charcoal transition-all duration-300` + arrow icon `w-3.5 h-3.5 group-hover:translate-x-1 transition-transform` | Hero CTA |
| 2 | **Landing outline-dark** | same with `border-charcoal text-charcoal hover:bg-charcoal hover:text-cream` | Art-of-Shoe CTA |
| 3 | **Solid dark** | `bg-charcoal text-cream text-xs tracking-widest uppercase hover:bg-brass hover:text-charcoal transition-colors` (+ `py-3`) | Add to Cart, cart-drawer Checkout, admin "Add Product" |
| 4 | **Solid burgundy** | `bg-burgundy text-white hover:bg-charcoal transition-colors` | Checkout submit, empty-cart CTA, final save in product form |
| 5 | **Ghost/secondary** | `border border-charcoal text-charcoal hover:bg-charcoal hover:text-white` (`text-sm tracking-wider uppercase`, e.g. `px-8 py-3`) | Load More, Buy Now, error-boundary retry, Continue Shopping |

**Contracts:**
- Disabled: `disabled:opacity-40 disabled:cursor-not-allowed` (+ pin styles: `disabled:hover:bg-charcoal disabled:hover:text-cream` so hover doesn't flash).
- Success morph: primary CTA swaps label ("Add to Cart" → "Added to Cart" / "Added") for **2000ms**, background → `bg-green-700 text-white` (card variant) or label-only swap (PDP), then reverts. Never open a toast for this.
- Loading: replace label with spinner — `w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin` (admin) or `Loader2 … animate-spin` + "Processing..." (checkout).
- Arrow affordance: every text/outline CTA that navigates carries `ArrowRight w-3.5 h-3.5` inside a `group`, nudging `group-hover:translate-x-1`.

### 3.2 Inputs & form fields

| Context | Spec |
|---|---|
| Checkout | `w-full border border-border px-3 py-3 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-ring`; error → `border-red-500` + `text-xs text-red-600 mt-1 role="alert"`; label = `text-sm font-medium flex items-center gap-2` + leading lucide icon `w-4 h-4` |
| Admin form | `w-full border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-burgundy/20 focus:border-burgundy transition-colors` |
| Shop filter chips/selects | pill: `text-xs tracking-[0.1em] uppercase bg-transparent border border-border rounded-full px-3 py-1.5 text-muted-foreground hover:text-charcoal focus:border-charcoal` |
| Footer newsletter | transparent on theme, `focus:border-brass` |

Validation: **zod** schemas, RHF `mode: "onBlur"`, per-step `trigger()` in the admin wizard. Error text is always `text-xs text-red-600` directly under the field; form-level errors get `role="alert"`.

### 3.3 Chips, pills, selectors

- **Size chip (PDP)** — three states, value hierarchy white → dark-tint → solid (`w-10 h-10 text-sm border transition-colors relative`):
  - **Available:** `bg-white text-charcoal border-border hover:border-charcoal` — bright chip pops against the cream surface, full-contrast text.
  - **Selected:** `bg-charcoal text-cream border-charcoal` — solid = committed choice, darkest value.
  - **Unavailable:** `bg-charcoal/15 text-charcoal/30 border-border cursor-not-allowed` + `title="{size} — unavailable"` + inline diagonal slash (`w-full h-px bg-charcoal/30 -rotate-[30deg]`) — deliberate dark block, `disabled`.
- **Size chip (card, mini):** `px-2 py-1.5 text-[10px] border border-border bg-white text-charcoal hover:border-charcoal transition-colors` (cards carry no stock data — bright state only).
- **Color swatch:** `w-9 h-9 rounded-full` filled with inline `backgroundColor: hex`; selected = `ring-2 ring-offset-2 ring-charcoal`; hover = `hover:ring-2 hover:ring-offset-1 hover:ring-charcoal/30`; unavailable = `opacity-40` + `disabled` + red diagonal slash (`w-[120%] h-[1.5px] bg-red-600 -rotate-45`).
- **Status pill:** `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium` + colored dot (see §2.1 status palette).
- **Search chip (active filter):** `bg-charcoal text-white rounded-full pl-4 pr-2 py-1.5 text-xs tracking-[0.1em] uppercase` with `w-5 h-5 rounded-full hover:bg-white/20` clear button (`aria-label`).

### 3.4 Cards

- **Product card:** square media `aspect-square overflow-hidden bg-muted`, image `fill object-cover transition-transform duration-500 group-hover:scale-105`; full-card `<Link className="absolute inset-0">`; meta stack = category (`text-[10px] uppercase tracking-wider text-muted-foreground`) → name (`text-sm font-medium`, hover brass) → row(price `text-sm font-medium`, likes `text-xs` + `Heart w-3 h-3`); optional inline size-reveal + Add button (see §7.3). Missing image fallback: centered serif letter **M** (`text-4xl font-heading text-muted-foreground`) — the brand's monogram placeholder, used *everywhere* (gallery, cart, admin thumbs, search).
- **Admin card:** `bg-white rounded-xl border border-border p-5`; KPI icon tile `w-10 h-10 rounded-xl {tint} + icon w-5 h-5`, value `text-2xl font-bold`, label `text-[11px] tracking-wider uppercase text-muted-foreground`.
- **Sparse-shop placeholder:** dashed `border-dashed rounded-xl p-8 min-h-[280px]`, `PackageOpen w-7 h-7 text-brass`, "More arriving soon".

### 3.5 Overlays (watch the z-scale)

| Layer | z-index | Notes |
|---|---|---|
| Navbar | `z-50` | fixed |
| Cart drawer + backdrop, chat FABs | `z-50` | |
| Admin mobile sidebar/overlay | `z-40`/`z-50` | |
| IntroReveal curtain | `z-[100]` | |
| Size-guide modal | `z-[100]` | `bg-black/60` backdrop, click-outside closes |
| Search overlay | `z-[150]` | `bg-charcoal/95 backdrop-blur-sm`, body scroll locked |
| Gallery lightbox (portal) | inline `99999`/`100000` | `bg-black/95` |
| Language gate | `z-[200]` | first-visit only |

*Design debt:* this scale is inconsistent (flagged in §10). When you design new overlays, prefer the `z-[100]`/`z-[150]` bands and document any new tier.

**Shared overlay behaviors:** lock `document.body.style.overflow` while open; auto-focus the primary field after ~150ms; `Escape` closes (lightbox also ArrowLeft/Right); click-outside closes modals; icon buttons get `aria-label` ("Close search", "Close size guide", "Open menu").

### 3.6 Drawers & sheets

**Cart drawer** is the reference: `fixed right-0 top-0 bottom-0 w-full max-w-sm bg-white` + `bg-black/50` backdrop; slide `x:100% → 0` via **spring `{ damping: 30, stiffness: 300 }`**, backdrop fade `0.3s`. Header/footer are `px-5 py-4 border-b/t border-border`; header title = `text-sm tracking-wider uppercase`. Line items: `flex gap-3 pb-4 border-b border-border/50`, entrance `opacity 0→1, y:10→0`, quantity stepper `w-7 h-7 border` buttons with `Minus/Plus w-3 h-3`, remove = `hover:text-burgundy`. Footer: Total row + full-width Solid-dark checkout CTA.

### 3.7 Skeletons & loading

- Only primitive: `animate-pulse` + `bg-muted` blocks. Grid skeleton mirrors the real grid (`aspect-square` + two text bars `h-3 w-1/3`, `h-4 w-2/3`).
- Route-level `loading.tsx` adds title bars (`h-8 w-48`, `h-4 w-72`).
- Admin: `LoadingBlock` = centered `w-8 h-8 border-2 border-charcoal border-t-transparent rounded-full animate-spin` + label, `role="status"`; `ErrorBlock` same box with `AlertCircle text-red-500` + optional retry (outline-dark button).
- **No shimmer, no skeleton for PDP media** (known gap §10).

---

## 4. Motion & Interaction Language

### 4.1 Timing tokens

| Intent | Duration | Easing |
|---|---|---|
| Page/section entrance | **0.8–1.2s** | `[0.25, 0.1, 0.25, 1]` (soft) or Framer default |
| Curtain/intro exit | 1.2s | `[0.76, 0, 0.24, 1]` (power cut) |
| Hover color/bg | 300–500ms | ease |
| Image zoom hover (`scale-1.05`) | 500–700ms | ease |
| Drawer slide | spring `damping 30, stiffness 300` | Framer spring |
| Backdrop fade | 0.3s | ease |
| Micro state (chips, links) | `transition-colors` (150ms) | ease |
| Keyframe `fadeInUp` (y:20→0) | 0.5–0.6s | used only by LanguageSelector with staggered `animationDelay` |

### 4.2 Entrance grammar (Framer Motion)

- **Reveal on scroll:** `useInView(ref, { once: true, margin: "-100px" })` (tiles use `-50px`), animate `opacity 0→1` + `y: 30→0` (text) or side-offset `x: ±30–40 → 0` (split images).
- **Stagger:** siblings delay `0.15–0.2s × index` (BrandGrid `0.2 + i*0.15`, duration 0.8).
- **Hero:** wordmark entrance `y:30→0` 1.2s; CTA delayed `delay: 1`; scroll parallax = video `scale 1 → 1.1` over section scroll + content `opacity 1→0` mapped to `[0, 0.8, 1]`.
- **Ghost numerals & images do not animate** — they are static architecture; only text columns drift.

### 4.3 Interaction rules

- Hover everywhere: links go `text-cream`/`text-charcoal` → focus color; storefront cards zoom media only (never lift the card — no `hover:-translate-y` on product cards). *Admin* panels are the sanctioned exception: they use `.lift` (-3px) because they are controls, not content.
- Arrows and icons inside `group` buttons translate `x: ±1` on hover — the only "playful" motion allowed.
- Carousels: gallery arrows are always-visible round glass buttons (`bg-white/80 backdrop-blur`); counter pill bottom-center; thumbnails in a strip with `border-charcoal` active state.
- Video: `autoPlay loop muted playsInline`, `object-cover`, scrim mandatory for text legibility. A global `VideoAutoplay` MutationObserver re-plays videos after client navigations — design assumes videos *always* run.
- Focus: base layer applies `outline-ring/50`; forms use brass/burgundy rings per context. **Landing buttons currently lack `focus-visible` styles — treat adding them as sanctioned cleanup, not deviation.**

### 4.4 Admin motion grammar (animation principles)

The admin shell is where every principle is made explicit. Tokens live in `src/components/admin/animation.ts`; the CSS keyframes in `globals.css` (`.admin-rise`, `.admin-arc`, `.admin-late`, `.press`, `.lift`, `.admin-draw`); the rubber-band hook in `src/hooks/useRubberBandX.ts`.

| Principle | How it shows up | Where |
|---|---|---|
| **Slow in / slow out** | `EASE_OUT` `[0.16,1,0.3,1]` on entrances, `EASE_IN` on exits, symmetric `EASE_IN_OUT` on travel | `animation.ts` |
| **Anticipation** | `.press:active` compresses (`scale(1.05, 0.94)`) *before* the release | every button, nav item, tab |
| **Squash & stretch** | volume-preserving press + `pressSpring` overshoot on release | `.press`, `pressSpring` |
| **Rubber banding** | overscroll past a table's edge drags the container (0.32 resistance, 26px cap) then springs back | `useRubberBandX` on orders/products tables |
| **Follow through** | `arcRise` / `admin-arc` overshoot their resting point then settle; toast lands with a `-5px` bounce-back | route template, KPI values, toast |
| **Arcs** | `x` and `y` keyframed independently → the path curves instead of sliding straight | `arcRise`, `admin-arc` |
| **Exaggeration** | `POP_SCALE` (0.9 → 1.06 → 1) on KPI numbers, `BADGE_BOUNCE` on the unread badge | `popIn`, badge |
| **Staggering** | `staggerDelay(index, 45ms, cap 12)` — capped so long lists never take seconds | tables, cards, rows |
| **Origin awareness** | `transformOrigin` set per element: menus `top end`, toast `bottom center`, numbers `left bottom` | `ORIGIN_*` tokens |
| **Fitt's law** | every interactive target ≥ 44×44px (`min-h-11 min-w-11`), even icon-only chevrons | buttons, tabs, inputs |
| **Secondary action** | brass wash sweeps the row that just changed + undo toast tells you where to look | inline `transition: background-color` on the row (see note in `globals.css`) |
| **Principles of UX** | nothing animates that isn't feedback; entrances are capped, exits are 180ms, hover = affordance only | whole shell |

Rules that hold everywhere:

1. **Compositor only.** Animate `opacity` / `transform` / `translate3d` (or SVG `stroke-dashoffset`). Never animate layout properties — that is what keeps worst-case frames well under 41.7ms (24fps floor).
2. **Reduced motion is a hard gate.** `MotionConfig reducedMotion="user"` in `AdminShell`, `useReducedMotion()` for JS paths, and the `@media (prefers-reduced-motion: reduce)` block **last** in `globals.css` so it wins the cascade over `.admin-chart-bar` / `.admin-draw`.
3. **Deliberate overshoot only.** Springs are under-damped (`pillSpring` damping 36) for things that travel; everything else uses `EASE`.

---

## 5. Page Anatomy

### 5.1 Information architecture

```
/                     Landing (story)
/shop                 Collection (filters, grid, load-more)
/shop/[slug]          Product detail (+ related)
/checkout             Single-page checkout (+ delivery map)
/order/[id]           Order confirmation (guest-safe)
/admin/login          Manager login
/admin                Dashboard KPIs
/admin/orders         Orders table
/admin/messages       Live chat inbox
/admin/analytics      Charts
/admin/products       Product list (table + mobile cards)
/admin/products/new   4-step product wizard
/admin/products/[id]  Edit (same wizard)
```

Global floating layers on **every** page: `LanguageSelector` (first visit), `VideoAutoplay`, `CustomerChat` widget.

### 5.2 Landing page (`/`)

Composition order — treat this narrative arc as fixed:

1. **IntroReveal** — full-screen `bg-charcoal` curtain, 1200ms hold, exits `y:-100%` 1.2s. Mobile: centered logo+wordmark with `fadeInUp`. Desktop: full-bleed campaign image with slow scale 1.1→1 under a top-down charcoal gradient (30%→50%).
2. **Navbar** — transparent over hero, flips to solid charcoal after `scrollY > 100` (`transition-all duration-500`).
3. **HeroCarousel** (actually a *single parallax video*, `h-[100dvh]`) — video zooms with scroll; left-weighted scrim `linear-gradient(90deg, rgba(13,12,10,0.75) 0%, 0.2 50%, transparent 80%)`; centered wordmark image (`h-10 md:h-20 lg:h-[120px]`, `fetchPriority high`); outline-gold CTA; sr-only `<h1>` for a11y (visual H1 is the logo image).
4. **ArtOfShoe** (`#philosophy`, cream) — two columns inside `max-w-7xl px-6 md:px-16 lg:px-24 py-16 md:py-24`, `gap-24`, vertically centered: text `max-w-[420px]` (eyebrow `text-[11px] tracking-[0.3em] text-brass-dark` → H2 `text-4xl md:text-6xl` → one-sentence body → outline-dark CTA) and one static image `aspect-[4/3]` → `lg:aspect-[16/11]` (local `/images/artoftheshoe.jpeg`, `object-cover`, `bg-[#e3dbcd]` placeholder, centered **M** monogram on load error). No ghost numeral, no brackets, no shadow layers, no caption. Fade-up entrance `y:30 → 0`, 1s, once. Stacks text-first below `lg`. RTL: flex mirrors, arrow flips.
5. **BrandGrid** (charcoal) — 4 edge-to-edge `aspect-[3/4]` tiles, `bg-black/50` scrim deepening to `/60` on hover, media `group-hover:scale-105` 700ms; overlay anchored bottom-left: brass index `01–04`, serif uppercase title, `cream/60` description. Staggered reveal.
6. **SplitFeature** — used here as `variant="statement"`: full-width `bg-charcoal`, `min-h-[560px]`, **full-bleed background photo** `/images/builtformoment.jpeg` (`fill object-cover`, `aria-hidden`) under a `bg-charcoal/60` scrim; content centered (`text-center`, `max-w-[760px]`, `relative z-10`) as a stack of brass hairline `w-12 h-px` → H2 `text-4xl md:text-6xl text-cream` → occasions line `text-xs tracking-[0.3em] text-cream/60` → outline-gold CTA. No ghost numeral, no eyebrow. Motion: one group fade-up 1s + hairline `scaleX 0 → 1` over 1.2s `[0.76,0,0.24,1]`, once; the photo is static. The light/dark split variants (`imageSide`, `mix-blend-multiply`, `flushEdge`, numeral) remain unchanged for other usages.
7. **CraftSection** (`#craft`, numeral **03**) — full-bleed autoplay video, `bg-charcoal/60` scrim, left-aligned content in `max-w-md` inside `max-w-7xl px-6 md:px-16 lg:px-24`.
8. **Footer** — see §5.4.
9. **CustomerChat** — fixed bottom-right stack.

### 5.3 Shop (`/shop`)

- Shell: `container px-4 py-6 pt-20 md:py-8 md:pt-24`.
- Header: serif H1 "The Collection" + muted subtitle (search state swaps to `Results for "…"` with typographic quotes).
- **Category tabs:** bottom-bordered row, `text-xs tracking-[0.1em] uppercase`; active = `text-charcoal border-b-2 border-brass -mb-[1px]` (brass underline is the signature active state).
- **Toolbar:** search chip · sort pill-select (Newest / Price ↑ / Price ↓) · size pill-select · min–max price pair (`w-24` number inputs) + Apply · underlined Clear. All URL-driven (`category, search, sort, minPrice, maxPrice, size`) with `scroll: false`.
- Grid + **Load More** pagination (page size 24, ghost button, "Loading..." while fetching).
- Empty: centered muted text. Error boundary: serif message + ghost "Try again" / secondary "Back home".

### 5.4 Footer

Dual-theme: **mobile = charcoal surface / cream text; desktop = cream surface / charcoal text** (all elements carry `md:` overrides — keep this pattern if you touch it). 4-column grid; column headings are *sans* `text-[10px] tracking-[0.15em] uppercase` (deliberately not Playfair); newsletter input with brass focus; Instagram/Facebook `target="_blank" rel="noopener noreferrer"`; bottom bar splits copyright vs privacy at `text-[10px] tracking-[0.15em] uppercase`.

### 5.5 Product detail (`/shop/[slug]`)

**Two-column split:** `grid md:grid-cols-[1fr_0.85fr]` — media column *wider* than info column.

- **Left:** `bg-[#f5f5f5]` panel, `h-[45vh] md:h-[55vh]`, hosts `ProductGallery`:
  - Main image `object-contain`, click → lightbox; round glass zoom button top-right, prev/next mid-edges, counter pill bottom-center, thumbnail strip (`w-12 h-12`, active `border-charcoal`) above it.
  - Lightbox: `bg-black/95` portal, glass circular controls, `n / N` counter, thumb row, keyboard `Esc`/`←`/`→`, scroll lock.
- **Right (`p-5 md:p-8 lg:p-12`), order:**
  1. Serif H1 (`text-xl md:text-3xl`) + price (`text-lg md:text-xl`) + optional burgundy "Out of stock" eyebrow (`text-[11px] tracking-widest uppercase`).
  2. **Trust row:** `Truck` "Free delivery" + `RefreshCw` "14-day returns" (`text-[10px] text-muted-foreground gap-4`).
  3. Divider `border-t border-border`.
  4. Color swatches — *only when `colors.length > 1`* (label "Color : {name}").
  5. Size chips + `+ Size Guide` brass link (modal shows `/images/guide_size.PNG`); inline validation `text-xs text-burgundy` ("Select a size to continue").
  6. **CTA row:** Add to Cart (Solid-dark, `flex-1`) + wishlist square (`w-11 h-11 border`, liked = burgundy tint); then full-width Buy Now (ghost) → adds + routes to `/checkout`.
  7. Editorial italic line.
  8. Two accordions (`border-t`, trigger `text-xs tracking-wider uppercase` + rotating chevron): Description (+ category) and Delivery (carries *"Free delivery on orders over 1000 DH. Standard delivery takes 2-5 business days…"*).
- **Related:** `You may also like` — 4-up grid, same card hover zoom, `py-16`.
- **JSON-LD** Product schema inline (`MAD`, availability, `aggregateRating 4.8` when likes > 0).

### 5.6 Checkout (`/checkout`)

Single narrow column (`max-w-2xl`), **not** a multi-step wizard:

1. Serif H1.
2. **Order summary** above the form: line items `{Name} (Size: 42) x1 … {n} DH`, total row `border-t font-medium text-lg`.
3. Form fields with leading icons: Full Name (required) · Email (optional, marked) · Phone (`+212` pattern) · **Delivery point on map** (hint + `DeliveryMap`) · Address textarea.
4. **DeliveryMap:** react-leaflet, `h-64`, OSM tiles, click-to-pick + draggable **burgundy pin** (`#7b1e3b` SVG), default Casablanca, `scrollWheelZoom={false}`, `next/dynamic ssr:false` with `bg-muted animate-pulse` skeleton.
5. Solid-burgundy full-width submit (`py-3.5 tracking-widest`) with loading spinner; `OUT_OF_STOCK` surfaces as form-level `role="alert"`.
6. Success → `clearCart()` → `router.replace(/order/{id})`. Empty cart → centered state + burgundy "Browse Shop".

### 5.7 Order confirmation (`/order/[id]`)

Centered `max-w-2xl`: big `CheckCircle text-green-600` → serif "Thank you for your order!" → **order card** (`border rounded-lg`): muted header strip with order number (last 8 chars uppercased) + status pill; item rows; footer with locale-aware long date + "Delivery to: {name} — {address}" (guest-safe projection — no email/phone). Actions: WhatsApp (green) + Continue Shopping (Solid-dark → brass hover).

### 5.8 Search overlay

Full-screen `bg-charcoal/95 backdrop-blur`, content `max-w-xl`. Underlined input row (`border-b border-cream/15`), auto-focus 150ms, **300ms debounce**, fetches `?search=…&limit=8&hideOos=1` (out-of-stock excluded). Results: `w-11 h-11` thumb + name + category + price `DH`, rows `hover:bg-cream/5`; states for typing/searching/empty; "View all results" footer → `/shop?search=…`. Monogram **M** fallback thumb.

### 5.9 Language gate

First visit only (no `locale` cookie): full-screen charcoal, `z-[200]`, brand block + three stacked option rows (🇬🇧 English / 🇲🇦 العربية / 🇫🇷 Français) with flag, name, native name, chevron; `fadeInUp` stagger `0.4 + i*0.1`s; hover `border-brass bg-cream/5`; fades out `opacity-400ms` after choice. Sets `dir` + `lang` at runtime.

### 5.10 Customer chat widget

Fixed `bottom-6 right-6`: WhatsApp FAB (`#25D366`) above charcoal chat FAB. Name gate (`w-80` card, charcoal header "Chat with us") → window `w-80 h-[450px] rounded-xl` with **connection dot** (green/yellow), minimize (hides body, stays mounted) + close. Bubbles: own `bg-charcoal text-cream`, other `bg-muted`, `max-w-[80%] rounded-xl`, sender name in brass `text-[10px]`, timestamps micro. Enter sends / Shift+Enter newline. Identity in cookies (`chat_customer_id`), conversation `conv_{id}`.

### 5.11 Admin

- **Shell:** cream page (`bg-background` #f2ede6) + top header grid — `.font-brand` "Lyzane" · `PillNav` · `TopActions`. No sidebar; mobile nav is an off-canvas drawer.
- **Nav:** pill bar `bg-admin-card shadow-admin p-1.5 rounded-admin-pill`. Active item = **brass** pill (`bg-brass text-charcoal`) animated between items with `layoutId` + spring; inactive `text-charcoal/70 hover:bg-charcoal/5`; unread badge burgundy.
- **Primary actions:** **burgundy** `bg-burgundy text-cream hover:bg-charcoal` (Add Product, login submit, product-form submit); account avatar stays charcoal.
- **Surfaces:** card `#f7f2ea` (`--color-admin-card`) on cream `#f2ede6`; eyebrows + table headers `text-brass-dark` (#7d6238); "view all" links `hover:text-brass-dark`. Ink stat card = `bg-charcoal` with **brass** label + value.
- **Filters:** `Segmented`, selected = `bg-brass text-charcoal`.
- **Dashboard:** 4 KPI cards (`grid sm:grid-cols-2 lg:grid-cols-4`), first is the ink card; then Recent orders + Messages panels.
- **Products list:** desktop table (`th text-[11px] tracking-[0.15em] uppercase text-brass-dark`, row hover `bg-muted/20`, status pills, pencil + archive actions) / mobile card stack; header with count + burgundy "Add Product".
- **Product wizard:** `max-w-2xl`, 4 steps (Details → Pricing → Colors → Review) with burgundy completed circles, charcoal current, `h-px` burgundy connectors; color tabs with swatch + embedded remove; dashed dropzone (uploading state = burgundy tint + pulsing `CloudUpload`); image grid `grid-cols-4 md:grid-cols-5` with hover delete + **"Cover" badge** on first; size chips; per-size stock inputs (default 10, helper: *"0 marks a size sold out; when every size is 0 the product is hidden from the shop"*); Review tiles `bg-muted/50 rounded-lg`.

---

## 6. Responsive Behavior Matrix

| Area | Mobile (<768) | Desktop (≥768) |
|---|---|---|
| Navbar | `h-16`, hamburger → full-height charcoal menu, wordmark hidden `<sm` | `h-20`, centered link row `gap-8`, transparent→solid on scroll |
| Footer | charcoal theme | cream theme (dual `md:` overrides) |
| Landing (ArtOfShoe) | stacked (text → image) until `lg`, `y` entrances, no numeral/brackets | two cols `gap-24`, image `aspect-[16/11]` |
| Landing (statement) | centered stack, `py-20` | centered stack, `py-24`, `min-h-[560px]` |
| BrandGrid | 2 cols | 4 cols |
| Shop grid | 2 cols, `gap-3` | 3 cols (`md`) → 4 cols (`lg`), `gap-5` |
| ProductCard heart | always visible | reveal on `group-hover` |
| PDP | stacked: media `45vh` → info; CTA row wraps (`gap-2`) | `1fr / 0.85fr` split, media `55vh` self-centered |
| Gallery | same controls (thumb strip may overflow on narrow) | same |
| Admin | pill nav collapses to hamburger → off-canvas drawer, card list | inline pill nav, table |
| Product form | single column, `p-4` panels | same (stays `max-w-2xl`), `md:p-6` |
| Type | eyebrow `10px`, H2 `26px` | eyebrow `11px`, H2 up to `48–60px` |

Touch specifics already in code (respect them): wishlist heart never hover-gated on mobile; gallery arrows are ≥40px targets; chips ≥32px; `hover` states must have `active`/tap equivalents.

---

## 7. E-commerce UX Contracts

### 7.1 Catalog & pricing
- Prices `{n} DH`; sort/filter state lives in the URL (shareable, back-button safe).
- Out-of-stock products hidden from search (`hideOos=1`) and can be hidden from grid when all sizes = 0; PDP still renders with burgundy "Out of stock" + disabled CTAs (`disabled:opacity-40`).
- Stock is per-size (`stock[size] > 0`); absent `stock` = untracked (all available).

### 7.2 Product media
- Gallery order = `images[]` order; first image = cover (shop card, JSON-LD).
- Color selection swaps `displayImages` + size list and **resets selected size**.
- Missing media → monogram **M** (never a broken-image icon).

### 7.3 Add-to-cart
- **Idempotent:** tapping Add twice must *not* double quantity (`ensureItem` semantics — qty changes happen only in the drawer stepper). Design copy/feedback must not imply "+1 per tap".
- Feedback = in-place morph for 2s (§3.1) — no toasts, no drawer auto-open.
- Card flow: no sizes → adds directly as "One Size"; has sizes → first tap reveals inline size picker (`Select size` label + chips), second tap adds.
- Buy Now = ensureItem + navigate `/checkout`.

### 7.4 Cart & shipping
- Drawer is the cart surface; persists in `localStorage` (`lyzane-cart`), hydration-gated badge (`useCartHydrated`) to avoid SSR mismatch.
- Badge: `bg-burgundy text-[9px] w-4 h-4 rounded-full`, only when count > 0.
- **Free delivery threshold = 1000 DH exists only as copy** (PDP accordion, meta description). There is *no* progress bar or shipping math in the cart — if you design one, it's a feature proposal, not a restyle (§10).

### 7.5 Wishlist & likes
- Dual system: local wishlist store (`lyzane-wishlist`, heart on cards/PDP) + server `likeCount` via `POST /api/products/:id/like` (optimistic with rollback; displayed on cards as `♥ n`).
- Liked state: `fill-burgundy text-burgundy` (card) / `border-burgundy text-burgundy bg-burgundy/5` (PDP), `aria-pressed` always set.

### 7.6 Checkout & orders
- Guest checkout only (name, optional email, phone, map pin, address). Phone regex `/^\+?[\d\s()-]{6,}$/`.
- Order statuses drive the pill palette (§2.1); confirmation exposes no PII beyond what the guest typed.
- WhatsApp CTA on confirmation is a first-class channel (Morocco market reality) — keep it visually distinct (green), never brand-tinted.

---

## 8. Internationalization & RTL

- Locales: **en / ar / fr**; copy keys grouped as `nav, hero, artOfShoe, brandGrid, craft, splitFeature, shop, search, product, cart, checkout, order, footer` in `src/locales/{en,ar,fr}.json`. *Design changes that add user-facing strings must be added to all three files* (surgical edits only — never reformat).
- `dir` flips at runtime on `<html>`; `[dir="rtl"]` forces `text-align: right` and swaps heading fonts to Noto Sans Arabic; `.font-brand` tracking relaxes `0.35em → 0.05em`.
- **Design for RTL by mirroring, not re-layout:** use logical properties/start-end thinking; any `left-`/`right-`-absolute decoration (corner brackets, ghost numerals, arrows) must be expected to flip. Framer `x` entrances should mirror (text enters from the "start" side).
- Currency `DH` stays LTR-anchored in RTL (format as `… DH` with number LTR).
- Dates render locale-aware (order page uses `Intl` long format).

---

## 9. Accessibility Baseline

**Already in place (keep it):**
- Semantic heading order per page; landing visual H1 is `sr-only`.
- `aria-label` on all icon-only buttons (cart, search, menu, close ×N, chat FABs, gallery arrows).
- `aria-pressed` on wishlist toggles; `role="alert"` on form errors; `role="status"` on loading blocks.
- Focus management: search auto-focus, modal click-outside + Escape, lightbox keyboard nav, body scroll locks.
- Passive scroll listeners; `fetchPriority="high"` on LCP wordmark; `next/font` swap; `alt` text = product name (+ index for gallery), decorative images `alt=""`.
- Contrast discipline: cream/charcoal pairs exceed AA for body sizes; brass is *not* used for small body text on cream (eyebrows only, and mostly on dark or large enough to pass as UI labels).

**Known gaps (design-level, fix opportunistically):**
1. No `focus-visible` styles on landing/outline buttons.
2. Cart drawer thumbnails render the **M monogram instead of `item.image`** (image is stored — render it).
3. No reduced-motion handling (`prefers-reduced-motion`) for parallax/curtain/stagger.
4. Color is never the *only* signal (slashes/dots exist) but size-guide modal lacks `role="dialog"`/focus trap.
5. Lightbox/search z-index tiers are ad-hoc (§3.5).
6. Video has no pause control for users (autoplay is global).

---

## 10. Known Design Debt & sanctioned opportunities

When given free rein, these are the *highest-value* design moves that stay inside the system:

1. **Cart drawer line-item thumbnails** — show `item.image` (fallback M). Trivial, high polish.
2. **Free-shipping progress bar** above drawer footer: "Add {n} DH for free delivery" with brass fill toward 1000 DH. Aligns copy with UI; needs store support (currently copy-only).
3. **PDP media skeleton** (`[slug]/loading.tsx` is text-only today).
4. **Quantity stepper on PDP** (drawer-only today) — or explicit "qty in cart" indicator.
5. **Card color swatches** (cards are color-blind today).
6. **Consolidate overlay z-scale** and add `role="dialog"` + focus trap to size guide/search.
7. **`prefers-reduced-motion`** variants for IntroReveal, parallax, and entrances.
8. **Focus-visible** ring (brass, `outline-offset-2`) as a global base-layer rule.
9. `font-brand` is admin-only; storefront wordmark is an image — if you propose typographic branding on the storefront, specify tracking `0.35em`, weight 400, uppercase, and an Arabic counterpart.
10. Name mismatch: `HeroCarousel` is a single parallax video, `LandingSections` composes BrandGrid+SplitFeature — don't assume carousel/slider semantics when redesigning.

---

## 11. Do / Don't

**Do**
- Express new UI in tokens: `bg-charcoal`, `text-brass`, `border-border`, `font-heading`.
- Pair every serif display with a tracked micro-label.
- Keep monochrome surfaces; let photography supply color.
- Use the five button archetypes before inventing a sixth.
- Animate entrances with `y:30→0` / side `x`, `once: true`, margin `-100px`.
- Provide empty/loading/error states for every data surface (patterns in §3.7).
- Ship copy in en/ar/fr and verify the layout at 360px *and* in RTL.
- Prefer borders over shadows; prefer `backdrop-blur` glass over solid overlays on media.

**Don't**
- Introduce a new font, a pure gray (`#f3f4f6` etc.), or pure black/white surfaces.
- Use burgundy for decoration or brass for large fills.
- Round everything (storefront inputs are square; radius is earned by floating elements).
- Bounce/spring UI chrome (springs are for drawers only) or add spinners where a state morph exists.
- Auto-open the cart on add, use toast spam, or break idempotent add.
- Put sentence-case text in buttons/tabs, or uppercase headlines.
- Hard-code `left`/`right` logic that won't mirror in RTL.
- Add dependencies for things the system already does (motion = Framer, icons = lucide-react, state = zustand, forms = RHF + zod).

---

## 12. Implementation Notes for Produced Designs

- **Stack constraints:** Next.js 16 App Router (`params`/`searchParams` are Promises), React 19, **Tailwind v4** (`@theme inline` in `globals.css` — token changes happen there, no config file), Framer Motion 12, zustand 5 (persisted stores `lyzane-cart` / `lyzane-wishlist`), lucide-react icons, react-hook-form + zod v4 (⚠️ `.partial()` keeps `.default()` values — never spread partial parses over stored objects), react-leaflet for maps, `next/image` everywhere (remote Cloudinary, `sizes` required, `fill` inside aspect-ratio boxes).
- **Component locations:** `components/{layout,landing,shop,chat,admin}/`, pages under `app/(shop)` and `app/(admin)` route groups. Match neighboring file style; no comments unless asked.
- **Verification loop:** `npx tsc --noEmit` · `npm run lint` (baseline: 1 warning in ProductGallery) · `npx vitest run` (52 tests) · `npm run build`. Local server: `AUTH_TRUST_HOST=true npm run start`.
- **Media:** Cloudinary (`res.cloudinary.com/dzrsbjdma`) for products/brand; hero & craft videos are large mp4s (hero ~24MB, craft ~1.7MB `preload="auto"`) — any redesign touching them must keep `playsInline muted loop` and scrim.
- **Icons:** lucide-react only, default sizes `w-3.5`/`w-4`/`w-5` in buttons.

---

*End of document. Proposals that reference section numbers (e.g. "uses button archetype 3 + eyebrow recipe §2.2") are easier to review and accept.*
