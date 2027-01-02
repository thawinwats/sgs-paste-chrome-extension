import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { say } from "../core/say";
import { type Place, setPlace } from "../core/settings";
import { type Job, type SgsPage, useSync } from "../core/use-sync";
import { copyFrom } from "../page/clipboard";
import { ask } from "../page/from-table";
import { Close, Grip } from "./icons";
import { PanelBody } from "./panel";
import { Brand, isBusy, Settings, useAnswers } from "./parts";
import { ScoreMarks } from "./score-marks";

const EDGE = 8;
/** How far one press of an arrow key moves the window. */
const STEP = 24;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] };
const between = (value: number, most: number) => Math.max(EDGE, Math.min(value, most - EDGE));

/** A small window in the SGS page. The teacher moves it by its top, and it opens in the same place the next time. */
export function FloatingWindow({ page, job, place, onClose }: { page: SgsPage; job: Job | null; place: Place | null; onClose: () => void }) {
  const sync = useSync(page, job);
  const { state, way, batch } = sync;
  const win = useRef<HTMLElement>(null);
  const answers = useAnswers(state, batch);
  const words = say(answers.seen, "popup", answers.how === "replace", way);
  const busy = isBusy(state);

  /** Where the teacher wants it. It is drawn closer in while there is no room, and goes back when there is. */
  const [wanted, want] = useState<Place>(place ?? { x: Infinity, y: 16 });
  const [room, setRoom] = useState({ x: 0, y: 0 });
  useLayoutEffect(() => {
    const element = win.current;
    if (!element) return;
    const measure = () => setRoom({ x: document.documentElement.clientWidth - element.offsetWidth, y: innerHeight - element.offsetHeight });
    measure();
    const size = new ResizeObserver(measure);
    size.observe(element);
    addEventListener("resize", measure);
    return () => {
      size.disconnect();
      removeEventListener("resize", measure);
    };
  }, []);
  const inside = ({ x, y }: Place): Place => ({ x: between(x, room.x), y: between(y, room.y) });
  const at = inside(wanted);

  const drag = (event: PointerEvent & { currentTarget: HTMLElement }) => {
    if (event.button || (event.target as Element).closest(".ib")) return;
    const { currentTarget: top, pointerId, clientX, clientY } = event;
    top.setPointerCapture(pointerId);
    let moved: Place | null = null;
    const move = (to: PointerEvent) => {
      moved = inside({ x: at.x + to.clientX - clientX, y: at.y + to.clientY - clientY });
      want(moved);
    };
    const stop = () => {
      top.removeEventListener("pointermove", move);
      top.removeEventListener("lostpointercapture", stop);
      if (moved) void setPlace(moved);
    };
    top.addEventListener("pointermove", move);
    top.addEventListener("lostpointercapture", stop);
  };
  const nudge = (event: KeyboardEvent) => {
    const by = ARROWS[event.key];
    if (!by) return;
    event.preventDefault();
    const next = inside({ x: at.x + by[0], y: at.y + by[1] });
    want(next);
    void setPlace(next);
  };

  const close = useCallback(async () => {
    await page.keep(null);
    onClose();
  }, [page, onClose]);

  // The window comes last on the SGS page, so bring the keyboard to it. Reading the copied scores takes it away.
  const reading = state.step === "reading";
  useEffect(() => {
    const root = win.current?.getRootNode() as ShadowRoot | undefined;
    if (!reading && !root?.activeElement) win.current?.focus({ preventScroll: true });
  }, [reading]);

  /** Shows the box in SGS and in our list. */
  const jump = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ block: "center", inline: "nearest" });
    const box = win.current?.querySelector(`[data-box="${id}"]`);
    box?.scrollIntoView({ block: "nearest" });
    box?.querySelector("input")?.select();
  };

  return (
    <>
      <ScoreMarks state={answers.seen} />
      <section
        class="win"
        aria-label="SGS QuickSync"
        data-testid="window"
        tabIndex={-1}
        ref={win}
        style={{ left: `${at.x}px`, top: `${at.y}px` }}
        onKeyDown={({ key }) => key === "Escape" && !busy && void close()}
      >
        <div class="ui">
          <header class="hd" data-testid="move" onPointerDown={drag}>
            <button type="button" class="grip" data-testid="grip" aria-label="ย้ายหน้าต่างด้วยปุ่มลูกศร" title="ลากเพื่อย้าย" onKeyDown={nudge}>
              <Grip />
            </button>
            <Brand />
            <Settings busy={busy} onOpen={() => void ask({ ask: "settings" })} />
            <button type="button" class="ib" data-testid="close" aria-disabled={busy} onClick={() => !busy && void close()}>
              <Close />
              <span>ปิด</span>
            </button>
          </header>
          <PanelBody sync={sync} answers={answers} words={words} jump={jump} copy={(text) => copyFrom(win.current?.getRootNode() as ShadowRoot, text)} />
        </div>
      </section>
    </>
  );
}
