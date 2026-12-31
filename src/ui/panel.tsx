import { useEffect, useMemo, useState } from "preact/hooks";
import { say } from "../core/say";
import { openSettings } from "../core/settings";
import { useSync } from "../core/use-sync";
import { copyFrom } from "../page/clipboard";
import { fromExtension } from "../page/from-extension";
import { Brand, Confirm, CopyOld, isBusy, MainButton, needsConfirm, SecondButton, Settings, Status, useConfirmReset } from "./parts";
import { Roster } from "./roster";

const jump = (box: string) => document.querySelector(`[data-box="${box}"]`)?.scrollIntoView({ block: "center" });

/** The side panel and the small window: the same content in two places. The small window closes on a click outside it. */
export function Panel({ layout }: { layout: "panel" | "popup" }) {
  const page = useMemo(fromExtension, []);
  const { state, press } = useSync(page);
  const [sure, setSure] = useState(false);
  const [away, setAway] = useState(false);
  const words = say(state, layout);
  const ask = needsConfirm(state);
  useConfirmReset(state, setSure);
  useEffect(() => page.onAway(setAway), [page]);

  return (
    <div class="ui">
      <header class="hd">
        <Brand heading="h1" />
        <Settings busy={isBusy(state)} onOpen={() => void page.tab().then(openSettings)} />
      </header>
      <Status {...words} jump={jump} />
      <Roster state={state} />
      <div class="gap" />
      <div class="ft">
        {away && (
          <button type="button" class="out" data-testid="go-back" onClick={() => void page.goBack().catch(() => setAway(false))}>
            กลับไปหน้า SGS
          </button>
        )}
        {ask && <Confirm state={state} on={sure} set={setSure} />}
        <CopyOld state={state} copy={(text) => copyFrom(document.body, text)} />
        <SecondButton second={words.second} press={press} />
        <MainButton key="main" state={state} action={words.action} off={ask && !sure} press={press} />
      </div>
    </div>
  );
}
