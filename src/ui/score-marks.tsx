import { useLayoutEffect, useState } from "preact/hooks";
import type { State } from "../core/use-sync";

type Mark = { id: string; text: string; tone: "new" | "ok" | "no"; old: string };
type Place = Mark & { x: number; y: number; width: number; height: number; roomForOld: boolean };

function marksOf(state: State): Mark[] {
  const plan = "plan" in state ? state.plan : null;
  if (plan?.status !== "ready" && plan?.status !== "bad") return [];
  const filled = state.step === "saving" || state.step === "filled" || state.step === "checked";
  const wrong = state.step === "checked" ? state.wrong : [];
  return plan.rows
    .flatMap(({ cells }) => cells)
    .filter(({ state: cell }) => cell === "new" || cell === "bad")
    .map(({ id, value, before, state: cell }) => ({
      id,
      // Once SGS has the scores, its own boxes show them. We only draw around them.
      text: filled ? "" : value,
      tone: cell === "bad" || wrong.includes(id) ? "no" : state.step === "checked" ? "ok" : "new",
      old: filled ? "" : before,
    }));
}

function place(mark: Mark): Place[] {
  const box = document.getElementById(mark.id);
  if (!box) return [];
  const { left, top, right, width, height } = box.getBoundingClientRect();
  if (!width) return [];
  // The old score goes beside the box, but never over the next one.
  const next = document.elementFromPoint(right + 50, top + height / 2);
  return [{ ...mark, x: left + scrollX, y: top + scrollY, width, height, roomForOld: !!mark.old && next?.tagName !== "INPUT" }];
}

/** The new scores, drawn over SGS's boxes. The boxes themselves stay as they are until the teacher fills them. */
export function ScoreMarks({ state }: { state: State }) {
  const [places, setPlaces] = useState<Place[]>([]);
  useLayoutEffect(() => {
    const marks = marksOf(state);
    const update = () => setPlaces(marks.flatMap(place));
    update();
    let frame = 0;
    const later = () => {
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
