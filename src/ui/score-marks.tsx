import { useLayoutEffect, useState } from "preact/hooks";
import type { Look } from "../core/types";
import { looksOf } from "../core/plan";
import type { State } from "../core/use-sync";

type Mark = { id: string; text: string; tone: Look | "ok" | "no"; old: string };
type Place = Mark & { x: number; y: number; width: number; height: number; roomForOld: boolean };

function marksOf(state: State): Mark[] {
  const plan = "plan" in state ? state.plan : null;
  if (plan?.status !== "ready" && plan?.status !== "bad") return [];
  const cells = plan.rows.flatMap((row) => row.cells);
  if (state.step === "plan") {
    const looks = new Map(looksOf(plan).map(({ id, look }) => [id, look]));
    return cells.flatMap(({ id, value, before, state: cell }) => {
      const tone = looks.get(id);
      // A score that stays as it is shows what SGS has.
      const stays = cell === "kept" || cell === "same";
      return tone ? [{ id, tone, text: stays ? before : value, old: stays ? "" : before }] : [];
    });
  }
  // SGS has the scores now and its own boxes show them, so only draw around them.
  const wrong = state.step === "checked" ? state.wrong : [];
  return cells
    .filter(({ state: cell }) => cell === "new" || (cell === "same" && state.step === "checked"))
    .map(({ id }) => ({ id, text: "", old: "", tone: wrong.includes(id) ? "no" : state.step === "checked" ? "ok" : "new" }));
}

/** The old score goes beside the box, but never over the next one. */
function hasNext(id: string, right: number) {
  const row = id.slice(0, id.lastIndexOf("_") + 1);
  return [...document.querySelectorAll(`input[type="text"][id^="${row}"]`)].some((box) => {
    const { left, width } = box.getBoundingClientRect();
    return width > 0 && left >= right && left < right + 56;
  });
}

function place(mark: Mark): Place[] {
  const box = document.getElementById(mark.id);
  if (!box) return [];
  const { left, top, right, width, height } = box.getBoundingClientRect();
  if (!width) return [];
  return [{ ...mark, x: left + scrollX, y: top + scrollY, width, height, roomForOld: !!mark.old && !hasNext(mark.id, right) }];
}

/** The new scores, drawn over SGS's boxes. The boxes themselves stay as they are until the teacher fills them. */
export function ScoreMarks({ state }: { state: State }) {
  const [places, setPlaces] = useState<Place[]>([]);
  useLayoutEffect(() => {
    const marks = marksOf(state);
    const update = () => setPlaces(marks.flatMap(place));
    update();
    let frame = 0;
    const later = (event?: unknown) => {
      // The marks are part of the page and move with it.
      if (event instanceof Event && event.type === "scroll" && event.target === document) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    const size = new ResizeObserver(later);
    size.observe(document.body);
    // A table that scrolls inside the page moves its boxes too, so listen while the event is on its way down.
    addEventListener("scroll", later, true);
    addEventListener("resize", later);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      removeEventListener("scroll", later, true);
      removeEventListener("resize", later);
    };
  }, [state]);

  return (
    <div class="marks" aria-hidden="true">
      {places.map(({ id, text, tone, old, x, y, width, height, roomForOld }) => (
        <span key={id} class={`mark ${tone} ${text ? "" : "ring"}`} style={{ left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px` }}>
          {text}
          {roomForOld && <s>เดิม {old}</s>}
        </span>
      ))}
    </div>
  );
}
