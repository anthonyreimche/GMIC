// Points drawn on the photo for Warp (keypoints: press on what to move, drag
// it where it goes) and Colorize (colour points). In the panel, a switch to
// place them and the list; over the photo, the points as handles, and while
// placing, a layer that takes presses (placing holds the canvas as a tool; see
// Overlay). Double-click a point to remove it.

import { React, api } from "../rt";
import { shared, useShared } from "../state";
import type { CanvasEditorProps, EditorProps } from "./editors";
import { handleStyle, percentAt } from "./handles";
import { COLOUR_SIZE, WARP_SIZE, readPoints } from "./models";
import { OWN_EFFECT_LEFT_OUT, useHsl } from "../colour";

export type PointsKind = "warp" | "colour";

const SIZE: Record<PointsKind, number> = { warp: WARP_SIZE, colour: COLOUR_SIZE };
const WITHIN_PHOTO = [0, 100] as const;

const hex = (rgb: readonly number[]) => `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;

function usePlacing(id: string): [boolean, (on: boolean) => void] {
  const placing = useShared((s) => s.placing === id);
  const set = React.useCallback((on: boolean) => shared().setState(on ? { placing: id, focus: id } : { placing: null }), [id]);
  return [placing, set];
}

function ColourControl(props: { label: string; value: readonly number[]; onChange(rgb: number[]): void; onCommit?(): void }) {
  const [hsl, change] = useHsl(props.value);
  return <api.ui.ColourField label={props.label} {...hsl} pick={OWN_EFFECT_LEFT_OUT} onChange={(c) => props.onChange(change(c))} onCommit={props.onCommit} />;
}

export function pointsPanel(kind: PointsKind) {
  return function PointsPanel(props: EditorProps & { id: string }) {
    const ui = api.ui;
    const [placing, setPlacing] = usePlacing(props.id);
    const brush = useShared((s) => s.brush);
    const points = readPoints(props.data, SIZE[kind]);
    const write = (next: number[][]) => props.setData({ points: next });
    const noun = kind === "warp" ? "keypoints" : "colours";
    return (
      <ui.Stack gap={6}>
        <ui.Row gap={6} wrap>
          <ui.Button
            size="sm"
            active={placing}
            aria-pressed={placing}
            title={
              placing
                ? "Esc when done."
                : kind === "warp"
                  ? "Press on what to move and drag it where it goes. Drag a keypoint to change it; double-click it to remove it."
                  : "Press on the photo to place the colour below there; drag a point to move it, double-click it to remove it."
            }
            onClick={() => setPlacing(!placing)}
          >
            {placing ? "Done" : kind === "warp" ? "Add keypoints on the photo" : "Place colours on the photo"}
          </ui.Button>
          {points.length > 0 && (
            <ui.Button
              size="sm"
              variant="ghost"
              onClick={() => {
                write([]);
                props.commit(`${props.name}: ${noun} cleared`);
              }}
            >
              Clear
            </ui.Button>
          )}
        </ui.Row>
        {kind === "colour" && (
          <ColourControl label="Colour to place" value={brush} onChange={(rgb) => shared().setState({ brush: rgb })} />
        )}
        {kind === "colour" &&
          points.map((p, i) => (
            <ui.Row key={i} gap={6}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <ColourControl
                  label={`Colour ${i + 1}`}
                  value={p.slice(2)}
                  onChange={(rgb) => write(points.map((q, j) => (j === i ? [q[0], q[1], ...rgb] : q)))}
                  onCommit={() => props.commit(`${props.name}: colour`)}
                />
              </div>
              <ui.Button
                size="sm"
                variant="ghost"
                aria-label={`Remove colour ${i + 1}`}
                onClick={() => {
                  write(points.filter((_, j) => j !== i));
                  props.commit(`${props.name}: colour removed`);
                }}
              >
                ×
              </ui.Button>
            </ui.Row>
          ))}
        {kind === "warp" && <ui.Text tone="muted">{points.length === 1 ? "1 keypoint" : `${points.length} keypoints`}</ui.Text>}
      </ui.Stack>
    );
  };
}

export function pointsCanvas(kind: PointsKind) {
  return function PointsCanvas(props: CanvasEditorProps & { id: string }) {
    const root = React.useRef<HTMLDivElement>(null);
    const placing = useShared((s) => s.placing === props.id);
    const brush = useShared((s) => s.brush);
    const [dragging, setDragging] = React.useState<number | null>(null);
    /** Whether the gesture changed anything, so a bare click adds no undo step. */
    const changed = React.useRef(false);
    const points = readPoints(props.data, SIZE[kind]);
    const { image } = props;
    const write = (next: number[][]) => props.setData({ points: next });
    const noun = kind === "warp" ? "keypoint" : "colour";

    const percent = (e: React.PointerEvent): [number, number] => percentAt(root.current!, e, image, WITHIN_PHOTO);
    const screen = (x: number, y: number) => ({ left: image.x + (x / 100) * image.w, top: image.y + (y / 100) * image.h });
    const moveTo = (i: number, at: [number, number]) => write(points.map((p, j) => (j === i ? [...at, ...p.slice(2)] : p)));
    const drag = {
      onPointerMove: (e: React.PointerEvent) => {
        if (dragging === null) return;
        changed.current = true;
        moveTo(dragging, percent(e));
      },
      onPointerUp: () => {
        if (dragging === null) return;
        setDragging(null);
        if (!changed.current) return;
        props.commit(`${props.name}: ${noun}`);
      },
      onPointerCancel: () => setDragging(null),
    };

    return (
      <div ref={root} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        {placing && (
          <div
            data-testid="gmic-place-layer"
            style={{ position: "absolute", left: image.x, top: image.y, width: image.w, height: image.h, pointerEvents: "auto", cursor: api.cursors.resolve("crosshair"), touchAction: "none" }}
            onPointerDown={(e) => {
              const at = percent(e);
              e.currentTarget.setPointerCapture?.(e.pointerId);
              write([...points, kind === "warp" ? [...at, ...at] : [...at, ...brush]]);
              changed.current = true;
              setDragging(points.length);
            }}
            {...drag}
          />
        )}
        {kind === "warp" && (
          <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none" }}>
            {points.map(([dx, dy, sx, sy], i) => {
              const a = screen(sx, sy);
              const b = screen(dx, dy);
              return <line key={i} x1={a.left} y1={a.top} x2={b.left} y2={b.top} stroke="white" strokeWidth={1.5} strokeDasharray="3 2" />;
            })}
          </svg>
        )}
        {points.map((p, i) => (
          <div
            key={i}
            role="slider"
            aria-label={`${props.name}: ${noun} ${i + 1}`}
            aria-valuetext={`${Math.round(p[0])} %, ${Math.round(p[1])} %`}
            title="Drag to move; double-click to remove"
            style={{ ...handleStyle(12), ...screen(p[0], p[1]), background: kind === "colour" ? hex(p.slice(2)) : "rgba(255,255,255,0.15)" }}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.currentTarget.setPointerCapture?.(e.pointerId);
              changed.current = false;
              setDragging(i);
            }}
            onDoubleClick={() => {
              write(points.filter((_, j) => j !== i));
              props.commit(`${props.name}: ${noun} removed`);
            }}
            {...drag}
          />
        ))}
      </div>
    );
  };
}
