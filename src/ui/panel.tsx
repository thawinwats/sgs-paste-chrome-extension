import { useEffect, useMemo, useState } from "preact/hooks";
import { looksOf } from "../core/plan";
import { say } from "../core/say";
import { openSettings } from "../core/settings";
import { useSync } from "../core/use-sync";
import { copyFrom } from "../page/clipboard";
import { fromExtension } from "../page/from-extension";
import { Brand, CheckFirst, CopyOld, isBusy, MainButton, Questions, SecondButton, Settings, Status, useAnswers } from "./parts";
import { Roster } from "./roster";

function jump(id: string) {
  const box = document.querySelector(`[data-box="${id}"]`);
  box?.scrollIntoView({ block: "center" });
  box?.querySelector("input")?.select();
}

/** The side panel and the small window: the same content in two places. The small window closes on a click outside it. */
export function Panel({ layout }: { layout: "panel" | "popup" }) {
  const page = useMemo(fromExtension, []);
  const { state, press, way, edit, batch } = useSync(page);
  const [away, setAway] = useState(false);
  const answers = useAnswers(state, batch);
  const words = say(answers.seen, layout, answers.how === "replace", way);
  useEffect(() => page.onAway(setAway), [page]);
  const { seen } = answers;
  // `seen` is a new object on every draw while an answer is given, so compare what it says.
  const looks = JSON.stringify(seen.step === "plan" ? looksOf(seen.plan) : []);
  useEffect(() => page.colour(JSON.parse(looks)), [page, looks, state]);

  return (
    <div class="ui">
      <header class="hd">
        <Brand heading="h1" />
        <Settings busy={isBusy(state)} onOpen={() => void page.tab().then(openSettings)} />
      </header>
      <Status {...words} jump={jump} />
      <Roster state={seen} edit={edit} batch={batch} />
      <div class="gap" />
      <div class="ft">
        {away && (
          <button type="button" class="out" data-testid="go-back" onClick={() => void page.goBack().catch(() => setAway(false))}>
            กลับไปหน้า SGS
          </button>
        )}
        <Questions state={state} answers={answers} jump={jump} />
        <CopyOld state={state} copy={(text) => copyFrom(document.body, text)} />
        <CheckFirst way={way} />
        <SecondButton second={words.second} press={press} />
        <MainButton key="main" state={state} action={words.action} off={answers.off} press={(does) => press(does, answers.how === "empty")} />
      </div>
    </div>
  );
}
