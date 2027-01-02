import type { ComponentChildren } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import { looksOf } from "../core/plan";
import { type Say, say } from "../core/say";
import { openSettings } from "../core/settings";
import { useSync } from "../core/use-sync";
import { copyFrom } from "../page/clipboard";
import { fromExtension } from "../page/from-extension";
import { Brand, CheckFirst, CopyOld, isBusy, MainButton, Questions, SecondButton, Settings, Status, useAnswers } from "./parts";
import { Roster } from "./roster";

type Parts = {
  sync: ReturnType<typeof useSync>;
  answers: ReturnType<typeof useAnswers>;
  words: Say;
  jump: (box: string) => void;
  copy: (text: string) => boolean;
  children?: ComponentChildren;
};

/** What the side panel and the small window have below their top. */
export const PanelBody = ({ sync: { state, press, way, edit, batch }, answers, words, jump, copy, children }: Parts) => (
  <>
    <Status {...words} jump={jump} />
    <Roster state={answers.seen} edit={edit} batch={batch} />
    <div class="gap" />
    <div class="ft">
      {children}
      <Questions state={state} answers={answers} jump={jump} />
      <CopyOld state={state} copy={copy} />
      <CheckFirst way={way} />
      <SecondButton second={words.second} press={press} />
      <MainButton key="main" state={state} action={words.action} off={answers.off} press={(does) => press(does, answers.how === "empty")} />
    </div>
  </>
);

function jump(id: string) {
  const box = document.querySelector(`[data-box="${id}"]`);
  box?.scrollIntoView({ block: "center" });
  box?.querySelector("input")?.select();
}

export function Panel() {
  const page = useMemo(fromExtension, []);
  const sync = useSync(page);
  const { state, way, batch } = sync;
  const [away, setAway] = useState(false);
  const answers = useAnswers(state, batch);
  const words = say(answers.seen, "panel", answers.how === "replace", way);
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
      <PanelBody sync={sync} answers={answers} words={words} jump={jump} copy={(text) => copyFrom(document.body, text)}>
        {away && (
          <button type="button" class="out" data-testid="go-back" onClick={() => void page.goBack().catch(() => setAway(false))}>
            กลับไปหน้า SGS
          </button>
        )}
      </PanelBody>
    </div>
  );
}
