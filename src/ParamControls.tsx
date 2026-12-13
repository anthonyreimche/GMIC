// A filter's or script's parameters as controls.

import { React, api } from "./rt";
import { keyOf, type Param, type ParamValue, type ParamValues } from "./gmic/params";
import { OWN_EFFECT_LEFT_OUT, useHsl } from "./colour";

function ColourControl(props: { name: string; value: number[]; onChange(v: number[]): void; onCommit(): void }) {
  const ui = api.ui;
  const t = api.i18n.useT();
  const [hsl, change] = useHsl(props.value);
  const alpha = props.value.length > 3 ? props.value[3] : null;
  return (
    <ui.Row gap={6}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <ui.ColourField
          label={props.name}
          hue={hsl.hue}
          saturation={hsl.saturation}
          lightness={hsl.lightness}
          pick={OWN_EFFECT_LEFT_OUT}
          onChange={(c) => {
            const rgb = change(c);
            props.onChange(alpha === null ? rgb : [...rgb, alpha]);
          }}
          onCommit={props.onCommit}
        />
      </div>
      {alpha !== null && (
        <>
          <ui.Text tone="muted">{t("Opacity")}</ui.Text>
          <ui.NumberInput
            value={alpha}
            min={0}
            max={255}
            width="4.5em"
            aria-label={t("{name} opacity", { name: props.name })}
            onBlur={props.onCommit}
            onChange={(a) => props.onChange([...props.value.slice(0, 3), Math.max(0, Math.min(255, a))])}
          />
        </>
      )}
    </ui.Row>
  );
}

/** A slider's step: a round number near 1/200 of its range, fine enough to
 *  land on its minimum and its default. */
function sliderStep(p: { kind: "float" | "int"; min: number; max: number; default: number }): number {
  if (p.kind === "int") return 1;
  const raw = Math.max((p.max - p.min) / 200, 1e-4);
  const e = 10 ** Math.floor(Math.log10(raw));
  let step = Number(([1, 2, 5].map((m) => m * e).find((s) => s >= raw) ?? 10 * e).toPrecision(1));
  const offGrid = (v: number) => Math.abs(v - Math.round(v / step) * step) > step * 1e-6;
  while ((offGrid(p.min) || offGrid(p.default)) && step > 1e-4) step = Number((step / 10).toPrecision(1));
  return step;
}

/** `value` on the slider's steps, as the slider reports its own values: it
 *  prints the value it is given as it is. */
function snapped(value: number, min: number, step: number): number {
  const decimals = (String(step).split(".")[1] ?? "").length;
  return Number((Math.round((value - min) / step) * step + min).toFixed(decimals));
}

/** A point's step, in % of the photo. */
export const POINT_STEP = 0.01;
export const snapPercent = (v: number): number => Number(v.toFixed(2));

/** A point's label: G'MIC's own names often carry the unit already. */
const pointLabel = (name: string) => (name.includes("%") ? name : `${name} (%)`);

const isSlider = (p: Param): p is Extract<Param, { kind: "float" | "int" }> => p.kind === "float" || p.kind === "int";
const drawsNothing = (p: Param) => p.kind === "note" || p.kind === "fixed" || p.kind === "link" || p.kind === "heading";

type Indexed = { p: Param; i: number };

/** Runs of consecutive sliders, each other param on its own. */
function rows(params: readonly Indexed[]): Indexed[][] {
  const out: Indexed[][] = [];
  for (const item of params) {
    if (drawsNothing(item.p)) continue;
    const last = out.at(-1);
    if (last && isSlider(item.p) && isSlider(last[0].p)) last.push(item);
    else out.push([item]);
  }
  return out;
}

type Group = { title: string | null; at: number; params: Indexed[] };

/** The params in the groups G'MIC titles: a heading starts one, and a
 *  separator or the next heading ends it. */
function groups(params: readonly Param[]): Group[] {
  const out: Group[] = [{ title: null, at: 0, params: [] }];
  params.forEach((p, i) => {
    if (p.kind === "heading") out.push({ title: p.text, at: i, params: [] });
    else if (p.kind === "separator" && out.at(-1)!.title !== null) out.push({ title: null, at: i, params: [{ p, i }] });
    else out.at(-1)!.params.push({ p, i });
  });
  return out;
}

/** Each change goes to `onChange` as it happens, under the setting's key;
 *  `onCommit` ends a gesture (a slider's release, a field's blur, a click) as
 *  one undo step. */
export function ParamControls(props: {
  params: readonly Param[];
  values: ParamValues;
  onChange(key: string, value: ParamValue): void;
  onCommit(key: string): void;
}) {
  const ui = api.ui;
  const { Slider } = api.components;
  const now = (key: string, value: ParamValue) => {
    props.onChange(key, value);
    props.onCommit(key);
  };
  const control = ({ p, i }: Indexed) => {
    if (drawsNothing(p)) return null;
    if (p.kind === "separator") return <div key={i} style={{ height: 4 }} />;
    const key = keyOf(p);
    switch (p.kind) {
      case "float":
      case "int": {
        const step = sliderStep(p);
        return (
          <Slider
            key={i}
            label={p.name}
            value={snapped(Number(props.values[key] ?? p.default), p.min, step)}
            min={p.min}
            max={p.max}
            step={step}
            defaultValue={p.default}
            onChange={(v) => props.onChange(key, p.kind === "int" ? Math.round(v) : v)}
            onCommit={() => props.onCommit(key)}
          />
        );
      }
      case "bool":
        return (
          <ui.Toggle key={i} label={p.name} checked={props.values[key] === true} onChange={(v) => now(key, v)} />
        );
      case "choice":
        return (
          <ui.Field key={i} label={p.name}>
            <ui.Select
              ariaLabel={p.name}
              value={String(props.values[key] ?? p.default)}
              options={p.choices.map((label, n) => ({ value: String(n), label }))}
              onChange={(v) => now(key, Number(v))}
            />
          </ui.Field>
        );
      case "color": {
        const value = props.values[key];
        return (
          <ColourControl
            key={i}
            name={p.name}
            value={Array.isArray(value) ? value : p.default}
            onChange={(v) => props.onChange(key, v)}
            onCommit={() => props.onCommit(key)}
          />
        );
      }
      case "point": {
        const value = props.values[key];
        const [x, y] = (Array.isArray(value) ? value : p.default).map(snapPercent);
        return (
          <ui.Field key={i} label={pointLabel(p.name)}>
            <ui.Row gap={6}>
              <ui.Text tone="muted">X</ui.Text>
              <ui.NumberInput value={x} step={POINT_STEP} width="5em" aria-label={`${p.name} x`} onBlur={() => props.onCommit(key)} onChange={(v) => props.onChange(key, [v, y])} />
              <ui.Text tone="muted">Y</ui.Text>
              <ui.NumberInput value={y} step={POINT_STEP} width="5em" aria-label={`${p.name} y`} onBlur={() => props.onCommit(key)} onChange={(v) => props.onChange(key, [x, v])} />
            </ui.Row>
          </ui.Field>
        );
      }
      case "text":
        return (
          <ui.Field key={i} label={p.name}>
            <ui.TextInput
              aria-label={p.name}
              value={String(props.values[key] ?? p.default)}
              onBlur={() => props.onCommit(key)}
              onChange={(v) => props.onChange(key, v)}
            />
          </ui.Field>
        );
    }
  };
  const drawn = (params: readonly Indexed[]) =>
    rows(params).map((row) =>
      isSlider(row[0].p) ? (
        <ui.Stack key={`s${row[0].i}`} gap={2}>
          {row.map(control)}
        </ui.Stack>
      ) : (
        control(row[0])
      ),
    );
  return (
    <ui.Stack gap={6}>
      {groups(props.params).map((group) => {
        if (group.title === null) return <React.Fragment key={`g${group.at}`}>{drawn(group.params)}</React.Fragment>;
        if (!group.params.some(({ p }) => !drawsNothing(p) && p.kind !== "separator")) return null;
        return (
          <ui.Section key={`g${group.at}`} title={group.title}>
            <ui.Stack gap={6}>{drawn(group.params)}</ui.Stack>
          </ui.Section>
        );
      })}
    </ui.Stack>
  );
}
