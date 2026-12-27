# Lyzane motion layer

A motion and transition bundle for the storefront as it stands. It adds no
colour, no spacing, no layout and no component of its own — every piece either
wraps something already in `mouquassin/src` or is a class you add to markup that
is already there.

Stack assumed: Next.js App Router, Tailwind v4, `motion/react`, TypeScript.

---

## Install

```
mouquassin/src/
  styles/motion.css                      ← new
  lib/motion.ts                          ← replaces the current one
  hooks/usePrefersReducedMotion.ts
  hooks/useShake.ts
  hooks/useFlyToBag.ts
  hooks/useCountPop.ts
  components/motion/Reveal.tsx
  components/motion/Parallax.tsx
  components/motion/SectionCurtain.tsx
  components/motion/PageTransition.tsx
  components/motion/TransitionLink.tsx
  components/motion/Cursor.tsx
  components/motion/MagneticButton.tsx
  components/motion/IntroCurtain.tsx
```

1. **Import the stylesheet** at the end of `app/globals.css`:

   ```css
   @import "../styles/motion.css";
   ```

2. **Replace `lib/motion.ts`.** The old file exported `EASE` as a single curve
   while the landing components defined a second, different `EASE` locally. The
   new file names both (`EASE.standard`, `EASE.entrance`) and nothing is
   redefined per file again. Existing imports of `drawerSpring` and `tiltSpring`
   keep working unchanged.

3. **Wrap the app once** in `components/layout/client-providers.tsx`, inside
   `I18nProvider` and outside the page content:

   ```tsx
   <PageTransition>
     {children}
     <Cursor />
   </PageTransition>
   ```

   `Cursor` renders nothing on `/admin` if you keep it next to the existing
   `CustomerChat` pathname guard.

4. **Set the nav height** once, so the pinned section parks under the navbar
   rather than behind it:

   ```css
   :root { --lz-nav-h: 80px; }
   ```

No other wiring. Everything below is opt-in, piece by piece.

---

## What each piece replaces, in the files you have

| Effect | Where it goes | Replaces |
|---|---|---|
| Scroll reveal | `class="lz-reveal"` on any section block | the per-file `whileInView` blocks in `NewArrivals`, `ArtOfShoe`, `CategoryTriptych` |
| Parallax | `<Parallax layer="media">` round the hero video, `layer="copy"` round the hero copy | nothing — new |
| Section curtain | `SectionCurtain.Pinned` round `CategoryTriptych`, `.Over` round `CraftSection` | the flat section break in `LandingSections` |
| Page transition | `<TransitionLink>` in `Navbar`, `ProductCard`, cart Checkout | plain `<Link>` navigation |
| Cursor | `data-cursor="View"` on gallery and card images, `"Drag"` on the arrivals rail | nothing — new |
| Magnetic CTA | `<MagneticButton>` round the hero and PDP primary CTA | the static `.lift` hover |
| Fly to bag | `useFlyToBag()` in `ProductDetail` and `ProductCard` | the hand-rolled WAAPI block in `ProductDetail` |
| Badge pop | `useCountPop(count)` in `Navbar` | the `useSyncExternalStore` pop branch |
| Size shake | `useShake()` in `ProductDetail` | the inline `[0,6,-6,4,-4,0]` keyframes |
| Intro curtain | `<IntroCurtain>` on `/` | `IntroReveal` — 1200ms every visit, no reduced-motion branch |
| Pending state | `class="lz-pending"` on the review grid while refetching | the `opacity-60` literal |

---

## Usage, one line each

```tsx
// Scroll reveal — pure CSS, works in a server component
<section className="lz-reveal">…</section>

// …or with a stagger inside one group
<div className="lz-group">
  {items.map((p, i) => <Reveal key={p.id} index={i}><Card {...p} /></Reveal>)}
</div>

// Parallax hero
<div className="relative h-[760px] overflow-hidden">
  <Parallax layer="media"><video … className="absolute inset-0 size-full object-cover" /></Parallax>
  <Parallax layer="copy" className="absolute inset-0 flex items-center">…</Parallax>
  <span className="lz-cue block h-[88px] w-px bg-brass" />
</div>

// Section curtain
<SectionCurtain.Pinned><CategoryTriptych /></SectionCurtain.Pinned>
<SectionCurtain.Over><CraftSection /></SectionCurtain.Over>

// Page transition
<TransitionLink href={`/shop/${product.slug}`}>…</TransitionLink>

// Cursor fields
<div data-cursor="View" className="lz-zoom">…</div>

// Micro-interactions, no component needed
<a className="lz-sweep">Shop</a>
<button className="lz-lift lz-press">Add to bag</button>
<div className="lz-zoom"><Image … /><span className="lz-rule h-px bg-brass" /></div>

// Fly to bag + badge
const flyToBag = useFlyToBag();
const onAdd = () => { ensureItem(item); flyToBag(imgRef.current); };
<span className={`badge ${useCountPop(count)}`}>{count}</span>

// Size error
const { ref, className, fire } = useShake<HTMLDivElement>();
<div ref={ref} className={`grid grid-cols-5 gap-2 ${className}`}>…</div>
if (!size) { fire({ scrollIntoView: true, focus: true }); setError(true); }
```

---

## Shared element across a route change

The curtain covers the handover, so a shared element is optional. If you want
the product photo to travel from the grid card to the PDP instead, give both the
same name and let the browser do it:

```tsx
<Image style={{ viewTransitionName: `lz-hero` }} … />
```

`motion.css` already styles `::view-transition-old(lz-hero)` and `-new`. Only one
element on a page may carry a given name, so set it on the clicked card only
(`isActive ? 'lz-hero' : undefined`). Browsers without the View Transitions API
fall back to the curtain alone, which is the same timing and reads fine.

---

## The reduced-motion contract

`prefers-reduced-motion: reduce` means *no movement*, not *less movement*. State
changes stay visible; they become instant or a cross-fade. Every piece here
honours it, including the JS-driven ones, where a CSS media query does nothing
on its own.

| Pattern | With motion | Reduced |
|---|---|---|
| Intro curtain | 700ms slide-up, once a session | never renders |
| Page transition | 600ms out, 600ms in | immediate navigation, no curtain |
| Scroll reveal | y 32 → 0, 600ms | final position, no transition |
| Parallax | scroll-linked drift | still media |
| Section curtain | sticky handover | sections simply follow one another |
| Cursor | ring lerped at 0.14 | not mounted; native pointer |
| Magnetic CTA | leans 6px | no lean |
| Fly to bag | 600ms clone flight | badge updates, no clone |
| Badge pop | 1.4 → 1 | number changes |
| Size shake | 6px, 300ms, once | border, message, focus moves to the grid |
| Image zoom | scale 1.045, 900ms | no zoom |

`usePrefersReducedMotion` listens for `change`, so turning the setting on
mid-session stops what is running rather than waiting for a reload.

---

## Rules worth keeping

- **Three questions.** Before writing an animation, answer one: where did this
  come from, what just changed, is anything happening. If none applies, delete it.
- **One hero per transition.** When a sheet opens, the sheet moves. The backdrop
  fades; the content does not also stagger in.
- **Exit is 60% of entrance.** `exitOf()` in `lib/motion.ts` does the arithmetic.
- **Stagger within a group, never across groups**, capped at four items.
- **Transform and opacity only.** Anything touching `height`, `top` or `width`
  either sits on a flex/grid parent that absorbs it, or is wrong. The accordion
  is the sanctioned exception.
- **Nothing loops** except the hero video, the craft video and the proof dot.

---

## Browser support

Scroll-driven animations (`animation-timeline: view()`) carry the reveals, the
parallax and the scroll cue. Where they are unsupported, those elements render
at their final state — visible, still, nothing missing. Everything else is
transitions, Web Animations and `motion/react`, all broadly supported.
