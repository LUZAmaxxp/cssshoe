"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ShoeStage } from "../shoe3d/ShoeStage";
import type { Stage, ViewName } from "../shoe3d/engine/scene";
import {
  COGNAC,
  DEFAULT_DESIGN,
  FINISHES,
  FOILS,
  LEATHERS,
  PANELS,
  SIZES,
  TINTS,
  cleanInitials,
  craftWhatsAppUrl,
  isPanel,
  partLabel,
  partValue,
  partsOf,
  shapeLabel,
  ticket,
  toDesign,
  type CraftStrings,
  type Design,
  type Finish,
  type Panel,
  type PartId,
  type ShoeModel,
} from "@/lib/craft";
import "../../styles/film-grain.css";
import "./craft.css";

const KEY = "lyzane_design";
const VIEWS: ViewName[] = ["three", "side", "top", "back", "sole"];
/** The angle that shows a part best when it is chosen from the list. */
const LOOK: Partial<Record<PartId, ViewName>> = {
  lining: "laces",
  lace: "laces",
  initials: "side",
  edge: "side",
  cap: "toe",
};

const swatchFill = (hex: string, finish?: Finish) =>
  finish === "patent"
    ? `linear-gradient(115deg, #fff0 38%, #fff6 46%, #fff0 56%), ${hex}`
    : finish === "calf"
      ? `linear-gradient(160deg, #ffffff2b, #fff0 55%), ${hex}`
      : hex;

type Props = {
  strings: CraftStrings;
  /** NEXT_PUBLIC_WHATSAPP_NUMBER. */
  whatsappNumber: string;
  /** From ?design= or a customisable product. Without it, the visitor's last design is restored. */
  initial?: Design | null;
  /** Name of the product the visitor came from. */
  fromName?: string;
};

export function CraftStudio({ strings: s, whatsappNumber, initial, fromName }: Props) {
  const [design, setDesign] = useState<Design>(() => initial ?? COGNAC);
  const [past, setPast] = useState<Design[]>([]);
  const [part, setPart] = useState<PartId>("vamp");
  const [view, setView] = useState<ViewName>("three");
  const [size, setSize] = useState<number | null>(null);
  const [over, setOver] = useState<PartId | null>(null);
  const [noWebgl, setNoWebgl] = useState(false);
  const [origin, setOrigin] = useState("https://lyzane.ma");
  const stage = useRef<Stage | null>(null);
  const restored = useRef(false);
  const skipSave = useRef(true);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate client-only origin
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (initial) {
      restored.current = true;
      return;
    }
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- restore saved design after hydration
        setDesign(toDesign(JSON.parse(saved)));
      }
    } catch {
      /* private mode or damaged data: keep the default */
    }
    restored.current = true;
  }, [initial]);

  useEffect(() => {
    if (!restored.current) return;
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(design));
    } catch {
      /* nothing to do */
    }
  }, [design]);

  const change = useCallback(
    (next: Partial<Design>, remember = true) => {
      if (remember) setPast((p) => [...p.slice(-29), design]);
      const d = { ...design, ...next };
      setDesign(d);
      setPart((p) => (partsOf(d).includes(p) ? p : "vamp"));
    },
    [design]
  );

  const look = (v: ViewName) => {
    setView(v);
    stage.current?.view(v);
  };
  const choose = (p: PartId, turn: boolean) => {
    if (!partsOf(design).includes(p)) return;
    setPart(p);
    stage.current?.flash(p);
    const v = LOOK[p];
    if (turn && v) look(v);
  };
  const undo = () => {
    const last = past[past.length - 1];
    if (!last) return;
    setPast(past.slice(0, -1));
    setDesign(last);
    setPart((p) => (partsOf(last).includes(p) ? p : "vamp"));
  };

  const parts = partsOf(design);
  const panel = isPanel(part) ? part : null;
  const list = panel ? LEATHERS : part === "initials" ? [] : TINTS[part as keyof typeof TINTS];
  const current = panel
    ? design[panel][0]
    : part === "initials"
      ? ""
      : (design[part as keyof typeof TINTS] as string);
  const label = `${shapeLabel(design, s)}. ${partLabel(design, "vamp", s)}: ${partValue(design, "vamp", s)}`;
  const wa = craftWhatsAppUrl({
    number: whatsappNumber,
    design,
    size,
    strings: s,
    origin,
    from: fromName,
  });

  const seg = (key: string | number, text: string | number, on: boolean, pick: () => void) => (
    <button key={key} type="button" className="cr-seg" aria-pressed={on} onClick={pick}>
      {text}
    </button>
  );

  return (
    <>
      <div className="cr-bench">
        <section className="cr-stage" aria-label={s.stage}>
          <ShoeStage
            design={design}
            label={label}
            fallbackSrc={
              design.model === "moccasin"
                ? "/shoe3d/night/oxblood.webp"
                : "/shoe3d/night/cognac.webp"
            }
            style={{ position: "absolute", inset: 0 }}
            options={{
              view: "three",
              span: 3.7,
              mSpan: 3.6,
              spanY: 1.9,
              shiftY: -0.01,
              onPick: (p) => choose(p, false),
              onHover: (p) => setOver((o) => (o === p ? o : p)),
            }}
            onReady={(st) => {
              stage.current = st;
              setNoWebgl(!st);
            }}
          />
          <div className="film-grain film-grain--light" aria-hidden="true" />
          <p className="cr-hint">
            {noWebgl
              ? s.noWebgl
              : over && parts.includes(over)
                ? `${partLabel(design, over, s)}: ${partValue(design, over, s)}`
                : s.hint}
          </p>
          <div className="cr-views">
            <div role="group" aria-label={s.viewGroup}>
              {VIEWS.map((v) => (
                <button
                  key={v}
                  type="button"
                  className="cr-view"
                  aria-pressed={view === v}
                  onClick={() => look(v)}
                >
                  {s.views[v as keyof CraftStrings["views"]]}
                </button>
              ))}
            </div>
            <div>
              <button type="button" className="cr-view" disabled={!past.length} onClick={undo}>
                {s.undo}
              </button>
              <button
                type="button"
                className="cr-view"
                onClick={() => {
                  change(DEFAULT_DESIGN);
                  setPart("vamp");
                  setSize(null);
                  look("three");
                }}
              >
                {s.reset}
              </button>
            </div>
          </div>
        </section>

        <aside className="cr-panel" aria-label={s.choices}>
          <div className="cr-body">
            <h1 className="font-heading cr-title">{s.title}</h1>
            {fromName && <p className="cr-from">{s.from.replace("{name}", fromName)}</p>}
            <div className="cr-row" role="group" aria-label={s.modelGroup}>
              {(["derby", "moccasin"] as ShoeModel[]).map((m) =>
                seg(
                  m,
                  s.models[m],
                  design.model === m,
                  () => design.model !== m && change({ model: m })
                )
              )}
            </div>
            <div className="cr-row cr-row--tight" role="group" aria-label={s.shapeGroup}>
              {(["cap", "plain"] as const).map((t) =>
                seg(
                  t,
                  s.shapes[design.model][t],
                  design.toe === t,
                  () => design.toe !== t && change({ toe: t })
                )
              )}
            </div>
            <div className="cr-parts" role="group" aria-label={s.partGroup}>
              {parts.map((p) => (
                <button
                  key={p}
                  type="button"
                  className="cr-part"
                  aria-pressed={part === p}
                  onClick={() => choose(p, true)}
                >
                  {partLabel(design, p, s)}
                </button>
              ))}
            </div>

            {part === "initials" ? (
              <div className="cr-options">
                <label htmlFor="craft-initials" className="cr-current">
                  {s.initialsLabel}
                </label>
                <input
                  id="craft-initials"
                  className="font-heading cr-initials"
                  value={design.initials}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(e) => {
                    change({ initials: cleanInitials(e.target.value) }, false);
                    if (view !== "side") look("side");
                  }}
                />
                <div className="cr-row" role="group" aria-label={s.foilGroup}>
                  {FOILS.map((f) =>
                    seg(
                      f.id,
                      s.foils[f.id as keyof CraftStrings["foils"]],
                      design.foil === f.hex,
                      () => change({ foil: f.hex })
                    )
                  )}
                </div>
              </div>
            ) : (
              <div className="cr-options">
                <div className="cr-now">
                  <p className="cr-current" aria-live="polite">
                    {partLabel(design, part, s)}: {partValue(design, part, s)}
                  </p>
                  {panel && (
                    <button
                      type="button"
                      className="cr-link"
                      onClick={() =>
                        change(
                          Object.fromEntries(PANELS.map((k) => [k, design[panel]])) as Record<
                            (typeof PANELS)[number],
                            Panel
                          >
                        )
                      }
                    >
                      {s.everywhere}
                    </button>
                  )}
                </div>
                <div className="cr-swatches">
                  {list.map((w) => {
                    const name = s.colours[w.id as keyof CraftStrings["colours"]];
                    return (
                      <button
                        key={w.id}
                        type="button"
                        className="cr-swatch"
                        aria-label={name}
                        title={name}
                        aria-pressed={w.hex === current}
                        style={{
                          background: swatchFill(w.hex, panel ? design[panel][1] : undefined),
                        }}
                        onClick={() =>
                          change(panel ? { [panel]: [w.hex, design[panel][1]] } : { [part]: w.hex })
                        }
                      />
                    );
                  })}
                </div>
                {panel && (
                  <div className="cr-row" role="group" aria-label={s.finishGroup}>
                    {FINISHES.map((f) =>
                      seg(f, s.finishes[f], design[panel][1] === f, () =>
                        change({ [panel]: [design[panel][0], f] })
                      )
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="cr-foot">
            <div className="cr-size" role="group" aria-label={s.size}>
              <span>{s.size}</span>
              <div dir="ltr">{SIZES.map((n) => seg(n, n, size === n, () => setSize(n)))}</div>
            </div>
            <a className="cr-send" href={wa} target="_blank" rel="noopener noreferrer">
              {s.send}
            </a>
            <p className="cr-note">{s.sendNote}</p>
          </div>
        </aside>
      </div>

      <section className="cr-ticket" aria-labelledby="craft-ticket">
        <div>
          <h2 id="craft-ticket" className="font-heading">
            {s.ticketTitle}
          </h2>
          <p>{s.ticketBody}</p>
        </div>
        <dl>
          {ticket(design, size, s).map((r) => (
            <div key={r.key}>
              <dt>{r.label}</dt>
              <dd>
                {r.hex && <i aria-hidden="true" style={{ background: r.hex }} />}
                <bdi>{r.value}</bdi>
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
