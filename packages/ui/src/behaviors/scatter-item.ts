import { bindDrag, css, definePrimitive, dragThreshold } from "@ui-sdk/core";

export const scatterItem = definePrimitive({
  name: "scatter-item",
  options: {},
  state: (_options: object) => ({ x: 0, y: 0, held: false }),
  api: (context) => {
    let stop: (() => void) | undefined;

    context.onDestroy(() => stop?.());

    return {
      internal: {
        hold(item: HTMLElement, event: PointerEvent) {
          if (event.pointerType !== "mouse" || event.button !== 0) return;

          const from = context.store.get();
          const start = { x: event.clientX, y: event.clientY };

          stop?.();
          stop = bindDrag(item, event, {
            threshold: dragThreshold,
            cancelOnEscape: true,
            onMove: ({ x, y }) =>
              context.store.set({
                x: from.x + x - start.x,
                y: from.y + y - start.y,
                held: true,
              }),
            onEnd: (_event, canceled) =>
              context.store.set(
                canceled
                  ? { x: from.x, y: from.y, held: false }
                  : { held: false },
              ),
          });
        },
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      attrs: ({ x, y, held }) => ({
        "data-held": held ? "" : undefined,
        style: css({ "--moved-x": `${x}px`, "--moved-y": `${y}px` }),
      }),
      on: {
        pointerdown: (event, { api, el }) => {
          if (el instanceof HTMLElement) api.internal.hold(el, event);
        },
        dragstart: (event) => event.preventDefault(),
      },
    }),
  }),
});
