// The Curves filter's editor, in its panel: one curve per channel of the
// chosen colour space, on core's node-curve editor, which owns the drawing and
// the gestures. The curve is kept as G'MIC takes it, flat x,y pairs in 0..100,
// from x 0 to x 100.

import type { CurvePoint } from "../safelight";
import { React, api } from "../rt";
import type { EditorProps } from "./editors";
import { COLOR_SPACE, CURVE_CHANNELS, IDENTITY, MIN_GAP, curveAt, readCurves, type Curve } from "./models";

const nodesOf = (curve: Curve): CurvePoint[] => Array.from({ length: curve.length / 2 }, (_, i) => ({ x: curve[i * 2] / 100, y: curve[i * 2 + 1] / 100 }));

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const round = (v: number): number => Math.round(v * 1e6) / 1e6;

/** What the editor made of `prev`, as G'MIC keeps it: the ends stay at x 0 and 100, so a node dragged
 *  along x there only moves in y; null when the gesture took an end away. */
function curveOf(nodes: readonly CurvePoint[], prev: Curve): Curve | null {
  const last = nodes.length - 1;
  if (nodes.length < prev.length / 2 && (nodes[0].x > 0 || nodes[last].x < 1)) return null;
  return nodes.flatMap((n, i) => [i === 0 ? 0 : i === last ? 100 : round(clamp(n.x * 100, 0, 100)), round(clamp(n.y * 100, 0, 100))]);
}

export function CurvesEditor(props: EditorProps) {
  const ui = api.ui;
  const t = api.i18n.useT();
  const { NodeCurveEditor } = api.components;
  const [channel, setChannel] = React.useState(0);
  /** Whether the gesture changed anything, so a bare click adds no undo step. */
  const changed = React.useRef(false);
  const space = Math.min(8, Math.max(0, Math.round(Number(props.values[COLOR_SPACE] ?? 0)) || 0));
  const labels = CURVE_CHANNELS[space];
  const shown = Math.min(channel, labels.length - 1);
  const curves = readCurves(props.data);
  const curve = curves[shown];
  const latest = React.useRef(curve);
  latest.current = curve;
  const step = `${props.name}: ${labels[shown].toLowerCase()} curve`;

  const write = (next: Curve) => {
    latest.current = next;
    props.setData({ curves: curves.map((c, i) => (i === shown ? next : c)) });
  };

  return (
    <ui.Stack gap={6}>
      <ui.SegmentedControl size="sm" value={String(shown)} onChange={(v) => setChannel(Number(v))} options={labels.map((label, i) => ({ value: String(i), label: t(label) }))} />
      <div title={t("Drag a point to move it, drag on the curve to add one, right-click a point to remove it, double-click to reset the curve.")}>
        <NodeCurveEditor
          label={t("{channel} curve", { channel: t(labels[shown]) })}
          nodes={nodesOf(curve)}
          evaluate={(x) => clamp(curveAt(latest.current, x * 100) / 100, 0, 1)}
          minGap={MIN_GAP / 100}
          onChange={(nodes) => {
            const next = curveOf(nodes, latest.current);
            if (!next) return;
            changed.current = true;
            write(next);
          }}
          onCommit={() => {
            if (!changed.current) return;
            changed.current = false;
            props.commit(step);
          }}
          onReset={() => {
            changed.current = false;
            write([...IDENTITY]);
            props.commit(`${step} reset`);
          }}
        />
      </div>
      <ui.Row gap={6} justify="flex-end">
        <ui.Button
          size="sm"
          variant="ghost"
          onClick={() => {
            write([...IDENTITY]);
            props.commit(`${step} reset`);
          }}
        >
          {t("Reset curve")}
        </ui.Button>
      </ui.Row>
    </ui.Stack>
  );
}
