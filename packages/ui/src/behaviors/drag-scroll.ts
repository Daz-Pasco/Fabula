import { definePrimitive } from "@ui-sdk/core";
import { createVelocityTracker, projectDistance } from "@ui-sdk/core/gesture";

const threshold = 4;
const glide = 0.996;

export const dragScroll = definePrimitive({
  name: "drag-scroll",
  options: {},
  state: (_options: object) => ({ dragging: false }),
  api: ({ store }) => {
    let grip: { x: number; left: number } | null = null;
    const pace = createVelocityTracker();
    let dragged = false;

    return {
      internal: {
        press(row: Element, event: PointerEvent) {
          dragged = false;
          grip = null;

          if (event.pointerType !== "mouse" || event.button !== 0) return;
          if (row.scrollWidth <= row.clientWidth) return;

          grip = { x: event.clientX, left: row.scrollLeft };
          pace.reset();
          pace.add(event.timeStamp, event.clientX);
        },
        move(row: Element, event: PointerEvent) {
          if (!grip) return;

          if (!(event.buttons & 1)) {
            grip = null;
            store.set({ dragging: false });
            return;
          }

          const distance = event.clientX - grip.x;

          if (!store.get().dragging) {
            if (Math.abs(distance) < threshold) return;

            row.setPointerCapture(event.pointerId);
            store.set({ dragging: true });
          }

          pace.add(event.timeStamp, event.clientX);
          row.scrollTo({ left: grip.left - distance, behavior: "instant" });
        },
        release(row: Element, event: PointerEvent) {
          grip = null;

          if (!store.get().dragging) return;

          dragged = true;
          store.set({ dragging: false });

          row.scrollBy({
            left: -projectDistance(pace.velocity(event.timeStamp), glide),
          });
        },
        click(event: MouseEvent) {
          if (!dragged || event.detail === 0) return;

          dragged = false;
          event.preventDefault();
          event.stopPropagation();
        },
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      attrs: ({ dragging }) => ({ "data-dragging": dragging ? "" : undefined }),
      on: {
        pointerdown: (event, { api, el }) => {
          if (el) api.internal.press(el, event);
        },
        pointermove: (event, { api, el }) => {
          if (el) api.internal.move(el, event);
        },
        pointerup: (event, { api, el }) => {
          if (el) api.internal.release(el, event);
        },
        pointercancel: (event, { api, el }) => {
          if (el) api.internal.release(el, event);
        },
        dragstart: (event) => event.preventDefault(),
      },
      bind: (el, { api }) => {
        const listening = new AbortController();

        el.addEventListener("click", api.internal.click, {
          signal: listening.signal,
          capture: true,
        });

        return () => listening.abort();
      },
    }),
  }),
});
