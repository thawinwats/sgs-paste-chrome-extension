import { useEffect, useState } from "preact/hooks";
import { say } from "../core/say";
import { type Job, type SgsPage, useSync } from "../core/use-sync";
import { ask } from "../page/from-table";
import { Brand, Confirm, MainButton, needsConfirm, Settings, Status } from "./parts";
import { ScoreMarks } from "./score-marks";

export function TableBar({ page, job, onClose }: { page: SgsPage; job: Job | null; onClose: () => void }) {
  const { state, press } = useSync(page, job);
  const [sure, setSure] = useState(false);
  const words = say(state);
  const confirm = needsConfirm(state);
  // Every new reading has to be confirmed again.
  useEffect(() => setSure(false), [state]);

  const busy = state.step === "saving" || state.step === "showing";
  const finished = state.step === "filled" || (state.step === "checked" && !state.wrong.length);
  return (
    <>
      <ScoreMarks state={state} />
      <section class="bar" aria-label="SGS QuickSync">
        <header class="hd">
          <Brand />
        </header>
        <Status {...words} />
        {confirm && <Confirm on={sure} set={setSure} />}
        {!busy && (
          <button
            type="button"
            class="out"
            data-testid="close"
            onClick={async () => {
              await page.keep(null);
              onClose();
            }}
          >
            {finished ? "ปิด" : "ยกเลิก"}
          </button>
        )}
        <MainButton state={state} action={words.action} off={confirm && !sure} press={press} />
        <Settings onOpen={() => void ask({ ask: "settings" })} />
      </section>
    </>
  );
}
