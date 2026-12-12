// Setting G'MIC up: the program it runs, found, chosen or downloaded, shown
// in Preferences and in the store until it's set up.

import { React, api } from "./rt";
import type { CommandDeps } from "./command";
import { DOWNLOAD_PAGE, HOMEBREW_COMMAND, currentPlatform, windowsDownload } from "./download";
import type { KeptProgram } from "./safelight";

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** The kept program and its version: undefined while asking. */
export function useProgram(deps: CommandDeps) {
  const [program, setProgram] = React.useState<KeptProgram | null | undefined>(undefined);
  const [version, setVersion] = React.useState("");
  const refresh = React.useCallback(async () => {
    const p = await deps.engine.program();
    setProgram(p);
    setVersion("");
    if (p) deps.engine.version().then(setVersion, () => setVersion(""));
  }, [deps]);
  React.useEffect(() => void refresh(), [refresh]);
  return { program, version, refresh };
}

export function ProgramSection(props: { deps: CommandDeps; program: KeptProgram | null; version: string; onChange(): void }) {
  const ui = api.ui;
  const t = api.i18n.useT();
  const [error, setError] = React.useState<string | null>(null);
  const act = (work: () => Promise<unknown>) => async () => {
    setError(null);
    try {
      await work();
      props.deps.engine.reset();
      props.onChange();
    } catch (e) {
      setError(message(e));
    }
  };
  const find = act(async () => {
    const found = await api.programs.locate("gmic");
    if (!found) setError(t("No gmic program was found where programs usually are, or it wasn't allowed. Choose it yourself."));
  });
  const choose = act(() => api.programs.pick({ title: t("Choose the gmic program"), replacing: props.program?.token ?? null }));
  const forget = act(async () => {
    if (props.program) await api.programs.forget(props.program.token);
  });
  return (
    <ui.Section title={t("G'MIC program")}>
      <ui.Stack gap={6}>
        {props.program ? (
          <>
            <div style={{ display: "grid", wordBreak: "break-all" }}>
              <ui.Text tone="muted" selectable>
                {props.version ? `G'MIC ${props.version}` : "G'MIC"} · {props.program.path}
              </ui.Text>
            </div>
            <ui.Row gap={6} wrap>
              <ui.Button size="sm" onClick={choose}>
                {t("Change…")}
              </ui.Button>
              <ui.Button size="sm" variant="ghost" onClick={forget}>
                {t("Forget")}
              </ui.Button>
            </ui.Row>
          </>
        ) : (
          <SetUpSteps find={find} choose={choose} />
        )}
        {error && (
          <ui.Text role="alert" selectable>
            {error}
          </ui.Text>
        )}
      </ui.Stack>
    </ui.Section>
  );
}

const stepsStyle = { margin: 0, paddingLeft: 18, listStyleType: "decimal", display: "grid", gap: 6 } as const;
const openInBrowser = (url: string) => void window.open(url, "_blank", "noopener,noreferrer");

/** How to get the gmic program on this platform, then find or choose it. */
export function SetUpSteps(props: { find(): void; choose(): void }) {
  const ui = api.ui;
  const t = api.i18n.useT();
  const platform = React.useMemo(currentPlatform, []);
  const [note, setNote] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const steps = { ...stepsStyle, fontSize: ui.tokens.textSm };

  const download = async () => {
    setNote(t("Looking up the newest G'MIC…"));
    const url = await windowsDownload((u) => api.network.fetch(u));
    openInBrowser(url);
    setNote(
      url === DOWNLOAD_PAGE
        ? t("gmic.eu's download page is open in your browser: get the command-line (CLI) zip for Windows.")
        : t("Your browser is downloading the zip."),
    );
  };
  const copy = async () => {
    await navigator.clipboard.writeText(HOMEBREW_COMMAND);
    setCopied(true);
  };
  const intro = <ui.Text tone="muted">{t("G'MIC is a free program, from gmic.eu, that this panel runs. Set it up once:")}</ui.Text>;

  if (platform === "windows") {
    return (
      <ui.Stack gap={6}>
        {intro}
        <ol style={steps}>
          <li>
            <ui.Button size="sm" variant="primary" onClick={() => void download()}>
              {t("Download G'MIC")}
            </ui.Button>
          </li>
          <li>{t("Unzip it into a folder you keep, such as Documents\\G'MIC.")}</li>
          <li>
            {t("Choose gmic.exe in that folder.")}
            <ui.Row gap={6} wrap>
              <ui.Button size="sm" onClick={props.choose}>
                {t("Choose…")}
              </ui.Button>
              <ui.Button size="sm" variant="ghost" onClick={props.find}>
                {t("Find G'MIC")}
              </ui.Button>
            </ui.Row>
          </li>
        </ol>
        {note && <ui.Text tone="muted">{note}</ui.Text>}
      </ui.Stack>
    );
  }

  if (platform === "mac") {
    return (
      <ui.Stack gap={6}>
        {intro}
        <ol style={steps}>
          <li>
            {t("Install it with Homebrew: in the Terminal app, run")}
            <ui.Row gap={6}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <ui.TextArea mono readOnly rows={1} aria-label={t("Homebrew command")} value={HOMEBREW_COMMAND} onChange={() => {}} />
              </div>
              <ui.Button size="sm" variant="ghost" onClick={() => void copy()}>
                {copied ? t("Copied") : t("Copy")}
              </ui.Button>
            </ui.Row>
          </li>
          <li>
            {t("Then find it here.")}
            <ui.Row gap={6} wrap>
              <ui.Button size="sm" variant="primary" onClick={props.find}>
                {t("Find G'MIC")}
              </ui.Button>
              <ui.Button size="sm" onClick={props.choose}>
                {t("Choose…")}
              </ui.Button>
            </ui.Row>
          </li>
        </ol>
        <ui.Text tone="muted">{t("No Homebrew yet? It installs from brew.sh.")}</ui.Text>
      </ui.Stack>
    );
  }

  return (
    <ui.Stack gap={6}>
      {intro}
      <ol style={steps}>
        <li>{t("Install your distribution's gmic package, such as {apt} or {dnf}.", { apt: "sudo apt install gmic", dnf: "sudo dnf install gmic" })}</li>
        <li>
          {t("Then find it here.")}
          <ui.Row gap={6} wrap>
            <ui.Button size="sm" variant="primary" onClick={props.find}>
              {t("Find G'MIC")}
            </ui.Button>
            <ui.Button size="sm" onClick={props.choose}>
              {t("Choose…")}
            </ui.Button>
            <ui.Button size="sm" variant="ghost" onClick={() => openInBrowser(DOWNLOAD_PAGE)}>
              {t("Download page")}
            </ui.Button>
          </ui.Row>
        </li>
      </ol>
    </ui.Stack>
  );
}

