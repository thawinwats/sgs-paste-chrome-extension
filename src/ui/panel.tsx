import { useEffect, useMemo, useState } from "preact/hooks";
import { say } from "../core/say";
import { openSettings } from "../core/settings";
import { useSync } from "../core/use-sync";
import { activeTab, fromExtension } from "../page/from-extension";
import { Brand, Confirm, MainButton, needsConfirm, Settings, Status, useConfirmReset } from "./parts";
import { Roster } from "./roster";

/** The side panel and the small window: the same content in two places. The small window closes on a click outside it. */
export function Panel({ closes = false }: { closes?: boolean }) {
  const page = useMemo(fromExtension, []);
  const { state, press } = useSync(page);
  const [sure, setSure] = useState(false);
  const [away, setAway] = useState(false);
  const words = say(state, closes);
  const ask = needsConfirm(state);
  useConfirmReset(state, setSure);
  useEffect(() => page.onAway(setAway), [page]);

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
        {away && (
          <button type="button" class="out" data-testid="go-back" onClick={() => void page.goBack().catch(() => setAway(false))}>
            กลับไปหน้า SGS
          </button>
        )}
        {ask && <Confirm on={sure} set={setSure} />}
        <MainButton state={state} action={words.action} off={ask && !sure} press={press} />
      </div>
    </div>
  );
}
