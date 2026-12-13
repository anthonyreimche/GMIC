// One installed filter or script as a Develop panel: its switch, its
// settings for the open photo, and a marker where its preview isn't at true
// scale. A setting moved while it's off switches it on.

import { React, api } from "./rt";
import { stepParams, stepValues } from "./jobs";
import { ParamControls } from "./ParamControls";
import { itemKey, readState, statePatch, withData, withValue, type Item, type ItemState } from "./stack";
import { editorFor } from "./interactive";
import { ensureCatalogue, openStore, shared, useInstalled, useShared } from "./state";
import { isSettable, keyOf, type ParamValue } from "./gmic/params";
import { filterOf } from "./gmic/catalogue";

function write(id: string, state: ItemState): void {
  api.stores.useDevelopStore.getState().setDynParams(statePatch(id, state));
}

function commit(label: string, detail?: string): void {
  void api.stores.useDevelopStore.getState().commitEdit(`G'MIC: ${label}`, { detail });
}

/** A setting's value as its control shows it, to say what a step set. */
function valueText(value: ParamValue | undefined): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value === "boolean") return value ? "On" : "Off";
  if (Array.isArray(value)) return value.map((n) => String(+n.toFixed(4))).join(", ");
  return typeof value === "number" ? String(+value.toFixed(4)) : value;
}

/** The panel's Reset: off, at its defaults. */
export function resetItem(item: Item): void {
  write(item.id, { on: false, values: {} });
  commit(`${item.name} reset`);
}

function Body(props: { item: Item }) {
  const ui = api.ui;
  const t = api.i18n.useT();
  const { item } = props;
  const stored = api.stores.useDevelopStore((s) => s.paramBag[itemKey(item.id)]);
  const catalogue = useShared((s) => s.catalogue);
  const problem = useShared((s) => s.problem);
  const error = useShared((s) => s.status.error);
  const state = readState({ [itemKey(item.id)]: stored }, item.id);
  const params = React.useMemo(() => stepParams(item, catalogue), [item, catalogue]);
  const values = React.useMemo(() => stepValues(params, state?.values ?? {}), [params, state?.values]);
  React.useEffect(() => {
    if (item.kind === "filter") ensureCatalogue();
  }, [item.kind]);
  const filter = item.kind === "filter" && catalogue ? (filterOf(catalogue, item) ?? undefined) : undefined;

  if (item.kind === "filter" && !catalogue) {
    return (
      <ui.Stack gap={6}>
        <ui.Text tone="muted">{problem ? problem.text : t("Reading G'MIC's filters…")}</ui.Text>
        {problem && (
          <ui.Button size="sm" onClick={() => openStore("filters")}>
            {t("Open the G'MIC store")}
          </ui.Button>
        )}
      </ui.Stack>
    );
  }
  if (item.kind === "filter" && !filter) {
    return (
      <ui.Stack gap={6}>
        <ui.Text tone="muted">{t("This G'MIC has no \"{name}\" filter. Update G'MIC's filters in Preferences, or remove it in the G'MIC store.", { name: item.name })}</ui.Text>
      </ui.Stack>
    );
  }

  const editor = filter?.interactive ? editorFor(filter.command) : undefined;
  const shownParams = editor ? params.filter((p) => "name" in p && editor.settings.includes(p.name)) : params;
  const change = (key: string, value: ParamValue) => write(item.id, withValue(readCurrent(item.id), key, value));
  const nameOf = (key: string) => params.filter(isSettable).find((p) => keyOf(p) === key)?.name ?? key;
  const notes = shownParams.flatMap((p) => (p.kind === "note" && p.text ? [p.text] : [])).join("\n\n");
  const previewScale = editor?.previewScale ?? filter?.previewScale ?? "any";
  const scale = previewScale !== "any" ? previewScale : null;
  return (
    <ui.Stack gap={8}>
      <ui.Row gap={6} justify="space-between">
        <ui.Toggle
          label={t("On")}
          checked={state?.on === true}
          onChange={(on) => {
            const current = readCurrent(item.id);
            write(item.id, { ...current, on, values: current?.values ?? values });
            commit(`${item.name} ${on ? "on" : "off"}`);
          }}
        />
        {(scale || notes !== "") && (
          <ui.Row gap={4}>
            {scale && (
              <span
                title={
                  scale === "actual"
                    ? t("Its settings are in pixels: judge it at 100 %.")
                    : t("Judge it with the whole photo in view: zoomed in, its preview can differ from the export.")
                }
              >
                <ui.Badge>{scale === "actual" ? "100 %" : t("Whole photo")}</ui.Badge>
              </span>
            )}
            {notes !== "" && (
              <span title={notes}>
                <ui.Badge>{t("Notes")}</ui.Badge>
              </span>
            )}
          </ui.Row>
        )}
      </ui.Row>
      <ParamControls params={shownParams} values={values} onChange={change} onCommit={(key) => commit(`${item.name}: ${nameOf(key).toLowerCase()}`, valueText(stepValues(params, readCurrent(item.id)?.values ?? {})[key]))} />
      {editor?.Panel && filter && (
        <editor.Panel
          id={item.id}
          name={item.name}
          filter={filter}
          values={values}
          data={state?.data}
          setData={(data) => write(item.id, withData(readCurrent(item.id), data))}
          commit={(label) => commit(label.replace(/^G'MIC: /, ""))}
        />
      )}
      {shownParams.length === 0 && !editor && <ui.Text tone="muted">{t("No settings.")}</ui.Text>}
      {item.kind === "script" && (
        <ui.Button size="sm" variant="ghost" onClick={() => openStore("scripts", item.id)}>
          {t("Edit script…")}
        </ui.Button>
      )}
      {state?.on && error && (
        <div style={{ display: "grid", whiteSpace: "pre-wrap" }}>
          <ui.Text role="alert" selectable>
            {error}
          </ui.Text>
        </div>
      )}
    </ui.Stack>
  );
}

/** The bag as the store holds it now: a drag outruns renders. */
function readCurrent(id: string): ItemState | null {
  return readState(api.stores.useDevelopStore.getState().paramBag, id);
}

export function FilterPanel(props: { id: string }) {
  const item = useInstalled().find((i) => i.id === props.id);
  if (!item) return null;
  return (
    <div style={{ padding: 12 }} onPointerDownCapture={() => shared().setState({ focus: props.id })}>
      <Body item={item} />
    </div>
  );
}
