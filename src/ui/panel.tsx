import { useEffect, useMemo, useState } from "preact/hooks";
import { say } from "../core/say";
import { openSettings } from "../core/settings";
import { useSync } from "../core/use-sync";
import { activeTab, fromExtension } from "../page/from-extension";
import { Brand, Confirm, MainButton, needsConfirm, Settings, Status } from "./parts";
import { Roster } from "./roster";

/** The side panel and the small window: the same content in two places. */
export function Panel() {
  const page = useMemo(fromExtension, []);
  const { state, press } = useSync(page);
  const [sure, setSure] = useState(false);
  const words = say(state);
  const ask = needsConfirm(state);
  // Every new reading has to be confirmed again.
  useEffect(() => setSure(false), [state]);

  return (
    <div class="ui">
      <header class="hd">
        <Brand />
        <Settings
          onOpen={async () => {
            await openSettings(await activeTab());
          }}
        />
      </header>
      <Status {...words} />
      <Roster state={state} />
      <div class="gap" />
      <div class="ft">
        {ask && <Confirm on={sure} set={setSure} />}
        <MainButton state={state} action={words.action} off={ask && !sure} press={press} />
      </div>
    </div>
  );
}
