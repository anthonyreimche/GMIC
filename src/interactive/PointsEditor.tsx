// Points drawn on the photo for Warp (keypoints: press on what to move, drag
// it where it goes) and Colorize (colour points). In the panel, a switch to
// place them and the list; over the photo, the points as core's handles (a
// colour point showing its colour, a keypoint's shift dashed), and while
// placing, a layer that takes presses (placing holds the canvas as a tool; see
// Overlay). Double-click a point to remove it.

import { React, api } from "../rt";
import { shared, useShared } from "../state";
import type { CanvasEditorProps, EditorProps } from "./editors";
import { percentAt } from "./handles";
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
    const t = api.i18n.useT();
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
                ? t("Esc when done.")
                : kind === "warp"
                  ? t("Press on what to move and drag it where it goes. Drag a keypoint to change it; double-click it to remove it.")
                  : t("Press on the photo to place the colour below there; drag a point to move it, double-click it to remove it.")
            }
            onClick={() => setPlacing(!placing)}
          >
            {placing ? t("Done") : kind === "warp" ? t("Add keypoints on the photo") : t("Place colours on the photo")}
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
              {t("Clear")}
            </ui.Button>
          )}
        </ui.Row>
        {kind === "colour" && (
          <ColourControl label={t("Colour to place")} value={brush} onChange={(rgb) => shared().setState({ brush: rgb })} />
        )}
        {kind === "colour" &&
          points.map((p, i) => (
            <ui.Row key={i} gap={6}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <ColourControl
                  label={t("Colour {number}", { number: i + 1 })}
                  value={p.slice(2)}
                  onChange={(rgb) => write(points.map((q, j) => (j === i ? [q[0], q[1], ...rgb] : q)))}
                  onCommit={() => props.commit(`${props.name}: colour`)}
                />
              </div>
              <ui.Button
                size="sm"
                variant="ghost"
                aria-label={t("Remove colour {number}", { number: i + 1 })}
                onClick={() => {
                  write(points.filter((_, j) => j !== i));
                  props.commit(`${props.name}: colour removed`);
                }}
              >
                ×
              </ui.Button>
            </ui.Row>
          ))}
        {kind === "warp" && <ui.Text tone="muted">{t("{count} keypoints", { count: points.length })}</ui.Text>}
      </ui.Stack>
    );
  };
}

export function pointsCanvas(kind: PointsKind) {
  return function PointsCanvas(props: CanvasEditorProps & { id: string }) {
    const t = api.i18n.useT();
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
    const screen = (x: number, y: number) => ({ x: image.x + (x / 100) * image.w, y: image.y + (y / 100) * image.h });
    const moveTo = (i: number, at: [number, number]) => write(points.map((p, j) => (j === i ? [...at, ...p.slice(2)] : p)));
    const { HandleDot, HandleLine } = api.develop;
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
        <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none" }}>
          {kind === "warp" &&
            points.map(([dx, dy, sx, sy], i) => <HandleLine key={`shift${i}`} from={screen(sx, sy)} to={screen(dx, dy)} dashed />)}
          {points.map((p, i) => (
            <HandleDot
              key={i}
              at={screen(p[0], p[1])}
              swatch={kind === "colour" ? hex(p.slice(2)) : undefined}
              hot={dragging === i}
              label={kind === "warp" ? t("{name}: keypoint {number}", { name: props.name, number: i + 1 }) : t("{name}: colour {number}", { name: props.name, number: i + 1 })}
              role="slider"
              valueText={`${Math.round(p[0])} %, ${Math.round(p[1])} %`}
              title={t("Drag to move; double-click to remove")}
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
        </svg>
      </div>
    );
  };
}
